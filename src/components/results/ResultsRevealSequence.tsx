/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage 10-Second Psychometric Results Reveal Sequence & 1080x1080 Shareable Loop Card
 * 0-2.4s: Scattered dots spiral inward & condense into glowing core ("Analyzing your responses")
 * 2.4-5.6s: Core bursts into multi-axis SVG radar drawing trait-by-trait (150ms stagger)
 * 5.6-8.2s: Trait scores count up, dominant trait glows amber, "You are a [Profile]" assembles letter-by-letter
 * 8.2-10s: Stacked insight cards (Strengths, Blind Spots, Work Style, Growth Areas) cascade at 100ms stagger
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AssessmentResultRecord, UserProfile } from '../../types';
import { generateHarmonicPredictiveProfile } from '../../services/predictiveEngine';
import { TabularCounter } from '../motion/KineticTypography';
import { useI18n } from '../../services/i18nContext';
import { VantageLogo } from '../common/VantageLogo';

interface ResultsRevealSequenceProps {
  results: AssessmentResultRecord;
  userProfile?: UserProfile | null;
  onCompleteReveal: () => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

function getPolarPoint(
  cx: number,
  cy: number,
  radius: number,
  index: number,
  total: number
) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

export const ResultsRevealSequence: React.FC<ResultsRevealSequenceProps> = ({
  results,
  userProfile,
  onCompleteReveal,
}) => {
  const { tr } = useI18n();
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState<'spiral' | 'radar' | 'headline' | 'cards'>(
    prefersReduced ? 'cards' : 'spiral'
  );

  const forecast = useMemo(
    () =>
      results.harmonicForecast?.aiIndustrialAlignment
        ? results.harmonicForecast
        : generateHarmonicPredictiveProfile(results, userProfile || undefined),
    [results, userProfile]
  );

  const traits = useMemo(
    () => [
      { key: 'openness', label: tr('Openness', 'Ouverture', 'Abertura'), sten: results.bigFive.openness.sten, pct: results.bigFive.openness.percentile },
      { key: 'conscientiousness', label: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), sten: results.bigFive.conscientiousness.sten, pct: results.bigFive.conscientiousness.percentile },
      { key: 'extraversion', label: tr('Extraversion', 'Extraversion', 'Extroversão'), sten: results.bigFive.extraversion.sten, pct: results.bigFive.extraversion.percentile },
      { key: 'agreeableness', label: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), sten: results.bigFive.agreeableness.sten, pct: results.bigFive.agreeableness.percentile },
      { key: 'emotionalStability', label: tr('Stability', 'Stabilité', 'Estabilidade'), sten: results.bigFive.emotionalStability.sten, pct: results.bigFive.emotionalStability.percentile },
    ],
    [results, tr]
  );

  const dominantTrait = useMemo(() => {
    return traits.reduce((best, cur) => (cur.sten >= best.sten ? cur : best), traits[0]);
  }, [traits]);

  const headlineText = `${tr('You are a', 'Votre profil :', 'O seu perfil:')} ${forecast.expressionArchetype}`;

  // Timeline progression across 10 seconds
  useEffect(() => {
    if (prefersReduced) {
      setStage('cards');
      return;
    }

    const t1 = setTimeout(() => setStage('radar'), 2350);
    const t2 = setTimeout(() => setStage('headline'), 5200);
    const t3 = setTimeout(() => setStage('cards'), 7800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [prefersReduced]);

  // Stage 1: Spiral Condensation Canvas (<16ms per frame)
  useEffect(() => {
    if (stage !== 'spiral' || prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 360;
    const h = 360;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dots = Array.from({ length: 72 }, (_, idx) => ({
      baseAngle: idx * 0.42,
      startRadius: 28 + idx * 1.9,
      accent: idx % 4 === 0 ? 'amber' : 'teal',
      size: idx % 5 === 0 ? 2.6 : 1.7,
    }));

    const start = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const progress = Math.min(1, (now - start) / 2300);
      const easeIn = progress * progress;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;

      // Central condensing core glow
      const coreRadius = 8 + 38 * easeIn;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreRadius * 2);
      glow.addColorStop(0, `rgba(45, 212, 191, ${(0.25 + 0.65 * easeIn).toFixed(3)})`);
      glow.addColorStop(0.55, `rgba(245, 181, 68, ${(0.12 + 0.25 * easeIn).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(11, 16, 38, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius * 2, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const r = d.startRadius * (1 - easeIn * 0.94);
        const angle = d.baseAngle + progress * 4.5;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        const rgb = d.accent === 'amber' ? '245, 181, 68' : '45, 212, 191';
        ctx.fillStyle = `rgba(${rgb}, ${(0.85 - progress * 0.2).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [stage, prefersReduced]);

  const cx = 180;
  const cy = 180;
  const maxR = 118;

  const polygonPoints = traits.map((t, i) => {
    const pt = getPolarPoint(cx, cy, (t.sten / 10) * maxR, i, traits.length);
    return { ...pt, trait: t };
  });

  const polygonPath =
    polygonPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  // Empirical 4 Insight Cards driven strictly from real measured assessment data
  const insightCards = useMemo(() => {
    const sortedTraits = [...traits].sort((a, b) => b.sten - a.sten);
    const topTrait = sortedTraits[0];
    const lowestTrait = sortedTraits[sortedTraits.length - 1];
    const topSkill = results.skills[0];

    return [
      {
        title: tr('Core Strengths', 'Forces Clés', 'Pontos Fortes Centrais'),
        accent: 'text-[#2DD4BF]',
        metric: `${topTrait.label} · Sten ${topTrait.sten}/10`,
        body: tr(
          `Leading affinity in ${topTrait.label} (${topTrait.pct}th percentile) paired with Holland ${results.riasec.hollandCode} orientation${
            topSkill ? ` and ${topSkill.name} (${topSkill.level}%)` : ''
          }.`,
          `Forte dominante en ${topTrait.label} (${topTrait.pct}e percentile) associée au code Holland ${results.riasec.hollandCode}${
            topSkill ? ` et à ${topSkill.name} (${topSkill.level} %)` : ''
          }.`,
          `Afinidade dominante em ${topTrait.label} (percentil ${topTrait.pct}) combinada com código Holland ${results.riasec.hollandCode}${
            topSkill ? ` e ${topSkill.name} (${topSkill.level}%)` : ''
          }.`
        ),
      },
      {
        title: tr('Potential Blind Spots', 'Angles Morts Potentiels', 'Pontos Cegos Potenciais'),
        accent: 'text-[#F5B544]',
        metric: `${lowestTrait.label} · Sten ${lowestTrait.sten}/10`,
        body:
          forecast.careerForecast.strategicRiskMitigations[0] ||
          tr(
            `Lower relative elevation on ${lowestTrait.label} benefits from structured peer calibration.`,
            `Un score plus modéré sur ${lowestTrait.label} gagne à s’appuyer sur des repères d’équipe structurés.`,
            `Uma elevação menor em ${lowestTrait.label} beneficia de calibração estruturada com pares.`
          ),
      },
      {
        title: tr('Optimal Work Style', 'Style de Travail Optimal', 'Estilo de Trabalho Ideal'),
        accent: 'text-cyan-300',
        metric: forecast.educationalForecast.optimalLearningCadence,
        body: tr(
          `${forecast.careerForecast.longitudinalVelocity}. Cognitive problem solving sits at the ${results.cognitive.overallPercentile}th percentile (${results.cognitive.overallBand}).`,
          `${forecast.careerForecast.longitudinalVelocity}. La résolution cognitive se situe au ${results.cognitive.overallPercentile}e percentile (${results.cognitive.overallBand}).`,
          `${forecast.careerForecast.longitudinalVelocity}. A resolução cognitiva situa-se no percentil ${results.cognitive.overallPercentile} (${results.cognitive.overallBand}).`
        ),
      },
      {
        title: tr('AI-Era & Priority Growth', 'Croissance & Ère IA', 'Crescimento e Era IA'),
        accent: 'text-emerald-300',
        metric: forecast.aiIndustrialAlignment
          ? `${forecast.aiIndustrialAlignment.overallReadinessPct}% ${tr('AI Ready', 'Prêt IA', 'Pronto IA')} · ~${forecast.educationalForecast.projectedMasteryMonths} ${tr('mo', 'mois', 'meses')}`
          : `~${forecast.educationalForecast.projectedMasteryMonths} ${tr('mo Horizon', 'mois', 'meses')}`,
        body:
          forecast.aiIndustrialAlignment?.strategicShiftAdvice[0] ||
          forecast.careerForecast.coreGrowthCatalysts[0] ||
          tr(
            'Targeted project execution and measurable applied benchmarks over the next 90 days.',
            'Exécution ciblée de projets et jalons appliqués mesurables sur les 90 prochains jours.',
            'Execução direcionada de projetos e marcos aplicados mensuráveis nos próximos 90 dias.'
          ),
      },
    ];
  }, [traits, results, forecast, tr]);

  return (
    <div className="vantage-glass rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs font-mono text-[#2DD4BF]">
          <span>
            {tr('Psychometric Synthesis Reveal', 'Révélation de Synthèse Psychométrique', 'Revelação de Síntese Psicométrica')}
          </span>
          <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
          <span className="text-[#F5B544]">{results.riasec.hollandCode}</span>
        </div>

        <button
          type="button"
          onClick={onCompleteReveal}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#0B1026]/80 hover:bg-[#0B1026] text-slate-300 hover:text-white transition-colors"
        >
          {stage === 'cards'
            ? tr('Continue to Full Dossier →', 'Accéder au dossier complet →', 'Continuar para Dossiê Completo →')
            : tr('Skip Animation →', 'Passer l’animation →', 'Saltar Animação →')}
        </button>
      </div>

      {/* Stage 1: Spiral Condensation */}
      {stage === 'spiral' && (
        <div className="py-6 flex flex-col items-center justify-center text-center space-y-4">
          <canvas ref={canvasRef} className="w-[300px] h-[300px] sm:w-[340px] sm:h-[340px]" />
          <p className="font-serif italic text-xl sm:text-2xl text-[#F5B544]">
            {tr('Analyzing your responses...', 'Analyse de vos réponses...', 'A analisar as suas respostas...')}
          </p>
        </div>
      )}

      {/* Stages 2–4: Multi-Axis Trait-by-Trait Radar + Dominant Amber Halo + Letter-by-Letter Headline */}
      {stage !== 'spiral' && (
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: EASE_CALM }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          {/* SVG Multi-Axis Trait-by-Trait Radar */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <svg viewBox="0 0 360 360" className="w-full max-w-[330px] overflow-visible">
              {/* Concentric rings */}
              {[0.33, 0.66, 1].map((ring) => {
                const pts = traits
                  .map((_, i) => {
                    const p = getPolarPoint(cx, cy, maxR * ring, i, traits.length);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={ring}
                    points={pts}
                    fill="none"
                    stroke="rgba(148,163,184,0.16)"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Trait spokes drawn staggered at 150ms */}
              {traits.map((tr, i) => {
                const end = getPolarPoint(cx, cy, maxR, i, traits.length);
                return (
                  <motion.line
                    key={tr.key}
                    x1={cx}
                    y1={cy}
                    x2={end.x}
                    y2={end.y}
                    stroke="rgba(148,163,184,0.22)"
                    strokeWidth="1"
                    initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { duration: 0.45, delay: i * 0.15, ease: EASE_CALM }
                    }
                  />
                );
              })}

              {/* Radar Polygon Fill & Self-Drawing Perimeter */}
              <motion.path
                d={polygonPath}
                fill="rgba(45, 212, 191, 0.22)"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.55 }}
              />
              <motion.path
                d={polygonPath}
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="2.4"
                strokeLinejoin="round"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 1.15, delay: 0.2, ease: EASE_CALM }
                }
              />

              {/* Vertices + Dominant Trait Amber Halo + Labels with Count-Up */}
              {polygonPoints.map((pt, i) => {
                const labelPos = getPolarPoint(cx, cy, maxR + 26, i, traits.length);
                const isDominant = pt.trait.key === dominantTrait.key;

                return (
                  <g key={pt.trait.key}>
                    {isDominant && stage !== 'radar' && (
                      <motion.circle
                        cx={pt.x}
                        cy={pt.y}
                        r={12}
                        fill="rgba(245, 181, 68, 0.28)"
                        initial={prefersReduced ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
                        animate={
                          prefersReduced
                            ? { scale: 1, opacity: 1 }
                            : { scale: [1, 1.35, 1], opacity: [0.6, 0.95, 0.6] }
                        }
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}

                    <motion.circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isDominant ? 5 : 3.8}
                      fill={isDominant ? '#F5B544' : '#2DD4BF'}
                      initial={prefersReduced ? { scale: 1 } : { scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={prefersReduced ? { duration: 0 } : { delay: 0.4 + i * 0.15 }}
                    />

                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-200 text-[10px] font-medium"
                    >
                      {pt.trait.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Trait Score Count-Ups */}
            <div className="w-full grid grid-cols-5 gap-1.5 pt-2 text-center">
              {traits.map((tr) => {
                const isDominant = tr.key === dominantTrait.key;
                return (
                  <div
                    key={tr.key}
                    className={`p-2 rounded-xl ${
                      isDominant && stage !== 'radar'
                        ? 'bg-[#F5B544]/15 ring-1 ring-[#F5B544]/50'
                        : 'bg-[#0B1026]/55'
                    }`}
                  >
                    <div className="text-[10px] text-slate-400 truncate">{tr.label}</div>
                    <div
                      className={`text-sm font-bold ${
                        isDominant && stage !== 'radar' ? 'text-[#F5B544]' : 'text-[#2DD4BF]'
                      }`}
                    >
                      <TabularCounter value={tr.sten} suffix="/10" durationMs={850} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Letter-by-Letter Archetype Headline & Cascading 4 Insight Cards */}
          <div className="lg:col-span-7 space-y-6">
            {(stage === 'headline' || stage === 'cards') && (
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#F5B544]">
                  {tr('Dominant Trait Highlight:', 'Trait dominant mis en lumière :', 'Traço Dominante em Destaque:')}{' '}
                  {dominantTrait.label} (Sten {dominantTrait.sten}/10)
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
                  {prefersReduced
                    ? headlineText
                    : headlineText.split('').map((ch, idx) => (
                        <motion.span
                          key={idx}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.04, delay: idx * 0.025 }}
                        >
                          {ch}
                        </motion.span>
                      ))}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  {tr('Calibrated across', 'Étalonné sur', 'Calibrado em')} {results.assessedCategories?.length || 6}{' '}
                  {tr('psychometric modules', 'modules psychométriques', 'módulos psicométricos')} ·{' '}
                  {tr('Inherent Potential Quotient', 'Quotient de Potentiel Intrinsèque', 'Quociente de Potencial Inerente')}{' '}
                  <strong className="text-[#2DD4BF] font-mono tabular-nums">
                    {forecast.inherentPotentialQuotient}/100
                  </strong>
                  {forecast.aiIndustrialAlignment && (
                    <>
                      {' · '}
                      {tr('AI-Era Readiness:', 'Préparation IA :', 'Prontidão IA:')}{' '}
                      <strong className="text-[#F5B544] font-mono tabular-nums">
                        {forecast.aiIndustrialAlignment.overallReadinessPct}% ({forecast.aiIndustrialAlignment.alignmentBand})
                      </strong>
                    </>
                  )}
                </p>
              </div>
            )}

            {/* 4 Insight Cards Cascading at 100ms Stagger */}
            {stage === 'cards' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {insightCards.map((card, idx) => (
                  <motion.div
                    key={card.title}
                    initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { duration: 0.4, delay: idx * 0.1, ease: EASE_CALM }
                    }
                    className="p-4 rounded-2xl bg-[#0B1026]/65 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-bold ${card.accent}`}>{card.title}</span>
                      <span className="font-mono text-[10px] text-slate-400 truncate">
                        {card.metric}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{card.body}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

/**
 * Compact 1080x1080 Square Shareable Card Loop + High-Res PNG Export
 */
export const ShareableResultCard1080: React.FC<{
  results: AssessmentResultRecord;
  userProfile?: UserProfile | null;
}> = ({ results, userProfile }) => {
  const { tr } = useI18n();
  const prefersReduced = useReducedMotion();
  const [downloaded, setDownloaded] = useState(false);

  const forecast = useMemo(
    () => results.harmonicForecast || generateHarmonicPredictiveProfile(results, userProfile || undefined),
    [results, userProfile]
  );

  const traits = [
    { label: tr('Openness', 'Ouverture', 'Abertura'), sten: results.bigFive.openness.sten },
    { label: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), sten: results.bigFive.conscientiousness.sten },
    { label: tr('Extraversion', 'Extraversion', 'Extroversão'), sten: results.bigFive.extraversion.sten },
    { label: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), sten: results.bigFive.agreeableness.sten },
    { label: tr('Stability', 'Stabilité', 'Estabilidade'), sten: results.bigFive.emotionalStability.sten },
  ];
  const dominant = traits.reduce((a, b) => (b.sten >= a.sten ? b : a), traits[0]);

  const cx = 150;
  const cy = 150;
  const maxR = 96;
  const poly = traits
    .map((item, i) => {
      const p = getPolarPoint(cx, cy, (item.sten / 10) * maxR, i, traits.length);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const handleDownload1080Png = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background #0B1026 + ambient radial accents
    ctx.fillStyle = '#0B1026';
    ctx.fillRect(0, 0, 1080, 1080);

    const g1 = ctx.createRadialGradient(260, 220, 20, 260, 220, 540);
    g1.addColorStop(0, 'rgba(45, 212, 191, 0.16)');
    g1.addColorStop(1, 'rgba(11, 16, 38, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 1080, 1080);

    const g2 = ctx.createRadialGradient(840, 860, 20, 840, 860, 500);
    g2.addColorStop(0, 'rgba(245, 181, 68, 0.12)');
    g2.addColorStop(1, 'rgba(11, 16, 38, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, 1080, 1080);

    // Draw Vantage Icon Emblem (transparent background) + Header
    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.25)';
    ctx.shadowBlur = 8;
    ctx.lineCap = 'round';
    ctx.lineWidth = 8.5;
    ctx.strokeStyle = '#1B2559';
    ctx.beginPath();
    ctx.moveTo(91, 91);
    ctx.lineTo(110, 121);
    ctx.stroke();
    ctx.strokeStyle = '#14A39A';
    ctx.beginPath();
    ctx.moveTo(110, 121);
    ctx.lineTo(129, 91);
    ctx.stroke();
    ctx.fillStyle = '#F2A03D';
    ctx.beginPath();
    ctx.arc(110, 82.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Header
    ctx.fillStyle = '#2DD4BF';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(
      tr('VANTAGE PSYCHOMETRIC PROFILE', 'PROFIL PSYCHOMÉTRIQUE VANTAGE', 'PERFIL PSICOMÉTRICO VANTAGE'),
      162,
      110
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px sans-serif';
    ctx.fillText(
      `${tr('Holland Code', 'Code Holland', 'Código Holland')} ${results.riasec.hollandCode}  ·  ${results.cognitive.overallPercentile} ${tr('Cognitive Percentile', 'Percentile Cognitif', 'Percentil Cognitivo')}`,
      84,
      156
    );

    // Radar center at (310, 540)
    const rcx = 320;
    const rcy = 550;
    const rMax = 200;

    [0.33, 0.66, 1].forEach((scale) => {
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      traits.forEach((_, idx) => {
        const pt = getPolarPoint(rcx, rcy, rMax * scale, idx, traits.length);
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(45, 212, 191, 0.26)';
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    traits.forEach((item, idx) => {
      const pt = getPolarPoint(rcx, rcy, (item.sten / 10) * rMax, idx, traits.length);
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Archetype title right column
    ctx.fillStyle = '#F5B544';
    ctx.font = 'italic 32px Georgia, serif';
    ctx.fillText(
      tr('Expression Archetype', 'Archétype d’expression', 'Arquétipo de Expressão'),
      600,
      420
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    const words = forecast.expressionArchetype.split(' ');
    let line = '';
    let yCursor = 485;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 390) {
        ctx.fillText(line, 600, yCursor);
        line = w;
        yCursor += 54;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 600, yCursor);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '24px monospace';
    ctx.fillText(`${tr('Dominant:', 'Dominant :', 'Dominante:')} ${dominant.label} (Sten ${dominant.sten}/10)`, 600, yCursor + 72);
    ctx.fillText(`${tr('Potential Quotient:', 'Quotient IPQ :', 'Quociente IPQ:')} ${forecast.inherentPotentialQuotient}/100`, 600, yCursor + 112);

    ctx.fillStyle = '#64748b';
    ctx.font = '20px sans-serif';
    ctx.fillText(userProfile?.fullName || tr('Assessed Candidate', 'Candidat évalué', 'Candidato Avaliado'), 84, 986);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `vantage-profile-1080x1080-${results.riasec.hollandCode}.png`;
    a.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="vantage-glass rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-[#F5B544] block">
            {tr('1080 × 1080 Square Social Card Variant', 'Carte Sociale Carrée 1080 × 1080', 'Variante de Cartão Social Quadrado 1080 × 1080')}
          </span>
          <h3 className="text-base font-bold text-white">
            {tr('Looping Pulsing Radar Profile Card', 'Carte Profil Radar Animée', 'Cartão de Perfil Radar Pulsante')}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleDownload1080Png}
          className="px-4 py-2 text-xs font-bold rounded-xl bg-[#2DD4BF] hover:bg-teal-300 text-[#0B1026] transition-colors"
        >
          {downloaded
            ? tr('Downloaded 1080×1080 PNG ✓', 'PNG 1080×1080 téléchargé ✓', 'PNG 1080×1080 descarregado ✓')
            : tr('Download 1080×1080 PNG ↓', 'Télécharger PNG 1080×1080 ↓', 'Descarregar PNG 1080×1080 ↓')}
        </button>
      </div>

      {/* Compact Square Card Preview (1:1 aspect ratio) */}
      <div className="w-full max-w-[520px] mx-auto aspect-square bg-[#0B1026] rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#2DD4BF]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-[#F5B544]/10 blur-3xl"
        />

        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 relative z-10">
          <div className="flex items-center gap-2.5">
            <VantageLogo size="sm" showWordmark={false} />
            <span className="text-[#2DD4BF] font-bold">{tr('VANTAGE PROFILE', 'PROFIL VANTAGE', 'PERFIL VANTAGE')}</span>
          </div>
          <span>{tr('Code', 'Code', 'Código')} {results.riasec.hollandCode}</span>
        </div>

        <div className="grid grid-cols-2 gap-4 items-center relative z-10">
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 300 300" className="w-full max-w-[210px]">
              {[0.35, 0.7, 1].map((scale) => (
                <polygon
                  key={scale}
                  points={traits
                    .map((_, i) => {
                      const p = getPolarPoint(cx, cy, maxR * scale, i, traits.length);
                      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="rgba(148,163,184,0.2)"
                  strokeWidth="1.2"
                />
              ))}
              <motion.polygon
                points={poly}
                fill="rgba(45, 212, 191, 0.25)"
                stroke="#2DD4BF"
                strokeWidth="2.2"
                animate={prefersReduced ? {} : { scale: [0.97, 1.03, 0.97] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '150px 150px' }}
              />
            </svg>
          </div>

          <div className="space-y-2 text-left">
            <span className="font-serif italic text-sm text-[#F5B544] block">
              {tr('Expression Archetype', 'Archétype d’expression', 'Arquétipo de Expressão')}
            </span>
            <h4 className="text-base sm:text-lg font-extrabold text-white leading-tight">
              {forecast.expressionArchetype}
            </h4>
            <div className="pt-2 space-y-1 text-[11px] font-mono text-slate-300 tabular-nums">
              <div>{tr('Dominant:', 'Dominant :', 'Dominante:')} {dominant.label} ({dominant.sten}/10)</div>
              <div>{tr('Cognitive:', 'Cognitif :', 'Cognitivo:')} {results.cognitive.overallPercentile} {tr('%tile', '%ile', '%il')}</div>
              <div>{tr('IPQ Score:', 'Score IPQ :', 'Índice IPQ:')} {forecast.inherentPotentialQuotient}/100</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 relative z-10">
          <span>{userProfile?.fullName || tr('Verified Candidate', 'Candidat vérifié', 'Candidato Verificado')}</span>
          <span className="font-mono text-[#2DD4BF]">vantage.psychometrics</span>
        </div>
      </div>
    </div>
  );
};
