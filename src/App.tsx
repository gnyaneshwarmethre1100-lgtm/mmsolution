import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from './store/useStore';
import { Droplet, Menu, X, LogOut, User as UserIcon, ArrowLeft, Share2, Smartphone, Download } from 'lucide-react';
import { useState } from 'react';
import Home from './pages/Home';
import Order from './pages/Order';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import AdminDashboard from './pages/AdminDashboard';
import Auth from './pages/Auth';
import OurWork from './pages/OurWork';
import Contact from './pages/Contact';
import { auth } from './lib/firebase';
import { signOut } from 'firebase/auth';
import { markSessionLoggedOut } from './lib/tracker';
import UserTracker from './components/UserTracker';
import ShareModal from './components/ShareModal';
import { GetAppModal } from './components/GetAppModal';
import { usePwaInstall } from './hooks/usePwaInstall';
import { guardOrderAction } from './lib/authGuard';
import { AppUpdateModal } from './components/AppUpdateModal';
import { getLocalClientVersion } from './lib/systemUpdater';
import { getUserDisplayName } from './lib/userStorage';
import YouTubeTopLoader from './components/YouTubeLoader';
import StartupAnimation from './components/StartupAnimation';
import OfflineIndicator from './components/OfflineIndicator';

function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, language, setLanguage } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [getAppModalOpen, setGetAppModalOpen] = useState(false);
  const [appVersion, setAppVersion] = useState(() => getLocalClientVersion().version);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleVersionUpdated = (e: any) => {
      if (e.detail?.version) {
        setAppVersion(e.detail.version);
      }
    };
    const handleOpenGetApp = () => setGetAppModalOpen(true);

    window.addEventListener('mm_version_updated', handleVersionUpdated);
    window.addEventListener('mm_open_get_app', handleOpenGetApp);

    return () => {
      window.removeEventListener('mm_version_updated', handleVersionUpdated);
      window.removeEventListener('mm_open_get_app', handleOpenGetApp);
    };
  }, []);

  const { isDownloadedOrInstalled, isInstalled, isStandalone } = usePwaInstall();
  const hasDownloadedApp = Boolean(isDownloadedOrInstalled || isInstalled || isStandalone);

  const handleGetAppClick = () => {
    if (hasDownloadedApp) {
      toast.success(
        language === 'en' ? 'App is already installed!' : 'ಆ್ಯಪ್ ಈಗಾಗಲೇ ಇನ್‌ಸ್ಟಾಲ್ ಆಗಿದೆ!',
        { icon: '📱' }
      );
      return;
    }
    setGetAppModalOpen(true);
  };

  // Auto-redirect paths opened without hash (e.g., /admin -> /#/admin)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathname = window.location.pathname;
      if (pathname && pathname !== '/' && !window.location.hash && !pathname.includes('download')) {
        window.location.replace(`${window.location.origin}/#${pathname}`);
      }

      // Detect QR Code scan or auto-download query param (only if not already downloaded)
      const urlParams = new URLSearchParams(window.location.search);
      if ((urlParams.get('downloadApp') === 'true' || urlParams.get('download') === 'true') && !hasDownloadedApp) {
        handleGetAppClick();
        window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
      }
    }
  }, [hasDownloadedApp]);

  const handleLogout = () => {
    logout();
    signOut(auth).catch((e) => console.warn("Firebase signOut notice:", e));
    markSessionLoggedOut().catch((e) => console.warn("Session logout notice:", e));
    toast.success(language === 'en' ? 'Logged out successfully!' : 'ಯಶಸ್ವಿಯಾಗಿ ಲಾಗ್ ಔಟ್ ಆಗಿದ್ದೀರಿ!');
    navigate('/');
  };

  const t = {
    en: {
      home: 'Home',
      orderNow: 'Order Now',
      myOrders: 'My Orders',
      gallery: 'Our Work',
      contact: 'Contact',
      admin: 'Admin',
      login: 'Login',
      signUp: 'Sign Up',
      logout: 'Log Out',
    },
    kn: {
      home: 'ಮುಖಪುಟ',
      orderNow: 'ಈಗಲೇ ಆರ್ಡರ್ ಮಾಡಿ',
      myOrders: 'ನನ್ನ ಆರ್ಡರ್‌ಗಳು',
      gallery: 'ನಮ್ಮ ಕೆಲಸ',
      contact: 'ಸಂಪರ್ಕಿಸಿ',
      admin: 'ಅಡ್ಮಿನ್',
      login: 'ಲಾಗಿನ್',
      signUp: 'ಸೈನ್ ಅಪ್',
      logout: 'ಲಾಗ್ ಔಟ್',
    }
  }[language];

  const navLinks = [
    { name: t.home, path: '/' },
    { name: t.orderNow, path: '/order' },
    { name: t.myOrders, path: '/my-orders' },
    { name: t.gallery, path: '/our-work' },
    { name: t.contact, path: '/contact' },
  ];

  if (user?.role === 'admin') {
    navLinks.push({ name: t.admin, path: '/admin' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-mesh-water font-sans text-slate-900 transition-colors duration-200">
      <header className="bg-white/80 dark:bg-slate-900/85 backdrop-blur-md border-b border-sky-100/80 dark:border-slate-800 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2.5">
              {location.pathname !== '/' && (
                <button
                  id="back-navigation-btn"
                  onClick={() => {
                    if (location.pathname === '/checkout') {
                      navigate('/order');
                    } else {
                      navigate('/');
                    }
                  }}
                  className="p-2 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all flex items-center justify-center cursor-pointer active:scale-95 shadow-2xs"
                  title={language === 'en' ? 'Back' : 'ಹಿಂದೆ'}
                >
                  <ArrowLeft className="w-4.5 h-4.5 stroke-[2.5]" />
                </button>
              )}
              <Link to="/" className="flex items-center gap-2.5 group">
                <motion.div
                  whileHover={{ scale: 1.15, rotate: 12 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 15 }}
                  className="p-1.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100/80 shadow-2xs group-hover:bg-blue-600 group-hover:text-white transition-all duration-300"
                >
                  <Droplet className="w-6 h-6 fill-current transition-colors" />
                </motion.div>
                <span className="font-display font-extrabold text-xl tracking-tight text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  MM Solution
                </span>
              </Link>
            </div>
            
            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <button 
                    key={link.name} 
                    onClick={() => {
                      if (link.path === '/order') {
                        if (!guardOrderAction(user, navigate, language)) navigate('/order');
                      } else {
                        navigate(link.path);
                      }
                    }}
                    className={`text-sm font-semibold transition-all relative py-1.5 px-3 rounded-xl cursor-pointer bg-transparent border-none ${
                      isActive ? 'text-blue-600 dark:text-blue-400 font-extrabold bg-blue-50/80 dark:bg-blue-900/30' : 'text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100/60'
                    }`}
                  >
                    {link.name}
                    {isActive && (
                      <motion.div 
                        layoutId="activeNavIndicator"
                        className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-blue-600 to-sky-400 rounded-full"
                      />
                    )}
                  </button>
                );
              })}
              
              {/* Language Switcher Pill */}
              <div className="flex items-center border border-slate-200/90 dark:border-slate-700 rounded-full p-0.5 bg-slate-100/90 dark:bg-slate-800 text-[11px] font-black shrink-0 ml-2 shadow-inner">
                <button 
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1 rounded-full transition-all cursor-pointer ${language === 'en' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                >
                  EN
                </button>
                <button 
                  onClick={() => setLanguage('kn')}
                  className={`px-3 py-1 rounded-full transition-all cursor-pointer ${language === 'kn' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                >
                  ಕನ್ನಡ
                </button>
              </div>

              {/* Get App Button (Top Navbar) */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleGetAppClick}
                id="top-nav-get-app-btn"
                className="flex items-center gap-1.5 text-xs font-black bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-600 hover:to-teal-700 text-white px-3.5 py-1.5 rounded-full shadow-sm shadow-emerald-200/80 dark:shadow-emerald-950/40 transition-all cursor-pointer border-none shrink-0"
                title={language === 'en' ? 'Download Android App / 1-Click Install' : 'ಆಂಡ್ರಾಯ್ಡ್ ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ / ೧-ಕ್ಲಿಕ್ ಇನ್‌ಸ್ಟಾಲ್'}
              >
                <Smartphone className="w-4 h-4" />
                <span>{language === 'en' ? 'Get App' : 'ಆ್ಯಪ್ ಪಡೆಯಿರಿ'}</span>
                <Download className="w-3.5 h-3.5 animate-bounce ml-0.5" />
              </motion.button>

              {user ? (
                <div className="flex items-center gap-3 ml-2 border-l pl-4 border-slate-200 dark:border-slate-700">
                  <div 
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700"
                    title={getUserDisplayName(user, language)}
                  >
                    <UserIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="max-w-[140px] truncate">{getUserDisplayName(user, language)}</span>
                  </div>
                  <button 
                    id="desktop-logout-btn"
                    onClick={handleLogout} 
                    className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-200/70 dark:border-red-800/60 px-3 py-1.5 rounded-lg transition-all cursor-pointer active:scale-95 shadow-2xs"
                    title={t.logout}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.logout}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4 ml-2 border-l pl-4 border-slate-200 dark:border-slate-700">
                  <Link to="/auth?mode=login" className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    {t.login}
                  </Link>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <button 
                      onClick={() => {
                        if (!guardOrderAction(user, navigate, language)) navigate('/order');
                      }}
                      className="text-xs font-black bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-all shadow-sm shadow-blue-200 dark:shadow-blue-900/40 uppercase tracking-wider block animate-shimmer cursor-pointer border-none"
                    >
                      {t.orderNow}
                    </button>
                  </motion.div>
                </div>
              )}
            </nav>

            {/* Mobile header controls */}
            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={handleGetAppClick}
                id="mobile-top-get-app-btn"
                className="flex items-center justify-center gap-1 text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-2.5 py-1.5 rounded-full shadow-xs transition-all active:scale-95 border-none cursor-pointer"
                title={language === 'en' ? 'Get App' : 'ಆ್ಯಪ್ ಪಡೆಯಿರಿ'}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="text-[11px] font-bold">{language === 'en' ? 'Get App' : 'ಆ್ಯಪ್'}</span>
                <Download className="w-3 h-3 animate-bounce" />
              </button>

              <button 
                id="mobile-menu-toggle-btn"
                className="w-[44px] h-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-all cursor-pointer flex items-center justify-center active:scale-95 shadow-xs" 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
              >
                {mobileMenuOpen ? <X className="w-6 h-6 stroke-[2.5]" /> : <Menu className="w-6 h-6 stroke-[2.5]" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 p-4">
            <div className="flex flex-col gap-4">
              {!hasDownloadedApp && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleGetAppClick();
                  }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-sm shadow-md"
                >
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-5 h-5" />
                    <span>{language === 'en' ? 'Download Official Android App (.APK)' : 'ಅಧಿಕೃತ ಆಂಡ್ರಾಯ್ಡ್ ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ'}</span>
                  </div>
                  <Download className="w-4 h-4 animate-bounce" />
                </button>
              )}

              {navLinks.map((link) => (
                <button 
                  key={link.name} 
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (link.path === '/order') {
                      if (!guardOrderAction(user, navigate, language)) navigate('/order');
                    } else {
                      navigate(link.path);
                    }
                  }} 
                  className="text-left text-base font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer bg-transparent border-none py-1"
                >
                  {link.name}
                </button>
              ))}
              
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
                {/* Language Switcher in Mobile menu */}
                <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-full p-0.5 bg-slate-100 dark:bg-slate-800 text-[11px] font-black shrink-0 w-max">
                  <button 
                    onClick={() => { setLanguage('en'); setMobileMenuOpen(false); }}
                    className={`px-3 py-1 rounded-full transition-all ${language === 'en' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                  >
                    EN
                  </button>
                  <button 
                    onClick={() => { setLanguage('kn'); setMobileMenuOpen(false); }}
                    className={`px-3 py-1 rounded-full transition-all ${language === 'kn' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                  >
                    ಕನ್ನಡ
                  </button>
                </div>
              </div>

              {user ? (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
                  {/* Customer Account Info Card */}
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {getUserDisplayName(user, language)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.role === 'admin' 
                          ? (language === 'en' ? 'Administrator Control Room' : 'ಅಡ್ಮಿನ್ ನಿಯಂತ್ರಣ ಕೊಠಡಿ')
                          : (user.restaurant_name || user.phone || user.email || (language === 'en' ? 'Customer' : 'ಗ್ರಾಹಕರು'))}
                      </div>
                    </div>
                  </div>

                  {/* Clean Dedicated Logout Action */}
                  <button 
                    id="mobile-logout-btn"
                    onClick={() => { handleLogout(); setMobileMenuOpen(false); }} 
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs font-extrabold text-red-600 dark:text-red-400 hover:text-red-700 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-200/70 dark:border-red-800/60 transition-all cursor-pointer active:scale-98"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.logout}</span>
                  </button>
                </div>
              ) : (
                <Link 
                  to="/auth" 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all text-center"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>{language === 'en' ? 'Log In / Sign Up' : 'ಲಾಗಿನ್ / ಸೈನ್ ಅಪ್'}</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {children}
      </main>

      {location.pathname !== '/auth' && location.pathname !== '/contact' && (
        <footer className="bg-slate-900 text-slate-400 py-6 sm:py-8 text-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <Droplet className="w-6 h-6 text-blue-500" />
              <span className="text-slate-200 font-semibold tracking-tight text-lg">MM Solution</span>
            </div>
            <div className="flex gap-6">
              <a href="https://wa.me/918904528655" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">WhatsApp</a>
              <a href="https://instagram.com/m.m_solutions__" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Instagram</a>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 text-center md:text-right">
              <p>© {new Date().getFullYear()} MM Solution. {language === 'en' ? 'All rights reserved.' : 'ಎಲ್ಲ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.'}</p>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-950/80 text-blue-400 border border-blue-800/60 shadow-xs font-mono">
                v{appVersion}
              </span>
            </div>
          </div>
        </footer>
      )}

      {/* Real-time System Update & Self-Healing Modal */}
      <AppUpdateModal />

      {location.pathname !== '/auth' && (
        <>
          {/* Floating WhatsApp Button */}
          <a
            href="https://wa.me/918904528655?text=Hello%20MM%20Solution,%20I%20have%20an%20inquiry%20regarding%20custom%20printed%20water%20bottles."
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with us on WhatsApp"
            className="fixed bottom-6 left-6 z-50 flex items-center justify-center w-[46px] h-[46px] bg-emerald-500 text-white rounded-full shadow-2xl hover:bg-emerald-600 transition-all duration-300 hover:scale-110 active:scale-95 group border-2 border-white/10 ring-4 ring-emerald-500/10 hover:ring-emerald-500/30 cursor-pointer"
          >
            <span className="absolute left-16 bg-slate-950 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none border border-slate-800">
              {language === 'en' ? 'Chat with us on WhatsApp' : 'ವಾಟ್ಸಾಪ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ'}
            </span>
            <svg 
              viewBox="0 0 24 24" 
              className="w-5.5 h-5.5 text-white fill-current"
            >
              <path d="M12.012 2c-5.506 0-9.988 4.482-9.988 9.988 0 1.76.457 3.415 1.258 4.86L2 22l5.344-1.4c1.4.762 2.997 1.188 4.668 1.188 5.506 0 9.988-4.482 9.988-9.988s-4.482-9.988-9.988-9.988zm6.818 14.18c-.28.79-1.6 1.452-2.224 1.5-1.42.112-3.14-.383-4.996-1.157-3.08-1.282-5.06-4.413-5.214-4.62-.153-.207-1.246-1.66-1.246-3.167 0-1.508.79-2.25 1.07-2.553.28-.303.616-.376.817-.376h.582c.18 0 .426-.067.66.494.246.595.84 2.052.913 2.2.073.15.123.325.023.527-.1.2-.152.325-.303.5-.15.174-.316.39-.45.524-.15.15-.308.314-.13.617.177.303.788 1.3 1.69 2.103.9 1.16 2.074 1.5 2.398 1.635.324.135.516.112.707-.1.19-.214.818-.953.94-1.28.125-.324.248-.27.416-.202.168.067 1.066.504 1.246.595.18.09.298.134.343.213.045.078.045.46-.235 1.25z" />
            </svg>
          </a>

          {/* Floating Share Button on bottom-right */}
          <button
            onClick={() => setShareModalOpen(true)}
            aria-label="Share website"
            className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-[46px] h-[46px] bg-blue-600 text-white rounded-full shadow-2xl hover:bg-blue-700 transition-all duration-300 hover:scale-110 active:scale-95 group border-2 border-white/10 ring-4 ring-blue-500/10 hover:ring-blue-500/30 cursor-pointer"
          >
            <span className="absolute right-16 bg-slate-950 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none border border-slate-800">
              {language === 'en' ? 'Share Website' : 'ವೆಬ್‌ಸೈಟ್ ಹಂಚಿಕೊಳ್ಳಿ'}
            </span>
            <Share2 className="w-4.5 h-4.5 text-white" />
          </button>
        </>
      )}

      {/* Share Modal */}
      <ShareModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} />

      {/* Get Android App Modal (accessible via direct triggers if needed) */}
      {!hasDownloadedApp && (
        <GetAppModal isOpen={getAppModalOpen} onClose={() => setGetAppModalOpen(false)} language={language} />
      )}
    </div>
  );
}

export default function App() {
  const { initializeAuth } = useStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <Router>
      <StartupAnimation />
      <OfflineIndicator />
      <YouTubeTopLoader />
      <UserTracker />
      <Toaster position="top-center" />
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/order" element={<Order />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/my-orders" element={<MyOrders />} />
          <Route path="/our-work" element={<OurWork />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/contact" element={<Contact />} />
        </Routes>
      </Layout>
    </Router>
  );
}
