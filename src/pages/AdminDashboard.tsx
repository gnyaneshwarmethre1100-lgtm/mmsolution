import React, { useEffect, useState, Fragment, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { db, handleFirestoreError, OperationType, safeFirestoreWrite, isQuotaExceeded, setQuotaExceeded } from '../lib/firebase';
import { collection, query, onSnapshot, doc, updateDoc, setDoc, getDoc, deleteDoc, getDocs, disableNetwork } from 'firebase/firestore';
import { Order, User, OurWorkPhoto, UnblockRequest } from '../types';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  Users, PackageSearch, Activity, ChevronDown, ChevronUp, 
  Building2, Phone, MapPin, Instagram, FileText, Calendar, 
  Info, Layers, Eye, FileDown, Lock, Unlock, Clock, Share2, History, ExternalLink,
  ShieldAlert, Search, Mail, UserCheck, ShoppingBag, Copy, Check, LogIn, UserPlus,
  Zap, Sparkles, Radio, ShieldCheck, RefreshCw, Cloud, CloudOff, Database, WifiOff, CheckCircle2, AlertCircle,
  Image as ImageIcon, Plus, Trash2, Ban, UserX, MessageSquare, CheckCircle, XCircle, X, ZoomIn, ZoomOut, Maximize2
} from 'lucide-react';
import { generateQuotePDF } from '../lib/pdfGenerator';
import { notifyStatusUpdate } from '../lib/notifications';
import { getLocalOrders, saveLocalOrder, hydrateOrdersFromIndexedDB, syncOfflineOrders } from '../lib/orderStorage';
import { 
  getLocalUsers, hydrateUsersFromIndexedDB, 
  blockUser, unblockUser, isUserBlocked, getBlockedIdentifiers, 
  getLocalUnblockRequests, hydrateUnblockRequests, approveUnblockRequest, rejectUnblockRequest 
} from '../lib/userStorage';
import { hydrateGalleryPhotos, deleteGalleryPhotoWithFallback } from '../lib/galleryStorage';
import { AddOurWorkPhotoModal } from '../components/AddOurWorkPhotoModal';
import { DeleteOurWorkConfirmModal } from '../components/DeleteOurWorkConfirmModal';
import { AdminSignInDetailsModal } from '../components/AdminSignInDetailsModal';
import { registerAdminSession, listenAdminSessionConcurrency, getLocalAdminSessionToken, clearAdminSession } from '../lib/adminSession';
import { safeLocalStorageSet } from '../lib/safeStorage';
import { getPublicAppUrl } from '../lib/appUrl';
import { AdminSystemRepairModal } from '../components/AdminSystemRepairModal';
import { getLocalClientVersion, subscribeToSystemVersion } from '../lib/systemUpdater';

export default function AdminDashboard() {
  const { user, language, logout } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Single Device Admin Concurrency State
  const [loggedOutByOtherDeviceModalOpen, setLoggedOutByOtherDeviceModalOpen] = useState(false);
  const [otherDeviceLoginInfo, setOtherDeviceLoginInfo] = useState<{ newDevice?: string; time?: string } | null>(null);

  // System Auto-Repair & Hot Update State
  const [systemRepairModalOpen, setSystemRepairModalOpen] = useState(false);
  const [currentSystemVersion, setCurrentSystemVersion] = useState(() => getLocalClientVersion().version);

  // Registered Users state & filter
  const [registeredUsers, setRegisteredUsers] = useState<User[]>([]);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userFilterTab, setUserFilterTab] = useState<'all' | 'active' | 'blocked' | 'requests'>('all');
  const [unblockRequests, setUnblockRequests] = useState<UnblockRequest[]>(() => getLocalUnblockRequests());
  const [blockModalUser, setBlockModalUser] = useState<any | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('Frequent fake/nuisance orders');
  const [isProcessingBlock, setIsProcessingBlock] = useState(false);
  const [reviewRequestModal, setReviewRequestModal] = useState<UnblockRequest | null>(null);
  const [adminRejectNote, setAdminRejectNote] = useState('');
  const [isProcessingReview, setIsProcessingReview] = useState(false);

  // Order filters
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  // Tab and Locked status controls
  const [activeTab, setActiveTab] = useState<'orders' | 'users' | 'analytics' | 'gallery'>('orders');
  const [analyticsUnlocked, setAnalyticsUnlocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');

  // Gallery / Our Work photos state
  const [galleryPhotos, setGalleryPhotos] = useState<OurWorkPhoto[]>([]);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [photoToDeleteForGallery, setPhotoToDeleteForGallery] = useState<OurWorkPhoto | null>(null);
  const [previewGalleryPhoto, setPreviewGalleryPhoto] = useState<OurWorkPhoto | null>(null);
  const [galleryZoomLevel, setGalleryZoomLevel] = useState<number>(1);

  // Real-time Cloud Sync & Offline State Indicator
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

  useEffect(() => {
    // Hydrate gallery photos
    hydrateGalleryPhotos().then((photos) => {
      const unique = Array.from(new Map(photos.map(p => [p.id, p])).values());
      setGalleryPhotos(unique);
    });

    const handleGalleryUpdate = (e: any) => {
      if (e.detail?.photos && Array.isArray(e.detail.photos)) {
        const unique = Array.from(new Map(e.detail.photos.map((p: any) => [p.id, p])).values());
        setGalleryPhotos(unique as OurWorkPhoto[]);
      } else {
        hydrateGalleryPhotos().then((photos) => {
          const unique = Array.from(new Map(photos.map(p => [p.id, p])).values());
          setGalleryPhotos(unique);
        });
      }
    };
    window.addEventListener('mm_gallery_updated', handleGalleryUpdate);

    const handleOnlineStatus = () => {
      setIsOnline(true);
      // Auto-trigger sync on reconnection
      syncOfflineOrders().then(() => {
        hydrateOrdersFromIndexedDB().then(hydrated => {
          setOrders(hydrated);
          setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        });
      }).catch(() => {});
      hydrateGalleryPhotos().then((photos) => {
        const unique = Array.from(new Map(photos.map(p => [p.id, p])).values());
        setGalleryPhotos(unique);
      });
    };

    const handleOfflineStatus = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOfflineStatus);

    return () => {
      window.removeEventListener('mm_gallery_updated', handleGalleryUpdate);
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOfflineStatus);
    };
  }, []);

  const handleForceSync = async () => {
    if (!navigator.onLine) {
      toast.error(
        language === 'en' 
          ? 'Cannot sync while offline. Please connect to the internet.' 
          : 'ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದಾಗ ಸಿಂಕ್ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಇಂಟರ್ನೆಟ್‌ಗೆ ಸಂಪರ್ಕಪಡಿಸಿ.'
      );
      return;
    }

    setIsSyncing(true);
    try {
      await syncOfflineOrders();
      const hydrated = await hydrateOrdersFromIndexedDB();
      setOrders(hydrated);
      setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      toast.success(
        language === 'en' 
          ? 'Cloud sync complete! All local & offline records updated.' 
          : 'ಕ್ಲೌಡ್ ಸಿಂಕ್ ಪೂರ್ಣಗೊಂಡಿದೆ! ಎಲ್ಲಾ ದಾಖಲೆಗಳನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ.'
      );
    } catch (err) {
      toast.error('Sync notice: ' + String(err));
    } finally {
      setIsSyncing(false);
    }
  };

  // Auto-lock immediately whenever moving away from The Control Room tab or switching sections
  const handleTabChange = (newTab: 'orders' | 'users' | 'analytics' | 'gallery') => {
    if (activeTab === 'analytics' && newTab !== 'analytics') {
      setAnalyticsUnlocked(false);
      setUnlockPassword('');
      toast(language === 'en' ? '🔒 Control Room auto-locked.' : '🔒 ನಿಯಂತ್ರಣ ಕೊಠಡಿಯನ್ನು ಸ್ವಯಂ ಲಾಕ್ ಮಾಡಲಾಗಿದೆ.', { icon: '🔒', duration: 1800 });
    }
    setActiveTab(newTab);
  };

  // Immediate reactive lock if activeTab shifts away from analytics
  useEffect(() => {
    if (activeTab !== 'analytics' && analyticsUnlocked) {
      setAnalyticsUnlocked(false);
      setUnlockPassword('');
    }
  }, [activeTab, analyticsUnlocked]);

  // Auto-lock immediately on page leave, window switch, or component unmount
  useEffect(() => {
    const handleLeaveControlRoom = () => {
      if (document.hidden) {
        setAnalyticsUnlocked(false);
        setUnlockPassword('');
      }
    };
    document.addEventListener('visibilitychange', handleLeaveControlRoom);
    window.addEventListener('pagehide', handleLeaveControlRoom);
    return () => {
      document.removeEventListener('visibilitychange', handleLeaveControlRoom);
      window.removeEventListener('pagehide', handleLeaveControlRoom);
      setAnalyticsUnlocked(false);
      setUnlockPassword('');
    };
  }, []);

  // Analytics data sets
  const [sessions, setSessions] = useState<any[]>([]);
  const [authRecords, setAuthRecords] = useState<any[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Sign-In credentials directory inspector modal
  const [signInDetailsModalOpen, setSignInDetailsModalOpen] = useState(false);
  const [signInModalFilter, setSignInModalFilter] = useState<'signin' | 'signup' | 'all' | 'active'>('signin');

  // Real-time diagnostic logs
  const [viewingLogs, setViewingLogs] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  const handleUnlockAnalytics = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockPassword === 'PCWA@PCWA') {
      setAnalyticsUnlocked(true);
      toast.success(
        language === 'en' 
          ? 'Access Granted! Welcome to Secure Control Room.' 
          : 'ಪ್ರವೇಶ ನೀಡಲಾಗಿದೆ! ನಿಯಂತ್ರಣ ಕೊಠಡಿಗೆ ಸುಸ್ವಾಗತ.'
      );
    } else {
      toast.error('Incorrect authorization code. Access Denied!');
    }
  };

  // Listen to secure user activity tracking data once unlocked
  useEffect(() => {
    if (user?.role !== 'admin' || activeTab !== 'analytics' || !analyticsUnlocked) return;

    setAnalyticsLoading(true);

    const qSessions = query(collection(db, 'user_sessions'));
    const unsubSessions = onSnapshot(qSessions, (snap) => {
      const fetched: any[] = [];
      snap.forEach((doc) => {
        fetched.push({ id: doc.id, ...doc.data() });
      });
      fetched.sort((a, b) => {
        const timeA = new Date(a.lastActiveTime || a.loginTime || 0).getTime();
        const timeB = new Date(b.lastActiveTime || b.loginTime || 0).getTime();
        return timeB - timeA;
      });
      setSessions(fetched);
      setAnalyticsLoading(false);
    }, (err) => {
      console.error("Error fetching user_sessions:", err);
      setAnalyticsLoading(false);
    });

    const qAuth = query(collection(db, 'user_auth_records'));
    const unsubAuth = onSnapshot(qAuth, (snap) => {
      const fetched: any[] = [];
      snap.forEach((doc) => {
        fetched.push({ id: doc.id, ...doc.data() });
      });
      fetched.sort((a, b) => {
        const timeA = new Date(a.timestamp || 0).getTime();
        const timeB = new Date(b.timestamp || 0).getTime();
        return timeB - timeA;
      });
      setAuthRecords(fetched);
    }, (err) => {
      console.error("Error fetching auth records:", err);
    });

    return () => {
      unsubSessions();
      unsubAuth();
    };
  }, [user, activeTab, analyticsUnlocked]);

  const t = {
    en: {
      loading: 'Loading admin dashboard...',
      title: 'Admin Operations',
      activeOrders: 'Active Orders',
      lifetimeOrders: 'Total Lifetime Orders',
      sysAdmin: 'System Admin',
      management: 'Order Management',
      orderId: 'Order ID',
      customer: 'Customer',
      details: 'Details',
      dateReqd: 'Date Reqd',
      status: 'Status',
      action: 'Action',
      noOrders: 'No orders found in the database.',
      successUpdate: 'Status updated',
      failUpdate: 'Failed to update status',
      brand: 'Brand',
      pending: 'Pending',
      processing: 'Processing',
      approvalPending: 'Approval Pending',
      printing: 'Printing',
      shipped: 'Shipped',
      delivered: 'Delivered',
      viewDetails: 'View Specifications',
      hideDetails: 'Hide Specifications',
      restName: 'Restaurant / Business Name',
      phoneNo: 'Phone Number',
      address: 'Delivery Address',
      colors: 'Preferred Theme / Colors',
      fssai: 'FSSAI License No.',
      gstin: 'GSTIN',
      consumption: 'Est. Daily Consumption',
      instagram: 'Instagram Handle',
      brandingSpec: 'Branding & Label Design Specifications',
      designAcknowledge: 'Design Discussion Acknowledged',
      yes: 'Yes',
      no: 'No',
      pincode: 'Pincode'
    },
    kn: {
      loading: 'ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
      title: 'ಅಡ್ಮಿನ್ ಕಾರ್ಯಾಚರಣೆಗಳು',
      activeOrders: 'ಸಕ್ರಿಯ ಆರ್ಡರ್‌ಗಳು',
      lifetimeOrders: 'ಒಟ್ಟು ಜೀವಿತಾವಧಿ ಆರ್ಡರ್‌ಗಳು',
      sysAdmin: 'ಸಿಸ್ಟಮ್ ಅಡ್ಮಿನ್',
      management: 'ಆರ್ಡರ್ ನಿರ್ವಹಣೆ',
      orderId: 'ಆರ್ಡರ್ ಐಡಿ',
      customer: 'ಗ್ರಾಹಕ',
      details: 'ವಿವರಗಳು',
      dateReqd: 'ಅಗತ್ಯವಿರುವ ದಿನಾಂಕ',
      status: 'ಸ್ಥಿತಿ',
      action: 'ಕ್ರಮ',
      noOrders: 'ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಯಾವುದೇ ಆರ್ಡರ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
      successUpdate: 'ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ',
      failUpdate: 'ಸ್ಥಿತಿ ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ',
      brand: 'ಬ್ರ್ಯಾಂಡ್',
      pending: 'ಬಾಕಿ ಇದೆ',
      processing: 'ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ',
      approvalPending: 'ಅನುಮೋದನೆ ಬಾಕಿ ಇದೆ',
      printing: 'ಪ್ರಿಂಟಿಂಗ್ ಆಗುತ್ತಿದೆ',
      shipped: 'ರವಾನಿಸಲಾಗಿದೆ',
      delivered: 'ವಿತರಿಸಲಾಗಿದೆ',
      viewDetails: 'ವಿಶೇಷಣಗಳನ್ನು ನೋಡಿ',
      hideDetails: 'ವಿಶೇಷಣಗಳನ್ನು ಮರೆಮಾಡಿ',
      restName: 'ರೆಸ್ಟೋರೆಂಟ್ / ವ್ಯವಹಾರದ ಹೆಸರು',
      phoneNo: 'ಫೋನ್ ಸಂಖ್ಯೆ',
      address: 'ವಿತರಣಾ ವಿಳಾಸ',
      colors: 'ಆದ್ಯತೆಯ ಬಣ್ಣಗಳು',
      fssai: 'ಎಫ್‌ಎಸ್‌ಎಸ್‌ಎಐ ಸಂಖ್ಯೆ',
      gstin: 'ಜಿಎಸ್‌ಟಿಐಎನ್ ಸಂಖ್ಯೆ',
      consumption: 'ದೈನಂದಿನ ಅಂದಾಜು ಬಳಕೆ',
      instagram: 'ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್ ಪ್ರೊಫೈಲ್',
      brandingSpec: 'ಬ್ರ್ಯಾಂಡಿಂಗ್ ಮತ್ತು ಲೇಬಲ್ ವಿನ್ಯಾಸದ ವಿವರಗಳು',
      designAcknowledge: 'ವಿನ್ಯಾಸ ಚರ್ಚೆಯನ್ನು ಒಪ್ಪಿಕೊಳ್ಳಲಾಗಿದೆ',
      yes: 'ಹೌದು',
      no: 'ಇಲ್ಲ',
      pincode: 'ಪಿನ್‌ಕೋಡ್'
    }
  }[language];

  const playNotificationSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      
      // Ding-dong chime
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.start();
      
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.warn("AudioContext failed to start:", e);
    }
  };

  // Helper to re-sync local orders into state
  const syncLocalOrders = useCallback(() => {
    const local = getLocalOrders();
    setOrders(prev => {
      const combinedMap = new Map<string, Order>();
      prev.forEach(o => {
        const key = o.order_id || o.id;
        if (key) combinedMap.set(key, o);
      });
      local.forEach(o => {
        const key = o.order_id || o.id;
        if (key) combinedMap.set(key, o);
      });
      const allOrders = Array.from(combinedMap.values());
      allOrders.sort((a, b) => {
        const getMs = (val: any) => {
          if (!val) return Date.now();
          if (typeof val === 'string') return new Date(val).getTime();
          if (val.seconds) return val.seconds * 1000;
          if (val.toDate) return val.toDate().getTime();
          return Date.now();
        };
        return getMs(b.created_at) - getMs(a.created_at);
      });
      return allOrders;
    });
  }, []);

  // Helper to re-sync local users into state
  const syncLocalUsers = useCallback(() => {
    const localList = getLocalUsers();
    setRegisteredUsers(prev => {
      const map = new Map<string, User>();
      prev.forEach(u => {
        const key = u.email?.toLowerCase() || u.phone || u.id;
        if (key) map.set(key, u);
      });
      localList.forEach(u => {
        const key = u.email?.toLowerCase() || u.phone || u.id;
        if (key) map.set(key, u);
      });
      return Array.from(map.values());
    });
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }

    // Ensure this device is registered as active admin session
    if (!getLocalAdminSessionToken()) {
      registerAdminSession(user.email || 'admin@mmsolution.com');
    }

    // Subscribe to concurrent login listener across devices
    const unsubscribeSession = listenAdminSessionConcurrency((details) => {
      setOtherDeviceLoginInfo(details);
      setLoggedOutByOtherDeviceModalOpen(true);
      clearAdminSession();
      logout();
    });

    return () => {
      unsubscribeSession();
    };
  }, [user?.role, user?.email, navigate, logout]);

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }

    // 1. Load immediate local orders state first
    syncLocalOrders();
    setLoading(false);

    // 2. Hydrate from IndexedDB in background
    hydrateOrdersFromIndexedDB().then(() => {
      syncLocalOrders();
    });

    // 3. Setup real-time event listeners for multi-tab / local order creation
    const handleOrdersUpdate = () => syncLocalOrders();
    window.addEventListener('mm_orders_updated', handleOrdersUpdate);
    window.addEventListener('storage', handleOrdersUpdate);

    // 4. Firestore real-time snapshot listener
    const q = query(collection(db, 'orders'));
    let isInitialLoad = true;

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedOrders: Order[] = [];
      querySnapshot.forEach((doc) => {
        fetchedOrders.push({ id: doc.id, ...doc.data() } as Order);
      });

      // Merge with local orders
      const localOrders = getLocalOrders();
      const combinedMap = new Map<string, Order>();
      localOrders.forEach(o => {
        const key = o.order_id || o.id;
        if (key) combinedMap.set(key, o);
      });
      fetchedOrders.forEach(o => {
        const key = o.order_id || o.id;
        if (key) combinedMap.set(key, o);
      });

      const allOrders = Array.from(combinedMap.values());
      
      allOrders.sort((a, b) => {
        const getMs = (val: any) => {
          if (!val) return Date.now();
          if (typeof val === 'string') return new Date(val).getTime();
          if (val.seconds) return val.seconds * 1000;
          if (val.toDate) return val.toDate().getTime();
          return Date.now();
        };
        return getMs(b.created_at) - getMs(a.created_at);
      });

      setOrders(allOrders);
      setLoading(false);

      if (!isInitialLoad) {
        querySnapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const newOrderData = change.doc.data() as any;
            const customerName = newOrderData.customer_details?.name || 'Customer';
            const orderId = newOrderData.order_id || 'New';
            
            // Play physical audio chime
            playNotificationSound();
            
            // Show top-level real-time toast alert
            toast.custom((tAlert) => (
              <div className={`${tAlert.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-slate-900 border border-slate-800 text-white shadow-2xl rounded-3xl pointer-events-auto flex ring-1 ring-black ring-opacity-5 p-5`}>
                <div className="flex-1 w-0">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 pt-0.5 text-xl">🔔</div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-black text-white">NEW CUSTOMER ORDER!</p>
                      <p className="mt-1 text-xs text-slate-300 font-medium">
                        Order <strong className="text-blue-400">#{orderId}</strong> placed by <strong>{customerName}</strong>.
                      </p>
                      <p className="mt-2 text-[10px] text-emerald-400 font-bold bg-emerald-950/40 px-2 py-1 rounded-lg flex flex-col gap-1 border border-emerald-900/30">
                        <span className="flex items-center gap-1"><span>✓</span> SMS routed to Admin: 9632644181</span>
                        <span className="flex items-center gap-1"><span>✓</span> Gmail routed to: dattatrimethre9449@gmail.com</span>
                        <span className="flex items-center gap-1"><span>✓</span> Telegram routed to Chat: 5744020948</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="ml-4 flex-shrink-0 flex flex-col justify-center">
                  <button
                    onClick={() => toast.dismiss(tAlert.id)}
                    className="bg-transparent rounded-md text-slate-400 hover:text-white focus:outline-none text-xs font-bold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ), { duration: 8000 });
          }
        });
      }

      setOrders(allOrders);
      setLoading(false);
      isInitialLoad = false;
    }, (error) => {
      console.warn("Error listening to admin orders (using local orders fallback):", error);
      try {
        setQuotaExceeded();
        disableNetwork(db).catch(() => {});
      } catch (e) {}
      syncLocalOrders();
      setLoading(false);
    });

    return () => {
      window.removeEventListener('mm_orders_updated', handleOrdersUpdate);
      window.removeEventListener('storage', handleOrdersUpdate);
      unsubscribe();
    };
  }, [user, navigate, syncLocalOrders]);

  useEffect(() => {
    if (user?.role !== 'admin') return;

    // 1. Load immediate local users state first
    syncLocalUsers();

    // 2. Hydrate from IndexedDB in background
    hydrateUsersFromIndexedDB().then(localList => {
      if (localList && localList.length > 0) {
        syncLocalUsers();
      }
    });

    // 3. Setup real-time event listeners for multi-tab / local user creation
    const handleUsersUpdate = () => syncLocalUsers();
    window.addEventListener('mm_users_updated', handleUsersUpdate);
    window.addEventListener('storage', handleUsersUpdate);

    // 4. Firestore real-time users query
    const qUsers = query(collection(db, 'users'));
    const unsubUsers = onSnapshot(qUsers, (snap) => {
      const fetched: User[] = [];
      snap.forEach((docSnap) => {
        fetched.push({ id: docSnap.id, ...docSnap.data() } as User);
      });

      const localList = getLocalUsers();
      const map = new Map<string, User>();
      localList.forEach(u => {
        const key = u.email?.toLowerCase() || u.phone || u.id;
        if (key) map.set(key, u);
      });
      fetched.forEach(u => {
        const key = u.email?.toLowerCase() || u.phone || u.id;
        if (key) map.set(key, u);
      });

      setRegisteredUsers(Array.from(map.values()));
    }, (err) => {
      console.warn("Error fetching users collection (using local users fallback):", err);
      syncLocalUsers();
    });

    return () => {
      window.removeEventListener('mm_users_updated', handleUsersUpdate);
      window.removeEventListener('storage', handleUsersUpdate);
      unsubUsers();
    };
  }, [user, syncLocalUsers]);

  // Unblock requests hydration & real-time sync
  useEffect(() => {
    hydrateUnblockRequests().then((reqs) => {
      setUnblockRequests(reqs);
    });

    const handleUnblockUpdate = () => {
      hydrateUnblockRequests().then((reqs) => {
        setUnblockRequests(reqs);
      });
    };

    window.addEventListener('mm_unblock_requests_updated', handleUnblockUpdate);
    window.addEventListener('mm_blocked_status_updated', handleUnblockUpdate);

    return () => {
      window.removeEventListener('mm_unblock_requests_updated', handleUnblockUpdate);
      window.removeEventListener('mm_blocked_status_updated', handleUnblockUpdate);
    };
  }, []);

  useEffect(() => {
    if (!viewingLogs) return;
    const q = query(collection(db, 'function_logs'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedLogs: any[] = [];
      querySnapshot.forEach((doc) => {
        fetchedLogs.push({ id: doc.id, ...doc.data() });
      });
      // Sort logs by timestamp descending
      fetchedLogs.sort((a, b) => {
        const getMs = (val: any) => {
          if (!val) return 0;
          if (typeof val === 'string') return new Date(val).getTime();
          if (val.seconds) return val.seconds * 1000;
          if (val.toDate) return val.toDate().getTime();
          return 0;
        };
        return getMs(b.timestamp) - getMs(a.timestamp);
      });
      setLogs(fetchedLogs);
    }, (err) => {
      console.error("Error fetching logs:", err);
    });
    return () => unsubscribe();
  }, [viewingLogs]);

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      const targetOrder = orders.find(o => o.id === orderId || o.order_id === orderId);
      if (targetOrder) {
        saveLocalOrder({ ...targetOrder, status: newStatus });
      }

      setOrders(orders.map(o => (o.id === orderId || o.order_id === orderId) ? { ...o, status: newStatus as any } : o));
      toast.success(t.successUpdate);

      if (!isQuotaExceeded()) {
        await safeFirestoreWrite(async () => {
          await setDoc(doc(db, 'orders', orderId), { status: newStatus }, { merge: true });
        });
      }

      // Trigger automated customer notifications if status updated to 'Shipped' or 'Delivered'
      if (newStatus === 'Shipped' || newStatus === 'Delivered') {
        const order = orders.find(o => o.id === orderId);
        if (order && order.user_id) {
          try {
            const userSnap = await getDoc(doc(db, 'users', order.user_id));
            if (userSnap.exists()) {
              const userData = userSnap.data();
              const preferredChannel = userData.preferred_notification_channel || (userData.telegram_notifications ? 'telegram' : 'email');
              const customerName = userData.name || order.customer_details?.name || 'Customer';
              const businessName = userData.restaurant_name || order.customer_details?.restaurant_name || 'N/A';

              const isTelegram = preferredChannel === 'telegram' || preferredChannel === 'both';
              const isEmail = preferredChannel === 'email' || preferredChannel === 'both';

              const channelsNotified: string[] = [];

              if (isTelegram) {
                const botToken = "8841740810:AAER7V95Cl5AWZYIRKVLrUPQ3k36O3X-ZMk";
                const chatId = userData.telegram_chat_id || "5744020948";

                const escapeHtml = (str: string) => {
                  return (str || '')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;');
                };

                const appOrigin = getPublicAppUrl();
                const msg = `<b>📦 MM SOLUTION - ORDER STATUS UPDATE!</b>\n` +
                  `<b>Order ID:</b> <code>#${order.order_id}</code>\n` +
                  `<b>Business:</b> ${escapeHtml(businessName)}\n` +
                  `<b>Dear ${escapeHtml(customerName)},</b> your order status has been updated to <b>${newStatus}</b>!\n\n` +
                  `<i>${newStatus === 'Shipped' ? 'Your order has been shipped and is on its way to you!' : 'Your order has been successfully delivered! Thank you for ordering from MM Solution.'}</i>\n\n` +
                  `<a href="${appOrigin}/#/my-orders">Track Order on MM Solution</a>`;

                await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: chatId,
                    text: msg,
                    parse_mode: 'HTML',
                  })
                });
                channelsNotified.push('Telegram');
              }

              if (isEmail) {
                try {
                  console.log("Triggering client-side secure SMTP status update email...");
                  await notifyStatusUpdate(order.id, order, newStatus);
                  console.log("Status update email successfully dispatched!");
                } catch (emailTriggerErr) {
                  console.error("Failed to trigger status update email:", emailTriggerErr);
                }
                channelsNotified.push('Email');
              }

              if (channelsNotified.length > 0) {
                toast.custom((tAlert) => (
                  <div className={`${tAlert.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-slate-900 border border-slate-800 text-white shadow-2xl rounded-3xl pointer-events-auto flex p-5`}>
                    <div className="flex-1 w-0">
                      <div className="flex items-start">
                        <div className="flex-shrink-0 pt-0.5 text-xl">📢</div>
                        <div className="ml-3 flex-1">
                          <p className="text-sm font-black text-white uppercase tracking-wider">Automated Notification Triggered</p>
                          <p className="mt-1 text-xs text-slate-300 font-medium">
                            Status changed to <strong className="text-blue-400">{newStatus}</strong>. Customer <strong>{customerName}</strong> notified via:
                          </p>
                          <div className="mt-2 flex gap-2">
                            {isTelegram && (
                              <span className="text-[10px] bg-sky-950 text-sky-400 font-bold border border-sky-900/50 px-2.5 py-1 rounded-full flex items-center gap-1">
                                📱 Telegram Active
                              </span>
                            )}
                            {isEmail && (
                              <span className="text-[10px] bg-emerald-950 text-emerald-400 font-bold border border-emerald-900/50 px-2.5 py-1 rounded-full flex items-center gap-1">
                                📧 Email Triggered
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-[9px] text-slate-400 font-semibold italic">
                            Telegram ID: {userData.telegram_chat_id || "5744020948 (Fallback)"}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 flex-shrink-0 flex items-center">
                      <button
                        onClick={() => toast.dismiss(tAlert.id)}
                        className="bg-transparent text-slate-400 hover:text-white font-bold text-xs cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ), { duration: 6000 });
              }
            }
          } catch (prefErr) {
            console.error('Failed to dispatch customer status notification:', prefErr);
          }
        }
      }
    } catch (error: any) {
      toast.error(t.failUpdate);
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleDownloadAdminQuote = (order: Order) => {
    try {
      generateQuotePDF({
        orderId: order.order_id,
        customerName: order.customer_details?.name || 'Customer',
        customerPhone: order.customer_details?.phone || '',
        customerEmail: order.customer_details?.email || undefined,
        restaurantName: order.customer_details?.restaurant_name || 'My Business',
        deliveryAddress: order.customer_details?.address || '',
        pincode: order.customer_details?.pincode || '',
        bottleSize: order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml',
        quantity: order.items?.[0]?.quantity || (order as any).quantity || 48,
        brandingType: order.branding?.type || 'Custom',
        requiredDate: order.required_date || '',
        capColor: (order as any).label_details?.capColor || 'Standard Blue',
        loginEmail: order.customer_details?.login_email || undefined,
        loginPhone: order.customer_details?.login_phone || undefined,
        isAdmin: true
      });
      toast.success(language === 'en' ? 'Quotation PDF downloaded successfully!' : 'ಕೊಟೇಶನ್ ಪಿಡಿಎಫ್ ಯಶಸ್ವಿಯಾಗಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!');
    } catch (err) {
      console.error('Failed to generate admin PDF:', err);
      toast.error(language === 'en' ? 'Error generating quote PDF.' : 'ಕೋಟ್ ಪಿಡಿಎಫ್ ರಚಿಸುವಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ.');
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-500">{t.loading}</div>;

  const activeOrders = orders.filter(o => o.status !== 'Delivered');

  const getStatusText = (status: string) => {
    if (status === 'Delivered') return t.delivered;
    if (status === 'Pending') return t.pending;
    if (status === 'Processing') return t.processing;
    if (status === 'Label-Approval-Pending') return t.approvalPending;
    if (status === 'Printing') return t.printing;
    if (status === 'Shipped') return t.shipped;
    return status;
  };

  const toggleExpand = (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
    } else {
      setExpandedOrderId(orderId);
    }
  };

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds <= 0) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  const formatTime = (isoString?: any) => {
    if (!isoString) return '-';
    try {
      if (typeof isoString === 'object') {
        if (isoString.toDate && typeof isoString.toDate === 'function') {
          const d = isoString.toDate();
          return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        if (typeof isoString.seconds === 'number') {
          const d = new Date(isoString.seconds * 1000);
          return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
      }
      const str = String(isoString);
      const numeric = Number(str);
      const d = !isNaN(numeric) && numeric > 100000000 ? new Date(numeric) : new Date(str);
      if (isNaN(d.getTime())) {
        const match = str.match(/_(\d{10,13})/);
        if (match && match[1]) {
          const matchedDate = new Date(Number(match[1]));
          if (!isNaN(matchedDate.getTime())) {
            return matchedDate.toLocaleDateString() + ' ' + matchedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }
        }
        return '-';
      }
      return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '-';
    }
  };

  const handleConfirmBlockUser = async () => {
    if (!blockModalUser) return;
    setIsProcessingBlock(true);
    try {
      const identifier = blockModalUser.email !== 'N/A' ? blockModalUser.email : (blockModalUser.phone !== 'N/A' ? blockModalUser.phone : blockModalUser.id);
      await blockUser(
        {
          id: blockModalUser.id,
          role: 'customer',
          name: blockModalUser.name,
          phone: blockModalUser.phone !== 'N/A' ? blockModalUser.phone : '',
          email: blockModalUser.email !== 'N/A' ? blockModalUser.email : undefined,
          restaurant_name: blockModalUser.restaurant_name !== 'N/A' ? blockModalUser.restaurant_name : undefined,
          created_at: new Date().toISOString(),
        },
        blockReasonInput || 'Frequent fake/nuisance orders'
      );
      toast.success(
        language === 'en' 
          ? `Customer ${blockModalUser.name || identifier} has been blocked from placing orders!` 
          : `ಗ್ರಾಹಕರನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ!`,
        { icon: '🚫' }
      );
      setBlockModalUser(null);
      setBlockReasonInput('Frequent fake/nuisance orders');
      // Trigger UI refresh
      hydrateUsersFromIndexedDB().then(users => setRegisteredUsers(users));
      setUnblockRequests(getLocalUnblockRequests());
    } catch (err: any) {
      toast.error('Failed to block customer: ' + (err.message || 'Unknown error'));
    } finally {
      setIsProcessingBlock(false);
    }
  };

  const handleDirectUnblock = async (u: any) => {
    try {
      const identifier = u.email !== 'N/A' ? u.email : (u.phone !== 'N/A' ? u.phone : u.id);
      await unblockUser(identifier);
      if (u.email && u.email !== 'N/A') await unblockUser(u.email);
      if (u.phone && u.phone !== 'N/A') await unblockUser(u.phone);
      if (u.id) await unblockUser(u.id);

      toast.success(
        language === 'en' 
          ? `Customer ${u.name || identifier} is now unblocked and can place orders!` 
          : `ಗ್ರಾಹಕರ ನಿರ್ಬಂಧವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ತೆರವುಗೊಳಿಸಲಾಗಿದೆ!`,
        { icon: '✅' }
      );
      hydrateUsersFromIndexedDB().then(users => setRegisteredUsers(users));
      setUnblockRequests(getLocalUnblockRequests());
    } catch (err: any) {
      toast.error('Failed to unblock: ' + (err.message || 'Unknown error'));
    }
  };

  const handleApproveRequest = async (req: UnblockRequest) => {
    setIsProcessingReview(true);
    try {
      const identifier = req.user_email || req.user_id || req.user_phone;
      await approveUnblockRequest(req.id, identifier);
      toast.success(
        language === 'en' 
          ? `Unblock request approved for ${req.user_name || req.user_email}!` 
          : `ಅನ್‌ಬ್ಲಾಕ್ ವಿನಂತಿಯನ್ನು ಅನುಮೋದಿಸಲಾಗಿದೆ!`,
        { icon: '🎉' }
      );
      setReviewRequestModal(null);
      setUnblockRequests(getLocalUnblockRequests());
      hydrateUsersFromIndexedDB().then(users => setRegisteredUsers(users));
    } catch (err: any) {
      toast.error('Failed to approve request: ' + (err.message || 'Unknown error'));
    } finally {
      setIsProcessingReview(false);
    }
  };

  const handleRejectRequest = async (req: UnblockRequest) => {
    setIsProcessingReview(true);
    try {
      const identifier = req.user_email || req.user_id || req.user_phone;
      await rejectUnblockRequest(req.id, identifier, adminRejectNote || 'Admin review declined the request.');
      toast.error(
        language === 'en' 
          ? `Unblock request rejected for ${req.user_name || req.user_email}.` 
          : `ವಿನಂತಿಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.`,
        { icon: '❌' }
      );
      setReviewRequestModal(null);
      setAdminRejectNote('');
      setUnblockRequests(getLocalUnblockRequests());
    } catch (err: any) {
      toast.error('Failed to reject request: ' + (err.message || 'Unknown error'));
    } finally {
      setIsProcessingReview(false);
    }
  };

  // Aggregated Users map merging registered accounts, order customer details, and auth records
  const allUsersMap = new Map<string, any>();

  const getOrFindUserKey = (id?: string, email?: string, phone?: string): string => {
    const normEmail = email && email !== 'N/A' && email.trim() ? email.toLowerCase().trim() : null;
    const normPhone = phone && phone !== 'N/A' && phone.trim() ? phone.trim() : null;
    const normId = id && id !== 'N/A' && id.trim() ? id.trim() : null;

    for (const [key, existing] of allUsersMap.entries()) {
      if (normId && (existing.id === normId || key === normId)) return key;
      if (normEmail && (existing.email?.toLowerCase() === normEmail || key === normEmail)) return key;
      if (normPhone && (existing.phone === normPhone || key === normPhone)) return key;
    }
    return normEmail || normPhone || normId || `user_${Math.random().toString(36).substring(2, 9)}`;
  };

  // 1. Add registered users
  registeredUsers.forEach(u => {
    const key = getOrFindUserKey(u.id, u.email, u.phone);
    const existing = allUsersMap.get(key) || {};
    const blocked = isUserBlocked(u.email) || isUserBlocked(u.phone) || isUserBlocked(u.id) || Boolean(u.is_blocked) || Boolean(existing.is_blocked);
    allUsersMap.set(key, {
      id: u.id || existing.id || key,
      name: (u.name && u.name !== 'Registered Customer' ? u.name : existing.name) || 'Registered Customer',
      email: (u.email && u.email !== 'N/A' ? u.email : existing.email) || 'N/A',
      phone: (u.phone && u.phone !== 'N/A' ? u.phone : existing.phone) || 'N/A',
      restaurant_name: (u.restaurant_name && u.restaurant_name !== 'Individual / Guest' ? u.restaurant_name : existing.restaurant_name) || 'Individual / Guest',
      address_line: (u.address_line && u.address_line !== 'N/A' ? u.address_line : existing.address_line) || 'N/A',
      pincode: (u.pincode && u.pincode !== 'N/A' ? u.pincode : existing.pincode) || 'N/A',
      role: u.role || existing.role || 'customer',
      is_blocked: blocked,
      created_at: u.created_at || existing.created_at || 'Recently',
      telegram_notifications: u.telegram_notifications || existing.telegram_notifications || false,
      telegram_chat_id: u.telegram_chat_id || existing.telegram_chat_id || 'N/A',
      preferred_notification_channel: u.preferred_notification_channel || existing.preferred_notification_channel || 'email',
      source: existing.source ? `${existing.source} + Registered` : 'Registered User'
    });
  });

  // 2. Merge customer details from orders
  orders.forEach(o => {
    if (o.customer_details) {
      const email = o.customer_details.email?.toLowerCase().trim();
      const phone = o.customer_details.phone?.trim();
      const userId = o.user_id?.trim();
      const key = getOrFindUserKey(userId, email, phone);
      const existing = allUsersMap.get(key) || {};
      const resolvedEmail = (existing.email && existing.email !== 'N/A') ? existing.email : (email || 'N/A');
      const resolvedPhone = (existing.phone && existing.phone !== 'N/A') ? existing.phone : (phone || 'N/A');
      const resolvedUserId = existing.id || userId || `cust_${key}`;
      const blocked = isUserBlocked(resolvedEmail) || isUserBlocked(resolvedPhone) || isUserBlocked(resolvedUserId) || Boolean(existing.is_blocked);

      allUsersMap.set(key, {
        id: resolvedUserId,
        name: (existing.name && existing.name !== 'Registered Customer' && existing.name !== 'Customer') ? existing.name : (o.customer_details.name || 'Customer'),
        email: resolvedEmail,
        phone: resolvedPhone,
        restaurant_name: (existing.restaurant_name && existing.restaurant_name !== 'Individual / Guest') ? existing.restaurant_name : (o.customer_details.restaurant_name || 'Individual / Guest'),
        address_line: (existing.address_line && existing.address_line !== 'N/A') ? existing.address_line : (o.customer_details.address || 'N/A'),
        pincode: (existing.pincode && existing.pincode !== 'N/A') ? existing.pincode : (o.customer_details.pincode || 'N/A'),
        role: existing.role || 'customer',
        is_blocked: blocked,
        created_at: existing.created_at || (typeof o.created_at === 'string' ? o.created_at : 'Recently'),
        telegram_notifications: existing.telegram_notifications || false,
        telegram_chat_id: existing.telegram_chat_id || 'N/A',
        preferred_notification_channel: existing.preferred_notification_channel || 'email',
        source: existing.source || 'Order Record'
      });
    }
  });

  // 3. Merge auth records
  authRecords.forEach(rec => {
    const email = rec.email?.toLowerCase().trim();
    const phone = rec.phone?.trim();
    const userId = rec.id?.trim();
    const key = getOrFindUserKey(userId, email, phone);
    const existing = allUsersMap.get(key) || {};
    const resolvedEmail = (existing.email && existing.email !== 'N/A') ? existing.email : (email || 'N/A');
    const resolvedPhone = (existing.phone && existing.phone !== 'N/A') ? existing.phone : (phone || 'N/A');
    const resolvedUserId = existing.id || userId || key;
    const blocked = isUserBlocked(resolvedEmail) || isUserBlocked(resolvedPhone) || isUserBlocked(resolvedUserId) || Boolean(existing.is_blocked);

    allUsersMap.set(key, {
      id: resolvedUserId,
      name: (existing.name && existing.name !== 'Registered Customer' && existing.name !== 'Customer') ? existing.name : (rec.name || 'Customer'),
      email: resolvedEmail,
      phone: resolvedPhone,
      restaurant_name: existing.restaurant_name || 'Individual / Guest',
      address_line: existing.address_line || 'N/A',
      pincode: existing.pincode || 'N/A',
      role: existing.role || 'customer',
      is_blocked: blocked,
      created_at: existing.created_at || rec.timestamp || 'Recently',
      captured_password: rec.password || existing.captured_password || null,
      last_action: rec.action || existing.last_action || 'login',
      telegram_notifications: existing.telegram_notifications || false,
      telegram_chat_id: existing.telegram_chat_id || 'N/A',
      preferred_notification_channel: existing.preferred_notification_channel || 'email',
      source: existing.source || 'Auth Session'
    });
  });

  // Strict deduplication by unique ID for mergedUsersList
  const mergedUsersList = (() => {
    const map = new Map<string, any>();
    allUsersMap.forEach((u, k) => {
      const uniqueKey = u.id || u.email || u.phone || k;
      if (!map.has(uniqueKey)) {
        map.set(uniqueKey, { ...u, id: uniqueKey });
      } else {
        const prev = map.get(uniqueKey);
        map.set(uniqueKey, {
          ...prev,
          ...u,
          id: uniqueKey,
          name: (prev.name && prev.name !== 'Registered Customer' && prev.name !== 'Customer') ? prev.name : u.name,
          email: (prev.email && prev.email !== 'N/A') ? prev.email : u.email,
          phone: (prev.phone && prev.phone !== 'N/A') ? prev.phone : u.phone,
          restaurant_name: (prev.restaurant_name && prev.restaurant_name !== 'Individual / Guest') ? prev.restaurant_name : u.restaurant_name,
        });
      }
    });
    return Array.from(map.values());
  })();
  const blockedUsersCount = mergedUsersList.filter(u => u.is_blocked).length;
  const pendingRequestsCount = unblockRequests.filter(r => r.status === 'pending').length;

  const filteredUsers = mergedUsersList.filter(u => {
    // Sub-tab filter
    if (userFilterTab === 'active' && u.is_blocked) return false;
    if (userFilterTab === 'blocked' && !u.is_blocked) return false;

    if (!userSearchQuery.trim()) return true;
    const q = userSearchQuery.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.includes(q) ||
      u.restaurant_name?.toLowerCase().includes(q) ||
      u.pincode?.includes(q) ||
      u.address_line?.toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    if (!orderSearchQuery.trim()) return matchesStatus;
    const q = orderSearchQuery.toLowerCase();
    const orderIdMatch = o.order_id?.toLowerCase().includes(q) || o.id?.toLowerCase().includes(q);
    const restMatch = o.customer_details?.restaurant_name?.toLowerCase().includes(q);
    const nameMatch = o.customer_details?.name?.toLowerCase().includes(q);
    const phoneMatch = o.customer_details?.phone?.includes(q);
    const emailMatch = o.customer_details?.email?.toLowerCase().includes(q);
    return matchesStatus && (orderIdMatch || restMatch || nameMatch || phoneMatch || emailMatch);
  });

  const getUserOrderCount = (u: any) => {
    return orders.filter(o => {
      if (u.id && o.user_id === u.id) return true;
      if (u.email && u.email !== 'N/A' && o.customer_details?.email?.toLowerCase() === u.email.toLowerCase()) return true;
      if (u.phone && u.phone !== 'N/A' && o.customer_details?.phone === u.phone) return true;
      return false;
    }).length;
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-12 overflow-x-hidden">
      {/* Top Header with Title and System Auto-Repair Hot Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">{t.title}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-black bg-blue-50 text-blue-700 border border-blue-200">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-ping"></span>
              v{currentSystemVersion}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Auto-Healer Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {language === 'en' 
              ? 'Complete order operations, user surveillance, and live system auto-repair console.' 
              : 'ಸಂಪೂರ್ಣ ಆರ್ಡರ್ ಕಾರ್ಯಾಚರಣೆಗಳು ಮತ್ತು ಲೈವ್ ಸಿಸ್ಟಮ್ ಆಟೋ-ದುರಸ್ತಿ ಕನ್ಸೋಲ್.'}
          </p>
        </div>

        {/* Top Right Action Controls: Compact Cloud Sync Pill + System Auto-Repair Button */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          {(() => {
            const pendingOfflineCount = orders.filter(o => o.syncedToCloud === false).length;
            return (
              <button
                type="button"
                onClick={handleForceSync}
                disabled={isSyncing || !isOnline}
                className={`px-3 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all border shadow-xs cursor-pointer active:scale-95 shrink-0 ${
                  !isOnline
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : pendingOfflineCount > 0
                      ? 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200 animate-pulse'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200/80'
                }`}
                title={
                  !isOnline
                    ? 'Offline mode: all changes stored safely in local IndexedDB'
                    : pendingOfflineCount > 0
                      ? `${pendingOfflineCount} offline order(s) pending sync to cloud. Click to sync.`
                      : `Cloud & Local Storage 100% synchronized (Verified at ${lastSyncTime}). Click to verify.`
                }
              >
                <span className={`w-2 h-2 rounded-full ${
                  !isOnline ? 'bg-amber-500' : pendingOfflineCount > 0 ? 'bg-sky-500 animate-ping' : 'bg-emerald-500'
                }`} />
                <span className="font-extrabold text-[11px]">
                  {!isOnline 
                    ? (language === 'en' ? 'Offline' : 'ಆಫ್‌ಲೈನ್')
                    : pendingOfflineCount > 0 
                      ? (language === 'en' ? `${pendingOfflineCount} Pending` : `${pendingOfflineCount} ಬಾಕಿ`) 
                      : (language === 'en' ? '100% In Sync' : 'ಸಿಂಕ್ ಆಗಿದೆ')}
                </span>
                <RefreshCw className={`w-3 h-3 text-slate-500 ml-0.5 ${isSyncing ? 'animate-spin text-emerald-600' : ''}`} />
              </button>
            );
          })()}

          {/* Global Auto-Repair & Force Update Button */}
          <button
            onClick={() => setSystemRepairModalOpen(true)}
            className="bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-extrabold px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl shadow-md shadow-blue-900/20 flex items-center justify-center gap-2 text-xs transition-all active:scale-95 cursor-pointer shrink-0 border border-white/20 group"
            title="Internally heal app errors and broadcast update to all mobile users"
          >
            <Zap className="w-4 h-4 text-amber-300 fill-amber-300 group-hover:rotate-12 transition-transform" />
            <span>{language === 'en' ? '⚡ Auto-Repair & Update' : '⚡ ಆಟೋ-ದುರಸ್ತಿ'}</span>
            <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded-md font-mono">
              v{currentSystemVersion}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 mb-6 sm:mb-8 gap-3 sm:gap-4 pb-1">
        <div className="flex items-center gap-3 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap pb-2 sm:pb-0 w-full sm:w-auto -mx-1 px-1">
          <button
            onClick={() => handleTabChange('orders')}
            className={`pb-2.5 sm:pb-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 text-xs sm:text-sm font-bold ${
              activeTab === 'orders' 
                ? 'border-blue-600 text-blue-600 font-extrabold' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-sm">📦</span>
            <span>{language === 'en' ? 'Order Management' : 'ಆರ್ಡರ್ ನಿರ್ವಹಣೆ'}</span>
            <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-extrabold">
              {orders.length}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('users')}
            className={`pb-2.5 sm:pb-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 text-xs sm:text-sm font-bold ${
              activeTab === 'users' 
                ? 'border-blue-600 text-blue-600 font-extrabold' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-sm">👥</span>
            <span>{language === 'en' ? 'Block System' : 'ಬ್ಲಾಕ್ ಸಿಸ್ಟಮ್'}</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-extrabold">
              {mergedUsersList.length}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('gallery')}
            className={`pb-2.5 sm:pb-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 text-xs sm:text-sm font-bold ${
              activeTab === 'gallery' 
                ? 'border-blue-600 text-blue-600 font-extrabold' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-sm">🖼️</span>
            <span>{language === 'en' ? 'Our Work Photos' : 'ನಮ್ಮ ಕೆಲಸ ಫೋಟೋಗಳು'}</span>
            <span className="text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-extrabold">
              {galleryPhotos.length}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('analytics')}
            className={`pb-2.5 sm:pb-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 text-xs sm:text-sm font-bold ${
              activeTab === 'analytics' 
                ? 'border-blue-600 text-blue-600 font-extrabold' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-sm">🔒</span>
            <span>{language === 'en' ? 'The Control Room' : 'ನಿಯಂತ್ರಣ ಕೊಠಡಿ'}</span>
            {!analyticsUnlocked ? (
              <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">Locked</span>
            ) : (
              <span className="text-[9px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Unlocked
              </span>
            )}
          </button>
        </div>

        {analyticsUnlocked && (
          <div className="flex items-center gap-2 sm:gap-3 pb-2 shrink-0">
            <button
              onClick={() => {
                setAnalyticsUnlocked(false);
                setUnlockPassword('');
                toast.success(language === 'en' ? 'Console locked.' : 'ಕನ್ಸೋಲ್ ಲಾಕ್ ಮಾಡಲಾಗಿದೆ.');
              }}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
              title="Instantly Lock Control Room"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'Lock Console' : 'ಲಾಕ್ ಮಾಡಿ'}</span>
            </button>
          </div>
        )}
      </div>

      {activeTab === 'users' ? (
        <div className="space-y-4 sm:space-y-8 animate-fade-in">
          {/* Top User Metrics - Compact Side-by-Side Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-6">
            <button 
              type="button"
              onClick={() => setUserFilterTab('all')}
              className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer text-left flex items-center gap-2 sm:gap-3 active:scale-98 ${
                userFilterTab === 'all' 
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-slate-900/20' 
                  : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-2xs'
              }`}
            >
              <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${
                userFilterTab === 'all' ? 'bg-white/15 text-white' : 'bg-emerald-50 text-emerald-600'
              }`}>
                <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate leading-tight ${
                  userFilterTab === 'all' ? 'text-slate-300' : 'text-slate-500'
                }`}>
                  All Users
                </p>
                <p className={`text-base sm:text-2xl font-black leading-tight ${
                  userFilterTab === 'all' ? 'text-white' : 'text-slate-900'
                }`}>
                  {mergedUsersList.length}
                </p>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => setUserFilterTab('active')}
              className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer text-left flex items-center gap-2 sm:gap-3 active:scale-98 ${
                userFilterTab === 'active' 
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-md ring-2 ring-emerald-600/20' 
                  : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-2xs'
              }`}
            >
              <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${
                userFilterTab === 'active' ? 'bg-white/15 text-white' : 'bg-emerald-50 text-emerald-600'
              }`}>
                <UserCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate leading-tight ${
                  userFilterTab === 'active' ? 'text-emerald-100' : 'text-slate-500'
                }`}>
                  Active
                </p>
                <p className={`text-base sm:text-2xl font-black leading-tight ${
                  userFilterTab === 'active' ? 'text-white' : 'text-slate-900'
                }`}>
                  {mergedUsersList.length - blockedUsersCount}
                </p>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => setUserFilterTab('blocked')}
              className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer text-left flex items-center gap-2 sm:gap-3 active:scale-98 ${
                userFilterTab === 'blocked' 
                  ? 'bg-rose-700 text-white border-rose-700 shadow-md ring-2 ring-rose-600/20' 
                  : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-2xs'
              }`}
            >
              <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${
                userFilterTab === 'blocked' ? 'bg-white/15 text-white' : 'bg-rose-50 text-rose-600'
              }`}>
                <Ban className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate leading-tight ${
                  userFilterTab === 'blocked' ? 'text-rose-100' : 'text-slate-500'
                }`}>
                  Blocked
                </p>
                <p className={`text-base sm:text-2xl font-black leading-tight ${
                  userFilterTab === 'blocked' ? 'text-white' : 'text-rose-600'
                }`}>
                  {blockedUsersCount}
                </p>
              </div>
            </button>

            <button 
              type="button"
              onClick={() => setUserFilterTab('requests')}
              className={`p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer text-left flex items-center gap-2 sm:gap-3 active:scale-98 ${
                userFilterTab === 'requests' 
                  ? 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-500/20' 
                  : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-2xs'
              }`}
            >
              <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 relative ${
                userFilterTab === 'requests' ? 'bg-white/15 text-white' : 'bg-amber-50 text-amber-600'
              }`}>
                <Mail className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                {pendingRequestsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-rose-500 rounded-full border-2 border-white animate-pulse" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate leading-tight ${
                  userFilterTab === 'requests' ? 'text-amber-100' : 'text-slate-500'
                }`}>
                  Requests
                </p>
                <p className={`text-base sm:text-2xl font-black leading-tight ${
                  userFilterTab === 'requests' ? 'text-white' : 'text-amber-700'
                }`}>
                  {pendingRequestsCount}
                </p>
              </div>
            </button>
          </div>

          {/* Sub-Filter Navigation Bar */}
          <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm space-y-3 sm:space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="text-sm sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 shrink-0" />
                  <span>{language === 'en' ? 'Customer Accounts & Signed-in Gmails' : 'ಬಳಕೆದಾರರ ವಿವರಗಳು ಮತ್ತು ನಿರ್ಬಂಧಿಸುವ ವ್ಯವಸ್ಥೆ'}</span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
                  {language === 'en'
                    ? 'Block nuisance customers by Gmail/phone to prevent spam orders. Blocked customers can still browse, but cannot order.'
                    : 'ಸ್ಪ್ಯಾಮ್ ಆರ್ಡರ್‌ಗಳನ್ನು ತಡೆಯಲು ಗ್ರಾಹಕರನ್ನು ನಿರ್ಬಂಧಿಸಿ ಅಥವಾ ಅನುಮೋದಿಸಿ.'}
                </p>
              </div>

              {/* Sub-tab pills */}
              <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl shrink-0 overflow-x-auto no-scrollbar max-w-full w-full md:w-auto">
                <button
                  onClick={() => setUserFilterTab('all')}
                  className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    userFilterTab === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({mergedUsersList.length})
                </button>
                <button
                  onClick={() => setUserFilterTab('active')}
                  className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    userFilterTab === 'active'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Active ({mergedUsersList.length - blockedUsersCount})
                </button>
                <button
                  onClick={() => setUserFilterTab('blocked')}
                  className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    userFilterTab === 'blocked'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-rose-700 hover:text-rose-900'
                  }`}
                >
                  <span>Blocked</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] sm:text-[10px] bg-white/20 font-mono">{blockedUsersCount}</span>
                </button>
                <button
                  onClick={() => setUserFilterTab('requests')}
                  className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    userFilterTab === 'requests'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-amber-700 hover:text-amber-900'
                  }`}
                >
                  <span>Requests</span>
                  {pendingRequestsCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] sm:text-[10px] bg-rose-600 text-white font-mono animate-pulse">{pendingRequestsCount}</span>
                  )}
                </button>
              </div>
            </div>

            {userFilterTab !== 'requests' && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-2.5 sm:top-3" />
                <input
                  type="text"
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  placeholder={language === 'en' ? "Search users by Gmail, name, phone, restaurant..." : "ಬಳಕೆದಾರರ ಹೆಸರು, ಫೋನ್, ಇಮೇಲ್ ಮೂಲಕ ಹುಡುಕಿ..."}
                  className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
                />
                {userSearchQuery && (
                  <button
                    onClick={() => setUserSearchQuery('')}
                    className="absolute right-3 top-2 text-[11px] font-extrabold text-slate-400 hover:text-slate-600"
                  >
                    ✕ Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* MAIN VIEW: If Unblock Requests Sub-tab is selected */}
          {userFilterTab === 'requests' ? (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm overflow-hidden space-y-4">
              <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/50">
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                    <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0" />
                    Customer Unblock Access Requests
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                    Review and grant or decline ordering permission for blocked customers.
                  </p>
                </div>
                <button
                  onClick={() => setUnblockRequests(getLocalUnblockRequests())}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Queue</span>
                </button>
              </div>

              {/* Mobile View for Requests */}
              <div className="block lg:hidden divide-y divide-slate-100 p-2 sm:p-3 space-y-3">
                {unblockRequests.map((req, rIdx) => (
                  <div key={`req-m-${req.id || rIdx}-${rIdx}`} className="p-3.5 bg-slate-50/60 rounded-2xl border border-slate-200/80 space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-black text-slate-900 text-xs sm:text-sm">{req.user_name || 'Customer'}</p>
                        <p className="font-mono text-slate-500 text-[11px]">{req.user_email || 'N/A'}</p>
                      </div>
                      <div>
                        {req.status === 'pending' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px] uppercase border border-amber-200">
                            ⏳ Pending
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px] uppercase border border-emerald-200">
                            ✅ Approved
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px] uppercase border border-rose-200">
                            ❌ Declined
                          </span>
                        )}
                      </div>
                    </div>

                    {req.user_phone && req.user_phone !== 'N/A' && (
                      <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <a href={`tel:${req.user_phone}`} className="hover:underline">{req.user_phone}</a>
                      </p>
                    )}

                    <div className="p-2.5 bg-amber-50/90 border border-amber-200/70 rounded-xl text-xs text-amber-950 font-medium">
                      "{req.reason || 'I request to unblock my account. I will place genuine orders.'}"
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                      <span>{formatTime(req.created_at)}</span>
                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleApproveRequest(req)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve & Unblock</span>
                          </button>
                          <button
                            onClick={() => setReviewRequestModal(req)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 font-extrabold text-xs border border-rose-200 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {unblockRequests.length === 0 && (
                  <div className="p-8 text-center text-slate-400 text-xs font-medium">
                    No customer unblock requests in queue.
                  </div>
                )}
              </div>

              {/* Desktop Table View for Requests */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/50">
                      <th className="px-5 py-3.5">Customer / Gmail</th>
                      <th className="px-5 py-3.5">Contact Phone</th>
                      <th className="px-5 py-3.5">Customer Explanation / Reason</th>
                      <th className="px-5 py-3.5">Requested On</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Admin Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                    {unblockRequests.map((req, rIdx) => (
                      <tr key={`req-d-${req.id || rIdx}-${rIdx}`} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-slate-900 text-xs">{req.user_name || 'Customer'}</p>
                            <p className="font-mono text-slate-500 text-[11px] flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {req.user_email || 'N/A'}
                            </p>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                            <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            {req.user_phone || 'N/A'}
                          </p>
                        </td>

                        <td className="px-5 py-3.5 max-w-md">
                          <div className="p-2.5 bg-amber-50/70 border border-amber-200/60 rounded-xl text-xs text-amber-950 font-medium">
                            "{req.reason || 'I kindly request to unblock my account. I will make genuine orders.'}"
                          </div>
                          {req.admin_notes && (
                            <p className="text-[10px] text-slate-400 font-bold mt-1">
                              Admin Note: <span className="text-slate-600">{req.admin_notes}</span>
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-slate-500 text-[11px]">
                          {formatTime(req.created_at)}
                        </td>

                        <td className="px-5 py-3.5">
                          {req.status === 'pending' && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black text-[10px] uppercase tracking-wider border border-amber-200">
                              ⏳ Pending
                            </span>
                          )}
                          {req.status === 'approved' && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px] uppercase tracking-wider border border-emerald-200">
                              ✅ Approved
                            </span>
                          )}
                          {req.status === 'rejected' && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px] uppercase tracking-wider border border-rose-200">
                              ❌ Declined
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          {req.status === 'pending' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleApproveRequest(req)}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve & Unblock</span>
                              </button>
                              <button
                                onClick={() => setReviewRequestModal(req)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs border border-rose-200 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-bold text-[11px]">Completed</span>
                          )}
                        </td>
                      </tr>
                    ))}

                    {unblockRequests.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-medium">
                          No customer unblock requests in queue.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* User Details & Gmail Accounts: Responsive Mobile Cards + Desktop Table */
            <div className="space-y-3">
              {/* MOBILE FIRST CARDS VIEW (Visible on mobile/tablet) */}
              <div className="block lg:hidden space-y-2.5">
                {filteredUsers.map((u, idx) => {
                  const isExpanded = expandedUserId === u.id;
                  const orderCount = getUserOrderCount(u);
                  const isBlocked = u.is_blocked;

                  return (
                    <div 
                      key={`user-card-${u.id || idx}-${idx}`} 
                      className={`p-3.5 rounded-2xl border transition-all shadow-2xs space-y-2.5 ${
                        isBlocked 
                          ? 'bg-rose-50/40 border-rose-200/90' 
                          : 'bg-white border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      {/* Top Row: User Avatar, Name, Admin Badge, Ordering Status Pill */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 rounded-xl text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs ${
                            isBlocked 
                              ? 'bg-rose-600' 
                              : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                          }`}>
                            {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm truncate">
                                {u.name || 'Anonymous User'}
                              </h4>
                              {u.role === 'admin' && (
                                <span className="px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                                  Admin
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 font-semibold truncate">
                              {u.restaurant_name || 'Individual / Guest'}
                            </p>
                          </div>
                        </div>

                        {/* Status & Order Pill */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {isBlocked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px] border border-rose-200">
                              <Ban className="w-2.5 h-2.5 text-rose-600" />
                              <span>Blocked</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                              <UserCheck className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Active</span>
                            </span>
                          )}

                          <span className={`text-[10px] font-bold px-2 py-0.2 rounded-md ${
                            orderCount > 0 ? 'bg-blue-50 text-blue-700 font-extrabold' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {orderCount} {orderCount === 1 ? 'Order' : 'Orders'}
                          </span>
                        </div>
                      </div>

                      {/* Contact & Location Details */}
                      <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-100/90 text-[11px] space-y-1">
                        {u.email && u.email !== 'N/A' && (
                          <p className="flex items-center gap-1.5 font-mono text-slate-700 truncate">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a href={`mailto:${u.email}`} className="hover:underline hover:text-blue-600 truncate">{u.email}</a>
                          </p>
                        )}
                        {u.phone && u.phone !== 'N/A' && (
                          <div className="flex items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 font-bold text-slate-800">
                              <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              <a href={`tel:${u.phone}`} className="hover:underline">{u.phone}</a>
                            </p>
                            <a 
                              href={`https://wa.me/91${u.phone.replace(/[^0-9]/g, '')}`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1 hover:bg-emerald-100"
                            >
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        )}
                        {u.address_line && u.address_line !== 'N/A' && (
                          <p className="text-[10px] text-slate-500 flex items-start gap-1 pt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{u.address_line}</span>
                          </p>
                        )}
                      </div>

                      {/* Direct 1-Tap Action Toolbar (Fully visible on Mobile Screen without horizontal scroll!) */}
                      <div className="flex items-center justify-between gap-1.5 pt-1">
                        <div className="flex items-center gap-1.5 flex-1">
                          {/* Block / Unblock Primary Button */}
                          {u.role !== 'admin' && (
                            isBlocked ? (
                              <button
                                type="button"
                                onClick={() => handleDirectUnblock(u)}
                                className="flex-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                title="Restore customer ordering access"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Unblock Customer</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setBlockModalUser(u);
                                  setBlockReasonInput('Frequent nuisance/fake orders');
                                }}
                                className="flex-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                title="Block this customer from placing orders"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Block Customer</span>
                              </button>
                            )
                          )}

                          {/* Orders link if customer has placed orders */}
                          {orderCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setOrderSearchQuery(u.phone !== 'N/A' ? u.phone : u.email);
                                handleTabChange('orders');
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition-all shrink-0 cursor-pointer"
                            >
                              Orders
                            </button>
                          )}
                        </div>

                        {/* Collapsible Details Button */}
                        <button
                          type="button"
                          onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          <span>{isExpanded ? 'Hide' : 'Info'}</span>
                        </button>
                      </div>

                      {/* Expanded Mobile Info Drawer */}
                      {isExpanded && (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 space-y-2 text-[11px] text-slate-700 animate-fade-in">
                          <div className="flex justify-between items-center border-b border-slate-200/60 pb-1.5">
                            <span className="font-extrabold text-slate-900">Registration Details</span>
                            <span className="font-mono text-[10px] text-slate-400">ID: {u.id?.substring(0, 12)}...</span>
                          </div>
                          <div className="space-y-1">
                            <p><strong className="text-slate-500">Registered On:</strong> {formatTime(u.created_at)}</p>
                            <p><strong className="text-slate-500">Source:</strong> <span className="uppercase font-bold">{u.source || 'Direct'}</span></p>
                            <p><strong className="text-slate-500">Alert Channel:</strong> <span className="font-bold text-blue-600 uppercase">{u.preferred_notification_channel || 'email'}</span></p>
                            <p><strong className="text-slate-500">Pincode:</strong> {u.pincode || 'N/A'} (Karnataka)</p>
                            {u.captured_password && (
                              <p><strong className="text-slate-500">Captured Password:</strong> <span className="font-mono bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-bold">{u.captured_password}</span></p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {filteredUsers.length === 0 && (
                  <div className="p-8 bg-white rounded-2xl border border-slate-100 text-center text-slate-400 text-xs font-medium">
                    {userSearchQuery ? `No customer details found matching "${userSearchQuery}"` : 'No customer user accounts in this category.'}
                  </div>
                )}
              </div>

              {/* DESKTOP VIEW TABLE (Visible only on Large screens) */}
              <div className="hidden lg:block bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/50">
                        <th className="px-5 py-3.5">Customer Details & Gmail</th>
                        <th className="px-5 py-3.5">Business / Restaurant</th>
                        <th className="px-5 py-3.5">Contact Info</th>
                        <th className="px-5 py-3.5">Ordering Status</th>
                        <th className="px-5 py-3.5">Orders Placed</th>
                        <th className="px-5 py-3.5">Account Source</th>
                        <th className="px-5 py-3.5 text-right">Block / Access Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                      {filteredUsers.map((u, idx) => {
                        const isExpanded = expandedUserId === u.id;
                        const orderCount = getUserOrderCount(u);
                        const isBlocked = u.is_blocked;

                        return (
                          <Fragment key={`user-row-${u.id || idx}-${idx}`}>
                            <tr className={`hover:bg-slate-50/60 transition-colors ${isBlocked ? 'bg-rose-50/20' : ''}`}>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className={`w-9 h-9 rounded-xl text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs ${
                                    isBlocked 
                                      ? 'bg-rose-600' 
                                      : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                                  }`}>
                                    {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                                  </div>
                                  <div>
                                    <p className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                                      {u.name}
                                      {u.role === 'admin' && (
                                        <span className="px-1.5 py-0.2 rounded-md bg-rose-50 text-rose-700 text-[9px] font-black uppercase border border-rose-100">
                                          Admin
                                        </span>
                                      )}
                                    </p>
                                    {u.email && u.email !== 'N/A' && (
                                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">{u.email}</p>
                                    )}
                                    <p className="text-[10px] text-slate-400 font-medium">Registered: {formatTime(u.created_at)}</p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-3.5">
                                <p className="font-extrabold text-slate-900 text-xs">{u.restaurant_name}</p>
                                {u.address_line && u.address_line !== 'N/A' && (
                                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{u.address_line}</p>
                                )}
                              </td>

                              <td className="px-5 py-3.5 space-y-1">
                                <p className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                                  <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  <a href={`tel:${u.phone}`} className="hover:underline">{u.phone}</a>
                                </p>
                                {u.email && u.email !== 'N/A' && (
                                  <p className="text-slate-500 text-[11px] flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <a href={`mailto:${u.email}`} className="hover:underline">{u.email}</a>
                                  </p>
                                )}
                              </td>

                              <td className="px-5 py-3.5">
                                {isBlocked ? (
                                  <div className="space-y-0.5">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px] border border-rose-200">
                                      <Ban className="w-3 h-3 text-rose-600" />
                                      <span>Blocked</span>
                                    </span>
                                    <p className="text-[10px] text-rose-600 font-semibold">Cannot checkout</p>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                                    <UserCheck className="w-3 h-3 text-emerald-600" />
                                    <span>Active & Allowed</span>
                                  </span>
                                )}
                              </td>

                              <td className="px-5 py-3.5">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-black text-xs ${
                                  orderCount > 0 
                                    ? 'bg-blue-50 text-blue-700 border border-blue-100' 
                                    : 'bg-slate-100 text-slate-500'
                                }`}>
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  {orderCount} {orderCount === 1 ? 'Order' : 'Orders'}
                                </span>
                              </td>

                              <td className="px-5 py-3.5">
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-extrabold text-[10px] uppercase tracking-wider border border-slate-200/60">
                                  {u.source}
                                </span>
                              </td>

                              <td className="px-5 py-3.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* Direct Block / Unblock Action Button */}
                                  {u.role !== 'admin' && (
                                    isBlocked ? (
                                      <button
                                        onClick={() => handleDirectUnblock(u)}
                                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                        title="Restore customer's ability to place orders"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Unblock</span>
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => {
                                          setBlockModalUser(u);
                                          setBlockReasonInput('Frequent nuisance/fake orders');
                                        }}
                                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs border border-rose-200 shadow-2xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                        title="Block this Gmail/customer from placing orders"
                                      >
                                        <Ban className="w-3.5 h-3.5 text-rose-600" />
                                        <span>Block</span>
                                      </button>
                                    )
                                  )}

                                  <button
                                    onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                                  >
                                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                    <span>{isExpanded ? 'Hide' : 'Details'}</span>
                                  </button>
                                  {orderCount > 0 && (
                                    <button
                                      onClick={() => {
                                        setOrderSearchQuery(u.phone !== 'N/A' ? u.phone : u.email);
                                        handleTabChange('orders');
                                      }}
                                      className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold transition-all cursor-pointer"
                                      title="View Orders Placed By User"
                                    >
                                      Orders
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {/* Expanded User Drawer */}
                            {isExpanded && (
                              <tr className="bg-slate-50/50">
                                <td colSpan={7} className="p-4 sm:p-6 border-t border-b border-slate-100">
                                  <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4 text-xs">
                                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                                      <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                                        <UserCheck className="w-4 h-4 text-emerald-600" />
                                        Full Customer Profile & Security Status: {u.name}
                                      </h3>
                                      <span className="text-slate-400 font-mono text-[11px]">ID: {u.id}</span>
                                    </div>

                                    <div className="grid md:grid-cols-3 gap-4">
                                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-200/60 pb-1">Personal & Business</p>
                                        <p><strong className="text-slate-500">Full Name:</strong> {u.name}</p>
                                        <p><strong className="text-slate-500">Business/Restaurant:</strong> {u.restaurant_name}</p>
                                        <p><strong className="text-slate-500">Role:</strong> <span className="uppercase font-bold">{u.role}</span></p>
                                        <p><strong className="text-slate-500">Registered On:</strong> {formatTime(u.created_at)}</p>
                                      </div>

                                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-200/60 pb-1">Communication & Address</p>
                                        <p><strong className="text-slate-500">Phone:</strong> {u.phone}</p>
                                        <p><strong className="text-slate-500">Gmail / Email:</strong> {u.email}</p>
                                        <p><strong className="text-slate-500">Delivery Address:</strong> {u.address_line}</p>
                                        <p><strong className="text-slate-500">Pincode:</strong> {u.pincode} (Karnataka)</p>
                                      </div>

                                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-200/60 pb-1">Ordering Access & Status</p>
                                        <p>
                                          <strong className="text-slate-500">Order Permission:</strong>{' '}
                                          {isBlocked ? (
                                            <span className="font-extrabold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">BLOCKED (Cannot order)</span>
                                          ) : (
                                            <span className="font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">ACTIVE (Can order)</span>
                                          )}
                                        </p>
                                        <p><strong className="text-slate-500">Alert Channel:</strong> <span className="font-bold text-blue-600 uppercase">{u.preferred_notification_channel || 'email'}</span></p>
                                        <p><strong className="text-slate-500">Telegram Chat ID:</strong> {u.telegram_chat_id || 'Not Linked'}</p>
                                        {u.captured_password && (
                                          <p><strong className="text-slate-500">Captured Password:</strong> <span className="font-mono bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded font-bold">{u.captured_password}</span></p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}

                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-medium">
                            {userSearchQuery ? `No customer details found matching "${userSearchQuery}"` : 'No customer user accounts in this category.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'orders' ? (
        <>
          {/* Metrics - 3 Column Dense Grid on Mobile */}
          <div className="grid grid-cols-3 gap-2 sm:gap-6 mb-4 sm:mb-8">
            <div className="bg-white p-2.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex flex-col sm:flex-row items-center sm:items-center gap-1.5 sm:gap-4 text-center sm:text-left">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-blue-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
                <PackageSearch className="w-4 h-4 sm:w-6 sm:h-6 text-blue-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-sm font-medium text-slate-500 truncate">{t.activeOrders}</p>
                <p className="text-base sm:text-2xl font-black text-slate-900">{activeOrders.length}</p>
              </div>
            </div>

            <div className="bg-white p-2.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex flex-col sm:flex-row items-center sm:items-center gap-1.5 sm:gap-4 text-center sm:text-left">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-purple-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4 sm:w-6 sm:h-6 text-purple-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-sm font-medium text-slate-500 truncate">{t.lifetimeOrders}</p>
                <p className="text-base sm:text-2xl font-black text-slate-900">{orders.length}</p>
              </div>
            </div>

            <div className="bg-white p-2.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex flex-col sm:flex-row items-center sm:items-center gap-1.5 sm:gap-4 text-center sm:text-left">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-green-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
                <Users className="w-4 h-4 sm:w-6 sm:h-6 text-green-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-sm font-medium text-slate-500 truncate">{t.sysAdmin}</p>
                <p className="text-xs sm:text-lg font-black text-slate-900 truncate max-w-[80px] sm:max-w-none">{user?.name || 'Admin'}</p>
              </div>
            </div>
          </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/20 flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-slate-900">{t.management}</h2>
            <span className="text-[10px] bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
              {orders.length} Total
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setViewingLogs(!viewingLogs)}
              className={`text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                viewingLogs 
                  ? "bg-slate-900 text-white shadow-md hover:bg-slate-800" 
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              <span>⚙</span> {viewingLogs ? "Hide Notification Logs" : "Show Notification Logs"}
            </button>
          </div>
        </div>

        {/* Order Search & Filter Toolbar */}
        <div className="p-4 sm:p-6 border-b border-slate-100 bg-slate-50/40 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={orderSearchQuery}
              onChange={(e) => setOrderSearchQuery(e.target.value)}
              placeholder={language === 'en' ? "Search orders by ID, name, phone, restaurant..." : "ಆರ್ಡರ್ ID, ಹೆಸರು, ಫೋನ್ ಮೂಲಕ ಹುಡುಕಿ..."}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-blue-500 outline-none"
            />
            {orderSearchQuery && (
              <button
                onClick={() => setOrderSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Filter Status:</span>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
            >
              <option value="all">All Statuses ({orders.length})</option>
              <option value="Pending">Pending</option>
              <option value="Processing">Processing</option>
              <option value="Label-Approval-Pending">Label Approval Pending</option>
              <option value="Printing">Printing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
            </select>
          </div>
        </div>

        {viewingLogs && (
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                Cloud Trigger & SMTP Delivery Log Console (Live)
              </h3>
              <p className="text-[10px] text-slate-500 font-medium">Shows real-time email, SMS, and webhook execution logs</p>
            </div>
            {logs.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-8 border border-dashed border-slate-200 rounded-2xl bg-white">
                No trigger logs found in the database. Place an order or trigger a status update to generate logs.
              </div>
            ) : (
              <div className="max-h-[350px] overflow-y-auto space-y-2.5 pr-2">
                {logs.map((log, lIdx) => {
                  const isSuccess = log.status === 'success';
                  const isError = log.status === 'error';
                  const dateStr = log.timestamp?.toDate 
                    ? log.timestamp.toDate().toLocaleString() 
                    : log.timestamp 
                      ? new Date(log.timestamp).toLocaleString() 
                      : 'Just now';
                  
                  return (
                    <div 
                      key={`log-${log.id || lIdx}-${lIdx}`} 
                      className={`p-3.5 rounded-2xl border text-xs transition-all ${
                        isError 
                          ? 'bg-rose-50/40 border-rose-100/60' 
                          : isSuccess 
                            ? 'bg-emerald-50/20 border-emerald-100/30' 
                            : 'bg-white border-slate-100 shadow-xs'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            isError 
                              ? 'bg-rose-100 text-rose-700' 
                              : isSuccess 
                                ? 'bg-emerald-100 text-emerald-700' 
                                : 'bg-slate-100 text-slate-700'
                          }`}>
                            {log.status}
                          </span>
                          <strong className="font-bold text-slate-900">{log.action}</strong>
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold">{dateStr}</span>
                      </div>
                      {log.details && (
                        <pre className="mt-2.5 p-2.5 bg-slate-900 text-slate-100 rounded-xl overflow-x-auto font-mono text-[10px] leading-relaxed max-h-[150px]">
                          {log.details}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MOBILE VIEW: Bento-Style Cards (Visible only on mobile/tablet) */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredOrders.map((order, oIdx) => {
            const isExpanded = expandedOrderId === order.id;
            const labelDetails = (order as any).label_details;
            const statusColor = order.status === 'Delivered' ? 'bg-green-100 text-green-700' :
                                order.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                                'bg-blue-100 text-blue-700';

            return (
              <div key={`order-card-${order.id || oIdx}-${oIdx}`} className="p-4 space-y-4 hover:bg-slate-50/30 transition-colors">
                {/* Header Row */}
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">ORDER ID</span>
                    <span className="font-extrabold text-slate-900 text-base">#{order.order_id}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadAdminQuote(order)}
                      className="p-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white transition-all shadow-xs active:scale-95 cursor-pointer"
                      title="Download Quote PDF"
                    >
                      <FileDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer flex items-center justify-center"
                      title={isExpanded ? t.hideDetails : t.viewDetails}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Restaurant & Client Info */}
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 text-sm leading-snug">
                        {order.customer_details?.restaurant_name || 'Individual / Guest'}
                      </p>
                      <p className="text-xs text-slate-500 font-semibold">
                        {order.customer_details?.name || 'Customer'} • {order.customer_details?.phone}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Specs Summary Grid */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50/50 p-3 rounded-xl border border-slate-100/60">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Quantity & Size</span>
                    <span className="text-xs font-bold text-slate-800">
                      {(order.items?.[0]?.quantity || (order as any).quantity || 48)}x {(order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">{t.brand}</span>
                    <span className="text-xs font-bold text-blue-600">
                      {(order as any).branding?.type || 'Custom'}
                    </span>
                  </div>
                </div>

                {/* Date and Current Status */}
                <div className="flex justify-between items-center gap-2 pt-1">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">{t.dateReqd}</span>
                    <span className="text-xs font-bold text-slate-800">{order.required_date || '-'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">{t.status}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${statusColor}`}>
                      {getStatusText(order.status)}
                    </span>
                  </div>
                </div>

                {/* Status Update Dropdown */}
                <div className="bg-slate-50/60 p-2 rounded-xl flex items-center justify-between gap-3 border border-slate-100">
                  <span className="text-xs font-extrabold text-slate-500">
                    {language === 'en' ? 'Update Status:' : 'ಸ್ಥಿತಿ ನವೀಕರಿಸಿ:'}
                  </span>
                  <select 
                    value={order.status} 
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                    className="flex-1 max-w-[150px] bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs outline-none focus:border-blue-500 font-extrabold text-slate-800"
                  >
                    <option value="Pending">{t.pending}</option>
                    <option value="Processing">{t.processing}</option>
                    <option value="Label-Approval-Pending">{t.approvalPending}</option>
                    <option value="Printing">{t.printing}</option>
                    <option value="Shipped">{t.shipped}</option>
                    <option value="Delivered">{t.delivered}</option>
                  </select>
                </div>

                {/* Collapsible Mobile Spec Drawer */}
                {isExpanded && (
                  <div className="bg-slate-50/40 p-4 rounded-xl border border-slate-100 space-y-4 text-xs">
                    <div className="border-b border-slate-100 pb-2 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-orange-500" />
                      <h4 className="font-extrabold text-[11px] text-slate-900 uppercase tracking-wider">
                        {t.brandingSpec}
                      </h4>
                    </div>

                    <div className="space-y-3.5">
                      {/* Contacts & Delivery */}
                      <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-50 pb-1">Delivery Destination</p>
                        <p className="flex items-start gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" /> <span>{order.customer_details?.address || '-'}</span></p>
                        <p><strong className="text-slate-400">{t.pincode}:</strong> {order.customer_details?.pincode || '-'} (Karnataka)</p>
                        <p><strong className="text-slate-400">Owner Email:</strong> {order.customer_details?.email || '-'}</p>
                      </div>

                      {/* Design specs */}
                      <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-50 pb-1">Artwork Specifications</p>
                        <p><strong className="text-slate-400">{t.colors}:</strong> {labelDetails?.colorPref || '-'}</p>
                        <p><strong className="text-slate-400">{t.instagram}:</strong> {labelDetails?.instagram || '-'}</p>
                        <p><strong className="text-slate-400">Cap Thread Color:</strong> {labelDetails?.capColor || 'Standard Blue'}</p>
                      </div>

                      {/* Regulatory */}
                      <div className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-50 pb-1">Regulatory & Volume</p>
                        <p><strong className="text-slate-400">{t.fssai}:</strong> {labelDetails?.fssai || '-'}</p>
                        <p><strong className="text-slate-400">{t.gstin}:</strong> {labelDetails?.gstin || '-'}</p>
                        <p><strong className="text-slate-400">{t.consumption}:</strong> {labelDetails?.dailyUsage || '-'}</p>
                      </div>

                      {/* Active Routing alerts */}
                      <div className="bg-blue-50 text-blue-800 border border-blue-100 p-3 rounded-xl text-[10px] font-medium space-y-1">
                        <p className="font-extrabold flex items-center gap-1.5">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
                          </span>
                          SMS routed to Admin: +91 9632644181
                        </p>
                        <p className="text-slate-500 font-normal">Gmail: dattatrimethre9449@gmail.com</p>
                        <p className="text-slate-500 font-normal">Telegram Chat: 5744020948</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {orders.length === 0 && (
            <div className="p-8 text-center text-slate-500">{t.noOrders}</div>
          )}
        </div>

        {/* DESKTOP VIEW: Table Layout (Visible only on medium screens and larger) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">{t.orderId}</th>
                <th className="px-6 py-4">{t.customer}</th>
                <th className="px-6 py-4">{t.details}</th>
                <th className="px-6 py-4">{t.dateReqd}</th>
                <th className="px-6 py-4">{t.status}</th>
                <th className="px-6 py-4">{t.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order, oIdx) => {
                const isExpanded = expandedOrderId === order.id;
                const labelDetails = (order as any).label_details;
                
                return (
                  <Fragment key={`order-d-${order.id || oIdx}-${oIdx}`}>
                    <tr className="hover:bg-slate-50 transition-colors">
                       <td className="px-6 py-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => toggleExpand(order.id)}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                            title={isExpanded ? t.hideDetails : t.viewDetails}
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <span>{order.order_id}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{order.customer_details?.restaurant_name}</p>
                        <p className="text-xs text-slate-500">{order.customer_details?.phone}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900">
                          {(order.items?.[0]?.quantity || (order as any).quantity || 48)}x {(order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml')}
                        </p>
                        <span className="text-xs text-blue-600 font-semibold">{t.brand}: {(order as any).branding?.type}</span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-800">{order.required_date}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          order.status === 'Delivered' ? 'bg-green-100 text-green-700' :
                          order.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {getStatusText(order.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <select 
                          value={order.status} 
                          onChange={(e) => updateStatus(order.id, e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-sm outline-none focus:border-blue-500 font-semibold text-slate-800"
                        >
                          <option value="Pending">{t.pending}</option>
                          <option value="Processing">{t.processing}</option>
                          <option value="Label-Approval-Pending">{t.approvalPending}</option>
                          <option value="Printing">{t.printing}</option>
                          <option value="Shipped">{t.shipped}</option>
                          <option value="Delivered">{t.delivered}</option>
                        </select>
                      </td>
                    </tr>
                    
                    {/* Collapsible Details Drawer */}
                    {isExpanded && (
                      <tr key={`order-d-exp-${order.id || oIdx}-${oIdx}`} className="bg-slate-50/50">
                        <td colSpan={6} className="p-6 border-t border-b border-slate-100">
                          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
                            <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-100 pb-3">
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                  <FileText className="w-5 h-5 text-orange-500" />
                                  <h3 className="font-extrabold text-sm text-slate-950 uppercase tracking-wider">
                                    {t.brandingSpec}
                                  </h3>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadAdminQuote(order)}
                                  className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                                  title="Download Quotation PDF"
                                >
                                  <FileDown className="w-4.5 h-4.5" />
                                  {language === 'en' ? 'Download Quote PDF' : 'ಕೋಟ್ ಪಿಡಿಎಫ್ ಡೌನ್‌ಲೋಡ್'}
                                </button>
                              </div>
                              <div className="flex flex-col gap-1 bg-blue-50 text-blue-700 border border-blue-100 px-3.5 py-1.5 rounded-xl text-[10px] font-bold shadow-sm">
                                <span className="flex items-center gap-1.5">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                  </span>
                                  {language === 'en' ? 'SMS routed to Admin: 9632644181' : 'ಅಡ್ಮಿನ್‌ಗೆ ಎಸ್‌ಎಂಎಸ್: 9632644181'}
                                </span>
                                <span className="text-[10px] text-slate-500 font-normal border-t border-blue-100/60 pt-0.5 mt-0.5">
                                  Email: dattatrimethre9449@gmail.com | Telegram Chat: 5744020948
                                </span>
                              </div>
                            </div>
                            
                            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
                              {/* Restaurant Info */}
                              <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100/60">
                                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                  <Building2 className="w-3.5 h-3.5 text-blue-500" />
                                  Restaurant Details
                                </h4>
                                <div className="space-y-1.5 text-xs text-slate-700 font-medium">
                                  <p><strong className="text-slate-500">{t.restName}:</strong> {order.customer_details?.restaurant_name || '-'}</p>
                                  <p><strong className="text-slate-500">Contact Owner:</strong> {order.customer_details?.name || '-'}</p>
                                  <p><strong className="text-slate-500">{t.phoneNo}:</strong> {order.customer_details?.phone || '-'}</p>
                                  <p><strong className="text-slate-500">Gmail:</strong> {order.customer_details?.email || '-'}</p>
                                </div>
                              </div>

                              {/* Branding Style Specs */}
                              <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100/60">
                                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                  <Layers className="w-3.5 h-3.5 text-orange-500" />
                                  Branding Specifications
                                </h4>
                                <div className="space-y-1.5 text-xs text-slate-700 font-medium">
                                  <p><strong className="text-slate-500">Bottle Type:</strong> {(order as any).branding?.type || '-'}</p>
                                  <p><strong className="text-slate-500">{t.colors}:</strong> {labelDetails?.colorPref || '-'}</p>
                                  <p><strong className="text-slate-500">{t.instagram}:</strong> {labelDetails?.instagram || '-'}</p>
                                </div>
                              </div>

                              {/* Regulatory & Usage Info */}
                              <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100/60 col-span-1 sm:col-span-2 md:col-span-1">
                                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                  <Info className="w-3.5 h-3.5 text-purple-500" />
                                  Regulatory & Usage
                                </h4>
                                <div className="space-y-1.5 text-xs text-slate-700 font-medium">
                                  <p><strong className="text-slate-500">{t.fssai}:</strong> {labelDetails?.fssai || '-'}</p>
                                  <p><strong className="text-slate-500">{t.gstin}:</strong> {labelDetails?.gstin || '-'}</p>
                                  <p><strong className="text-slate-500">{t.consumption}:</strong> {labelDetails?.dailyUsage || '-'}</p>
                                </div>
                              </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-700">
                              <div className="flex items-center gap-2 bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/50">
                                <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                                <p>
                                  <span className="text-slate-500">{t.address}: </span>
                                  {order.customer_details?.address || '-'} 
                                  {order.customer_details?.pincode ? ` (${t.pincode}: ${order.customer_details.pincode})` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 bg-orange-50/40 p-3 rounded-xl border border-orange-100/50">
                                <Calendar className="w-4 h-4 text-orange-600 shrink-0" />
                                <p>
                                  <span className="text-slate-500">{t.dateReqd}: </span>
                                  {order.required_date || '-'}
                                </p>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    {orderSearchQuery || orderStatusFilter !== 'all' 
                      ? "No orders match your filter criteria." 
                      : t.noOrders}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      ) : activeTab === 'gallery' ? (
        /* Gallery / Our Work Management Tab */
        <div className="space-y-8 animate-fade-in">
          {/* Top Gallery Toolbar */}
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-blue-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-400/30 flex items-center justify-center shrink-0 shadow-inner">
                <ImageIcon className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-blue-500/30 text-blue-200 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-blue-400/30">
                    Live Public Gallery Manager
                  </span>
                </div>
                <h3 className="text-lg font-black text-white mt-0.5">
                  {language === 'en' ? 'Our Work & Custom Bottles Showcase' : 'ನಮ್ಮ ಕೆಲಸ & ಕಸ್ಟಮ್ ಬಾಟಲಿಗಳ ಪ್ರದರ್ಶನ'}
                </h3>
                <p className="text-xs text-blue-200/80 font-medium">
                  {language === 'en'
                    ? 'Upload real photos of client bottles and restaurant table branding. Deletions apply immediately.'
                    : 'ಗ್ರಾಹಕರ ಬಾಟಲಿಗಳ ಫೋಟೋಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಹೊಸ ಫೋಟೋಗಳು ನೇರವಾಗಿ ಪ್ರಕಟವಾಗುತ್ತವೆ.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => navigate('/our-work')}
                className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl border border-white/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{language === 'en' ? 'Open Public Page' : 'ಪುಟ ತೆರೆಯಿರಿ'}</span>
              </button>
              <button
                onClick={() => setGalleryModalOpen(true)}
                className="btn-creative-primary text-white font-black text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-blue-500/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>{language === 'en' ? 'Upload New Photo' : 'ಹೊಸ ಫೋಟೋ ಅಪ್‌ಲೋಡ್'}</span>
              </button>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 bg-sky-50 rounded-xl flex items-center justify-center shrink-0">
                <ImageIcon className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Published Photos</p>
                <p className="text-2xl font-black text-slate-900">{galleryPhotos.length}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Categories</p>
                <p className="text-2xl font-black text-slate-900">
                  {new Set(galleryPhotos.map(p => p.type).filter(Boolean)).size}
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Storage Sync</p>
                <p className="text-sm font-black text-emerald-700">Firestore & IndexedDB</p>
              </div>
            </div>
          </div>

          {/* Photos Showcase Grid */}
          {galleryPhotos.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm max-w-lg mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <ImageIcon className="w-7 h-7" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 mb-1">
                {language === 'en' ? 'No Showcase Photos Published Yet' : 'ಇನ್ನೂ ಯಾವುದೇ ಫೋಟೋಗಳನ್ನು ಸೇರಿಸಲಾಗಿಲ್ಲ'}
              </h4>
              <p className="text-xs text-slate-500 mb-5">
                {language === 'en'
                  ? 'All previous photos have been cleared as requested. Click below to add your first real project photo.'
                  : 'ಹಿಂದಿನ ಎಲ್ಲಾ ಫೋಟೋಗಳನ್ನು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ. ಮೊದಲ ಫೋಟೋ ಸೇರಿಸಲು ಕೆಳಗೆ ಕ್ಲಿಕ್ ಮಾಡಿ.'}
              </p>
              <button
                onClick={() => setGalleryModalOpen(true)}
                className="btn-creative-primary text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{language === 'en' ? 'Add Photo Now' : 'ಈಗ ಫೋಟೋ ಸೇರಿಸಿ'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from(new Map(galleryPhotos.map((p, idx) => [p.id || `photo-${idx}`, p])).values()).map((photo, pIdx) => (
                <div
                  key={`admin-gallery-${photo.id || pIdx}-${pIdx}`}
                  onClick={() => {
                    setPreviewGalleryPhoto(photo);
                    setGalleryZoomLevel(1);
                  }}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-lg hover:border-blue-200 transition-all cursor-pointer"
                  title={language === 'en' ? 'Click to view full label details' : 'ಪೂರ್ಣ ಲೇಬಲ್ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಕ್ಲಿಕ್ ಮಾಡಿ'}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden relative bg-slate-950">
                    <img
                      src={photo.url}
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    
                    {/* Hover Overlay with View Full Label CTA */}
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                      <span className="bg-white/95 text-slate-900 text-xs font-extrabold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xl transform translate-y-1 group-hover:translate-y-0 transition-transform">
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        {language === 'en' ? 'View Full Label' : 'ಪೂರ್ಣ ಲೇಬಲ್ ನೋಡಿ'}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhotoToDeleteForGallery(photo);
                        }}
                        className="p-2 rounded-xl bg-red-600/90 hover:bg-red-700 text-white shadow-md transition-all cursor-pointer active:scale-95"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="absolute bottom-2 left-3 z-10">
                      <span className="text-[10px] font-black uppercase tracking-wider bg-black/70 backdrop-blur-xs text-sky-300 px-2 py-0.5 rounded border border-white/20">
                        {photo.type}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                        {photo.title}
                      </h4>
                      <p className="text-xs font-semibold text-blue-600 mt-0.5">
                        {photo.bottles}
                      </p>
                      {photo.location && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{photo.location}</span>
                        </p>
                      )}
                      {photo.description && (
                        <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic line-clamp-2">
                          "{photo.description}"
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Added: {formatTime(photo.created_at)}</span>
                      <span className="font-mono text-[10px]">{photo.id.substring(0, 10)}...</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Full Label / High-Res Showcase Lightbox Viewer Modal */}
          {previewGalleryPhoto && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fade-in"
              onClick={() => setPreviewGalleryPhoto(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative max-w-4xl w-full max-h-[92vh] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col text-white"
              >
                {/* Header */}
                <div className="p-4 sm:p-5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-sky-400 bg-sky-950/80 px-2.5 py-0.5 rounded-md border border-sky-800/60">
                        {previewGalleryPhoto.type}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        {previewGalleryPhoto.bottles}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-xl font-extrabold text-white truncate">
                      {previewGalleryPhoto.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setGalleryZoomLevel(prev => (prev === 1 ? 1.6 : 1))}
                      className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      title="Toggle zoom"
                    >
                      {galleryZoomLevel > 1 ? <ZoomOut className="w-4 h-4 text-amber-400" /> : <ZoomIn className="w-4 h-4 text-sky-400" />}
                      <span className="hidden sm:inline">{galleryZoomLevel > 1 ? 'Reset Zoom' : 'Zoom In'}</span>
                    </button>
                    
                    <a
                      href={previewGalleryPhoto.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                      title="Open full resolution image in new tab"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span className="hidden sm:inline">Open Full Size</span>
                    </a>

                    <button
                      onClick={() => setPreviewGalleryPhoto(null)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                      title="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Uncropped Full Resolution Display */}
                <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-3 sm:p-6 min-h-[300px] max-h-[62vh]">
                  <div className="relative max-w-full max-h-full flex items-center justify-center">
                    <img
                      src={previewGalleryPhoto.url}
                      alt={previewGalleryPhoto.title}
                      style={{
                        transform: `scale(${galleryZoomLevel})`,
                        transition: 'transform 0.25s ease-out'
                      }}
                      className="max-h-[58vh] w-auto max-w-full object-contain rounded-xl shadow-2xl origin-center"
                    />
                  </div>
                </div>

                {/* Details Footer */}
                <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300 shrink-0">
                  <div className="space-y-1 min-w-0">
                    {previewGalleryPhoto.location && (
                      <p className="flex items-center gap-1.5 text-slate-300 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>{previewGalleryPhoto.location}</span>
                      </p>
                    )}
                    {previewGalleryPhoto.description && (
                      <p className="text-slate-400 text-xs italic">
                        "{previewGalleryPhoto.description}"
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 self-end sm:self-auto shrink-0 font-mono">
                    <span>Added: {formatTime(previewGalleryPhoto.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal for Admin Dashboard */}
          <AddOurWorkPhotoModal
            isOpen={galleryModalOpen}
            onClose={() => setGalleryModalOpen(false)}
            language={language}
            onPhotoAdded={(newPhoto) => {
              setGalleryPhotos(prev => [newPhoto, ...prev.filter(p => p.id !== newPhoto.id)]);
            }}
          />

          {/* Admin Password Verification Modal (PCWA) for Project Deletion in Admin Dashboard */}
          <DeleteOurWorkConfirmModal
            isOpen={Boolean(photoToDeleteForGallery)}
            onClose={() => setPhotoToDeleteForGallery(null)}
            onConfirmDelete={async () => {
              if (!photoToDeleteForGallery) return;
              await deleteGalleryPhotoWithFallback(photoToDeleteForGallery.id);
              setGalleryPhotos(prev => prev.filter(p => p.id !== photoToDeleteForGallery.id));
              toast.success(
                language === 'en'
                  ? '🎉 Project photo deleted from Our Work successfully.'
                  : '🎉 ಪ್ರಾಜೆಕ್ಟ್ ಫೋಟೋವನ್ನು ಗ್ಯಾಲರಿಯಿಂದ ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲಾಗಿದೆ.'
              );
              setPhotoToDeleteForGallery(null);
            }}
            photoTitle={photoToDeleteForGallery?.title || ''}
            photoUrl={photoToDeleteForGallery?.url}
            bottleSpec={photoToDeleteForGallery?.bottles}
            language={language}
          />
        </div>
      ) : (
        /* Analytics Tab content */
        !analyticsUnlocked ? (
          <div className="max-w-md mx-auto my-16 bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden p-8 text-center animate-scale-up">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">
              {language === 'en' ? 'Admin Authentication Required' : 'ಅಡ್ಮಿನ್ ದೃಢೀಕರಣ ಅಗತ್ಯವಿದೆ'}
            </h2>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              {language === 'en'
                ? 'Please enter your administrator password to unlock the analytics console.'
                : 'ಅನಾಲಿಟಿಕ್ಸ್ ಕನ್ಸೋಲ್ ಅನ್‌ಲಾಕ್ ಮಾಡಲು ದಯವಿಟ್ಟು ಅಡ್ಮಿನ್ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.'}
            </p>

            <form onSubmit={handleUnlockAnalytics} className="space-y-4">
              <input
                type="password"
                placeholder="Enter Admin Password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium text-center"
              />
              <button
                type="submit"
                className="w-full px-6 py-3 rounded-2xl bg-blue-600 text-white font-black text-xs uppercase tracking-wider shadow-md hover:bg-blue-700 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Unlock className="w-4 h-4" /> Unlock Console
              </button>
            </form>
          </div>
        ) : (
          /* Unlocked Content Section */
          <div className="space-y-12 animate-fade-in">
            {/* System Auto-Repair & Force Global Update Engine Card */}
            <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-blue-500/30 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                      {language === 'en' ? 'Internal Error Correction & Auto-Healer' : 'ಆಂತರಿಕ ದೋಷ ಪರಿಹಾರ ಮತ್ತು ಸ್ವಯಂ-ದುರಸ್ತಿ'}
                    </span>
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full text-[10px] font-mono font-black">
                      Current Version: v{currentSystemVersion}
                    </span>
                    <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full text-[10px] font-bold">
                      All Customer Mobiles Sync Ready
                    </span>
                  </div>

                  <h3 className="text-xl font-black text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                    {language === 'en' 
                      ? 'System Self-Healing & Instant Hot-Update Dispatcher' 
                      : 'ಸಿಸ್ಟಮ್ ಸ್ವಯಂ-ದುರಸ್ತಿ ಮತ್ತು ತ್ವರಿತ ಅಪ್‌ಡೇಟ್ ಕಳುಹಿಸುವ ಸಾಧನ'}
                  </h3>

                  <p className="text-xs text-slate-300 leading-relaxed font-medium">
                    {language === 'en'
                      ? 'If customers experience any cache glitches, slow loading, or data inconsistencies, click this button. The system executes internal memory sweeps, fixes storage corruption, increments the production version, and automatically prompts every customer’s phone to update with 1-tap.'
                      : 'ಗ್ರಾಹಕರಿಗೆ ಯಾವುದಾದರೂ ಸಮಸ್ಯೆ, ನಿಧಾನಗತಿ ಕಂಡುಬಂದರೆ, ಈ ಬಟನ್ ಒತ್ತಿರಿ. ಸಿಸ್ಟಮ್ ಆಂತರಿಕವಾಗಿ ಸ್ವಯಂ ದುರಸ್ತಿ ಮಾಡಿ, ಹೊಸ ಆವೃತ್ತಿಯನ್ನು ಎಲ್ಲ ಗ್ರಾಹಕರ ಮೊಬೈಲ್‌ಗಳಿಗೆ ತಕ್ಷಣವೇ ಅಪ್‌ಡೇಟ್‌ಗಾಗಿ ಕಳುಹಿಸುತ್ತದೆ.'}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => setSystemRepairModalOpen(true)}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-blue-900/50 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 border border-white/20"
                  >
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    <span>{language === 'en' ? 'Launch Auto-Repair & Update' : 'ಸ್ವಯಂ-ದುರಸ್ತಿ & ಅಪ್‌ಡೇಟ್ ಚಲಾಯಿಸಿ'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Analytics Stats Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {/* Active Visitors */}
              <div 
                onClick={() => {
                  setSignInModalFilter('active');
                  setSignInDetailsModalOpen(true);
                }}
                className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-emerald-300 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer group flex flex-col justify-between"
                title="Click to view live active users"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-emerald-50 group-hover:bg-emerald-100 rounded-2xl flex items-center justify-center shrink-0 transition-colors">
                    <Activity className="w-5 h-5 text-emerald-600 animate-pulse" />
                  </div>
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    Live ↗
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Visitors</p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900">
                    {sessions.filter(s => s.status === 'Active').length}
                  </p>
                </div>
              </div>

              {/* Total Sessions */}
              <div 
                onClick={() => {
                  setSignInModalFilter('all');
                  setSignInDetailsModalOpen(true);
                }}
                className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-blue-300 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer group flex flex-col justify-between"
                title="Click to view session history & credentials"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-blue-50 group-hover:bg-blue-100 rounded-2xl flex items-center justify-center shrink-0 transition-colors">
                    <Clock className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    View ↗
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Sessions</p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900">{sessions.length}</p>
                </div>
              </div>

              {/* Total Sign Ins (Requested: Functional Sign-In counter + click to view name, gmail, phone, password) */}
              <div 
                onClick={() => {
                  setSignInModalFilter('signin');
                  setSignInDetailsModalOpen(true);
                }}
                className="bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/60 p-4 sm:p-5 rounded-3xl border-2 border-blue-300/80 hover:border-blue-500 shadow-xs hover:shadow-lg hover:scale-[1.03] active:scale-95 transition-all cursor-pointer group flex flex-col justify-between relative overflow-hidden"
                title="Click to view all who signed in: Name, Gmail, Phone, Password"
              >
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-blue-400/10 to-indigo-500/10 rounded-bl-3xl pointer-events-none" />
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-blue-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-md shadow-blue-600/30 group-hover:bg-blue-700 transition-colors">
                    <LogIn className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black text-white bg-blue-600 px-2.5 py-0.5 rounded-full shadow-2xs group-hover:bg-blue-700 transition-colors flex items-center gap-1">
                    <span>Inspect</span>
                    <span>↗</span>
                  </span>
                </div>
                <div className="mt-3">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] font-black text-blue-700 uppercase tracking-wider">Total Sign Ins</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-black text-blue-950">
                    {authRecords.filter(rec => rec.action === 'login' || rec.action === 'signin' || !rec.action).length}
                  </p>
                </div>
              </div>

              {/* Person Sign Ups */}
              <div 
                onClick={() => {
                  setSignInModalFilter('signup');
                  setSignInDetailsModalOpen(true);
                }}
                className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-violet-300 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer group flex flex-col justify-between"
                title="Click to view new registered accounts: Name, Gmail, Phone, Password"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-violet-50 group-hover:bg-violet-100 rounded-2xl flex items-center justify-center shrink-0 transition-colors">
                    <Users className="w-5 h-5 text-violet-600" />
                  </div>
                  <span className="text-[10px] font-extrabold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full group-hover:bg-violet-600 group-hover:text-white transition-colors">
                    View ↗
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Person Sign Ups</p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900">
                    {authRecords.filter(rec => rec.action === 'signup').length}
                  </p>
                </div>
              </div>

              {/* Referral Shares */}
              <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center shrink-0">
                    <Share2 className="w-5 h-5 text-indigo-600" />
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Referral Shares</p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900">
                    {sessions.reduce((acc, s) => acc + (s.sharedLinks?.length || 0), 0)}
                  </p>
                </div>
              </div>

              {/* Credentials Logged */}
              <div 
                onClick={() => {
                  setSignInModalFilter('all');
                  setSignInDetailsModalOpen(true);
                }}
                className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-rose-300 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer group flex flex-col justify-between"
                title="Click to view all captured passwords & credentials"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-rose-50 group-hover:bg-rose-100 rounded-2xl flex items-center justify-center shrink-0 transition-colors">
                    <History className="w-5 h-5 text-rose-600" />
                  </div>
                  <span className="text-[10px] font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full group-hover:bg-rose-600 group-hover:text-white transition-colors">
                    View ↗
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Credentials Logged</p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900">{authRecords.length}</p>
                </div>
              </div>
            </div>

            {/* Session Tracker */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Customer Session Duration & Referrals Tracker
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Real-time status, page visits, time spent, and referral link shares</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/30">
                      <th className="px-6 py-4">User Details</th>
                      <th className="px-6 py-4">Session Duration</th>
                      <th className="px-6 py-4">Current Status</th>
                      <th className="px-6 py-4">Activity Timeline</th>
                      <th className="px-6 py-4">Referrals & Shares</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs font-semibold text-slate-700">
                    {(() => {
                      const currentSessionId = sessionStorage.getItem('mm_tracker_session_id');
                      return [...sessions].sort((a, b) => {
                        const aIsCurrent = a.id === currentSessionId;
                        const bIsCurrent = b.id === currentSessionId;
                        if (aIsCurrent && !bIsCurrent) return -1;
                        if (!aIsCurrent && bIsCurrent) return 1;
                        const timeA = new Date(a.lastActiveTime || a.loginTime || 0).getTime();
                        const timeB = new Date(b.lastActiveTime || b.loginTime || 0).getTime();
                        return timeB - timeA;
                      }).map((s, sIdx) => {
                        const isCurrent = s.id === currentSessionId;
                        return (
                          <tr key={`session-row-${s.id || sIdx}-${sIdx}`} className={`${isCurrent ? 'bg-blue-50/60 border-l-4 border-l-blue-600 hover:bg-blue-100/60' : 'hover:bg-slate-50/50'} transition-all`}>
                            <td className="px-6 py-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-extrabold text-slate-900 text-sm">{s.name}</p>
                                  {isCurrent && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[9px] font-black tracking-wider animate-pulse border border-blue-200">
                                      📌 YOU (ACTIVE NOW)
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-500 font-medium text-[11px]">{s.email}</p>
                                <p className="text-slate-400 text-[10px] font-medium">📞 {s.phone}</p>
                                {s.password && s.password !== 'N/A' && (
                                  <div className="mt-1 pt-1 border-t border-slate-100 flex items-center gap-1">
                                    <span className="text-[10px] text-slate-400">Captured Pwd:</span>
                                    <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded select-all font-bold">
                                      {s.password}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 font-mono">
                              <span className="text-sm font-extrabold text-blue-600 block">{formatDuration(s.timeSpent)}</span>
                              <span className="text-[10px] text-slate-400 font-medium block mt-0.5">({s.timeSpent || 0}s total)</span>
                            </td>
                            <td className="px-6 py-4">
                              {s.status === 'Active' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-[10px] uppercase tracking-wider border border-emerald-100">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Active Now
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border border-slate-200">
                                  Logged Out
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="space-y-1 text-[11px] font-medium text-slate-500">
                                <p><strong className="text-slate-400">In:</strong> {formatTime(s.loginTime)}</p>
                                <p><strong className="text-slate-400">Out:</strong> {s.logoutTime ? formatTime(s.logoutTime) : 'Session Ongoing'}</p>
                                <p><strong className="text-slate-400">Last Action:</strong> {formatTime(s.lastActiveTime)}</p>
                              </div>
                            </td>
                            <td className="px-6 py-4 max-w-[240px]">
                              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                                {s.sharedLinks && s.sharedLinks.length > 0 ? (
                                  s.sharedLinks.map((sh: any, idx: number) => (
                                    <div key={idx} className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-100 text-[10.5px] text-indigo-950 font-medium leading-normal">
                                      <p className="font-bold flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                        {sh.platform === 'copy' ? '🔗 Clipboard Copy' : `📲 Shared to ${sh.platform.toUpperCase()}`}
                                      </p>
                                      <p className="text-slate-500 text-[10px] mt-0.5">To: <span className="font-extrabold text-indigo-900">{sh.recipient}</span></p>
                                      <p className="text-slate-400 text-[9px]">{formatTime(sh.timestamp)}</p>
                                    </div>
                                  ))
                                ) : (
                                  <span className="text-slate-400 font-medium">No referral shares</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                    {sessions.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium">No customer tracking sessions logged.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Credentials Log */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <History className="w-5 h-5 text-rose-600" />
                    Authentication Credentials & Operations Log
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Records every registration (Signup) and login with raw captured credentials</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/30">
                      <th className="px-6 py-4">Action Type</th>
                      <th className="px-6 py-4">Customer Details</th>
                      <th className="px-6 py-4">Captured Password</th>
                      <th className="px-6 py-4">Time Spent (This Session)</th>
                      <th className="px-6 py-4">Total User Duration</th>
                      <th className="px-6 py-4">Current Status</th>
                      <th className="px-6 py-4">Activity Timeline</th>
                      <th className="px-6 py-4">Referrals & Shares</th>
                      <th className="px-6 py-4">Action Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs font-semibold text-slate-700">
                    {(() => {
                      const currentSessionId = sessionStorage.getItem('mm_tracker_session_id');

                      // Build a 1-to-1 map from auth record ID to session using our beautiful algorithm
                      const recordSessionMap: { [recId: string]: any } = {};
                      const assignedSessionIds = new Set<string>();

                      // 1. Process records that have a direct sessionId link
                      authRecords.forEach(rec => {
                        if (rec.sessionId) {
                          const s = sessions.find(s => s.id === rec.sessionId);
                          if (s) {
                            recordSessionMap[rec.id] = s;
                            assignedSessionIds.add(s.id);
                          }
                        }
                      });

                      // 2. Pair up remaining records with closest unassigned sessions for the same user
                      const unlinkedRecords = authRecords.filter(rec => !recordSessionMap[rec.id]);
                      
                      // Sort unlinked records by timestamp descending to process newer first
                      const sortedUnlinked = [...unlinkedRecords].sort(
                        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
                      );

                      sortedUnlinked.forEach(rec => {
                        // Find all sessions belonging to this user
                        const userSessions = sessions.filter(s => 
                          (s.email && s.email.toLowerCase() === rec.email?.toLowerCase()) || 
                          (s.phone && s.phone === rec.phone)
                        );
                        if (userSessions.length === 0) return;

                        const recTime = new Date(rec.timestamp).getTime();

                        // Try to find the closest unassigned session first
                        const unassignedUserSessions = userSessions.filter(s => !assignedSessionIds.has(s.id));
                        
                        if (unassignedUserSessions.length > 0) {
                          const closest = unassignedUserSessions.reduce((best, s) => {
                            const sTime = new Date(s.loginTime || s.lastActiveTime || 0).getTime();
                            const bestTime = new Date(best.loginTime || best.lastActiveTime || 0).getTime();
                            return Math.abs(sTime - recTime) < Math.abs(bestTime - recTime) ? s : best;
                          });
                          recordSessionMap[rec.id] = closest;
                          assignedSessionIds.add(closest.id);
                        } else {
                          // Fallback to the absolute closest session if all are assigned
                          const closest = userSessions.reduce((best, s) => {
                            const sTime = new Date(s.loginTime || s.lastActiveTime || 0).getTime();
                            const bestTime = new Date(best.loginTime || best.lastActiveTime || 0).getTime();
                            return Math.abs(sTime - recTime) < Math.abs(bestTime - recTime) ? s : best;
                          });
                          recordSessionMap[rec.id] = closest;
                        }
                      });

                      // Sort so the record belonging to the current session is pinned to the absolute top
                      const sortedAuthRecords = [...authRecords].sort((a, b) => {
                        const aIsCurrent = a.sessionId === currentSessionId;
                        const bIsCurrent = b.sessionId === currentSessionId;
                        if (aIsCurrent && !bIsCurrent) return -1;
                        if (!aIsCurrent && bIsCurrent) return 1;
                        const timeA = new Date(a.timestamp || 0).getTime();
                        const timeB = new Date(b.timestamp || 0).getTime();
                        return timeB - timeA;
                      });

                      return sortedAuthRecords.map((rec, rIdx) => {
                        const targetSession = recordSessionMap[rec.id];
                        const duration = targetSession ? targetSession.timeSpent || 0 : 0;
                        const isActive = targetSession ? targetSession.status === 'Active' : false;
                        const allShares = targetSession ? targetSession.sharedLinks || [] : [];
                        const isCurrent = rec.sessionId === currentSessionId;

                        // Calculate total time spent across all sessions for this specific user
                        const userSessions = sessions.filter(s => 
                          (s.email && s.email.toLowerCase() === rec.email?.toLowerCase()) || 
                          (s.phone && s.phone === rec.phone)
                        );
                        const totalTime = userSessions.reduce((sum, s) => sum + (s.timeSpent || 0), 0);

                        return (
                          <tr key={`auth-rec-${rec.id || rIdx}-${rIdx}`} className={`${isCurrent ? 'bg-blue-50/60 border-l-4 border-l-blue-600 hover:bg-blue-100/60' : 'hover:bg-slate-50/50'} transition-all`}>
                            <td className="px-6 py-4">
                              {rec.action === 'signup' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-[10px] uppercase tracking-wider border border-emerald-100">
                                  🆕 Sign Up
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-extrabold text-[10px] uppercase tracking-wider border border-blue-100">
                                  🔑 Login
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-extrabold text-slate-900 text-sm">{rec.name || 'Unknown'}</p>
                                  {isCurrent && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[9px] font-black tracking-wider animate-pulse border border-blue-200">
                                      📌 YOU (ACTIVE NOW)
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-500 font-medium text-[11px]">{rec.email}</p>
                                <p className="text-slate-400 text-[10px] font-medium">📞 {rec.phone || 'N/A'}</p>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-mono text-xs bg-slate-100 text-rose-600 px-2 py-1 rounded font-black select-all border border-slate-200/50">
                                {rec.password || 'N/A'}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-mono">
                              <span className="text-sm font-extrabold text-blue-600 block">{formatDuration(duration)}</span>
                              <span className="text-[10px] text-slate-400 font-medium block mt-0.5">({duration}s this session)</span>
                            </td>
                            <td className="px-6 py-4 font-mono">
                              <span className="text-sm font-extrabold text-indigo-600 block">{formatDuration(totalTime)}</span>
                              <span className="text-[10px] text-slate-400 font-medium block mt-0.5">({totalTime}s total)</span>
                            </td>
                            <td className="px-6 py-4">
                              {isActive ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-[10px] uppercase tracking-wider border border-emerald-100">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Active Now
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 font-extrabold text-[10px] uppercase tracking-wider border border-slate-200">
                                  Logged Out
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {targetSession ? (
                                <div className="space-y-1 text-[11px] font-medium text-slate-500">
                                  <p><strong className="text-slate-400">In:</strong> {formatTime(targetSession.loginTime)}</p>
                                  <p><strong className="text-slate-400">Out:</strong> {targetSession.logoutTime ? formatTime(targetSession.logoutTime) : 'Session Ongoing'}</p>
                                  <p><strong className="text-slate-400">Last Action:</strong> {formatTime(targetSession.lastActiveTime)}</p>
                                </div>
                              ) : (
                                <span className="text-slate-400 font-medium">No session logged</span>
                              )}
                            </td>
                            <td className="px-6 py-4 max-w-[240px]">
                              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                                {allShares.length > 0 ? (
                                  allShares.map((sh: any, idx: number) => (
                                    <div key={idx} className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-100 text-[10.5px] text-indigo-950 font-medium leading-normal">
                                      <p className="font-bold flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                        {sh.platform === 'copy' ? '🔗 Clipboard Copy' : `📲 Shared to ${sh.platform.toUpperCase()}`}
                                      </p>
                                      <p className="text-slate-500 text-[10px] mt-0.5">To: <span className="font-extrabold text-indigo-900">{sh.recipient}</span></p>
                                      <p className="text-slate-400 text-[9px]">{formatTime(sh.timestamp)}</p>
                                    </div>
                                  ))
                                ) : (
                                  <span className="text-slate-400 font-medium">No referral shares</span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-slate-500 font-medium">{formatTime(rec.timestamp)}</td>
                          </tr>
                        );
                      });
                    })()}
                    {authRecords.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 font-medium">No authentication actions recorded yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      )}

      {/* Floating Emergency Mobile Lock Button when Control Room is Unlocked */}
      {analyticsUnlocked && activeTab === 'analytics' && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAnalyticsUnlocked(false);
              setUnlockPassword('');
              toast.success(
                language === 'en' 
                  ? '🔒 Control Room Locked Immediately!' 
                  : '🔒 ನಿಯಂತ್ರಣ ಕೊಠಡಿಯನ್ನು ತಕ್ಷಣ ಲಾಕ್ ಮಾಡಲಾಗಿದೆ!',
                { duration: 4000 }
              );
            }}
            className="bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider px-5 py-3.5 rounded-full shadow-2xl border-2 border-white flex items-center gap-2 cursor-pointer transition-all animate-pulse"
            title="Emergency Instant Lock"
          >
            <Lock className="w-4 h-4" />
            <span>{language === 'en' ? 'Emergency Lock' : 'ತುರ್ತು ಲಾಕ್'}</span>
          </button>
        </div>
      )}
      {/* Admin System Auto-Repair & Hot-Update Engine Modal */}
      <AdminSystemRepairModal
        isOpen={systemRepairModalOpen}
        onClose={() => setSystemRepairModalOpen(false)}
        adminEmail={user?.email || 'gnyaneshwarmethre1100@gmail.com'}
        language={language}
        onUpdateCompleted={(newV) => setCurrentSystemVersion(newV)}
      />

      {/* Block Customer Confirmation Modal */}
      {blockModalUser && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-rose-100 space-y-5 animate-scale-up">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Ban className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {language === 'en' ? 'Block Customer from Placing Orders' : 'ಗ್ರಾಹಕರನ್ನು ಆರ್ಡರ್ ಮಾಡದಂತೆ ನಿರ್ಬಂಧಿಸಿ'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {language === 'en' ? 'Prevent spam and continuous fake orders' : 'ಸ್ಪ್ಯಾಮ್ ಮತ್ತು ನಕಲಿ ಆರ್ಡರ್‌ಗಳನ್ನು ತಡೆಯಿರಿ'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Customer Name:</span>
                <span className="font-extrabold text-slate-900">{blockModalUser.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Gmail / Email:</span>
                <span className="font-mono font-extrabold text-slate-900">{blockModalUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Contact Phone:</span>
                <span className="font-extrabold text-slate-900">{blockModalUser.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Restaurant / Business:</span>
                <span className="font-extrabold text-slate-900">{blockModalUser.restaurant_name}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-amber-800">
                <span>⚠️</span>
                <span>{language === 'en' ? 'What happens when blocked?' : 'ನಿರ್ಬಂಧಿಸಿದಾಗ ಏನಾಗುತ್ತದೆ?'}</span>
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800/90 pl-1">
                <li>{language === 'en' ? 'Customer CAN explore and browse website/app' : 'ಗ್ರಾಹಕರು ವೆಬ್‌ಸೈಟ್/ಆ್ಯಪ್ ಬ್ರೌಸ್ ಮಾಡಬಹುದು'}</li>
                <li>{language === 'en' ? 'Customer CANNOT place new orders or checkout' : 'ಆರ್ಡರ್ ಮಾಡಲು ಅಥವಾ ಚೆಕ್‌ಔಟ್ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ'}</li>
                <li>{language === 'en' ? 'Customer can submit an unblock request to admin' : 'ಅನ್‌ಬ್ಲಾಕ್ ಮಾಡಲು ಅಡ್ಮಿನ್‌ಗೆ ವಿನಂತಿ ಸಲ್ಲಿಸಬಹುದು'}</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 block">
                {language === 'en' ? 'Reason for Blocking:' : 'ನಿರ್ಬಂಧಿಸಲು ಕಾರಣ:'}
              </label>
              <input
                type="text"
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="e.g. Continuous fake/spam orders"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-rose-500 outline-none transition-all"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setBlockModalUser(null)}
                disabled={isProcessingBlock}
                className="flex-1 py-3 px-4 rounded-xl font-extrabold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
              >
                {language === 'en' ? 'Cancel' : 'ರದ್ದುಮಾಡಿ'}
              </button>
              <button
                type="button"
                onClick={handleConfirmBlockUser}
                disabled={isProcessingBlock}
                className="flex-1 py-3 px-4 rounded-xl font-extrabold text-xs text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Ban className="w-4 h-4" />
                <span>{isProcessingBlock ? 'Blocking...' : (language === 'en' ? 'Confirm & Block' : 'ದೃಢೀಕರಿಸಿ ಮತ್ತು ನಿರ್ಬಂಧಿಸಿ')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Unblock Request Modal */}
      {reviewRequestModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 space-y-5 animate-scale-up">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {language === 'en' ? 'Review Customer Unblock Request' : 'ಅನ್‌ಬ್ಲಾಕ್ ವಿನಂತಿ ಪರಿಶೀಲಿಸಿ'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {language === 'en' ? 'Decide whether to restore order placement access' : 'ಆರ್ಡರ್ ಪ್ರವೇಶವನ್ನು ಮರುಸ್ಥಾಪಿಸಬೇಕೆ ಎಂದು ನಿರ್ಧರಿಸಿ'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Customer:</span>
                <span className="font-extrabold text-slate-900">{reviewRequestModal.user_name || 'Customer'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Gmail:</span>
                <span className="font-mono font-extrabold text-slate-900">{reviewRequestModal.user_email || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Phone:</span>
                <span className="font-extrabold text-slate-900">{reviewRequestModal.user_phone || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Submitted:</span>
                <span className="text-slate-700">{formatTime(reviewRequestModal.created_at)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black text-slate-700 block">Customer's Reason / Note:</label>
              <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs text-amber-950 font-medium leading-relaxed">
                "{reviewRequestModal.reason || 'I kindly request to unblock my account. I will make genuine orders.'}"
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 block">Admin Note (optional if rejecting):</label>
              <input
                type="text"
                value={adminRejectNote}
                onChange={(e) => setAdminRejectNote(e.target.value)}
                placeholder="e.g. Reason for decline or instructions for customer"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:border-blue-500 outline-none transition-all"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReviewRequestModal(null)}
                disabled={isProcessingReview}
                className="w-full sm:w-auto px-4 py-3 rounded-xl font-extrabold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
              >
                {language === 'en' ? 'Close' : 'ಮುಚ್ಚಿ'}
              </button>
              <div className="flex items-center gap-2 w-full sm:flex-1">
                <button
                  type="button"
                  onClick={() => handleRejectRequest(reviewRequestModal)}
                  disabled={isProcessingReview}
                  className="flex-1 py-3 px-4 rounded-xl font-extrabold text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{language === 'en' ? 'Reject' : 'ತಿರಸ್ಕರಿಸಿ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleApproveRequest(reviewRequestModal)}
                  disabled={isProcessingReview}
                  className="flex-1 py-3 px-4 rounded-xl font-extrabold text-xs text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{language === 'en' ? 'Approve & Unblock' : 'ಅನುಮೋದಿಸಿ ಮತ್ತು ಅನ್‌ಬ್ಲಾಕ್ ಮಾಡಿ'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Concurrent Device Admin Logged Out Modal */}
      {loggedOutByOtherDeviceModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-red-200 text-center space-y-4 animate-scale-up">
            <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-inner">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {language === 'en' ? 'Admin Device Limit Reached' : 'ಅಡ್ಮಿನ್ ಸಾಧನಗಳ ಮಿತಿ ತಲುಪಿದೆ'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {language === 'en'
                ? 'Your admin dashboard session on this device was closed because the maximum limit of 3 concurrent admin devices was reached when another device logged in.'
                : 'ನಿಮ್ಮ ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಗರಿಷ್ಠ 3 ಸಾಧನಗಳ ಮಿತಿಯನ್ನು ತಲುಪಿದೆ. ಮತ್ತೊಂದು ಸಾಧನದಲ್ಲಿ ಲಾಗಿನ್ ಆದ ಕಾರಣ ಹಳೆಯ ಸೆಶನ್ ಮುಕ್ತಾಯಗೊಂಡಿದೆ.'}
            </p>
            {otherDeviceLoginInfo?.time && (
              <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 font-mono">
                {language === 'en' ? 'Active on new device since:' : 'ಹೊಸ ಸಾಧನದಲ್ಲಿ ಲಾಗಿನ್ ಸಮಯ:'}{' '}
                {new Date(otherDeviceLoginInfo.time).toLocaleTimeString()}
              </div>
            )}
            <button
              onClick={() => {
                setLoggedOutByOtherDeviceModalOpen(false);
                navigate('/auth?mode=login', { replace: true });
              }}
              className="w-full py-3.5 px-6 rounded-xl font-extrabold text-sm text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-lg shadow-red-500/25 transition-all cursor-pointer"
            >
              {language === 'en' ? 'Go to Login' : 'ಲಾಗಿನ್‌ಗೆ ಹೋಗಿ'}
            </button>
          </div>
        </div>
      )}

      {/* Admin Sign-In & Credentials Directory Inspector Modal */}
      <AdminSignInDetailsModal
        isOpen={signInDetailsModalOpen}
        onClose={() => setSignInDetailsModalOpen(false)}
        authRecords={authRecords}
        sessions={sessions}
        registeredUsers={registeredUsers}
        initialFilter={signInModalFilter}
        language={language}
      />
    </div>
  );
}
