import { lazy, Suspense, useEffect, useState, useRef } from 'react';
import {
  ArrowRight,
  Box,
  Package,
  Truck,
  PenTool,
  ArrowDown,
  ShieldCheck,
  Rotate3D,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';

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
// Play once per document load, never on a return trip from the cart or a deep link.
let firstVisit = location.pathname === '/' && !location.hash;
export default function Storefront() {
  const en = useStore((s) => s.language) === 'en';
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const [opening, setOpening] = useState(() => firstVisit && !reduce && scrollY === 0);
  const finish = useRef<() => void>(() => {});
  const skip = () => {
    finish.current();
    setOpening(false);
  };
  useEffect(() => {
    const track = section.current!;
    let unmount: (() => void) | undefined;
    let cancelled = false;
    const play = opening && !reduce;
    if (reduce) setOpening(false);
    let skipped = false;
    const complete = () => {
      clearTimeout(timeout);
      skipped = true;
      if (!cancelled) setOpening(false);
    };
    finish.current = complete;
    // Don't block navigation if the WebGL chunk or texture is slow to arrive.
    const timeout = window.setTimeout(() => finish.current(), 6500);
    const claimVisit = window.setTimeout(() => { firstVisit = false; }, 0);
    import('./water/mount')
      .then(({ mount }) => {
        if (cancelled) return;
        const controller = mount(track, !!reduce, play && !skipped, complete);
        unmount = controller.dispose;
        finish.current = controller.skip;
      })
      .catch(complete);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      clearTimeout(claimVisit);
      unmount?.();
    };
  }, [reduce]);
  const [kicker, title, accent, detail] = en
    ? [
        'Pure packaged drinking water',
        'Your brand.',
        'Our water.',
        'Custom-labeled drinking water for hotels, restaurants and events across Karnataka.',
      ]
    : [
        'ಶುದ್ಧ ಕುಡಿಯುವ ನೀರು',
        'ನಿಮ್ಮ ಬ್ರ್ಯಾಂಡ್.',
        'ನಮ್ಮ ನೀರು.',
        'ಕರ್ನಾಟಕದಾದ್ಯಂತ ಹೋಟೆಲ್‌ಗಳು, ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು ಮತ್ತು ಸಮಾರಂಭಗಳಿಗೆ ಕಸ್ಟಮ್ ಲೇಬಲ್ ನೀರು.',
      ];
  const benefits = [
    [
      PenTool,
      en ? 'Custom labels' : 'ಕಸ್ಟಮ್ ಲೇಬಲ್',
      en ? 'Your logo and design' : 'ನಿಮ್ಮ ಲೋಗೋ ಮತ್ತು ವಿನ್ಯಾಸ',
    ],
    [
      Package,
      en ? 'Low minimum' : 'ಕನಿಷ್ಠ ಆರ್ಡರ್',
      en ? 'Just 12 bottles per box' : 'ಪ್ರತಿ ಬಾಕ್ಸ್‌ಗೆ 12 ಬಾಟಲಿ',
    ],
    [
      Truck,
      en ? 'Statewide delivery' : 'ರಾಜ್ಯಾದ್ಯಂತ ವಿತರಣೆ',
      en ? 'Across Karnataka' : 'ಕರ್ನಾಟಕದಾದ್ಯಂತ',
    ],
    [
      ShieldCheck,
      en ? 'Quality assured' : 'ಗುಣಮಟ್ಟದ ಭರವಸೆ',
      en ? 'Multi-stage purification' : 'ಬಹು ಹಂತದ ಶುದ್ಧೀಕರಣ',
    ],
  ] as const;
  return (
    <>
      <section className="water-track" data-opening={opening || undefined} ref={section} aria-label={kicker}>
        <div className="water-hero">
          <canvas aria-hidden="true" />
          {opening && (
            <>
              <div className="opening-drop" aria-hidden="true"><img src="/drop.svg" alt="" /></div>
              <button className="skip-opening" onClick={skip}>
                {en ? 'Skip intro' : 'ಮುಂದುವರಿಸಿ'} <ArrowRight size={16} />
              </button>
            </>
          )}
          <div className="water-copy">
            <div aria-live="polite">
              <div className="headline">
                <div className="water-kicker">{kicker}</div>
                <div className="water-tagline" aria-hidden="true">{title} <em>{accent}</em></div>
                <h1>
                  {title}
                  <br />
                  <em>{accent}</em>
                </h1>
                <p>{detail}</p>
              </div>
            </div>
            <div className="water-actions">
              <a className="water-button" href="#collection">
                {en ? 'Shop bottles' : 'ಖರೀದಿಸಿ'}
                <ArrowRight size={19} />
              </a>
              <a className="water-outline" href="#sizes-section">
                <PenTool size={18} />
                {en ? 'Customize label' : 'ಲೇಬಲ್ ವಿನ್ಯಾಸ'}
              </a>
            </div>
          </div>
          <QuickView hero />
          <button
            className="scroll-cue"
            onClick={() => {
              const track = section.current!;
              const end = track.offsetHeight - track.firstElementChild!.clientHeight;
              const header = document.querySelector('header')!.offsetHeight;
              const top = track.getBoundingClientRect().top + scrollY - header;
              window.scrollTo({ top: scrollY >= top + end - 2 ? top : top + end, behavior: 'smooth' });
            }}
          >
            <ArrowDown size={18} /> {en ? 'Scroll to explore' : 'ಸ್ಕ್ರೋಲ್ ಮಾಡಿ'}
          </button>
        </div>
      </section>
      <div className="water-strip">
        {benefits.map(([Icon, name, caption]) => (
          <div key={name}>
            <Icon strokeWidth={1.65} />
            <div>
              <strong>{name}</strong>
              <small>{caption}</small>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
