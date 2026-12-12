import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { Navigate, useSearchParams, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useStore } from '../store/useStore';
import { Droplet } from 'lucide-react';
export default function Auth() {
  const { user, language } = useStore();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const en = language === 'en';
  const registering = useLocation().pathname === '/register';
  if (user)
    return (
      <Navigate
        replace
        to={
          params.get('next') === 'contact'
            ? '/contact'
            : params.get('next') === 'cart'
              ? '/cart'
              : user.role === 'admin'
                ? '/admin'
                : '/order'
        }
      />
    );
  return (
    <div className="max-w-md mx-auto my-20 p-9 bg-white rounded-3xl shadow-xl text-center space-y-6">
      <Droplet className="mx-auto text-blue-600" size={48} />
      <h1 className="text-3xl font-bold">
        {en ? (registering ? 'Create your account' : 'Sign in to MM Solution') : 'ಲಾಗಿನ್ ಮಾಡಿ'}
      </h1>
      <p>
        {en
          ? 'Use your Google account to order bottles and track deliveries.'
          : 'ಆರ್ಡರ್ ಮಾಡಲು ನಿಮ್ಮ Google ಖಾತೆಯನ್ನು ಬಳಸಿ.'}
      </p>
      <button
        disabled={busy}
        className="water-button mx-auto"
        onClick={async () => {
          setBusy(true);
          try {
            await signInWithPopup(auth, new GoogleAuthProvider());
          } catch {
            setError(en ? 'Sign-in did not finish. Allow pop-ups and try again.' : 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.');
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? '…' : en ? 'Continue with Google' : 'Google ಮೂಲಕ ಮುಂದುವರಿಯಿರಿ'}
      </button>
      <p role="alert">{error}</p>
    </div>
  );
}
