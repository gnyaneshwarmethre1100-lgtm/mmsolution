import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { collection, addDoc, serverTimestamp, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { Order } from '../types';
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

// Automatically clear every past order history and summary on load as requested
if (typeof window !== 'undefined') {
  const isPurged = safeLocalStorageGet('mm_orders_purged_v2');
  if (!isPurged) {
    safeLocalStorageSet('mm_orders_purged_v2', 'true');
    clearAllStoredOrders().catch(() => {});
  }
}

export function saveLocalOrder(order: any): void {
  try {
    const orders = getLocalOrders();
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
      if (key) map.set(key, o);
    });
    idbOrders.forEach(o => {
      const key = o.order_id || o.id;
      if (key && !map.has(key)) {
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
  return getLocalOrders();
}

export async function saveOrderWithFallback(orderData: any): Promise<{ success: boolean; id?: string }> {
  const localId = orderData.order_id || `ORDER-${Date.now()}`;
  const fullOrder = {
    id: localId,
    ...orderData,
    created_at: orderData.created_at || new Date().toISOString()
  };

  // Always save locally to both localStorage and IndexedDB immediately
  saveLocalOrder(fullOrder);

  if (!isQuotaExceeded()) {
    // Non-blocking background Firestore write to ensure UI never hangs
    safeFirestoreWrite(async () => {
      const docRef = await addDoc(collection(db, 'orders'), {
        ...orderData,
        created_at: serverTimestamp()
      });
      return docRef.id;
    }).catch(err => {
      console.warn('[Order Storage] Background Firestore save notice:', err);
    });
  }

  return { success: true, id: localId };
}

/**
 * Synchronizes any pending offline orders to Firestore when connection is restored.
 */
export async function syncOfflineOrders(): Promise<void> {
  if (!navigator.onLine || isQuotaExceeded()) return;

  try {
    const orders = await hydrateOrdersFromIndexedDB();
    for (const order of orders) {
      if (order && !order.syncedToCloud) {
        await safeFirestoreWrite(async () => {
          await addDoc(collection(db, 'orders'), {
            ...order,
            syncedToCloud: true,
            created_at: serverTimestamp()
          });
        }).catch(() => {});
        order.syncedToCloud = true;
        saveLocalOrder(order);
      }
    }
  } catch (err) {
    console.warn('[Order Storage] Offline sync notice:', err);
  }
}


