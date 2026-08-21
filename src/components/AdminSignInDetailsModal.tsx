import React, { useState, useMemo } from 'react';
import { 
  X, Search, Copy, Check, Eye, EyeOff, Mail, Phone, Lock, 
  Key, Download, Users, LogIn, UserPlus, Activity, Clock, 
  Share2, Shield, MessageSquare, ArrowUpRight, CheckCircle2, UserCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface AdminSignInDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  authRecords: any[];
  sessions: any[];
  registeredUsers?: any[];
  initialFilter?: 'signin' | 'signup' | 'all' | 'active';
  language?: 'en' | 'kn';
}

export interface ConsolidatedSignInUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  action: 'login' | 'signup';
  timestamp: string;
  status: 'Active' | 'Logged Out';
  timeSpent: number;
  sharedLinksCount: number;
  lastActiveTime?: string;
  loginTime?: string;
  logoutTime?: string;
}

export function AdminSignInDetailsModal({
  isOpen,
  onClose,
  authRecords,
  sessions,
  registeredUsers = [],
  initialFilter = 'signin',
  language = 'en'
}: AdminSignInDetailsModalProps) {
  const [activeFilter, setActiveFilter] = useState<'signin' | 'signup' | 'all' | 'active'>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [revealedPasswords, setRevealedPasswords] = useState<{ [id: string]: boolean }>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [allPasswordsRevealed, setAllPasswordsRevealed] = useState(false);

  // Sync initial filter when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setActiveFilter(initialFilter);
      setSearchQuery('');
    }
  }, [isOpen, initialFilter]);

  // Consolidate records from authRecords, sessions, and registeredUsers
  const consolidatedList: ConsolidatedSignInUser[] = useMemo(() => {
    const list: ConsolidatedSignInUser[] = [];
    const currentSessionId = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('mm_tracker_session_id') : null;

    // Helper map for fast session lookup
    const sessionMapByEmail = new Map<string, any>();
    const sessionMapByPhone = new Map<string, any>();
    const sessionMapById = new Map<string, any>();

    sessions.forEach(s => {
      if (s.id) sessionMapById.set(s.id, s);
      if (s.email) sessionMapByEmail.set(s.email.toLowerCase(), s);
      if (s.phone) sessionMapByPhone.set(s.phone.replace(/\D/g, ''), s);
    });

    const userMapByEmail = new Map<string, any>();
    const userMapByPhone = new Map<string, any>();
    registeredUsers.forEach(u => {
      if (u.email) userMapByEmail.set(u.email.toLowerCase(), u);
      if (u.phone) userMapByPhone.set(u.phone.replace(/\D/g, ''), u);
    });

    // 1. Process all auth records
    authRecords.forEach((rec, idx) => {
      const emailKey = (rec.email || '').toLowerCase();
      const phoneKey = (rec.phone || '').replace(/\D/g, '');
      const matchedSession = (rec.sessionId && sessionMapById.get(rec.sessionId)) || 
                             sessionMapByEmail.get(emailKey) || 
                             sessionMapByPhone.get(phoneKey);
      const matchedUser = userMapByEmail.get(emailKey) || userMapByPhone.get(phoneKey);

      const name = rec.name || matchedSession?.name || matchedUser?.name || 'Customer';
      const email = rec.email || matchedSession?.email || matchedUser?.email || 'N/A';
      const phone = rec.phone || matchedSession?.phone || matchedUser?.phone || 'N/A';
      const password = rec.password && rec.password !== 'N/A' 
        ? rec.password 
        : (matchedSession?.password && matchedSession.password !== 'N/A' 
            ? matchedSession.password 
            : (matchedUser?.password || 'N/A'));

      const isCurrentSession = rec.sessionId === currentSessionId || matchedSession?.id === currentSessionId;
      const status = isCurrentSession || matchedSession?.status === 'Active' ? 'Active' : 'Logged Out';
      const timeSpent = matchedSession?.timeSpent || 0;
      const sharedLinksCount = matchedSession?.sharedLinks?.length || 0;
      const action = rec.action === 'signup' ? 'signup' : 'login';

      list.push({
        id: rec.id || `auth-${idx}-${Date.now()}`,
        name,
        email,
        phone,
        password,
        action,
        timestamp: rec.timestamp || matchedSession?.loginTime || new Date().toISOString(),
        status,
        timeSpent,
        sharedLinksCount,
        lastActiveTime: matchedSession?.lastActiveTime,
        loginTime: matchedSession?.loginTime,
        logoutTime: matchedSession?.logoutTime
      });
    });

    // 2. Process sessions that might not have a corresponding authRecord
    const existingEmails = new Set(list.map(i => i.email.toLowerCase()).filter(e => e && e !== 'n/a'));
    const existingPhones = new Set(list.map(i => i.phone.replace(/\D/g, '')).filter(p => p && p !== 'n/a'));

    sessions.forEach((s, idx) => {
      const emailKey = (s.email || '').toLowerCase();
      const phoneKey = (s.phone || '').replace(/\D/g, '');

      const alreadyIncluded = (emailKey && existingEmails.has(emailKey)) || 
                              (phoneKey && existingPhones.has(phoneKey));

      if (!alreadyIncluded && (s.name || (s.email && s.email !== 'N/A') || (s.phone && s.phone !== 'N/A'))) {
        const matchedUser = userMapByEmail.get(emailKey) || userMapByPhone.get(phoneKey);
        const name = s.name || matchedUser?.name || 'Customer';
        const email = s.email || matchedUser?.email || 'N/A';
        const phone = s.phone || matchedUser?.phone || 'N/A';
        const password = s.password || matchedUser?.password || 'N/A';

        const isCurrentSession = s.id === currentSessionId;
        const status = isCurrentSession || s.status === 'Active' ? 'Active' : 'Logged Out';

        list.push({
          id: s.id || `session-${idx}-${Date.now()}`,
          name,
          email,
          phone,
          password,
          action: 'login',
          timestamp: s.loginTime || s.lastActiveTime || new Date().toISOString(),
          status,
          timeSpent: s.timeSpent || 0,
          sharedLinksCount: s.sharedLinks?.length || 0,
          lastActiveTime: s.lastActiveTime,
          loginTime: s.loginTime,
          logoutTime: s.logoutTime
        });
      }
    });

    // Sort by timestamp descending (newest first)
    list.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

    return list;
  }, [authRecords, sessions, registeredUsers]);

  // Counts for tabs
  const counts = useMemo(() => {
    const signIns = consolidatedList.filter(i => i.action === 'login').length;
    const signUps = consolidatedList.filter(i => i.action === 'signup').length;
    const active = consolidatedList.filter(i => i.status === 'Active').length;
    const all = consolidatedList.length;
    return { signIns, signUps, active, all };
  }, [consolidatedList]);

  // Filtered and searched list
  const filteredList = useMemo(() => {
    let result = consolidatedList;

    if (activeFilter === 'signin') {
      result = result.filter(i => i.action === 'login');
    } else if (activeFilter === 'signup') {
      result = result.filter(i => i.action === 'signup');
    } else if (activeFilter === 'active') {
      result = result.filter(i => i.status === 'Active');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(i => 
        i.name.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.phone.toLowerCase().includes(q) ||
        i.password.toLowerCase().includes(q)
      );
    }

    return result;
  }, [consolidatedList, activeFilter, searchQuery]);

  const toggleRevealPassword = (id: string) => {
    setRevealedPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, label: string, keyId: string) => {
    if (!text || text === 'N/A') {
      toast.error('No value to copy');
      return;
    }
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(keyId);
      toast.success(`Copied ${label}!`);
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => {
      toast.error('Failed to copy');
    });
  };

  const copyAllCredentialsFormatted = (user: ConsolidatedSignInUser) => {
    const formatted = `[MM SOLUTION CUSTOMER SIGN-IN CREDENTIALS]
👤 Name: ${user.name}
✉️ Gmail/Email: ${user.email}
📞 Phone Number: ${user.phone}
🔑 Password: ${user.password}
🕒 Action: ${user.action === 'signup' ? 'Sign Up (Registration)' : 'Sign In (Login)'}
⏱️ Timestamp: ${new Date(user.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
⚡ Current Status: ${user.status}`;

    navigator.clipboard.writeText(formatted).then(() => {
      setCopiedId(`all-${user.id}`);
      toast.success(`Full credentials for ${user.name} copied!`);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const exportToCSV = () => {
    if (filteredList.length === 0) {
      toast.error('No records to export');
      return;
    }

    const headers = ['Name', 'Email / Gmail', 'Phone Number', 'Password', 'Action Type', 'Status', 'Time Spent (sec)', 'Sign-In Timestamp'];
    const rows = filteredList.map(u => [
      `"${(u.name || '').replace(/"/g, '""')}"`,
      `"${(u.email || '').replace(/"/g, '""')}"`,
      `"${(u.phone || '').replace(/"/g, '""')}"`,
      `"${(u.password || '').replace(/"/g, '""')}"`,
      `"${u.action === 'signup' ? 'Sign Up' : 'Sign In'}"`,
      `"${u.status}"`,
      `"${u.timeSpent || 0}"`,
      `"${new Date(u.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `mm_solution_sign_in_users_${activeFilter}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Exported ${filteredList.length} sign-in user records to CSV!`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-5xl max-h-[94vh] sm:max-h-[90vh] flex flex-col shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-3.5 sm:p-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white">
          {/* Top Row: Title + Close Button */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
                <LogIn className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-lg font-black text-white tracking-tight">
                    {language === 'en' ? 'Customer Sign-In Directory' : 'ಗ್ರಾಹಕರ ಸೈನ್-ಇನ್ ಪಟ್ಟಿ'}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/30 border border-blue-400/40 text-blue-200 text-[11px] font-bold font-mono whitespace-nowrap">
                    {counts.signIns} {language === 'en' ? 'Sign-Ins' : 'ಸೈನ್-ಇನ್‌ಗಳು'}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-blue-200/80 font-medium truncate max-w-md">
                  {language === 'en' 
                    ? 'Customer names, Gmail, phone numbers, passwords & active status' 
                    : 'ಗ್ರಾಹಕರ ಹೆಸರು, ಜಿಮೇಲ್, ಫೋನ್, ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಸ್ಥಿತಿ'}
                </p>
              </div>
            </div>

            {/* Top Right Close (X) */}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-rose-500 text-white flex items-center justify-center transition-all cursor-pointer border border-white/15 shrink-0"
              title="Close modal"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Action Buttons Toolbar Row */}
          <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-white/10">
            <span className="text-[11px] text-blue-200/70 font-semibold hidden sm:inline">
              Real-time customer credentials inspector
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={exportToCSV}
                className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/40 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title="Export filtered records to CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setAllPasswordsRevealed(!allPasswordsRevealed)}
                className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-white/15 whitespace-nowrap"
                title={allPasswordsRevealed ? "Hide all passwords" : "Show all passwords"}
              >
                {allPasswordsRevealed ? <EyeOff className="w-3.5 h-3.5 text-amber-300" /> : <Eye className="w-3.5 h-3.5 text-sky-300" />}
                <span>{allPasswordsRevealed ? 'Hide Passwords' : 'Show Passwords'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Tabs & Search Controls */}
        <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          {/* 4-Tab Responsive Grid on Mobile, Flex on Desktop */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 p-1 bg-slate-200/80 dark:bg-slate-800 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveFilter('signin')}
              className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeFilter === 'signin'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign-Ins ({counts.signIns})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('signup')}
              className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeFilter === 'signup'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign-Ups ({counts.signUps})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('active')}
              className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeFilter === 'active'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>Active ({counts.active})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-slate-800 text-white dark:bg-slate-700 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>All ({counts.all})</span>
            </button>
          </div>

          {/* Quick Search Input */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Name, Gmail, Phone..."
              className="w-full pl-9 pr-8 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Modal Body: Responsive Cards */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 space-y-4">
          {filteredList.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">No matching user sign-in records found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {searchQuery ? `No results for "${searchQuery}". Try a different keyword.` : 'When users sign in or register, their name, gmail, phone, and password will appear here in real time.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {filteredList.map((item, idx) => {
                const isPasswordRevealed = allPasswordsRevealed || revealedPasswords[item.id];
                const isActive = item.status === 'Active';
                const dateStr = item.timestamp ? new Date(item.timestamp).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true
                }) : 'Recently';

                return (
                  <div 
                    key={`signin-card-${item.id}-${idx}`}
                    className={`rounded-2xl p-3.5 sm:p-4 border transition-all shadow-xs flex flex-col justify-between gap-3 ${
                      isActive 
                        ? 'bg-gradient-to-br from-emerald-50/40 via-white to-blue-50/30 border-emerald-200 dark:from-emerald-950/20 dark:via-slate-900 dark:to-slate-900 dark:border-emerald-900/60' 
                        : 'bg-white dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {/* Top Row: User Avatar, Name, Action Type Badge, Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center text-white font-black text-sm shrink-0 shadow-xs mt-0.5 ${
                          item.action === 'signup'
                            ? 'bg-gradient-to-tr from-violet-600 to-fuchsia-600'
                            : 'bg-gradient-to-tr from-blue-600 to-cyan-600'
                        }`}>
                          {item.name ? item.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-900 dark:text-white text-sm sm:text-base truncate leading-snug">
                            {item.name || 'Anonymous Customer'}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {item.action === 'signup' ? (
                              <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-extrabold text-[10px] uppercase tracking-wider leading-none">
                                <UserPlus className="w-2.5 h-2.5" />
                                <span>Sign-Up</span>
                              </span>
                            ) : (
                              <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-extrabold text-[10px] uppercase tracking-wider leading-none">
                                <LogIn className="w-2.5 h-2.5" />
                                <span>Signed In</span>
                              </span>
                            )}
                            <span className="text-[10.5px] text-slate-400 font-medium whitespace-nowrap">
                              {dateStr}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Online Status Pill */}
                      <div className="shrink-0">
                        {isActive ? (
                          <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-black text-[10px] uppercase tracking-wider border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Active Now</span>
                          </span>
                        ) : (
                          <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold text-[10px]">
                            <span>Logged Out</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Detailed Data Box: Gmail, Phone, Password */}
                    <div className="space-y-2 p-3 bg-slate-50/90 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                      {/* GMAIL / EMAIL */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Mail className="w-4 h-4 text-blue-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Gmail / Email</p>
                            <p className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                              {item.email || 'N/A'}
                            </p>
                          </div>
                        </div>
                        {item.email && item.email !== 'N/A' && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.email, 'Gmail', `email-${item.id}`)}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-700 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200/80 dark:border-slate-600 transition-all cursor-pointer shrink-0"
                            title="Copy Gmail Address"
                          >
                            {copiedId === `email-${item.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>

                      {/* PHONE NUMBER */}
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Phone / WhatsApp</p>
                            <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                              {item.phone || 'N/A'}
                            </p>
                          </div>
                        </div>
                        {item.phone && item.phone !== 'N/A' && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(item.phone, 'Phone Number', `phone-${item.id}`)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-700 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 border border-slate-200/80 dark:border-slate-600 transition-all cursor-pointer"
                              title="Copy Phone Number"
                            >
                              {copiedId === `phone-${item.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                            <a
                              href={`https://wa.me/91${item.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] flex items-center gap-1 shadow-2xs whitespace-nowrap"
                              title="Open WhatsApp Chat"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        )}
                      </div>

                      {/* CAPTURED PASSWORD */}
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <Key className="w-4 h-4 text-rose-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider">Password</p>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-black text-rose-600 dark:text-rose-400 text-xs sm:text-sm bg-rose-50 dark:bg-rose-950/80 px-2 py-0.5 rounded border border-rose-200/80 dark:border-rose-900 select-all whitespace-nowrap">
                                {isPasswordRevealed ? item.password || 'N/A' : (item.password && item.password !== 'N/A' ? '••••••••' : 'N/A')}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {item.password && item.password !== 'N/A' && (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleRevealPassword(item.id)}
                                className="p-1.5 rounded-lg bg-white dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white border border-slate-200/80 dark:border-slate-600 transition-all cursor-pointer"
                                title={isPasswordRevealed ? "Hide Password" : "Show Password"}
                              >
                                {isPasswordRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(item.password, 'Password', `pwd-${item.id}`)}
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 hover:bg-rose-100 border border-rose-200/80 dark:border-rose-800 transition-all cursor-pointer"
                                title="Copy Password"
                              >
                                {copiedId === `pwd-${item.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2.5 text-[10.5px] text-slate-400 font-medium">
                        {item.timeSpent > 0 && (
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            <Clock className="w-3 h-3 text-blue-400" />
                            <span>{item.timeSpent}s spent</span>
                          </span>
                        )}
                        {item.sharedLinksCount > 0 && (
                          <span className="flex items-center gap-1 text-indigo-500 font-bold whitespace-nowrap">
                            <Share2 className="w-3 h-3" />
                            <span>{item.sharedLinksCount} shares</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => copyAllCredentialsFormatted(item)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[10.5px] flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-slate-200/80 dark:border-slate-700 whitespace-nowrap"
                        title="Copy entire record with name, email, phone & password"
                      >
                        {copiedId === `all-${item.id}` ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 font-black">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy All</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-500 font-medium text-center sm:text-left">
            <Shield className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Showing <strong className="text-slate-800 dark:text-white font-black">{filteredList.length}</strong> of <strong className="text-slate-800 dark:text-white font-black">{consolidatedList.length}</strong> recorded credentials.
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs shadow-xs cursor-pointer transition-all active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
