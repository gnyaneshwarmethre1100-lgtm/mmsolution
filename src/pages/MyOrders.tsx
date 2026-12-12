import {getFunctions,httpsCallable} from "firebase/functions"
import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { db, setQuotaExceeded } from '../lib/firebase';
import { collection, query, where, getDocs, disableNetwork } from 'firebase/firestore';
import { Order, sanitizeBottleSize } from '../types';
import { Package, Clock, RefreshCw, FileDown, Search, Building2, MapPin, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateQuotePDF } from '../lib/pdfGenerator';
import toast from 'react-hot-toast';
import { hydrateOrdersFromIndexedDB } from '../lib/orderStorage';
import { guardOrderAction } from '../lib/authGuard';
import { bottlesToBoxes, calculateStatementBillAmount, STATEMENT_BILL_RATE_PER_BOX } from '../lib/statementPricing';

const ORDER_STATUS_STEPS = [
  'Pending',
  'Processing',
  'Label-Approval-Pending',
  'Printing',
  'Shipped',
  'Delivered',
] as const;

export default function MyOrders() {
  const { user, language } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const t = {
    en: {
      loading: 'Loading orders...',
      title: 'My Orders',
      subtitle: 'Track your custom water bottle orders, download official bills, or reorder in one click.',
      newOrder: 'New Order',
      noOrders: 'No orders yet',
      noOrdersDesc: "Looks like you haven't placed any orders with us.",
      startOrder: 'Start your first order',
      neededBy: 'Needed by:',
      reorder: 'Reorder',
      pending: 'Pending',
      delivered: 'Delivered',
      processing: 'Processing',
      shipped: 'Shipped',
      printing: 'Printing',
      approvalPending: 'Artwork Review',
      searchPlaceholder: 'Search by Order ID, restaurant, or size...',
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
      shipped: 'ರವಾನಿಸಲಾಗಿದೆ',
      printing: 'ಮುದ್ರಣ ಹಂತ',
      approvalPending: 'ಲೇಬಲ್ ಪರಿಶೀಲನೆ',
      searchPlaceholder: 'ಆರ್ಡರ್ ಐಡಿ ಅಥವಾ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ...',
    }
  }[language];

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const fetchOrders = async () => {
      const allLocal = await hydrateOrdersFromIndexedDB();
      const userLocalOrders = allLocal.filter(o => 
        o &&
        !String(o.id).startsWith('draft_') &&
        !String(o.id).startsWith('pending_') &&
        o.user_id === user.id
      );
      
      const combinedMap = new Map<string, Order>();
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
          if(fsData.created_at?.toDate) fsData.created_at=fsData.created_at.toDate().toISOString()
          const key = fsData.order_id || fsData.id;
          if (key && !String(key).startsWith('draft_') && !String(key).startsWith('pending_')) {
            combinedMap.set(key, fsData);
          }
        });
      } catch (error: any) {
        console.warn("Notice fetching Firestore orders (using local orders fallback):", error);
        const errMsg = String(error?.message || error?.code || '');
        if (errMsg.includes('resource-exhausted') || errMsg.includes('Quota')) {
          try {
            setQuotaExceeded();
            disableNetwork(db).catch(() => {});
          } catch (_) {}
        }
      } finally {
        const orderMap = new Map<string, Order>();
        Array.from(combinedMap.values()).forEach((o, idx) => {
          const uniqueKey = o.order_id || o.id || `order-${idx}`;
          if (!orderMap.has(uniqueKey)) {
            orderMap.set(uniqueKey, { ...o, id: uniqueKey, order_id: o.order_id || uniqueKey });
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

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-8 space-y-4">
        <div className="h-8 w-48 bg-slate-200 rounded-xl animate-pulse" />
        <div className="h-28 bg-slate-100 rounded-3xl animate-pulse" />
        <div className="h-28 bg-slate-100 rounded-3xl animate-pulse" />
      </div>
    );
  }

  const getStatusText = (status: string) => {
    if (status === 'Delivered') return t.delivered;
    if (status === 'Pending') return t.pending;
    if (status === 'Shipped') return t.shipped;
    if (status === 'Printing') return t.printing;
    if (status === 'Label-Approval-Pending') return t.approvalPending;
    return t.processing;
  };

  const handleDownloadPastQuote = (order: Order) => {
    try {
      const qty = Number(order.items?.[0]?.quantity || (order as any).quantity || 12);
      const boxes = Number(order.boxes || order.items?.[0]?.boxes || bottlesToBoxes(qty));
      const totalAmt = Number(order.total_amount || (order as any).totalAmount || calculateStatementBillAmount(boxes));
      const safeSize = sanitizeBottleSize(order.items?.[0]?.bottle_size || (order as any).bottle_size);

      generateQuotePDF({
        orderId: order.order_id,
        customerName: order.customer_details?.name || user?.name || 'Customer',
        customerPhone: order.customer_details?.phone || user?.phone || '',
        customerEmail: order.customer_details?.email || user?.email || undefined,
        restaurantName: order.customer_details?.restaurant_name || user?.restaurant_name || 'My Business',
        deliveryAddress: order.customer_details?.address || user?.address_line || '',
        pincode: order.customer_details?.pincode || user?.pincode || '',
        bottleSize: safeSize,
        quantity: qty,
        boxes: boxes,
        ratePerBox: STATEMENT_BILL_RATE_PER_BOX,
        totalAmount: totalAmt,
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

  const handleReorder = (order: Order) => {
    const rawSize = order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml';
    const safeSize = sanitizeBottleSize(rawSize);
    if (rawSize && rawSize !== safeSize) {
      toast(
        language === 'en'
          ? `${rawSize} is currently out of stock. Switched reorder size to ${safeSize}.`
          : `${rawSize} ಸ್ಟಾಕ್ ಮುಗಿದಿದೆ. ${safeSize} ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ.`,
        { icon: 'ℹ️' }
      );
    }

    const qty = Number(order.items?.[0]?.quantity || (order as any).quantity || 12);
    const boxes = Number(order.boxes || order.items?.[0]?.boxes || bottlesToBoxes(qty));

    navigate('/order', {
      state: {
        orderData: {
          size: safeSize,
          boxes,
          quantity: qty,
          brandingType: order.branding?.type || 'MM Solution',
          requireApproval: order.branding?.require_approval ?? true,
          labelDetails: {
            name: order.customer_details?.name || user?.name || '',
            restaurantName: order.customer_details?.restaurant_name || (order as any).label_details?.restaurantName || '',
            phone: order.customer_details?.phone || (order as any).label_details?.phone || '',
            address: order.customer_details?.address || (order as any).label_details?.address || '',
            pincode: order.customer_details?.pincode || (order as any).label_details?.pincode || '',
            instagram: (order as any).label_details?.instagram || '',
            capColor: (order as any).label_details?.capColor || 'blue',
            gstin: (order as any).label_details?.gstin || '',
            fssai: (order as any).label_details?.fssai || '',
          }
        }
      }
    });
  };

  const filteredOrders = orders.filter(o => {
    const matchesStatus =
      statusFilter === 'All' ||
      o.status === statusFilter ||
      (statusFilter === 'Processing' && ['Processing', 'Label-Approval-Pending', 'Printing'].includes(o.status));
    if (!searchQuery.trim()) return matchesStatus;
    const q = searchQuery.toLowerCase();
    const idMatch = (o.order_id || o.id || '').toLowerCase().includes(q);
    const restMatch = (o.customer_details?.restaurant_name || '').toLowerCase().includes(q);
    const sizeMatch = (o.items?.[0]?.bottle_size || '').toLowerCase().includes(q);
    return matchesStatus && (idMatch || restMatch || sizeMatch);
  });

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1">{t.title}</h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{t.subtitle}</p>
        </div>
        <button
          onClick={() => { if (!guardOrderAction(user, navigate, language)) navigate('/order'); }}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
        >
          + {t.newOrder}
        </button>
      </div>

      {orders.length > 0 && (
        <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xs mb-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-4 py-1.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-slate-800 dark:text-slate-200"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(['All', 'Pending', 'Processing', 'Shipped', 'Delivered'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-100 dark:border-slate-800 text-center">
          <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-1">{t.noOrders}</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-4">{t.noOrdersDesc}</p>
          <button
            onClick={() => { if (!guardOrderAction(user, navigate, language)) navigate('/order'); }}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
          >
            {t.startOrder}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order, idx) => {
            const qty = Number(order.items?.[0]?.quantity || (order as any).quantity || 12);
            const boxes = Number(order.boxes || order.items?.[0]?.boxes || bottlesToBoxes(qty));
            const totalAmt = Number(order.total_amount || (order as any).totalAmount || calculateStatementBillAmount(boxes));
            const bottleSize = sanitizeBottleSize(order.items?.[0]?.bottle_size || (order as any).bottle_size);
            const stepIndex = Math.max(0, ORDER_STATUS_STEPS.indexOf((order.status as any) || 'Pending'));
            const progressPercent = Math.round(((stepIndex + 1) / ORDER_STATUS_STEPS.length) * 100);

            return (
              <div
                key={`my-order-${order.id || order.order_id || idx}-${idx}`}
                className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white tabular-nums">
                        Order #{order.order_id}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        order.status === 'Delivered' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400' :
                        order.status === 'Pending' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400' :
                        'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                      }`}>
                        {getStatusText(order.status)}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 text-emerald-800 dark:text-emerald-300 text-xs font-black tabular-nums">
                        ₹{totalAmt.toFixed(2)}
                      </span>
                    </div>

                    <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        <Package className="w-4 h-4 text-blue-600" />
                        {boxes} Box{boxes > 1 ? 'es' : ''} ({qty} Bottles • {bottleSize})
                      </span>
                      {order.customer_details?.restaurant_name && (
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {order.customer_details.restaurant_name}
                        </span>
                      )}
                      {order.required_date && (
                        <span className="flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {t.neededBy} {order.required_date}
                        </span>
                      )}
                    </div>

                    {order.customer_details?.address && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate max-w-xl">
                          {order.customer_details.address}
                          {order.customer_details.pincode ? ` - ${order.customer_details.pincode}` : ''}
                        </span>
                      </p>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button 
                      onClick={() => handleDownloadPastQuote(order)}
                      className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer active:scale-95"
                      title={language === 'en' ? 'Download Official Quote' : 'ಕೋಟ್ ಡೌನ್‌ಲೋಡ್'}
                    >
                      <FileDown className="w-4 h-4" /> {language === 'en' ? 'Download Bill PDF' : 'ಬಿಲ್ ಪಿಡಿಎಫ್'}
                    </button>
                    <button 
                      onClick={() => handleReorder(order)}
                      className="flex items-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer active:scale-95"
                    >
                      <RefreshCw className="w-4 h-4" /> {t.reorder}
                    </button>
                  </div>
                </div>

                {/* Order Progress Bar */}
                {order.status==="Delivered" && order.uid && <div className="flex gap-2">Rate your order {[1,2,3,4,5].map(stars=><button key={stars} className="p-1 text-blue-700" onClick={()=>toast.promise(httpsCallable(getFunctions(),"rateOrder")({id:order.id,stars}),{loading:"Saving",success:"Rating saved",error:"Could not save rating"})}>{stars}★</button>)}</div>}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      {order.tracking && <span>Tracking · {order.tracking} </span>}
                      Stage {stepIndex + 1} of {ORDER_STATUS_STEPS.length}: {getStatusText(order.status)}
                    </span>
                    <span className="tabular-nums">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        order.status === 'Delivered' ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

