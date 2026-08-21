import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { doc, onSnapshot, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { safeLocalStorageGet, safeLocalStorageSet, safeLocalStorageRemove } from './safeStorage';

const ADMIN_SESSION_STORAGE_KEY = 'mm_admin_active_session_token';
const ADMIN_SESSION_DEVICE_KEY = 'mm_admin_device_id';
export const MAX_CONCURRENT_ADMIN_DEVICES = 3;

export interface AdminDeviceSession {
  session_token: string;
  device_id: string;
  admin_email: string;
  user_agent: string;
  login_at: string;
  last_active?: string;
}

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
 * Allows up to 3 concurrent devices logged into the admin dashboard.
 * If a 4th device logs in, the oldest session is evicted.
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
      const sessionDocRef = doc(db, 'system_config', 'admin_session');
      let activeSessions: AdminDeviceSession[] = [];

      try {
        const snap = await getDoc(sessionDocRef);
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data?.active_sessions)) {
            activeSessions = data.active_sessions;
          } else if (data?.current_session_token && data?.device_id) {
            // Migrate legacy single-device session
            activeSessions = [{
              session_token: data.current_session_token,
              device_id: data.device_id,
              admin_email: data.admin_email || adminEmail,
              user_agent: data.user_agent || 'Web',
              login_at: data.login_at || new Date().toISOString()
            }];
          }
        }
      } catch (err) {
        console.warn('[AdminSession] Error fetching existing sessions:', err);
      }

      // Remove any existing entry for THIS device
      activeSessions = activeSessions.filter((s) => s.device_id !== deviceId);

      // Create new session for this device
      const currentSession: AdminDeviceSession = {
        session_token: sessionToken,
        device_id: deviceId,
        admin_email: adminEmail,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Device',
        login_at: new Date().toISOString(),
        last_active: new Date().toISOString()
      };

      // Put latest session at the top, retain up to MAX_CONCURRENT_ADMIN_DEVICES (3)
      const updatedSessions = [currentSession, ...activeSessions].slice(0, MAX_CONCURRENT_ADMIN_DEVICES);

      await setDoc(sessionDocRef, {
        max_devices: MAX_CONCURRENT_ADMIN_DEVICES,
        active_sessions: updatedSessions,
        current_session_token: sessionToken,
        device_id: deviceId,
        admin_email: adminEmail,
        updated_at: serverTimestamp()
      }, { merge: true });
    }).catch((err) => {
      console.warn('[AdminSession] Notice registering session to cloud:', err);
    });
  }

  return sessionToken;
}

/**
 * Subscribes to real-time session updates from Firestore.
 * Supports up to 3 devices simultaneously.
 * If 3 other devices have logged in and pushed this device's session out,
 * triggers onLoggedOutOnOtherDevice callback to terminate this session.
 */
export function listenAdminSessionConcurrency(
  onLoggedOutOnOtherDevice: (details: { newDevice?: string; time?: string; activeDevicesCount?: number }) => void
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

          if (Array.isArray(data?.active_sessions)) {
            const activeSessions: AdminDeviceSession[] = data.active_sessions;
            
            // Check if our device is still authorized in the active sessions list
            const isOurDeviceActive = activeSessions.some(
              (s) => s.device_id === deviceId && s.session_token === localToken
            );

            // If there are active sessions recorded, but our device is not among the top 3 active devices
            if (!isOurDeviceActive && activeSessions.length > 0) {
              console.warn('[AdminSession] Device limit reached (3 devices active). This device was evicted.');
              const newestSession = activeSessions[0];
              onLoggedOutOnOtherDevice({
                newDevice: newestSession?.user_agent || 'Another admin device',
                time: newestSession?.login_at || new Date().toISOString(),
                activeDevicesCount: activeSessions.length
              });
            }
          } else {
            // Legacy single-device fallback
            const remoteToken = data?.current_session_token;
            const remoteDeviceId = data?.device_id;

            if (remoteToken && remoteToken !== localToken && remoteDeviceId && remoteDeviceId !== deviceId) {
              console.warn('[AdminSession] Concurrency violation: Admin logged in on another device.');
              onLoggedOutOnOtherDevice({
                newDevice: data?.user_agent || 'Another device',
                time: data?.login_at || new Date().toISOString()
              });
            }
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

  // 2. Cross-tab synchronization on the same device
  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === ADMIN_SESSION_STORAGE_KEY && e.newValue && e.newValue !== localToken) {
      const current = getLocalAdminSessionToken();
      if (current && current !== localToken) {
        onLoggedOutOnOtherDevice({
          newDevice: 'Another browser session on this device',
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
  const deviceId = getOrCreateDeviceId();
  try {
    safeLocalStorageRemove(ADMIN_SESSION_STORAGE_KEY);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    }
  } catch (e) {}

  if (!isQuotaExceeded() && typeof navigator !== 'undefined' && navigator.onLine) {
    safeFirestoreWrite(async () => {
      const sessionDocRef = doc(db, 'system_config', 'admin_session');
      const snap = await getDoc(sessionDocRef);
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data?.active_sessions)) {
          const remaining = data.active_sessions.filter((s: AdminDeviceSession) => s.device_id !== deviceId);
          await setDoc(sessionDocRef, { active_sessions: remaining }, { merge: true });
        }
      }
    }).catch(() => {});
  }
}

