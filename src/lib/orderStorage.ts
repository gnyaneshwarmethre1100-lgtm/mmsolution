import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { collection, setDoc, serverTimestamp, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { Order, sanitizeBottleSize } from '../types';
import { idbSaveItem, idbGetAll, idbClearStore } from './idbStorage';
import { safeLocalStorageGet, safeLocalStorageSet, safeLocalStorageRemove } from './safeStorage';

const LOCAL_ORDERS_KEY = 'mm_local_orders';

export function getLocalOrders(): Order[] {
  try {
    const data = safeLocalStorageGet(LOCAL_ORDERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (err) {
    console.error("Failed to read local orders:", err);
    return [];
  }
}

export async function clearAllStoredOrders(): Promise<void> {
  try {
    safeLocalStorageRemove(LOCAL_ORDERS_KEY);
    await idbClearStore('orders');

    if (!isQuotaExceeded()) {
      try {
        const snap = await getDocs(collection(db, 'orders'));
        if (snap && snap.docs.length > 0) {
          const deletePromises = snap.docs.map(d => safeFirestoreWrite(() => deleteDoc(doc(db, 'orders', d.id))));
          await Promise.all(deletePromises);
        }
      } catch (err) {
        console.warn("[OrderStorage] Notice clearing Firestore orders:", err);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('mm_orders_updated'));
    }
  } catch (err) {
    console.warn("[OrderStorage] Error clearing orders:", err);
  }
}

/**
 * Checks whether an identical order was already placed within the specified time window (default 60s)
 * to prevent accidental double-clicks or network retry duplicates.
 */
export function isDuplicateOrderSubmission(candidateOrder: any, windowMs = 60000): Order | null {
  try {
    const existingOrders = getLocalOrders();
    const now = Date.now();
    const candPhone = (candidateOrder?.customer_details?.phone || '').replace(/\D/g, '');
    const candRest = (candidateOrder?.customer_details?.restaurant_name || '').trim().toLowerCase();
    const candBoxes = Number(candidateOrder?.boxes || candidateOrder?.items?.[0]?.boxes || 1);
    const candSize = sanitizeBottleSize(candidateOrder?.items?.[0]?.bottle_size || candidateOrder?.size);

    for (const ord of existingOrders) {
      if (!ord || String(ord.id).startsWith('draft_') || String(ord.id).startsWith('pending_')) continue;
      const createdTime = new Date(ord.created_at || 0).getTime();
      if (!createdTime || isNaN(createdTime) || now - createdTime > windowMs) continue;

      const ordPhone = (ord.customer_details?.phone || '').replace(/\D/g, '');
      const ordRest = (ord.customer_details?.restaurant_name || '').trim().toLowerCase();
      const ordBoxes = Number(ord.boxes || ord.items?.[0]?.boxes || 1);
      const ordSize = sanitizeBottleSize(ord.items?.[0]?.bottle_size || (ord as any).size);

      if (
        candPhone &&
        ordPhone === candPhone &&
        ordRest === candRest &&
        ordBoxes === candBoxes &&
        ordSize === candSize
      ) {
        return ord;
      }
    }
  } catch (err) {
    console.warn('[OrderStorage] Duplicate order check notice:', err);
  }
  return null;
}

export function saveLocalOrder(order: any): void {
  try {
    const orders = getLocalOrders().filter(
      o => o && !String(o.id).startsWith('draft_') && !String(o.id).startsWith('pending_')
    );
    const existingIdx = orders.findIndex(o => o.order_id === order.order_id || (o.id && o.id === order.id));
    if (existingIdx >= 0) {
      orders[existingIdx] = { ...orders[existingIdx], ...order };
    } else {
      orders.unshift(order);
    }
    safeLocalStorageSet(LOCAL_ORDERS_KEY, JSON.stringify(orders));

    // Dispatch update event for real-time local sync across tabs & admin UI
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('mm_orders_updated'));
    }

    // Asynchronously save to high-capacity IndexedDB
    idbSaveItem('orders', { id: order.order_id || order.id, ...order });
  } catch (err) {
    console.error("Failed to save local order:", err);
  }
}

export async function hydrateOrdersFromIndexedDB(): Promise<Order[]> {
  const idbOrders = await idbGetAll<Order>('orders');
  if (idbOrders.length > 0) {
    const current = getLocalOrders();
    const map = new Map<string, Order>();
    current.forEach(o => {
      const key = o.order_id || o.id;
      if (key && !String(key).startsWith('draft_') && !String(key).startsWith('pending_')) {
        map.set(key, o);
      }
    });
    idbOrders.forEach(o => {
      const key = o.order_id || o.id;
      if (key && !String(key).startsWith('draft_') && !String(key).startsWith('pending_') && !map.has(key)) {
        map.set(key, o);
      }
    });
    const merged = Array.from(map.values());
    merged.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    try {
      safeLocalStorageSet(LOCAL_ORDERS_KEY, JSON.stringify(merged));
    } catch (e) {}
    return merged;
  }
  return getLocalOrders().filter(
    o => o && !String(o.id).startsWith('draft_') && !String(o.id).startsWith('pending_')
  );
}

export async function saveOrderWithFallback(orderData: any): Promise<{ success: boolean; id?: string }> {
  const localId = orderData.order_id || orderData.id || `MM-${Math.floor(100000 + Math.random() * 900000)}`;
  const isoNow = orderData.created_at || new Date().toISOString();
  const fullOrder = {
    ...orderData,
    id: localId,
    order_id: localId,
    created_at: isoNow
  };

  // Always save locally to both localStorage and IndexedDB immediately
  saveLocalOrder(fullOrder);

  if (!isQuotaExceeded()) {
    // Non-blocking idempotent background Firestore write using deterministic document ID
    safeFirestoreWrite(async () => {
      await setDoc(
        doc(db, 'orders', localId),
        {
          ...fullOrder,
          syncedToCloud: true,
          updated_at: serverTimestamp()
        },
        { merge: true }
      );
      return localId;
    }).catch(err => {
      console.warn('[Order Storage] Background Firestore save notice:', err);
    });
  }

  return { success: true, id: localId };
}

/**
 * Synchronizes any pending offline orders to Firestore when connection is restored.
 * Uses idempotent setDoc with localId to guarantee zero duplicate documents.
 */
export async function syncOfflineOrders(): Promise<void> {
  if (!navigator.onLine || isQuotaExceeded()) return;

  try {
    const orders = await hydrateOrdersFromIndexedDB();
    for (const order of orders) {
      const orderKey = order?.order_id || order?.id;
      if (
        order &&
        orderKey &&
        !String(orderKey).startsWith('draft_') &&
        !String(orderKey).startsWith('pending_') &&
        !order.syncedToCloud
      ) {
        await safeFirestoreWrite(async () => {
          await setDoc(
            doc(db, 'orders', orderKey),
            {
              ...order,
              id: orderKey,
              order_id: orderKey,
              syncedToCloud: true,
              updated_at: serverTimestamp()
            },
            { merge: true }
          );
        }).catch(() => {});
        order.syncedToCloud = true;
        saveLocalOrder(order);
      }
    }
  } catch (err) {
    console.warn('[Order Storage] Offline sync notice:', err);
  }
}
