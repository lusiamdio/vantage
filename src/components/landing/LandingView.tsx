/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Enterprise Psychometric Career Intelligence Platform
 * Cinematic Landing Hero, Scroll Journey, Morphing Archetype Radar & Kinetic Typography.
 */

import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AssessmentResultRecord,
  CareerMatch,
  UserRole,
  PreferredCurrency,
} from '../../types';
import { BlogArticle } from '../../data/blogArticles';
import { PlatformLiveStats } from '../../services/supabase';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import { BlogSection } from './BlogSection';
import { LandingFaqSection } from './LandingFaqSection';
import { MicroAssessmentWidget } from './MicroAssessmentWidget';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { CinematicHeroSequence, ScrollJourneyLine } from '../motion/CinematicHeroSequence';
import {
  KineticHeadline,
  HighlightedPhrase,
  LineByLineReveal,
  TabularCounter,
} from '../motion/KineticTypography';

interface LandingViewProps {
  onStartAssessment: () => void;
  onExploreCareers: () => void;
  onSelectRole: (role: UserRole, view: string) => void;
  onOpenGovernance: () => void;
  onNavigate?: (view: string) => void;
  onSelectArticle?: (article: BlogArticle) => void;
  platformStats?: PlatformLiveStats;
  latestResults?: AssessmentResultRecord | null;
  topCareer?: CareerMatch | null;
  preferredCurrency?: PreferredCurrency;
  language?: SupportedLanguage;
}

type CurrencyCode = 'USD' | 'ZAR' | 'KES' | 'NGN';

const SAMPLE_ARCHETYPES = [
  {
    id: 'architect',
    label: 'Systems Architect (INT)',
    holland: 'IRC',
    note: 'Reference Archetype Illustration',
    data: [
      { trait: 'Openness', score: 9 },
      { trait: 'Conscientiousness', score: 8 },
      { trait: 'Extraversion', score: 4 },
      { trait: 'Agreeableness', score: 6 },
      { trait: 'Stability', score: 8 },
    ],
  },
  {
    id: 'catalyst',
    label: 'Venture Catalyst (ENT)',
    holland: 'EIA',
    note: 'Reference Archetype Illustration',
    data: [
      { trait: 'Openness', score: 8 },
      { trait: 'Conscientiousness', score: 7 },
      { trait: 'Extraversion', score: 9 },
      { trait: 'Agreeableness', score: 7 },
      { trait: 'Stability', score: 7 },
    ],
  },
  {
    id: 'steward',
    label: 'Policy & People Steward (SOC)',
    holland: 'SEC',
    note: 'Reference Archetype Illustration',
    data: [
      { trait: 'Openness', score: 7 },
      { trait: 'Conscientiousness', score: 8 },
      { trait: 'Extraversion', score: 7 },
      { trait: 'Agreeableness', score: 9 },
      { trait: 'Stability', score: 8 },
    ],
  },
];

const EASE_CALIBRATED = [0.22, 1, 0.36, 1] as const;

export const LandingView: React.FC<LandingViewProps> = ({
  onStartAssessment,
  onExploreCareers,
  onSelectRole,
  onNavigate,
  onSelectArticle,
  platformStats,
  latestResults,
  topCareer,
  preferredCurrency = 'USD',
  language = 'en',
}) => {
  const t = getTranslator(language);
  const prefersReduced = useReducedMotion();
  const [currency, setCurrency] = useState<CurrencyCode>(preferredCurrency);
  const [sampleIndex, setSampleIndex] = useState(0);

  useEffect(() => {
    setCurrency(preferredCurrency);
  }, [preferredCurrency]);

  // Smoothly morph between reference archetype profiles every 4s when candidate has not tested yet
  useEffect(() => {
    if (latestResults || prefersReduced) return;
    const timer = setInterval(() => {
      setSampleIndex((prev) => (prev + 1) % SAMPLE_ARCHETYPES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [latestResults, prefersReduced]);

  const handleNavigate = (view: string) => {
    if (onNavigate) {
      onNavigate(view);
    } else {
      onSelectRole('individual', view);
    }
  };

  const priceRates: Record<CurrencyCode, { symbol: string; rate: number }> = {
    USD: { symbol: '$', rate: 1 },
    ZAR: { symbol: 'R', rate: 18.5 },
    KES: { symbol: 'KSh ', rate: 130 },
    NGN: { symbol: '₦', rate: 1550 },
  };

  const formatPrice = (usdBase: number) => {
    if (usdBase === 0) return 'Free';
    const { symbol, rate } = priceRates[currency];
    const val = Math.round(usdBase * rate);
    return `${symbol}${val.toLocaleString()}`;
  };

  const assessedCount = platformStats?.assessedCandidates ?? 0;
  const organizationsCount = platformStats?.partnerOrganizations ?? 0;
  const occupationsCount = platformStats?.indexedOccupations ?? 0;

  const activeSampleArchetype = SAMPLE_ARCHETYPES[sampleIndex];
  const liveRadarData = latestResults
    ? [
        { trait: 'Openness', score: latestResults.bigFive.openness.sten },
        { trait: 'Conscientiousness', score: latestResults.bigFive.conscientiousness.sten },
        { trait: 'Extraversion', score: latestResults.bigFive.extraversion.sten },
        { trait: 'Agreeableness', score: latestResults.bigFive.agreeableness.sten },
        { trait: 'Stability', score: latestResults.bigFive.emotionalStability.sten },
      ]
    : activeSampleArchetype.data;

  return (
    <div className="relative bg-[#0B1026] space-y-24 sm:space-y-32 pb-24 text-slate-100 w-full overflow-x-hidden">
      {/* Subtle grain texture & continuous scroll journey line */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 vantage-grain-overlay opacity-[0.025]"
      />
      <ScrollJourneyLine />

      {/* ─────────────────────────────────────────────────────────────
          1. HERO: Cinematic 12s Neural Particle Sequence & Kinetic Headline
      ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-12 sm:pt-20 lg:pt-24 px-6 sm:px-10 lg:px-16 w-full text-center">
        {/* Subtle radial ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[360px] bg-[#2DD4BF]/10 blur-[150px] rounded-full"
        />

        <div className="space-y-6 w-full max-w-5xl mx-auto relative z-10">
          {/* Quiet Trust Kicker */}
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-medium">
            <span>Enterprise Talent Infrastructure</span>
            <span aria-hidden="true">·</span>
            <span>Empirical Norm Calibration</span>
            <span aria-hidden="true">·</span>
            <span>25-Minute Assessment</span>
          </div>

          {/* Proposition Headline with Kinetic Word Reveal + Fraunces Serif + Amber Highlights */}
          {language === 'en' ? (
            <KineticHeadline
              as="h1"
              className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.08]"
              segments={[
                { text: 'Know' },
                { text: 'how you think.', variant: 'highlight', tooltip: 'Calibrated across Five-Factor traits & GCAT cognitive speed' },
                { text: 'Surface' },
                { text: 'hidden patterns', variant: 'serif' },
                { text: 'and align' },
                { text: 'your strengths.', variant: 'teal' },
              ]}
            />
          ) : (
            <KineticHeadline
              as="h1"
              className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.08]"
              segments={[
                { text: t.heroTitle1 },
                { text: t.heroTitleHighlight, variant: 'teal' },
                { text: t.heroTitle2 },
              ]}
            />
          )}

          {/* Direct Sales Subheadline with Calm Line-by-Line Reveal & Highlight Tooltip */}
          <div className="text-base sm:text-xl text-slate-300 leading-relaxed max-w-3xl mx-auto space-y-1">
            {language === 'en' ? (
              <p>
                Stop guessing degrees, hires, and career moves. Vantage measures{' '}
                <HighlightedPhrase tooltip="Evaluated using 2PL Item Response Theory & Holland RIASEC congruence">
                  how you decide
                </HighlightedPhrase>{' '}
                and delivers calibrated occupational matching and workforce intelligence in 25 minutes.
              </p>
            ) : (
              <LineByLineReveal lines={[t.heroSubtitle]} />
            )}
          </div>

          {/* Conversion Action Strip (Primary CTA with subtle breathing glow) */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <motion.button
              onClick={() => handleNavigate('auth_signup')}
              animate={
                prefersReduced
                  ? {}
                  : {
                      boxShadow: [
                        '0 0 0 0 rgba(45, 212, 191, 0.25)',
                        '0 0 28px 4px rgba(45, 212, 191, 0.35)',
                        '0 0 0 0 rgba(45, 212, 191, 0.25)',
                      ],
                    }
              }
              transition={prefersReduced ? {} : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              className="px-8 py-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors active:scale-[0.98]"
            >
              {t.getAssessedNow}
            </motion.button>
            <button
              onClick={() => handleNavigate('institutional')}
              className="px-7 py-4 text-xs font-semibold text-slate-200 hover:text-white vantage-glass hover:bg-slate-800/80 rounded-xl transition-colors active:scale-[0.98]"
            >
              {t.institutionalDemo}
            </button>
          </div>

          {/* Live Platform Counters (Tabular Figures Count-Up) */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-medium">
            <span>
              <TabularCounter value={assessedCount} className="text-slate-200 font-bold" /> {t.assessedCandidates}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <TabularCounter value={organizationsCount} className="text-slate-200 font-bold" /> {t.verifiedOrganizations}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <TabularCounter value={occupationsCount} className="text-slate-200 font-bold" /> {t.indexedOccupations}
            </span>
          </div>
        </div>

        {/* Hero 12-Second Cinematic Particle -> Silhouette -> Radar Sequence */}
        <div className="mt-12 w-full">
          <CinematicHeroSequence
            assessedCount={assessedCount}
            occupationsCount={occupationsCount}
            onStartAssessment={onStartAssessment}
          />
        </div>

        {/* Hero Product Window Preview (Live Assessment Dossier OR Morphing Reference Archetype Illustration) */}
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.55, ease: EASE_CALIBRATED }}
          className="mt-8 w-full vantage-glass rounded-2xl p-6 sm:p-10 shadow-2xl border border-white/5 text-left"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 mb-6 gap-4 bg-[#0B1026]/55 p-4 rounded-xl">
            <div>
              <span className="text-xs font-mono text-[#2DD4BF] block mb-1">
                {latestResults ? 'CANDIDATE INTELLIGENCE DOSSIER' : 'INTERACTIVE RADAR PREVIEW · SAMPLE ARCHETYPES'}
              </span>
              <h3 className="text-lg font-bold text-white">
                {latestResults
                  ? 'Five-Factor & Holland RIASEC Alignment'
                  : `${activeSampleArchetype.label} (${activeSampleArchetype.holland})`}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {latestResults ? (
                <span className="text-xs font-mono text-slate-300">
                  Code: {latestResults.riasec.hollandCode}
                </span>
              ) : (
                <div className="flex items-center gap-1 bg-[#0B1026] p-1 rounded-lg">
                  {SAMPLE_ARCHETYPES.map((arch, idx) => (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => setSampleIndex(idx)}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-md transition-colors ${
                        sampleIndex === idx
                          ? 'bg-[#2DD4BF] text-[#0B1026] font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {arch.holland}
                    </button>
                  ))}
                </div>
              )}
              <button
                onClick={onStartAssessment}
                className="text-xs font-semibold text-[#2DD4BF] hover:text-white transition-colors ml-2"
              >
                Take live test →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 h-64 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={liveRadarData} outerRadius="75%">
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="trait" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 10]} stroke="#475569" tick={false} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke={latestResults ? '#2DD4BF' : '#F5B544'}
                    fill={latestResults ? '#2DD4BF' : '#F5B544'}
                    fillOpacity={0.32}
                    isAnimationActive={!prefersReduced}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {latestResults ? (
              <div className="md:col-span-7 space-y-3.5">
                <div className="p-4 bg-[#0B1026]/65 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 block">TOP MATCHED CAREER</span>
                    <strong className="text-sm sm:text-base font-semibold text-white">
                      {topCareer ? topCareer.title : 'Complete assessment & index ISCO-08 roles'}
                    </strong>
                  </div>
                  <span className="text-base sm:text-lg font-bold text-[#2DD4BF] font-mono tabular-nums">
                    {topCareer ? `${topCareer.overallMatchScore}% Fit` : '—'}
                  </span>
                </div>

                <div className="p-4 bg-[#0B1026]/65 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 block">COGNITIVE APTITUDE BAND</span>
                    <strong className="text-sm sm:text-base font-semibold text-white">
                      {latestResults.cognitive.overallPercentile}th Percentile ({latestResults.cognitive.overallBand})
                    </strong>
                  </div>
                  <span className="text-xs text-[#2DD4BF] font-medium font-mono">Calibrated</span>
                </div>

                <div className="p-4 bg-[#2DD4BF]/10 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-[#2DD4BF] block font-semibold">PREDICTIVE SUCCESS FORECAST</span>
                    <strong className="text-xs sm:text-sm font-semibold text-white">
                      {latestResults.harmonicForecast
                        ? `${latestResults.harmonicForecast.educationalForecast.successProbability}% Educational Likelihood · ${latestResults.harmonicForecast.careerForecast.longitudinalVelocity}`
                        : 'Calculated upon assessment submission'}
                    </strong>
                  </div>
                  <span className="text-xs text-[#F5B544] font-mono font-bold tabular-nums">
                    {latestResults.harmonicForecast
                      ? `IPQ ${latestResults.harmonicForecast.inherentPotentialQuotient}/100`
                      : '—'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="md:col-span-7 p-6 sm:p-8 bg-[#0B1026]/65 rounded-xl text-left space-y-3">
                <div className="text-xs font-mono text-[#F5B544] uppercase tracking-widest">
                  Sample Archetype Illustration · Your Live Dossier Awaits
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Your live Five-Factor Sten radar, Holland RIASEC vector, cognitive percentile, and empirical career trajectory render here after you submit your real assessment.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => handleNavigate('auth_signup')}
                    className="px-6 py-2.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors"
                  >
                    Create Account &amp; Start Assessment →
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          1B. 60-SECOND TASTE OF VANTAGE (Interactive Micro-Assessment)
      ───────────────────────────────────────────────────────────── */}
      <MicroAssessmentWidget
        onStartFullAssessment={onStartAssessment}
        onExploreCareers={onExploreCareers}
      />

      {/* ─────────────────────────────────────────────────────────────
          2. THE THREE COMMERCIAL PRODUCTS (80ms Stagger-Reveal)
      ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-10 lg:px-16 w-full text-left">
        <div className="mb-10 text-center max-w-3xl mx-auto">
          <span className="text-xs font-mono text-[#2DD4BF] uppercase tracking-wider block mb-1">
            Product Offerings
          </span>
          <KineticHeadline
            as="h2"
            className="text-3xl sm:text-4xl font-bold text-white tracking-tight"
            segments={[
              { text: 'Solutions for Individuals, Institutions &' },
              { text: 'Governments', variant: 'serif' },
            ]}
          />
          <p className="text-sm text-slate-400 mt-2">
            Engineered to deliver concrete commercial and developmental return on investment.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {[
            {
              tag: 'For Individuals',
              tagClass: 'text-[#2DD4BF]',
              title: 'Personal Career Intelligence Pass',
              desc: 'Take the validated 25-minute psychometric battery. Get matched to high-demand careers with local salary benchmarks, academic requirements, and a personalized 4-phase milestone roadmap.',
              bullets: [
                '· Holland RIASEC & Big Five Sten scoring',
                '· Timed GCAT cognitive problem solving',
                '· Downloadable official PDF executive report',
              ],
              cta: 'Start Personal Assessment →',
              ctaClass: 'text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300',
              target: 'commercial_b2c',
            },
            {
              tag: 'For Universities & HR',
              tagClass: 'text-cyan-400',
              title: 'Institutional Talent Console',
              desc: 'Assess incoming cohorts and graduate candidate pools at scale. Automatically identify department skill deficits, benchmark employability, and run recruitment campaigns with cut-off scoring.',
              bullets: [
                '· Cohort skills-gap deficit matrix & heatmaps',
                '· Bulk campaign invitation manager',
                '· Minimum group-size anonymity safeguards',
              ],
              cta: 'Access Institutional Console →',
              ctaClass: 'text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700',
              target: 'commercial_b2b',
            },
            {
              tag: 'For Governments & NGOs',
              tagClass: 'text-[#F5B544]',
              title: 'National Workforce Intelligence',
              desc: 'Empower Ministries of Labour and Education with macro demographic indicators, youth aspiration versus demand modeling, and regional TVET curriculum retooling advisories.',
              bullets: [
                '· Sub-national talent supply/demand mapping',
                '· Critical labor shortage forecasting',
                '· Sovereign on-premise cloud infrastructure',
              ],
              cta: 'Explore National Platform →',
              ctaClass: 'text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700',
              target: 'commercial_b2g',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.title}
              initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.45, delay: idx * 0.08, ease: EASE_CALIBRATED }
              }
              className="vantage-glass rounded-2xl p-8 flex flex-col justify-between border border-white/5 hover:border-[#2DD4BF]/25 transition-colors"
            >
              <div className="space-y-4">
                <div className={`text-xs font-mono uppercase ${item.tagClass}`}>{item.tag}</div>
                <h3 className="text-xl font-bold text-white">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.desc}</p>
                <div className="pt-4 space-y-2 text-xs text-slate-400">
                  {item.bullets.map((b) => (
                    <div key={b}>{b}</div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleNavigate(item.target)}
                className={`mt-8 w-full py-3 px-4 text-xs font-bold rounded-xl transition-colors text-center ${item.ctaClass}`}
              >
                {item.cta}
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. HOW IT WORKS: The 3-Step Candidate Journey (80ms Stagger)
      ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-10 lg:px-16 w-full text-left">
        <div className="vantage-glass rounded-2xl p-8 sm:p-12 space-y-8 w-full border border-white/5">
          <div>
            <span className="text-xs font-mono text-[#2DD4BF] uppercase tracking-wider block mb-1">
              Methodology
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              From Assessment to Career Mastery in Three Steps
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Engineered with Classical Test Theory (CTT) and 2PL Item Response Theory (IRT).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01.',
                accent: 'text-[#2DD4BF]',
                title: '25-Minute Assessment Battery',
                body: 'Complete our calibrated Big Five inventory, Holland RIASEC interest profile, Emotional Intelligence (ESII), and timed GCAT cognitive challenges without fatigue.',
              },
              {
                step: '02.',
                accent: 'text-cyan-400',
                title: 'Multi-Factor Occupational Fit',
                body: 'Our matching engine ranks indexed ISCO-08 occupations using Holland hexagonal congruence, cognitive aptitude bands, and verified CV skill overlap.',
              },
              {
                step: '03.',
                accent: 'text-[#F5B544]',
                title: 'Actionable Milestones & Report',
                body: 'Execute your personal 0–3 month, 1-year, and 3-year roadmap with top university hubs, accredited certifications, and an official executive report.',
              },
            ].map((s, idx) => (
              <motion.div
                key={s.step}
                initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.4, delay: idx * 0.08, ease: EASE_CALIBRATED }
                }
                className="space-y-2.5 p-5 bg-[#0B1026]/55 rounded-xl"
              >
                <span className={`text-xs font-mono font-bold block ${s.accent}`}>{s.step}</span>
                <h3 className="text-base font-bold text-white">{s.title}</h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{s.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. BLOGS: Deep-Dive Articles Explaining the Platform
      ───────────────────────────────────────────────────────────── */}
      <BlogSection onNavigate={handleNavigate} onSelectArticle={onSelectArticle} />

      {/* ─────────────────────────────────────────────────────────────
          5. TRANSPARENT PRICING: Direct Commercial Conversion
      ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-10 lg:px-16 w-full text-center">
        <div className="max-w-xl mx-auto mb-8">
          <span className="text-xs font-mono text-[#2DD4BF] uppercase tracking-wider block mb-1">
            Transparent Pricing
          </span>
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Simple, Transparent Licensing
          </h2>
          <p className="text-xs text-slate-400 mt-2">
            Multi-currency pricing tailored to African and international institutions.
          </p>

          {/* Currency Switcher */}
          <div className="flex items-center justify-center gap-1.5 mt-5 p-1 vantage-glass rounded-lg inline-flex">
            {(['USD', 'ZAR', 'KES', 'NGN'] as CurrencyCode[]).map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`px-3 py-1 text-xs font-semibold rounded font-mono transition-colors ${
                  currency === c
                    ? 'bg-[#2DD4BF] text-[#0B1026] shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left w-full">
          {/* Card 1 */}
          <div className="vantage-glass rounded-2xl p-8 flex flex-col justify-between border border-white/5">
            <div>
              <div className="flex justify-between items-center mb-3 text-xs font-mono">
                <span className="text-[#2DD4BF] uppercase">Individual</span>
                <span className="text-slate-300">Lifetime Access</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Career Pass</h3>
              <div className="text-3xl font-extrabold text-[#2DD4BF] font-mono tracking-tight mb-4">
                FREE
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mb-6">
                <li>✓ Full 6-Module Psychometric &amp; ESII Battery</li>
                <li>✓ Timed GCAT Cognitive Aptitude</li>
                <li>✓ Matched Career Pathways &amp; Roadmap</li>
                <li>✓ Downloadable Official PDF Report</li>
              </ul>
            </div>
            <button
              onClick={() => handleNavigate('commercial_b2c')}
              className="w-full py-3 px-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors text-center"
            >
              Start Free Assessment →
            </button>
          </div>

          {/* Card 2 */}
          <div className="vantage-glass rounded-2xl p-8 flex flex-col justify-between shadow-2xl border border-[#2DD4BF]/30">
            <div>
              <div className="flex justify-between items-center mb-3 text-xs font-mono">
                <span className="text-[#2DD4BF] uppercase">Institutions</span>
                <span className="text-[#F5B544]">Most Popular</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Campus &amp; HR License</h3>
              <div className="text-3xl font-extrabold text-white font-mono tabular-nums mb-4">
                {formatPrice(3500)}
                <span className="text-xs text-slate-400 font-normal"> / year</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mb-6">
                <li>✓ Up to 2,500 Candidate Assessments</li>
                <li>✓ Cohort Skills-Gap Analytics</li>
                <li>✓ Departmental Talent Benchmarking</li>
                <li>✓ Tokenized Campaign Invitations</li>
              </ul>
            </div>
            <button
              onClick={() => handleNavigate('institutional_payment')}
              className="w-full py-3 px-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors text-center"
            >
              Deploy Institutional License
            </button>
          </div>

          {/* Card 3 */}
          <div className="vantage-glass rounded-2xl p-8 flex flex-col justify-between border border-white/5">
            <div>
              <div className="flex justify-between items-center mb-3 text-xs font-mono">
                <span className="text-[#F5B544] uppercase">Public Sector</span>
                <span className="text-slate-400">B2G</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Government Program</h3>
              <div className="text-2xl font-bold text-white font-mono mb-4">Custom SLA</div>
              <ul className="space-y-2 text-xs text-slate-300 mb-6">
                <li>✓ National Youth Talent Mapping</li>
                <li>✓ Regional Labor Shortage Indicators</li>
                <li>✓ TVET Curriculum Reform Directives</li>
                <li>✓ Dedicated Psychometric Support</li>
              </ul>
            </div>
            <button
              onClick={() => handleNavigate('government_consultation')}
              className="w-full py-3 px-4 text-xs font-bold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-center"
            >
              Request Government Consultation
            </button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. FAQ: Privacy, Psychometric Validity & Matching Methodology
      ───────────────────────────────────────────────────────────── */}
      <LandingFaqSection onNavigate={handleNavigate} />

      {/* ─────────────────────────────────────────────────────────────
          7. CLOSING CALL TO ACTION
      ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-10 lg:px-16 w-full text-center">
        <div className="vantage-glass rounded-2xl p-10 sm:p-16 space-y-6 w-full border border-white/5">
          <KineticHeadline
            as="h2"
            className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight"
            segments={[
              { text: 'Turn uncertainty into' },
              { text: 'verified career clarity.', variant: 'serif' },
            ]}
          />
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Create an account to complete the 25-minute psychometric battery and receive your calibrated career intelligence report.
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => handleNavigate('auth_signup')}
              className="px-8 py-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-all shadow-md active:scale-[0.98]"
            >
              Start Full Assessment Battery
            </button>
            <button
              onClick={() => handleNavigate('gov_ethical_ai')}
              className="px-6 py-4 text-xs font-semibold text-slate-300 hover:text-white bg-[#0B1026] rounded-xl transition-colors"
            >
              Ethical AI &amp; Compliance Charter
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
