import React from 'react';
import { Instagram, Phone, MapPin, QrCode, Droplets, Award, ShieldCheck, Utensils, Coffee, Wine, Sparkles, Building2, Eye } from 'lucide-react';
import { SampleRestaurantLabel } from './SampleRestaurantLabel';

export interface LabelData {
  name: string;
  tagline: string;
  phone: string;
  address: string;
  instagram: string;
  logoText: string;
  hasQr: boolean;
  qrValue: string;
}

export interface LabelTheme {
  id: string;
  name: string;
  category: 'restaurant' | 'hotel' | 'cafe' | 'bar' | 'corporate' | 'luxury' | 'minimal' | 'modern';
  bgGradient: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  subTextColor: string;
  badgeBg: string;
  accentText: string;
  hasBackgroundGraphics: boolean;
  graphicsType: 'waves' | 'gold-sparkles' | 'leaves' | 'geometric' | 'dots' | 'minimal-lines' | 'luxury-borders' | 'none';
}

export const LABEL_THEMES: LabelTheme[] = [
  {
    id: 'luxury-blue',
    name: 'Luxury Blue',
    category: 'luxury',
    bgGradient: 'from-blue-950 via-slate-900 to-blue-950',
    borderColor: 'border-blue-400/40',
    textColor: 'text-white',
    accentColor: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
    subTextColor: 'text-blue-200/70',
    badgeBg: 'bg-blue-600/30',
    accentText: 'text-blue-400',
    hasBackgroundGraphics: true,
    graphicsType: 'luxury-borders'
  },
  {
    id: 'black-gold',
    name: 'Royal Black & Gold',
    category: 'luxury',
    bgGradient: 'from-zinc-950 via-neutral-900 to-zinc-950',
    borderColor: 'border-yellow-600/40',
    textColor: 'text-amber-50',
    accentColor: 'bg-amber-500/10 text-amber-300 border-amber-600/30',
    subTextColor: 'text-neutral-400',
    badgeBg: 'bg-amber-600/20',
    accentText: 'text-amber-400',
    hasBackgroundGraphics: true,
    graphicsType: 'gold-sparkles'
  },
  {
    id: 'sky-blue',
    name: 'Sky Blue',
    category: 'modern',
    bgGradient: 'from-sky-100 via-sky-50 to-blue-100',
    borderColor: 'border-sky-300/60',
    textColor: 'text-sky-950',
    accentColor: 'bg-sky-500/15 text-sky-700 border-sky-400/30',
    subTextColor: 'text-sky-800/80',
    badgeBg: 'bg-sky-600/10',
    accentText: 'text-sky-600',
    hasBackgroundGraphics: true,
    graphicsType: 'waves'
  },
  {
    id: 'minimal-white',
    name: 'White Premium',
    category: 'minimal',
    bgGradient: 'from-white via-slate-50 to-white',
    borderColor: 'border-slate-200',
    textColor: 'text-slate-900',
    accentColor: 'bg-slate-100 text-slate-700 border-slate-200',
    subTextColor: 'text-slate-500',
    badgeBg: 'bg-slate-200/50',
    accentText: 'text-blue-600',
    hasBackgroundGraphics: true,
    graphicsType: 'minimal-lines'
  },
  {
    id: 'cafe-brown',
    name: 'Cafe Style',
    category: 'cafe',
    bgGradient: 'from-amber-950 via-amber-900 to-stone-950',
    borderColor: 'border-amber-700/50',
    textColor: 'text-amber-50',
    accentColor: 'bg-amber-800/20 text-amber-300 border-amber-700/40',
    subTextColor: 'text-amber-200/60',
    badgeBg: 'bg-amber-900/30',
    accentText: 'text-amber-400',
    hasBackgroundGraphics: true,
    graphicsType: 'dots'
  },
  {
    id: 'bar-magenta',
    name: 'Bar Style',
    category: 'bar',
    bgGradient: 'from-fuchsia-950 via-rose-950 to-stone-950',
    borderColor: 'border-rose-500/40',
    textColor: 'text-rose-50',
    accentColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    subTextColor: 'text-rose-200/60',
    badgeBg: 'bg-rose-600/20',
    accentText: 'text-rose-400',
    hasBackgroundGraphics: true,
    graphicsType: 'waves'
  },
  {
    id: 'green-leaves',
    name: 'Eco Green',
    category: 'hotel',
    bgGradient: 'from-emerald-950 via-teal-950 to-stone-950',
    borderColor: 'border-emerald-500/40',
    textColor: 'text-emerald-50',
    accentColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    subTextColor: 'text-emerald-200/60',
    badgeBg: 'bg-emerald-600/20',
    accentText: 'text-emerald-400',
    hasBackgroundGraphics: true,
    graphicsType: 'leaves'
  },
  {
    id: 'royal-navy',
    name: 'Hotel Style',
    category: 'hotel',
    bgGradient: 'from-indigo-950 via-slate-900 to-indigo-950',
    borderColor: 'border-indigo-400/40',
    textColor: 'text-white',
    accentColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
    subTextColor: 'text-indigo-200/70',
    badgeBg: 'bg-indigo-600/30',
    accentText: 'text-indigo-400',
    hasBackgroundGraphics: true,
    graphicsType: 'luxury-borders'
  },
  {
    id: 'restaurant-red',
    name: 'Restaurant Style',
    category: 'restaurant',
    bgGradient: 'from-red-950 via-rose-900 to-amber-950',
    borderColor: 'border-amber-600/40',
    textColor: 'text-amber-50',
    accentColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    subTextColor: 'text-amber-200/60',
    badgeBg: 'bg-amber-600/30',
    accentText: 'text-red-400',
    hasBackgroundGraphics: true,
    graphicsType: 'gold-sparkles'
  },
  {
    id: 'corporate-teal',
    name: 'Corporate Style',
    category: 'corporate',
    bgGradient: 'from-teal-950 via-slate-900 to-teal-950',
    borderColor: 'border-teal-400/40',
    textColor: 'text-white',
    accentColor: 'bg-teal-500/20 text-teal-300 border-teal-400/30',
    subTextColor: 'text-teal-200/70',
    badgeBg: 'bg-teal-600/30',
    accentText: 'text-teal-400',
    hasBackgroundGraphics: true,
    graphicsType: 'geometric'
  },
  {
    id: 'minimal-dark',
    name: 'Minimal Dark',
    category: 'minimal',
    bgGradient: 'from-neutral-900 to-stone-950',
    borderColor: 'border-neutral-800',
    textColor: 'text-neutral-100',
    accentColor: 'bg-neutral-800 text-neutral-300 border-neutral-700',
    subTextColor: 'text-neutral-500',
    badgeBg: 'bg-neutral-800/50',
    accentText: 'text-white',
    hasBackgroundGraphics: false,
    graphicsType: 'none'
  },
  {
    id: 'gold-dust',
    name: 'Elegant Gold',
    category: 'luxury',
    bgGradient: 'from-amber-900/40 via-amber-950 to-stone-900',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-100',
    accentColor: 'bg-amber-500/10 text-amber-200 border-amber-500/20',
    subTextColor: 'text-amber-300/50',
    badgeBg: 'bg-amber-950/40',
    accentText: 'text-amber-400',
    hasBackgroundGraphics: true,
    graphicsType: 'gold-sparkles'
  }
];

interface LabelDesignProps {
  theme: LabelTheme;
  data: LabelData;
  isCompact?: boolean;
}

export function LabelDesign({ theme, data, isCompact = false }: LabelDesignProps) {
  // Check if this is the sample restaurant label
  const isSampleLabel = data.name === 'YOUR RESTAURANT NAME' || (theme.id === 'minimal-white' && (!data.name || data.name === 'YOUR RESTAURANT NAME'));

  if (isSampleLabel) {
    return <SampleRestaurantLabel isCompact={isCompact} />;
  }
  const getIcon = (category: string) => {
    switch (category) {
      case 'restaurant': return <Utensils className="w-5 h-5" />;
      case 'cafe': return <Coffee className="w-5 h-5" />;
      case 'bar': return <Wine className="w-5 h-5" />;
      case 'hotel': return <Building2 className="w-5 h-5" />;
      case 'corporate': return <ShieldCheck className="w-5 h-5" />;
      case 'luxury': return <Sparkles className="w-5 h-5" />;
      default: return <Droplets className="w-5 h-5" />;
    }
  };

  const renderBackgroundGraphics = () => {
    if (!theme.hasBackgroundGraphics) return null;

    switch (theme.graphicsType) {
      case 'luxury-borders':
        return (
          <div className="absolute inset-2 border border-current opacity-20 pointer-events-none rounded-xl">
            <div className="absolute top-1 left-1 w-4 h-4 border-t-2 border-l-2 border-current"></div>
            <div className="absolute top-1 right-1 w-4 h-4 border-t-2 border-r-2 border-current"></div>
            <div className="absolute bottom-1 left-1 w-4 h-4 border-b-2 border-l-2 border-current"></div>
            <div className="absolute bottom-1 right-1 w-4 h-4 border-b-2 border-r-2 border-current"></div>
          </div>
        );
      case 'gold-sparkles':
        return (
          <div className="absolute inset-0 opacity-15 pointer-events-none overflow-hidden">
            <div className="absolute top-4 left-6 text-amber-400 animate-pulse">★</div>
            <div className="absolute bottom-6 right-10 text-amber-400 animate-pulse delay-100">★</div>
            <div className="absolute top-1/2 right-4 text-amber-400 animate-pulse delay-300 text-xs">✦</div>
            <div className="absolute bottom-4 left-12 text-amber-400 animate-pulse delay-700 text-xs">✦</div>
            <svg className="absolute inset-0 w-full h-full text-amber-500/20" xmlns="http://www.w3.org/2000/svg">
              <path d="M 0,20 Q 50,5 100,20 T 200,20 T 300,20 T 400,20 T 500,20" fill="none" stroke="currentColor" strokeWidth="0.5" />
              <path d="M 0,60 Q 60,75 120,60 T 240,60 T 360,60 T 480,60" fill="none" stroke="currentColor" strokeWidth="0.5" />
            </svg>
          </div>
        );
      case 'waves':
        return (
          <div className="absolute inset-0 opacity-25 pointer-events-none overflow-hidden">
            <svg className="absolute bottom-0 w-full h-1/2 text-blue-400/40" viewBox="0 0 400 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M0,40 C120,80 240,10 400,50 L400,100 L0,100 Z" fill="currentColor"></path>
              <path d="M0,60 C150,90 250,30 400,70 L400,100 L0,100 Z" fill="currentColor" opacity="0.5"></path>
            </svg>
          </div>
        );
      case 'leaves':
        return (
          <div className="absolute inset-0 opacity-15 pointer-events-none overflow-hidden flex justify-between items-end p-2">
            <div className="text-xl">🌿</div>
            <div className="text-xl transform scale-x-[-1] mb-6">🌿</div>
          </div>
        );
      case 'geometric':
        return (
          <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
            <svg className="w-full h-full text-current" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>
        );
      case 'dots':
        return (
          <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
            <svg className="w-full h-full text-current" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="dotsPattern" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="currentColor" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dotsPattern)" />
            </svg>
          </div>
        );
      case 'minimal-lines':
        return (
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-20 pointer-events-none h-16 flex flex-col justify-between">
            <div className="h-[1px] bg-current w-full"></div>
            <div className="h-[1px] bg-current w-full"></div>
            <div className="h-[1px] bg-current w-full"></div>
          </div>
        );
      default:
        return null;
    }
  };

  const nameUpper = (data.name || 'YOUR RESTAURANT NAME').toUpperCase();
  const logoPlaceholder = (data.logoText || 'YOUR LOGO').toUpperCase();
  const taglineText = data.tagline || 'Your Business Identity • Your Brand';
  const phoneVal = data.phone || '+91 89045 28655';
  const addressVal = data.address || 'Your Address Here';
  const instagramVal = data.instagram || '@m.m_solutions__';

  const isMinimalWhite = theme.id === 'minimal-white';

  const renderMultiColorText = (text: string) => {
    const words = text.split(' ');
    const colors = [
      'text-blue-600',
      'text-emerald-600',
      'text-amber-500',
      'text-rose-500',
      'text-cyan-500',
      'text-purple-500'
    ];
    return (
      <span className="inline-flex flex-wrap justify-center gap-[0.25em]">
        {words.map((word, i) => (
          <span key={i} className={`${colors[i % colors.length]} font-black`}>
            {word}
          </span>
        ))}
      </span>
    );
  };

  return (
    <div 
      className={`relative w-full rounded-2xl border ${theme.borderColor} bg-gradient-to-r ${theme.bgGradient} ${theme.textColor} shadow-md overflow-hidden flex flex-col justify-between select-none ${isCompact ? 'p-4 h-[220px]' : 'p-6 h-[280px]'}`}
    >
      {renderBackgroundGraphics()}

      {/* Brand Header & Badge */}
      <div className="flex justify-between items-start relative z-10">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${theme.badgeBg} border border-current/20`}>
            {getIcon(theme.category)}
          </div>
          <span className="text-[10px] font-mono tracking-widest uppercase opacity-75">
            {theme.name} Edition
          </span>
        </div>
        <div className="text-[8px] font-mono opacity-65 text-right uppercase">
          Packaged Drinking Water<br />
          Custom Crafted
        </div>
      </div>

      {/* Main Branding Focus */}
      <div className="text-center my-auto py-2 relative z-10">
        {/* Logo Frame */}
        <div className={`inline-flex items-center justify-center gap-1.5 mb-1 px-3 py-1 rounded-full border border-current/20 bg-current/5 text-[9px] font-bold uppercase tracking-wider ${isMinimalWhite ? 'text-blue-600 border-blue-200 bg-blue-50/50' : ''}`}>
          <Award className={`w-3.5 h-3.5 ${isMinimalWhite ? 'text-amber-500' : ''}`} />
          <span>{logoPlaceholder}</span>
        </div>
        
        {/* Main Title */}
        <h4 className={`font-bold tracking-tight leading-tight ${isCompact ? 'text-lg' : 'text-xl md:text-2xl'} drop-shadow-sm`}>
          {isMinimalWhite ? renderMultiColorText(nameUpper) : nameUpper}
        </h4>
        
        {/* Tagline */}
        <p className={`text-center tracking-wide font-medium mt-1 uppercase ${isCompact ? 'text-[8px]' : 'text-[9px]'} ${isMinimalWhite ? 'text-cyan-600 font-black' : 'opacity-80'}`}>
          {taglineText}
        </p>
      </div>

      {/* Bottom Information Row */}
      <div className="grid grid-cols-3 items-end gap-2 border-t border-current/10 pt-2 text-[8px] tracking-wide relative z-10 font-mono">
        {/* Left: Contact Info */}
        <div className="space-y-1 text-left opacity-90">
          <div className="flex items-center gap-1">
            <Phone className={`w-2.5 h-2.5 ${isMinimalWhite ? 'text-emerald-500 font-bold' : ''}`} />
            <span className={isMinimalWhite ? 'text-slate-700 font-semibold' : ''}>{phoneVal}</span>
          </div>
          <div className="flex items-center gap-1">
            <MapPin className={`w-2.5 h-2.5 shrink-0 ${isMinimalWhite ? 'text-red-500 font-bold' : ''}`} />
            <span className={`truncate max-w-[90px] ${isMinimalWhite ? 'text-slate-700 font-semibold' : ''}`}>{addressVal}</span>
          </div>
        </div>

        {/* Center: Premium stamp */}
        <div className="text-center pb-0.5">
          <span className={`inline-block border px-1.5 py-0.5 rounded text-[7px] uppercase font-bold tracking-wider ${isMinimalWhite ? 'text-rose-600 border-rose-200 bg-rose-50' : 'border-current/30 bg-current/5'}`}>
            Premium Pack
          </span>
        </div>

        {/* Right: QR Code and Instagram */}
        <div className="flex items-center justify-end gap-2 text-right">
          <div className="space-y-0.5 opacity-90">
            <div className="flex items-center gap-1 justify-end">
              <Instagram className={`w-2.5 h-2.5 ${isMinimalWhite ? 'text-fuchsia-500' : ''}`} />
              <span className={`lowercase ${isMinimalWhite ? 'text-slate-700 font-semibold' : ''}`}>{instagramVal}</span>
            </div>
            <div className={`text-[6px] ${isMinimalWhite ? 'text-slate-400' : 'opacity-70'}`}>Custom by MM Solution</div>
          </div>
          {data.hasQr && (
            <div className="bg-white p-1 rounded-md border border-slate-200 shadow-sm shrink-0">
              <QrCode className="w-6 h-6 text-slate-900" strokeWidth={1.5} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
