import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { doc, onSnapshot, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { safeLocalStorageGet, safeLocalStorageSet, safeLocalStorageRemove } from './safeStorage';

const ADMIN_SESSION_STORAGE_KEY = 'mm_admin_active_session_token';
const ADMIN_SESSION_DEVICE_KEY = 'mm_admin_device_id';
export const MAX_CONCURRENT_ADMIN_DEVICES = 999999; // Unlimited concurrent admin devices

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
 * Unlimited devices can log in concurrently without eviction or lockout.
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

      // Remove any existing entry for THIS device if re-logging in on the same device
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

      // Retain all active sessions without evicting other devices (unlimited concurrent devices allowed)
      const updatedSessions = [currentSession, ...activeSessions];

      await setDoc(sessionDocRef, {
        max_devices: 999999,
        unlimited_devices: true,
        device_limit_disabled: true,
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
 * Admin device limit has been undone:
 * No concurrent eviction or forced logout is executed.
 * Multiple devices, tabs, and sessions can be active simultaneously.
 */
export function listenAdminSessionConcurrency(
  _onLoggedOutOnOtherDevice?: (details: { newDevice?: string; time?: string; activeDevicesCount?: number }) => void
): () => void {
  // Concurrency limit is disabled: always return harmless no-op cleanup
  return () => {};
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

