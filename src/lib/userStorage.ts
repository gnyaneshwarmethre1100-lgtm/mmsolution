import { db, safeFirestoreWrite, isQuotaExceeded } from './firebase';
import { doc, setDoc, deleteDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { User } from '../types';
import { idbSaveItem, idbGetAll, idbDeleteItem } from './idbStorage';
import { safeLocalStorageGet, safeLocalStorageSet } from './safeStorage';
import { getLocalOrders } from './orderStorage';

const LOCAL_USERS_KEY = 'mm_local_users';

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


