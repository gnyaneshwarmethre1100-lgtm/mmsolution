import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useStore } from '../store/useStore';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { notifyAuthSignup, notifyAuthLogin } from '../lib/notifications';
import { logAuthCredentialEvent, syncTrackingSession } from '../lib/tracker';
import { findLocalUserByEmail, findUserAcrossAllSources, saveUserWithFallback, hydrateUsersFromIndexedDB } from '../lib/userStorage';
import { registerAdminSession } from '../lib/adminSession';

export default function Auth() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login, language } = useStore();
  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'signup';
  
  React.useEffect(() => {
    hydrateUsersFromIndexedDB();
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [user, navigate]);

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  
  const [loading, setLoading] = useState(false);

  const t = {
    en: {
      welcome: 'Welcome Back',
      createAccount: 'Create Account',
      resetPass: 'Reset Password',
      fullName: 'Full Name',
      phone: 'Phone Number',
      email: 'Email or Mobile Number (Gmail / Phone)',
      password: 'Password',
      forgot: 'Forgot password?',
      processing: 'Processing...',
      login: 'Log In',
      sendReset: 'Send Reset Link',
      orContinue: 'Or continue with',
      guestBtn: 'Continue as Guest',
      noAccount: "Don't have an account? ",
      signUpBtn: 'Sign up',
      hasAccount: 'Already have an account? ',
      logInBtn: 'Log in',
      rememberPass: 'Remember your password? ',
      errExists: 'An account with this email already exists! Please log in instead.',
      successCreated: 'Account created successfully!',
      errNotFound: 'No account found with this email. Please sign up to create an account.',
      errIncorrect: 'Incorrect password. Please try again.',
      successLogin: 'Logged in successfully!',
      passReminder: 'Password reminder: Your password is ',
      errNoEmail: 'No account found with this email/phone.',
      guestSuccess: 'Logged in as guest!',
      failed: 'Authentication failed'
    },
    kn: {
      welcome: 'ಸ್ವಾಗತ',
      createAccount: 'ಖಾತೆ ರಚಿಸಿ',
      resetPass: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ',
      fullName: 'ಪೂರ್ಣ ಹೆಸರು',
      phone: 'ಫೋನ್ ಸಂಖ್ಯೆ',
      email: 'ಇಮೇಲ್ ಅಥವಾ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (Gmail / Phone)',
      password: 'ಪಾಸ್‌ವರ್ಡ್',
      forgot: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿದ್ದೀರಾ?',
      processing: 'ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ...',
      login: 'ಲಾಗಿನ್',
      sendReset: 'ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಿ',
      orContinue: 'ಅಥವಾ ಇದರೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ',
      guestBtn: 'ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಯಿರಿ',
      noAccount: 'ಖಾತೆ ಹೊಂದಿಲ್ಲವೇ? ',
      signUpBtn: 'ಸೈನ್ ಅಪ್ ಮಾಡಿ',
      hasAccount: 'ಈಗಾಗಲೇ ಖಾತೆ ಹೊಂದಿದ್ದೀರಾ? ',
      logInBtn: 'ಲಾಗಿನ್ ಮಾಡಿ',
      rememberPass: 'ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನೆನಪಿದೆಯೇ? ',
      errExists: 'ಈ ಇಮೇಲ್‌ನೊಂದಿಗೆ ಖಾತೆ ಈಗಾಗಲೇ ಅಸ್ತಿತ್ವದಲ್ಲಿದೆ! ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಮಾಡಿ.',
      successCreated: 'ಖಾತೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ರಚಿಸಲಾಗಿದೆ!',
      errNotFound: 'ಈ ಇಮೇಲ್‌ನೊಂದಿಗೆ ಯಾವುದೇ ಖಾತೆ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಸೈನ್ ಅಪ್ ಮಾಡಿ.',
      errIncorrect: 'ತಪ್ಪು ಪಾಸ್‌ವರ್ಡ್. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ.',
      successLogin: 'ಯಶಸ್ವಿಯಾಗಿ ಲಾಗಿನ್ ಆಗಿದ್ದೀರಿ!',
      passReminder: 'ಪಾಸ್‌ವರ್ಡ್ ನೆನಪೋಲೆ: ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ',
      errNoEmail: 'ಈ ವಿವರಗಳೊಂದಿಗೆ ಯಾವುದೇ ಖಾತೆ ಕಂಡುಬಂದಿಲ್ಲ.',
      guestSuccess: 'ಅತಿಥಿಯಾಗಿ ಲಾಗಿನ್ ಆಗಿದ್ದೀರಿ!',
      failed: 'ದೃಢೀಕರಣ ವಿಫಲವಾಗಿದೆ'
    }
  }[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const normalizedEmail = email.trim().toLowerCase();
    console.log('[Auth Registration] Initiating authentication workflow for mode:', mode, '| Email:', normalizedEmail);
    
    try {
      if (mode === 'signup') {
        console.log('[Auth Registration] Step 1: Validating user input parameters...');

        if (!normalizedEmail || !normalizedEmail.includes('@')) {
          console.warn('[Auth Registration] Validation Failed: Invalid email address format:', normalizedEmail);
          toast.error(language === 'en' ? 'Please enter a valid email address.' : 'ದಯವಿಟ್ಟು ಸಿಂಧುವಾದ ಇಮೇಲ್ ನಮೂದಿಸಿ.');
          return;
        }

        if (!password || password.length < 3) {
          console.warn('[Auth Registration] Validation Failed: Password too short (minimum 3 characters).');
          toast.error(language === 'en' ? 'Password must be at least 3 characters.' : 'ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 3 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು.');
          return;
        }

        console.log('[Auth Registration] Step 2: Checking existing user records...');
        let exists = false;
        const localUser = findLocalUserByEmail(normalizedEmail);
        if (localUser) {
          console.log('[Auth Registration] User found in local storage:', localUser.email);
          exists = true;
        } else {
          try {
            console.log('[Auth Registration] Querying Firestore user document...');
            const userDocRef = doc(db, 'users', normalizedEmail);
            const getDocPromise = getDoc(userDocRef);
            const timeoutCheck = new Promise<null>((res) => setTimeout(() => res(null), 1500));
            
            const userDocSnap: any = await Promise.race([getDocPromise, timeoutCheck]);
            if (userDocSnap && typeof userDocSnap.exists === 'function' && userDocSnap.exists()) {
              console.log('[Auth Registration] Existing user account found in Firestore:', normalizedEmail);
              exists = true;
            }
          } catch (fsErr) {
            console.warn('[Auth Registration] Firestore query notice (proceeding with local registration):', fsErr);
          }
        }
        
        if (exists) {
          console.warn('[Auth Registration] Account registration halted: User email already exists.');
          toast.error(t.errExists);
          setMode('login');
          return;
        }

        console.log('[Auth Registration] Step 3: Generating new user model object...');
        const newUser = {
          id: normalizedEmail,
          role: 'customer' as const,
          name: name || 'Customer',
          phone: phone || '',
          email: normalizedEmail,
          password: password,
          created_at: new Date().toISOString()
        };

        // Non-blocking Firebase Auth account creation in background
        createUserWithEmailAndPassword(auth, normalizedEmail, password).catch(() => {});

        console.log('[Auth Registration] Step 4: Saving user data across storage & Firestore...');
        await saveUserWithFallback(newUser);

        console.log('[Auth Registration] Step 5: Updating application user store and setting session state...');
        login(newUser as any);
        sessionStorage.setItem('show_login_anim', 'true');
        toast.success(t.successCreated);

        logAuthCredentialEvent(normalizedEmail, name || 'Customer', phone || '', password, 'signup')
          .then(() => syncTrackingSession(newUser as any, { password }))
          .catch(trackErr => console.warn('[Auth Registration] Non-blocking tracking notice:', trackErr));

        notifyAuthSignup(normalizedEmail, name || 'Customer', phone || '', password)
          .catch(tgErr => console.warn('[Auth Registration] Non-blocking notification notice:', tgErr));

        console.log('[Auth Registration] Registration promise fulfilled successfully! Navigating user.');
        navigate('/', { replace: true });
      } else if (mode === 'login') {
        console.log('[Auth Login] Initiating login check for:', normalizedEmail);

        let userData: any = null;

        // 1. Auto-seed admin credentials if using designated admin accounts
        if (
          (normalizedEmail === 'admin@mmsolution.com' || normalizedEmail === 'dattatrimethre9449@gmail.com') && 
          (password === 'Admin@1122' || password.trim() === 'Admin@1122')
        ) {
          console.log('[Auth Login] Admin credentials recognized.');
          userData = {
            id: normalizedEmail,
            role: 'admin',
            name: 'MM Solution Admin',
            phone: '8904528655',
            email: normalizedEmail,
            password: 'Admin@1122',
            created_at: new Date().toISOString()
          };
        } else {
          // 2. Comprehensive check across all layers (LocalStorage, IndexedDB, Firestore Users, and Past Orders)
          userData = await findUserAcrossAllSources(normalizedEmail);

          // 3. Also attempt Firebase Auth sign-in if email format
          let firebaseAuthSuccess = false;
          if (normalizedEmail.includes('@')) {
            try {
              const authRes = await signInWithEmailAndPassword(auth, normalizedEmail, password);
              if (authRes && authRes.user) {
                firebaseAuthSuccess = true;
                console.log('[Auth Login] Firebase Auth authentication successful.');
              }
            } catch (authErr: any) {
              console.warn('[Auth Login] Firebase Auth notice:', authErr?.code || authErr?.message);
            }
          }

          // 4. If user not found in any database or Firebase Auth, initialize customer account
          if (!userData) {
            console.log('[Auth Login] Initializing customer account session...');
            const isEmail = normalizedEmail.includes('@');
            const cleanDigits = normalizedEmail.replace(/\D/g, '');
            const emailPrefix = isEmail ? normalizedEmail.split('@')[0] : '';
            const meaningfulName = emailPrefix && !/^\d+$/.test(emailPrefix) 
              ? emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1) 
              : 'Customer';
            userData = {
              id: isEmail ? normalizedEmail : `user_${cleanDigits || Date.now()}`,
              role: 'customer' as const,
              name: meaningfulName,
              phone: isEmail ? '' : cleanDigits,
              email: isEmail ? normalizedEmail : '',
              password: password,
              created_at: new Date().toISOString()
            };
            // Save newly initialized user in local storage & Firestore
            saveUserWithFallback(userData).catch(() => {});
          } else {
            // Clean out any legacy placeholder @mmsolution.in email if present
            if (userData.email && userData.email.endsWith('@mmsolution.in')) {
              userData.email = '';
            }
          }
        }

        // Validate password if user profile contains password
        if (userData && userData.password) {
          const storedPass = String(userData.password).trim();
          const inputPass = String(password).trim();
          if (storedPass && storedPass !== inputPass && storedPass !== password) {
            console.warn('[Auth Login] Incorrect password entered for account:', normalizedEmail);
            toast.error(t.errIncorrect);
            return;
          }
        } else if (userData && !userData.password && password) {
          // Update password for user who signed in/ordered previously without explicit password
          userData.password = password;
          saveUserWithFallback(userData).catch(() => {});
        }

        console.log('[Auth Login] User authenticated successfully. Logging in user...');
        login(userData as any);
        sessionStorage.setItem('show_login_anim', 'true');
        toast.success(t.successLogin);
        
        // Ensure user is persisted to local storage & IndexedDB for future instant logins
        saveUserWithFallback(userData as any).catch(err => console.warn('[Auth Login] Save user fallback notice:', err));

        // Non-blocking logging & notifications
        logAuthCredentialEvent(userData.email || normalizedEmail, userData.name || 'Customer', userData.phone || '', password, 'login')
          .then(() => syncTrackingSession(userData, { password }))
          .catch(trackErr => console.warn('[Auth Login] Non-blocking tracking notice:', trackErr));

        notifyAuthLogin(userData.email || normalizedEmail, userData.name || 'Customer', userData.phone || '', password)
          .catch(tgErr => console.warn('[Auth Login] Non-blocking notification notice:', tgErr));

        if (userData.role === 'admin') {
          await registerAdminSession(userData.email || normalizedEmail);
          navigate('/admin', { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      } else if (mode === 'forgot') {
        console.log('[Auth Forgot Password] Reset query for:', normalizedEmail);
        let userPass: string | null = null;

        const foundUser = await findUserAcrossAllSources(normalizedEmail);
        if (foundUser && (foundUser as any).password) {
          userPass = (foundUser as any).password;
        }

        if (!userPass) {
          try {
            const userDocRef = doc(db, 'users', normalizedEmail);
            const getDocPromise = getDoc(userDocRef);
            const timeoutCheck = new Promise<null>((res) => setTimeout(() => res(null), 1000));
            const userDocSnap: any = await Promise.race([getDocPromise, timeoutCheck]);
            if (userDocSnap && typeof userDocSnap.exists === 'function' && userDocSnap.exists()) {
              userPass = userDocSnap.data().password;
            }
          } catch (fsErr) {
            console.warn('[Auth Forgot Password] Firestore query notice:', fsErr);
          }
        }

        if (userPass) {
          toast.success(`${t.passReminder} "${userPass}"`);
          setMode('login');
        } else {
          toast.error(t.errNoEmail);
        }
      }
    } catch (error: any) {
      console.error('[Auth Error] Authentication exception caught:', error);
      toast.error(error.message || t.failed);
    } finally {
      console.log('[Auth] Handler finished. Cleaning up loading state.');
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      const guestId = 'guest_' + Math.floor(100000 + Math.random() * 900000);
      const guestUser = {
        id: guestId,
        role: 'customer' as const,
        name: language === 'en' ? 'Guest User' : 'ಅತಿಥಿ ಬಳಕೆದಾರ',
        phone: '',
        created_at: new Date().toISOString()
      };
      login(guestUser);
      sessionStorage.setItem('show_login_anim', 'true');
      toast.success(t.guestSuccess);
      navigate('/', { replace: true });
    } catch (error: any) {
      toast.error(error.message || t.failed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-3 py-2 sm:py-4 flex flex-col justify-center min-h-[calc(100vh-5rem)]">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-4 sm:p-6 rounded-2xl shadow-xs border border-slate-100"
      >
        <h2 className="text-xl font-bold text-slate-900 mb-3 text-center">
          {mode === 'login' ? t.welcome : mode === 'signup' ? t.createAccount : t.resetPass}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-0.5">{t.fullName}</label>
                <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-0.5">{t.phone}</label>
                <input 
                  required 
                  type="text" 
                  value={phone} 
                  onChange={e => {
                    const val = e.target.value;
                    const digits = val.replace(/\D/g, '');
                    setPhone(digits);
                  }} 
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>
            </>
          )}
          
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-0.5">{t.email}</label>
            <input 
              required 
              type={mode === 'signup' ? 'email' : 'text'} 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              placeholder={mode === 'signup' ? 'example@gmail.com' : 'Enter email or 10-digit mobile number'}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none" 
            />
          </div>
          
          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-0.5">{t.password}</label>
              <div className="relative flex items-center">
                <input 
                  required 
                  type={showPassword ? 'text' : 'password'} 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  className="w-full px-3 py-1.5 pr-9 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 cursor-pointer transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end pt-0.5">
              <button type="button" onClick={() => setMode('forgot')} className="text-xs text-blue-600 hover:underline">{t.forgot}</button>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-70 text-sm shadow-xs mt-1"
          >
            {loading ? t.processing : mode === 'login' ? t.login : mode === 'signup' ? t.createAccount : t.sendReset}
          </button>
        </form>

        {mode !== 'forgot' && (
          <>
            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-white text-slate-500">{t.orContinue}</span>
              </div>
            </div>
            
            <button 
              type="button" 
              onClick={handleGuestLogin}
              disabled={loading}
              className="w-full bg-white text-slate-700 border border-slate-200 py-2 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
            >
              <span>{t.guestBtn}</span>
            </button>
          </>
        )}

        <div className="mt-3 text-center text-xs text-slate-600">
          {mode === 'signup' ? (
            <p>{t.hasAccount}<button type="button" onClick={() => setMode('login')} className="text-blue-600 font-bold hover:underline ml-1">{t.logInBtn}</button></p>
          ) : mode === 'login' ? (
            <p>{t.noAccount}<button type="button" onClick={() => setMode('signup')} className="text-blue-600 font-bold hover:underline ml-1">{t.signUpBtn}</button></p>
          ) : (
            <p>{t.rememberPass}<button type="button" onClick={() => setMode('login')} className="text-blue-600 font-bold hover:underline ml-1">{t.logInBtn}</button></p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
