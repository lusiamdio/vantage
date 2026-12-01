/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Brand Logo Component
 * Uses src/assets/images/vantage-icon.svg consistently across dark and light surfaces.
 */

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import vantageIconUrl from '../../assets/images/vantage-icon.svg';

interface VantageLogoProps {
  showWordmark?: boolean;
  animated?: boolean;
  surface?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  wordmarkClassName?: string;
}

export const VantageLogo: React.FC<VantageLogoProps> = ({
  showWordmark = true,
  animated = false,
  surface = 'dark',
  size = 'md',
  wordmarkClassName = '',
}) => {
  const prefersReduced = useReducedMotion();

  const iconBoxClasses =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg p-1'
      : size === 'lg'
        ? 'w-10 h-10 rounded-xl p-1.5'
        : 'w-8 h-8 rounded-xl p-1';

  const wordmarkSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-lg';

  const content = (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none bg-transparent">
      <span
        className={`inline-flex items-center justify-center shrink-0 transition-transform bg-transparent ${iconBoxClasses}`}
      >
        <img
          src={vantageIconUrl}
          alt="Vantage logo"
          className={`w-full h-full object-contain ${
            surface === 'dark' ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.22)]' : ''
          }`}
        />
      </span>
      {showWordmark && (
        <span
          className={`font-extrabold tracking-wider whitespace-nowrap ${wordmarkSize} ${
            surface === 'light' ? 'text-slate-950' : 'text-white'
          } ${wordmarkClassName}`}
        >
          VANTAGE
        </span>
      )}
    </span>
  );

  if (!animated || prefersReduced) {
    return content;
  }

  return (
    <motion.span
      className="inline-flex items-center"
      initial={{ opacity: 0, y: -10, scale: 0.92 }}
      animate={{ opacity: 1, y: [0, -5, 0, -2, 0], scale: 1 }}
      transition={{
        opacity: { duration: 0.35 },
        scale: { type: 'spring', stiffness: 420, damping: 14 },
        y: { duration: 0.9, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' },
      }}
      whileHover={{
        y: -3,
        scale: 1.07,
        transition: { type: 'spring', stiffness: 480, damping: 12 },
      }}
      whileTap={{ scale: 0.94, y: 1 }}
    >
      {content}
    </motion.span>
  );
};
