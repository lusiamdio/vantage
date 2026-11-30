/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage 12-Second Cinematic Psychometric Hero Sequence & Continuous Scroll Journey Line
 * 0-3s: Single point of light expands into rotating constellation
 * 3-6s: Resolves into profile silhouette of a human head built from fine particles
 * 6-9.5s: Colored psychometric threads (personality, cognitive, values) weave into radar geometry
 * 9.5-12s: Gentle 5% camera push-in & soft loop-back to constellation
 */

import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '../../services/i18nContext';

interface ParticleSpec {
  constellationAngle: number;
  constellationRadius: number;
  headX: number;
  headY: number;
  radarX: number;
  radarY: number;
  accent: 'teal' | 'amber' | 'cyan';
  size: number;
  phase: number;
}

// Normalized coordinates (-1..1) tracing a calm, noble human profile silhouette
const HEAD_PROFILE_ANCHORS: [number, number][] = [
  [-0.12, -0.78],
  [0.08, -0.82],
  [0.26, -0.76],
  [0.39, -0.62],
  [0.44, -0.45],
  [0.42, -0.30], // forehead
  [0.49, -0.18], // brow ridge
  [0.57, -0.02], // nose bridge
  [0.59, 0.05],  // nose tip
  [0.48, 0.10],
  [0.51, 0.19],  // upper lip
  [0.49, 0.25],  // lower lip
  [0.44, 0.34],  // chin
  [0.34, 0.42],  // jawline
  [0.20, 0.48],  // throat
  [0.19, 0.72],  // front neck
  [-0.22, 0.72], // back neck
  [-0.31, 0.50], // nape
  [-0.42, 0.22], // occiput
  [-0.47, -0.05],
  [-0.45, -0.35],
  [-0.35, -0.60],
  [-0.22, -0.73],
];

// Normalized 5-axis radar polygon vertices
const RADAR_VERTICES: [number, number][] = [
  [0, -0.42],
  [0.40, -0.14],
  [0.26, 0.34],
  [-0.28, 0.32],
  [-0.39, -0.12],
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOutSine(t: number) {
  return -(Math.cos(Math.PI * Math.max(0, Math.min(1, t))) - 1) / 2;
}

export const CinematicHeroSequence: React.FC<{
  assessedCount?: number;
  occupationsCount?: number;
  onStartAssessment?: () => void;
}> = ({ assessedCount = 0, occupationsCount = 0, onStartAssessment }) => {
  const { tr } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;

    // Build deterministic particle field (190 particles -> <4ms per frame)
    const count = 185;
    const particles: ParticleSpec[] = Array.from({ length: count }, (_, idx) => {
      const anchor = HEAD_PROFILE_ANCHORS[idx % HEAD_PROFILE_ANCHORS.length];
      const nextAnchor = HEAD_PROFILE_ANCHORS[(idx + 1) % HEAD_PROFILE_ANCHORS.length];
      const frac = ((idx * 37) % 100) / 100;
      const isOutline = idx % 3 !== 0;

      let hx = lerp(anchor[0], nextAnchor[0], frac);
      let hy = lerp(anchor[1], nextAnchor[1], frac);
      if (!isOutline) {
        // Interior neural matrix density inside the silhouette
        const pull = 0.2 + (((idx * 53) % 75) / 100);
        hx *= pull;
        hy *= pull;
      } else {
        hx += (((idx % 7) - 3) * 0.008);
        hy += (((idx % 5) - 2) * 0.008);
      }

      const radarIdx = idx % RADAR_VERTICES.length;
      const radarNext = RADAR_VERTICES[(radarIdx + 1) % RADAR_VERTICES.length];
      const rFrac = ((idx * 29) % 100) / 100;
      const rx = lerp(radarIdx % 2 === 0 ? RADAR_VERTICES[radarIdx][0] : 0, radarNext[0], rFrac);
      const ry = lerp(radarIdx % 2 === 0 ? RADAR_VERTICES[radarIdx][1] : 0, radarNext[1], rFrac);

      const accent: ParticleSpec['accent'] =
        idx % 4 === 0 ? 'amber' : idx % 3 === 0 ? 'cyan' : 'teal';

      return {
        constellationAngle: (idx / count) * Math.PI * 2 + (idx % 5) * 0.4,
        constellationRadius: 0.14 + ((idx * 19) % 100) * 0.007,
        headX: hx,
        headY: hy,
        radarX: rx,
        radarY: ry,
        accent,
        size: isOutline ? 1.85 : 1.35,
        phase: idx * 0.23,
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 960;
      height = canvas.clientHeight || 440;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height);

      // 12-second loop cycle
      const cycleSec = prefersReduced ? 7.5 : (timeMs / 1000) % 12;
      const scaleDim = Math.min(width * 0.36, height * 0.49);
      const cx = width * 0.5;
      const cy = height * 0.51;

      // Camera 5% push-in across sequence
      const pushIn = prefersReduced ? 1.02 : 1 + 0.05 * Math.sin((cycleSec / 12) * Math.PI);

      // Stage blend weights
      let toHead = 0;
      let threadWeight = 0;
      let toConstellationBack = 0;

      if (cycleSec < 3.0) {
        // Opening point of light -> rotating constellation
        toHead = 0;
        threadWeight = 0;
      } else if (cycleSec < 6.0) {
        // Resolve constellation into human head particle silhouette
        toHead = easeInOutSine((cycleSec - 3.0) / 2.2);
        threadWeight = Math.max(0, (cycleSec - 4.8) / 1.2) * 0.35;
      } else if (cycleSec < 9.5) {
        // Colored threads weave & settle into radar-chart inside silhouette
        toHead = 1;
        threadWeight = easeInOutSine(Math.min(1, (cycleSec - 6.0) / 1.8));
      } else {
        // Soft loop back to opening constellation
        const backProgress = easeInOutSine((cycleSec - 9.5) / 2.5);
        toHead = 1 - backProgress;
        threadWeight = 1 - backProgress;
        toConstellationBack = backProgress;
      }

      const expandFactor =
        cycleSec < 1.2 ? easeInOutSine(cycleSec / 1.2) : 1;
      const rot = cycleSec * 0.28;

      // Subtle atmospheric center glow
      const radialGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, scaleDim * 1.35);
      radialGlow.addColorStop(0, 'rgba(45, 212, 191, 0.14)');
      radialGlow.addColorStop(0.55, 'rgba(245, 181, 68, 0.04)');
      radialGlow.addColorStop(1, 'rgba(11, 16, 38, 0)');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, width, height);

      // Compute active particle positions
      const pts: { x: number; y: number; accent: ParticleSpec['accent']; size: number }[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const cAngle = p.constellationAngle + rot;
        const cRad = p.constellationRadius * expandFactor;
        const cX = Math.cos(cAngle) * cRad;
        const cY = Math.sin(cAngle) * cRad * 0.88;

        const targetX = lerp(p.headX, p.radarX, threadWeight * 0.25);
        const targetY = lerp(p.headY, p.radarY, threadWeight * 0.25);

        const normX = lerp(cX, targetX, toHead) * (1 - toConstellationBack * 0.15);
        const normY = lerp(cY, targetY, toHead) * (1 - toConstellationBack * 0.15);

        const px = cx + normX * scaleDim * pushIn;
        const py = cy + normY * scaleDim * pushIn;
        pts.push({ x: px, y: py, accent: p.accent, size: p.size });
      }

      // Draw silhouette outline curve lightly when head emerges
      if (toHead > 0.15) {
        ctx.save();
        ctx.strokeStyle = `rgba(45, 212, 191, ${(0.22 * toHead).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        HEAD_PROFILE_ANCHORS.forEach(([ax, ay], idx) => {
          const sx = cx + ax * scaleDim * pushIn;
          const sy = cy + ay * scaleDim * pushIn;
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Draw woven psychometric threads settling into radar polygon inside head
      if (threadWeight > 0.05) {
        const radarR = scaleDim * 0.92 * pushIn;
        const polyPts = RADAR_VERTICES.map(([vx, vy]) => ({
          x: cx + vx * radarR * threadWeight,
          y: cy + vy * radarR * threadWeight,
        }));

        // Concentric radar rings
        ctx.save();
        [0.45, 0.78, 1.0].forEach((ringScale) => {
          ctx.strokeStyle = `rgba(148, 163, 184, ${(0.14 * threadWeight).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          RADAR_VERTICES.forEach(([vx, vy], idx) => {
            const sx = cx + vx * radarR * ringScale * threadWeight;
            const sy = cy + vy * radarR * ringScale * threadWeight;
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
          ctx.stroke();
        });

        // Colored interwoven trait threads: Personality (Teal), Cognitive (Amber), Values (Sky)
        const threadColors = [
          `rgba(45, 212, 191, ${(0.65 * threadWeight).toFixed(3)})`,
          `rgba(245, 181, 68, ${(0.65 * threadWeight).toFixed(3)})`,
          `rgba(56, 189, 248, ${(0.55 * threadWeight).toFixed(3)})`,
        ];

        polyPts.forEach((pt, idx) => {
          ctx.strokeStyle = threadColors[idx % threadColors.length];
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          const ctrlX = cx + Math.sin(cycleSec * 1.1 + idx) * 26 * (1 - threadWeight);
          const ctrlY = cy + Math.cos(cycleSec * 1.1 + idx) * 26 * (1 - threadWeight);
          ctx.quadraticCurveTo(ctrlX, ctrlY, pt.x, pt.y);
          ctx.stroke();
        });

        // Settled radar polygon perimeter + translucent fill
        ctx.fillStyle = `rgba(45, 212, 191, ${(0.18 * threadWeight).toFixed(3)})`;
        ctx.strokeStyle = `rgba(45, 212, 191, ${(0.85 * threadWeight).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        polyPts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw fine particles
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const rgb =
          pt.accent === 'amber'
            ? '245, 181, 68'
            : pt.accent === 'cyan'
            ? '56, 189, 248'
            : '45, 212, 191';
        ctx.fillStyle = `rgba(${rgb}, 0.82)`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (prefersReduced) {
      drawFrame(7500);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (now: number) => {
      drawFrame(now);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReduced]);

  return (
    <div className="relative w-full rounded-3xl overflow-hidden vantage-glass shadow-2xl">
      {/* Three-layer calm parallax depth backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1026] via-[#0E1535] to-[#0B1026]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-[#2DD4BF]/8 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[420px] h-[220px] rounded-full bg-[#F5B544]/7 blur-[120px]"
      />

      {/* Unobstructed centered particle stage */}
      <div className="relative w-full h-64 sm:h-80 md:h-[350px] pt-4">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Centered lower synthesis bar (borderless) */}
      <div className="relative z-10 px-6 sm:px-10 py-5 bg-[#0B1026]/55 flex flex-col items-center text-center gap-2">
        <h2 className="text-base sm:text-xl font-bold text-white tracking-tight text-balance">
          {tr(
            'Five-Factor Personality, Cognitive Style & Values in Resonance',
            'Personnalité en Cinq Facteurs, Style Cognitif & Valeurs en Résonance',
            'Personalidade dos Cinco Fatores, Estilo Cognitivo e Valores em Ressonância'
          )}
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-400">
          <span className="text-[#2DD4BF] font-medium">
            {tr('Personality Matrix', 'Matrice de Personnalité', 'Matriz de Personalidade')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#F5B544] font-medium">
            {tr('Cognitive Fluidity', 'Fluidité Cognitive', 'Fluidez Cognitiva')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-400 font-medium">
            {tr('Vocational Values', 'Valeurs Professionnelles', 'Valores Vocacionais')}
          </span>
          {(assessedCount > 0 || occupationsCount > 0) && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono tabular-nums text-slate-200">{assessedCount.toLocaleString()}</span>{' '}
                {tr('assessments', 'bilans', 'avaliações')} /{' '}
                <span className="font-mono tabular-nums text-slate-200">{occupationsCount.toLocaleString()}</span>{' '}
                {tr('roles', 'métiers', 'funções')}
              </span>
            </>
          )}
        </div>
        {onStartAssessment && (
          <button
            type="button"
            onClick={onStartAssessment}
            className="mt-1 text-xs font-semibold text-[#2DD4BF] hover:text-white transition-colors"
          >
            {tr(
              'Explore live assessment battery →',
              'Explorer la batterie d’évaluation en direct →',
              'Explorar bateria de avaliação ao vivo →'
            )}
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Continuous scroll-driven vertical pathway line guiding the eye smoothly between landing sections.
 */
export const ScrollJourneyLine: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleY = useTransform(scrollYProgress, [0, 1], [0.02, 1]);

  if (prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-3 lg:left-5 top-28 bottom-16 w-[2px] z-20 hidden sm:block opacity-75"
    >
      <div className="absolute inset-0 bg-slate-800/40 rounded-full" />
      <motion.div
        style={{ scaleY, transformOrigin: 'top center' }}
        className="w-full h-full rounded-full bg-gradient-to-b from-[#2DD4BF] via-[#38BDF8] to-[#F5B544] shadow-[0_0_12px_rgba(45,212,191,0.45)]"
      />
    </div>
  );
};
