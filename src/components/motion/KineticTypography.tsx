/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Kinetic Typography & Highlight Motion Primitives
 * Honors prefers-reduced-motion and animates strictly compositor properties.
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

export interface KineticSegment {
  text: string;
  variant?: 'default' | 'teal' | 'serif' | 'highlight';
  tooltip?: string;
}

interface KineticHeadlineProps {
  segments: KineticSegment[];
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  staggerMs?: number;
}

const EASE_CALIBRATED = [0.22, 1, 0.36, 1] as const;

export const HighlightedPhrase: React.FC<{
  children: React.ReactNode;
  tooltip?: string;
  delay?: number;
}> = ({ children, tooltip, delay = 0.25 }) => {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  return (
    <span
      className="relative inline-block px-1.5 py-0.5 mx-0.5 rounded-md align-baseline cursor-default tracking-[0.02em] text-white font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]"
      tabIndex={tooltip ? 0 : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {/* Amber marker-swipe drawing left to right behind text over 700ms */}
      <motion.span
        aria-hidden="true"
        initial={prefersReduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0.85 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.7, delay, ease: EASE_CALIBRATED }
        }
        style={{
          transformOrigin: 'left center',
          boxShadow: '0 0 18px rgba(45, 212, 191, 0.24)',
        }}
        className="pointer-events-none absolute inset-0 rounded-md bg-[#F5B544]/28 border-b-2 border-[#F5B544]"
      />

      <span className="relative z-10">{children}</span>

      {/* Tooltip scaling cleanly from 95% with soft shadow */}
      <AnimatePresence>
        {tooltip && hovered && (
          <motion.span
            role="tooltip"
            initial={prefersReduced ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 2 }}
            transition={{ duration: 0.16, ease: EASE_CALIBRATED }}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2.5 z-40 w-max max-w-[240px] px-3 py-2 rounded-xl bg-[#0F1738]/95 backdrop-blur-md text-[11px] leading-snug text-slate-100 font-sans font-normal tracking-normal shadow-2xl border border-[#2DD4BF]/25 text-center"
          >
            {tooltip}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

export const KineticHeadline: React.FC<KineticHeadlineProps> = ({
  segments,
  className = '',
  as = 'h1',
  staggerMs = 40,
}) => {
  const prefersReduced = useReducedMotion();
  const Tag = as;

  let runningIndex = 0;

  return (
    <Tag className={`text-balance ${className}`}>
      {segments.map((seg, sIdx) => {
        if (seg.variant === 'highlight') {
          const delay = (runningIndex * staggerMs) / 1000;
          runningIndex += 2;
          return (
            <React.Fragment key={`seg-${sIdx}`}>
              {' '}
              <HighlightedPhrase tooltip={seg.tooltip} delay={Math.min(0.6, delay)}>
                {seg.text}
              </HighlightedPhrase>
            </React.Fragment>
          );
        }

        const words = seg.text.trim().split(/\s+/).filter(Boolean);
        return (
          <React.Fragment key={`seg-${sIdx}`}>
            {sIdx > 0 ? ' ' : ''}
            {words.map((word, wIdx) => {
              const order = runningIndex++;
              const delaySec = prefersReduced ? 0 : (order * staggerMs) / 1000;

              const variantClass =
                seg.variant === 'teal'
                  ? 'text-[#2DD4BF]'
                  : seg.variant === 'serif'
                  ? 'font-serif italic text-[#F5B544] font-medium'
                  : '';

              return (
                <React.Fragment key={`w-${sIdx}-${wIdx}`}>
                  <span className="inline-block overflow-hidden align-bottom">
                    <motion.span
                      className={`inline-block ${variantClass}`}
                      initial={prefersReduced ? { y: 0, opacity: 1 } : { y: '105%', opacity: 0 }}
                      whileInView={{ y: '0%', opacity: 1 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.5, delay: delaySec, ease: EASE_CALIBRATED }
                      }
                    >
                      {word}
                    </motion.span>
                  </span>
                  {wIdx < words.length - 1 ? ' ' : ''}
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}
    </Tag>
  );
};

export const LineByLineReveal: React.FC<{
  lines: string[];
  className?: string;
  lineClassName?: string;
}> = ({ lines, className = '', lineClassName = '' }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div className={className}>
      {lines.map((line, idx) => (
        <motion.span
          key={idx}
          className={`block ${lineClassName}`}
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.45, delay: idx * 0.08, ease: EASE_CALIBRATED }
          }
        >
          {line}
        </motion.span>
      ))}
    </div>
  );
};

export const TabularCounter: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}> = ({ value, suffix = '', prefix = '', durationMs = 900, className = '' }) => {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(prefersReduced ? value : 0);
  const previousRef = useRef<number>(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplayValue(value);
      previousRef.current = value;
      return;
    }

    const startVal = previousRef.current;
    const delta = value - startVal;
    if (delta === 0) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + delta * eased);
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        previousRef.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReduced]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  );
};
