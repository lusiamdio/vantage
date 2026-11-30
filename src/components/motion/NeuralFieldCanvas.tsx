/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Calm 60fps Neural Field Canvas for Authentication Panel
 * Renders drifting luminous nodes (#2DD4BF / #F5B544) connected by transient synaptic lines
 * over deep midnight indigo (#0B1026), with convergence pulse on credential success.
 */

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface NeuralNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  accent: 'teal' | 'amber';
  phase: number;
}

interface NeuralFieldCanvasProps {
  convergePulse?: boolean;
  className?: string;
}

export const NeuralFieldCanvas: React.FC<NeuralFieldCanvasProps> = ({
  convergePulse = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const convergeRef = useRef(convergePulse);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    convergeRef.current = convergePulse;
  }, [convergePulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let nodes: NeuralNode[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (nodes.length === 0) {
        const count = width < 768 ? 22 : 34;
        nodes = Array.from({ length: count }, (_, idx) => ({
          x: ((idx * 173) % 1000) * (width / 1000),
          y: ((idx * 317) % 1000) * (height / 1000),
          vx: (((idx % 7) - 3) * 0.08) || 0.06,
          vy: ((((idx + 2) % 5) - 2) * 0.07) || -0.05,
          radius: idx % 5 === 0 ? 2.4 : 1.7,
          accent: idx % 6 === 0 ? 'amber' : 'teal',
          phase: idx * 0.45,
        }));
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.65;
      const cy = height * 0.5;
      const t = timeMs / 1000;
      const isConverging = convergeRef.current;
      const maxLinkDist = width < 768 ? 130 : 175;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          if (isConverging) {
            n.x += (cx - n.x) * 0.035;
            n.y += (cy - n.y) * 0.035;
          } else {
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;
          }
        }
      }

      // Draw forming & dissolving synaptic edges (6s calm harmonic wave)
      ctx.lineWidth = 0.85;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            const harmonic = 0.55 + 0.45 * Math.sin(t * ((Math.PI * 2) / 6) + a.phase);
            const alpha = (1 - dist / maxLinkDist) * (isConverging ? 0.38 : 0.22) * harmonic;
            ctx.strokeStyle =
              a.accent === 'amber' && b.accent === 'amber'
                ? `rgba(245, 181, 68, ${alpha.toFixed(3)})`
                : `rgba(45, 212, 191, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw luminous nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pulse = prefersReduced
          ? 0.75
          : 0.65 + 0.35 * Math.sin(t * ((Math.PI * 2) / 6) + n.phase);
        const rgb = n.accent === 'amber' ? '245, 181, 68' : '45, 212, 191';

        // Soft halo
        ctx.fillStyle = `rgba(${rgb}, ${(0.14 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * 3.4, 0, Math.PI * 2);
        ctx.fill();

        // Core point
        ctx.fillStyle = `rgba(${rgb}, ${(0.85 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (prefersReduced) {
      drawFrame(0);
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
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 w-full h-full ${className}`}
    />
  );
};
