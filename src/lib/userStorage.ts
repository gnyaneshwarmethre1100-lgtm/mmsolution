import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { doc, setDoc, deleteDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { User, UnblockRequest } from '../types';
import { idbSaveItem, idbGetAll, idbDeleteItem } from './idbStorage';
import { safeLocalStorageGet, safeLocalStorageSet } from './safeStorage';
import { getLocalOrders } from './orderStorage';

const LOCAL_USERS_KEY = 'mm_local_users';
const LOCAL_BLOCKED_USERS_KEY = 'mm_blocked_identifiers';
const LOCAL_UNBLOCK_REQUESTS_KEY = 'mm_unblock_requests';

export function getUserDisplayName(user: User | null | undefined, language: 'en' | 'kn' = 'en'): string {
  if (!user) return language === 'en' ? 'Guest' : 'ಅತಿಥಿ';
  if (user.role === 'admin') return 'MM Solution Admin';

  const rawName = (user.name || '').trim();
  const restaurant = (user.restaurant_name || '').trim();

  // If name is valid, non-purely-numeric text (e.g. not "43") and not raw 'Customer'
  if (rawName && !/^\d+$/.test(rawName) && rawName.toLowerCase() !== 'customer') {
    return rawName;
  }

  // If restaurant/business name is provided
  if (restaurant) {
    return restaurant;
  }

  // If user name is numbers (e.g. "43")
  if (rawName && /^\d+$/.test(rawName)) {
    return `${language === 'en' ? 'Customer' : 'ಗ್ರಾಹಕರು'} #${rawName}`;
  }

  // If email has alphabetic prefix
  if (user.email && user.email.includes('@')) {
    const prefix = user.email.split('@')[0];
    if (prefix && !/^\d+$/.test(prefix)) {
      return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
  }

  return language === 'en' ? 'Customer' : 'ಗ್ರಾಹಕರು';
}

export function getLocalUsers(): User[] {
  try {
    const data = safeLocalStorageGet(LOCAL_USERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (err) {
    console.error("Failed to read local users:", err);
    return [];
  }
}

export function saveLocalUser(user: User): void {
  try {
    const users = getLocalUsers();
    const existingIdx = users.findIndex(u => 
      (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase()) || 
      (u.phone && user.phone && u.phone.replace(/\D/g, '') === user.phone.replace(/\D/g, '')) ||
      (u.id && user.id && u.id === user.id)
    );
    if (existingIdx >= 0) {
      users[existingIdx] = { ...users[existingIdx], ...user };
    } else {
      users.push(user);
    }
    safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(users));

    // Dispatch update event for real-time local sync across tabs & admin UI
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('mm_users_updated'));
    }
    
    // Asynchronously backup to high-capacity IndexedDB store
    idbSaveItem('users', { id: user.id || user.email || user.phone, ...user });
  } catch (err) {
    console.error("Failed to save local user:", err);
  }
}

export function findLocalUserByEmail(emailOrPhone: string): User | null {
  const input = (emailOrPhone || '').trim();
  if (!input) return null;
  const norm = input.toLowerCase();
  const digits = input.replace(/\D/g, '');
  const cleanPhone = digits.length >= 10 ? digits.slice(-10) : digits;
  const users = getLocalUsers();

  // 1. Direct email or exact ID match
  const byEmail = users.find(u => {
    const uEmail = u.email?.trim().toLowerCase();
    const uId = u.id?.trim().toLowerCase();
    return (uEmail && uEmail === norm) || (uId && (uId === norm || uId === input));
  });
  if (byEmail) return byEmail;

  // 2. Phone match across users (clean 10-digit comparison)
  if (cleanPhone && cleanPhone.length >= 10) {
    const byPhone = users.find(u => {
      const uPhone = (u.phone || '').replace(/\D/g, '');
      const uEmailDigits = (u.email || '').replace(/\D/g, '');
      return (
        (uPhone && (uPhone === cleanPhone || uPhone.endsWith(cleanPhone) || cleanPhone.endsWith(uPhone))) ||
        (uEmailDigits && uEmailDigits.endsWith(cleanPhone))
      );
    });
    if (byPhone) return byPhone;
  }

  return null;
}

/**
 * Returns the real sign-up Gmail/Email associated with a phone number or user ID.
 * Filters out generated fallback emails ending with @mmsolution.in.
 */
export function getRealUserEmail(userOrIdentifier?: User | string | null): string {
  if (!userOrIdentifier) return '';

  if (typeof userOrIdentifier === 'object') {
    const directEmail = (userOrIdentifier.email || '').trim();
    if (directEmail && directEmail.includes('@') && !directEmail.toLowerCase().endsWith('@mmsolution.in')) {
      return directEmail;
    }
    // Try resolving from phone
    const phone = userOrIdentifier.phone || userOrIdentifier.id || '';
    if (phone) {
      const matched = findLocalUserByEmail(phone);
      if (matched?.email && matched.email.includes('@') && !matched.email.toLowerCase().endsWith('@mmsolution.in')) {
        return matched.email.trim();
      }
    }
    return '';
  }

  const raw = String(userOrIdentifier).trim();
  if (raw.includes('@') && !raw.toLowerCase().endsWith('@mmsolution.in')) {
    return raw;
  }

  const matched = findLocalUserByEmail(raw);
  if (matched?.email && matched.email.includes('@') && !matched.email.toLowerCase().endsWith('@mmsolution.in')) {
    return matched.email.trim();
  }

  return '';
}

export async function findUserAcrossAllSources(rawIdentifier: string): Promise<User | null> {
  const identifier = (rawIdentifier || '').trim();
  if (!identifier) return null;
  const normEmail = identifier.toLowerCase();
  const digitsOnly = identifier.replace(/\D/g, '');
  const cleanPhone = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : digitsOnly;

  // 1. Fast check in memory/LocalStorage users
  const localUsers = getLocalUsers();
  let found = localUsers.find(u => {
    const uEmail = u.email?.trim().toLowerCase();
    const uPhone = (u.phone || '').replace(/\D/g, '');
    const uId = (u.id || '').trim().toLowerCase();
    if (uEmail && uEmail === normEmail) return true;
    if (uId && (uId === normEmail || uId === identifier)) return true;
    if (cleanPhone && uPhone && (uPhone === cleanPhone || uPhone.endsWith(cleanPhone) || cleanPhone.endsWith(uPhone))) return true;
    return false;
  });
  if (found) return found;

  // 2. Check IndexedDB users
  try {
    const idbUsers = await hydrateUsersFromIndexedDB();
    found = idbUsers.find(u => {
      const uEmail = u.email?.trim().toLowerCase();
      const uPhone = (u.phone || '').replace(/\D/g, '');
      const uId = (u.id || '').trim().toLowerCase();
      if (uEmail && uEmail === normEmail) return true;
      if (uId && (uId === normEmail || uId === identifier)) return true;
      if (cleanPhone && uPhone && (uPhone === cleanPhone || uPhone.endsWith(cleanPhone) || cleanPhone.endsWith(uPhone))) return true;
      return false;
    });
    if (found) {
      saveLocalUser(found);
      return found;
    }
  } catch (e) {}

  // 3. Query Firestore 'users' collection
  if (!isQuotaExceeded()) {
    try {
      // Check document directly if it looks like an email or ID
      const directDoc = await getDoc(doc(db, 'users', normEmail)).catch(() => null);
      if (directDoc && directDoc.exists()) {
        const u = { id: directDoc.id, ...directDoc.data() } as User;
        saveLocalUser(u);
        return u;
      }

      // Check by 'email' field
      if (normEmail.includes('@')) {
        const emailQuery = query(collection(db, 'users'), where('email', '==', normEmail));
        const emailSnap = await getDocs(emailQuery).catch(() => null);
        if (emailSnap && !emailSnap.empty && emailSnap.docs?.length) {
          const docData = emailSnap.docs[0];
          if (docData) {
            const u = { id: docData.id, ...docData.data() } as User;
            saveLocalUser(u);
            return u;
          }
        }
      }

      // Check by 'phone' field with all standard phone formats
      if (cleanPhone && cleanPhone.length >= 10) {
        const phoneVariants = [
          cleanPhone,
          `+91${cleanPhone}`,
          `91${cleanPhone}`,
          `0${cleanPhone}`,
          `+91 ${cleanPhone}`,
          identifier
        ];
        
        // Try multiple phone queries in Firestore
        for (const variant of phoneVariants) {
          const phoneQuery = query(collection(db, 'users'), where('phone', '==', variant));
          const phoneSnap = await getDocs(phoneQuery).catch(() => null);
          if (phoneSnap && !phoneSnap.empty && phoneSnap.docs?.length) {
            const docData = phoneSnap.docs[0];
            if (docData) {
              const u = { id: docData.id, ...docData.data() } as User;
              saveLocalUser(u);
              return u;
            }
          }
        }

        // Direct lookup by cleanPhone doc id
        const phoneDoc = await getDoc(doc(db, 'users', cleanPhone)).catch(() => null);
        if (phoneDoc && phoneDoc.exists()) {
          const u = { id: phoneDoc.id, ...phoneDoc.data() } as User;
          saveLocalUser(u);
          return u;
        }
      }
    } catch (fsErr) {
      console.warn('[UserStorage] Firestore user lookup notice:', fsErr);
    }
  }

  // 4. Check past orders to recover customer profile and sign-up details
  try {
    const localOrders = getLocalOrders();
    for (const ord of localOrders) {
      const cDetails = ord.customer_details;
      const cEmail = (cDetails?.email || (ord as any).customer_email || (ord as any).email || '').trim().toLowerCase();
      const cPhone = (cDetails?.phone || (ord as any).phone || '').replace(/\D/g, '');
      const loginEmail = (cDetails?.login_email || '').trim().toLowerCase();
      const loginPhone = (cDetails?.login_phone || '').replace(/\D/g, '');

      const isMatch = (
        (normEmail.includes('@') && (cEmail === normEmail || loginEmail === normEmail)) ||
        (cleanPhone && cleanPhone.length >= 10 && (
          cPhone.endsWith(cleanPhone) || 
          loginPhone.endsWith(cleanPhone) || 
          cleanPhone.endsWith(cPhone)
        ))
      );

      if (isMatch) {
        const realEmail = (loginEmail && loginEmail.includes('@') && !loginEmail.endsWith('@mmsolution.in'))
          ? loginEmail
          : (cEmail && cEmail.includes('@') && !cEmail.endsWith('@mmsolution.in'))
          ? cEmail
          : (normEmail.includes('@') ? normEmail : '');

        const recoveredUser: User = {
          id: realEmail || ord.user_id || `user_${cleanPhone || Date.now()}`,
          role: 'customer',
          name: cDetails?.name || (ord as any).customer_name || 'Customer',
          phone: cDetails?.phone || cleanPhone || '',
          email: realEmail,
          restaurant_name: cDetails?.restaurant_name,
          address_line: cDetails?.address,
          pincode: cDetails?.pincode,
          created_at: ord.created_at || new Date().toISOString()
        };
        saveLocalUser(recoveredUser);
        return recoveredUser;
      }
    }
  } catch (e) {}

  return null;
}

export async function hydrateUsersFromIndexedDB(): Promise<User[]> {
  const idbUsers = await idbGetAll<User>('users');
  if (idbUsers.length > 0) {
    const current = getLocalUsers();
    const map = new Map<string, User>();
    current.forEach(u => map.set(u.email?.toLowerCase() || u.id, u));
    idbUsers.forEach(u => {
      const key = u.email?.toLowerCase() || u.id;
      if (key && !map.has(key)) {
        map.set(key, u);
      }
    });
    const merged = Array.from(map.values());
    try {
      safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(merged));
    } catch (e) {}
    return merged;
  }
  return getLocalUsers();
}

export async function saveUserWithFallback(newUser: User): Promise<void> {
  // Always save locally to both localStorage and IndexedDB
  saveLocalUser(newUser);
  console.log('[UserStorage] Saved user locally in storage & IndexedDB:', newUser.email || newUser.phone);

  if (isQuotaExceeded()) {
    return;
  }

  // Try background Firestore save with safe write wrapper
  const cleanPhone = (newUser.phone || '').replace(/\D/g, '');
  
  if (newUser.email && newUser.email.includes('@') && !newUser.email.endsWith('@mmsolution.in')) {
    await safeFirestoreWrite(async () => {
      console.log('[UserStorage] Syncing user document to Firestore:', newUser.email);
      const userDocRef = doc(db, 'users', newUser.email.trim().toLowerCase());
      await setDoc(userDocRef, newUser, { merge: true });
      console.log('[UserStorage] User document synced to Firestore successfully:', newUser.email);
    });
  }

  if (cleanPhone && cleanPhone.length >= 10) {
    await safeFirestoreWrite(async () => {
      const phoneDocRef = doc(db, 'users', cleanPhone.slice(-10));
      await setDoc(phoneDocRef, newUser, { merge: true });
    });
  }
}

export async function deleteUserDataCompletely(email: string): Promise<void> {
  const norm = email.trim().toLowerCase();
  if (!norm) return;

  // 1. Remove from localStorage users
  try {
    const users = getLocalUsers();
    const filtered = users.filter(u => u.email?.trim().toLowerCase() !== norm && u.id?.trim().toLowerCase() !== norm);
    safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error("Failed to remove user from local storage:", err);
  }

  // 2. Remove from IndexedDB users
  try {
    await idbDeleteItem('users', norm);
    await idbDeleteItem('users', email);
  } catch (err) {
    console.error("Failed to remove user from IndexedDB:", err);
  }

  // 3. Remove user document from Firestore
  try {
    await safeFirestoreWrite(async () => {
      const userDocRef = doc(db, 'users', norm);
      await deleteDoc(userDocRef);
    });
  } catch (err) {
    console.warn("[UserStorage] Firestore user delete notice:", err);
  }

  // 4. Remove active logged in user from localStorage if it matches
  try {
    const activeUserStr = safeLocalStorageGet('mm_user');
    if (activeUserStr) {
      const activeUser = JSON.parse(activeUserStr);
      if (activeUser.email?.trim().toLowerCase() === norm || activeUser.id?.trim().toLowerCase() === norm) {
        localStorage.removeItem('mm_user');
      }
    }
  } catch (err) {}

  // 5. Remove orders belonging to this email from localStorage and IndexedDB
  try {
    const rawOrders = safeLocalStorageGet('mm_local_orders');
    if (rawOrders) {
      const orders = JSON.parse(rawOrders);
      if (Array.isArray(orders)) {
        const remainingOrders = orders.filter((o: any) => 
          o.user_id?.trim().toLowerCase() !== norm && 
          o.customer_email?.trim().toLowerCase() !== norm &&
          o.email?.trim().toLowerCase() !== norm
        );
        safeLocalStorageSet('mm_local_orders', JSON.stringify(remainingOrders));
      }
    }
  } catch (err) {}

  // 6. Notify application of updates
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mm_users_updated'));
    window.dispatchEvent(new Event('mm_orders_updated'));
  }
}

/**
 * ==========================================================
 * BLOCKED USERS & FRAUD PREVENTION ENGINE
 * ==========================================================
 */

export function getBlockedIdentifiers(): string[] {
  try {
    const raw = safeLocalStorageGet(LOCAL_BLOCKED_USERS_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    // Also include users whose is_blocked === true from local users store
    const localUsers = getLocalUsers();
    localUsers.forEach(u => {
      if (u.is_blocked) {
        if (u.email) list.push(u.email.toLowerCase().trim());
        if (u.phone) list.push(u.phone.replace(/\D/g, ''));
        if (u.id) list.push(u.id.toLowerCase().trim());
      }
    });
    return Array.from(new Set(list.filter(Boolean)));
  } catch (err) {
    return [];
  }
}

export function isUserBlocked(userOrIdentifier: User | string | null | undefined): boolean {
  if (!userOrIdentifier) return false;

  const blockedList = getBlockedIdentifiers();

  if (typeof userOrIdentifier === 'object') {
    if (userOrIdentifier.is_blocked) return true;
    const email = userOrIdentifier.email?.toLowerCase().trim();
    const phone = userOrIdentifier.phone?.replace(/\D/g, '');
    const cleanPhone = phone && phone.length >= 10 ? phone.slice(-10) : phone;
    const id = userOrIdentifier.id?.toLowerCase().trim();

    if (email && blockedList.some(b => b.toLowerCase() === email)) return true;
    if (id && blockedList.some(b => b.toLowerCase() === id)) return true;
    if (cleanPhone && blockedList.some(b => b.replace(/\D/g, '').endsWith(cleanPhone) || cleanPhone.endsWith(b.replace(/\D/g, '')))) return true;
    return false;
  }

  const raw = String(userOrIdentifier).toLowerCase().trim();
  const rawDigits = raw.replace(/\D/g, '');
  const cleanDigits = rawDigits.length >= 10 ? rawDigits.slice(-10) : rawDigits;

  if (blockedList.includes(raw)) return true;
  if (cleanDigits && blockedList.some(b => b.replace(/\D/g, '').endsWith(cleanDigits) || cleanDigits.endsWith(b.replace(/\D/g, '')))) return true;

  return false;
}

export async function blockUser(userOrIdentifier: User | string, reason: string = 'Spam/Nuisance order prevention'): Promise<void> {
  const normReason = (reason || 'Spam/Nuisance order prevention').trim();
  const now = new Date().toISOString();

  let targetEmail = '';
  let targetPhone = '';
  let targetId = '';

  if (typeof userOrIdentifier === 'object') {
    targetEmail = (userOrIdentifier.email || '').toLowerCase().trim();
    targetPhone = (userOrIdentifier.phone || '').replace(/\D/g, '');
    targetId = (userOrIdentifier.id || '').toLowerCase().trim();
  } else {
    const raw = String(userOrIdentifier).trim();
    if (raw.includes('@')) {
      targetEmail = raw.toLowerCase();
    } else if (/\d{5,}/.test(raw)) {
      targetPhone = raw.replace(/\D/g, '');
    } else {
      targetId = raw.toLowerCase();
    }
  }

  // 1. Update blocked identifiers list in LocalStorage
  const currentBlocked = getBlockedIdentifiers();
  if (targetEmail) currentBlocked.push(targetEmail);
  if (targetPhone) currentBlocked.push(targetPhone);
  if (targetId) currentBlocked.push(targetId);
  const cleanPhone = targetPhone.length >= 10 ? targetPhone.slice(-10) : targetPhone;
  if (cleanPhone) currentBlocked.push(cleanPhone);
  const uniqueBlocked = Array.from(new Set(currentBlocked.filter(Boolean)));
  safeLocalStorageSet(LOCAL_BLOCKED_USERS_KEY, JSON.stringify(uniqueBlocked));

  // 2. Update local users records
  const users = getLocalUsers();
  let updatedAny = false;
  const updatedUsers = users.map(u => {
    const uEmail = (u.email || '').toLowerCase().trim();
    const uPhone = (u.phone || '').replace(/\D/g, '');
    const uId = (u.id || '').toLowerCase().trim();

    const isMatch = (
      (targetEmail && uEmail === targetEmail) ||
      (targetId && uId === targetId) ||
      (cleanPhone && uPhone && (uPhone.endsWith(cleanPhone) || cleanPhone.endsWith(uPhone)))
    );

    if (isMatch) {
      updatedAny = true;
      return {
        ...u,
        is_blocked: true,
        blocked_reason: normReason,
        blocked_at: now,
        unblock_request_status: 'none' as const
      };
    }
    return u;
  });

  if (!updatedAny && (targetEmail || targetPhone || targetId)) {
    // If not in local users, create a block record
    updatedUsers.push({
      id: targetId || targetEmail || `blocked_${cleanPhone || Date.now()}`,
      role: 'customer',
      name: 'Blocked User',
      phone: targetPhone,
      email: targetEmail,
      is_blocked: true,
      blocked_reason: normReason,
      blocked_at: now,
      unblock_request_status: 'none',
      created_at: now
    });
  }

  safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(updatedUsers));

  // 3. Update current active user session if it matches
  try {
    const activeStr = safeLocalStorageGet('mm_user');
    if (activeStr) {
      const activeUser = JSON.parse(activeStr);
      if (isUserBlocked(activeUser)) {
        const updatedActive = {
          ...activeUser,
          is_blocked: true,
          blocked_reason: normReason,
          blocked_at: now,
          unblock_request_status: 'none'
        };
        safeLocalStorageSet('mm_user', JSON.stringify(updatedActive));
      }
    }
  } catch (e) {}

  // 4. Background sync to Firestore 'blocked_users' & 'users'
  if (!isQuotaExceeded()) {
    try {
      const docKey = (targetEmail || cleanPhone || targetId).replace(/[^a-zA-Z0-9_@.-]/g, '_');
      await safeFirestoreWrite(async () => {
        await setDoc(doc(db, 'blocked_users', docKey), {
          identifier: docKey,
          email: targetEmail,
          phone: targetPhone,
          userId: targetId,
          reason: normReason,
          blocked_at: now
        }, { merge: true });

        if (targetEmail && !targetEmail.endsWith('@mmsolution.in')) {
          await setDoc(doc(db, 'users', targetEmail), {
            is_blocked: true,
            blocked_reason: normReason,
            blocked_at: now,
            unblock_request_status: 'none'
          }, { merge: true });
        }
      });
    } catch (fsErr) {
      console.warn('[UserStorage] Firestore block user notice:', fsErr);
    }
  }

  // 5. Dispatch real-time events
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mm_users_updated'));
    window.dispatchEvent(new Event('mm_blocked_status_updated'));
  }
}

export async function unblockUser(userOrIdentifier: User | string): Promise<void> {
  let targetEmail = '';
  let targetPhone = '';
  let targetId = '';

  if (typeof userOrIdentifier === 'object') {
    targetEmail = (userOrIdentifier.email || '').toLowerCase().trim();
    targetPhone = (userOrIdentifier.phone || '').replace(/\D/g, '');
    targetId = (userOrIdentifier.id || '').toLowerCase().trim();
  } else {
    const raw = String(userOrIdentifier).trim();
    if (raw.includes('@')) {
      targetEmail = raw.toLowerCase();
    } else if (/\d{5,}/.test(raw)) {
      targetPhone = raw.replace(/\D/g, '');
    } else {
      targetId = raw.toLowerCase();
    }
  }

  const cleanPhone = targetPhone.length >= 10 ? targetPhone.slice(-10) : targetPhone;

  // 1. Remove from blocked identifiers list in LocalStorage
  const currentBlocked = getBlockedIdentifiers();
  const filteredBlocked = currentBlocked.filter(b => {
    const norm = b.toLowerCase().trim();
    if (targetEmail && norm === targetEmail) return false;
    if (targetId && norm === targetId) return false;
    if (cleanPhone && norm.replace(/\D/g, '').endsWith(cleanPhone)) return false;
    return true;
  });
  safeLocalStorageSet(LOCAL_BLOCKED_USERS_KEY, JSON.stringify(filteredBlocked));

  // 2. Update local users store
  const users = getLocalUsers();
  const updatedUsers = users.map(u => {
    const uEmail = (u.email || '').toLowerCase().trim();
    const uPhone = (u.phone || '').replace(/\D/g, '');
    const uId = (u.id || '').toLowerCase().trim();

    const isMatch = (
      (targetEmail && uEmail === targetEmail) ||
      (targetId && uId === targetId) ||
      (cleanPhone && uPhone && (uPhone.endsWith(cleanPhone) || cleanPhone.endsWith(uPhone)))
    );

    if (isMatch) {
      return {
        ...u,
        is_blocked: false,
        blocked_reason: '',
        blocked_at: '',
        unblock_request_status: 'approved' as const
      };
    }
    return u;
  });
  safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(updatedUsers));

  // 3. Update current active user session if it matches
  try {
    const activeStr = safeLocalStorageGet('mm_user');
    if (activeStr) {
      const activeUser = JSON.parse(activeStr);
      const activeEmail = (activeUser.email || '').toLowerCase().trim();
      const activePhone = (activeUser.phone || '').replace(/\D/g, '');
      const activeId = (activeUser.id || '').toLowerCase().trim();

      const isMatch = (
        (targetEmail && activeEmail === targetEmail) ||
        (targetId && activeId === targetId) ||
        (cleanPhone && activePhone && (activePhone.endsWith(cleanPhone) || cleanPhone.endsWith(activePhone)))
      );

      if (isMatch) {
        const updatedActive = {
          ...activeUser,
          is_blocked: false,
          blocked_reason: '',
          blocked_at: '',
          unblock_request_status: 'approved'
        };
        safeLocalStorageSet('mm_user', JSON.stringify(updatedActive));
      }
    }
  } catch (e) {}

  // 4. Update unblock requests status to approved
  const requests = getLocalUnblockRequests();
  const updatedRequests = requests.map(req => {
    const reqEmail = req.user_email.toLowerCase().trim();
    const reqPhone = req.user_phone.replace(/\D/g, '');
    const isMatch = (
      (targetEmail && reqEmail === targetEmail) ||
      (targetId && req.user_id.toLowerCase().trim() === targetId) ||
      (cleanPhone && reqPhone && reqPhone.endsWith(cleanPhone))
    );
    if (isMatch) {
      return {
        ...req,
        status: 'approved' as const,
        reviewed_at: new Date().toISOString(),
        reviewed_by: 'MM Solution Admin'
      };
    }
    return req;
  });
  safeLocalStorageSet(LOCAL_UNBLOCK_REQUESTS_KEY, JSON.stringify(updatedRequests));

  // 5. Firestore sync
  if (!isQuotaExceeded()) {
    try {
      const docKey = (targetEmail || cleanPhone || targetId).replace(/[^a-zA-Z0-9_@.-]/g, '_');
      await safeFirestoreWrite(async () => {
        await deleteDoc(doc(db, 'blocked_users', docKey)).catch(() => {});
        if (targetEmail && !targetEmail.endsWith('@mmsolution.in')) {
          await setDoc(doc(db, 'users', targetEmail), {
            is_blocked: false,
            blocked_reason: '',
            unblock_request_status: 'approved'
          }, { merge: true });
        }
      });
    } catch (fsErr) {
      console.warn('[UserStorage] Firestore unblock notice:', fsErr);
    }
  }

  // 6. Notify app components
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mm_users_updated'));
    window.dispatchEvent(new Event('mm_blocked_status_updated'));
    window.dispatchEvent(new Event('mm_unblock_requests_updated'));
  }
}

/**
 * ==========================================================
 * UNBLOCK REQUESTS MANAGEMENT
 * ==========================================================
 */

export function getLocalUnblockRequests(): UnblockRequest[] {
  try {
    const raw = safeLocalStorageGet(LOCAL_UNBLOCK_REQUESTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

export async function submitUnblockRequest(
  user: Partial<User> & { email?: string; phone?: string; name?: string },
  reason: string
): Promise<{ success: boolean; message: string }> {
  const normReason = reason.trim();
  if (!normReason) {
    return { success: false, message: 'Please provide a reason or note for your unblock request.' };
  }

  const now = new Date().toISOString();
  const userEmail = (user.email || '').trim();
  const userPhone = (user.phone || '').trim();
  const userName = user.name || 'Customer';
  const userId = user.id || userEmail || userPhone || `user_${Date.now()}`;
  const requestId = `unblock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

  const newRequest: UnblockRequest = {
    id: requestId,
    user_id: userId,
    user_email: userEmail,
    user_phone: userPhone,
    user_name: userName,
    restaurant_name: user.restaurant_name,
    reason: normReason,
    status: 'pending',
    created_at: now
  };

  // 1. Save to local unblock requests
  const requests = getLocalUnblockRequests();
  // Filter out older pending requests for the same user
  const filtered = requests.filter(r => 
    !(r.user_email && userEmail && r.user_email.toLowerCase() === userEmail.toLowerCase()) &&
    !(r.user_phone && userPhone && r.user_phone.replace(/\D/g, '') === userPhone.replace(/\D/g, ''))
  );
  filtered.unshift(newRequest);
  safeLocalStorageSet(LOCAL_UNBLOCK_REQUESTS_KEY, JSON.stringify(filtered));

  // 2. Update user state locally
  const users = getLocalUsers();
  const updatedUsers = users.map(u => {
    const isMatch = (
      (userEmail && u.email && u.email.toLowerCase() === userEmail.toLowerCase()) ||
      (userPhone && u.phone && u.phone.replace(/\D/g, '') === userPhone.replace(/\D/g, '')) ||
      (u.id && u.id === userId)
    );
    if (isMatch) {
      return {
        ...u,
        unblock_request_status: 'pending' as const,
        unblock_request_reason: normReason,
        unblock_requested_at: now
      };
    }
    return u;
  });
  safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(updatedUsers));

  // 3. Update current active user if matches
  try {
    const activeStr = safeLocalStorageGet('mm_user');
    if (activeStr) {
      const activeUser = JSON.parse(activeStr);
      const updatedActive = {
        ...activeUser,
        unblock_request_status: 'pending',
        unblock_request_reason: normReason,
        unblock_requested_at: now
      };
      safeLocalStorageSet('mm_user', JSON.stringify(updatedActive));
    }
  } catch (e) {}

  // 4. Save to Firestore 'unblock_requests'
  if (!isQuotaExceeded()) {
    try {
      await safeFirestoreWrite(async () => {
        await setDoc(doc(db, 'unblock_requests', requestId), newRequest, { merge: true });
        if (userEmail && !userEmail.endsWith('@mmsolution.in')) {
          await setDoc(doc(db, 'users', userEmail.toLowerCase()), {
            unblock_request_status: 'pending',
            unblock_request_reason: normReason,
            unblock_requested_at: now
          }, { merge: true });
        }
      });
    } catch (fsErr) {
      console.warn('[UserStorage] Firestore unblock request notice:', fsErr);
    }
  }

  // 5. Dispatch real-time events
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mm_users_updated'));
    window.dispatchEvent(new Event('mm_unblock_requests_updated'));
  }

  return { 
    success: true, 
    message: 'Your unblock request has been submitted to MM Solution administrator. We will review it shortly.' 
  };
}

export async function hydrateUnblockRequests(): Promise<UnblockRequest[]> {
  const local = getLocalUnblockRequests();

  if (!isQuotaExceeded()) {
    try {
      const snap = await getDocs(collection(db, 'unblock_requests')).catch(() => null);
      if (snap && !snap.empty) {
        const cloudRequests: UnblockRequest[] = [];
        snap.forEach(docSnap => {
          cloudRequests.push({ id: docSnap.id, ...docSnap.data() } as UnblockRequest);
        });

        // Merge cloud and local
        const map = new Map<string, UnblockRequest>();
        local.forEach(r => map.set(r.id, r));
        cloudRequests.forEach(r => map.set(r.id, r));
        const merged = Array.from(map.values()).sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        safeLocalStorageSet(LOCAL_UNBLOCK_REQUESTS_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch (e) {}
  }

  return local;
}

export async function approveUnblockRequest(requestId: string, userIdentifier: string): Promise<void> {
  // Unblock the user
  await unblockUser(userIdentifier);

  // Mark request as approved in local store
  const requests = getLocalUnblockRequests();
  const updated = requests.map(r => {
    if (r.id === requestId) {
      return {
        ...r,
        status: 'approved' as const,
        reviewed_at: new Date().toISOString(),
        reviewed_by: 'MM Solution Admin'
      };
    }
    return r;
  });
  safeLocalStorageSet(LOCAL_UNBLOCK_REQUESTS_KEY, JSON.stringify(updated));

  // Sync to Firestore
  if (!isQuotaExceeded()) {
    try {
      await safeFirestoreWrite(async () => {
        await setDoc(doc(db, 'unblock_requests', requestId), {
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: 'MM Solution Admin'
        }, { merge: true });
      });
    } catch (e) {}
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mm_unblock_requests_updated'));
    window.dispatchEvent(new Event('mm_users_updated'));
    window.dispatchEvent(new Event('mm_blocked_status_updated'));
  }
}

export async function rejectUnblockRequest(requestId: string, userIdentifier: string, adminNotes?: string): Promise<void> {
  const now = new Date().toISOString();
  const requests = getLocalUnblockRequests();
  const updated = requests.map(r => {
    if (r.id === requestId) {
      return {
        ...r,
        status: 'rejected' as const,
        reviewed_at: now,
        reviewed_by: 'MM Solution Admin',
        admin_notes: adminNotes || 'Request declined by administrator'
      };
    }
    return r;
  });
  safeLocalStorageSet(LOCAL_UNBLOCK_REQUESTS_KEY, JSON.stringify(updated));

  // Update user store
  const users = getLocalUsers();
  const updatedUsers = users.map(u => {
    const raw = String(userIdentifier).toLowerCase();
    if (
      (u.email && u.email.toLowerCase() === raw) ||
      (u.id && u.id.toLowerCase() === raw) ||
      (u.phone && u.phone.includes(raw))
    ) {
      return {
        ...u,
        unblock_request_status: 'rejected' as const
      };
    }
    return u;
  });
  safeLocalStorageSet(LOCAL_USERS_KEY, JSON.stringify(updatedUsers));

  // Sync to Firestore
  if (!isQuotaExceeded()) {
    try {
      await safeFirestoreWrite(async () => {
        await setDoc(doc(db, 'unblock_requests', requestId), {
          status: 'rejected',
          reviewed_at: now,
          reviewed_by: 'MM Solution Admin',
          admin_notes: adminNotes || 'Request declined by administrator'
        }, { merge: true });
      });
    } catch (e) {}
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mm_unblock_requests_updated'));
    window.dispatchEvent(new Event('mm_users_updated'));
  }
}



