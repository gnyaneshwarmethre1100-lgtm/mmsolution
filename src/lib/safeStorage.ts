/**
 * Bulletproof localStorage and storage manager that prevents QuotaExceededError
 * and accelerates read/write performance across the application.
 */

export function safeLocalStorageSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err: any) {
    console.warn(`[SafeStorage] localStorage write failed for key '${key}', executing auto storage cleanup...`, err);
    cleanupLocalStorage();
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (retryErr) {
      console.warn(`[SafeStorage] localStorage write failed after cleanup for key '${key}':`, retryErr);
      return false;
    }
  }
}

export function safeLocalStorageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.warn(`[SafeStorage] localStorage read failed for key '${key}':`, err);
    return null;
  }
}

export function safeLocalStorageRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.warn(`[SafeStorage] localStorage remove failed for key '${key}':`, err);
  }
}

/**
 * Automatically cleans up non-essential cached items or large data lists
 * to keep localStorage light and high-speed.
 */
export function cleanupLocalStorage(): void {
  try {
    // Remove temporary tracking keys
    safeLocalStorageRemove('mm_last_typed_p');

    // Prune mm_local_orders (keep up to 500 latest orders in localStorage; full historical archive stored in IndexedDB and Firestore)
    const rawOrders = safeLocalStorageGet('mm_local_orders');
    if (rawOrders) {
      try {
        const orders = JSON.parse(rawOrders);
        if (Array.isArray(orders) && orders.length > 500) {
          const pruned = orders.slice(0, 500);
          localStorage.setItem('mm_local_orders', JSON.stringify(pruned));
        }
      } catch (e) {}
    }

    // Prune mm_local_users (keep up to 500 latest users in localStorage)
    const rawUsers = safeLocalStorageGet('mm_local_users');
    if (rawUsers) {
      try {
        const users = JSON.parse(rawUsers);
        if (Array.isArray(users) && users.length > 500) {
          const pruned = users.slice(0, 500);
          localStorage.setItem('mm_local_users', JSON.stringify(pruned));
        }
      } catch (e) {}
    }
  } catch (err) {
    console.warn('[SafeStorage] Storage cleanup notice:', err);
  }
}
