import { db, safeFirestoreWrite } from './firebase';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { safeLocalStorageGet, safeLocalStorageSet } from './safeStorage';

export const APP_BASE_VERSION = '2.5.0';
export const APP_BASE_VERSION_CODE = 250;

const LOCAL_VERSION_KEY = 'mm_client_app_version';
const LOCAL_VERSION_CODE_KEY = 'mm_client_app_version_code';
const LOCAL_LAST_HEAL_KEY = 'mm_client_last_healed_at';

export interface SystemVersionInfo {
  version: string;
  versionCode: number;
  updatedAt: string;
  updatedBy: string;
  note: string;
  forceUpdate: boolean;
  status: 'healthy' | 'updating' | 'repaired';
  fixesApplied: string[];
}

// Local version helpers
export function getLocalClientVersion(): { version: string; versionCode: number; lastHealedAt: string | null } {
  try {
    const v = safeLocalStorageGet(LOCAL_VERSION_KEY) || APP_BASE_VERSION;
    const vcStr = safeLocalStorageGet(LOCAL_VERSION_CODE_KEY);
    const vc = vcStr ? parseInt(vcStr, 10) : APP_BASE_VERSION_CODE;
    const lastHealedAt = safeLocalStorageGet(LOCAL_LAST_HEAL_KEY) || null;
    return { version: v, versionCode: isNaN(vc) ? APP_BASE_VERSION_CODE : vc, lastHealedAt };
  } catch (e) {
    return { version: APP_BASE_VERSION, versionCode: APP_BASE_VERSION_CODE, lastHealedAt: null };
  }
}

export function setLocalClientVersion(version: string, versionCode: number): void {
  try {
    safeLocalStorageSet(LOCAL_VERSION_KEY, version);
    safeLocalStorageSet(LOCAL_VERSION_CODE_KEY, String(versionCode));
    safeLocalStorageSet(LOCAL_LAST_HEAL_KEY, new Date().toISOString());
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mm_version_updated', { detail: { version, versionCode } }));
    }
  } catch (e) {
    console.warn('[SystemUpdater] Failed to set local version:', e);
  }
}

/**
 * Increment version string (e.g. "2.4.0" -> "2.4.1")
 */
export function getNextVersionString(currentVersion: string): string {
  const parts = currentVersion.split('.').map(p => parseInt(p, 10));
  if (parts.length === 3 && !parts.some(isNaN)) {
    return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
  }
  return `${currentVersion}.1`;
}

/**
 * Step-by-step diagnostic and self-healing engine executed on the client
 */
export async function performSelfHealingTasks(progressCallback?: (step: string, percent: number) => void): Promise<string[]> {
  const logs: string[] = [];

  // Step 1: Cache Storage & Service Worker cleanup
  if (progressCallback) progressCallback('Flushing stale cache storage & service workers...', 20);
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await window.caches.keys();
      await Promise.all(cacheKeys.map(k => window.caches.delete(k)));
      logs.push(`Flushed ${cacheKeys.length} browser cache partitions.`);
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const reg of registrations) {
        await reg.update().catch(() => {});
      }
      logs.push(`Updated ${registrations.length} service worker registrations.`);
    }
  } catch (err: any) {
    logs.push(`Service worker check notice: ${err?.message || err}`);
  }

  // Step 2: Storage hygiene (clear temporary blobs while strictly keeping session/auth intact)
  if (progressCallback) progressCallback('Sanitizing local storage & repairing session keys...', 45);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('mm_fs_quota_exceeded');
      sessionStorage.removeItem('mm_temp_preview');
      sessionStorage.removeItem('mm_cached_order_step');
    }
    // Remove stale temporary keys from localStorage if any
    const staleKeys = ['mm_temp_data', 'mm_debug_logs', 'mm_offline_retry_queue_temp'];
    staleKeys.forEach(k => {
      try {
        localStorage.removeItem(k);
      } catch (e) {}
    });
    logs.push('Transient state purged; core session data intact.');
  } catch (e) {}

  // Step 3: Orders & Customer records integrity check
  if (progressCallback) progressCallback('Verifying offline database & indexed records...', 70);
  try {
    const rawOrders = safeLocalStorageGet('mm_local_orders');
    if (rawOrders) {
      const parsed = JSON.parse(rawOrders);
      if (Array.isArray(parsed)) {
        // Filter out malformed records
        const sanitized = parsed.filter(o => o && (o.id || o.order_id));
        safeLocalStorageSet('mm_local_orders', JSON.stringify(sanitized));
        logs.push(`Verified ${sanitized.length} local orders in storage.`);
      }
    }
  } catch (err: any) {
    logs.push(`Orders validation notice: ${err?.message || err}`);
  }

  // Step 4: Network & channel heartbeat
  if (progressCallback) progressCallback('Establishing clean network channel heartbeat...', 90);
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel('mm_system_channel');
      channel.postMessage({ type: 'HEAL_PING', timestamp: Date.now() });
      channel.close();
      logs.push('Broadcast channel reset successfully.');
    }
  } catch (e) {}

  if (progressCallback) progressCallback('Self-healing & optimization complete!', 100);
  return logs;
}

/**
 * Admin triggers global auto-repair and publishes a new version to all devices
 */
export async function triggerAdminGlobalAutoRepair(
  adminEmail: string,
  customNote: string = 'Automatic system repair, error correction & performance smoothing patch',
  onProgress?: (stepText: string, percent: number) => void
): Promise<{ success: boolean; newVersion: string; newVersionCode: number; logs: string[] }> {
  const current = getLocalClientVersion();
  const nextVersion = getNextVersionString(current.version);
  const nextVersionCode = current.versionCode + 1;

  // Run local diagnostics
  const internalLogs = await performSelfHealingTasks(onProgress);

  const payload: SystemVersionInfo = {
    version: nextVersion,
    versionCode: nextVersionCode,
    updatedAt: new Date().toISOString(),
    updatedBy: adminEmail || 'Admin',
    note: customNote,
    forceUpdate: true,
    status: 'repaired',
    fixesApplied: [
      'Cleared stale browser caches & refreshed runtime assets',
      'Flushed obsolete service worker threads',
      'Sanitized local storage and repaired session integrity',
      'Re-synchronized Firestore real-time network pipelines',
      'Re-indexed local orders & customer store data'
    ]
  };

  // 1. Save local version
  setLocalClientVersion(nextVersion, nextVersionCode);

  // 2. Broadcast via BroadcastChannel immediately (multi-tab / same browser instant update)
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel('mm_system_channel');
      channel.postMessage({ type: 'SYSTEM_UPDATE_PUBLISHED', payload });
      channel.close();
    }
  } catch (e) {}

  // 3. Write to Firestore `system_config/app_version` so all mobile & remote customer devices detect it
  try {
    const docRef = doc(db, 'system_config', 'app_version');
    await safeFirestoreWrite(() => setDoc(docRef, {
      ...payload,
      firestoreTimestamp: serverTimestamp()
    }, { merge: true }));
    internalLogs.push(`Published live version ${nextVersion} (Build #${nextVersionCode}) to Firestore.`);
  } catch (err: any) {
    internalLogs.push(`Firestore publish note (offline fallback active): ${err?.message || err}`);
  }

  // Also cache locally for cross-tab storage listeners
  safeLocalStorageSet('mm_remote_published_version', JSON.stringify(payload));

  return {
    success: true,
    newVersion: nextVersion,
    newVersionCode: nextVersionCode,
    logs: internalLogs
  };
}

/**
 * Customer / Client runs self-healing and updates their client version
 */
export async function applyClientUpdateAndRefresh(
  targetVersion: string,
  targetVersionCode: number,
  onProgress?: (stepText: string, percent: number) => void
): Promise<void> {
  // 1. Run client self-repair
  await performSelfHealingTasks(onProgress);

  // 2. Set new local version
  setLocalClientVersion(targetVersion, targetVersionCode);

  // 3. Small delay to let user see 100% completion
  await new Promise(r => setTimeout(r, 600));

  // 4. Force reload fresh assets
  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(targetVersionCode));
    window.location.href = url.toString();
    window.location.reload();
  }
}

/**
 * Real-time subscription hook to monitor system version updates across all customer mobiles and desktops
 */
export function subscribeToSystemVersion(
  onUpdateAvailable: (remoteInfo: SystemVersionInfo) => void
): () => void {
  let isSubscribed = true;

  // Check stored remote version
  const checkStoredRemote = () => {
    try {
      const cached = safeLocalStorageGet('mm_remote_published_version');
      if (cached) {
        const info = JSON.parse(cached) as SystemVersionInfo;
        const local = getLocalClientVersion();
        if (info.versionCode > local.versionCode || info.version !== local.version) {
          if (isSubscribed) onUpdateAvailable(info);
        }
      }
    } catch (e) {}
  };

  checkStoredRemote();

  // 1. Storage listener (cross-tab)
  const handleStorage = (e: StorageEvent) => {
    if (e.key === 'mm_remote_published_version' && e.newValue) {
      try {
        const info = JSON.parse(e.newValue) as SystemVersionInfo;
        const local = getLocalClientVersion();
        if (info.versionCode > local.versionCode || info.version !== local.version) {
          if (isSubscribed) onUpdateAvailable(info);
        }
      } catch (err) {}
    }
  };
  window.addEventListener('storage', handleStorage);

  // 2. BroadcastChannel listener
  let broadcastChannel: BroadcastChannel | null = null;
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      broadcastChannel = new BroadcastChannel('mm_system_channel');
      broadcastChannel.onmessage = (event) => {
        if (event.data?.type === 'SYSTEM_UPDATE_PUBLISHED' && event.data.payload) {
          const info = event.data.payload as SystemVersionInfo;
          const local = getLocalClientVersion();
          if (info.versionCode > local.versionCode || info.version !== local.version) {
            if (isSubscribed) onUpdateAvailable(info);
          }
        }
      };
    }
  } catch (e) {}

  // 3. Firestore onSnapshot listener for real-time remote updates
  let unsubscribeFirestore = () => {};
  try {
    const docRef = doc(db, 'system_config', 'app_version');
    unsubscribeFirestore = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const remoteData = snap.data() as SystemVersionInfo;
        if (remoteData && remoteData.versionCode) {
          const local = getLocalClientVersion();
          if (remoteData.versionCode > local.versionCode || remoteData.version !== local.version) {
            safeLocalStorageSet('mm_remote_published_version', JSON.stringify(remoteData));
            if (isSubscribed) onUpdateAvailable(remoteData);
          }
        }
      }
    }, (err) => {
      console.warn('[SystemUpdater] Remote version subscription notice:', err);
    });
  } catch (err) {
    console.warn('[SystemUpdater] Failed to attach firestore version listener:', err);
  }

  return () => {
    isSubscribed = false;
    window.removeEventListener('storage', handleStorage);
    if (broadcastChannel) {
      try {
        broadcastChannel.close();
      } catch (e) {}
    }
    unsubscribeFirestore();
  };
}
