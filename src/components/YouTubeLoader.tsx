import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Droplets } from 'lucide-react';

export const YouTubeTopLoader: React.FC = () => {
  const location = useLocation();
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  // Trigger top bar animation on initial mount and route change
  useEffect(() => {
    setIsVisible(true);
    setProgress(15);

    const t1 = setTimeout(() => setProgress(45), 60);
    const t2 = setTimeout(() => setProgress(80), 160);
    const t3 = setTimeout(() => setProgress(100), 280);
    const t4 = setTimeout(() => {
      setIsVisible(false);
      setProgress(0);
    }, 450);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [location.pathname]);

  return (
    <>
      {/* Top Loading Bar */}
      {isVisible && (
        <div 
          className="fixed top-0 left-0 right-0 z-[9999] h-[2.5px] pointer-events-none overflow-hidden" 
          id="youtube-top-loader-container"
        >
          <div
            className="h-full bg-gradient-to-r from-red-600 via-red-500 to-rose-500 transition-all duration-200 ease-out relative"
            style={{
              width: `${progress}%`,
              boxShadow: '0 0 10px rgba(239, 68, 68, 0.8), 0 0 5px rgba(239, 68, 68, 0.6)'
            }}
          >
            {/* Glowing tip at the leading edge */}
            <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-r from-transparent to-white/60" />
            <div className="absolute right-0 -top-1 w-2.5 h-2.5 bg-red-400 rounded-full blur-[2px] animate-pulse" />
          </div>
        </div>
      )}
    </>
  );
};

export default YouTubeTopLoader;
