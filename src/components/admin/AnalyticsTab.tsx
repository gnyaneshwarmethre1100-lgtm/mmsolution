import React from 'react';
import { 
  Lock, Unlock, Zap, Sparkles, Activity, Clock, LogIn, Users, 
  Share2, History 
} from 'lucide-react';
import toast from 'react-hot-toast';

interface AnalyticsTabProps {
  analyticsUnlocked: boolean;
  setAnalyticsUnlocked: (val: boolean) => void;
  unlockPassword: string;
  setUnlockPassword: (val: string) => void;
  handleUnlockAnalytics: (e: React.FormEvent) => void;
  currentSystemVersion: string;
  setSystemRepairModalOpen: (val: boolean) => void;
  sessions: any[];
  authRecords: any[];
  setSignInModalFilter: (filter: 'all' | 'signin' | 'signup' | 'active') => void;
  setSignInDetailsModalOpen: (val: boolean) => void;
  language: 'en' | 'kn';
  formatDuration: (seconds: number) => string;
  formatTime: (dateInput: any) => string;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  analyticsUnlocked,
  setAnalyticsUnlocked,
  unlockPassword,
  setUnlockPassword,
  handleUnlockAnalytics,
  currentSystemVersion,
  setSystemRepairModalOpen,
  sessions,
  authRecords,
  setSignInModalFilter,
  setSignInDetailsModalOpen,
  language,
  formatDuration,
  formatTime,
}) => {
  if (!analyticsUnlocked) {
    return (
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
    );
  }

  return (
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

        {/* Total Sign Ins */}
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

                // Build a 1-to-1 map from auth record ID to session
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
                  const userSessions = sessions.filter(s => 
                    (s.email && s.email.toLowerCase() === rec.email?.toLowerCase()) || 
                    (s.phone && s.phone === rec.phone)
                  );
                  if (userSessions.length === 0) return;

                  const recTime = new Date(rec.timestamp).getTime();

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
                    const closest = userSessions.reduce((best, s) => {
                      const sTime = new Date(s.loginTime || s.lastActiveTime || 0).getTime();
                      const bestTime = new Date(best.loginTime || best.lastActiveTime || 0).getTime();
                      return Math.abs(sTime - recTime) < Math.abs(bestTime - recTime) ? s : best;
                    });
                    recordSessionMap[rec.id] = closest;
                  }
                });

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

      {/* Floating Emergency Mobile Lock Button when Control Room is Unlocked */}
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
    </div>
  );
};
