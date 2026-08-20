import toast from 'react-hot-toast';

export const isGuestUser = (user: any): boolean => {
  if (!user) return true;
  if (user.isGuest) return true;
  if (typeof user.id === 'string' && user.id.startsWith('guest_')) return true;
  if (!user.email || user.email.trim() === '') return true;
  return false;
};

export const guardOrderAction = (user: any, navigate: (path: string, options?: any) => void, language: string = 'en'): boolean => {
  if (isGuestUser(user)) {
    const msg = language === 'en' 
      ? 'You need to login through Gmail for order' 
      : 'ಆರ್ಡರ್ ಮಾಡಲು ನೀವು Gmail ಮೂಲಕ ಲಾಗಿನ್ ಆಗಬೇಕು';
    toast.error(msg, { duration: 4000, id: 'guest-order-login-prompt' });
    navigate('/auth?mode=signup');
    return true; // blocked
  }
  return false; // allowed
};
