import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { syncOfflineOrders } from '../lib/orderStorage';

export const OfflineIndicator: React.FC = () => {
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setJustReconnected(true);
      
      // Auto-sync any queued offline orders
      syncOfflineOrders().catch(() => {});

      const timer = setTimeout(() => {
        setJustReconnected(false);
      }, 4000);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOffline(true);
      setJustReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {isOffline && (
        <motion.div
          key="offline-banner"
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -40 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:bottom-4 z-[9990] max-w-md bg-slate-900/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-3 select-none"
          id="offline-status-banner"
        >
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
            <WifiOff className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0 text-xs">
            <p className="font-bold text-slate-100 text-sm">Working in Offline Mode</p>
            <p className="text-slate-300 truncate">Designs & orders are saved locally and will auto-sync on reconnect.</p>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Offline
          </span>
        </motion.div>
      )}

      {justReconnected && !isOffline && (
        <motion.div
          key="reconnected-banner"
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -40 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:bottom-4 z-[9990] max-w-md bg-emerald-950/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-2xl border border-emerald-700/80 flex items-center gap-3 select-none"
          id="reconnected-status-banner"
        >
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0 text-xs">
            <p className="font-bold text-emerald-100 text-sm">Back Online</p>
            <p className="text-emerald-300 truncate">Your connection was restored. Cloud synchronization active.</p>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Live
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OfflineIndicator;
