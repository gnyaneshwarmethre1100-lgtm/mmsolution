import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OurWorkPhoto } from '../../types';
import { 
  Image as ImageIcon, ExternalLink, Plus, Layers, ShieldCheck, 
  Trash2, Eye, MapPin, ZoomOut, ZoomIn, X 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteGalleryPhotoWithFallback } from '../../lib/galleryStorage';
import { AddOurWorkPhotoModal } from '../AddOurWorkPhotoModal';
import { DeleteOurWorkConfirmModal } from '../DeleteOurWorkConfirmModal';

interface GalleryManagerProps {
  galleryPhotos: OurWorkPhoto[];
  setGalleryPhotos: React.Dispatch<React.SetStateAction<OurWorkPhoto[]>>;
  language: 'en' | 'kn';
  formatTime: (dateInput: any) => string;
}

export const GalleryManager: React.FC<GalleryManagerProps> = ({
  galleryPhotos,
  setGalleryPhotos,
  language,
  formatTime,
}) => {
  const navigate = useNavigate();
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [photoToDeleteForGallery, setPhotoToDeleteForGallery] = useState<OurWorkPhoto | null>(null);
  const [previewGalleryPhoto, setPreviewGalleryPhoto] = useState<OurWorkPhoto | null>(null);
  const [galleryZoomLevel, setGalleryZoomLevel] = useState<number>(1);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Gallery Toolbar */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-blue-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/30 text-blue-400 border border-blue-400/30 flex items-center justify-center shrink-0 shadow-inner">
            <ImageIcon className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-blue-500/30 text-blue-200 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-blue-400/30">
                Live Public Gallery Manager
              </span>
            </div>
            <h3 className="text-lg font-black text-white mt-0.5">
              {language === 'en' ? 'Our Work & Custom Bottles Showcase' : 'ನಮ್ಮ ಕೆಲಸ & ಕಸ್ಟಮ್ ಬಾಟಲಿಗಳ ಪ್ರದರ್ಶನ'}
            </h3>
            <p className="text-xs text-blue-200/80 font-medium">
              {language === 'en'
                ? 'Upload real photos of client bottles and restaurant table branding. Deletions apply immediately.'
                : 'ಗ್ರಾಹಕರ ಬಾಟಲಿಗಳ ಫೋಟೋಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಹೊಸ ಫೋಟೋಗಳು ನೇರವಾಗಿ ಪ್ರಕಟವಾಗುತ್ತವೆ.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => navigate('/our-work')}
            className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl border border-white/20 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'Open Public Page' : 'ಪುಟ ತೆರೆಯಿರಿ'}</span>
          </button>
          <button
            onClick={() => setGalleryModalOpen(true)}
            className="btn-creative-primary text-white font-black text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-blue-500/30 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{language === 'en' ? 'Upload New Photo' : 'ಹೊಸ ಫೋಟೋ ಅಪ್‌ಲೋಡ್'}</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 bg-sky-50 rounded-xl flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Published Photos</p>
            <p className="text-2xl font-black text-slate-900">{galleryPhotos.length}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Categories</p>
            <p className="text-2xl font-black text-slate-900">
              {new Set(galleryPhotos.map(p => p.type).filter(Boolean)).size}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Storage Sync</p>
            <p className="text-sm font-black text-emerald-700">Firestore & IndexedDB</p>
          </div>
        </div>
      </div>

      {/* Photos Showcase Grid */}
      {galleryPhotos.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <ImageIcon className="w-7 h-7" />
          </div>
          <h4 className="text-base font-extrabold text-slate-900 mb-1">
            {language === 'en' ? 'No Showcase Photos Published Yet' : 'ಇನ್ನೂ ಯಾವುದೇ ಫೋಟೋಗಳನ್ನು ಸೇರಿಸಲಾಗಿಲ್ಲ'}
          </h4>
          <p className="text-xs text-slate-500 mb-5">
            {language === 'en'
              ? 'All previous photos have been cleared as requested. Click below to add your first real project photo.'
              : 'ಹಿಂದಿನ ಎಲ್ಲಾ ಫೋಟೋಗಳನ್ನು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ. ಮೊದಲ ಫೋಟೋ ಸೇರಿಸಲು ಕೆಳಗೆ ಕ್ಲಿಕ್ ಮಾಡಿ.'}
          </p>
          <button
            onClick={() => setGalleryModalOpen(true)}
            className="btn-creative-primary text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'en' ? 'Add Photo Now' : 'ಈಗ ಫೋಟೋ ಸೇರಿಸಿ'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from(new Map(galleryPhotos.map((p, idx) => [p.id || `photo-${idx}`, p])).values()).map((photo, pIdx) => (
            <div
              key={`admin-gallery-${photo.id || pIdx}-${pIdx}`}
              onClick={() => {
                setPreviewGalleryPhoto(photo);
                setGalleryZoomLevel(1);
              }}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-lg hover:border-blue-200 transition-all cursor-pointer"
              title={language === 'en' ? 'Click to view full label details' : 'ಪೂರ್ಣ ಲೇಬಲ್ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಕ್ಲಿಕ್ ಮಾಡಿ'}
            >
              <div className="aspect-[16/10] w-full overflow-hidden relative bg-slate-950">
                <img
                  src={photo.url}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                
                {/* Hover Overlay with View Full Label CTA */}
                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  <span className="bg-white/95 text-slate-900 text-xs font-extrabold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xl transform translate-y-1 group-hover:translate-y-0 transition-transform">
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    {language === 'en' ? 'View Full Label' : 'ಪೂರ್ಣ ಲೇಬಲ್ ನೋಡಿ'}
                  </span>
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoToDeleteForGallery(photo);
                    }}
                    className="p-2 rounded-xl bg-red-600/90 hover:bg-red-700 text-white shadow-md transition-all cursor-pointer active:scale-95"
                    title="Delete photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="absolute bottom-2 left-3 z-10">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-black/70 backdrop-blur-xs text-sky-300 px-2 py-0.5 rounded border border-white/20">
                    {photo.type}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                    {photo.title}
                  </h4>
                  <p className="text-xs font-semibold text-blue-600 mt-0.5">
                    {photo.bottles}
                  </p>
                  {photo.location && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span>{photo.location}</span>
                    </p>
                  )}
                  {photo.description && (
                    <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic line-clamp-2">
                      "{photo.description}"
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Added: {formatTime(photo.created_at)}</span>
                  <span className="font-mono text-[10px]">{photo.id.substring(0, 10)}...</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Label / High-Res Showcase Lightbox Viewer Modal */}
      {previewGalleryPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fade-in"
          onClick={() => setPreviewGalleryPhoto(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[92vh] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col text-white"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-sky-400 bg-sky-950/80 px-2.5 py-0.5 rounded-md border border-sky-800/60">
                    {previewGalleryPhoto.type}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {previewGalleryPhoto.bottles}
                  </span>
                </div>
                <h3 className="text-base sm:text-xl font-extrabold text-white truncate">
                  {previewGalleryPhoto.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setGalleryZoomLevel(prev => (prev === 1 ? 1.6 : 1))}
                  className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Toggle zoom"
                >
                  {galleryZoomLevel > 1 ? <ZoomOut className="w-4 h-4 text-amber-400" /> : <ZoomIn className="w-4 h-4 text-sky-400" />}
                  <span className="hidden sm:inline">{galleryZoomLevel > 1 ? 'Reset Zoom' : 'Zoom In'}</span>
                </button>
                
                <a
                  href={previewGalleryPhoto.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                  title="Open full resolution image in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="hidden sm:inline">Open Full Size</span>
                </a>

                <button
                  onClick={() => setPreviewGalleryPhoto(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Uncropped Full Resolution Display */}
            <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-3 sm:p-6 min-h-[300px] max-h-[62vh]">
              <div className="relative max-w-full max-h-full flex items-center justify-center">
                <img
                  src={previewGalleryPhoto.url}
                  alt={previewGalleryPhoto.title}
                  style={{
                    transform: `scale(${galleryZoomLevel})`,
                    transition: 'transform 0.25s ease-out'
                  }}
                  className="max-h-[58vh] w-auto max-w-full object-contain rounded-xl shadow-2xl origin-center"
                />
              </div>
            </div>

            {/* Details Footer */}
            <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300 shrink-0">
              <div className="space-y-1 min-w-0">
                {previewGalleryPhoto.location && (
                  <p className="flex items-center gap-1.5 text-slate-300 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>{previewGalleryPhoto.location}</span>
                  </p>
                )}
                {previewGalleryPhoto.description && (
                  <p className="text-slate-400 text-xs italic">
                    "{previewGalleryPhoto.description}"
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] text-slate-400 self-end sm:self-auto shrink-0 font-mono">
                <span>Added: {formatTime(previewGalleryPhoto.created_at)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Admin Dashboard */}
      <AddOurWorkPhotoModal
        isOpen={galleryModalOpen}
        onClose={() => setGalleryModalOpen(false)}
        language={language}
        onPhotoAdded={(newPhoto) => {
          setGalleryPhotos(prev => [newPhoto, ...prev.filter(p => p.id !== newPhoto.id)]);
        }}
      />

      {/* Admin Password Verification Modal (PCWA) for Project Deletion in Admin Dashboard */}
      <DeleteOurWorkConfirmModal
        isOpen={Boolean(photoToDeleteForGallery)}
        onClose={() => setPhotoToDeleteForGallery(null)}
        onConfirmDelete={async () => {
          if (!photoToDeleteForGallery) return;
          await deleteGalleryPhotoWithFallback(photoToDeleteForGallery.id);
          setGalleryPhotos(prev => prev.filter(p => p.id !== photoToDeleteForGallery.id));
          toast.success(
            language === 'en'
              ? '🎉 Project photo deleted from Our Work successfully.'
              : '🎉 ಪ್ರಾಜೆಕ್ಟ್ ಫೋಟೋವನ್ನು ಗ್ಯಾಲರಿಯಿಂದ ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲಾಗಿದೆ.'
          );
          setPhotoToDeleteForGallery(null);
        }}
        photoTitle={photoToDeleteForGallery?.title || ''}
        photoUrl={photoToDeleteForGallery?.url}
        bottleSpec={photoToDeleteForGallery?.bottles}
        language={language}
      />
    </div>
  );
};
