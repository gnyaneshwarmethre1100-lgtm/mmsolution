import { Boundary } from './components/Boundary';
import { syncBasket } from './store/basketSync';
import { subscribeProducts } from './lib/products';
import { useWishes } from './store/cart';
import Catalog from './pages/Catalog';
import Information from './pages/Information';
import React, { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import {
  Heart,
  Search,
  ChevronDown,
  Menu,
  X,
  ShoppingBag,
  UserRound,
  LogOut,
  Share2,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useStore } from './store/useStore';
import { cartLines, useCart } from './store/cart';
import { AppUpdateModal } from './components/AppUpdateModal';
import OfflineIndicator from './components/OfflineIndicator';
import ShareModal from './components/ShareModal';
import { MotionConfig } from 'motion/react';
import Home from './pages/Home';

const Order = lazy(() => import('./pages/Order'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Cart = lazy(() => import('./pages/Cart'));
const Orders = lazy(() => import('./pages/MyOrders'));
const Gallery = lazy(() => import('./pages/OurWork'));
const Contact = lazy(() => import('./pages/Contact'));
const Auth = lazy(() => import('./pages/Auth'));
const Admin = lazy(async () => {
  const { loadBills } = await import('./data/statementBillsData');
  try {
    await loadBills();
  } catch {
    toast.error('Statement bills unavailable');
  }
  return import('./pages/AdminDashboard');
});

function Layout() {
  const { user, language, setLanguage, logout, loading } = useStore();
  const [menu, toggle] = useState(false);
  const [share, setShare] = useState(false);
  const { pathname } = useLocation();
  const count = cartLines(useCart((s) => s.cart)).reduce((n, l) => n + l.boxes, 0);
  const saved = useWishes((s) => s.sizes.length);
  const [scrolled, setScrolled] = useState(false);
  useEffect(subscribeProducts, []);
  useEffect(() => {
    if (!loading) return syncBasket(user?.email);
  }, [loading, user?.email]);
  useEffect(() => {
    const handler = () => setScrolled(scrollY > 10);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);
  useEffect(() => {
    const page =
      pathname.split('/').filter(Boolean).join(' ').replace(/-/g, ' ') ||
      'Custom bottled water in Karnataka';
    document.title = page[0].toUpperCase() + page.slice(1) + ' | MM Solution';
    document
      .querySelector('link[rel=canonical]')
      ?.setAttribute('href', 'https://mmsolution.vercel.app' + pathname);
  }, [pathname]);
  const en = language === 'en';
  useEffect(() => {
    toggle(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const protect = (page: React.ReactNode) =>
    loading ? null : user ? page : <Navigate replace to="/auth" />;
  return (
    <>
      <header className={scrolled ? 'water-nav scrolled' : 'water-nav'}>
        <Link className="water-brand" to="/">
          <img width="38" height="46" src="/drop.svg" alt="" />
          <span>MM<small>SOLUTION</small></span>
        </Link>
        <nav
          className={menu ? 'expanded' : ''}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) {
              toggle(false);
              e.currentTarget.querySelector('details')?.removeAttribute('open');
            }
          }}
        >
          <NavLink to="/">{en ? 'Home' : 'ಮುಖಪುಟ'}</NavLink>
          <details onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
          }} onKeyDown={e => {
            if (e.key === 'Escape') e.currentTarget.open = false;
          }}>
            <summary className="flex items-center gap-1">
              {en ? 'Shop' : 'ಅಂಗಡಿ'}
              <ChevronDown size={15} />
            </summary>
            <div>
              <Link to="/shop">{en ? "Shop all" : "ಎಲ್ಲಾ ಉತ್ಪನ್ನಗಳು"}</Link>
              <Link to="/categories">All categories</Link>
              <Link to="/new">New Arrivals</Link>
              <Link to="/best">Best Sellers</Link>
              <Link to="/compare">Compare sizes</Link>
              <Link to="/about">About Us</Link>
              <Link to="/my-orders">My Orders</Link>
              <Link to="/wishlist">Wishlist ({saved})</Link>
              <Link to="/search">Search</Link>
              {!user && <Link to="/register">Register</Link>}
            </div>
          </details>
          <NavLink to="/order">{en ? 'Customize' : 'ವಿನ್ಯಾಸ'}</NavLink>
          <NavLink to="/our-work">{en ? 'Our Work' : 'ನಮ್ಮ ಕೆಲಸ'}</NavLink>

          <NavLink to="/contact">{en ? 'Contact' : 'ಸಂಪರ್ಕ'}</NavLink>
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          <button className="lg:hidden" onClick={() => setLanguage(en ? 'kn' : 'en')}>
            {en ? 'ಕನ್ನಡ' : 'English'}
          </button>
        </nav>
        <div className="water-tools">
          <button className="hidden lg:block" onClick={() => setLanguage(en ? 'kn' : 'en')}>
            {en ? 'ಕನ್ನಡ' : 'English'}
          </button>
          <Link className="search" aria-label="Search" to="/search">
            <Search size={21} />
          </Link>
          <Link className="wishlist relative" aria-label="Wishlist" to="/wishlist">
            <Heart size={21} />
            {saved > 0 && <b className="absolute -right-2 -top-2 text-blue-700">{saved}</b>}
          </Link>
          {user && (
            <Link aria-label="My account" to="/account">
              <UserRound size={20} />
            </Link>
          )}
          {user ? (
            <button aria-label="Sign out" onClick={logout}>
              <LogOut size={21} />
            </button>
          ) : (
            <Link aria-label="Sign in" to="/auth">
              <UserRound size={22} />
            </Link>
          )}
          <Link className="water-cart" to="/cart">
            <ShoppingBag size={19} />
            <span>{en ? 'Cart' : 'ಕಾರ್ಟ್'}</span>
            <b key={count}>{count}</b>
          </Link>
          <button
            className="lg:hidden"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main-content">
        <Boundary key={pathname}>
          <Suspense fallback={<p className="text-center p-20">Loading…</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              {[
                '/shop',
                '/new',
                '/categories',
                '/search',
                '/compare',
                '/best',
                '/wishlist',
                '/product/:id',
              ].map((path) => (
                <Route key={path} path={path} element={<Catalog key={path} />} />
              ))}
              {['/about', '/faq', '/returns', '/privacy', '/terms'].map((path) => (
                <Route key={path} path={path} element={<Information />} />
              ))}
              <Route path="/account" element={protect(<Information />)} />
              <Route path="/register" element={<Auth />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/order" element={protect(<Order />)} />
              <Route path="/checkout" element={protect(<Checkout />)} />
              <Route path="/my-orders" element={protect(<Orders />)} />
              <Route
                path="/admin"
                element={protect(user?.role === 'admin' ? <Admin /> : <Navigate replace to="/" />)}
              />
              <Route path="/auth" element={<Auth />} />
              <Route path="/our-work" element={<Gallery />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="*" element={<Navigate replace to="/" />} />
            </Routes>
          </Suspense>
        </Boundary>
      </main>
      <footer className="flex flex-wrap items-center gap-6 bg-slate-950 text-white py-8 px-[6%] text-sm">
        <span className="mr-auto">© {new Date().getFullYear()} MM Solution</span>
        <Link to="/faq">FAQ</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/returns">Returns</Link>
        <a href="https://wa.me/918904528655">WhatsApp</a>
        <a href="https://instagram.com/m.m_solutions__">Instagram</a>
        <button aria-label="Share" onClick={() => setShare(true)}>
          <Share2 size={18} />
        </button>
      </footer>
      <ShareModal isOpen={share} onClose={() => setShare(false)} />
      <OfflineIndicator />
      <AppUpdateModal />
      <Toaster />
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user"><Layout /></MotionConfig>
    </BrowserRouter>
  );
}
