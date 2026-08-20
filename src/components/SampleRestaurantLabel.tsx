import React from 'react';

interface SampleRestaurantLabelProps {
  isCompact?: boolean;
  className?: string;
}

export function SampleRestaurantLabel({ isCompact = false, className = '' }: SampleRestaurantLabelProps) {
  return (
    <div className={`w-full relative ${className}`}>
      <svg 
        viewBox="0 0 500 200" 
        className="w-full h-auto rounded-2xl shadow-xl overflow-hidden select-none font-sans"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Base Bluish Black Gradient */}
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#060c18" />
            <stop offset="50%" stopColor="#0b1528" />
            <stop offset="100%" stopColor="#040813" />
          </linearGradient>

          {/* Glowing Metallic Gold Accent Gradient */}
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Water Wave Gradients on Dark */}
          <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="waveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.3" />
          </linearGradient>

          {/* Subtle Grid Texture */}
          <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.4" opacity="0.6" />
          </pattern>
        </defs>

        {/* 1. Background Base */}
        <rect width="500" height="200" rx="16" fill="url(#bgGrad)" stroke="#1e293b" strokeWidth="1.5" />
        <rect width="500" height="200" rx="16" fill="url(#gridPattern)" />

        {/* 2. Abstract Water Waves at Bottom */}
        <path d="M0,135 C150,170 300,105 500,142 L500,200 L0,200 Z" fill="url(#waveGrad1)" />
        <path d="M0,155 C180,182 320,125 500,165 L500,200 L0,200 Z" fill="url(#waveGrad2)" />

        {/* 3. Gold Metallic Decorative Border Frame (Guaranteed 8px inset) */}
        <rect x="8" y="8" width="484" height="184" rx="12" fill="none" stroke="url(#goldGrad)" strokeWidth="1.2" strokeOpacity="0.8" />
        
        {/* Corner Accents */}
        <path d="M 8 22 L 8 8 L 22 8" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 492 22 L 492 8 L 478 8" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 8 178 L 8 192 L 22 192" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 492 178 L 492 192 L 478 192" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />

        {/* 4. TOP ROW: Small Restaurant Icon & Small Bottle Droplets Icon */}
        <g transform="translate(18, 16)">
          {/* Restaurant Utensils Icon */}
          <g transform="translate(0, 0)">
            <rect x="0" y="0" width="18" height="18" rx="4" fill="#0f1d38" stroke="#2563eb" strokeWidth="0.8" />
            <path d="M6 5v4m3-4v4m3-4v4M6 9a3 3 0 006 0V5H6v4zm3 3v4" fill="none" stroke="#60a5fa" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          {/* Hotel/Building Icon */}
          <g transform="translate(22, 0)">
            <rect x="0" y="0" width="18" height="18" rx="4" fill="#0c2338" stroke="#0891b2" strokeWidth="0.8" />
            <path d="M5 14V6a1 1 0 011-1h6a1 1 0 011 1v8M7 8h2m-2 3h2" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <text x="46" y="13" fontFamily="system-ui, -apple-system, sans-serif" fontSize="8.5" fontWeight="800" fill="#94a3b8" letterSpacing="1.5">
            HOSPITALITY SERIES
          </text>
        </g>

        {/* Top Right: Water Droplet Icon */}
        <g transform="translate(415, 16)">
          <path d="M12 4.5a3 3 0 013 3c0 2-3 5.5-3 5.5s-3-3.5-3-5.5a3 3 0 013-3z" fill="#38bdf8" opacity="0.95" />
          <text x="18" y="12" fontFamily="system-ui, -apple-system, sans-serif" fontSize="8.5" fontWeight="800" fill="#38bdf8" letterSpacing="1">
            PURE WATER
          </text>
        </g>

        {/* 5. CENTER BRANDING FOCUS AREA */}

        {/* MAIN HEADING (Largest Text): YOUR RESTAURANT NAME */}
        <text 
          x="250" 
          y="70" 
          textAnchor="middle" 
          fontFamily="system-ui, -apple-system, sans-serif" 
          fontSize="21" 
          fontWeight="900" 
          fill="#ffffff" 
          letterSpacing="1.2"
        >
          YOUR RESTAURANT NAME
        </text>

        {/* SUBHEADING: Premium Drinking Water */}
        <text 
          x="250" 
          y="95" 
          textAnchor="middle" 
          fontFamily="system-ui, -apple-system, sans-serif" 
          fontSize="13" 
          fontWeight="800" 
          fill="#38bdf8" 
          letterSpacing="1.5"
        >
          PREMIUM DRINKING WATER
        </text>

        {/* TAGLINE: Custom Branded Water Bottles for Your Business */}
        <text 
          x="250" 
          y="116" 
          textAnchor="middle" 
          fontFamily="system-ui, -apple-system, sans-serif" 
          fontSize="10" 
          fontWeight="600" 
          fill="#cbd5e1" 
          letterSpacing="0.3"
        >
          Custom Branded Water Bottles for Your Business
        </text>

        {/* 6. SMALL INFO SECTION (Horizontal Specs) */}
        <line x1="24" y1="138" x2="476" y2="138" stroke="#1e293b" strokeWidth="0.8" opacity="0.9" />

        <g transform="translate(250, 153)" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontSize="8.5" fontWeight="700" fill="#e2e8f0">
          <text x="0" y="0">
            <tspan fill="#60a5fa">•</tspan> 250 ml | 300 ml | 500 ml | 1 L &nbsp;&nbsp;&nbsp;
            <tspan fill="#22d3ee">•</tspan> Purified Drinking Water &nbsp;&nbsp;&nbsp;
            <tspan fill="#34d399">•</tspan> Hygienically Packed &nbsp;&nbsp;&nbsp;
            <tspan fill="#fbbf24">•</tspan> Custom Label Printing Available
          </text>
        </g>

        {/* 7. BOTTOM SAMPLE NOTICE BANNER */}
        <g transform="translate(250, 177)">
          <rect x="-225" y="-10" width="450" height="20" rx="5" fill="#0a1936" stroke="#1e3a8a" strokeWidth="0.8" />
          <text x="0" y="3" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontSize="8.5" fontWeight="600" fill="#7dd3fc">
            This is a sample label. Your restaurant name, logo and branding will be printed here.
          </text>
        </g>
      </svg>
    </div>
  );
}
