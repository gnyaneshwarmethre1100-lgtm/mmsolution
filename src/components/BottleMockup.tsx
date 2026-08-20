import React from 'react';
import { Sparkles, Maximize2, Minimize2, Rotate3d } from 'lucide-react';
import { LabelDesign, LabelTheme, LabelData } from './LabelDesign';

export interface BottleMockupProps {
  size: '250ml' | '300ml' | '500ml' | '1L' | '2L';
  theme: LabelTheme;
  data: LabelData;
  capColor?: 'blue' | 'green' | 'red' | 'pink' | 'black' | 'gold' | 'cyan';
  showBackgroundScene?: boolean;
  hideLabel?: boolean;
  hideZoom?: boolean;
  className?: string;
}

export function BottleMockup({
  size,
  theme,
  data,
  capColor = 'blue',
  showBackgroundScene = false,
  hideLabel = false,
  hideZoom = false,
  className = ''
}: BottleMockupProps) {
  
  // Interactive 3D tilt states
  const [rotateX, setRotateX] = React.useState(0);
  const [rotateY, setRotateY] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const [isLabelZoomed, setIsLabelZoomed] = React.useState(false);
  const [isUpdating, setIsUpdating] = React.useState(false);

  // Trigger scanning laser flash sweep when any label customization properties are modified
  React.useEffect(() => {
    setIsUpdating(true);
    const timer = setTimeout(() => {
      setIsUpdating(false);
    }, 850);
    return () => clearTimeout(timer);
  }, [theme, data, size, capColor]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const xPercent = (x / rect.width) - 0.5;
    const yPercent = (y / rect.height) - 0.5;
    
    // Rotate 3D effect parameters
    setRotateX(-yPercent * 24); // max tilt 12 degrees
    setRotateY(xPercent * 24);  // max pivot 12 degrees
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  // Cap color map
  const getCapColors = (color: string) => {
    switch (color) {
      case 'green':
        return { primary: '#059669', dark: '#047857', light: '#34d399', highlight: '#a7f3d0' };
      case 'red':
        return { primary: '#dc2626', dark: '#991b1b', light: '#f87171', highlight: '#fca5a5' };
      case 'pink':
        return { primary: '#db2777', dark: '#9d174d', light: '#f472b6', highlight: '#fbcfe8' };
      case 'black':
        return { primary: '#1e293b', dark: '#0f172a', light: '#475569', highlight: '#94a3b8' };
      case 'gold':
        return { primary: '#ca8a04', dark: '#854d0e', light: '#facc15', highlight: '#fef08a' };
      case 'cyan':
        return { primary: '#0891b2', dark: '#0e7490', light: '#22d3ee', highlight: '#cffafe' };
      default: // blue
        return { primary: '#2563eb', dark: '#1d4ed8', light: '#60a5fa', highlight: '#bfdbfe' };
    }
  };

  const cap = getCapColors(capColor);

  // Size configurations (proportions, widths, heights)
  const getDimensions = (sz: string) => {
    switch (sz) {
      case '250ml':
        return { width: 140, height: 260, bottleY: 10, labelHeight: 100, labelY: 110, capWidth: 44, neckWidth: 48, labelFontSize: '8px' };
      case '300ml':
        return { width: 150, height: 290, bottleY: 10, labelHeight: 115, labelY: 120, capWidth: 46, neckWidth: 50, labelFontSize: '8px' };
      case '500ml':
        return { width: 155, height: 350, bottleY: 10, labelHeight: 135, labelY: 140, capWidth: 48, neckWidth: 52, labelFontSize: '8px' };
      case '1L':
        return { width: 170, height: 410, bottleY: 10, labelHeight: 165, labelY: 160, capWidth: 54, neckWidth: 58, labelFontSize: '9px' };
      case '2L':
        return { width: 200, height: 460, bottleY: 10, labelHeight: 180, labelY: 190, capWidth: 64, neckWidth: 68, labelFontSize: '10px' };
      default: // 500ml
        return { width: 155, height: 350, bottleY: 10, labelHeight: 135, labelY: 140, capWidth: 48, neckWidth: 52, labelFontSize: '8px' };
    }
  };

  const dims = getDimensions(size);

  // Slide realistic specular flare reflections according to mouse position
  const highlightShiftX = -rotateY * 0.7;
  const highlightShiftY = rotateX * 0.4;

  // Dynamic grid of 3D beveled ridges typical of commercial PET water bottles
  const { upperRidges, lowerRidges } = React.useMemo(() => {
    const labelY = dims.labelY;
    const labelHeight = dims.labelHeight;
    const totalHeight = dims.height;
    
    const upperList: number[] = [];
    const lowerList: number[] = [];
    
    // Upper ridges (above label)
    const upperStart = labelY - 26;
    const upperEnd = labelY - 8;
    const upperCount = size === '2L' || size === '1L' ? 3 : 2;
    for (let i = 0; i < upperCount; i++) {
      upperList.push(upperStart + (upperEnd - upperStart) * (i / (upperCount - 1 || 1)));
    }

    // Lower ridges (below label)
    const lowerStart = labelY + labelHeight + 12;
    const lowerEnd = totalHeight - 38;
    const lowerCount = size === '2L' ? 5 : size === '1L' ? 4 : size === '500ml' ? 4 : 2;
    for (let i = 0; i < lowerCount; i++) {
      lowerList.push(lowerStart + (lowerEnd - lowerStart) * (i / (lowerCount - 1 || 1)));
    }
    
    return { upperRidges: upperList, lowerRidges: lowerList };
  }, [size, dims.labelY, dims.labelHeight, dims.height]);

  // Cylinder wrap perspective parameters
  const cylinderCurveDepth = Math.max(5, Math.round(dims.width * 0.04));
  const labelW = dims.width - 24;
  const labelLeft = 2;
  const labelRight = 2 + labelW;
  const labelCenter = 2 + labelW / 2;

  // Generates curved perspective clip path coordinates for label cylinder wrap
  const labelClipPathD = `
    M ${labelLeft} 0
    Q ${labelCenter} ${cylinderCurveDepth} ${labelRight} 0
    L ${labelRight} ${dims.labelHeight}
    Q ${labelCenter} ${dims.labelHeight + cylinderCurveDepth} ${labelLeft} ${dims.labelHeight}
    Z
  `;

  // Curved 3D Bottle Cap Paths
  const capTopD = `
    M 0 3
    Q ${dims.capWidth/2} 0 ${dims.capWidth} 3
    L ${dims.capWidth} 14
    Q ${dims.capWidth/2} 17 0 14
    Z
  `;

  const capSafetyRingD = `
    M 0 16
    Q ${dims.capWidth/2} 13.5 ${dims.capWidth} 16
    L ${dims.capWidth} 21
    Q ${dims.capWidth/2} 24 0 21
    Z
  `;

  const oldBottleSvg = (
    <svg 
      viewBox={`0 0 ${dims.width + 40} ${dims.height + 40}`} 
      className="w-full h-full drop-shadow-2xl select-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Scanning laser animation style sheet */}
        <style>{`
          @keyframes labelSweep {
            0% { transform: translateX(-35px); opacity: 0; }
            12% { opacity: 0.95; }
            88% { opacity: 0.95; }
            100% { transform: translateX(${dims.width + 35}px); opacity: 0; }
          }
          .animate-sweep {
            animation: labelSweep 0.8s cubic-bezier(0.25, 1, 0.5, 1) forwards;
          }
        `}</style>

        {/* Soft plastic shadow */}
        <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.18" />
        </filter>

        {/* Clip path for bending the flat label to match 3D cylinder perspective */}
        <clipPath id={`label-clip-${size}`}>
          <path d={labelClipPathD} />
        </clipPath>

        {/* Ultra-realistic transparent PET plastic gradient with cyan refraction edge stops */}
        <linearGradient id="pet-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.75" />
          <stop offset="3%" stopColor="#bfdbfe" stopOpacity="0.45" />
          <stop offset="8%" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="92%" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="97%" stopColor="#93c5fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.8" />
        </linearGradient>

        {/* High-Gloss Specular Highlight reflection (simulates studio room lighting reflection) */}
        <linearGradient id="gloss-reflection" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.0" />
          <stop offset="12%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="16%" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="21%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.0" />
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0.0" />
          <stop offset="85%" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="89%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
        </linearGradient>

        {/* Holographic laser scan line gradient */}
        <linearGradient id="update-sweep" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
          <stop offset="35%" stopColor="#60a5fa" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="65%" stopColor="#60a5fa" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
        </linearGradient>

        {/* Sparkling, clear liquid/water gradient */}
        <linearGradient id="water-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
          <stop offset="12%" stopColor="#bae6fd" stopOpacity="0.08" />
          <stop offset="50%" stopColor="#f0f9ff" stopOpacity="0.2" />
          <stop offset="88%" stopColor="#bae6fd" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.3" />
        </linearGradient>

        {/* Cap thread linear gradient */}
        <linearGradient id="cap-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={cap.dark} />
          <stop offset="25%" stopColor={cap.primary} />
          <stop offset="50%" stopColor={cap.light} />
          <stop offset="75%" stopColor={cap.primary} />
          <stop offset="100%" stopColor={cap.dark} />
        </linearGradient>

        {/* Highly dramatic cylindrical shadow-reflection overlay for label */}
        <linearGradient id="label-lighting-realistic" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.6" />
          <stop offset="6%" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="18%" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="25%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.0" />
          <stop offset="78%" stopColor="#000000" stopOpacity="0.1" />
          <stop offset="93%" stopColor="#000000" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.7" />
        </linearGradient>
      </defs>

      {/* Ground soft ambient shadow under the bottle to anchor it in physical space */}
      <ellipse 
        cx={dims.width/2 + 20} 
        cy={dims.height + 14} 
        rx={dims.width * 0.44} 
        ry="7" 
        fill="rgba(15, 23, 42, 0.18)" 
        filter="blur(4px)" 
        className="pointer-events-none" 
      />

      {/* Main bottle container */}
      <g filter="url(#shadow)" transform="translate(20, 15)">
        
        {/* ========================================================
            1. BOTTLE SHAPE & LIQUID (Transparent PET Backing)
            ======================================================== */}
        {/* Full Bottle Silhouette with rounded smooth corners */}
        <path 
          d={`
            M ${dims.width/2 - dims.neckWidth/2} ${dims.bottleY + 28}
            L ${dims.width/2 - dims.neckWidth/2 + 2} ${dims.bottleY + 50}
            Q ${dims.width/2 - dims.neckWidth/2 + 4} ${dims.bottleY + 70} 10 ${dims.bottleY + 110}
            L 10 ${dims.height - 35}
            Q 10 ${dims.height - 10} ${dims.width/2} ${dims.height - 10}
            Q ${dims.width - 10} ${dims.height - 10} ${dims.width - 10} ${dims.height - 35}
            L ${dims.width - 10} ${dims.bottleY + 110}
            Q ${dims.width/2 + dims.neckWidth/2 - 4} ${dims.bottleY + 70} ${dims.width/2 + dims.neckWidth/2 - 2} ${dims.bottleY + 50}
            L ${dims.width/2 + dims.neckWidth/2} ${dims.bottleY + 28}
            Z
          `}
          fill="url(#pet-gradient)"
        />

        {/* Water columns and level overlay (Filled to 92%) */}
        <path 
          d={`
            M ${dims.width/2 - dims.neckWidth/2 + 3} ${dims.bottleY + 56}
            Q ${dims.width/2} ${dims.bottleY + 54} ${dims.width/2 + dims.neckWidth/2 - 3} ${dims.bottleY + 56}
            Q ${dims.width/2 + dims.neckWidth/2 - 4} ${dims.bottleY + 74} ${dims.width - 12} ${dims.bottleY + 114}
            L ${dims.width - 11} ${dims.height - 35}
            Q ${dims.width - 11} ${dims.height - 11} ${dims.width/2} ${dims.height - 11}
            Q 11 ${dims.height - 11} 11 ${dims.height - 35}
            L 12 ${dims.bottleY + 114}
            Q ${dims.width/2 - dims.neckWidth/2 + 4} ${dims.bottleY + 74} ${dims.width/2 - dims.neckWidth/2 + 3} ${dims.bottleY + 56}
            Z
          `}
          fill="url(#water-gradient)"
          opacity="0.92"
        />

        {/* Wavy meniscus line representing clear water top surface */}
        <path 
          d={`M ${dims.width/2 - dims.neckWidth/2 + 3} ${dims.bottleY + 56} Q ${dims.width/2} ${dims.bottleY + 59} ${dims.width/2 + dims.neckWidth/2 - 3} ${dims.bottleY + 56}`} 
          fill="none" 
          stroke="rgba(255, 255, 255, 0.9)" 
          strokeWidth="1.5" 
          className="pointer-events-none"
        />
        <path 
          d={`M ${dims.width/2 - dims.neckWidth/2 + 3} ${dims.bottleY + 56} Q ${dims.width/2} ${dims.bottleY + 53} ${dims.width/2 + dims.neckWidth/2 - 3} ${dims.bottleY + 56}`} 
          fill="none" 
          stroke="rgba(147, 197, 253, 0.6)" 
          strokeWidth="1.2" 
          className="pointer-events-none"
        />

        {/* Water Bubbles Clinging to Walls */}
        <circle cx={dims.width * 0.35} cy={dims.bottleY + 110} r="1.5" fill="#ffffff" opacity="0.6" className="pointer-events-none" />
        <circle cx={dims.width * 0.68} cy={dims.bottleY + 120} r="1.0" fill="#ffffff" opacity="0.5" className="pointer-events-none" />
        <circle cx={dims.width * 0.18} cy={dims.height - 65} r="2.0" fill="#ffffff" opacity="0.4" className="pointer-events-none" />
        <circle cx={dims.width * 0.82} cy={dims.height - 110} r="1.2" fill="#ffffff" opacity="0.5" className="pointer-events-none" />

        {/* ========================================================
            2. THE LABELS (Wrapped Cylindrically with ClipPath)
            ======================================================== */}
        {!hideLabel && (
          <g transform={`translate(10, ${dims.labelY})`}>
            {/* Wrap label in absolute cylinder mask clip path */}
            <g clipPath={`url(#label-clip-${size})`}>
              <foreignObject 
                x="2" 
                y="0" 
                width={dims.width - 24} 
                height={dims.labelHeight}
                className="overflow-hidden"
              >
                <div 
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    transform: 'scale(1.025)',
                    transformOrigin: 'top center'
                  }}
                >
                  <LabelDesign 
                    theme={theme} 
                    data={data} 
                    isCompact={true} 
                  />
                </div>
              </foreignObject>

              {/* Holographic sweep animation on customization update */}
              {isUpdating && (
                <rect
                  x="2"
                  y="0"
                  width="24"
                  height={dims.labelHeight}
                  fill="url(#update-sweep)"
                  className="pointer-events-none animate-sweep"
                />
              )}

              {/* 3D Cylindrical wrap lighting shade overlay */}
              <rect 
                x="2" 
                y="0" 
                width={dims.width - 24} 
                height={dims.labelHeight} 
                fill="url(#label-lighting-realistic)" 
                className="pointer-events-none"
              />
            </g>
          </g>
        )}

        {/* ========================================================
            3. PET BOTTLE DETAILS (Stepped Shoulders, Ridges, Grooves)
            ======================================================= */}
        {/* Upper Stepped Shoulder Rings (Classic thermoformed PET design) */}
        {/* Ring 1 (Top) */}
        <path 
          d={`M ${dims.width/2 - (dims.neckWidth + 12)/2} ${dims.bottleY + 54} Q ${dims.width/2} ${dims.bottleY + 57} ${dims.width/2 + (dims.neckWidth + 12)/2} ${dims.bottleY + 54}`} 
          fill="none" 
          stroke="rgba(15, 23, 42, 0.22)" 
          strokeWidth="3.2" 
          opacity="0.8" 
        />
        <path 
          d={`M ${dims.width/2 - (dims.neckWidth + 12)/2} ${dims.bottleY + 54} Q ${dims.width/2} ${dims.bottleY + 57} ${dims.width/2 + (dims.neckWidth + 12)/2} ${dims.bottleY + 54}`} 
          fill="none" 
          stroke="rgba(255, 255, 255, 0.9)" 
          strokeWidth="1.2" 
          transform="translate(0, 1.5)" 
        />

        {/* Ring 2 (Mid) */}
        <path 
          d={`M ${dims.width/2 - (dims.neckWidth + 30)/2} ${dims.bottleY + 76} Q ${dims.width/2} ${dims.bottleY + 80} ${dims.width/2 + (dims.neckWidth + 30)/2} ${dims.bottleY + 76}`} 
          fill="none" 
          stroke="rgba(15, 23, 42, 0.24)" 
          strokeWidth="3.5" 
          opacity="0.85" 
        />
        <path 
          d={`M ${dims.width/2 - (dims.neckWidth + 30)/2} ${dims.bottleY + 76} Q ${dims.width/2} ${dims.bottleY + 80} ${dims.width/2 + (dims.neckWidth + 30)/2} ${dims.bottleY + 76}`} 
          fill="none" 
          stroke="rgba(255, 255, 255, 0.9)" 
          strokeWidth="1.5" 
          transform="translate(0, 1.5)" 
        />

        {/* Ring 3 (Lower) */}
        <path 
          d={`M ${dims.width/2 - (dims.width - 32)/2} ${dims.bottleY + 98} Q ${dims.width/2} ${dims.bottleY + 103} ${dims.width/2 + (dims.width - 32)/2} ${dims.bottleY + 98}`} 
          fill="none" 
          stroke="rgba(15, 23, 42, 0.26)" 
          strokeWidth="3.8" 
          opacity="0.85" 
        />
        <path 
          d={`M ${dims.width/2 - (dims.width - 32)/2} ${dims.bottleY + 98} Q ${dims.width/2} ${dims.bottleY + 103} ${dims.width/2 + (dims.width - 32)/2} ${dims.bottleY + 98}`} 
          fill="none" 
          stroke="rgba(255, 255, 255, 0.9)" 
          strokeWidth="1.6" 
          transform="translate(0, 1.5)" 
        />

        {/* Dynamic Horizontal Beveled Grip Ridges (Upper above label) */}
        {upperRidges.map((y, index) => (
          <g key={`upper-ridge-${index}`}>
            {/* Bevel Shadow */}
            <path 
              d={`M 10 ${y} Q ${dims.width/2} ${y + cylinderCurveDepth} ${dims.width - 10} ${y}`} 
              fill="none" 
              stroke="rgba(30, 41, 59, 0.22)" 
              strokeWidth="4" 
              strokeLinecap="round" 
            />
            <path 
              d={`M 10 ${y} Q ${dims.width/2} ${y + cylinderCurveDepth} ${dims.width - 10} ${y}`} 
              fill="none" 
              stroke="rgba(15, 23, 42, 0.45)" 
              strokeWidth="1.6" 
              strokeLinecap="round" 
            />
            {/* Bevel White Specular Light Lift */}
            <path 
              d={`M 10 ${y} Q ${dims.width/2} ${y + cylinderCurveDepth} ${dims.width - 10} ${y}`} 
              fill="none" 
              stroke="rgba(255, 255, 255, 0.95)" 
              strokeWidth="1.4" 
              strokeLinecap="round" 
              transform="translate(0, 1.6)" 
            />
          </g>
        ))}

        {/* Dynamic Horizontal Beveled Grip Ridges (Lower below label) */}
        {lowerRidges.map((y, index) => (
          <g key={`lower-ridge-${index}`}>
            {/* Bevel Shadow */}
            <path 
              d={`M 10 ${y} Q ${dims.width/2} ${y + cylinderCurveDepth} ${dims.width - 10} ${y}`} 
              fill="none" 
              stroke="rgba(30, 41, 59, 0.22)" 
              strokeWidth="4" 
              strokeLinecap="round" 
            />
            <path 
              d={`M 10 ${y} Q ${dims.width/2} ${y + cylinderCurveDepth} ${dims.width - 10} ${y}`} 
              fill="none" 
              stroke="rgba(15, 23, 42, 0.45)" 
              strokeWidth="1.6" 
              strokeLinecap="round" 
            />
            {/* Bevel White Specular Light Lift */}
            <path 
              d={`M 10 ${y} Q ${dims.width/2} ${y + cylinderCurveDepth} ${dims.width - 10} ${y}`} 
              fill="none" 
              stroke="rgba(255, 255, 255, 0.95)" 
              strokeWidth="1.4" 
              strokeLinecap="round" 
              transform="translate(0, 1.6)" 
            />
          </g>
        ))}

        {/* Vertical Panel specular highlights (Skeumorphic vertical plastic facets for grip) */}
        <path d={`M ${dims.width * 0.25} ${dims.labelY - 14} L ${dims.width * 0.25} ${dims.bottleY + 104}`} stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" opacity="0.4" fill="none" className="pointer-events-none" />
        <path d={`M ${dims.width * 0.75} ${dims.labelY - 14} L ${dims.width * 0.75} ${dims.bottleY + 104}`} stroke="rgba(255,255,255,0.2)" strokeWidth="1.0" opacity="0.3" fill="none" className="pointer-events-none" />

        {/* Realistic Condensed Water Droplets for icy cold, fresh feeling */}
        {/* Droplet 1 (Upper-left) */}
        <g opacity="0.85" className="pointer-events-none">
          <ellipse cx={dims.width * 0.28} cy={dims.bottleY + 68} rx="2" ry="3" fill="rgba(15, 23, 42, 0.18)" transform="translate(0.5, 0.5)" />
          <ellipse cx={dims.width * 0.28} cy={dims.bottleY + 68} rx="2" ry="3" fill="rgba(255, 255, 255, 0.2)" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="0.5" />
          <circle cx={dims.width * 0.28 - 0.6} cy={dims.bottleY + 68 - 1} r="0.6" fill="#ffffff" />
        </g>
        {/* Droplet 2 (Lower-right shoulder) */}
        <g opacity="0.85" className="pointer-events-none">
          <ellipse cx={dims.width * 0.76} cy={dims.bottleY + 90} rx="2.5" ry="4" fill="rgba(15, 23, 42, 0.18)" transform="translate(0.5, 0.5)" />
          <ellipse cx={dims.width * 0.76} cy={dims.bottleY + 90} rx="2.5" ry="4" fill="rgba(255, 255, 255, 0.22)" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="0.5" />
          <circle cx={dims.width * 0.76 - 0.8} cy={dims.bottleY + 90 - 1.2} r="0.8" fill="#ffffff" />
        </g>
        {/* Droplet 3 (Bottom-left body) */}
        <g opacity="0.85" className="pointer-events-none">
          <ellipse cx={dims.width * 0.2} cy={dims.height - 48} rx="3" ry="4.5" fill="rgba(15, 23, 42, 0.18)" transform="translate(0.5, 0.5)" />
          <ellipse cx={dims.width * 0.2} cy={dims.height - 48} rx="3" ry="4.5" fill="rgba(255, 255, 255, 0.2)" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="0.5" />
          <circle cx={dims.width * 0.2 - 1.0} cy={dims.height - 48 - 1.5} r="1.0" fill="#ffffff" />
        </g>
        
        {/* Bottom PET base structural bumps/feet contours */}
        <path 
          d={`
            M 14 ${dims.height - 35}
            Q 18 ${dims.height - 15} ${dims.width * 0.25} ${dims.height - 12}
            Q ${dims.width * 0.35} ${dims.height - 20} ${dims.width/2} ${dims.height - 12}
            Q ${dims.width * 0.65} ${dims.height - 20} ${dims.width * 0.75} ${dims.height - 12}
            Q ${dims.width - 18} ${dims.height - 15} ${dims.width - 14} ${dims.height - 35}
          `}
          fill="none" 
          stroke="#cbd5e1" 
          strokeWidth="2.5" 
          opacity="0.65"
        />

        {/* ========================================================
            4. THE BOTTLE CAP (With 3D Curved Ribbed Plastic Texture)
            ======================================================== */}
        <g transform={`translate(${dims.width/2 - dims.capWidth/2}, ${dims.bottleY})`}>
          {/* Collar ring of the bottle neck */}
          <rect x="2" y="24" width={dims.capWidth - 4} height="5" rx="2.5" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.5" opacity="0.9" />
          <rect x="4" y="25" width={dims.capWidth - 8} height="1.8" rx="0.9" fill="#ffffff" opacity="0.95" />

          {/* Safety ring segment of the cap */}
          <path d={capSafetyRingD} fill="url(#cap-grad)" />
          {/* Safety ring teeth */}
          <g stroke={cap.dark} strokeWidth="1" opacity="0.5">
            <line x1="4" y1="17" x2="4" y2="20" />
            <line x1="10" y1="17" x2="10" y2="20" />
            <line x1="16" y1="17" x2="16" y2="20" />
            <line x1="22" y1="17" x2="22" y2="20" />
            <line x1="28" y1="17" x2="28" y2="20" />
            <line x1="34" y1="17" x2="34" y2="20" />
            <line x1="40" y1="17" x2="40" y2="20" />
          </g>

          {/* Main Cap body */}
          <path d={capTopD} fill="url(#cap-grad)" />
          
          {/* Plastic ribbing stripes for 3D grip texture */}
          <g stroke={cap.dark} strokeWidth="1" opacity="0.45">
            <line x1="4" y1="3" x2="4" y2="13" />
            <line x1="8" y1="2" x2="8" y2="14" />
            <line x1="12" y1="2" x2="12" y2="14" />
            <line x1="16" y1="2" x2="16" y2="14" />
            <line x1="20" y1="2" x2="20" y2="14" />
            <line x1="24" y1="2" x2="24" y2="14" />
            <line x1="28" y1="2" x2="28" y2="14" />
            <line x1="32" y1="2" x2="32" y2="14" />
            <line x1="36" y1="2" x2="36" y2="14" />
            <line x1="40" y1="3" x2="40" y2="13" />
          </g>

          {/* Top highlight shine on cap curve */}
          <path d={`M 2 3 Q ${dims.capWidth/2} 1.5 ${dims.capWidth - 2} 3`} fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.75" />
        </g>

        {/* ========================================================
            5. GLOSSY SPECULAR REFLECTIONS (Glass & Water Shiny Effect)
            ======================================================== */}
        {/* Overall dynamic highlight overlay spanning full bottle height */}
        <path 
          d={`
            M ${dims.width/2 - dims.neckWidth/2} ${dims.bottleY + 28}
            L ${dims.width/2 - dims.neckWidth/2 + 2} ${dims.bottleY + 50}
            Q ${dims.width/2 - dims.neckWidth/2 + 4} ${dims.bottleY + 70} 10 ${dims.bottleY + 110}
            L 10 ${dims.height - 35}
            Q 10 ${dims.height - 10} ${dims.width/2} ${dims.height - 10}
            Q ${dims.width - 10} ${dims.height - 10} ${dims.width - 10} ${dims.height - 35}
            L ${dims.width - 10} ${dims.bottleY + 110}
            Q ${dims.width/2 + dims.neckWidth/2 - 4} ${dims.bottleY + 70} ${dims.width/2 + dims.neckWidth/2 - 2} ${dims.bottleY + 50}
            L ${dims.width/2 + dims.neckWidth/2} ${dims.bottleY + 28}
            Z
          `}
          fill="url(#gloss-reflection)"
          className="pointer-events-none"
        />

        {/* Extra strong lens flare or high shine point that moves with hover coords */}
        <ellipse 
          cx={dims.width * 0.18 + highlightShiftX} 
          cy={dims.labelY + dims.labelHeight / 2 + highlightShiftY} 
          rx="4.5" 
          ry={dims.labelHeight / 2.5} 
          fill="#ffffff" 
          opacity="0.3" 
          className="pointer-events-none transition-all duration-75" 
        />
        <ellipse 
          cx={dims.width * 0.82 + highlightShiftX} 
          cy={dims.labelY + dims.labelHeight / 2 + highlightShiftY} 
          rx="3.5" 
          ry={dims.labelHeight / 3.5} 
          fill="#ffffff" 
          opacity="0.18" 
          className="pointer-events-none transition-all duration-75" 
        />
      </g>
    </svg>
  );

  const bottleSvg = oldBottleSvg;

  // Center vertical translation offset calculation for zooming in specifically on the label design
  const labelCenterFraction = (dims.labelY + dims.labelHeight / 2) / (dims.height + 40);
  const translatePercent = (0.5 - labelCenterFraction) * 100;

  // Modern springy style calculation
  const zoomStyle = isLabelZoomed ? {
    transform: `scale(2.25) translateY(${translatePercent * 2.25}%) rotateX(${rotateX * 0.2}deg) rotateY(${rotateY * 0.2}deg)`,
    transition: isHovered ? 'transform 0.08s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
    transformOrigin: 'center center',
    transformStyle: 'preserve-3d' as const
  } : {
    transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(${isHovered ? '-6px' : '0px'})`,
    transition: isHovered ? 'transform 0.08s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
    transformOrigin: 'center center',
    transformStyle: 'preserve-3d' as const
  };

  if (showBackgroundScene) {
    return (
      <div 
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseEnter={handleMouseEnter}
        className="relative w-full rounded-3xl overflow-hidden aspect-[4/5] bg-slate-950 flex flex-col items-center justify-end p-4 border border-slate-800 shadow-2xl group select-none"
        style={{
          perspective: '1200px',
        }}
      >
        {/* Soft elegant background image (using SVG overlay representing water & counter) */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/30 via-slate-900 to-black z-0 pointer-events-none"></div>
        
        {/* Background bokeh rings */}
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute top-1/3 right-1/4 w-24 h-24 bg-pink-500/10 rounded-full blur-2xl animate-pulse delay-500"></div>
        
        {/* Wooden-like table reflection bar at the bottom */}
        <div className="absolute bottom-0 inset-x-0 h-[22%] bg-gradient-to-t from-stone-900 via-stone-800 to-stone-950/20 border-t border-stone-800/40 z-10 flex items-center justify-center">
          {/* Radial light spotlight reflection */}
          <div className="absolute inset-0 bg-radial-gradient from-white/5 to-transparent blur-md"></div>
        </div>

        {/* Bottle Placement */}
        <div 
          className="relative z-20 w-[72%] max-h-[82%] mb-[12%] flex items-center justify-center"
          style={zoomStyle}
        >
          {bottleSvg}
        </div>

        {/* Elegant tag overlay */}
        <div className="absolute top-3 right-3 bg-white/10 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider text-white uppercase z-30">
          {size} Mockup
        </div>

        {/* Sync alert sweep */}
        {isUpdating && (
          <div className="absolute bottom-[25%] left-1/2 -translate-x-1/2 bg-blue-600/95 text-white text-[10px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg border border-blue-400/30 z-30 animate-bounce">
            <Sparkles className="w-3.5 h-3.5 text-blue-200 animate-pulse" /> Label Synced
          </div>
        )}

        {/* Focus Mode Control Overlay */}
        <div className="absolute bottom-3 left-3 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsLabelZoomed(!isLabelZoomed);
            }}
            className="p-2 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-800 text-white shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider uppercase cursor-pointer"
            title={isLabelZoomed ? "Show Full Bottle" : "Focus on Custom Label"}
          >
            {isLabelZoomed ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Full Bottle</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Focus Label</span>
              </>
            )}
          </button>
        </div>

        {/* 3D Motion Hint Overlay */}
        {!isLabelZoomed && (
          <div className="absolute top-3 left-3 bg-slate-950/60 backdrop-blur-sm border border-slate-800 px-2.5 py-1 rounded-lg text-[9px] font-medium text-slate-400 pointer-events-none z-30 flex items-center gap-1">
            <Rotate3d className="w-3.5 h-3.5 text-slate-500 animate-spin-slow" /> Tilt Bottle
          </div>
        )}
      </div>
    );
  }

  return (
    <div 
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      className={`relative flex items-center justify-center p-2 rounded-2xl bg-slate-100/40 border border-slate-100 hover:border-slate-200 shadow-sm transition-all overflow-hidden select-none ${className || 'w-full aspect-[4/5]'}`}
      style={{
        perspective: '1200px',
      }}
    >
      <div 
        className="w-[72%] max-h-[88%] flex items-center justify-center"
        style={zoomStyle}
      >
        {bottleSvg}
      </div>

      {/* Control Button Overlay */}
      {!hideZoom && (
        <div className="absolute bottom-2.5 right-2.5 z-30">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsLabelZoomed(!isLabelZoomed);
            }}
            className="p-1.5 rounded-lg bg-white/90 hover:bg-white border border-slate-200 text-slate-700 shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-1 text-[9px] font-bold uppercase cursor-pointer"
            title={isLabelZoomed ? "Show Full Bottle" : "Focus on Label"}
          >
            {isLabelZoomed ? <Minimize2 className="w-3 h-3 text-blue-600" /> : <Maximize2 className="w-3 h-3 text-blue-600" />}
            <span>{isLabelZoomed ? "Full" : "Zoom"}</span>
          </button>
        </div>
      )}

      {/* Sync indicator */}
      {isUpdating && (
        <span className="absolute top-2.5 right-2.5 bg-blue-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow animate-pulse z-30">
          <Sparkles className="w-2.5 h-2.5" /> Synced
        </span>
      )}
    </div>
  );
}
