import { create } from 'zustand';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import type { BottleSize } from '../types';
type Product = {
  stars?: number;
  ratings?: number;
  available?: boolean;
  name?: string;
  description?: string;
  image?: string;
  category?: string;
  newArrival?: boolean;
  bestSeller?: boolean;
  stock?: number;
};
type Catalog = Partial<Record<BottleSize, Product>>;
export const useCatalog = create<{ products: Catalog; stock: Partial<Record<BottleSize, boolean>> }>(
  () => ({ products: {}, stock: {} }),
);
export function subscribeProducts() {
  return onSnapshot(
    collection(db, 'products'),
    (snap) => {
      const products: Catalog = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
      useCatalog.setState({
        products,
        stock: Object.fromEntries(
          Object.entries(products).map(([id, p]) => [id, p.available !== false && p.stock !== 0]),
        ),
      });
    },
    () => {},
  );
}
export const useProducts = () => useCatalog((s) => s.stock);
