import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, Image as ImageIcon, Sparkles, Check, AlertCircle, Plus, MapPin, Tag, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { compressImageFile, saveGalleryPhotoWithFallback } from '../lib/galleryStorage';
import { OurWorkPhoto } from '../types';

interface AddOurWorkPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'en' | 'kn';
  onPhotoAdded?: (photo: OurWorkPhoto) => void;
}

export const AddOurWorkPhotoModal: React.FC<AddOurWorkPhotoModalProps> = ({
  isOpen,
  onClose,
  language,
  onPhotoAdded
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'url'>('upload');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Fine Dining & Restaurant');
  const [bottles, setBottles] = useState('500ml Custom Printed Label');
  const [location, setLocation] = useState('Bidar, Karnataka');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setImagePreview(null);
    setImageUrl('');
    setTitle('');
    setType('Fine Dining & Restaurant');
    setBottles('500ml Custom Printed Label');
    setLocation('Bidar, Karnataka');
    setDescription('');
    setIsSubmitting(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error(language === 'en' ? 'Please upload an image file (PNG, JPG, WebP).' : 'ದಯವಿಟ್ಟು ಚಿತ್ರ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.');
      return;
    }

    try {
      toast.loading(language === 'en' ? 'Optimizing photo...' : 'ಚಿತ್ರ ಸಂಸ್ಕರಿಸಲಾಗುತ್ತಿದೆ...', { id: 'img-compress' });
      const compressed = await compressImageFile(file, 1200, 0.82);
      setImagePreview(compressed);
      toast.success(language === 'en' ? 'Photo ready!' : 'ಚಿತ್ರ ಸಿದ್ಧವಾಗಿದೆ!', { id: 'img-compress' });
    } catch (err) {
      console.error('Image compression error:', err);
      toast.error(language === 'en' ? 'Failed to process image.' : 'ಚಿತ್ರ ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ವಿಫಲವಾಗಿದೆ.', { id: 'img-compress' });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalImage = activeTab === 'upload' ? imagePreview : imageUrl.trim();

    if (!finalImage) {
      toast.error(language === 'en' ? 'Please upload or provide a photo URL.' : 'ದಯವಿಟ್ಟು ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ URL ನೀಡಿ.');
      return;
    }

    if (!title.trim()) {
      toast.error(language === 'en' ? 'Please enter a title (e.g. Business/Restaurant name).' : 'ದಯವಿಟ್ಟು ಶೀರ್ಷಿಕೆ/ಬ್ಯುಸಿನೆಸ್ ಹೆಸರು ನಮೂದಿಸಿ.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { photo } = await saveGalleryPhotoWithFallback({
        url: finalImage,
        title: title.trim(),
        type: type.trim() || 'Custom Work',
        bottles: bottles.trim() || 'Custom Water Bottles',
        location: location.trim(),
        description: description.trim(),
        created_by: 'admin'
      });

      toast.success(
        language === 'en' 
          ? '🎉 New photo published to Our Work section!' 
          : '🎉 ನಮ್ಮ ಕೆಲಸ ವಿಭಾಗಕ್ಕೆ ಹೊಸ ಫೋಟೋ ಸೇರಿಸಲಾಗಿದೆ!'
      );

      if (onPhotoAdded) onPhotoAdded(photo);
      handleClose();
    } catch (err) {
      console.error('Failed to add photo:', err);
      toast.error(language === 'en' ? 'Failed to save photo.' : 'ಫೋಟೋ ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const t = {
    en: {
      modalTitle: 'Add Photo to Our Work',
      modalSubtitle: 'Upload photos of real customer bottles, restaurant table placements, and custom branding projects.',
      tabUpload: 'Upload File / Camera',
      tabUrl: 'Image Web Link (URL)',
      dropTitle: 'Click or Drag photo here',
      dropSub: 'Supports JPG, PNG, WebP (Auto-optimized for instant loading)',
      orChangePhoto: 'Change photo',
      titleLabel: 'Business / Client Name *',
      titlePlaceholder: 'e.g., Grand Royal Restaurant & Banquet',
      categoryLabel: 'Category / Occasion',
      bottleSpecLabel: 'Bottle Specification / Subtitle',
      bottleSpecPlaceholder: 'e.g., 500ml Custom Matte Black Label',
      locationLabel: 'City / Location',
      locationPlaceholder: 'e.g., Bidar, Karnataka',
      descLabel: 'Short Note / Description (Optional)',
      descPlaceholder: 'e.g., 500 custom bottles delivered for annual luxury event.',
      publishBtn: 'Publish Photo to Our Work',
      publishing: 'Publishing...',
      cancel: 'Cancel',
      catOptions: [
        'Fine Dining & Restaurant',
        'Boutique Coffee House & Cafe',
        'Luxury Hotel & Resort',
        'Weddings & Grand Banquets',
        'Corporate & Enterprise Event',
        'Sports, Fitness & Wellness',
        'Catering & Private Functions'
      ],
      bottleOptions: [
        '250ml Matte Finish Label',
        '300ml Minimalist Clear Label',
        '500ml Custom Glass-Finish Label',
        '1 Litre Premium White-Label',
        '2 Litre Family Pack Edition',
        'Personalized Event Edition'
      ]
    },
    kn: {
      modalTitle: 'ನಮ್ಮ ಕೆಲಸ ವಿಭಾಗಕ್ಕೆ ಫೋಟೋ ಸೇರಿಸಿ',
      modalSubtitle: 'ಗ್ರಾಹಕರ ಕಸ್ಟಮ್ ವಾಟರ್ ಬಾಟಲಿಗಳು ಮತ್ತು ಬ್ರ್ಯಾಂಡಿಂಗ್ ಪ್ರಾಜೆಕ್ಟ್‌ಗಳ ಫೋಟೋಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
      tabUpload: 'ಫೈಲ್ / ಕ್ಯಾಮೆರಾ ಅಪ್‌ಲೋಡ್',
      tabUrl: 'ವೆಬ್ ಲಿಂಕ್ (URL)',
      dropTitle: 'ಫೋಟೋ ಆಯ್ಕೆ ಮಾಡಲು ಇಲ್ಲಿ ಕ್ಲಿಕ್ ಮಾಡಿ',
      dropSub: 'JPG, PNG, WebP ಬೆಂಬಲಿಸುತ್ತದೆ',
      orChangePhoto: 'ಫೋಟೋ ಬದಲಾಯಿಸಿ',
      titleLabel: 'ಬ್ಯುಸಿನೆಸ್ / ಗ್ರಾಹಕರ ಹೆಸರು *',
      titlePlaceholder: 'ಉದಾ: ಶ್ರೀ ಕೃಷ್ಣ ಭವನ್ ರೆಸ್ಟೋರೆಂಟ್',
      categoryLabel: 'ವಿಭಾಗ / ಸಂದರ್ಭ',
      bottleSpecLabel: 'ಬಾಟಲಿ ವಿವರಣೆ',
      bottleSpecPlaceholder: 'ಉದಾ: 500ಮಿಲಿ ಕಸ್ಟಮ್ ಪ್ರಿಂಟೆಡ್ ಲೇಬಲ್',
      locationLabel: 'ನಗರ / ಸ್ಥಳ',
      locationPlaceholder: 'ಉದಾ: ಬೀದರ್, ಕರ್ನಾಟಕ',
      descLabel: 'ಹೆಚ್ಚುವರಿ ವಿವರಣೆ (ಐಚ್ಛಿಕ)',
      descPlaceholder: 'ಉದಾ: ವಾರ್ಷಿಕ ಸಮಾರಂಭಕ್ಕಾಗಿ ವಿತರಿಸಲಾದ 500 ಬಾಟಲಿಗಳು.',
      publishBtn: 'ಫೋಟೋ ಪ್ರಕಟಿಸಿ',
      publishing: 'ಪ್ರಕಟಿಸಲಾಗುತ್ತಿದೆ...',
      cancel: 'ರದ್ದುಗೊಳಿಸಿ',
      catOptions: [
        'ರೆಸ್ಟೋರೆಂಟ್ & ಡೈನಿಂಗ್',
        'ಕೆಫೆ & ಬೇಕರಿ',
        'ಹೋಟೆಲ್ & ರೆಸಾರ್ಟ್',
        'ವಿವಾಹ & ಸಮಾರಂಭಗಳು',
        'ಕಾರ್ಪೊರೇಟ್ ಕಾರ್ಯಕ್ರಮ',
        'ಕ್ಯಾಟರಿಂಗ್ ಸೇವೆಗಳು'
      ],
      bottleOptions: [
        '250ಮಿಲಿ ಮ್ಯಾಟ್ ಫಿನಿಶ್ ಲೇಬಲ್',
        '300ಮಿಲಿ ಕ್ಲಿಯರ್ ಲೇಬಲ್',
        '500ಮಿಲಿ ಕಸ್ಟಮ್ ಗ್ಲಾಸ್-ಫಿನಿಶ್ ಲೇಬಲ್',
        '1 ಲೀಟರ್ ಪ್ರೀಮಿಯಂ ವೈಟ್-ಲೇಬಲ್',
        '2 ಲೀಟರ್ ಫ್ಯಾಮಿಲಿ ಪ್ಯಾಕ್',
        'ವಿಶೇಷ ಕಾರ್ಯಕ್ರಮದ ಲೇಬಲ್'
      ]
    }
  }[language];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-sky-100 dark:border-slate-800 overflow-hidden my-8"
        >
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 p-6 text-white relative">
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-1.5">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl border border-white/30 text-white shadow-inner">
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider font-extrabold bg-white/20 px-2.5 py-0.5 rounded-full border border-white/20 text-sky-100">
                  Admin Showcase Tool
                </span>
                <h2 className="text-xl font-black tracking-tight text-white mt-0.5">
                  {t.modalTitle}
                </h2>
              </div>
            </div>
            <p className="text-xs text-sky-100 font-medium leading-relaxed max-w-lg mt-1">
              {t.modalSubtitle}
            </p>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {/* Image Input Switcher */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'upload'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.tabUpload}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('url')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'url'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{t.tabUrl}</span>
                </button>
              </div>

              {activeTab === 'upload' ? (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFile(e.target.files[0]);
                      }
                    }}
                  />

                  {imagePreview ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 group aspect-[16/9] max-h-56 bg-slate-950 flex items-center justify-center">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="bg-white text-slate-900 px-3.5 py-2 rounded-xl text-xs font-bold shadow-lg hover:bg-slate-100 transition-all cursor-pointer"
                        >
                          {t.orChangePhoto}
                        </button>
                        <button
                          type="button"
                          onClick={() => setImagePreview(null)}
                          className="bg-red-600 text-white p-2 rounded-xl text-xs font-bold shadow-lg hover:bg-red-700 transition-all cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2.5 ${
                        dragActive
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                          : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 bg-slate-50 dark:bg-slate-800/60'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          {t.dropTitle}
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium mt-0.5">
                          {t.dropSub}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImagePreview(e.target.value);
                    }}
                    placeholder="https://example.com/photo.jpg"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  {imageUrl && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-[16/9] max-h-48 bg-slate-900">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={() => toast.error('Invalid image URL')}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Title / Client Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.titleLabel}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.titlePlaceholder}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold"
              />
            </div>

            {/* Category / Type & Bottle Specification Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-blue-500" />
                  <span>{t.categoryLabel}</span>
                </label>
                <div className="space-y-1.5">
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                  >
                    {t.catOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{t.bottleSpecLabel}</span>
                </label>
                <select
                  value={bottles}
                  onChange={(e) => setBottles(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  {t.bottleOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* City / Location */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span>{t.locationLabel}</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.locationPlaceholder}
                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Short Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.descLabel}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.descPlaceholder}
                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition-all cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-creative-primary px-6 py-2.5 rounded-xl text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{isSubmitting ? t.publishing : t.publishBtn}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
