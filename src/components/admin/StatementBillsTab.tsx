import React, { useState, useMemo } from 'react';
import { StatementBill } from '../../types';
import {
  STATEMENT_BILLS,
  STATEMENT_PERIOD_SEPT_OCT_2026,
  STATEMENT_PERIOD_AUG_SEPT_2026,
  getStatementBillsByPeriod,
  getStatementBillsStats
} from '../../data/statementBillsData';
import {
  generateStatementBillPDF,
  generateCombinedStatementBillsPDF
} from '../../lib/statementBillPdf';
import { BOTTLES_PER_BOX } from '../../lib/statementPricing';
import {
  FileText, Download, Search, Eye, X, CheckCircle2,
  Receipt, Box, ArrowUpDown, ChevronLeft, ChevronRight,
  ShieldCheck, AlertCircle, Layers, Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';

interface StatementBillsTabProps {
  language: 'en' | 'kn';
}

type PeriodFilter = 'sept_oct' | 'aug_sept' | 'all';

export const StatementBillsTab: React.FC<StatementBillsTabProps> = ({ language }) => {
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('sept_oct');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_asc' | 'date_desc' | 'amt_asc' | 'amt_desc' | 'name'>('date_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [previewBill, setPreviewBill] = useState<StatementBill | null>(null);
  const [downloadingCombined, setDownloadingCombined] = useState(false);

  const septOctCount = useMemo(
    () => getStatementBillsByPeriod(STATEMENT_PERIOD_SEPT_OCT_2026).length,
    []
  );
  const augSeptCount = useMemo(
    () => getStatementBillsByPeriod(STATEMENT_PERIOD_AUG_SEPT_2026).length,
    []
  );

  // Bills for the active statement period
  const periodBills = useMemo(() => {
    if (periodFilter === 'sept_oct') {
      return getStatementBillsByPeriod(STATEMENT_PERIOD_SEPT_OCT_2026);
    }
    if (periodFilter === 'aug_sept') {
      return getStatementBillsByPeriod(STATEMENT_PERIOD_AUG_SEPT_2026);
    }
    return STATEMENT_BILLS;
  }, [periodFilter]);

  const stats = useMemo(() => getStatementBillsStats(periodBills), [periodBills]);

  // Distinct dates list for the active period
  const availableDates = useMemo(() => {
    return Array.from(new Set(periodBills.map((b) => b.date)));
  }, [periodBills]);

  const dateCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of periodBills) {
      map[b.date] = (map[b.date] || 0) + 1;
    }
    return map;
  }, [periodBills]);

  // Filtered & Sorted bills
  const filteredBills = useMemo(() => {
    const list = periodBills.filter((bill) => {
      const matchDate = selectedDate === 'all' || bill.date === selectedDate;
      if (!matchDate) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        bill.customerName.toLowerCase().includes(q) ||
        bill.invoiceNumber.toLowerCase().includes(q) ||
        bill.amount.toFixed(2).includes(q) ||
        bill.boxes.toString().includes(q) ||
        bill.date.includes(q)
      );
    });

    const parseD = (d: string) => d.split('-').reverse().join('-');

    list.sort((a, b) => {
      if (sortBy === 'amt_desc') return b.amount - a.amount;
      if (sortBy === 'amt_asc') return a.amount - b.amount;
      if (sortBy === 'name') return a.customerName.localeCompare(b.customerName);
      if (sortBy === 'date_desc') {
        const cmp = parseD(b.date).localeCompare(parseD(a.date));
        return cmp !== 0 ? cmp : b.invoiceNumber.localeCompare(a.invoiceNumber);
      }
      const cmp = parseD(a.date).localeCompare(parseD(b.date));
      return cmp !== 0 ? cmp : a.invoiceNumber.localeCompare(b.invoiceNumber);
    });

    return list;
  }, [periodBills, searchQuery, selectedDate, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredBills.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedBills = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredBills.slice(start, start + pageSize);
  }, [filteredBills, safeCurrentPage, pageSize]);

  const handlePeriodSwitch = (nextPeriod: PeriodFilter) => {
    setPeriodFilter(nextPeriod);
    setSelectedDate('all');
    setCurrentPage(1);
  };

  const handleDownloadSingle = (bill: StatementBill) => {
    try {
      generateStatementBillPDF(bill);
      toast.success(
        language === 'en'
          ? `Bill #${bill.invoiceNumber} downloaded!`
          : `ಬಿಲ್ #${bill.invoiceNumber} ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!`
      );
    } catch (err) {
      console.error('Error generating statement bill PDF:', err);
      toast.error('Failed to generate PDF');
    }
  };

  const handleDownloadCombined = (billsToDownload: StatementBill[], label: string) => {
    if (billsToDownload.length === 0 || downloadingCombined) return;
    setDownloadingCombined(true);
    toast.loading(`Generating combined PDF (${billsToDownload.length} bills)...`, { id: 'combined-dl' });

    // Defer slightly so toast renders before synchronous jsPDF work
    setTimeout(() => {
      try {
        generateCombinedStatementBillsPDF(billsToDownload, label);
        toast.success(`Downloaded combined PDF with ${billsToDownload.length} bills!`, {
          id: 'combined-dl'
        });
      } catch (err) {
        console.error('Error generating combined bills PDF:', err);
        toast.error('Failed to generate combined PDF', { id: 'combined-dl' });
      } finally {
        setDownloadingCombined(false);
      }
    }, 60);
  };

  return (
    <div className="space-y-6" id="statement-bills-tab-root">
      {/* 0. STATEMENT PERIOD SELECTOR & TARIFF REFERENCE */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-blue-600" />
              <span>Statement Credit Bills</span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Credited Only
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every credited transaction automatically billed with exact statement amount &amp; zero personal contact details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePeriodSwitch('sept_oct')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                periodFilter === 'sept_oct'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              03 Sept – 30 Oct 2026 ({septOctCount})
            </button>
            <button
              type="button"
              onClick={() => handlePeriodSwitch('aug_sept')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                periodFilter === 'aug_sept'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              27 Aug – 02 Sept 2026 ({augSeptCount})
            </button>
            <button
              type="button"
              onClick={() => handlePeriodSwitch('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                periodFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              All Statements ({STATEMENT_BILLS.length})
            </button>
          </div>
        </div>

        {/* Box Tariff Reference Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 text-[11px]">
          <span className="font-extrabold text-slate-500 uppercase tracking-wider mr-1">Box Tariff Slab:</span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-bold text-slate-700">1 Box = ₹99.99</span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-bold text-slate-700">2 Boxes = ₹199.99</span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-bold text-slate-700">3 Boxes = ₹299.99</span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-bold text-slate-700">5 Boxes = ₹499.99</span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-bold text-slate-700">10 Boxes = ₹999.99</span>
          <span className="text-slate-400 font-medium ml-auto">
            Period: <strong className="text-slate-600">{stats.dateRange}</strong>
          </span>
        </div>
      </div>

      {/* 1. TOP METRICS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Statement Bills</p>
              <p className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">{stats.totalBills}</p>
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-medium">100% Credited Transactions</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Credited</p>
              <p className="text-lg sm:text-2xl font-black text-emerald-600 tabular-nums">
                ₹{stats.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <p className="text-[10px] text-emerald-700/80 mt-2 font-medium">Exact PDF Credited Total</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Water Bottle Boxes</p>
              <p className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">
                {stats.totalBoxes.toLocaleString('en-IN')} Boxes
              </p>
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-medium">
            {(stats.totalBoxes * BOTTLES_PER_BOX).toLocaleString('en-IN')} Bottles (12/Box)
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Privacy Standard</p>
              <p className="text-base sm:text-lg font-black text-slate-900">Protected</p>
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-medium">Zero Phone / Gmail on Bills</p>
        </div>
      </div>

      {/* 2. SEARCH, FILTER & ACTION BAR */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by customer name, invoice #, amount, or box count..."
              className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort & Download Combined PDFs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-hidden cursor-pointer"
              >
                <option value="date_asc">Date: Chronological</option>
                <option value="date_desc">Date: Latest First</option>
                <option value="amt_desc">Amount: Highest First</option>
                <option value="amt_asc">Amount: Lowest First</option>
                <option value="name">Customer Name: A-Z</option>
              </select>
            </div>

            {/* Download Current Page Combined PDF */}
            <button
              type="button"
              onClick={() => handleDownloadCombined(paginatedBills, `MM_Bills_Page${safeCurrentPage}`)}
              disabled={downloadingCombined || paginatedBills.length === 0}
              className="bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs flex items-center gap-1.5 transition-all shrink-0 cursor-pointer active:scale-95"
              title="Download all bills on this page combined into a single PDF"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Page PDF ({paginatedBills.length})</span>
            </button>

            {/* Download ALL Filtered Bills Combined PDF */}
            <button
              type="button"
              onClick={() => handleDownloadCombined(filteredBills, 'MM_Solutions_All_Credited_Bills')}
              disabled={downloadingCombined || filteredBills.length === 0}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs flex items-center gap-1.5 transition-all shrink-0 cursor-pointer active:scale-95"
              title="Download all filtered bills combined into a single multi-page PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download All ({filteredBills.length}) PDF</span>
            </button>
          </div>
        </div>

        {/* Date Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">Filter Date:</span>
          <button
            type="button"
            onClick={() => { setSelectedDate('all'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
              selectedDate === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            All Dates ({periodBills.length})
          </button>
          {availableDates.map((date) => {
            const count = dateCounts[date] || 0;
            const isSelected = selectedDate === date;
            return (
              <button
                key={date}
                type="button"
                onClick={() => { setSelectedDate(date); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {date} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. STATEMENT BILLS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Statement Invoices &amp; Cash Bills</h3>
            <p className="text-xs text-slate-500">
              Showing {filteredBills.length} of {periodBills.length} credited transaction bills
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="text-xs font-bold border border-slate-200 rounded-lg px-2 py-1 bg-slate-50 cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={Math.max(100, filteredBills.length)}>All ({filteredBills.length})</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/60 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Water Bottle Boxes</th>
                <th className="py-3 px-4">Credited Amount</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedBills.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No statement bills matching your search filters.
                  </td>
                </tr>
              ) : (
                paginatedBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                      {bill.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600 whitespace-nowrap">
                      {bill.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {bill.customerName}
                      </div>
                      <div className="text-[10px] text-slate-400">{bill.itemDescription}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/60 font-black text-[11px]">
                        <Box className="w-3 h-3 text-amber-600" />
                        {bill.boxes} Box{bill.boxes > 1 ? 'es' : ''}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono font-black text-slate-900 text-sm">
                        ₹{bill.amount.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Credited (UPI)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewBill(bill)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all cursor-pointer"
                          title="Preview Bill on Screen"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingle(bill)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-2xs active:scale-95"
                          title="Download Official Bill PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
            <div>
              Page <strong>{safeCurrentPage}</strong> of <strong>{totalPages}</strong> ({filteredBills.length} total bills)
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

      {/* 4. BILL PREVIEW MODAL */}
      {previewBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <div>
                  <h4 className="font-extrabold text-sm sm:text-base">Tax Invoice Preview</h4>
                  <p className="text-[11px] text-slate-400">{previewBill.invoiceNumber}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(previewBill)}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBill(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Bill Paper Visualizer (Zero phone numbers / Zero emails) */}
            <div className="p-6 space-y-5 text-xs bg-slate-50/50">
              {/* Top Banner */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-black tracking-tight text-white">MM SOLUTIONS</h3>
                  <p className="text-amber-400 text-[10px] font-semibold mt-0.5">
                    PREMIUM PACKAGED DRINKING WATER &amp; BOTTLING
                  </p>
                  <p className="text-slate-400 text-[9px] mt-1">
                    FSSAI Lic. No: 11223306000035  •  BIS / ISI: IS 14543
                  </p>
                </div>
                <div className="text-right">
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                    Original Cash Bill
                  </span>
                  <p className="text-xs font-bold text-slate-200 mt-2">TAX INVOICE</p>
                </div>
              </div>

              {/* Supplier Info */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-0.5">
                <p className="font-bold text-slate-900">Supplier: Veerabhadreshwar Beverages (Mkt by MM Solutions)</p>
                <p>Address: Chintaki, Tq Aurad, Dist Bidar, Karnataka - 585417</p>
                <p className="text-slate-400 text-[10px]">HSN / SAC: 22019090  •  Place of Supply: Bidar, Karnataka</p>
              </div>

              {/* Customer & Invoice 2-Col Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">BILLED TO (CUSTOMER)</p>
                  <p className="text-sm font-black text-slate-900 break-words">{previewBill.customerName}</p>
                  <p className="text-[11px] text-slate-500">Commercial Supply Account</p>
                  <p className="text-[10px] text-emerald-600 font-semibold">✓ Verified Credited Delivery</p>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1 sm:text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">INVOICE DETAILS</p>
                  <p className="text-xs font-mono font-bold text-slate-900">{previewBill.invoiceNumber}</p>
                  <p className="text-xs text-slate-600">Date: <strong>{previewBill.date}</strong></p>
                  <p className="text-[11px] text-emerald-600 font-bold">PAID VIA UPI (CREDITED)</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 text-[10px] font-black text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Item Description</th>
                      <th className="py-2.5 px-3 text-center">HSN</th>
                      <th className="py-2.5 px-3 text-center">Qty (Boxes)</th>
                      <th className="py-2.5 px-3 text-right">Rate</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    <tr>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">Packaged Drinking Water Bottles</p>
                        <p className="text-[10px] text-slate-400">
                          {previewBill.boxes} Box{previewBill.boxes > 1 ? 'es' : ''} ({previewBill.boxes * BOTTLES_PER_BOX} Bottles) • IS 14543 Certified
                        </p>
                      </td>
                      <td className="py-3 px-3 text-center text-slate-600">22019090</td>
                      <td className="py-3 px-3 text-center font-bold text-slate-900">
                        {previewBill.boxes} Box{previewBill.boxes > 1 ? 'es' : ''}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        ₹{(previewBill.amount / previewBill.boxes).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-black text-slate-900">
                        ₹{previewBill.amount.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Total & Summary Box */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Payment Status</p>
                  <p className="text-emerald-400 font-bold text-xs mt-0.5">100% Credited &amp; Settled</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Amount Paid</p>
                  <p className="text-2xl font-black text-amber-400">₹{previewBill.amount.toFixed(2)}</p>
                </div>
              </div>

              {/* Privacy Notice Reminder */}
              <div className="p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl text-[10px] text-blue-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Confidential bill format strictly generated without personal phone numbers or Gmail identifiers.</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-100 px-6 py-3.5 flex items-center justify-end gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setPreviewBill(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSingle(previewBill)}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Bill PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
