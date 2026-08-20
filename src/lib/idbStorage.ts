const DB_NAME = 'MMSolutionPersistentDB';
const DB_VERSION = 2;

export type StoreName = 'users' | 'orders' | 'auth_logs' | 'gallery';

export function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in environment'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('users')) {
        db.createObjectStore('users', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('orders')) {
        db.createObjectStore('orders', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('auth_logs')) {
        db.createObjectStore('auth_logs', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('gallery')) {
        db.createObjectStore('gallery', { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function idbSaveItem(storeName: StoreName, item: any): Promise<void> {
  try {
    const db = await openIDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const key = item.id || item.order_id || item.email || `record_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const record = { ...item, id: key };
    store.put(record);
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (e) {
    console.warn(`[IndexedDB Storage Notice] Safe save to ${storeName}:`, e);
  }
}

export async function idbGetAll<T = any>(storeName: StoreName): Promise<T[]> {
  try {
    const db = await openIDB();
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    return new Promise((resolve) => {
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  } catch (e) {
    return [];
  }
}

export async function idbDeleteItem(storeName: StoreName, id: string): Promise<void> {
  try {
    const db = await openIDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(id);
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (e) {
    console.warn(`[IndexedDB Storage Notice] Safe delete from ${storeName}:`, e);
  }
}

export async function idbClearStore(storeName: StoreName): Promise<void> {
  try {
    const db = await openIDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (e) {
    console.warn(`[IndexedDB Storage Notice] Safe clear ${storeName}:`, e);
  }
}
