import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface ScreenTransitionProps {
  screenKey: string;
  children: React.ReactNode;
  className?: string;
}

export const ScreenTransition: React.FC<ScreenTransitionProps> = ({
  screenKey,
  children,
  className = '',
}) => (
  <AnimatePresence mode="wait">
    <motion.div
      key={screenKey}
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.99 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  </AnimatePresence>
);

interface SpatialCardProps {
  children: React.ReactNode;
  className?: string;
}

export const SpatialCard: React.FC<SpatialCardProps> = ({ children, className = '' }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: -(py - 0.5) * 5,
      ry: (px - 0.5) * 5,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  return (
    <motion.div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })}
      animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
      whileHover={{ y: -3 }}
      whileTap={{ y: 1 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
      className={`surface-2030 surface-2030-hover relative rounded-[24px] ${className}`}
    >
      {/* Top Liquid Specular Edge Reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 z-20 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent"
      />
      {/* Interactive Liquid Glass Caustic Glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-200"
        style={{
          opacity: tilt.active ? 0.65 : 0,
          background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 255, 255, 0.34), rgba(226, 232, 240, 0.1) 45%, transparent 70%)`,
        }}
      />
      {children}
    </motion.div>
  );
};

interface StaggerProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerList: React.FC<StaggerProps> = ({ children, className = '' }) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={{
      hidden: {},
      visible: {
        transition: { staggerChildren: 0.04 },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<StaggerProps> = ({ children, className = '' }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 10, scale: 0.98 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const HoverLiftCard: React.FC<StaggerProps> = ({ children, className = '' }) => (
  <motion.div
    whileHover={{ y: -2.5 }}
    whileTap={{ y: 1 }}
    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
    className={`surface-2030 surface-2030-hover relative overflow-hidden rounded-[22px] ${className}`}
  >
    {children}
  </motion.div>
);
