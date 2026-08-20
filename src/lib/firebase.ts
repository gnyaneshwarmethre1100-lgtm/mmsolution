import { initializeApp, setLogLevel } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, disableNetwork, CACHE_SIZE_UNLIMITED } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

// Silence verbose Firebase SDK internal logs (e.g. backoff warnings)
try {
  setLogLevel('silent');
} catch (e) {}

const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
    cacheSizeBytes: CACHE_SIZE_UNLIMITED
  }),
  experimentalAutoDetectLongPolling: true
}, firebaseConfig.firestoreDatabaseId);

export const auth = getAuth(app);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

let quotaExceededFlag = false;

try {
  if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mm_fs_quota_exceeded') === 'true') {
    quotaExceededFlag = true;
    disableNetwork(db).catch(() => {});
  }
} catch (e) {}

export function isQuotaExceeded(): boolean {
  if (quotaExceededFlag) return true;
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mm_fs_quota_exceeded') === 'true') {
      quotaExceededFlag = true;
      disableNetwork(db).catch(() => {});
      return true;
    }
  } catch (e) {}
  return false;
}

export function setQuotaExceeded(): void {
  quotaExceededFlag = true;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('mm_fs_quota_exceeded', 'true');
    }
  } catch (e) {}
  try {
    disableNetwork(db).catch(() => {});
  } catch (e) {}
}

export async function safeFirestoreWrite<T>(writeFn: () => Promise<T>): Promise<T | null> {
  if (isQuotaExceeded()) {
    return null;
  }
  try {
    return await writeFn();
  } catch (err: any) {
    const msg = err?.message || String(err);
    if (err?.code === 'resource-exhausted' || msg.includes('Quota') || msg.includes('resource-exhausted') || err?.code === 'unavailable') {
      setQuotaExceeded();
      console.warn('[Firestore Quota Exceeded]: Remote write skipped, local fallback active.');
      return null;
    }
    if (err?.code === 'permission-denied' || msg.includes('permission') || msg.includes('permissions')) {
      console.warn('[Firestore Permission Notice]: Remote write restricted, local fallback active.');
      return null;
    }
    console.warn('[Firestore Write Notice]: Non-critical write notice:', msg);
    return null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  if (errMsg.includes('Quota') || errMsg.includes('resource-exhausted')) {
    setQuotaExceeded();
    console.warn('[Firestore Quota Notice]: Daily free write quota exceeded. Operating in local mode.');
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('[Firestore Notice]:', errMsg);
  // Log detailed error info without rethrowing a fatal unhandled Exception
  console.debug('Firestore details:', errInfo);
}

