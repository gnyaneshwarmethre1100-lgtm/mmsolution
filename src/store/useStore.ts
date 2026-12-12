import { create } from 'zustand';
import { onIdTokenChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { safeLocalStorageGet, safeLocalStorageRemove, safeLocalStorageSet } from '../lib/safeStorage';
import type { User } from '../types';

type Language = 'en' | 'kn';
type State = {
  user: User | null;
  loading: boolean;
  language: Language;
  setLanguage: (language: Language) => void;
  logout: () => Promise<void>;
};
export const useStore = create<State>((set) => ({
  user: null,
  loading: true,
  language: safeLocalStorageGet('mm_lang') === 'kn' ? 'kn' : 'en',
  setLanguage(language) {
    safeLocalStorageSet('mm_lang', language);
    set({ language });
  },
  async logout() {
    await signOut(auth);
  },
}));

for (const key of ['mm_session', 'mm_last_typed_p']) safeLocalStorageRemove(key);
let revision = 0;
onIdTokenChanged(auth, async (account) => {
  const current = ++revision;
  if (!account?.emailVerified || !account.email) {
    useStore.setState({ user: null, loading: false });
    return;
  }
  const email = account.email.toLowerCase();
  const token = await account.getIdTokenResult().catch(() => null);
  if (current !== revision) return;
  const user: User = {
    id: email,
    email,
    role: token?.claims.admin === true ? 'admin' : 'customer',
    name: account.displayName || '',
    phone: account.phoneNumber || '',
    created_at: account.metadata.creationTime || '',
  };
  useStore.setState({ user, loading: false });
  const profile = await getDoc(doc(db, 'users', email)).catch(() => null);
  if (profile?.exists() && current === revision) {
    const data = profile.data();
    useStore.setState({
      user: {
        ...user,
        phone: data.phone || user.phone,
        name: data.name || user.name,
        is_blocked: data.is_blocked === true,
        restaurant_name: data.restaurant_name,
        address_line: data.address_line,
        pincode: data.pincode,
      },
    });
  }
});
