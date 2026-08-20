import React, { useEffect, useRef, useState } from 'react';

interface StartupAnimationProps {
  onComplete?: () => void;
}

interface Particle {
  originX: number;
  originY: number;
  originZ: number;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  baseRadius: number;
  radius: number;
  alpha: number;
  targetAlpha: number;
  baseColor: string;
  ctrlX: number;
  ctrlY: number;
  arrivalDelay: number;
  arrivalDuration: number;
  breathPhase: number;
  breathSpeed: number;
  breathAmp: number;
}

export const StartupAnimation: React.FC<StartupAnimationProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [typographyVisible, setTypographyVisible] = useState(false);
  const [fadeContainer, setFadeContainer] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let startTime: number | null = null;
    const TOTAL_DURATION = 3000; // 3.0s total

    // High-DPI Canvas Setup
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = (canvas.width = window.innerWidth * dpr);
    let height = (canvas.height = window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    const handleResize = () => {
      if (!canvas || !isMounted) return;
      width = canvas.width = window.innerWidth * dpr;
      height = canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    window.addEventListener('resize', handleResize);

    // ==========================================
    // 1. GENERATE MM LOGO TARGET COORDINATES
    // ==========================================
    const particles: Particle[] = [];
    const baseScale = Math.min(window.innerWidth, window.innerHeight) * 0.22 * dpr;

    // Helper: Water Droplet parametric contour & interior
    const getDropletPoints = (count: number): { x: number; y: number }[] => {
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < count * 0.65; i++) {
        const theta = (i / (count * 0.65)) * Math.PI * 2;
        const r = baseScale * 0.78;
        const x = r * 0.62 * Math.sin(theta) * Math.pow(Math.sin(theta / 2), 0.7);
        const y = -r * Math.cos(theta) * 0.82 + r * 0.15;
        pts.push({ x, y });
      }

      for (let i = 0; i < count * 0.35; i++) {
        const theta = Math.random() * Math.PI * 2;
        const radial = Math.pow(Math.random(), 0.6) * 0.65;
        const r = baseScale * 0.78 * radial;
        const x = r * 0.62 * Math.sin(theta) * Math.pow(Math.sin(theta / 2), 0.7);
        const y = -r * Math.cos(theta) * 0.82 + r * 0.15;
        pts.push({ x, y });
      }
      return pts;
    };

    // Helper: Rounded Shield points
    const getShieldPoints = (count: number): { x: number; y: number }[] => {
      const pts: { x: number; y: number }[] = [];
      const size = baseScale * 1.15;

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const factor = Math.pow(Math.pow(Math.abs(cosA), 4) + Math.pow(Math.abs(sinA), 4), -0.25);
        const x = size * cosA * factor * 0.85;
        const y = size * sinA * factor * 0.85;
        pts.push({ x, y });
      }
      return pts;
    };

    const dropletPoints = getDropletPoints(52);
    const shieldPoints = getShieldPoints(34);
    const allTargetPoints = [...dropletPoints, ...shieldPoints];

    // Initialize individual particles
    for (let i = 0; i < allTargetPoints.length; i++) {
      const target = allTargetPoints[i];
      const spawnAngle = (i / allTargetPoints.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.8;
      const spawnDist = (Math.random() * 260 + 200) * dpr;
      const originX = Math.cos(spawnAngle) * spawnDist;
      const originY = Math.sin(spawnAngle) * spawnDist;
      const originZ = (Math.random() - 0.5) * 200;

      const perpAngle = spawnAngle + Math.PI * 0.45 * (i % 2 === 0 ? 1 : -1);
      const ctrlDist = spawnDist * 0.55;
      const ctrlX = Math.cos(perpAngle) * ctrlDist;
      const ctrlY = Math.sin(perpAngle) * ctrlDist;

      const baseRadius = (Math.random() * 1.8 + 2.2) * dpr;

      const colorChoices = [
        '56, 189, 248',  // Cyan 400
        '14, 165, 233',  // Sky 500
        '96, 165, 250',  // Blue 400
        '255, 255, 255', // Pure luminous white
        '186, 230, 253', // Sky 200
      ];
      const baseColor = colorChoices[i % colorChoices.length];

      const distFromCenter = Math.sqrt(target.x * target.x + target.y * target.y);
      const waveProgress = (target.x + baseScale) / (baseScale * 2);
      const arrivalDelay = Math.min(0.85, Math.max(0.05, waveProgress * 0.4 + (distFromCenter / baseScale) * 0.2 + (Math.random() * 0.15)));

      particles.push({
        originX,
        originY,
        originZ,
        x: originX,
        y: originY,
        z: originZ,
        targetX: target.x,
        targetY: target.y,
        targetZ: 0,
        baseRadius,
        radius: baseRadius,
        alpha: 0.05,
        targetAlpha: Math.random() * 0.35 + 0.65,
        baseColor,
        ctrlX,
        ctrlY,
        arrivalDelay,
        arrivalDuration: 0.55 + Math.random() * 0.2,
        breathPhase: Math.random() * Math.PI * 2,
        breathSpeed: Math.random() * 2.0 + 1.5,
        breathAmp: (Math.random() * 2.5 + 1.5) * dpr,
      });
    }

    // Universal cross-browser rounded rectangle path helper
    const drawSafeRoundedRect = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    };

    // ==========================================
    // 2. MAIN 60 FPS RENDER LOOP
    // ==========================================
    const render = (timestamp: number) => {
      if (!isMounted) return;
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / TOTAL_DURATION);

      if (elapsed > 1100 && !typographyVisible && isMounted) {
        setTypographyVisible(true);
      }

      if (elapsed > 2400 && !fadeContainer && isMounted) {
        setFadeContainer(true);
      }

      if (progress >= 1) {
        if (isMounted) {
          setIsDismissed(true);
          if (onComplete) onComplete();
        }
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2 - (30 * dpr);
      const assemblyProgress = Math.min(1, progress / 0.40);

      let rotationAngle = 0;
      let lightPulseX = -9999;

      if (progress > 0.38) {
        const rotProgress = (progress - 0.38) / 0.35;
        if (rotProgress <= 1) {
          rotationAngle = Math.sin(rotProgress * Math.PI * 1.5) * 0.38 * (1 - rotProgress * 0.4);
        }

        const pulseProgress = (progress - 0.45) / 0.28;
        if (pulseProgress >= 0 && pulseProgress <= 1) {
          lightPulseX = -baseScale * 1.5 + pulseProgress * (baseScale * 3.0);
        }
      }

      let cameraScale = 1.0;
      let unifiedMergeAlpha = 0;

      if (progress > 0.70) {
        const expandProgress = (progress - 0.70) / 0.30;
        cameraScale = 1.0 + Math.pow(expandProgress, 2.2) * 2.8;
        unifiedMergeAlpha = Math.min(1, expandProgress * 1.6);
      }

      const fov = 800 * dpr;

      // Ambient radial energy glow
      const glowRadius = Math.max(10, (baseScale * 1.8 * (0.4 + assemblyProgress * 0.6)) * cameraScale);
      const glowGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, glowRadius);
      glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      glowGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.08)');
      glowGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Render 3D particles
      const renderedParticles: {
        x2d: number;
        y2d: number;
        z: number;
        scale: number;
        radius: number;
        alpha: number;
        color: string;
      }[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let t = 0;
        if (progress > p.arrivalDelay) {
          const localT = (progress - p.arrivalDelay) / p.arrivalDuration;
          t = Math.min(1, Math.max(0, localT));
          t = 1 - Math.pow(1 - t, 4);
        }

        const invT = 1 - t;
        let curX = invT * invT * p.originX + 2 * invT * t * p.ctrlX + t * t * p.targetX;
        let curY = invT * invT * p.originY + 2 * invT * t * p.ctrlY + t * t * p.targetY;
        let curZ = invT * p.originZ + t * p.targetZ;

        if (t > 0.6) {
          const breath = Math.sin((elapsed / 1000) * p.breathSpeed + p.breathPhase) * p.breathAmp * (t - 0.6);
          const angle = Math.atan2(curY, curX);
          curX += Math.cos(angle) * breath;
          curY += Math.sin(angle) * breath;
        }

        const cosR = Math.cos(rotationAngle);
        const sinR = Math.sin(rotationAngle);
        const rotX = curX * cosR - curZ * sinR;
        const rotZ = curX * sinR + curZ * cosR;

        const projScale = (fov / (fov + rotZ)) * cameraScale;
        const x2d = centerX + rotX * projScale;
        const y2d = centerY + curY * projScale;

        let alpha = p.alpha + (p.targetAlpha - p.alpha) * t;
        if (progress > 0.85) {
          alpha *= 1 - (progress - 0.85) / 0.15;
        }

        const distToPulse = Math.abs(rotX - lightPulseX);
        let pulseGlow = 0;
        if (distToPulse < 45 * dpr) {
          pulseGlow = (1 - distToPulse / (45 * dpr)) * 0.7;
        }

        const finalAlpha = Math.min(1, alpha + pulseGlow);
        const finalRadius = Math.max(0.5, p.baseRadius * projScale * (1 + pulseGlow * 0.4));

        renderedParticles.push({
          x2d,
          y2d,
          z: rotZ,
          scale: projScale,
          radius: finalRadius,
          alpha: finalAlpha,
          color: p.baseColor,
        });
      }

      renderedParticles.sort((a, b) => a.z - b.z);

      // Connection lines
      if (assemblyProgress > 0.6 && unifiedMergeAlpha < 0.7) {
        const lineAlphaFactor = (assemblyProgress - 0.6) / 0.4 * (1 - unifiedMergeAlpha);
        ctx.lineWidth = 1 * dpr;
        for (let i = 0; i < renderedParticles.length; i += 2) {
          for (let j = i + 1; j < renderedParticles.length; j += 3) {
            const p1 = renderedParticles[i];
            const p2 = renderedParticles[j];
            const dx = p1.x2d - p2.x2d;
            const dy = p1.y2d - p2.y2d;
            const distSq = dx * dx + dy * dy;
            const maxDistSq = Math.pow(38 * dpr * p1.scale, 2);

            if (distSq < maxDistSq) {
              const lineAlpha = (1 - distSq / maxDistSq) * 0.22 * lineAlphaFactor;
              ctx.strokeStyle = `rgba(186, 230, 253, ${lineAlpha})`;
              ctx.beginPath();
              ctx.moveTo(p1.x2d, p1.y2d);
              ctx.lineTo(p2.x2d, p2.y2d);
              ctx.stroke();
            }
          }
        }
      }

      // Draw individual particles
      for (let i = 0; i < renderedParticles.length; i++) {
        const p = renderedParticles[i];
        if (p.radius <= 0) continue;
        
        const haloGrad = ctx.createRadialGradient(p.x2d, p.y2d, 0, p.x2d, p.y2d, p.radius * 2.2);
        haloGrad.addColorStop(0, `rgba(${p.color}, ${p.alpha})`);
        haloGrad.addColorStop(0.5, `rgba(${p.color}, ${p.alpha * 0.4})`);
        haloGrad.addColorStop(1, `rgba(${p.color}, 0)`);
        
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(p.x2d, p.y2d, p.radius * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x2d, p.y2d, p.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Unified logo finale merge
      if (unifiedMergeAlpha > 0.05) {
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(cameraScale * 0.95, cameraScale * 0.95);
        ctx.globalAlpha = Math.min(1, unifiedMergeAlpha);

        const badgeSize = baseScale * 0.95;
        const bRadius = badgeSize * 0.26;
        
        ctx.shadowColor = 'rgba(56, 189, 248, 0.6)';
        ctx.shadowBlur = 25 * dpr;
        
        ctx.fillStyle = '#ffffff';
        drawSafeRoundedRect(ctx, -badgeSize / 2, -badgeSize / 2, badgeSize, badgeSize, bRadius);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        const dScale = badgeSize * 0.28;
        ctx.moveTo(0, -dScale * 1.3);
        ctx.bezierCurveTo(dScale * 0.9, -dScale * 0.3, dScale * 1.1, dScale * 0.8, 0, dScale * 1.3);
        ctx.bezierCurveTo(-dScale * 1.1, dScale * 0.8, -dScale * 0.9, -dScale * 0.3, 0, -dScale * 1.3);
        ctx.fill();

        ctx.restore();
      }

      if (isMounted) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      isMounted = false;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [onComplete]);

  const handleDismiss = () => {
    setIsDismissed(true);
    if (onComplete) onComplete();
  };

  if (isDismissed) return null;

  return (
    <div
      onClick={handleDismiss}
      className={`fixed inset-0 z-[10000] flex flex-col items-center justify-center select-none cursor-pointer overflow-hidden transition-opacity duration-700 ${
        fadeContainer ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
      style={{
        background: 'radial-gradient(circle at center, #0284c7 0%, #0369a1 42%, #075985 75%, #082f49 100%)',
      }}
      id="mm-motion-identity-screen"
    >
      {/* 60 FPS Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Brand Typography */}
      <div
        className={`relative z-10 flex flex-col items-center text-center mt-56 sm:mt-64 transition-all duration-700 ease-out transform ${
          typographyVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-6 scale-95'
        }`}
      >
        <h1 className="font-extrabold text-3xl sm:text-4xl text-white tracking-[0.22em] uppercase drop-shadow-lg font-display">
          MM SOLUTIONS
        </h1>

        <div className="flex items-center space-x-3 mt-2">
          <span className="h-0.5 w-6 bg-cyan-300/60 rounded-full" />
          <p className="text-xs sm:text-sm font-semibold tracking-[0.3em] text-cyan-100 uppercase drop-shadow-md">
            Premium Water Packaging
          </p>
          <span className="h-0.5 w-6 bg-cyan-300/60 rounded-full" />
        </div>

        <div className="mt-5 text-[10px] font-medium tracking-wider text-cyan-200/60 uppercase">
          Tap anywhere to enter
        </div>
      </div>
    </div>
  );
};

export default StartupAnimation;
