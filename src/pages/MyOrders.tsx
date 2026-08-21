import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { db, setQuotaExceeded } from '../lib/firebase';
import { collection, query, where, getDocs, disableNetwork } from 'firebase/firestore';
import { Order } from '../types';
import { Package, Clock, RefreshCw, FileDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateQuotePDF } from '../lib/pdfGenerator';
import toast from 'react-hot-toast';
import { getLocalOrders, hydrateOrdersFromIndexedDB } from '../lib/orderStorage';
import { guardOrderAction } from '../lib/authGuard';

export default function MyOrders() {
  const { user, language } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);



  const t = {
    en: {
      loading: 'Loading orders...',
      title: 'My Orders',
      subtitle: 'Track and manage your past deliveries.',
      newOrder: 'New Order',
      noOrders: 'No orders yet',
      noOrdersDesc: "Looks like you haven't placed any orders with us.",
      startOrder: 'Start your first order',
      neededBy: 'Needed by:',
      reorder: 'Reorder',
      pending: 'Pending',
      delivered: 'Delivered',
      processing: 'Processing',
      profileTitle: 'Profile & Settings',
      profileSubtitle: 'Manage your contact details and notification preferences.',
      telegramLabel: 'Telegram Notifications',
      telegramDesc: 'Receive real-time order status updates instantly on your Telegram.',
      chatIdLabel: 'Telegram Chat ID',
      chatIdPlaceholder: 'Enter your Telegram Chat ID',
      chatIdHelp: 'To get your Chat ID: Search @userinfobot on Telegram, send any message, and copy the Id it replies with.',
      saveSettings: 'Save Settings',
      settingsSaved: 'Settings saved successfully!',
      saving: 'Saving...',
      businessName: 'Business/Restaurant Name',
      deliveryAddress: 'Delivery Address',
      pincode: 'Pincode',
      contactName: 'Contact Name',
      contactPhone: 'Phone Number'
    },
    kn: {
      loading: 'ಆರ್ಡರ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
      title: 'ನನ್ನ ಆರ್ಡರ್‌ಗಳು',
      subtitle: 'ನಿಮ್ಮ ಹಿಂದಿನ ವಿತರಣೆಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ ಮತ್ತು ನಿರ್ವಹಿಸಿ.',
      newOrder: 'ಹೊಸ ಆರ್ಡರ್',
      noOrders: 'ಇನ್ನೂ ಯಾವುದೇ ಆರ್ಡರ್‌ಗಳಿಲ್ಲ',
      noOrdersDesc: 'ನೀವು ಇನ್ನೂ ನಮ್ಮೊಂದಿಗೆ ಯಾವುದೇ ಆರ್ಡರ್ ಮಾಡಿಲ್ಲ ಎಂದು ತೋರುತ್ತಿದೆ.',
      startOrder: 'ನಿಮ್ಮ ಮೊದಲ ಆರ್ಡರ್ ಪ್ರಾರಂಭಿಸಿ',
      neededBy: 'ಅಗತ್ಯವಿರುವ ದಿನಾಂಕ:',
      reorder: 'ಮರುಆರ್ಡರ್ ಮಾಡಿ',
      pending: 'ಬಾಕಿ ಇದೆ',
      delivered: 'ವಿತರಿಸಲಾಗಿದೆ',
      processing: 'ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ',
      profileTitle: 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
      profileSubtitle: 'ನಿಮ್ಮ ಸಂಪರ್ಕ ವಿವರಗಳು ಮತ್ತು ಅಧಿಸೂಚನೆ ಆದ್ಯತೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      telegramLabel: 'ಟೆಲಿಗ್ರಾಮ್ ಅಧಿಸೂಚನೆಗಳು',
      telegramDesc: 'ನಿಮ್ಮ ಟೆಲಿಗ್ರಾಮ್‌ನಲ್ಲಿ ತ್ವರಿತವಾಗಿ ನೈಜ-ಸಮಯದ ಆರ್ಡರ್ ಸ್ಥಿತಿ ನವೀಕರಣಗಳನ್ನು ಪಡೆಯಿರಿ.',
      chatIdLabel: 'ಟೆಲಿಗ್ರಾಮ್ ಚಾಟ್ ಐಡಿ',
      chatIdPlaceholder: 'ನಿಮ್ಮ ಟೆಲಿಗ್ರಾಮ್ ಚಾಟ್ ಐಡಿ ನಮೂದಿಸಿ',
      chatIdHelp: 'ನಿಮ್ಮ ಚಾಟ್ ಐಡಿ ಪಡೆಯಲು: ಟೆಲಿಗ್ರಾಮ್‌ನಲ್ಲಿ @userinfobot ಗಾಗಿ ಹುಡುಕಿ, ಯಾವುದೇ ಸಂದೇಶವನ್ನು ಕಳುಹಿಸಿ ಮತ್ತು ಅದು ಪ್ರತ್ಯುತ್ತರಿಸುವ ಐಡಿಯನ್ನು ನಕಲಿಸಿ.',
      saveSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ',
      settingsSaved: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!',
      saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...',
      businessName: 'ವ್ಯಾಪಾರ/ರೆಸ್ಟೋರೆಂಟ್ ಹೆಸರು',
      deliveryAddress: 'ವಿತರಣಾ ವಿಳಾಸ',
      pincode: 'ಪಿನ್‌ಕೋಡ್',
      contactName: 'ಸಂಪರ್ಕ ಹೆಸರು',
      contactPhone: 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ'
    }
  }[language];

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const fetchOrders = async () => {
      // Load local orders & hydrate from IndexedDB first
      const allLocal = await hydrateOrdersFromIndexedDB();
      const userLocalOrders = allLocal.filter(o => 
        o.user_id === user.id || 
        user.id.startsWith('guest_') || 
        o.customer_details?.email === user.email || 
        o.customer_details?.phone === user.phone
      );
      
      let combinedMap = new Map<string, Order>();
      userLocalOrders.forEach(o => {
        const key = o.order_id || o.id;
        if (key) combinedMap.set(key, o);
      });

      try {
        const q = query(
          collection(db, 'orders'), 
          where('user_id', '==', user.id)
        );
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach((docSnap) => {
          const fsData = { id: docSnap.id, ...docSnap.data() } as Order;
          const key = fsData.order_id || fsData.id;
          if (key) combinedMap.set(key, fsData);
        });
      } catch (error) {
        console.warn("Error fetching Firestore orders (using local orders fallback):", error);
        try {
          setQuotaExceeded();
          disableNetwork(db).catch(() => {});
        } catch (e) {}
      } finally {
        // Strict deduplication by unique ID
        const orderMap = new Map<string, Order>();
        Array.from(combinedMap.values()).forEach((o, idx) => {
          const uniqueKey = o.id || o.order_id || `order-${idx}`;
          if (!orderMap.has(uniqueKey)) {
            orderMap.set(uniqueKey, { ...o, id: uniqueKey });
          }
        });
        const resultList = Array.from(orderMap.values());
        resultList.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
        setOrders(resultList);
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user, navigate]);



  if (loading) return <div className="p-12 text-center text-slate-500">{t.loading}</div>;

  const getStatusText = (status: string) => {
    if (status === 'Delivered') return t.delivered;
    if (status === 'Pending') return t.pending;
    return t.processing;
  };

  const handleDownloadPastQuote = (order: Order) => {
    try {
      generateQuotePDF({
        orderId: order.order_id,
        customerName: order.customer_details?.name || user?.name || 'Customer',
        customerPhone: order.customer_details?.phone || user?.phone || '',
        customerEmail: order.customer_details?.email || user?.email || undefined,
        restaurantName: order.customer_details?.restaurant_name || user?.restaurant_name || 'My Business',
        deliveryAddress: order.customer_details?.address || user?.address_line || '',
        pincode: order.customer_details?.pincode || user?.pincode || '',
        bottleSize: order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml',
        quantity: order.items?.[0]?.quantity || (order as any).quantity || 48,
        brandingType: order.branding?.type || 'Custom',
        requiredDate: order.required_date || '',
        capColor: (order as any).label_details?.capColor || 'Standard Blue',
        loginEmail: order.customer_details?.login_email || undefined,
        loginPhone: order.customer_details?.login_phone || undefined
      });
      toast.success(language === 'en' ? 'Quote PDF downloaded successfully!' : 'ಕೋಟ್ ಪಿಡಿಎಫ್ ಯಶಸ್ವಿಯಾಗಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!');
    } catch (err) {
      console.error('Failed to generate past PDF:', err);
      toast.error(language === 'en' ? 'Error generating quote PDF.' : 'ಕೋಟ್ ಪಿಡಿಎಫ್ ರಚಿಸುವಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      <div className="flex justify-between items-end mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1">{t.title}</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <button onClick={() => { if (!guardOrderAction(user, navigate, language)) navigate('/order'); }} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors shadow-xs">
          {t.newOrder}
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-100 dark:border-slate-800 text-center">
          <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-1">{t.noOrders}</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">{t.noOrdersDesc}</p>
          <button onClick={() => { if (!guardOrderAction(user, navigate, language)) navigate('/order'); }} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-5 py-2 rounded-xl text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
            {t.startOrder}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, idx) => (
            <div key={`my-order-${order.id || order.order_id || idx}-${idx}`} className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900 dark:text-white">Order #{order.order_id}</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    order.status === 'Delivered' ? 'bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-400' :
                    order.status === 'Pending' ? 'bg-yellow-100 dark:bg-yellow-950/60 text-yellow-700 dark:text-yellow-400' :
                    'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                  }`}>
                    {getStatusText(order.status)}
                  </span>
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-4">
                  <span className="flex items-center gap-1"><Package className="w-4 h-4" /> {(order.items?.[0]?.quantity || (order as any).quantity || 48)}x {(order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml')}</span>
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {t.neededBy} {order.required_date}</span>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-2.5">
                <button 
                  onClick={() => handleDownloadPastQuote(order)}
                  className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-xs cursor-pointer active:scale-95"
                  title={language === 'en' ? 'Download Official Quote' : 'ಕೋಟ್ ಡೌನ್‌ಲೋಡ್'}
                >
                  <FileDown className="w-4 h-4" /> {language === 'en' ? 'Download Quote' : 'ಕೋಟ್ ಡೌನ್‌ಲೋಡ್'}
                </button>
                <button 
                  onClick={() => navigate('/order', { 
                    state: { 
                      orderData: { 
                        size: order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml', 
                        quantity: order.items?.[0]?.quantity || (order as any).quantity || 48,
                        brandingType: order.branding?.type || 'Any',
                        requireApproval: order.branding?.require_approval || false
                      } 
                    }
                  })}
                  className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-4 h-4" /> {t.reorder}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
