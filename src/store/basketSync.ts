import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { cartLines, useCart, useWishes } from './cart';
import { IN_STOCK_BOTTLE_SIZES } from '../types';
import toast from 'react-hot-toast';
import { safeLocalStorageGet, safeLocalStorageSet, safeLocalStorageRemove } from '../lib/safeStorage';

// Guest changes are carried into the first account on this browser.
export function syncBasket(email?: string) {
  const uid = auth.currentUser?.uid;
  const previous = safeLocalStorageGet('mm-basket-owner');
  if (previous && (!email || previous !== uid)) {
    useCart.setState({ cart: {} });
    useWishes.setState({ sizes: [] });
    safeLocalStorageRemove('mm-basket-owner');
  }
  if (!uid || !email) return;
  safeLocalStorageSet('mm-basket-owner', uid);
  const ref = doc(db, 'baskets', uid);
  let active = true,
    dirty = false,
    ready = false;
  const write = () => {
    dirty = true;
    if (!ready || !active) return;
    setDoc(ref, { cart: useCart.getState().cart, sizes: useWishes.getState().sizes }).catch(() =>
      toast.error('Cart saved on this device only', { id: 'cart-sync' }),
    );
  };
  const stopCart = useCart.subscribe(write),
    stopWishes = useWishes.subscribe(write);
  getDoc(ref)
    .then((snapshot) => {
      if (!active) return;
      const data = snapshot.data();
      if (data && !dirty) {
        const hadGuestChanges =
          previous !== uid &&
          (cartLines(useCart.getState().cart).length > 0 || useWishes.getState().sizes.length > 0);
        const remote = Object.fromEntries(cartLines(data.cart).map((l) => [l.size, l.boxes]));
        const guest = previous === uid ? {} : useCart.getState().cart;
        const sizes = IN_STOCK_BOTTLE_SIZES.filter(
          (s) =>
            (Array.isArray(data.sizes) && data.sizes.includes(s)) ||
            (previous !== uid && useWishes.getState().sizes.includes(s)),
        );
        useCart.setState({ cart: { ...remote, ...guest } });
        useWishes.setState({ sizes });
        dirty = hadGuestChanges;
      }
      ready = true;
      if (dirty || !data) write();
    })
    .catch(() => {
      if (active) toast.error('Cart sync unavailable', { id: 'cart-sync' });
    });
  return () => {
    active = false;
    stopCart();
    stopWishes();
  };
}
