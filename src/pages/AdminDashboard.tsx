import {updateDoc} from "firebase/firestore";
import {ProductManager} from "../components/ProductManager";
import React, { useEffect, useState, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { db, handleFirestoreError, OperationType, safeFirestoreWrite, isQuotaExceeded, setQuotaExceeded } from '../lib/firebase';
import { collection, query, onSnapshot, doc, setDoc, getDoc, disableNetwork } from 'firebase/firestore';
import { Order, User, OurWorkPhoto, UnblockRequest } from '../types';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  Lock, ShieldCheck, RefreshCw, Zap, QrCode
} from 'lucide-react';
import { getLocalOrders, saveLocalOrder, hydrateOrdersFromIndexedDB, syncOfflineOrders } from '../lib/orderStorage';
import { 
  getLocalUsers, hydrateUsersFromIndexedDB, 
  isUserBlocked, 
  getLocalUnblockRequests, hydrateUnblockRequests 
} from '../lib/userStorage';
import { hydrateGalleryPhotos } from '../lib/galleryStorage';
import { getPublicAppUrl } from '../lib/appUrl';
import { AdminSystemRepairModal } from '../components/AdminSystemRepairModal';
import { getLocalClientVersion } from '../lib/systemUpdater';
import { WebsiteQRCodeModal } from '../components/WebsiteQRCodeModal';

// Dedicated Sub-Modules
import { OrderTable } from '../components/admin/OrderTable';
import { UserManagementTab } from '../components/admin/UserManagementTab';
import { GalleryManager } from '../components/admin/GalleryManager';
import { StatementBillsTab } from '../components/admin/StatementBillsTab';
import { STATEMENT_BILLS, convertStatementBillsToOrders } from '../data/statementBillsData';

export default function AdminDashboard() {
  const { user, language } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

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
  const [activeTab, setActiveTab] = useState<'orders' | 'bills' | 'users' | 'analytics' | 'gallery'>('orders');

  // Local status overrides for statement-generated orders (avoids partial Firestore docs)
  const [statementStatusOverrides, setStatementStatusOverrides] = useState<Record<string, Order['status']>>(() => {
    try {
      const saved = localStorage.getItem('mm_stmt_order_statuses');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Generated orders from statement credited transactions
  const statementOrders = React.useMemo(() => convertStatementBillsToOrders(), []);
  const allAdminOrders = React.useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach(lo => map.set(lo.id, lo));
    statementOrders.forEach(so => {
      if (!map.has(so.id)) {
        const overriddenStatus = statementStatusOverrides[so.id];
        map.set(so.id, overriddenStatus ? { ...so, status: overriddenStatus } : so);
      }
    });
    return Array.from(map.values());
  }, [orders, statementOrders, statementStatusOverrides]);

  // Gallery / Our Work photos state
  const [galleryPhotos, setGalleryPhotos] = useState<OurWorkPhoto[]>([]);

  // Website QR Code Generator Modal State
  const [qrModalOpen, setQrModalOpen] = useState(false);

  // Real-time Cloud Sync & Offline State Indicator
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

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

  const handleTabChange = setActiveTab;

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
      if (orderId.startsWith('stmt_bill_')) {
        setStatementStatusOverrides(prev => {
          const next = { ...prev, [orderId]: newStatus as Order['status'] };
          try {
            localStorage.setItem('mm_stmt_order_statuses', JSON.stringify(next));
          } catch {
            // ignore quota error
          }
          return next;
        });
        toast.success(language === 'en' ? 'Statement order status updated' : 'ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ');
        return;
      }

      await updateDoc(doc(db, "orders", orderId), { status: newStatus });
      const targetOrder = orders.find(o => o.id === orderId || o.order_id === orderId);
      if (targetOrder) {
        saveLocalOrder({ ...targetOrder, status: newStatus });
      }

      setOrders(orders.map(o => (o.id === orderId || o.order_id === orderId) ? { ...o, status: newStatus as any } : o));
      toast.success(language === 'en' ? 'Status updated' : 'ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ');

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
              {allAdminOrders.length}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('bills')}
            className={`pb-2.5 sm:pb-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 text-xs sm:text-sm font-bold ${
              activeTab === 'bills' 
                ? 'border-blue-600 text-blue-600 font-extrabold' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="text-sm">🧾</span>
            <span>{language === 'en' ? 'Statement Bills' : 'ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಬಿಲ್‌ಗಳು'}</span>
            <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-extrabold">
              {STATEMENT_BILLS.length}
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
            Products
          </button>
        </div>

      </div>

      {/* Render Subcomponents based on activeTab */}
      {activeTab === 'bills' ? (
        <StatementBillsTab language={language} />
      ) : activeTab === 'users' ? (
        <UserManagementTab
          mergedUsersList={mergedUsersList}
          unblockRequests={unblockRequests}
          setUnblockRequests={setUnblockRequests}
          setRegisteredUsers={setRegisteredUsers}
          language={language}
          orders={allAdminOrders}
          handleTabChange={handleTabChange}
          setOrderSearchQuery={setOrderSearchQuery}
        />
      ) : activeTab === 'orders' ? (
        <OrderTable
          orders={allAdminOrders}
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
        <ProductManager orders={orders} onRepair={() => setSystemRepairModalOpen(true)} />
      )}

      {/* Admin System Auto-Repair & Hot-Update Engine Modal */}
      <AdminSystemRepairModal
        isOpen={systemRepairModalOpen}
        onClose={() => setSystemRepairModalOpen(false)}
        adminEmail={user?.email || 'gnyaneshwarmethre1100@gmail.com'}
        language={language}
        onUpdateCompleted={(newV) => setCurrentSystemVersion(newV)}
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
