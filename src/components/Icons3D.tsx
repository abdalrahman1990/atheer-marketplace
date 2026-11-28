import React from 'react';
import { motion } from 'motion/react';

interface Icon3DProps {
  size?: number;
  className?: string;
  floating?: boolean;
}

const spatialSpring = { type: 'spring' as const, stiffness: 380, damping: 22 };

const floatAnimation = {
  y: [0, -3, 0],
  transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const },
};

/* Vivid Colorful Glossy 3D Sculpted Icons with Specular Highlights */

export const Icon3DEscrow: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: -3 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(37,99,235,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dEscrowShield" x1="8" y1="4" x2="40" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="50%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="c3dEscrowSeal" x1="15" y1="13" x2="33" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    <path
      d="M24 6.5C29.5 8.7 35.5 10.7 39.5 12.1C40.4 12.4 41 13.3 41 14.3V24C41 34 33.8 41.7 24.8 44.9C24.3 45.1 23.7 45.1 23.2 44.9C14.2 41.7 7 34 7 24V14.3C7 13.3 7.6 12.4 8.5 12.1C12.5 10.7 18.5 8.7 24 6.5Z"
      fill="#1E3A8A"
    />
    <path
      d="M24 4C29.5 6.2 35.5 8.2 39.5 9.6C40.4 9.9 41 10.8 41 11.8V21.5C41 31.5 33.8 39.2 24.8 42.4C24.3 42.6 23.7 42.6 23.2 42.4C14.2 39.2 7 31.5 7 21.5V11.8C7 10.8 7.6 9.9 8.5 9.6C12.5 8.2 18.5 6.2 24 4Z"
      fill="url(#c3dEscrowShield)"
      stroke="rgba(255,255,255,0.6)"
      strokeWidth="1.2"
    />
    <circle cx="24" cy="22.5" r="9.5" fill="url(#c3dEscrowSeal)" stroke="#FFFFFF" strokeWidth="1.6" />
    <path
      d="M19.5 22.8L22.5 25.8L28.8 19.2"
      stroke="#FFFFFF"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </motion.svg>
);

export const Icon3DCalendar: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: 3 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(244,63,94,0.24)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dCalTop" x1="6" y1="9" x2="42" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="100%" stopColor="#E11D48" />
      </linearGradient>
      <linearGradient id="c3dCalBody" x1="6" y1="14" x2="42" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
    </defs>
    <rect x="6" y="12.5" width="36" height="32" rx="10" fill="#94A3B8" />
    <rect x="6" y="9.5" width="36" height="32" rx="10" fill="url(#c3dCalBody)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" />
    <path d="M6 18.5C6 13.5 10 9.5 15 9.5H33C38 9.5 42 13.5 42 18.5V21H6V18.5Z" fill="url(#c3dCalTop)" />
    <rect x="13.5" y="4.5" width="5" height="9" rx="2.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.1" />
    <rect x="29.5" y="4.5" width="5" height="9" rx="2.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.1" />
    <rect x="12" y="25" width="6.5" height="5.5" rx="2" fill="#38BDF8" />
    <rect x="20.7" y="25" width="6.5" height="5.5" rx="2" fill="#A78BFA" />
    <rect x="29.5" y="25" width="6.5" height="5.5" rx="2" fill="#E2E8F0" />
    <rect x="12" y="33" width="6.5" height="5.5" rx="2" fill="#E2E8F0" />
    <rect x="20.7" y="33" width="6.5" height="5.5" rx="2" fill="#10B981" />
  </motion.svg>
);

export const Icon3DCreator: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: -4 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(139,92,246,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dCamBody" x1="5" y1="10" x2="43" y2="39" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#A78BFA" />
        <stop offset="52%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#6D28D9" />
      </linearGradient>
      <linearGradient id="c3dCamLens" x1="17" y1="18" x2="31" y2="31" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22D3EE" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    <path d="M16 11C17.2 7.8 18.8 6.5 21 6.5H27C29.2 6.5 30.8 7.8 32 11H16Z" fill="#EC4899" />
    <rect x="5" y="13" width="38" height="29" rx="10" fill="#4C1D95" />
    <rect x="5" y="10" width="38" height="29" rx="10" fill="url(#c3dCamBody)" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
    <circle cx="24" cy="24.5" r="10.5" fill="#FFFFFF" />
    <circle cx="24" cy="24.5" r="7" fill="url(#c3dCamLens)" />
    <circle cx="24" cy="24.5" r="2.8" fill="#F472B6" />
    <circle cx="26.2" cy="22.3" r="1.3" fill="#FFFFFF" />
  </motion.svg>
);

export const Icon3DSearch: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: 5 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(20,184,166,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dSearchRing" x1="7" y1="6" x2="35" y2="33" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#2DD4BF" />
        <stop offset="100%" stopColor="#0D9488" />
      </linearGradient>
      <linearGradient id="c3dSearchGlass" x1="13" y1="11" x2="29" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#BAE6FD" />
      </linearGradient>
    </defs>
    <path d="M30 31.5L40.5 42" stroke="#C2410C" strokeWidth="7.5" strokeLinecap="round" />
    <path d="M30 29L40.5 39.5" stroke="#FB923C" strokeWidth="7.5" strokeLinecap="round" />
    <circle cx="21" cy="22" r="14" fill="#0F766E" />
    <circle cx="21" cy="19.5" r="14" fill="url(#c3dSearchRing)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" />
    <circle cx="21" cy="19.5" r="8.5" fill="url(#c3dSearchGlass)" stroke="#FFFFFF" strokeWidth="1.2" />
    <path d="M16 16.5C17.2 14.8 19 14 21 14" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </motion.svg>
);

export const Icon3DEarnings: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotateY: 16 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(245,158,11,0.3)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dGoldCoin" x1="8" y1="6" x2="40" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="45%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <ellipse cx="24" cy="27" rx="16.5" ry="15" fill="#B45309" />
    <circle cx="24" cy="21.5" r="16.5" fill="url(#c3dGoldCoin)" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" />
    <circle cx="24" cy="21.5" r="11.5" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1" />
    <path
      d="M24 14V29M27.5 17.5C27.5 16.1 25.9 15.3 24 15.3C22.1 15.3 20.5 16.2 20.5 17.6C20.5 21 27.5 19.3 27.5 23.1C27.5 24.6 26 25.7 24 25.7C21.9 25.7 20.5 24.7 20.5 23.3"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </motion.svg>
);

export const Icon3DChat: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: -4 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(14,165,233,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dChatSky" x1="7" y1="5" x2="41" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    <path
      d="M7 17.5C7 12.3 11.2 8 16.5 8H31.5C36.8 8 41 12.3 41 17.5V28C41 33.2 36.8 37.5 31.5 37.5H21L11.5 44.5V37C8.9 35.9 7 33.2 7 30V17.5Z"
      fill="#0369A1"
    />
    <path
      d="M7 14.5C7 9.3 11.2 5 16.5 5H31.5C36.8 5 41 9.3 41 14.5V25C41 30.2 36.8 34.5 31.5 34.5H21L11.5 41.5V34C8.9 32.9 7 30.2 7 27V14.5Z"
      fill="url(#c3dChatSky)"
      stroke="rgba(255,255,255,0.65)"
      strokeWidth="1.2"
    />
    <circle cx="17" cy="20" r="2.7" fill="#FFFFFF" />
    <circle cx="24" cy="20" r="2.7" fill="#FDE047" />
    <circle cx="31" cy="20" r="2.7" fill="#6EE7B7" />
  </motion.svg>
);

export const Icon3DAdminCube: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: 6 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(99,102,241,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dCubeTop" x1="8" y1="5" x2="40" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#06B6D4" />
      </linearGradient>
      <linearGradient id="c3dCubeLeft" x1="8" y1="14" x2="24" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#818CF8" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
      <linearGradient id="c3dCubeRight" x1="24" y1="14" x2="40" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    <path d="M24 5L40 14L24 23L8 14L24 5Z" fill="url(#c3dCubeTop)" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M8 14L24 23V42L8 33V14Z" fill="url(#c3dCubeLeft)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M40 14L24 23V42L40 33V14Z" fill="url(#c3dCubeRight)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinejoin="round" />
  </motion.svg>
);

export const Icon3DPhoto: React.FC<Icon3DProps> = ({
  size = 42,
  className = '',
}) => (
  <motion.svg
    whileHover={{ y: -3, scale: 1.08, rotate: -4 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(236,72,153,0.26)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dPhotoCard" x1="6" y1="9" x2="40" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F472B6" />
        <stop offset="55%" stopColor="#EC4899" />
        <stop offset="100%" stopColor="#BE185D" />
      </linearGradient>
    </defs>
    <rect x="11" y="6" width="31" height="27" rx="8" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.2" transform="rotate(6 26 19)" />
    <rect x="6" y="12" width="34" height="28" rx="9" fill="#831843" />
    <rect x="6" y="9" width="34" height="28" rx="9" fill="url(#c3dPhotoCard)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
    <circle cx="15" cy="18" r="3.4" fill="#FDE047" />
    <path d="M10 33L19 23L26 29L31 24L36 33H10Z" fill="#FFFFFF" />
  </motion.svg>
);

export const Icon3DWallet: React.FC<Icon3DProps> = ({
  size = 42,
  className = '',
}) => (
  <motion.svg
    whileHover={{ y: -3, scale: 1.08, rotateY: 12 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(16,185,129,0.28)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dWalletBody" x1="5" y1="12" x2="42" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="55%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>
    <rect x="9" y="7" width="32" height="19" rx="7" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="1.2" />
    <rect x="5" y="15.5" width="37" height="25" rx="9" fill="#065F46" />
    <rect x="5" y="12.5" width="37" height="25" rx="9" fill="url(#c3dWalletBody)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
    <rect x="29" y="20" width="14" height="9.5" rx="4" fill="#0F172A" />
    <circle cx="34" cy="24.8" r="2.4" fill="#38BDF8" />
  </motion.svg>
);

export const Icon3DTeam: React.FC<Icon3DProps> = ({
  size = 42,
  className = '',
}) => (
  <motion.svg
    whileHover={{ y: -3, scale: 1.08 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(59,130,246,0.26)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dTeamBlue" x1="8" y1="8" x2="32" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
      <linearGradient id="c3dTeamPink" x1="26" y1="12" x2="43" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F472B6" />
        <stop offset="100%" stopColor="#DB2777" />
      </linearGradient>
    </defs>
    <circle cx="33" cy="17.5" r="5.5" fill="url(#c3dTeamPink)" stroke="#FFFFFF" strokeWidth="1.2" />
    <path d="M26 37C26 31.2 30.2 27 35.5 27C39.8 27 43 30 43 34.5V37H26Z" fill="url(#c3dTeamPink)" stroke="#FFFFFF" strokeWidth="1.2" />
    <circle cx="19.5" cy="15.5" r="7.5" fill="url(#c3dTeamBlue)" stroke="#FFFFFF" strokeWidth="1.3" />
    <path d="M6 40C6 32.3 12 26 19.5 26C27 26 33 32.3 33 40H6Z" fill="url(#c3dTeamBlue)" stroke="#FFFFFF" strokeWidth="1.3" />
  </motion.svg>
);

export const Icon3DRocket: React.FC<Icon3DProps> = ({
  size = 44,
  className = '',
  floating = false,
}) => (
  <motion.svg
    animate={floating ? floatAnimation : undefined}
    whileHover={{ y: -3, scale: 1.08, rotate: 6 }}
    whileTap={{ y: 1, scale: 0.95 }}
    transition={spatialSpring}
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={`shrink-0 drop-shadow-[0_8px_16px_rgba(99,102,241,0.3)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="c3dRocketHull" x1="15" y1="5" x2="33" y2="33" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#818CF8" />
        <stop offset="55%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#4338CA" />
      </linearGradient>
      <linearGradient id="c3dRocketFlame" x1="20" y1="33" x2="28" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="50%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#EF4444" />
      </linearGradient>
    </defs>
    <path d="M16 28C11.5 28.5 8.5 31 8.5 31L13 20.5L16 28Z" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="1.1" />
    <path d="M32 28C36.5 28.5 39.5 31 39.5 31L35 20.5L32 28Z" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="1.1" />
    <path d="M24 4.5C30.8 11 33.5 20.5 31.2 32.5H16.8C14.5 20.5 17.2 11 24 4.5Z" fill="url(#c3dRocketHull)" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" />
    <circle cx="24" cy="18" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
    <path d="M20 33.5H28L24 44L20 33.5Z" fill="url(#c3dRocketFlame)" />
  </motion.svg>
);
