import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { doc, onSnapshot, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { safeLocalStorageGet, safeLocalStorageSet, safeLocalStorageRemove } from './safeStorage';

const ADMIN_SESSION_STORAGE_KEY = 'mm_admin_active_session_token';
const ADMIN_SESSION_DEVICE_KEY = 'mm_admin_device_id';

export function getLocalAdminSessionToken(): string | null {
  try {
    return safeLocalStorageGet(ADMIN_SESSION_STORAGE_KEY) || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY) : null);
  } catch (e) {
    return null;
  }
}

export function getOrCreateDeviceId(): string {
  let devId = safeLocalStorageGet(ADMIN_SESSION_DEVICE_KEY);
  if (!devId) {
    devId = `dev_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    safeLocalStorageSet(ADMIN_SESSION_DEVICE_KEY, devId);
  }
  return devId;
}

/**
 * Registers a new active admin session token on login / dashboard entry.
 * Overwrites previous session token on cloud Firestore, thereby invalidating
 * any other devices logged into the admin dashboard concurrently.
 */
export async function registerAdminSession(adminEmail: string): Promise<string> {
  const sessionToken = `adm_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
  const deviceId = getOrCreateDeviceId();

  try {
    safeLocalStorageSet(ADMIN_SESSION_STORAGE_KEY, sessionToken);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, sessionToken);
    }
  } catch (e) {}

  if (!isQuotaExceeded() && typeof navigator !== 'undefined' && navigator.onLine) {
    safeFirestoreWrite(async () => {
      await setDoc(doc(db, 'system_config', 'admin_session'), {
        current_session_token: sessionToken,
        device_id: deviceId,
        admin_email: adminEmail,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Web',
        login_at: new Date().toISOString(),
        updated_at: serverTimestamp()
      });
    }).catch((err) => {
      console.warn('[AdminSession] Notice registering session to cloud:', err);
    });
  }

  return sessionToken;
}

/**
 * Subscribes to real-time session updates from Firestore.
 * If another device logs in as admin, current_session_token on Firestore will change,
 * triggering onLoggedOutOnOtherDevice callback to terminate the older session.
 */
export function listenAdminSessionConcurrency(
  onLoggedOutOnOtherDevice: (details: { newDevice?: string; time?: string }) => void
): () => void {
  const localToken = getLocalAdminSessionToken();
  const deviceId = getOrCreateDeviceId();

  if (!localToken) return () => {};

  // 1. Direct real-time listener from Firestore
  let unsubscribeFirestore = () => {};
  try {
    if (!isQuotaExceeded()) {
      const sessionDocRef = doc(db, 'system_config', 'admin_session');
      unsubscribeFirestore = onSnapshot(
        sessionDocRef,
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data();
          const remoteToken = data?.current_session_token;
          const remoteDeviceId = data?.device_id;

          // If a remote session exists, and neither the token nor the deviceId matches our local session
          if (remoteToken && remoteToken !== localToken && remoteDeviceId && remoteDeviceId !== deviceId) {
            console.warn('[AdminSession] Concurrency violation: Admin logged in on another device.');
            onLoggedOutOnOtherDevice({
              newDevice: data?.user_agent || 'Another device',
              time: data?.login_at || new Date().toISOString()
            });
          }
        },
        (error) => {
          console.warn('[AdminSession] Firestore snapshot notice:', error?.message);
        }
      );
    }
  } catch (err) {
    console.warn('[AdminSession] Subscription init notice:', err);
  }

  // 2. Cross-tab synchronization via storage event
  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === ADMIN_SESSION_STORAGE_KEY && e.newValue && e.newValue !== localToken) {
      // Local token was overridden
      const current = getLocalAdminSessionToken();
      if (current && current !== localToken) {
        onLoggedOutOnOtherDevice({
          newDevice: 'Another browser window/tab',
          time: new Date().toISOString()
        });
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorageEvent);
  }

  return () => {
    unsubscribeFirestore();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

export function clearAdminSession(): void {
  try {
    safeLocalStorageRemove(ADMIN_SESSION_STORAGE_KEY);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    }
  } catch (e) {}
}
