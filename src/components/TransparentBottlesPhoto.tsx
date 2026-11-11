import React from 'react';
import generatedImage from '../assets/images/regenerated_image_1786882396040.png';
import localFallbackBottle from '../assets/transparent_bottles.png';

const REAL_BOTTLE_PHOTOS = [
  generatedImage,
  localFallbackBottle,
  'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1550572017-edf7a6279f67?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=800&q=80'
];

interface TransparentBottlesPhotoProps {
  className?: string;
}

export const TransparentBottlesPhoto: React.FC<TransparentBottlesPhotoProps> = ({ className = '' }) => {
  const [photoIndex, setPhotoIndex] = React.useState(0);
  const [hasFailedAll, setHasFailedAll] = React.useState(false);

  const handleImageError = () => {
    if (photoIndex < REAL_BOTTLE_PHOTOS.length - 1) {
      setPhotoIndex(prev => prev + 1);
    } else {
      setHasFailedAll(true);
    }
  };

  return (
    <div className={`relative flex flex-col items-center justify-between w-full h-full group/bottle ${className}`}>
      {!hasFailedAll ? (
        <div className="w-full h-full flex flex-col items-center justify-between gap-2.5 relative z-10">
          <div className="relative w-full h-[142px] sm:h-[152px] overflow-hidden rounded-[22px] bg-slate-950 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.35)] ring-1 ring-white/15">
            <img
              src={REAL_BOTTLE_PHOTOS[photoIndex]}
              alt="100% Medical Grade BPA Free Clear PET Water Bottles (500ml & 1L)"
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover/bottle:scale-105"
            />
            {/* Smooth inner vignette & glass sheen so edges blend seamlessly */}
            <div className="absolute inset-0 rounded-[22px] shadow-[inset_0_0_16px_rgba(2,6,23,0.45),inset_0_1px_1px_rgba(255,255,255,0.22)] pointer-events-none"></div>
          </div>
          <div className="w-full flex items-center justify-between px-1.5 pt-0.5 text-[10.5px] font-bold text-slate-600">
            <span className="inline-flex items-center gap-1.5 text-sky-700 font-extrabold">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
              500ml & 1L PET
            </span>
            <span className="text-slate-400">100% BPA Free</span>
          </div>
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center relative z-10 py-2">
          {/* Badge overlays */}
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider bg-sky-100 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-full shadow-2xs">
              BPA Free
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full shadow-2xs">
              Medical Grade PET
            </span>
          </div>

          {/* SVG Crystal Clear Transparent PET Bottle */}
          <svg 
            viewBox="0 0 160 320" 
            className="w-full h-auto max-h-[200px] sm:max-h-[220px] drop-shadow-xl filter"
            style={{ filter: 'drop-shadow(0 10px 15px rgba(2, 132, 199, 0.15))' }}
          >
            <defs>
              <linearGradient id="capGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0369a1" />
                <stop offset="30%" stopColor="#0284c7" />
                <stop offset="70%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0369a1" />
              </linearGradient>

              <linearGradient id="clearPetGlass" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0284c7" stopOpacity="0.35" />
                <stop offset="15%" stopColor="#e0f2fe" stopOpacity="0.2" />
                <stop offset="45%" stopColor="#ffffff" stopOpacity="0.05" />
                <stop offset="75%" stopColor="#38bdf8" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.4" />
              </linearGradient>

              <linearGradient id="pureWaterFill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.5" />
              </linearGradient>

              <linearGradient id="glassHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>

            <ellipse cx="80" cy="305" rx="38" ry="8" fill="#0284c7" opacity="0.18" />

            <path 
              d="M 52 110 Q 80 115 108 110 L 112 280 Q 112 296 96 298 L 64 298 Q 48 296 48 280 Z" 
              fill="url(#pureWaterFill)" 
            />

            <ellipse cx="80" cy="110" rx="28" ry="4" fill="#38bdf8" opacity="0.5" />
            <ellipse cx="80" cy="110" rx="26" ry="2" fill="#e0f2fe" opacity="0.8" />

            <circle cx="68" cy="180" r="2.5" fill="#ffffff" opacity="0.8" />
            <circle cx="92" cy="220" r="3.5" fill="#ffffff" opacity="0.7" />
            <circle cx="75" cy="250" r="2" fill="#ffffff" opacity="0.9" />
            <circle cx="86" cy="150" r="2" fill="#ffffff" opacity="0.8" />

            <path 
              d="
                M 68 30
                L 92 30
                L 93 48
                Q 93 54 98 62
                L 108 82
                Q 112 92 112 105
                L 112 280
                Q 112 298 96 300
                L 64 300
                Q 48 298 48 280
                L 48 105
                Q 48 92 52 82
                L 62 62
                Q 67 54 67 48
                Z
              "
              fill="url(#clearPetGlass)"
              stroke="#0284c7"
              strokeWidth="1.5"
              strokeOpacity="0.5"
            />

            <path d="M 48 140 Q 80 144 112 140" fill="none" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.3" />
            <path d="M 48 155 Q 80 159 112 155" fill="none" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.3" />
            <path d="M 48 170 Q 80 174 112 170" fill="none" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.3" />

            <path d="M 48 220 Q 80 224 112 220" fill="none" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.3" />
            <path d="M 48 235 Q 80 239 112 235" fill="none" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.3" />
            <path d="M 48 250 Q 80 254 112 250" fill="none" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.3" />

            <path 
              d="M 54 85 Q 52 110 52 280 L 60 280 Q 60 110 62 85 Z" 
              fill="url(#glassHighlight)" 
              opacity="0.85" 
            />

            <rect x="66" y="32" width="28" height="3" rx="1.5" fill="#38bdf8" opacity="0.6" />
            <rect x="65" y="38" width="30" height="3" rx="1.5" fill="#0284c7" opacity="0.5" />
            <rect x="64" y="44" width="32" height="4" rx="2" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.4" />

            <rect x="64" y="10" width="32" height="22" rx="4" fill="url(#capGradient)" stroke="#0369a1" strokeWidth="1" />
            <line x1="68" y1="12" x2="68" y2="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />
            <line x1="73" y1="12" x2="73" y2="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />
            <line x1="78" y1="12" x2="78" y2="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />
            <line x1="83" y1="12" x2="83" y2="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />
            <line x1="88" y1="12" x2="88" y2="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />
            <line x1="92" y1="12" x2="92" y2="30" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />

            <rect x="64" y="28" width="32" height="4" rx="1" fill="#0284c7" />
          </svg>

          <div className="text-center mt-1">
            <span className="text-xs font-black text-slate-900 tracking-tight block">
              Clear PET Bottle (1 Litre)
            </span>
            <span className="text-[10px] text-slate-500 font-bold block">
              100% Medical Grade • Crystal Clear
            </span>
          </div>
        </div>
      )}

    </div>
  );
};



