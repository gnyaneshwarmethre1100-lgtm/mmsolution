import { useState } from 'react';
import { useStore } from '../store/useStore';
import { trackShareAction } from '../lib/tracker';
import toast from 'react-hot-toast';
import { Share2, X, Send, Copy, MessageSquare } from 'lucide-react';
import { getPublicAppUrl } from '../lib/appUrl';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ShareModal({ isOpen, onClose }: ShareModalProps) {
  const { language } = useStore();
  const [recipient, setRecipient] = useState('');
  const [platform, setPlatform] = useState<'whatsapp' | 'telegram' | 'sms' | 'copy'>('whatsapp');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const currentUrl = getPublicAppUrl(window.location.hash || window.location.pathname);

  const t = {
    en: {
      title: 'Share MM Solution',
      desc: 'Help your friends, retail clients, or restaurant owners order premium custom water bottles!',
      recipientLabel: 'To Whom You Are Sending (Person / Business Name)',
      recipientPlaceholder: 'e.g., Person / Restaurant Name',
      platformLabel: 'Choose Sharing Platform',
      btnShare: 'Share Now',
      successCopy: 'Link copied to clipboard! Shared logged.',
      successShared: 'Redirecting to share... Activity logged.',
      validationErr: 'Please enter to whom you are sending this link.'
    },
    kn: {
      title: 'ಎಂಎಂ ಸಲ್ಯೂಷನ್ ಹಂಚಿಕೊಳ್ಳಿ',
      desc: 'ನಿಮ್ಮ ಸ್ನೇಹಿತರು, ಚಿಲ್ಲರೆ ಗ್ರಾಹಕರು ಅಥವಾ ರೆಸ್ಟೋರೆಂಟ್ ಮಾಲೀಕರಿಗೆ ಪ್ರೀಮಿಯಂ ಕಸ್ಟಮ್ ನೀರಿನ ಬಾಟಲಿಗಳನ್ನು ಆರ್ಡರ್ ಮಾಡಲು ಸಹಾಯ ಮಾಡಿ!',
      recipientLabel: 'ನೀವು ಯಾರಿಗೆ ಕಳುಹಿಸುತ್ತಿದ್ದೀರಿ (ವ್ಯಕ್ತಿ / ವ್ಯವಹಾರದ ಹೆಸರು)',
      recipientPlaceholder: 'ಉದಾ: ವ್ಯಕ್ತಿ / ರೆಸ್ಟೋರೆಂಟ್ ಹೆಸರು',
      platformLabel: 'ಹಂಚಿಕೊಳ್ಳುವ ವೇದಿಕೆಯನ್ನು ಆರಿಸಿ',
      btnShare: 'ಈಗಲೇ ಹಂಚಿಕೊಳ್ಳಿ',
      successCopy: 'ಲಿಂಕ್ ಅನ್ನು ಕ್ಲಿಪ್‌ಬೋರ್ಡ್‌ಗೆ ನಕಲಿಸಲಾಗಿದೆ! ಹಂಚಿಕೆಯನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.',
      successShared: 'ಹಂಚಿಕೊಳ್ಳಲು ಮರುನಿರ್ದೇಶಿಸಲಾಗುತ್ತಿದೆ... ಚಟುವಟಿಕೆ ದಾಖಲಿಸಲಾಗಿದೆ.',
      validationErr: 'ನೀವು ಯಾರೊಂದಿಗೆ ಈ ಲಿಂಕ್ ಹಂಚಿಕೊಳ್ಳುತ್ತಿದ್ದೀರಿ ಎಂದು ನಮೂದಿಸಿ.'
    }
  }[language];

  const handleShare = async () => {
    if (!recipient.trim()) {
      toast.error(t.validationErr);
      return;
    }

    setIsSubmitting(true);
    const targetRecipient = recipient.trim();
    const shareMsg = `Check out MM Solution for premium custom-printed water bottles with high-quality branding! Order here: ${currentUrl}`;

    try {
      // Log the share event to the active session in Firestore
      await trackShareAction(platform, targetRecipient, currentUrl);

      if (platform === 'copy') {
        await navigator.clipboard.writeText(currentUrl);
        toast.success(t.successCopy);
      } else {
        let shareUrl = '';
        if (platform === 'whatsapp') {
          shareUrl = `https://wa.me/?text=${encodeURIComponent(shareMsg)}`;
        } else if (platform === 'telegram') {
          shareUrl = `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(shareMsg)}`;
        } else if (platform === 'sms') {
          shareUrl = `sms:?body=${encodeURIComponent(shareMsg)}`;
        }
        
        toast.success(t.successShared);
        window.open(shareUrl, '_blank');
      }

      setRecipient('');
      onClose();
    } catch (err) {
      console.error('Error logging/triggering share:', err);
      toast.error('Could not complete share operation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden relative animate-scale-up">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg leading-tight">{t.title}</h3>
              <p className="text-[10px] text-slate-500 font-medium">Link & Referral Tracker</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            {t.desc}
          </p>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
              {t.recipientLabel} <span className="text-rose-500">*</span>
            </label>
            <input 
              type="text" 
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder={t.recipientPlaceholder}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium placeholder-slate-400"
            />
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">
              {t.platformLabel}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlatform('whatsapp')}
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  platform === 'whatsapp' 
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-emerald-500" />
                WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setPlatform('telegram')}
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  platform === 'telegram' 
                    ? 'bg-sky-50 border-sky-500 text-sky-700 shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Send className="w-4 h-4 text-sky-500" />
                Telegram
              </button>
              <button
                type="button"
                onClick={() => setPlatform('sms')}
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  platform === 'sms' 
                    ? 'bg-purple-50 border-purple-500 text-purple-700 shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-purple-500" />
                SMS Text
              </button>
              <button
                type="button"
                onClick={() => setPlatform('copy')}
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  platform === 'copy' 
                    ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Copy className="w-4 h-4 text-blue-500" />
                Copy Link
              </button>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end">
          <button
            type="button"
            onClick={handleShare}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-blue-600 text-white font-black text-xs uppercase tracking-wider shadow-md hover:bg-blue-700 active:scale-95 transition-all cursor-pointer"
          >
            {isSubmitting ? 'Logging...' : t.btnShare}
          </button>
        </div>
      </div>
    </div>
  );
}
