import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RefreshCw, CheckCircle, Zap, ShieldCheck, ArrowRight, X } from 'lucide-react';
import { 
  SystemVersionInfo, 
  getLocalClientVersion, 
  subscribeToSystemVersion, 
  applyClientUpdateAndRefresh 
} from '../lib/systemUpdater';
import { useStore } from '../store/useStore';

export const AppUpdateModal: React.FC = () => {
  const { language } = useStore();
  const [updateAvailable, setUpdateAvailable] = useState<SystemVersionInfo | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressStep, setProgressStep] = useState('');
  const [isDismissed, setIsDismissed] = useState(false);
  const [currentVersion, setCurrentVersion] = useState(getLocalClientVersion().version);

  useEffect(() => {
    // Listen for remote published version changes
    const unsubscribe = subscribeToSystemVersion((remoteInfo) => {
      const local = getLocalClientVersion();
      if (remoteInfo.versionCode > local.versionCode || remoteInfo.version !== local.version) {
        setUpdateAvailable(remoteInfo);
        setIsDismissed(false);
      }
    });

    const handleLocalVersionChange = (e: any) => {
      if (e.detail?.version) {
        setCurrentVersion(e.detail.version);
      }
    };
    window.addEventListener('mm_version_updated', handleLocalVersionChange);

    return () => {
      unsubscribe();
      window.removeEventListener('mm_version_updated', handleLocalVersionChange);
    };
  }, []);

  const handleApplyUpdate = async () => {
    if (!updateAvailable) return;
    setIsUpdating(true);
    setProgressPercent(10);
    setProgressStep(language === 'en' ? 'Starting auto-repair sequence...' : 'ಸ್ವಯಂ-ದುರಸ್ತಿ ಪ್ರಾರಂಭಿಸಲಾಗುತ್ತಿದೆ...');

    try {
      await applyClientUpdateAndRefresh(
        updateAvailable.version,
        updateAvailable.versionCode,
        (stepText, percent) => {
          setProgressStep(stepText);
          setProgressPercent(percent);
        }
      );
    } catch (err) {
      console.error('Update error:', err);
      // Fallback reload
      window.location.reload();
    }
  };

  if (!updateAvailable || isDismissed) {
    return null;
  }

  const isKannada = language === 'kn';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          className="bg-slate-900 text-white border border-blue-500/30 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl shadow-blue-950/80 relative overflow-hidden"
        >
          {/* Background subtle glow */}
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -left-16 -bottom-16 w-48 h-48 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none"></div>

          {!isUpdating ? (
            <div>
              {/* Dismiss button if not forced */}
              {!updateAvailable.forceUpdate && (
                <button 
                  onClick={() => setIsDismissed(true)}
                  className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}

              {/* Header Badge */}
              <div className="flex items-center gap-2 mb-3">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1 rounded-full">
                  {isKannada ? 'ಹೊಸ ಆವೃತ್ತಿ ಲಭ್ಯವಿದೆ' : 'Live Update Available'}
                </span>
                <span className="text-xs font-mono font-black text-blue-400 bg-blue-950/60 border border-blue-800/60 px-2.5 py-1 rounded-full">
                  v{currentVersion} → v{updateAvailable.version}
                </span>
              </div>

              {/* Title */}
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-2 flex items-center gap-2">
                <Zap className="w-6 h-6 text-amber-400 fill-amber-400 shrink-0" />
                <span>
                  {isKannada 
                    ? 'ಅಪ್ಲಿಕೇಶನ್ ಸುಧಾರಣೆ & ಸ್ವಯಂ-ಅಪ್‌ಡೇಟ್' 
                    : 'System Auto-Repair & Update'}
                </span>
              </h2>

              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                {isKannada
                  ? 'ಅಡ್ಮಿನ್ ತಕ್ಷಣದ ದೋಷ ಪರಿಹಾರ ಮತ್ತು ವೇಗದ ಕಾರ್ಯಕ್ಷಮತೆಯ ಅಪ್‌ಡೇಟ್ ಕಳುಹಿಸಿದ್ದಾರೆ. 1-ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ ಸುಗಮವಾಗಿ ಬಳಸಿ.'
                  : 'The administrator released an instant stability update with auto-error corrections, cache cleanup & performance smoothing.'}
              </p>

              {/* Fixes checklist */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 mb-5 space-y-2">
                <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{isKannada ? 'ಸ್ವಯಂ-ದುರಸ್ತಿ ಮತ್ತು ಬದಲಾವಣೆಗಳು:' : 'Self-Healing & Optimizations:'}</span>
                </div>
                {(updateAvailable.fixesApplied || [
                  'Clears obsolete browser cache & glitched temporary storage',
                  'Repairs network pipelines & speeds up order processing',
                  'Upgrades device version to latest release smoothly'
                ]).map((fix, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{fix}</span>
                  </div>
                ))}
              </div>

              {/* Action Button */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleApplyUpdate}
                  className="flex-1 bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-xl shadow-blue-900/50 flex items-center justify-center gap-2 text-sm transition-all active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4.5 h-4.5 text-amber-300 animate-pulse" />
                  <span>{isKannada ? 'ಈಗಲೇ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ (1-ಕ್ಲಿಕ್)' : 'Update & Run Smoothly Now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {!updateAvailable.forceUpdate && (
                  <button
                    onClick={() => setIsDismissed(true)}
                    className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-xs font-bold transition-all cursor-pointer text-center"
                  >
                    {isKannada ? 'ನಂತರ ನೆನಪಿಸಿ' : 'Later'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Progress State during Update */
            <div className="py-4 text-center">
              <div className="w-16 h-16 bg-blue-500/10 border border-blue-400/30 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-400">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>

              <h3 className="text-lg sm:text-xl font-black text-white mb-1">
                {isKannada ? 'ಅಪ್ಲಿಕೇಶನ್ ಅಪ್‌ಡೇಟ್ ಆಗುತ್ತಿದೆ...' : 'Applying Auto-Repair & Updating...'}
              </h3>
              
              <p className="text-xs text-slate-400 mb-6 font-medium">
                {progressStep}
              </p>

              {/* Progress bar */}
              <div className="w-full bg-slate-950 border border-slate-800 rounded-full h-3.5 overflow-hidden mb-3 p-0.5">
                <motion.div 
                  className="bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>{progressPercent}% Complete</span>
                <span>Upgrading to v{updateAvailable.version}</span>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
