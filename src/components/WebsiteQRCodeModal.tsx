import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { 
  X, Download, Copy, Check, ExternalLink, QrCode, 
  Sparkles, Smartphone, Share2, Printer, Globe, CheckCircle2, Zap, Link2, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getPublicAppUrl } from '../lib/appUrl';
import { getShortUrl, getCleanDisplayUrl } from '../lib/urlShortener';

interface WebsiteQRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'en' | 'kn';
}

export const WebsiteQRCodeModal: React.FC<WebsiteQRCodeModalProps> = ({
  isOpen,
  onClose,
  language = 'en'
}) => {
  const [selectedRoute, setSelectedRoute] = useState<string>('/');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrSize, setQrSize] = useState<number>(256); // 256 for smallest/compact, 512 for medium, 1024 for HD
  const [shortUrlInfo, setShortUrlInfo] = useState<{ shortUrl: string; displayUrl: string; fullUrl: string }>({
    shortUrl: '',
    displayUrl: getCleanDisplayUrl('/'),
    fullUrl: getPublicAppUrl('/')
  });
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Compute final URL
  const currentPublicUrl = getPublicAppUrl(selectedRoute);

  // Fetch short URL whenever route changes
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setShortUrlInfo({
      shortUrl: '',
      displayUrl: getCleanDisplayUrl(selectedRoute),
      fullUrl: currentPublicUrl
    });

    getShortUrl(selectedRoute).then((info) => {
      if (isMounted) {
        setShortUrlInfo(info);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedRoute, currentPublicUrl]);

  // Generate QR Code pointing to the target URL (or shortened URL)
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsGenerating(true);

    const targetToEncode = shortUrlInfo.shortUrl || currentPublicUrl;

    QRCode.toDataURL(targetToEncode, {
      width: qrSize,
      margin: 2,
      color: {
        dark: '#0f172a', // Deep slate for crisp scanning
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate QR code', err);
        if (isMounted) {
          setIsGenerating(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentPublicUrl, shortUrlInfo.shortUrl, qrSize]);

  if (!isOpen) return null;

  const urlToCopy = shortUrlInfo.shortUrl || currentPublicUrl;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(urlToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = urlToCopy;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      toast.success(language === 'en' ? 'Short link copied!' : 'ಕಿರು ಲಿಂಕ್ ನಕಲಿಸಲಾಗಿದೆ!');
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      toast.error('Failed to copy link');
    }
  };

  const handleDownloadCleanQR = () => {
    if (!qrDataUrl) {
      toast.error('QR code not ready');
      return;
    }

    const routeName = selectedRoute === '/' ? 'home' : selectedRoute.replace('/', '');
    const filename = `mm-solution-qr-${routeName}-${qrSize}px.png`;

    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(language === 'en' ? `Smallest ${qrSize}px QR downloaded!` : `${qrSize}px QR ಕೋಡ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!`);
  };

  const handleDownloadPDF = async () => {
    try {
      const toastId = toast.loading(language === 'en' ? 'Generating high-resolution print PDF...' : 'HD PDF ರಚಿಸಲಾಗುತ್ತಿದೆ...');
      
      const targetToEncode = shortUrlInfo.shortUrl || currentPublicUrl;
      
      // Generate ultra high-definition 1200px QR with maximum error correction (Level H)
      // This ensures 100% scanner fidelity and zero quality reduction when printed
      const hdQrDataUrl = await QRCode.toDataURL(targetToEncode, {
        width: 1200,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        },
        errorCorrectionLevel: 'H'
      });

      // Create PDF in A4 Portrait mode (210mm x 297mm)
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: false
      });

      const pageWidth = doc.internal.pageSize.getWidth(); // 210
      const pageHeight = doc.internal.pageSize.getHeight(); // 297

      // 1. Top Hero Header (Dark Navy #0f172a)
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, pageWidth, 58, 'F');

      // Top cyan accent line
      doc.setFillColor(56, 189, 248);
      doc.rect(0, 56, pageWidth, 2, 'F');

      // Top Brand Label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(56, 189, 248); // Sky blue
      doc.text('MM SOLUTION', pageWidth / 2, 18, { align: 'center' });

      // Main Header Title
      doc.setFontSize(22);
      doc.setTextColor(255, 255, 255);
      doc.text('CUSTOM BRANDED WATER BOTTLES', pageWidth / 2, 28, { align: 'center' });

      // Subtitle
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(203, 213, 225);
      doc.text('Scan with any mobile camera to order and customize online', pageWidth / 2, 36, { align: 'center' });

      // Clean pill badge in header
      doc.setFillColor(30, 41, 59);
      doc.roundedRect(pageWidth / 2 - 35, 42, 70, 8, 4, 4, 'F');
      doc.setFontSize(9);
      doc.setTextColor(56, 189, 248);
      doc.text('Direct Order & Label Design Studio', pageWidth / 2, 47.5, { align: 'center' });

      // 2. White Center Card for QR Code (High scanner contrast)
      const cardW = 160;
      const cardH = 160;
      const cardX = (pageWidth - cardW) / 2; // 25
      const cardY = 66;

      // Soft shadow / border frame for card
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(cardX - 1, cardY - 1, cardW + 2, cardH + 2, 6, 6, 'F');

      doc.setFillColor(255, 255, 255);
      doc.roundedRect(cardX, cardY, cardW, cardH, 5, 5, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.8);
      doc.roundedRect(cardX, cardY, cardW, cardH, 5, 5, 'S');

      // Embed High-Definition QR Code (108mm x 108mm at 1200px = >300 DPI lossless print)
      const qrSizeMm = 108;
      const qrX = (pageWidth - qrSizeMm) / 2;
      const qrY = cardY + 8;
      doc.addImage(hdQrDataUrl, 'PNG', qrX, qrY, qrSizeMm, qrSizeMm, undefined, 'FAST');

      // QR Sub-heading inside card
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(15, 23, 42);
      doc.text('SCAN TO ORDER DIRECTLY', pageWidth / 2, cardY + 128, { align: 'center' });

      // Display short URL
      const displayShort = (shortUrlInfo.displayUrl || 'mmsolution.in').replace(/^https?:\/\//, '');
      doc.setFont('courier', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(2, 132, 199);
      doc.text(displayShort, pageWidth / 2, cardY + 138, { align: 'center' });

      // Camera compatibility tip
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('iOS Camera • Google Lens • WhatsApp • Any QR Scanner', pageWidth / 2, cardY + 146, { align: 'center' });

      // 3. Feature Highlights Section
      const featY = 233;
      const colW = (pageWidth - 40) / 3;

      const features = [
        { title: '100% Medical PET', desc: 'Crystal clear, food-grade bottles', x: 20 },
        { title: 'Ultra Filtered Water', desc: 'Multi-stage RO + UV purified', x: 20 + colW + 5 },
        { title: 'Custom Branding', desc: 'Weddings, events & businesses', x: 20 + (colW + 5) * 2 }
      ];

      features.forEach((feat) => {
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(feat.x, featY, colW - 5, 22, 3, 3, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.4);
        doc.roundedRect(feat.x, featY, colW - 5, 22, 3, 3, 'S');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(feat.title, feat.x + (colW - 5) / 2, featY + 8, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(feat.desc, feat.x + (colW - 5) / 2, featY + 15, { align: 'center' });
      });

      // 4. Footer Banner (Navy)
      const footerY = 262;
      doc.setFillColor(15, 23, 42);
      doc.rect(0, footerY, pageWidth, pageHeight - footerY, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text('MM SOLUTION - PREMIUM WATER BOTTLE STUDIO', pageWidth / 2, footerY + 12, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Instant Quote • High Quality Custom Printing • Doorstep Delivery', pageWidth / 2, footerY + 19, { align: 'center' });

      doc.setFontSize(8);
      doc.setTextColor(56, 189, 248);
      doc.text('Visit online at: ' + (shortUrlInfo.fullUrl || currentPublicUrl), pageWidth / 2, footerY + 26, { align: 'center' });

      // Save PDF file
      const routeName = selectedRoute === '/' ? 'home' : selectedRoute.replace('/', '');
      doc.save(`mm-solution-qr-flyer-${routeName}.pdf`);

      toast.dismiss(toastId);
      toast.success(language === 'en' ? 'Print-ready PDF downloaded!' : 'ಪ್ರಿಂಟ್-ರೆಡಿ PDF ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!');
    } catch (error) {
      console.error('Failed to generate PDF', error);
      toast.error('Failed to generate PDF');
    }
  };

  const handleDownloadMiniSticker = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Compact 480x480 mini tabletop sticker
    canvas.width = 480;
    canvas.height = 480;

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 480, 480);

    // Border
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 468, 468);

    // Top Header Badge
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 12, 456, 70);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('MM SOLUTION', 240, 56);

    // Draw QR
    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 100, 100, 280, 280);

      // Bottom subtext
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 20px sans-serif';
      ctx.fillText('SCAN TO ORDER', 240, 410);

      ctx.fillStyle = '#0284c7';
      ctx.font = '700 16px monospace';
      ctx.fillText((shortUrlInfo.displayUrl || 'mmsolution.in').replace(/^https?:\/\//, ''), 240, 440);

      const routeName = selectedRoute === '/' ? 'home' : selectedRoute.replace('/', '');
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `mm-solution-mini-sticker-${routeName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(language === 'en' ? 'Mini Tabletop Sticker downloaded!' : 'ಮಿನಿ ಸ್ಟಿಕ್ಕರ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!');
    };
    qrImg.src = qrDataUrl;
  };

  const handleDownloadBrandedFlyer = () => {
    if (!qrDataUrl) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High resolution 1080 x 1440 flyer card
    canvas.width = 1080;
    canvas.height = 1440;

    // 1. Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 1440);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(0.3, '#1e293b');
    gradient.addColorStop(1, '#0284c7');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1440);

    // Decorative top glow
    const radialGlow = ctx.createRadialGradient(540, 200, 50, 540, 200, 600);
    radialGlow.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
    radialGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = radialGlow;
    ctx.fillRect(0, 0, 1080, 600);

    // 2. Header / Brand
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 36px sans-serif';
    ctx.letterSpacing = '4px';
    ctx.fillText('MM SOLUTION', 540, 140);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 56px sans-serif';
    ctx.fillText('Custom Branded Water Bottles', 540, 220);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 28px sans-serif';
    ctx.fillText('Scan with your smartphone camera to design & order', 540, 280);

    // 3. White Card Container for QR Code
    const cardX = 140;
    const cardY = 340;
    const cardW = 800;
    const cardH = 860;
    const radius = 40;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 20;
    
    // Draw rounded rect
    ctx.beginPath();
    ctx.moveTo(cardX + radius, cardY);
    ctx.lineTo(cardX + cardW - radius, cardY);
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + radius);
    ctx.lineTo(cardX + cardW, cardY + cardH - radius);
    ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - radius, cardY + cardH);
    ctx.lineTo(cardX + radius, cardY + cardH);
    ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - radius);
    ctx.lineTo(cardX, cardY + radius);
    ctx.quadraticCurveTo(cardX, cardY, cardX + radius, cardY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Load & Draw QR Code Image inside White Card
    const qrImg = new Image();
    qrImg.onload = () => {
      // Draw QR in center of white card
      const qrSize = 580;
      const qrX = cardX + (cardW - qrSize) / 2;
      const qrY = cardY + 60;
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // Card subtext with clean short link
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 32px sans-serif';
      ctx.fillText('SCAN TO ORDER DIRECTLY', 540, cardY + 700);

      ctx.fillStyle = '#0284c7';
      ctx.font = '700 26px monospace';
      const displayShort = (shortUrlInfo.displayUrl || 'mmsolution.in').replace(/^https?:\/\//, '');
      ctx.fillText(displayShort, 540, cardY + 750);

      // 5. Footer info
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 26px sans-serif';
      ctx.fillText('⚡ 100% Medical-Grade PET • Multi-Stage Filtered Mineral Water', 540, 1280);

      ctx.fillStyle = '#bae6fd';
      ctx.font = '600 22px sans-serif';
      ctx.fillText('Instant Quote • High Quality Custom Branding • Fast Delivery', 540, 1330);

      // Trigger download
      const routeName = selectedRoute === '/' ? 'home' : selectedRoute.replace('/', '');
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `mm-solution-flyer-${routeName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(language === 'en' ? 'Branded flyer downloaded!' : 'ಫ್ಲೈಯರ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!');
    };
    qrImg.src = qrDataUrl;
  };

  const displayShortText = shortUrlInfo.displayUrl || getCleanDisplayUrl(selectedRoute);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      id="modal-website-qr-code"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 text-white p-3.5 sm:p-4.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shadow-inner shrink-0">
              <QrCode className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-black tracking-tight text-white">
                  {language === 'en' ? 'Website QR Code' : 'ವೆಬ್‌ಸೈಟ್ QR ಕೋಡ್'}
                </h2>
                <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border border-emerald-400/30 flex items-center gap-0.5">
                  <Zap className="w-2.5 h-2.5" />
                  Short URL
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-300 mt-0.5">
                {language === 'en' 
                  ? 'Scan with any mobile camera to open MM Solution directly' 
                  : 'ಯಾವುದೇ ಮೊಬೈಲ್ ಕ್ಯಾಮೆರಾದಿಂದ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
            id="btn-close-qr-modal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-3.5 sm:p-4.5 overflow-y-auto space-y-3.5 sm:space-y-4">
          {/* Target Page Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] sm:text-[11px] font-black text-slate-700 uppercase tracking-wider">
                {language === 'en' ? 'Target Page' : 'ಪುಟವನ್ನು ಆಯ್ಕೆಮಾಡಿ'}
              </label>
              <span className="text-[10px] text-slate-400 font-medium">Destination</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: '/', label: language === 'en' ? 'Home' : 'ಮುಖಪುಟ', icon: '🏠' },
                { id: '/order', label: language === 'en' ? 'Order Studio' : 'ಆರ್ಡರ್ ಸ್ಟುಡಿಯೋ', icon: '💧' },
                { id: '/gallery', label: language === 'en' ? 'Our Work' : 'ಕೆಲಸಗಳು', icon: '🖼️' },
                { id: '/my-orders', label: language === 'en' ? 'Track Orders' : 'ಟ್ರ್ಯಾಕ್', icon: '📦' },
              ].map((route) => (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => setSelectedRoute(route.id)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 border ${
                    selectedRoute === route.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span className="text-xs">{route.icon}</span>
                  <span className="truncate">{route.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* QR Code Size Selector (Smallest / Medium / HD) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] sm:text-[11px] font-black text-slate-700 uppercase tracking-wider">
                {language === 'en' ? 'QR Size & Quality' : 'QR ಗಾತ್ರ & ಗುಣಮಟ್ಟ'}
              </label>
              <span className="text-[10px] sm:text-[11px] font-bold text-blue-600">
                {qrSize === 256 ? 'Smallest (256px)' : qrSize === 512 ? 'Standard (512px)' : 'HD Print (1024px)'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { size: 256, label: language === 'en' ? 'Smallest' : 'ಚಿಕ್ಕದು', desc: '256px • Fast' },
                { size: 512, label: language === 'en' ? 'Standard' : 'ಸಾಮಾನ್ಯ', desc: '512px • Clear' },
                { size: 1024, label: language === 'en' ? 'HD Print' : 'HD ಪ್ರಿಂಟ್', desc: '1024px • Sharp' },
              ].map((item) => (
                <button
                  key={item.size}
                  type="button"
                  onClick={() => setQrSize(item.size)}
                  className={`p-1.5 sm:p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    qrSize === item.size
                      ? 'bg-blue-50/80 border-blue-500 shadow-2xs'
                      : 'bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] sm:text-xs font-extrabold text-slate-800">{item.label}</span>
                    {qrSize === item.size && <CheckCircle2 className="w-3 h-3 text-blue-600" />}
                  </div>
                  <span className="text-[9px] sm:text-[10px] text-slate-500 font-mono block mt-0.5">{item.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* QR Code Presentation Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col items-center justify-center text-center relative overflow-hidden">
            <div className="relative p-2.5 sm:p-3 bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
              {isGenerating ? (
                <div className="w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center text-slate-400">
                  <span className="animate-spin text-xl">⏳</span>
                </div>
              ) : qrDataUrl ? (
                <img 
                  src={qrDataUrl} 
                  alt="MM Solution Website QR Code" 
                  className="w-36 h-36 sm:w-44 sm:h-44 object-contain block mx-auto rounded-md"
                  id="img-website-qr-code"
                />
              ) : (
                <div className="w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center text-slate-400 text-xs">
                  Generating QR...
                </div>
              )}

              {/* Little Center Badge Overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-white rounded-lg shadow-sm border border-slate-200 flex items-center justify-center p-0.5">
                  <span className="text-[9px] sm:text-[10px] font-black text-blue-600">MM</span>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-slate-700">
              <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{language === 'en' ? 'Scan to open on smartphone' : 'ಮೊಬೈಲ್‌ನಲ್ಲಿ ತೆರೆಯಲು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'}</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Works directly with iOS Camera, Google Lens & any QR scanner
            </p>
          </div>

          {/* Ultra Short Clean Link Box with 1-Click Copy & Open */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-2.5 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2 overflow-hidden min-w-0">
              <div className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Link2 className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-blue-600">Direct Short Link</span>
                <span className="text-xs font-mono font-bold text-slate-900 truncate select-all" title={urlToCopy}>
                  {displayShortText}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer shadow-xs active:scale-95"
                id="btn-copy-qr-url"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? (language === 'en' ? 'Copied' : 'ನಕಲು!') : (language === 'en' ? 'Copy' : 'ನಕಲು')}</span>
              </button>
              <a
                href={urlToCopy}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center transition-colors shadow-2xs"
                title="Open short link in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Action Footer with Even Grid Buttons on Mobile & Desktop */}
        <div className="bg-slate-50 p-3 sm:p-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="order-2 sm:order-1 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-white transition-colors cursor-pointer text-center"
          >
            {language === 'en' ? 'Close' : 'ಮುಚ್ಚಿ'}
          </button>

          {/* 4 Action Buttons in a neat 2-column grid on mobile and flex row on desktop */}
          <div className="order-1 sm:order-2 grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2">
            {/* Download Print-Ready PDF */}
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer active:scale-95 border border-rose-400/30"
              id="btn-download-qr-pdf"
              title="Download crystal-clear, high-definition print-ready A4 PDF without scanner quality reduction"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{language === 'en' ? 'PDF Flyer' : 'PDF ಫ್ಲೈಯರ್'}</span>
            </button>

            {/* Download Mini Tabletop Sticker */}
            <button
              type="button"
              onClick={handleDownloadMiniSticker}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer active:scale-95"
              id="btn-download-mini-sticker"
              title="Download compact 480x480 tabletop sticker"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{language === 'en' ? 'Mini Sticker' : 'ಮಿನಿ ಸ್ಟಿಕ್ಕರ್'}</span>
            </button>

            {/* Download Standee Marketing Card */}
            <button
              type="button"
              onClick={handleDownloadBrandedFlyer}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer active:scale-95"
              id="btn-download-branded-flyer"
              title="Download print-ready marketing flyer PNG with logo and scan instructions"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">{language === 'en' ? 'Full Flyer' : 'ಫ್ಲೈಯರ್'}</span>
            </button>

            {/* Download Standard Clean QR Code */}
            <button
              type="button"
              onClick={handleDownloadCleanQR}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer active:scale-95"
              id="btn-download-clean-qr"
              title={`Download clean ${qrSize}px QR code image`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{language === 'en' ? `QR (${qrSize}px)` : `QR (${qrSize}px)`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

