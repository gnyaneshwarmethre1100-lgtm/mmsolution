import {db as trackingDb} from "../../lib/firebase"
import {doc as trackingRef,updateDoc as saveTracking} from "firebase/firestore"
import notifyTracking from "react-hot-toast"
import React, { useState, useMemo, Fragment } from 'react';
import { Order } from '../../types';
import {
  PackageSearch, Activity, Users, Search, ChevronDown, ChevronUp,
  ChevronLeft, ChevronRight, FileDown, Building2, MapPin, Layers,
  Info, Calendar, FileText, ShieldCheck, Receipt
} from 'lucide-react';
import { generateQuotePDF } from '../../lib/pdfGenerator';
import { generateStatementBillPDF } from '../../lib/statementBillPdf';
import { STATEMENT_BILLS } from '../../data/statementBillsData';
import toast from 'react-hot-toast';

interface OrderTableProps {
  orders: Order[];
  language: 'en' | 'kn';
  user: any;
  updateStatus: (orderId: string, newStatus: string) => Promise<void>;
  orderSearchQuery: string;
  setOrderSearchQuery: (query: string) => void;
  orderStatusFilter: string;
  setOrderStatusFilter: (filter: string) => void;
  viewingLogs: boolean;
  setViewingLogs: (val: boolean) => void;
  logs: any[];
}

export const OrderTable: React.FC<OrderTableProps> = ({
  orders,
  language,
  user,
  updateStatus,
  orderSearchQuery,
  setOrderSearchQuery,
  orderStatusFilter,
  setOrderStatusFilter,
  viewingLogs,
  setViewingLogs,
  logs,
}) => {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'website' | 'statement'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const t = {
    en: {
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
      pincode: 'Pincode'
    },
    kn: {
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
      pincode: 'ಪಿನ್‌ಕೋಡ್'
    }
  }[language];

  const activeOrders = orders.filter(o => o.status !== 'Delivered');

  const totalRevenue = orders.reduce((sum, o) => {
    const qty = Number(o.items?.[0]?.quantity || (o as any).quantity || 12);
    const boxes = Number(o.boxes || o.items?.[0]?.boxes || Math.max(1, Math.round(qty / 12)));
    const amt = Number(o.total_amount || (o as any).totalAmount || ((boxes * 100) - 0.01));
    return sum + (isNaN(amt) ? 0 : amt);
  }, 0);

  const totalBoxesSold = orders.reduce((sum, o) => {
    const qty = Number(o.items?.[0]?.quantity || (o as any).quantity || 12);
    const boxes = Number(o.boxes || o.items?.[0]?.boxes || Math.max(1, Math.round(qty / 12)));
    return sum + (isNaN(boxes) ? 1 : boxes);
  }, 0);

  const websiteOrdersCount = useMemo(
    () => orders.filter((o) => !o.id.startsWith('stmt_bill_')).length,
    [orders]
  );
  const statementOrdersCount = useMemo(
    () => orders.filter((o) => o.id.startsWith('stmt_bill_')).length,
    [orders]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const isStmt = o.id.startsWith('stmt_bill_');
      if (sourceFilter === 'website' && isStmt) return false;
      if (sourceFilter === 'statement' && !isStmt) return false;

      const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      if (!orderSearchQuery.trim()) return matchesStatus;
      const q = orderSearchQuery.toLowerCase();
      const orderIdMatch = o.order_id?.toLowerCase().includes(q) || o.id?.toLowerCase().includes(q);
      const restMatch = o.customer_details?.restaurant_name?.toLowerCase().includes(q);
      const nameMatch = o.customer_details?.name?.toLowerCase().includes(q);
      const phoneMatch = !isStmt && o.customer_details?.phone?.includes(q);
      const emailMatch = !isStmt && o.customer_details?.email?.toLowerCase().includes(q);
      const amtMatch = o.total_amount !== undefined && String(o.total_amount).includes(q);
      return matchesStatus && (orderIdMatch || restMatch || nameMatch || phoneMatch || emailMatch || amtMatch);
    });
  }, [orders, sourceFilter, orderStatusFilter, orderSearchQuery]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, safeCurrentPage, pageSize]);

  const handleExportCSV = () => {
    try {
      const headers = ['Order ID', 'Date Required', 'Status', 'Restaurant Name', 'Customer Name', 'Phone', 'Email', 'Bottle Size', 'Boxes', 'Bottles', 'Total Amount (INR)', 'Pincode', 'Address'];
      const rows = filteredOrders.map(o => {
        const qty = Number(o.items?.[0]?.quantity || (o as any).quantity || 12);
        const boxes = Number(o.boxes || o.items?.[0]?.boxes || Math.max(1, Math.round(qty / 12)));
        const amt = Number(o.total_amount || (o as any).totalAmount || ((boxes * 100) - 0.01)).toFixed(2);
        const size = o.items?.[0]?.bottle_size || (o as any).bottle_size || '500ml';
        const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        return [
          esc(o.order_id || o.id),
          esc(o.required_date || ''),
          esc(o.status || 'Pending'),
          esc(o.customer_details?.restaurant_name || ''),
          esc(o.customer_details?.name || ''),
          esc(o.customer_details?.phone || ''),
          esc(o.customer_details?.email || ''),
          esc(size),
          esc(boxes),
          esc(qty),
          esc(amt),
          esc(o.customer_details?.pincode || ''),
          esc(o.customer_details?.address || '')
        ].join(',');
      });
      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mm_solution_orders_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${filteredOrders.length} orders to CSV!`);
    } catch (err) {
      console.error('CSV export error:', err);
      toast.error('Failed to export CSV.');
    }
  };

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

  const handleDownloadAdminQuote = (order: Order) => {
    try {
      if (order.id.startsWith('stmt_bill_')) {
        const bill = STATEMENT_BILLS.find(b => b.id === order.id);
        if (bill) {
          generateStatementBillPDF(bill);
          toast.success(
            language === 'en' 
              ? `Statement Tax Invoice #${bill.invoiceNumber} downloaded!` 
              : `ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಬಿಲ್ #${bill.invoiceNumber} ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!`
          );
          return;
        }
      }

      const orderQuantity = order.items?.[0]?.quantity || (order as any).quantity || 12;
      const orderBoxes = (order as any).boxes || order.items?.[0]?.boxes || Math.max(1, Math.round(orderQuantity / 12));
      const orderTotalAmount = (order as any).total_amount || (order as any).totalAmount;

      generateQuotePDF({
        orderId: order.order_id,
        customerName: order.customer_details?.name || 'Customer',
        customerPhone: order.customer_details?.phone || '',
        customerEmail: order.customer_details?.email || undefined,
        restaurantName: order.customer_details?.restaurant_name || 'My Business',
        deliveryAddress: order.customer_details?.address || '',
        pincode: order.customer_details?.pincode || '',
        bottleSize: order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml',
        quantity: orderQuantity,
        boxes: orderBoxes,
        ratePerBox: 99.99,
        totalAmount: orderTotalAmount,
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

  return (
    <>
      {/* Metrics - 4 Column Dense Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 mb-4 sm:mb-8" id="admin-orders-metrics">
        <div className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
            <PackageSearch className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">{t.activeOrders}</p>
            <p className="text-lg sm:text-2xl font-black text-slate-900 tabular-nums">{activeOrders.length}</p>
          </div>
        </div>

        <div className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">{t.lifetimeOrders}</p>
            <p className="text-lg sm:text-2xl font-black text-slate-900 tabular-nums">{orders.length}</p>
          </div>
        </div>

        <div className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">Total Revenue</p>
            <p className="text-base sm:text-xl font-black text-emerald-700 tabular-nums">
              ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        <div className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xs sm:shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-amber-50 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">Total Volume</p>
            <p className="text-base sm:text-xl font-black text-slate-900 tabular-nums">{totalBoxesSold} Boxes</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in" id="admin-orders-container">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/20 flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-slate-900">{t.management}</h2>
            <span className="text-[10px] bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider tabular-nums">
              {orders.length} Total
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportCSV}
              className="text-xs font-bold px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <FileDown className="w-3.5 h-3.5" /> Export CSV
            </button>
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
        <div className="p-4 sm:p-6 border-b border-slate-100 bg-slate-50/40 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => {
                  setOrderSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={language === 'en' ? "Search orders by ID, customer name, amount..." : "ಆರ್ಡರ್ ID, ಹೆಸರು, ಮೊತ್ತದ ಮೂಲಕ ಹುಡುಕಿ..."}
                className="w-full pl-10 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-blue-500 outline-none"
              />
              {orderSearchQuery && (
                <button
                  type="button"
                  onClick={() => { setOrderSearchQuery(''); setCurrentPage(1); }}
                  className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
              <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Filter Status:</span>
              <select
                value={orderStatusFilter}
                onChange={(e) => { setOrderStatusFilter(e.target.value); setCurrentPage(1); }}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="all">All Statuses ({orders.length})</option>
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Label-Approval-Pending">Label Approval Pending</option>
                <option value="Printing">Printing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
              </select>

              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                title="Orders per page"
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
                <option value={Math.max(100, filteredOrders.length)}>All ({filteredOrders.length})</option>
              </select>
            </div>
          </div>

          {/* Order Source Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => { setSourceFilter('all'); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                sourceFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => { setSourceFilter('statement'); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                sourceFilter === 'statement'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Statement Bill Orders ({statementOrdersCount})</span>
            </button>
            <button
              type="button"
              onClick={() => { setSourceFilter('website'); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                sourceFilter === 'website'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Website Orders ({websiteOrdersCount})
            </button>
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
          {paginatedOrders.map((order, oIdx) => {
            const isExpanded = expandedOrderId === order.id;
            const isStatementOrder = order.id.startsWith('stmt_bill_');
            const labelDetails = (order as any).label_details;
            const statusColor = order.status === 'Delivered' ? 'bg-green-100 text-green-700' :
                                order.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                                'bg-blue-100 text-blue-700';

            return (
              <div key={`order-card-${order.id || oIdx}-${oIdx}`} className="p-4 space-y-4 hover:bg-slate-50/30 transition-colors">
                {/* Header Row */}
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                      {isStatementOrder ? 'STATEMENT BILL ORDER' : 'ORDER ID'}
                    </span>
                    <span className="font-extrabold text-slate-900 text-base">#{order.order_id}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadAdminQuote(order)}
                      className={`p-2 rounded-xl text-white transition-all shadow-xs active:scale-95 cursor-pointer ${
                        isStatementOrder ? 'bg-blue-600 hover:bg-blue-700' : 'bg-amber-500 hover:bg-amber-600'
                      }`}
                      title={isStatementOrder ? 'Download Statement Bill PDF' : 'Download Quote PDF'}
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
                      {isStatementOrder ? (
                        <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Credited UPI Bill • No Contact Details</span>
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 font-semibold">
                          {order.customer_details?.name || 'Customer'}
                          {order.customer_details?.phone ? ` • ${order.customer_details.phone}` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Specs Summary Grid */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50/50 p-3 rounded-xl border border-slate-100/60">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Quantity & Packaging</span>
                    <span className="text-xs font-bold text-slate-800 block">
                      {(order.items?.[0]?.quantity || (order as any).quantity || 12)}x {(order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml')}
                    </span>
                    {((order as any).boxes || order.items?.[0]?.boxes) && (
                      <span className="text-[10px] text-slate-600 font-semibold block">
                        {(order as any).boxes || order.items?.[0]?.boxes} Box{((order as any).boxes || order.items?.[0]?.boxes) > 1 ? 'es' : ''}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Amount & Brand</span>
                    <span className="text-xs font-extrabold text-emerald-700 block">
                      {order.total_amount ? `₹${typeof order.total_amount === 'number' ? order.total_amount.toFixed(2) : order.total_amount}` : '₹99.99'}
                    </span>
                    <span className="text-[10px] font-bold text-blue-600 block truncate">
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
                    className="flex-1 max-w-[150px] bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs outline-none focus:border-blue-500 font-extrabold text-slate-800 cursor-pointer"
                  >
                    <option value="Pending">{t.pending}</option>
                    <option value="Processing">{t.processing}</option>
                    <option value="Label-Approval-Pending">{t.approvalPending}</option>
                    <option value="Printing">{t.printing}</option>
                    <option value="Shipped">{t.shipped}</option>
                    <option value="Delivered">{t.delivered}</option>
                  </select>
                  {!isStatementOrder && <Tracking order={order}/>}
                </div>

                {/* Collapsible Mobile Spec Drawer */}
                {isExpanded && (
                  isStatementOrder ? (
                    <div className="bg-slate-50/40 p-4 rounded-xl border border-slate-100 space-y-3 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="font-extrabold text-[11px] text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Receipt className="w-4 h-4 text-blue-600" />
                          Statement Credited Bill
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownloadAdminQuote(order)}
                          className="px-3 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Bill PDF
                        </button>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-1">
                        <p><strong className="text-slate-400">Customer:</strong> {order.customer_details?.name}</p>
                        <p><strong className="text-slate-400">Invoice Date:</strong> {order.required_date}</p>
                        <p><strong className="text-slate-400">Boxes:</strong> {(order as any).boxes || order.items?.[0]?.boxes || 1} Box{((order as any).boxes || 1) > 1 ? 'es' : ''}</p>
                        <p><strong className="text-slate-400">Credited Amount:</strong> ₹{Number(order.total_amount).toFixed(2)}</p>
                      </div>
                      <div className="bg-blue-50/70 text-blue-800 border border-blue-100 p-2.5 rounded-xl text-[10px] font-semibold flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Privacy-protected bill: No phone numbers or Gmail identifiers stored or displayed.</span>
                      </div>
                    </div>
                  ) : (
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
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-50 pb-1">Regulatory &amp; Volume</p>
                          <p><strong className="text-slate-400">{t.fssai}:</strong> {labelDetails?.fssai || '-'}</p>
                          <p><strong className="text-slate-400">{t.gstin}:</strong> {labelDetails?.gstin || '-'}</p>
                          <p><strong className="text-slate-400">{t.consumption}:</strong> {labelDetails?.dailyUsage || '-'}</p>
                        </div>
                      </div>
                    </div>
                  )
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
              {paginatedOrders.map((order, oIdx) => {
                const isExpanded = expandedOrderId === order.id;
                const isStatementOrder = order.id.startsWith('stmt_bill_');
                const labelDetails = (order as any).label_details;
                
                return (
                  <Fragment key={`order-d-${order.id || oIdx}-${oIdx}`}>
                    <tr className="hover:bg-slate-50 transition-colors">
                       <td className="px-6 py-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <button 
                            type="button"
                            onClick={() => toggleExpand(order.id)}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                            title={isExpanded ? t.hideDetails : t.viewDetails}
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <div>
                            <span className="font-mono text-xs font-bold">{order.order_id}</span>
                            {isStatementOrder && (
                              <span className="block text-[9px] font-extrabold text-emerald-700 uppercase tracking-wider">
                                Statement Bill
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{order.customer_details?.restaurant_name}</p>
                        {isStatementOrder ? (
                          <p className="text-[11px] text-slate-400">Commercial Supply • Credited UPI</p>
                        ) : (
                          order.customer_details?.phone && (
                            <p className="text-xs text-slate-500">{order.customer_details.phone}</p>
                          )
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-slate-900">
                            {(order.items?.[0]?.quantity || (order as any).quantity || 12)}x {(order.items?.[0]?.bottle_size || (order as any).bottle_size || '500ml')}
                          </p>
                          {((order as any).boxes || order.items?.[0]?.boxes) && (
                            <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-bold">
                              {(order as any).boxes || order.items?.[0]?.boxes} Box{((order as any).boxes || order.items?.[0]?.boxes) > 1 ? 'es' : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="text-xs text-blue-600 font-semibold">{t.brand}: {(order as any).branding?.type}</span>
                          {order.total_amount !== undefined && (
                            <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100/80">
                              ₹{typeof order.total_amount === 'number' ? order.total_amount.toFixed(2) : order.total_amount}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-800 whitespace-nowrap">{order.required_date}</td>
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
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownloadAdminQuote(order)}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                              isStatementOrder
                                ? 'bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white'
                                : 'bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white'
                            }`}
                            title={isStatementOrder ? 'Download Statement Bill PDF' : 'Download Quote PDF'}
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                          <select 
                            value={order.status} 
                            onChange={(e) => updateStatus(order.id, e.target.value)}
                            className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:border-blue-500 font-semibold text-slate-800 cursor-pointer"
                          >
                            <option value="Pending">{t.pending}</option>
                            <option value="Processing">{t.processing}</option>
                            <option value="Label-Approval-Pending">{t.approvalPending}</option>
                            <option value="Printing">{t.printing}</option>
                            <option value="Shipped">{t.shipped}</option>
                            <option value="Delivered">{t.delivered}</option>
                          </select>
                  {!isStatementOrder && <Tracking order={order}/>}
                        </div>
                      </td>
                    </tr>
                    
                    {/* Collapsible Details Drawer */}
                    {isExpanded && (
                      <tr key={`order-d-exp-${order.id || oIdx}-${oIdx}`} className="bg-slate-50/50">
                        <td colSpan={6} className="p-6 border-t border-b border-slate-100">
                          {isStatementOrder ? (
                            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
                              <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-3">
                                  <Receipt className="w-5 h-5 text-blue-600" />
                                  <div>
                                    <h3 className="font-extrabold text-sm text-slate-950 uppercase tracking-wider">
                                      Credited Statement Tax Invoice Order
                                    </h3>
                                    <p className="text-[11px] text-slate-500">
                                      Reconciled directly from credited statement transaction
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadAdminQuote(order)}
                                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer"
                                >
                                  <FileDown className="w-4 h-4" />
                                  <span>Download Bill PDF</span>
                                </button>
                              </div>

                              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                                <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-100 space-y-1.5">
                                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Billed Customer</p>
                                  <p className="font-extrabold text-slate-900 text-sm">{order.customer_details?.name}</p>
                                  <p className="text-slate-500">Commercial Supply Account</p>
                                </div>
                                <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-100 space-y-1.5">
                                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Packaging &amp; Quantity</p>
                                  <p className="font-extrabold text-slate-900">
                                    {(order as any).boxes || order.items?.[0]?.boxes || 1} Box{((order as any).boxes || 1) > 1 ? 'es' : ''} ({order.items?.[0]?.quantity || 12} Bottles × 500ml)
                                  </p>
                                  <p className="text-slate-500">Tariff: ₹99.99 / Box slab</p>
                                </div>
                                <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 space-y-1.5">
                                  <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Credited Settlement</p>
                                  <p className="font-black text-emerald-700 text-base">₹{Number(order.total_amount).toFixed(2)}</p>
                                  <p className="text-emerald-700/80 font-semibold">Paid via UPI • {order.required_date}</p>
                                </div>
                              </div>

                              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] text-blue-800 flex items-center gap-2 font-medium">
                                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                <span>Privacy Standard Enforced: No phone numbers, Gmail addresses, or personal contact identifiers are included on statement bills or PDFs.</span>
                              </div>
                            </div>
                          ) : (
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
                                    <p><strong className="text-slate-500">Email:</strong> {order.customer_details?.email || '-'}</p>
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
                                    Regulatory &amp; Usage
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
                          )}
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

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
            <div>
              Page <strong>{safeCurrentPage}</strong> of <strong>{totalPages}</strong> ({filteredOrders.length} orders)
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = i + 1;
                if (totalPages > 5 && safeCurrentPage > 3) {
                  pageNum = Math.min(totalPages - 4 + i, Math.max(1, safeCurrentPage - 2 + i));
                }
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      safeCurrentPage === pageNum
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

function Tracking({order}:{order:Order}) {
  function edit(){
    const tracking = window.prompt("Carrier and tracking number",order.tracking || "");
    if(tracking===null) return;
    if(tracking.length>150) return notifyTracking.error("Use 150 characters or fewer");
    notifyTracking.promise(saveTracking(trackingRef(trackingDb,"orders",order.id),{tracking}),{
      loading:"Saving",success:"Tracking saved",error:"Could not save tracking"
    });
  }
  return <button onClick={edit}>Tracking</button>
}
