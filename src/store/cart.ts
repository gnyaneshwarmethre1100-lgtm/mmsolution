import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { IN_STOCK_BOTTLE_SIZES, BottleSize } from '../types';
import { calculateStatementBillAmount } from '../lib/statementPricing';

export type Cart = Partial<Record<BottleSize, number>>;
export function cartLines(cart: Cart) {
  return IN_STOCK_BOTTLE_SIZES.flatMap((size) => {
    const boxes = cart?.[size];
    return Number.isSafeInteger(boxes) && boxes > 0 && boxes <= 9999
      ? [{ size, boxes, amount: calculateStatementBillAmount(boxes) }]
      : [];
  });
}
type Basket = {
  cart: Cart;
  change: (size: BottleSize, delta: number) => void;
  remove: (size: BottleSize) => void;
};
export const useCart = create<Basket>()(
  persist(
    (set) => ({
      cart: {},
      change: (size, delta) =>
        set(({ cart }) => ({
          cart: { ...cart, [size]: Math.min(9999, Math.max(0, (cart[size] || 0) + delta)) },
        })),
      remove: (size) => set(({ cart }) => ({ cart: { ...cart, [size]: 0 } })),
    }),
    {
      name: 'mm-basket',
      merge: (data, state) => ({
        ...state,
        cart: Object.fromEntries(cartLines((data as Basket)?.cart).map((l) => [l.size, l.boxes])),
      }),
    },
  ),
);

type Wishes = { sizes: BottleSize[]; toggle: (size: BottleSize) => void };
export const useWishes = create<Wishes>()(
  persist(
    (set) => ({
      sizes: [],
      toggle: (size) =>
        set(({ sizes }) => ({
          sizes: sizes.includes(size) ? sizes.filter((s) => s !== size) : [...sizes, size],
        })),
    }),
    { name: 'mm-wishes' },
  ),
);
