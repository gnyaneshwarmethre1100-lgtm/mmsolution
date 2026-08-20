import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KeyRound, Trash2, X, AlertTriangle, ShieldCheck, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

interface DeleteOurWorkConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => Promise<void> | void;
  photoTitle: string;
  photoUrl?: string;
  bottleSpec?: string;
  language: 'en' | 'kn';
}

const REQUIRED_DELETE_PASSWORD = 'PCWA';

export const DeleteOurWorkConfirmModal: React.FC<DeleteOurWorkConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirmDelete,
  photoTitle,
  photoUrl,
  bottleSpec,
  language
}) => {
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setErrorMsg('');
      setIsSubmitting(false);
      setShowPassword(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPass = password.trim();

    if (!cleanPass) {
      setErrorMsg(
        language === 'en'
          ? 'Please enter the admin password.'
          : 'ದಯವಿಟ್ಟು ಅಡ್ಮಿನ್ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.'
      );
      return;
    }

    if (cleanPass !== REQUIRED_DELETE_PASSWORD) {
      setErrorMsg(
        language === 'en'
          ? 'Incorrect password. Please try again.'
          : 'ತಪ್ಪಾದ ಪಾಸ್‌ವರ್ಡ್. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
      );
      toast.error(
        language === 'en'
          ? 'Incorrect password.'
          : 'ತಪ್ಪಾದ ಪಾಸ್‌ವರ್ಡ್.'
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await onConfirmDelete();
      onClose();
    } catch (err) {
      console.error('Delete execution error:', err);
      toast.error(
        language === 'en'
          ? 'Failed to delete photo.'
          : 'ಫೋಟೋ ಅಳಿಸಲು ವಿಫಲವಾಗಿದೆ.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const t = {
    en: {
      title: 'Delete Project',
      subtitle: 'Enter your admin password to confirm deletion.',
      projectLabel: 'Selected Project:',
      passLabel: 'Admin Password',
      passPlaceholder: '••••••••',
      cancel: 'Cancel',
      confirm: 'Delete Project',
      deleting: 'Deleting...',
      warnNote: 'This will permanently remove this project from the showcase.'
    },
    kn: {
      title: 'ಪ್ರಾಜೆಕ್ಟ್ ಅಳಿಸಿ',
      subtitle: 'ಅಳಿಸುವಿಕೆಯನ್ನು ಖಚಿತಪಡಿಸಲು ಅಡ್ಮಿನ್ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.',
      projectLabel: 'ಆಯ್ಕೆಮಾಡಿದ ಪ್ರಾಜೆಕ್ಟ್:',
      passLabel: 'ಅಡ್ಮಿನ್ ಪಾಸ್‌ವರ್ಡ್',
      passPlaceholder: '••••••••',
      cancel: 'ರದ್ದುಗೊಳಿಸಿ',
      confirm: 'ಪ್ರಾಜೆಕ್ಟ್ ಅಳಿಸಿ',
      deleting: 'ಅಳಿಸಲಾಗುತ್ತಿದೆ...',
      warnNote: 'ಇದು ಈ ಪ್ರಾಜೆಕ್ಟ್ ಅನ್ನು ಗ್ಯಾಲರಿಯಿಂದ ಶಾಶ್ವತವಾಗಿ ತೆಗೆದುಹಾಕುತ್ತದೆ.'
    }
  }[language];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6"
        >
          {/* Header */}
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base leading-none">{t.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.subtitle}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Project Preview */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center gap-3">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={photoTitle}
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-600 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-slate-400" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                  {t.projectLabel}
                </span>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                  {photoTitle || 'Project Showcase'}
                </h4>
                {bottleSpec && (
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium truncate">
                    {bottleSpec}
                  </p>
                )}
              </div>
            </div>

            {/* Password Input Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>{t.passLabel}</span>
              </label>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={t.passPlaceholder}
                  autoFocus
                  disabled={isSubmitting}
                  className="w-full pl-3.5 pr-14 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400 mt-1.5 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
              {t.warnNote}
            </p>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-all cursor-pointer"
              >
                {t.cancel}
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isSubmitting ? t.deleting : t.confirm}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
