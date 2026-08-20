import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, Share2, PlusSquare, MoreVertical, Compass, ExternalLink, X, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';

interface PWAInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'kn';
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
}

export const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({
  isOpen,
  onClose,
  language,
  isIOS,
  isAndroid,
  isInAppBrowser,
}) => {
  if (!isOpen) return null;

  const t = {
    en: {
      title: isIOS ? 'Add to iPhone / iPad Home Screen' : isInAppBrowser ? 'Open in Browser to Install' : 'Add to Android Home Screen',
      subtitle: isIOS 
        ? 'Install MM Solution directly on your Apple device in 2 simple taps.' 
        : isInAppBrowser 
        ? 'In-app browsers restrict installations. Open in Chrome or Safari to install in 1 click.'
        : 'Follow these quick steps to add the app icon directly to your mobile home screen.',
      inAppNotice: 'You are currently inside an in-app browser (Instagram/Facebook/Telegram).',
      inAppStep1: 'Tap the three dots (⋮ or ⋯) in the top-right or bottom corner.',
      inAppStep2: 'Select "Open in Chrome" or "Open in Safari / Default Browser".',
      inAppStep3: 'Then tap "Install to Home Screen" to finish.',
      iosStep1: 'Tap the Share icon (📤) in Safari\'s bottom navigation bar.',
      iosStep2: 'Scroll down the share sheet and tap "Add to Home Screen" (➕).',
      iosStep3: 'Tap "Add" in the top right corner. The MM Solution app will appear on your home screen!',
      androidStep1: 'Tap the three vertical dots (⋮) in the top-right corner of Chrome.',
      androidStep2: 'Tap "Install app" or "Add to Home screen".',
      androidStep3: 'Confirm by tapping "Install". The app will appear in your app drawer!',
      gotIt: 'Got It, Let\'s Do It!',
      safetyNote: 'No APK downloads or file extraction required. 100% official PWA.',
    },
    kn: {
      title: isIOS ? 'ಐಫೋನ್ ಮುಖಪುಟಕ್ಕೆ ಸೇರಿಸಿ' : isInAppBrowser ? 'ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಲು ಬ್ರೌಸರ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ' : 'ಆಂಡ್ರಾಯ್ಡ್ ಮುಖಪುಟಕ್ಕೆ ಸೇರಿಸಿ',
      subtitle: isIOS 
        ? 'ನಿಮ್ಮ ಆಪಲ್ ಸಾಧನದಲ್ಲಿ MM Solution ಆ್ಯಪ್ ಅನ್ನು ಸುಲಭವಾಗಿ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ.' 
        : isInAppBrowser 
        ? 'ಇನ್-ಆ್ಯಪ್ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಲು ನಿರ್ಬಂಧವಿದೆ. Chrome ನಲ್ಲಿ ತೆರೆಯಿರಿ.'
        : 'ನಿಮ್ಮ ಮೊಬೈಲ್ ಮುಖಪುಟಕ್ಕೆ ಆ್ಯಪ್ ಐಕಾನ್ ಸೇರಿಸಲು ಈ ಕೆಳಗಿನ ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ.',
      inAppNotice: 'ನೀವು ಇನ್-ಆ್ಯಪ್ ಬ್ರೌಸರ್‌ನಲ್ಲಿದ್ದೀರಿ.',
      inAppStep1: 'ಮೇಲ್ಭಾಗದ ಮೂರು ಚುಕ್ಕೆಗಳನ್ನು (⋮) ಕ್ಲಿಕ್ ಮಾಡಿ.',
      inAppStep2: '"Open in Chrome" ಅಥವಾ "Open in Browser" ಆಯ್ಕೆಮಾಡಿ.',
      inAppStep3: 'ನಂತರ ಸುಲಭವಾಗಿ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ.',
      iosStep1: 'ಸಫಾರಿ ಕೆಳಭಾಗದಲ್ಲಿರುವ Share ಐಕಾನ್ (📤) ಒತ್ತಿರಿ.',
      iosStep2: 'ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ "Add to Home Screen" (➕) ಕ್ಲಿಕ್ ಮಾಡಿ.',
      iosStep3: 'ಮೇಲಿನ ಬಲಬದಿಯಲ್ಲಿರುವ "Add" ಕ್ಲಿಕ್ ಮಾಡಿ!',
      androidStep1: 'Chrome ಬ್ರೌಸರ್ ಮೇಲಿನ ಮೂರು ಚುಕ್ಕೆಗಳನ್ನು (⋮) ಒತ್ತಿರಿ.',
      androidStep2: '"Install app" ಅಥವಾ "Add to Home screen" ಆಯ್ಕೆಮಾಡಿ.',
      androidStep3: '"Install" ಕ್ಲಿಕ್ ಮಾಡಿ. ಆ್ಯಪ್ ನಿಮ್ಮ ಮೊಬೈಲ್‌ನಲ್ಲಿ ರೆಡಿಯಾಗುತ್ತದೆ!',
      gotIt: 'ಅರ್ಥವಾಯಿತು',
      safetyNote: 'ಯಾವುದೇ ಮ್ಯಾನುವಲ್ ಫೈಲ್ ಅಗತ್ಯವಿಲ್ಲ. 100% ಸುರಕ್ಷಿತ.',
    }
  }[language];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-teal-500 p-6 text-white relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 shadow-inner">
                <Smartphone className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-sky-100">
                  <Sparkles className="w-3 h-3 text-amber-300" /> Easy 1-Click Guide
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">{t.title}</h3>
              </div>
            </div>
            <p className="text-xs text-sky-100 font-medium leading-relaxed">{t.subtitle}</p>
          </div>

          <div className="p-6 space-y-4">
            {/* IN-APP BROWSER ALERT */}
            {isInAppBrowser && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <div className="font-bold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
                  <Compass className="w-4 h-4" />
                  {t.inAppNotice}
                </div>
                <div className="space-y-2 text-[11px] pt-1">
                  <div className="flex items-start gap-2">
                    <span className="font-black bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px]">1</span>
                    <span>{t.inAppStep1}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-black bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px]">2</span>
                    <span>{t.inAppStep2}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-black bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px]">3</span>
                    <span>{t.inAppStep3}</span>
                  </div>
                </div>
              </div>
            )}

            {/* IOS SAFARI STEPS */}
            {isIOS && !isInAppBrowser && (
              <div className="space-y-3">
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Step 1: Tap Share</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.iosStep1}</div>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Step 2: Add to Home Screen</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.iosStep2}</div>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Step 3: Confirm "Add"</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.iosStep3}</div>
                  </div>
                </div>
              </div>
            )}

            {/* ANDROID / CHROME STEPS */}
            {!isIOS && !isInAppBrowser && (
              <div className="space-y-3">
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <MoreVertical className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Step 1: Open Menu</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.androidStep1}</div>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Step 2: Tap Install App</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.androidStep2}</div>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Step 3: Instant Launch</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">{t.androidStep3}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={onClose}
                className="w-full bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t.gotIt}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[10px] text-center text-slate-400 mt-2.5">
                {t.safetyNote}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
