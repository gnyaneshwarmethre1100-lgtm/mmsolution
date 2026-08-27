import React, { useState, Fragment } from 'react';
import { User, UnblockRequest, Order } from '../../types';
import { 
  Users, UserCheck, Ban, Mail, Search, RefreshCw, CheckCircle2, 
  XCircle, Phone, ChevronDown, ChevronUp, MessageSquare 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { 
  blockUser, unblockUser, isUserBlocked, 
  getLocalUnblockRequests, hydrateUsersFromIndexedDB,
  approveUnblockRequest, rejectUnblockRequest 
} from '../../lib/userStorage';

interface UserManagementTabProps {
  mergedUsersList: any[];
  unblockRequests: UnblockRequest[];
  setUnblockRequests: React.Dispatch<React.SetStateAction<UnblockRequest[]>>;
  setRegisteredUsers: React.Dispatch<React.SetStateAction<User[]>>;
  language: 'en' | 'kn';
  orders: Order[];
  handleTabChange: (newTab: 'orders' | 'users' | 'analytics' | 'gallery') => void;
  setOrderSearchQuery: (query: string) => void;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
  mergedUsersList,
  unblockRequests,
  setUnblockRequests,
  setRegisteredUsers,
  language,
  orders,
  handleTabChange,
  setOrderSearchQuery,
}) => {
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userFilterTab, setUserFilterTab] = useState<'all' | 'active' | 'blocked' | 'requests'>('all');

  // Modals
  const [blockModalUser, setBlockModalUser] = useState<any | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('Frequent fake/nuisance orders');
  const [isProcessingBlock, setIsProcessingBlock] = useState(false);

  const [reviewRequestModal, setReviewRequestModal] = useState<UnblockRequest | null>(null);
  const [adminRejectNote, setAdminRejectNote] = useState('');
  const [isProcessingReview, setIsProcessingReview] = useState(false);

  const blockedUsersCount = mergedUsersList.filter(u => u.is_blocked).length;
  const pendingRequestsCount = unblockRequests.filter(r => r.status === 'pending').length;

  const filteredUsers = mergedUsersList.filter(u => {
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

  const getUserOrderCount = (u: any) => {
    return orders.filter(o => {
      if (u.id && o.user_id === u.id) return true;
      if (u.email && u.email !== 'N/A' && o.customer_details?.email?.toLowerCase() === u.email.toLowerCase()) return true;
      if (u.phone && u.phone !== 'N/A' && o.customer_details?.phone === u.phone) return true;
      return false;
    }).length;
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

  return (
    <div className="space-y-4 sm:space-y-8 animate-fade-in" id="admin-user-management-tab">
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
                className="absolute right-3 top-2 text-[11px] font-extrabold text-slate-400 hover:text-slate-600 cursor-pointer"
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
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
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
                          href={`https://wa.me/91${u.phone.replace(/\D/g, '')}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[10px] font-extrabold text-emerald-600 hover:underline flex items-center gap-1"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <button
                      onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <span>{isExpanded ? 'Hide' : 'Details'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {orderCount > 0 && (
                        <button
                          onClick={() => {
                            setOrderSearchQuery(u.phone !== 'N/A' ? u.phone : u.email);
                            handleTabChange('orders');
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold transition-all cursor-pointer"
                          title="View Orders Placed By User"
                        >
                          Orders ({orderCount})
                        </button>
                      )}

                      {u.role !== 'admin' && (
                        isBlocked ? (
                          <button
                            onClick={() => handleDirectUnblock(u)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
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
                          >
                            <Ban className="w-3.5 h-3.5 text-rose-600" />
                            <span>Block</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Expanded User Details */}
                  {isExpanded && (
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60 space-y-2 text-xs animate-fade-in">
                      <p><strong className="text-slate-500">Address:</strong> {u.address_line || 'N/A'}</p>
                      <p><strong className="text-slate-500">Pincode:</strong> {u.pincode || 'N/A'} (Karnataka)</p>
                      <p><strong className="text-slate-500">Registered On:</strong> {formatTime(u.created_at)}</p>
                      {u.captured_password && (
                        <p><strong className="text-slate-500">Captured Password:</strong> <span className="font-mono bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded font-bold">{u.captured_password}</span></p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredUsers.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-xs font-medium">
                {userSearchQuery ? `No customer details found matching "${userSearchQuery}"` : 'No customer user accounts in this category.'}
              </div>
            )}
          </div>

          {/* DESKTOP TABLE VIEW (Visible on large screens) */}
          <div className="hidden lg:block bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="px-5 py-3.5">Customer & Restaurant</th>
                    <th className="px-5 py-3.5">Contact (Gmail & Phone)</th>
                    <th className="px-5 py-3.5">Location & Pincode</th>
                    <th className="px-5 py-3.5">Orders Placed</th>
                    <th className="px-5 py-3.5">Order Status</th>
                    <th className="px-5 py-3.5">Data Source</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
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
                            <div className="flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-xl text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs ${
                                isBlocked ? 'bg-rose-600' : 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                              }`}>
                                {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-extrabold text-slate-900 text-xs">{u.name || 'Anonymous'}</span>
                                  {u.role === 'admin' && (
                                    <span className="px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-700 text-[9px] font-black uppercase">
                                      Admin
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 font-semibold">{u.restaurant_name || 'Individual / Guest'}</p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="space-y-0.5">
                              {u.email && u.email !== 'N/A' && (
                                <p className="font-mono text-slate-700 text-[11px] flex items-center gap-1 truncate max-w-[200px]">
                                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <a href={`mailto:${u.email}`} className="hover:underline hover:text-blue-600">{u.email}</a>
                                </p>
                              )}
                              {u.phone && u.phone !== 'N/A' && (
                                <p className="font-bold text-slate-800 flex items-center gap-1 text-[11px]">
                                  <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  <a href={`tel:${u.phone}`} className="hover:underline">{u.phone}</a>
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-3.5 max-w-[180px]">
                            <p className="text-[11px] text-slate-700 truncate">{u.address_line || 'Karnataka'}</p>
                            <span className="text-[10px] text-slate-400 font-mono font-bold">PIN: {u.pincode || 'Karnataka'}</span>
                          </td>

                          <td className="px-5 py-3.5">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              orderCount > 0 ? 'bg-blue-50 text-blue-700 border border-blue-200/60' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {orderCount} {orderCount === 1 ? 'Order' : 'Orders'}
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            {isBlocked ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px] uppercase tracking-wider border border-rose-200">
                                <Ban className="w-3 h-3 text-rose-600" />
                                <span>Blocked</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] uppercase tracking-wider border border-emerald-200">
                                <UserCheck className="w-3 h-3 text-emerald-600" />
                                <span>Active</span>
                              </span>
                            )}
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
    </div>
  );
};
