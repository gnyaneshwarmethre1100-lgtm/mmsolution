import { lazy, Suspense, useState, useRef, useEffect } from 'react';
import { ArrowRight, Box, Package, Truck, Tags, Rotate3D, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useCart } from '../store/cart';
import { useProducts } from '../lib/products';
import { BottleSize } from '../types';
const Viewer = lazy(() => import('./Viewer'));

export function QuickView({
  initial = '500ml',
  hero = false,
}: {
  initial?: BottleSize;
  hero?: boolean;
}) {
  const en = useStore((s) => s.language) === 'en';
  const [size, select] = useState(initial);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const change = useCart((s) => s.change);
  const stock = useProducts();
  return (
    <>
      <button
        className={hero ? 'water-360' : 'water-outline'}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Rotate3D size={22} />
        {en ? 'View in 3D' : '3D ವೀಕ್ಷಿಸಿ'}
      </button>
      <dialog
        aria-label="Bottle concept"
        className="water-view"
        ref={dialog}
        onClose={() => setOpen(false)}
      >
        <button
          className="absolute top-4 right-4 z-10"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <strong>{en ? 'Label concept' : 'ಮಾದರಿ ಲೇಬಲ್'}</strong>
        {open && (
          <Suspense fallback={<Box className="m-auto h-64" />}>
            <Viewer size={size} />
          </Suspense>
        )}
        <p>{en ? 'Drag to rotate · Arrow keys to turn' : 'ತಿರುಗಿಸಲು ಎಳೆಯಿರಿ'}</p>
        <div className="volumes">
          {(['500ml', '1L'] as const).map((s) => (
            <button key={s} aria-pressed={s === size} onClick={() => select(s)}>
              {s === '500ml' ? '500 ml' : '1 L'}
            </button>
          ))}
          <strong>
            ₹99.99 <small>/ {en ? 'box of 12' : '12 ಬಾಟಲಿ'}</small>
          </strong>
        </div>
        <button
          disabled={stock[size] === false}
          className="water-button"
          onClick={() => {
            change(size, 1);
            dialog.current.close();
          }}
        >
          {stock[size] === false ? 'Sold out' : en ? 'Add to cart' : 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ'}
          <ArrowRight size={19} />
        </button>
      </dialog>
    </>
  );
}
export default function Storefront() {
  const en = useStore((s) => s.language) === 'en';
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (reduce) return;
    const scroll = () =>
      section.current?.style.setProperty('--parallax', String(1 + Math.min(scrollY / 12000, 0.055)));
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, [reduce]);
  return (
    <>
      <section className="water-hero" ref={section}>
        <motion.div
          className="water-copy"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="water-kicker">{en ? 'Premium bottled water' : 'ಪ್ರೀಮಿಯಂ ಕುಡಿಯುವ ನೀರು'}</div>
          <h1>
            {en ? 'HYDRATION,' : 'ಶುದ್ಧ ನೀರು.'}
            <br />
            <em>{en ? 'REDEFINED.' : 'ನಿಮ್ಮ ಬ್ರ್ಯಾಂಡ್.'}</em>
          </h1>
          <p>
            {en
              ? 'Discover premium hydration products designed for your everyday lifestyle.'
              : 'ನಿಮ್ಮ ದೈನಂದಿನ ಜೀವನಶೈಲಿಗಾಗಿ ಪ್ರೀಮಿಯಂ ಕುಡಿಯುವ ನೀರು.'}
          </p>
          <div className="water-actions">
            <button
              className="water-button"
              onClick={() => document.querySelector('#collection')?.scrollIntoView()}
            >
              {en ? 'Explore Collection' : 'ಸಂಗ್ರಹ ನೋಡಿ'}
              <ArrowRight size={19} />
            </button>
            <Link className="water-outline" to="/shop">
              {en ? 'Shop Now' : 'ಈಗ ಖರೀದಿಸಿ'}
            </Link>
          </div>
        </motion.div>
        <QuickView hero />
        <small className="water-concept">500 ml · Concept render</small>
      </section>
      <div className="water-strip">
        {[
          [Tags, en ? 'Custom labels' : 'ಕಸ್ಟಮ್ ಲೇಬಲ್', en ? 'Designed for your brand' : 'ನಿಮ್ಮ ಬ್ರ್ಯಾಂಡ್‌ಗಾಗಿ'],
          [Package, en ? 'Bulk orders' : 'ಬೃಹತ್ ಆರ್ಡರ್', en ? 'Starting at one box' : 'ಒಂದು ಬಾಕ್ಸ್‌ನಿಂದ'],
          [
            Truck,
            en ? 'Karnataka delivery' : 'ಕರ್ನಾಟಕದಲ್ಲಿ ವಿತರಣೆ',
            en ? 'Direct to your business' : 'ನಿಮ್ಮ ವಿಳಾಸಕ್ಕೆ',
          ],
        ].map(([Icon, title, desc]: any) => (
          <div key={title}>
            <Icon size={32} strokeWidth={1.6} />
            <div>
              <strong>{title}</strong>
              <small>{desc}</small>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
