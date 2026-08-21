import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../store/useStore';
import { 
  ShieldCheck, Heart, Plus, Trash2, Image as ImageIcon, 
  MapPin, Sparkles, AlertCircle, Eye, ExternalLink, X, Tag, ZoomIn, ZoomOut
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { OurWorkPhoto } from '../types';
import { 
  hydrateGalleryPhotos, 
  deleteGalleryPhotoWithFallback 
} from '../lib/galleryStorage';
import { AddOurWorkPhotoModal } from '../components/AddOurWorkPhotoModal';
import { DeleteOurWorkConfirmModal } from '../components/DeleteOurWorkConfirmModal';

export default function OurWork() {
  const { language, user } = useStore();
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<OurWorkPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activePreviewPhoto, setActivePreviewPhoto] = useState<OurWorkPhoto | null>(null);
  const [photoToDelete, setPhotoToDelete] = useState<OurWorkPhoto | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [previewZoom, setPreviewZoom] = useState<number>(1);

  const isAdmin = user?.role === 'admin';

  const loadPhotos = async () => {
    try {
      const data = await hydrateGalleryPhotos();
      const unique = Array.from(new Map(data.map((p, idx) => [p.id || `photo-${idx}`, p])).values());
      setPhotos(unique);
    } catch (err) {
      console.warn('Notice loading Our Work photos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPhotos();

    const handleUpdate = (e: any) => {
      if (e.detail?.photos && Array.isArray(e.detail.photos)) {
        const unique = Array.from(new Map(e.detail.photos.map((p: any, idx: number) => [p.id || `photo-${idx}`, p])).values());
        setPhotos(unique as OurWorkPhoto[]);
      } else {
        loadPhotos();
      }
    };

    window.addEventListener('mm_gallery_updated', handleUpdate);
    return () => window.removeEventListener('mm_gallery_updated', handleUpdate);
  }, []);

  const handleExecuteDelete = async () => {
    if (!photoToDelete) return;
    try {
      await deleteGalleryPhotoWithFallback(photoToDelete.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photoToDelete.id));
      toast.success(
        language === 'en'
          ? '🎉 Photo removed from Our Work successfully.'
          : '🎉 ಫೋಟೋವನ್ನು ನಮ್ಮ ಕೆಲಸ ವಿಭಾಗದಿಂದ ಅಳಿಸಲಾಗಿದೆ.'
      );
      setPhotoToDelete(null);
    } catch (err) {
      console.error('Delete photo error:', err);
      toast.error(language === 'en' ? 'Failed to delete photo.' : 'ಫೋಟೋ ಅಳಿಸಲು ವಿಫಲವಾಗಿದೆ.');
    }
  };

  const categories = Array.from(new Set(photos.map((p) => p.type).filter(Boolean)));

  const filteredPhotos = filter === 'all' 
    ? photos 
    : photos.filter((p) => p.type === filter);

  const t = {
    en: {
      tag: 'Custom Brand Showcase',
      title: 'YOUR BRAND, OUR BOTTLES',
      subtitle: 'See how restaurants, cafés, hotels, and events turn ordinary water bottles into a professional part of their brand.',
      ctaHeading: 'Ready to elevate your brand?',
      ctaSub: 'Join restaurants, hotels, and event organizers that trust MM Solution for custom branded water bottles.',
      ctaButton: 'Design & Order Your Bottles',
      clientTag: 'Verified Partner',
      adminBarTitle: 'Admin Showcase Manager',
      adminBarSub: 'You have full permission to add new client showcases, upload real bottle photos, and manage the gallery.',
      addPhotoBtn: 'Add New Photo',
      allFilter: 'All Projects',
      noPhotosTitle: 'No Photos in Our Work Yet',
      noPhotosDesc: 'Showcase photos will appear here as new client bottle projects are published.',
      adminUploadFirst: 'Upload Your First Project Photo',
      deleteBtn: 'Delete',
      location: 'Location:',
      spec: 'Bottle Spec:'
    },
    kn: {
      tag: 'ಕಸ್ಟಮ್ ಬ್ರ್ಯಾಂಡಿಂಗ್ ಪ್ರದರ್ಶನ',
      title: 'YOUR BRAND, OUR BOTTLES',
      subtitle: 'ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು, ಕೆಫೆಗಳು, ಹೋಟೆಲ್‌ಗಳು ಮತ್ತು ಕಾರ್ಯಕ್ರಮಗಳು ಸಾಮಾನ್ಯ ನೀರಿನ ಬಾಟಲಿಗಳನ್ನು ತಮ್ಮ ಬ್ರ್ಯಾಂಡ್‌ನ ವೃತ್ತಿಪರ ಭಾಗವಾಗಿ ಹೇಗೆ ಪರಿವರ್ತಿಸುತ್ತವೆ ಎಂಬುದನ್ನು ನೋಡಿ.',
      ctaHeading: 'ನಿಮ್ಮ ಬ್ರ್ಯಾಂಡ್ ಅನ್ನು ಹೆಚ್ಚಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
      ctaSub: 'ಕಸ್ಟಮ್ ವಾಟರ್ ಬಾಟಲಿಗಳಿಗಾಗಿ MM Solution ಅನ್ನು ನಂಬುವ ನೂರಾರು ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು ಮತ್ತು ಸಂಸ್ಥೆಗಳೊಂದಿಗೆ ಸೇರಿ.',
      ctaButton: 'ನಿಮ್ಮ ಬಾಟಲಿಗಳನ್ನು ಆರ್ಡರ್ ಮಾಡಿ',
      clientTag: 'ಪರಿಶೀಲಿಸಿದ ಪಾಲುದಾರ',
      adminBarTitle: 'ಅಡ್ಮಿನ್ ಫೋಟೋ ಮ್ಯಾನೇಜರ್',
      adminBarSub: 'ಹೊಸ ಪ್ರಾಜೆಕ್ಟ್ ಫೋಟೋಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಮತ್ತು ಗ್ಯಾಲರಿ ನಿರ್ವಹಿಸಲು ನಿಮಗೆ ಅಧಿಕಾರವಿದೆ.',
      addPhotoBtn: 'ಹೊಸ ಫೋಟೋ ಸೇರಿಸಿ',
      allFilter: 'ಎಲ್ಲಾ ಪ್ರಾಜೆಕ್ಟ್‌ಗಳು',
      noPhotosTitle: 'ಇನ್ನೂ ಯಾವುದೇ ಫೋಟೋಗಳನ್ನು ಸೇರಿಸಲಾಗಿಲ್ಲ',
      noPhotosDesc: 'ಹೊಸ ಕಸ್ಟಮ್ ಬಾಟಲ್ ಪ್ರಾಜೆಕ್ಟ್‌ಗಳನ್ನು ಪ್ರಕಟಿಸಿದಾಗ ಫೋಟೋಗಳು ಇಲ್ಲಿ ಗೋಚರಿಸುತ್ತವೆ.',
      adminUploadFirst: 'ನಿಮ್ಮ ಮೊದಲ ಪ್ರಾಜೆಕ್ಟ್ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
      deleteBtn: 'ಅಳಿಸಿ',
      location: 'ಸ್ಥಳ:',
      spec: 'ಬಾಟಲಿ ವಿವರಣೆ:'
    }
  }[language];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Admin Access & Upload Toolbar (Only visible to Admin) */}
        {isAdmin && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-10 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-400/30 flex items-center justify-center shrink-0 shadow-inner">
                <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-blue-500/30 text-blue-200 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-blue-400/30">
                    Admin Access Granted
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white mt-0.5">
                  {t.adminBarTitle}
                </h3>
                <p className="text-xs text-blue-200/80 font-medium">
                  {t.adminBarSub}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              id="admin-add-photo-btn"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-lg shadow-emerald-950/40 transition-all cursor-pointer active:scale-95 border-none"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{t.addPhotoBtn}</span>
            </button>
          </motion.div>
        )}

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{t.tag}</span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-white mb-4 tracking-tight"
          >
            {t.title}
          </motion.h1>

          <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl mx-auto">
            {t.subtitle}
          </p>

          {/* Category Filter Pills (if multiple categories exist) */}
          {categories.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  filter === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.allFilter} ({photos.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    filter === cat
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cat} ({photos.filter((p) => p.type === cat).length})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Gallery Grid or Empty State */}
        {loading ? (
          <div className="py-20 text-center text-slate-500 font-medium text-sm flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Loading gallery showcases...</span>
          </div>
        ) : filteredPhotos.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-800/80 rounded-3xl p-10 sm:p-14 text-center border border-slate-200 dark:border-slate-700 shadow-sm max-w-xl mx-auto my-6"
          >
            <div className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4 border border-blue-100 dark:border-blue-800">
              <ImageIcon className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-2">
              {t.noPhotosTitle}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
              {t.noPhotosDesc}
            </p>
            {isAdmin && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="btn-creative-primary text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-2xl shadow-lg shadow-blue-500/25 transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>{t.adminUploadFirst}</span>
              </button>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from(new Map(filteredPhotos.map((p, idx) => [p.id || `photo-${idx}`, p])).values()).map((item, idx) => (
              <motion.div
                key={`ourwork-item-${item.id || idx}-${idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className="group relative bg-white dark:bg-slate-800 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl border border-slate-100 dark:border-slate-700/60 transition-all duration-300 flex flex-col"
              >
                {/* Photo Image Card */}
                <div 
                  className="aspect-[4/3] w-full overflow-hidden relative cursor-pointer"
                  onClick={() => setActivePreviewPhoto(item)}
                >
                  <img
                    src={item.url}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

                  {/* Top verified partner badge */}
                  <div className="absolute top-4 left-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-xs font-semibold px-2.5 py-1 rounded-full text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shadow-sm">
                    <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                    <span>{t.clientTag}</span>
                  </div>

                  {/* Admin Delete Action Button */}
                  {isAdmin && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoToDelete(item);
                      }}
                      title={t.deleteBtn}
                      className="absolute top-4 right-4 p-2 rounded-xl bg-red-600/90 hover:bg-red-700 text-white shadow-md transition-all cursor-pointer active:scale-90"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  {/* Bottom Image Overlay Details */}
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-sky-300 bg-sky-950/60 backdrop-blur-xs px-2 py-0.5 rounded-md border border-sky-400/20">
                      {item.type}
                    </span>
                    <h3 className="text-lg font-bold text-white drop-shadow-sm mt-1.5">
                      {item.title}
                    </h3>
                    {item.location && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-300 mt-0.5">
                        <MapPin className="w-3 h-3 text-rose-400" />
                        <span>{item.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Specification */}
                <div className="p-4 bg-white dark:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 mt-auto">
                  <span className="font-medium text-slate-500 dark:text-slate-400">{t.spec}</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{item.bottles}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Full Image / Label Preview Modal */}
        {activePreviewPhoto && (
          <AnimatePresence>
            <div 
              onClick={() => {
                setActivePreviewPhoto(null);
                setPreviewZoom(1);
              }}
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="relative max-w-4xl w-full max-h-[92vh] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col text-white"
              >
                {/* Header Controls */}
                <div className="p-4 sm:p-5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-sky-400 bg-sky-950/80 px-2.5 py-0.5 rounded-md border border-sky-800/60">
                        {activePreviewPhoto.type}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        {activePreviewPhoto.bottles}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-xl font-black text-white truncate">
                      {activePreviewPhoto.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setPreviewZoom(prev => (prev === 1 ? 1.6 : 1))}
                      className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      title="Toggle zoom"
                    >
                      {previewZoom > 1 ? <ZoomOut className="w-4 h-4 text-amber-400" /> : <ZoomIn className="w-4 h-4 text-sky-400" />}
                      <span className="hidden sm:inline">{previewZoom > 1 ? 'Reset Zoom' : 'Zoom In'}</span>
                    </button>
                    
                    <a
                      href={activePreviewPhoto.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      title="Open full image in new tab"
                    >
                      <ExternalLink className="w-4 h-4 text-blue-400" />
                      <span className="hidden sm:inline">Open Full Size</span>
                    </a>

                    <button
                      onClick={() => {
                        setActivePreviewPhoto(null);
                        setPreviewZoom(1);
                      }}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Uncropped Full Viewport Display */}
                <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-3 sm:p-6 min-h-[300px] max-h-[62vh]">
                  <div className="relative max-w-full max-h-full flex items-center justify-center">
                    <img
                      src={activePreviewPhoto.url}
                      alt={activePreviewPhoto.title}
                      style={{
                        transform: `scale(${previewZoom})`,
                        transition: 'transform 0.25s ease-out'
                      }}
                      className="max-h-[58vh] w-auto max-w-full object-contain rounded-xl shadow-2xl origin-center"
                    />
                  </div>
                </div>

                {/* Footer Details */}
                <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
                  <div className="min-w-0 flex-1">
                    {activePreviewPhoto.location && (
                      <div className="flex items-center gap-1 text-xs text-slate-300 mb-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>{activePreviewPhoto.location}</span>
                      </div>
                    )}
                    {activePreviewPhoto.description && (
                      <p className="text-xs text-slate-300 italic bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                        "{activePreviewPhoto.description}"
                      </p>
                    )}
                  </div>

                  <Link
                    to="/order"
                    onClick={() => {
                      setActivePreviewPhoto(null);
                      setPreviewZoom(1);
                    }}
                    className="btn-creative-primary text-white font-bold text-xs px-5 py-2.5 rounded-xl whitespace-nowrap shadow-md cursor-pointer shrink-0"
                  >
                    Order Similar Bottles
                  </Link>
                </div>
              </motion.div>
            </div>
          </AnimatePresence>
        )}

        {/* Trust Banner / Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-16 bg-gradient-to-r from-blue-600 to-sky-500 rounded-3xl p-8 md:p-12 text-center text-white shadow-xl relative overflow-hidden"
        >
          <div className="relative z-10">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-inner">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold mb-3">{t.ctaHeading}</h2>
            <p className="text-blue-100 mb-8 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
              {t.ctaSub}
            </p>
            <Link
              to="/order"
              className="inline-flex items-center gap-2 bg-white text-blue-600 font-extrabold text-sm md:text-base px-8 py-3.5 rounded-xl shadow-lg hover:shadow-2xl hover:scale-105 transition-all"
            >
              {t.ctaButton}
            </Link>
          </div>
          
          <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-sky-300/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />
        </motion.div>

        {/* Add Photo Modal for Admin */}
        <AddOurWorkPhotoModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          language={language}
          onPhotoAdded={(newPhoto) => {
            setPhotos((prev) => [newPhoto, ...prev.filter((p) => p.id !== newPhoto.id)]);
          }}
        />

        {/* Admin Password Verification Modal (PCWA) for Project Deletion */}
        <DeleteOurWorkConfirmModal
          isOpen={Boolean(photoToDelete)}
          onClose={() => setPhotoToDelete(null)}
          onConfirmDelete={handleExecuteDelete}
          photoTitle={photoToDelete?.title || ''}
          photoUrl={photoToDelete?.url}
          bottleSpec={photoToDelete?.bottles}
          language={language}
        />

      </div>
    </div>
  );
}
