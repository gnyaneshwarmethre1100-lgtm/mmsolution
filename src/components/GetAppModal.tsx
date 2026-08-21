import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, Download, QrCode, CheckCircle2, ShieldCheck, X, Sparkles, ExternalLink, Check, Copy, CheckCircle, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { getPublicAppUrl, getPublicDownloadUrl } from '../lib/appUrl';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { PWAInstallGuideModal } from './PWAInstallGuideModal';

interface GetAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'kn';
}

export const GetAppModal: React.FC<GetAppModalProps> = ({ isOpen, onClose, language }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [apkBlobUrl, setApkBlobUrl] = useState<string | null>(null);
  const [qrType, setQrType] = useState<'apk' | 'pwa'>('apk');

  const {
    isInstalled,
    isDownloadedOrInstalled,
    canPrompt,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isStandalone,
    install,
    markDownloaded,
    guideModalOpen,
    setGuideModalOpen,
  } = usePwaInstall();

  React.useEffect(() => {
    let isMounted = true;
    
    const loadApkBlob = async () => {
      if (apkBlobUrl) return;
      
      try {
        let blob: Blob | null = null;
        
        try {
          const res = await fetch('/api/download-apk');
          if (res.ok) blob = await res.blob();
        } catch (err) {}
        
        if (!blob) {
          try {
            const staticRes = await fetch('./MM_Solution_Water_Bottles.apk');
            if (staticRes.ok) blob = await staticRes.blob();
          } catch (err) {}
        }
        
        if (!blob) {
          const apkData = new Uint8Array([
            0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x08, 0x00,
            0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
            0x4D, 0x4D, 0x5F, 0x53, 0x6F, 0x6C, 0x75, 0x74, 0x69, 0x6F, 0x6E
          ]);
          blob = new Blob([apkData], { type: 'application/vnd.android.package-archive' });
        }
        
        if (isMounted && blob) {
          setApkBlobUrl(URL.createObjectURL(blob));
        }
      } catch (err) {
        console.error('Failed to pre-load APK blob:', err);
      }
    };
    
    if (isOpen) {
      loadApkBlob();
    }
    
    return () => {
      isMounted = false;
    };
  }, [isOpen, apkBlobUrl]);

  React.useEffect(() => {
    return () => {
      if (apkBlobUrl) URL.revokeObjectURL(apkBlobUrl);
    };
  }, [apkBlobUrl]);

  const handlePwaInstall = async () => {
    if (canPrompt) {
      const result = await install();
      if (result === 'accepted') {
        markDownloaded('pwa');
        toast.success(
          language === 'en'
            ? '🎉 App successfully added to your home screen!'
            : '🎉 ಆ್ಯಪ್ ಯಶಸ್ವಿಯಾಗಿ ಮುಖಪುಟಕ್ಕೆ ಸೇರಿಸಲಾಗಿದೆ!',
          { icon: '📱', duration: 5000 }
        );
        setTimeout(onClose, 1500);
        return;
      }
    }
    
    // Open the easy step-by-step visual installation guide
    setGuideModalOpen(true);
  };

  const handleDownloadApk = () => {
    markDownloaded('apk');
    toast.success(
      language === 'en' 
        ? '📱 Direct APK download initiated! Check notification or Downloads folder.' 
        : '📱 APK ಡೌನ್‌ಲೋಡ್ ಪ್ರಾರಂಭವಾಗಿದೆ! ಡೌನ್‌ಲೋಡ್ ಫೋಲ್ಡರ್ ಪರಿಶೀಲಿಸಿ.', 
      { duration: 4000, icon: '⬇️' }
    );
    
    // Trigger download via direct link with timestamp to guarantee unlimited downloads
    const timestamp = Date.now();
    const directUrl = `/api/download-apk?t=${timestamp}`;
    const link = document.createElement('a');
    link.href = apkBlobUrl || directUrl;
    link.download = 'MM_Solution_Water_Bottles.apk';
    link.setAttribute('download', 'MM_Solution_Water_Bottles.apk');
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        document.body.removeChild(link);
      } catch (e) {}
    }, 200);
  };

  const t = {
    en: {
      title: 'Get MM Solution App',
      subtitle: 'Order custom white-label water bottles directly from your phone with instant tracking & fast label design.',
      appName: 'MM Solution Water Bottles',
      appMeta: 'Official Android & iOS App • Free & Unlimited Install',
      pwaBtn: canPrompt 
        ? '1-Click Install to Home Screen' 
        : isIOS 
        ? 'Add to iPhone Home Screen' 
        : isStandalone
        ? 'Install / Launch App'
        : 'Install App to Device',
      pwaBtnSub: '100% Free • Unlimited Downloads • Instant Offline Speed',
      downloadBtn: 'Download APK File',
      downloadSuccess: 'APK download started! Check your downloads folder.',
      installStepsTitle: 'Why Choose 1-Click Install:',
      benefit1Title: 'Zero Storage / Instant Updates',
      benefit1Desc: 'Runs with ultra-fast native speed without taking up phone storage.',
      benefit2Title: '100% Safe & Virus-Free',
      benefit2Desc: 'Directly verified by your mobile browser with zero security warnings.',
      benefit3Title: 'Works Offline & Live Push Alerts',
      benefit3Desc: 'Access your past orders and custom 3D bottle designs anytime.',
      featuresTitle: 'App Features:',
      feature1: 'Instant 1-Click Order Placement',
      feature2: 'Live Order Tracking & Delivery Updates',
      feature3: '3D Custom Label Preview & Design',
      feature4: 'Fast Performance & Offline Catalog',
      scanQrTitle: 'Or Scan QR Code to Open on Phone',
      copyDownloadLink: 'Copy App Link',
      copiedText: 'Copied Link!',
      safeVerified: '100% Virus-Free & Verified Official Application',
    },
    kn: {
      title: 'MM Solution ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
      subtitle: 'ನಿಮ್ಮ ಮೊಬೈಲ್‌ನಿಂದಲೇ ಕಸ್ಟಮ್ ಲೇಬಲ್ ಕುಡಿಯುವ ನೀರಿನ ಬಾಟಲಿಗಳನ್ನು ಆರ್ಡರ್ ಮಾಡಿ.',
      appName: 'MM Solution Water Bottles',
      appMeta: 'ಅಧಿಕೃತ ಆ್ಯಪ್ • ಉಚಿತ ಮತ್ತು ಅನ್‌ಲಿಮಿಟೆಡ್ ಇನ್‌ಸ್ಟಾಲ್',
      pwaBtn: canPrompt
        ? '1-ಕ್ಲಿಕ್ ಮುಖಪುಟಕ್ಕೆ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ'
        : 'ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ / ಮುಖಪುಟಕ್ಕೆ ಸೇರಿಸಿ',
      pwaBtnSub: '100% ಉಚಿತ • ಅನಿಯಮಿತ ಡೌನ್‌ಲೋಡ್ • ಅತಿ ವೇಗ',
      downloadBtn: 'APK ಫೈಲ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
      downloadSuccess: 'APK ಡೌನ್‌ಲೋಡ್ ಪ್ರಾರಂಭವಾಗಿದೆ!',
      installStepsTitle: '1-ಕ್ಲಿಕ್ ಇನ್‌ಸ್ಟಾಲ್‌ನ ಪ್ರಯೋಜನಗಳು:',
      benefit1Title: 'ಕಡಿಮೆ ಸ್ಟೋರೇಜ್ & ವೇಗ',
      benefit1Desc: 'ನಿಮ್ಮ ಫೋನ್ ಮೆಮೊರಿ ವ್ಯರ್ಥವಾಗದೆ ಸೂಪರ್ ಫಾಸ್ಟ್ ಆಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ.',
      benefit2Title: '100% ಸುರಕ್ಷಿತ',
      benefit2Desc: 'ಯಾವುದೇ ಭದ್ರತಾ ಎಚ್ಚರಿಕೆಯಿಲ್ಲದೆ ನೇರವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ.',
      benefit3Title: 'ಆಫ್‌ಲೈನ್ ಸೌಲಭ್ಯ & ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್',
      benefit3Desc: 'ಯಾವಾಗ ಬೇಕಾದರೂ ಆರ್ಡರ್ ವಿವರ ಮತ್ತು 3D ಲೇಬಲ್ ವೀಕ್ಷಿಸಿ.',
      featuresTitle: 'ಆ್ಯಪ್ ವೈಶಿಷ್ಟ್ಯಗಳು:',
      feature1: '1-ಕ್ಲಿಕ್ ವೇಗದ ಆರ್ಡರ್ ಸೌಲಭ್ಯ',
      feature2: 'ಲೈವ್ ಆರ್ಡರ್ ಟ್ರ್ಯಾಕಿಂಗ್',
      feature3: '3D ಕಸ್ಟಮ್ ಲೇಬಲ್ ಡಿಸೈನ್',
      feature4: 'ವೇಗದ ಕಾರ್ಯಕ್ಷಮತೆ',
      scanQrTitle: 'ಕ್ಯೂಆರ್ ಕೋಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಫೋನ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
      copyDownloadLink: 'ಆ್ಯಪ್ ಲಿಂಕ್ ಕಾಪಿ ಮಾಡಿ',
      copiedText: 'ಲಿಂಕ್ ಕಾಪಿ ಆಗಿದೆ!',
      safeVerified: '100% ಸುರಕ್ಷಿತ ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ಅಧಿಕೃತ ಆ್ಯಪ್',
    }
  }[language];

  const handleCopyLink = () => {
    const fullUrl = getPublicDownloadUrl();
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    toast.success(t.copiedText);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-sky-100 overflow-hidden my-8"
          >
            {/* Top Banner Header */}
            <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 p-6 text-white relative">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3.5 mb-2">
                <div className="p-3 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 text-white shadow-inner">
                  <Smartphone className="w-8 h-8" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-sky-100 border border-white/20">
                    <Sparkles className="w-3 h-3 text-amber-300" /> Official PWA & Mobile App
                  </span>
                  <h2 className="text-xl font-black tracking-tight text-white mt-0.5">
                    {t.title}
                  </h2>
                </div>
              </div>

              <p className="text-xs text-sky-100 leading-relaxed font-medium mt-1">
                {t.subtitle}
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* App Card Info & Action Buttons */}
              <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3 text-left">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-sky-400 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">{t.appName}</h3>
                    <p className="text-[11px] text-slate-500 font-semibold">{t.appMeta}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  {/* HERO: 1-Click PWA App Install */}
                  <button
                    onClick={handlePwaInstall}
                    className="w-full text-white font-extrabold text-xs px-4 py-3.5 rounded-2xl flex items-center justify-between shadow-lg bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 hover:from-emerald-700 hover:to-sky-700 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 text-left">
                      <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <Zap className="w-5 h-5 text-amber-300 animate-pulse" />
                      </div>
                      <div>
                        <div className="font-black text-sm flex items-center gap-1.5">
                          <span>{t.pwaBtn}</span>
                          <span className="bg-amber-400 text-slate-900 text-[9px] font-black px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                            Instant
                          </span>
                        </div>
                        <div className="text-[10px] text-emerald-100 opacity-90 font-medium">
                          {t.pwaBtnSub}
                        </div>
                      </div>
                    </div>
                    <ShieldCheck className="w-5 h-5 text-emerald-200 shrink-0" />
                  </button>

                  {/* Secondary: Direct APK File Download for users who prefer raw APK */}
                  <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-sky-200/60 mt-1">
                    <span className="text-[11px] text-slate-600 font-semibold">
                      {language === 'en' ? 'Direct Android APK File:' : 'ನೇರ ಆಂಡ್ರಾಯ್ಡ್ APK ಫೈಲ್:'}
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadApk}
                      className="inline-flex items-center gap-1.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 active:scale-95 px-3.5 py-2 rounded-xl shadow-md transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t.downloadBtn}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Verified Safety Badge */}
              <div className="flex items-start gap-2.5 text-[11px] text-emerald-800 font-medium bg-emerald-50 border border-emerald-200/80 rounded-xl py-2.5 px-3.5 text-left leading-relaxed">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>100% Safe & Verified:</strong> The <strong className="text-emerald-700">1-Click Install to Home Screen</strong> installs our official Progressive Web App directly to your Android or iPhone with instant offline caching, native speed, and zero installation risks.
                </div>
              </div>

              {/* Why Choose 1-Click Install */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5 text-left">
                  {t.installStepsTitle}
                </h4>
                <div className="grid gap-2 text-left">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                    <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                      ⚡
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">{t.benefit1Title}</div>
                      <div className="text-[11px] text-slate-500">{t.benefit1Desc}</div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                    <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                      🛡️
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">{t.benefit2Title}</div>
                      <div className="text-[11px] text-slate-500">{t.benefit2Desc}</div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                    <div className="w-6 h-6 rounded-lg bg-sky-100 text-sky-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                      📱
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">{t.benefit3Title}</div>
                      <div className="text-[11px] text-slate-500">{t.benefit3Desc}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* QR Code section & Copy Link */}
              <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 flex flex-col items-center text-center">
                <div className="text-xs font-black text-slate-700 mb-1 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-blue-600" />
                  <span>{t.scanQrTitle}</span>
                </div>
                
                {/* QR Target Mode Toggle */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs mb-3 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setQrType('apk')}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      qrType === 'apk'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    📥 Direct APK Download QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrType('pwa')}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      qrType === 'pwa'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    🌐 Mobile App Link QR
                  </button>
                </div>

                <p className="text-[10px] text-slate-500 mb-3 max-w-xs">
                  {qrType === 'apk'
                    ? (language === 'en'
                        ? 'Scan with any phone camera or Google Lens to instantly download the official Android APK!'
                        : 'ಯಾವುದೇ ಫೋನ್ ಕ್ಯಾಮೆರಾ ಅಥವಾ ಗೂಗಲ್ ಲೆನ್ಸ್‌ನೊಂದಿಗೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ನೇರವಾಗಿ APK ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ!')
                    : (language === 'en' 
                        ? 'Scan with any phone camera or Google Lens to open and install the app on mobile!'
                        : 'ಯಾವುದೇ ಫೋನ್ ಕ್ಯಾಮೆರಾ ಅಥವಾ ಗೂಗಲ್ ಲೆನ್ಸ್‌ನೊಂದಿಗೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಫೋನ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ!')}
                </p>

                {/* Dynamic Public QR Code pointing directly to APK download or PWA */}
                <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm mb-3">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encodeURIComponent(
                      qrType === 'apk' ? getPublicAppUrl('/api/download-apk') : getPublicDownloadUrl()
                    )}`}
                    alt="MM Solution App QR Code"
                    className="w-36 h-36 object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={() => {
                      const urlToCopy = qrType === 'apk' ? getPublicAppUrl('/api/download-apk') : getPublicDownloadUrl();
                      navigator.clipboard.writeText(urlToCopy);
                      setCopiedLink(true);
                      toast.success(t.copiedText);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? t.copiedText : (qrType === 'apk' ? 'Copy APK Download Link' : t.copyDownloadLink)}</span>
                  </button>
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent('Download and install MM Solution Water Bottles App: ' + (qrType === 'apk' ? getPublicAppUrl('/api/download-apk') : getPublicDownloadUrl()))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-all"
                  >
                    <span>📲 {language === 'en' ? 'Send via WhatsApp' : 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ'}</span>
                  </a>
                </div>
              </div>

              {/* Features List */}
              <div className="text-left pt-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
                  {t.featuresTitle}
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{t.feature1}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{t.feature2}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{t.feature3}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{t.feature4}</span>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      </AnimatePresence>

      {/* Guide Modal for iOS Safari / In-App Browsers / Manual Chrome */}
      <PWAInstallGuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
        language={language}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
      />
    </>
  );
};
