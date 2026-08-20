import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  RefreshCw, 
  CheckCircle2, 
  X, 
  ShieldCheck, 
  AlertTriangle, 
  Sparkles, 
  Radio, 
  Activity,
  Smartphone,
  Check
} from 'lucide-react';
import { 
  getLocalClientVersion, 
  triggerAdminGlobalAutoRepair,
  getNextVersionString 
} from '../lib/systemUpdater';
import toast from 'react-hot-toast';

interface AdminSystemRepairModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminEmail: string;
  language: 'en' | 'kn';
  onUpdateCompleted?: (newVersion: string) => void;
}

export const AdminSystemRepairModal: React.FC<AdminSystemRepairModalProps> = ({
  isOpen,
  onClose,
  adminEmail,
  language,
  onUpdateCompleted
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentStepText, setCurrentStepText] = useState('');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');
  const [completedSuccess, setCompletedSuccess] = useState(false);
  const [resultVersion, setResultVersion] = useState('');

  const currentInfo = getLocalClientVersion();
  const nextTargetVersion = getNextVersionString(currentInfo.version);
  const isKannada = language === 'kn';

  if (!isOpen) return null;

  const handleStartAutoRepair = async () => {
    setIsRunning(true);
    setCompletedSuccess(false);
    setTerminalLogs([
      `[INIT] Starting Comprehensive System Self-Healing Engine...`,
      `[DIAG] Current baseline version: v${currentInfo.version} (Build #${currentInfo.versionCode})`,
      `[AUTH] Dispatched by administrator: ${adminEmail}`
    ]);
    setProgressPercent(15);
    setCurrentStepText('Analyzing client state & cache partitions...');

    try {
      const res = await triggerAdminGlobalAutoRepair(
        adminEmail,
        customNote.trim() || 'Admin global auto-repair, error correction & performance smoothing patch',
        (stepText, percent) => {
          setCurrentStepText(stepText);
          setProgressPercent(percent);
          setTerminalLogs(prev => [...prev, `[PROCESS] ${stepText}`]);
        }
      );

      if (res.success) {
        setResultVersion(res.newVersion);
        setCompletedSuccess(true);
        setTerminalLogs(prev => [
          ...prev,
          ...res.logs.map(l => `[SUCCESS] ${l}`),
          `[BROADCAST] System version updated to v${res.newVersion} (Build #${res.newVersionCode})`,
          `[NOTIFY] Broadcasted hot-update event to all active customer mobiles and desktops!`,
          `[HEALTH] Status: 100% OPERATIONAL & SMOOTH`
        ]);
        toast.success(
          isKannada 
            ? `ಸ್ವಯಂ-ದುರಸ್ತಿ ಯಶಸ್ವಿ! ಆವೃತ್ತಿ v${res.newVersion} ಪ್ರಕಟಿಸಲಾಗಿದೆ.` 
            : `System repaired & live version v${res.newVersion} broadcasted to all devices!`,
          { duration: 5000, icon: '⚡' }
        );
        if (onUpdateCompleted) {
          onUpdateCompleted(res.newVersion);
        }
      }
    } catch (err: any) {
      console.error('System repair failed:', err);
      setTerminalLogs(prev => [...prev, `[ERROR] Auto-repair encountered notice: ${err?.message || err}`]);
      toast.error('Auto-repair notice: ' + (err?.message || 'Error occurred'));
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 15 }}
        className="bg-slate-900 border border-slate-700/80 text-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl shadow-blue-950/90 relative overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Glow accent */}
        <div className="absolute -right-20 -top-20 w-60 h-60 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-blue-900/50 shrink-0">
              <Zap className="w-6 h-6 text-amber-300 fill-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {isKannada ? 'ಸಿಸ್ಟಮ್ ಆಟೋ-ಅಪ್‌ಡೇಟ್ & ಸ್ವಯಂ-ದುರಸ್ತಿ' : 'System Auto-Repair & Global Hot Update'}
                </h2>
                <span className="text-[10px] font-mono font-black bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full">
                  LIVE
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isKannada 
                  ? 'ದೋಷಗಳನ್ನು ನಿವಾರಿಸಿ ಎಲ್ಲ ಗ್ರಾಹಕರ ಮೊಬೈಲ್‌ಗಳಲ್ಲಿ ಅಪ್‌ಡೇಟ್ ಪ್ರಕಟಿಸಿ' 
                  : 'Internally heal errors, flush corrupted caches & broadcast update to customer devices'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isRunning}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="py-4 space-y-4 overflow-y-auto no-scrollbar flex-1">
          {/* Status Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl">
              <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Current Version</div>
              <div className="text-sm sm:text-base font-black text-blue-400 font-mono mt-0.5">v{currentInfo.version}</div>
              <div className="text-[10px] text-slate-500 font-mono">Build #{currentInfo.versionCode}</div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl">
              <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Target Next Version</div>
              <div className="text-sm sm:text-base font-black text-emerald-400 font-mono mt-0.5">
                {completedSuccess ? `v${resultVersion}` : `v${nextTargetVersion}`}
              </div>
              <div className="text-[10px] text-emerald-500/80 font-bold">Auto-Increment</div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl col-span-2 sm:col-span-1">
              <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">System State</div>
              <div className="text-xs sm:text-sm font-black text-emerald-400 flex items-center gap-1.5 mt-0.5">
                <Activity className="w-3.5 h-3.5 animate-pulse" />
                <span>Operational</span>
              </div>
              <div className="text-[10px] text-slate-500">Auto-Healer Ready</div>
            </div>
          </div>

          {/* Description of Internal Tasks */}
          <div className="bg-blue-950/30 border border-blue-800/40 rounded-2xl p-3.5 sm:p-4">
            <div className="text-xs font-black text-blue-300 uppercase tracking-wider mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>{isKannada ? 'ಆಟೋ-ದುರಸ್ತಿಯಲ್ಲಿ ಏನು ಸಂಭವಿಸುತ್ತದೆ:' : 'What happens during Auto-Repair:'}</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">1.</span>
                <span><strong>Internal Cache & Service Worker Sweep:</strong> Clears glitched cache storage & zombie threads.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">2.</span>
                <span><strong>Data Integrity & Orders Re-indexing:</strong> Validates local offline records and repairs corrupted keys.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">3.</span>
                <span><strong>Firestore Real-time Pipeline Reset:</strong> Reconnects and tests database channels.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">4.</span>
                <span><strong>Real-time Customer Mobile Hot-Update:</strong> Automatically triggers the update prompt on all users' phones, allowing them to tap update and upgrade their version.</span>
              </li>
            </ul>
          </div>

          {/* Custom Note input */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {isKannada ? 'ಅಪ್‌ಡೇಟ್ ವಿವರಣೆ / ಬದಲಾವಣೆ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ):' : 'Update Message / Fix Note (Optional):'}
            </label>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              disabled={isRunning}
              placeholder={isKannada ? 'ಉದಾ: ವೇಗದ ಕಾರ್ಯಕ್ಷಮತೆ ಮತ್ತು ದೋಷ ಪರಿಹಾರ...' : 'e.g., Performance smoothing, order lag correction & cache cleanup'}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-all disabled:opacity-50"
            />
          </div>

          {/* Terminal Logs & Progress */}
          {(isRunning || terminalLogs.length > 0) && (
            <div className="space-y-2">
              {isRunning && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                      <span>{currentStepText}</span>
                    </span>
                    <span className="font-bold text-blue-400">{progressPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-950 border border-slate-800 rounded-full h-2 overflow-hidden">
                    <motion.div 
                      className="bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 h-full rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Console window */}
              <div className="bg-black/90 border border-slate-800 rounded-xl p-3 font-mono text-[11px] max-h-36 overflow-y-auto no-scrollbar space-y-1">
                {terminalLogs.map((log, i) => (
                  <div 
                    key={i} 
                    className={
                      log.startsWith('[SUCCESS]') 
                        ? 'text-emerald-400' 
                        : log.startsWith('[ERROR]') 
                        ? 'text-rose-400' 
                        : log.startsWith('[BROADCAST]')
                        ? 'text-cyan-300 font-bold'
                        : 'text-slate-400'
                    }
                  >
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400 w-full sm:w-auto">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>Broadcasts to all online phones instantly</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={onClose}
              disabled={isRunning}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {completedSuccess ? (isKannada ? 'ಮುಚ್ಚಿ' : 'Close') : (isKannada ? 'ರದ್ದುಮಾಡಿ' : 'Cancel')}
            </button>

            <button
              onClick={handleStartAutoRepair}
              disabled={isRunning}
              className="flex-1 sm:flex-none bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-extrabold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-900/50 flex items-center justify-center gap-2 text-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{isKannada ? 'ದುರಸ್ತಿ ಪ್ರಕ್ರಿಯೆ ನಡೆಯುತ್ತಿದೆ...' : 'Processing Repair...'}</span>
                </>
              ) : completedSuccess ? (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{isKannada ? 'ಮತ್ತೆ ರನ್ ಮಾಡಿ' : 'Re-Run Self-Heal & Bump'}</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                  <span>{isKannada ? 'ಆಟೋ-ದುರಸ್ತಿ & ಅಪ್‌ಡೇಟ್ ಚಲಾಯಿಸಿ' : 'Execute Auto-Repair & Broadcast'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
