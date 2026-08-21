import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, AlertCircle, Send, CheckCircle2, Clock, 
  Phone, MessageSquare, X, Eye, Sparkles 
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { submitUnblockRequest } from '../lib/userStorage';
import toast from 'react-hot-toast';

interface BlockedCustomerNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  blockedReason?: string;
}

export function BlockedCustomerNoticeModal({
  isOpen,
  onClose,
  blockedReason
}: BlockedCustomerNoticeModalProps) {
  const { user, language } = useStore();
  const [reasonText, setReasonText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  if (!isOpen) return null;

  const isAlreadyPending = user?.unblock_request_status === 'pending' || submittedSuccess;

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonText.trim()) {
      toast.error(
        language === 'en'
          ? 'Please enter a brief reason or message for the administrator.'
          : 'ದಯವಿಟ್ಟು ನಿರ್ವಾಹಕರಿಗೆ ಸಂದೇಶವನ್ನು ನಮೂದಿಸಿ.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitUnblockRequest(user || {}, reasonText);
      if (res.success) {
        setSubmittedSuccess(true);
        toast.success(
          language === 'en'
            ? 'Unblock request submitted! Admin will review shortly.'
            : 'ಅನ್‌ಬ್ಲಾಕ್ ವಿನಂತಿಯನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ! ನಿರ್ವಾಹಕರು ಶೀಘ್ರದಲ್ಲೇ ಪರಿಶೀಲಿಸುತ್ತಾರೆ.',
          { icon: '📩', duration: 5000 }
        );
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      toast.error(language === 'en' ? 'Failed to submit request. Please try again.' : 'ವಿನಂತಿಯನ್ನು ಸಲ್ಲಿಸಲು ವಿಫಲವಾಗಿದೆ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-rose-100 overflow-hidden"
          id="blocked-customer-modal"
        >
          {/* Top Banner Header */}
          <div className="bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 px-6 py-5 text-white relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0 shadow-inner">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold tracking-tight">
                  {language === 'en' ? 'Order Placement Restricted' : 'ಆರ್ಡರ್ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ'}
                </h3>
                <p className="text-xs text-rose-100 mt-0.5">
                  {language === 'en' ? 'Account restricted from submitting new orders' : 'ಹೊಸ ಆರ್ಡರ್‌ಗಳನ್ನು ಸಲ್ಲಿಸಲು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {/* Informational Message */}
            <div className="bg-rose-50/80 border border-rose-200/80 rounded-2xl p-4 space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-rose-950 uppercase tracking-wide">
                    {language === 'en' ? 'Why is my ordering restricted?' : 'ಆರ್ಡರ್ ಏಕೆ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ?'}
                  </p>
                  <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                    {blockedReason || user?.blocked_reason || (
                      language === 'en'
                        ? 'Your account/device has been temporarily restricted by the MM Solutions administrator to prevent automated or repetitive spam orders.'
                        : 'ಪುನರಾವರ್ತಿತ ಸ್ಪ್ಯಾಮ್ ಆರ್ಡರ್‌ಗಳನ್ನು ತಡೆಯಲು ನಿಮ್ಮ ಖಾತೆಯನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Reassurance: Catalog exploration is 100% active */}
            <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-4 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                  {language === 'en' ? 'You Can Still Freely Explore' : 'ನೀವು ಮುಕ್ತವಾಗಿ ಅನ್ವೇಷಿಸಬಹುದು'}
                </h4>
                <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                  {language === 'en'
                    ? 'You have full access to explore the 3D bottle studio, check water bottle sizes, view custom labels, and browse our past work.'
                    : 'ನೀವು 3D ಬಾಟಲ್ ಸ್ಟುಡಿಯೋ, ವಿನ್ಯಾಸಗಳು ಮತ್ತು ಮಾದರಿಗಳನ್ನು ವೀಕ್ಷಿಸಬಹುದು.'}
                </p>
              </div>
            </div>

            {/* Unblock Request Section */}
            {isAlreadyPending ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-700 flex items-center justify-center mx-auto">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <h4 className="text-sm font-bold text-amber-950">
                  {language === 'en' ? 'Unblock Request Under Review' : 'ಅನ್‌ಬ್ಲಾಕ್ ವಿನಂತಿ ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ'}
                </h4>
                <p className="text-xs text-amber-800 leading-relaxed max-w-sm mx-auto">
                  {language === 'en'
                    ? 'Your request has been forwarded to the MM Solution management desk. You will regain ordering access once verified.'
                    : 'ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ. ಪರಿಶೀಲಿಸಿದ ನಂತರ ನಿಮಗೆ ಅನುಮತಿ ನೀಡಲಾಗುತ್ತದೆ.'}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                  >
                    {language === 'en' ? 'Continue Exploring Studio' : 'ಅನ್ವೇಷಣೆಯನ್ನು ಮುಂದುವರಿಸಿ'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitRequest} className="space-y-3.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                    <span>
                      {language === 'en' ? 'Request Unblock / Restore Ordering' : 'ಆರ್ಡರ್ ಅನುಮತಿಗಾಗಿ ವಿನಂತಿ'}
                    </span>
                    <span className="text-[11px] font-normal text-slate-500">
                      {language === 'en' ? 'Admin will review' : 'ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸುತ್ತಾರೆ'}
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={reasonText}
                    onChange={(e) => setReasonText(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Describe your genuine order requirement or reason to unblock (e.g., "I am the owner of Hotel Shiv Sagar, Bidar and want to order 500 bottles")...'
                        : 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ನಿಜವಾದ ಆರ್ಡರ್ ವಿವರಗಳನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 text-xs text-slate-900 placeholder:text-slate-400 resize-none shadow-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                  >
                    {language === 'en' ? 'Explore Website' : 'ವೆಬ್‌ಸೈಟ್ ನೋಡಿ'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !reasonText.trim()}
                    className="flex-[2] py-2.5 px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md shadow-rose-600/20 transition-all"
                  >
                    {isSubmitting ? (
                      <Clock className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>
                      {language === 'en' ? 'Send Request to Admin' : 'ವಿನಂತಿಯನ್ನು ಕಳುಹಿಸಿ'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* Direct Admin Contact Assistance */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="text-[11px]">
                {language === 'en' ? 'Need urgent order clearance?' : 'ತುರ್ತು ಆರ್ಡರ್ ಅನುಮತಿ ಬೇಕೇ?'}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href="tel:8904528655"
                  className="flex items-center gap-1 text-slate-800 font-semibold hover:text-rose-600 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>8904528655</span>
                </a>
                <span>•</span>
                <a
                  href="https://wa.me/918904528655?text=Hello%20MM%20Solutions%2C%20please%20unblock%20my%20account%20for%20orders"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-emerald-600 font-semibold hover:underline"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
