import { create } from 'zustand';
import { User } from '../types';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { safeLocalStorageGet, safeLocalStorageSet, safeLocalStorageRemove } from '../lib/safeStorage';

interface AppState {
  user: User | null;
  loading: boolean;
  language: 'en' | 'kn';
  theme: 'light' | 'dark';
  setUser: (user: User | null) => void;
  initializeAuth: () => void;
  login: (user: User) => void;
  logout: () => void;
  setLanguage: (lang: 'en' | 'kn') => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
}

const getInitialTheme = (): 'light' => {
  return 'light';
};

const applyThemeClass = (_theme?: string) => {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('dark');
  }
};

const initialTheme = 'light' as const;
applyThemeClass();

const getInitialUser = (): User | null => {
  const savedSession = safeLocalStorageGet('mm_session');
  if (savedSession) {
    try {
      return JSON.parse(savedSession) as User;
    } catch (e) {
      return null;
    }
  }
  return null;
};

export const useStore = create<AppState>((set, get) => ({
  user: getInitialUser(),
  loading: false,
  language: (safeLocalStorageGet('mm_lang') as 'en' | 'kn') || 'en',
  theme: initialTheme,
  setLanguage: (lang) => {
    safeLocalStorageSet('mm_lang', lang);
    set({ language: lang });
  },
  setTheme: (theme) => {
    safeLocalStorageSet('mm_theme', 'light');
    applyThemeClass('light');
    set({ theme: 'light' });
  },
  toggleTheme: () => {
    safeLocalStorageSet('mm_theme', 'light');
    applyThemeClass('light');
    set({ theme: 'light' });
  },
  setUser: (user) => {
    set({ user });
    if (user) {
      safeLocalStorageSet('mm_session', JSON.stringify(user));
    } else {
      safeLocalStorageRemove('mm_session');
    }
  },
  login: (user) => {
    set({ user });
    safeLocalStorageSet('mm_session', JSON.stringify(user));
  },
  logout: () => {
    set({ user: null });
    safeLocalStorageRemove('mm_session');
    safeLocalStorageRemove('mm_last_typed_p');
    sessionStorage.removeItem('mm_tracker_session_id');
    sessionStorage.removeItem('mm_session_start_time');
  },
  initializeAuth: () => {
    const savedSession = safeLocalStorageGet('mm_session');
    if (savedSession) {
      try {
        const sessionUser = JSON.parse(savedSession) as User;
        set({ user: sessionUser, loading: false });
        
        // Refresh from firestore in the background if possible, but keep local session on missing doc
        if (sessionUser && sessionUser.id && typeof sessionUser.id === 'string' && sessionUser.id.trim() && !sessionUser.id.startsWith('guest_')) {
          try {
            const cleanId = sessionUser.id.trim().toLowerCase();
            const docRef = doc(db, 'users', cleanId);
            const getDocPromise = getDoc(docRef).catch((err) => {
              const errMsg = err instanceof Error ? err.message : String(err);
              console.warn('[Store] Background user revalidation notice:', errMsg);
              return null;
            });
            const timeoutPromise = new Promise<null>((res) => setTimeout(() => res(null), 1000));

            Promise.race([getDocPromise, timeoutPromise]).then((docSnap: any) => {
              if (docSnap && typeof docSnap.exists === 'function' && docSnap.exists()) {
                const updatedUser = { id: docSnap.id, ...docSnap.data() } as User;
                set({ user: updatedUser });
                safeLocalStorageSet('mm_session', JSON.stringify(updatedUser));
              }
            }).catch(() => {});
          } catch (docErr) {
            console.warn('[Store] Document reference creation notice:', docErr);
          }
        }
      } catch (e) {
        console.error("Failed to parse saved session", e);
        safeLocalStorageRemove('mm_session');
        set({ user: null, loading: false });
      }
    } else {
      set({ user: null, loading: false });
    }
  }
}));
