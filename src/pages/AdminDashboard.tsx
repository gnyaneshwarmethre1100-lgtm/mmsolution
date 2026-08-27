import React, { useEffect, useState, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { db, handleFirestoreError, OperationType, safeFirestoreWrite, isQuotaExceeded, setQuotaExceeded } from '../lib/firebase';
import { collection, query, onSnapshot, doc, setDoc, getDoc, disableNetwork } from 'firebase/firestore';
import { Order, User, OurWorkPhoto, UnblockRequest } from '../types';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  Lock, ShieldCheck, RefreshCw, Zap, QrCode, ShieldAlert
} from 'lucide-react';
import { notifyStatusUpdate } from '../lib/notifications';
import { getLocalOrders, saveLocalOrder, hydrateOrdersFromIndexedDB, syncOfflineOrders } from '../lib/orderStorage';
import { 
  getLocalUsers, hydrateUsersFromIndexedDB, 
  isUserBlocked, 
  getLocalUnblockRequests, hydrateUnblockRequests 
} from '../lib/userStorage';
import { hydrateGalleryPhotos } from '../lib/galleryStorage';
import { AdminSignInDetailsModal } from '../components/AdminSignInDetailsModal';
import { registerAdminSession, listenAdminSessionConcurrency, getLocalAdminSessionToken, clearAdminSession } from '../lib/adminSession';
import { getPublicAppUrl } from '../lib/appUrl';
import { AdminSystemRepairModal } from '../components/AdminSystemRepairModal';
import { getLocalClientVersion } from '../lib/systemUpdater';
import { WebsiteQRCodeModal } from '../components/WebsiteQRCodeModal';

// Dedicated Sub-Modules
import { OrderTable } from '../components/admin/OrderTable';
import { UserManagementTab } from '../components/admin/UserManagementTab';
import { GalleryManager } from '../components/admin/GalleryManager';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';

export default function AdminDashboard() {
  const { user, language, logout } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Single Device Admin Concurrency State
  const [loggedOutByOtherDeviceModalOpen, setLoggedOutByOtherDeviceModalOpen] = useState(false);
  const [otherDeviceLoginInfo, setOtherDeviceLoginInfo] = useState<{ newDevice?: string; time?: string } | null>(null);

  // System Auto-Repair & Hot Update State
  const [systemRepairModalOpen, setSystemRepairModalOpen] = useState(false);
  const [currentSystemVersion, setCurrentSystemVersion] = useState(() => getLocalClientVersion().version);

  // Registered Users state & unblock requests
  const [registeredUsers, setRegisteredUsers] = useState<User[]>([]);
  const [unblockRequests, setUnblockRequests] = useState<UnblockRequest[]>(() => getLocalUnblockRequests());

  // Order filters
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  // Tab and Locked status controls
  const [activeTab, setActiveTab] = useState<'orders' | 'users' | 'analytics' | 'gallery'>('orders');
  const [analyticsUnlocked, setAnalyticsUnlocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');

  // Gallery / Our Work photos state
  const [galleryPhotos, setGalleryPhotos] = useState<OurWorkPhoto[]>([]);

  // Website QR Code Generator Modal State
  const [qrModalOpen, setQrModalOpen] = useState(false);

  // Real-time Cloud Sync & Offline State Indicator
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

  // Analytics data sets
  const [sessions, setSessions] = useState<any[]>([]);
  const [authRecords, setAuthRecords] = useState<any[]>([]);

  // Sign-In credentials directory inspector modal
  const [signInDetailsModalOpen, setSignInDetailsModalOpen] = useState(false);
  const [signInModalFilter, setSignInModalFilter] = useState<'signin' | 'signup' | 'all' | 'active'>('signin');

  // Real-time diagnostic logs
  const [viewingLogs, setViewingLogs] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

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
    }, (err) => {
      console.error("Error fetching user_sessions:", err);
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
      toast.success(language === 'en' ? 'Status updated' : 'ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ');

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
                  await notifyStatusUpdate(order.id, order, newStatus);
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
      toast.error(language === 'en' ? 'Failed to update status' : 'ಸ್ಥಿತಿ ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ');
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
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

  // Deduplication for mergedUsersList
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

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        {language === 'en' ? 'Loading admin dashboard...' : 'ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...'}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-12 overflow-x-hidden">
      {/* Top Header with Title and System Auto-Repair Hot Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {language === 'en' ? 'Admin Operations' : 'ಅಡ್ಮಿನ್ ಕಾರ್ಯಾಚರಣೆಗಳು'}
            </h1>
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

          {/* Website QR Code Quick Button */}
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl shadow-md shadow-slate-900/20 flex items-center justify-center gap-2 text-xs transition-all active:scale-95 cursor-pointer shrink-0 border border-slate-700 group"
            title="Generate, view and download website QR code for customer mobile scanners"
            id="btn-admin-open-qr-modal"
          >
            <QrCode className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
            <span>{language === 'en' ? '📱 Website QR Code' : '📱 ವೆಬ್‌ಸೈಟ್ QR'}</span>
          </button>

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

      {/* Render Subcomponents based on activeTab */}
      {activeTab === 'users' ? (
        <UserManagementTab
          mergedUsersList={mergedUsersList}
          unblockRequests={unblockRequests}
          setUnblockRequests={setUnblockRequests}
          setRegisteredUsers={setRegisteredUsers}
          language={language}
          orders={orders}
          handleTabChange={handleTabChange}
          setOrderSearchQuery={setOrderSearchQuery}
        />
      ) : activeTab === 'orders' ? (
        <OrderTable
          orders={orders}
          language={language}
          user={user}
          updateStatus={updateStatus}
          orderSearchQuery={orderSearchQuery}
          setOrderSearchQuery={setOrderSearchQuery}
          orderStatusFilter={orderStatusFilter}
          setOrderStatusFilter={setOrderStatusFilter}
          viewingLogs={viewingLogs}
          setViewingLogs={setViewingLogs}
          logs={logs}
        />
      ) : activeTab === 'gallery' ? (
        <GalleryManager
          galleryPhotos={galleryPhotos}
          setGalleryPhotos={setGalleryPhotos}
          language={language}
          formatTime={formatTime}
        />
      ) : (
        <AnalyticsTab
          analyticsUnlocked={analyticsUnlocked}
          setAnalyticsUnlocked={setAnalyticsUnlocked}
          unlockPassword={unlockPassword}
          setUnlockPassword={setUnlockPassword}
          handleUnlockAnalytics={handleUnlockAnalytics}
          currentSystemVersion={currentSystemVersion}
          setSystemRepairModalOpen={setSystemRepairModalOpen}
          sessions={sessions}
          authRecords={authRecords}
          setSignInModalFilter={setSignInModalFilter}
          setSignInDetailsModalOpen={setSignInDetailsModalOpen}
          language={language}
          formatDuration={formatDuration}
          formatTime={formatTime}
        />
      )}

      {/* Admin System Auto-Repair & Hot-Update Engine Modal */}
      <AdminSystemRepairModal
        isOpen={systemRepairModalOpen}
        onClose={() => setSystemRepairModalOpen(false)}
        adminEmail={user?.email || 'gnyaneshwarmethre1100@gmail.com'}
        language={language}
        onUpdateCompleted={(newV) => setCurrentSystemVersion(newV)}
      />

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

      {/* Website QR Code & Scanner Generator Modal */}
      <WebsiteQRCodeModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        language={language}
      />
    </div>
  );
}
