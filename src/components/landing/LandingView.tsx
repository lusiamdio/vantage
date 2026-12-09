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
import { GLOBAL_AFRICA_MACRO_BENCHMARKS } from '../../data/laborMarketKnowledge';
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
import { useI18n } from '../../services/i18nContext';
import { buildViewPath } from '../../services/routeRegistry';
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
  language: languageProp,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = languageProp || ctxLanguage;
  const t = getTranslator(language);
  const prefersReduced = useReducedMotion();
  const [currency, setCurrency] = useState<CurrencyCode>(preferredCurrency);
  const [sampleIndex, setSampleIndex] = useState(0);

  const sampleArchetypes = [
    {
      id: 'architect',
      label: tr('Systems Architect (INT)', 'Architecte Systèmes (INT)', 'Arquiteto de Sistemas (INT)'),
      holland: 'IRC',
      data: [
        { trait: tr('Openness', 'Ouverture', 'Abertura'), score: 9 },
        { trait: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), score: 8 },
        { trait: tr('Extraversion', 'Extraversion', 'Extroversão'), score: 4 },
        { trait: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), score: 6 },
        { trait: tr('Stability', 'Stabilité', 'Estabilidade'), score: 8 },
      ],
    },
    {
      id: 'catalyst',
      label: tr('Venture Catalyst (ENT)', 'Catalyseur d’Entreprise (ENT)', 'Catalisador de Negócios (ENT)'),
      holland: 'EIA',
      data: [
        { trait: tr('Openness', 'Ouverture', 'Abertura'), score: 8 },
        { trait: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), score: 7 },
        { trait: tr('Extraversion', 'Extraversion', 'Extroversão'), score: 9 },
        { trait: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), score: 7 },
        { trait: tr('Stability', 'Stabilité', 'Estabilidade'), score: 7 },
      ],
    },
    {
      id: 'steward',
      label: tr('Policy & People Steward (SOC)', 'Référent Politiques & Talents (SOC)', 'Gestor de Políticas e Pessoas (SOC)'),
      holland: 'SEC',
      data: [
        { trait: tr('Openness', 'Ouverture', 'Abertura'), score: 7 },
        { trait: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), score: 8 },
        { trait: tr('Extraversion', 'Extraversion', 'Extroversão'), score: 7 },
        { trait: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), score: 9 },
        { trait: tr('Stability', 'Stabilité', 'Estabilidade'), score: 8 },
      ],
    },
  ];

  useEffect(() => {
    setCurrency(preferredCurrency);
  }, [preferredCurrency]);

  // Smoothly morph between reference archetype profiles every 4s when candidate has not tested yet
  useEffect(() => {
    if (latestResults || prefersReduced) return;
    const timer = setInterval(() => {
      setSampleIndex((prev) => (prev + 1) % sampleArchetypes.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [latestResults, prefersReduced, sampleArchetypes.length]);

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
    if (usdBase === 0) return tr('Free', 'Gratuit', 'Gratuito');
    const { symbol, rate } = priceRates[currency];
    const val = Math.round(usdBase * rate);
    return `${symbol}${val.toLocaleString()}`;
  };

  const assessedCount = platformStats?.assessedCandidates ?? 0;
  const organizationsCount = platformStats?.partnerOrganizations ?? 0;
  const occupationsCount = platformStats?.indexedOccupations ?? 0;

  const activeSampleArchetype = sampleArchetypes[sampleIndex] || sampleArchetypes[0];
  const liveRadarData = latestResults
    ? [
        { trait: tr('Openness', 'Ouverture', 'Abertura'), score: latestResults.bigFive.openness.sten },
        { trait: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), score: latestResults.bigFive.conscientiousness.sten },
        { trait: tr('Extraversion', 'Extraversion', 'Extroversão'), score: latestResults.bigFive.extraversion.sten },
        { trait: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), score: latestResults.bigFive.agreeableness.sten },
        { trait: tr('Stability', 'Stabilité', 'Estabilidade'), score: latestResults.bigFive.emotionalStability.sten },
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
          1. HERO: Centralized Cinematic 12s Sequence & Kinetic Headline
      ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-12 sm:pt-16 lg:pt-20 px-6 sm:px-10 w-full text-center">
        {/* Subtle centered radial ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-[#2DD4BF]/10 blur-[160px] rounded-full"
        />

        <div className="w-full max-w-6xl mx-auto relative z-10 flex flex-col items-center">
          {/* Centered Expanded Editorial Hero Copy Column */}
          <div className="w-full max-w-5xl mx-auto flex flex-col items-center text-center">
            {/* Quiet unboxed typographic eyebrow */}
            <p className="text-xs sm:text-[13px] font-medium tracking-[0.04em] text-[#2DD4BF]/90 mb-5 text-balance">
              {tr(
                '2PL Item Response Theory · Holland RIASEC · Calibrated Career & Workforce Intelligence',
                'Théorie de Réponse aux Items 2PL · Holland RIASEC · Intelligence Carrière & Main-d’Œuvre',
                'Teoria de Resposta ao Item 2PL · RIASEC de Holland · Inteligência de Carreira e Talento'
              )}
            </p>

            {/* Expanded Display Headline & Subheadline */}
            <div className="w-full space-y-6">
              {language === 'en' ? (
                <KineticHeadline
                  key="hero-h1-en"
                  as="h1"
                  immediate
                  className="text-[clamp(2.45rem,4.7vw,4.15rem)] font-extrabold text-white tracking-[-0.025em] leading-[1.08] max-w-5xl mx-auto"
                  segments={[
                    { text: 'Know' },
                    { text: 'how you think.', variant: 'highlight', tooltip: 'Calibrated across Five-Factor traits & GCAT cognitive speed' },
                    { text: 'Surface' },
                    { text: 'hidden patterns', variant: 'serif' },
                    { text: 'and align' },
                    { text: 'your strengths with real market demand.', variant: 'teal' },
                  ]}
                />
              ) : language === 'fr' ? (
                <KineticHeadline
                  key="hero-h1-fr"
                  as="h1"
                  immediate
                  className="text-[clamp(2.45rem,4.7vw,4.15rem)] font-extrabold text-white tracking-[-0.025em] leading-[1.08] max-w-5xl mx-auto"
                  segments={[
                    { text: 'Apprenez' },
                    { text: 'comment vous pensez.', variant: 'highlight', tooltip: 'Calibré sur les cinq facteurs et la vitesse cognitive GCAT' },
                    { text: 'Révélez vos' },
                    { text: 'schémas cachés', variant: 'serif' },
                    { text: 'et alignez' },
                    { text: 'vos forces sur la demande réelle.', variant: 'teal' },
                  ]}
                />
              ) : language === 'pt' ? (
                <KineticHeadline
                  key="hero-h1-pt"
                  as="h1"
                  immediate
                  className="text-[clamp(2.45rem,4.7vw,4.15rem)] font-extrabold text-white tracking-[-0.025em] leading-[1.08] max-w-5xl mx-auto"
                  segments={[
                    { text: 'Saiba' },
                    { text: 'como pensa.', variant: 'highlight', tooltip: 'Calibrado pelos Cinco Fatores e rapidez cognitiva GCAT' },
                    { text: 'Revele' },
                    { text: 'padrões ocultos', variant: 'serif' },
                    { text: 'e alinhe' },
                    { text: 'os seus pontos fortes à procura real.', variant: 'teal' },
                  ]}
                />
              ) : (
                <KineticHeadline
                  key={`hero-h1-${language}`}
                  as="h1"
                  immediate
                  className="text-[clamp(2.45rem,4.7vw,4.15rem)] font-extrabold text-white tracking-[-0.025em] leading-[1.08] max-w-5xl mx-auto"
                  segments={[
                    { text: t.heroTitle1 },
                    { text: t.heroTitleHighlight, variant: 'teal' },
                    { text: t.heroTitle2 },
                  ]}
                />
              )}

              {/* Subtle hairline editorial accent */}
              <div
                aria-hidden="true"
                className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#2DD4BF]/55 to-transparent"
              />

              {/* Expanded Subheadline with deeper scientific & commercial clarity */}
              <div className="text-base sm:text-xl text-slate-200/90 leading-[1.65] max-w-4xl mx-auto font-normal tracking-[0.005em]">
                {language === 'en' ? (
                  <p>
                    Stop guessing degrees, graduate hires, and national workforce policy. Vantage calibrates cognitive aptitude, Five-Factor personality, emotional resilience, and{' '}
                    <HighlightedPhrase tooltip="Evaluated using 2PL Item Response Theory & Holland RIASEC congruence">
                      how you decide
                    </HighlightedPhrase>{' '}
                    — delivering ISCO-08 occupational matching, verified career roadmaps, and cohort intelligence in one 25-minute scientific battery.
                  </p>
                ) : language === 'fr' ? (
                  <p>
                    Fini les approximations sur les filières, le recrutement et les politiques d’emploi. Vantage calibre l’aptitude cognitive, les cinq facteurs, l’intelligence émotionnelle et{' '}
                    <HighlightedPhrase tooltip="Évalué par théorie de réponse aux items 2PL et congruence Holland RIASEC">
                      comment vous décidez
                    </HighlightedPhrase>{' '}
                    — délivrant un appariement CITP-08, des feuilles de route vérifiées et une analytique de cohorte en 25 minutes.
                  </p>
                ) : language === 'pt' ? (
                  <p>
                    Chega de suposições sobre cursos, contratações e políticas de emprego. A Vantage calibra aptidão cognitiva, Cinco Fatores, resiliência emocional e{' '}
                    <HighlightedPhrase tooltip="Avaliado com Teoria de Resposta ao Item 2PL e congruência RIASEC de Holland">
                      como decide
                    </HighlightedPhrase>{' '}
                    — entregando alinhamento ocupacional ISCO-08, roteiros verificados e inteligência de coorte em 25 minutos.
                  </p>
                ) : (
                  <LineByLineReveal lines={[t.heroSubtitle]} />
                )}
              </div>
            </div>

            {/* Conversion Action Strip (Primary CTA + Institutional Demo Link) */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <motion.a
                href="/auth/signup"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    handleNavigate('auth_signup');
                  }
                }}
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
                className="px-8 py-4 text-xs sm:text-sm font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors active:scale-[0.98] whitespace-nowrap inline-block"
              >
                {t.getAssessedNow}
              </motion.a>
              <a
                href="/institutional"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    handleNavigate('institutional');
                  }
                }}
                className="px-7 py-4 text-xs sm:text-sm font-semibold text-slate-100 hover:text-white vantage-glass border border-white/10 hover:border-white/20 hover:bg-slate-800/80 rounded-xl transition-colors active:scale-[0.98] whitespace-nowrap inline-block"
              >
                {t.institutionalDemo}
              </a>
            </div>

            {/* Live Platform Counters (Tabular Figures Count-Up) */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-[13px] text-slate-400 font-medium">
              <span>
                <TabularCounter value={assessedCount} className="text-slate-100 font-bold" /> {t.assessedCandidates}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <TabularCounter value={organizationsCount} className="text-slate-100 font-bold" /> {t.verifiedOrganizations}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <TabularCounter value={occupationsCount} className="text-slate-100 font-bold" /> {t.indexedOccupations}
              </span>
            </div>

            {/* Expanded 3-Pillar Scientific Proof Strip (Clean editorial prose with hairline divider) */}
            <div className="mt-10 pt-8 border-t border-white/10 w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-left">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#2DD4BF] tracking-wide">
                  {tr('01. Psychometric Precision', '01. Précision Psychométrique', '01. Precisão Psicométrica')}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {tr(
                    'Five-Factor Sten norms, Holland RIASEC hexagonal congruence, Emotional Intelligence (ESII), and timed GCAT fluid reasoning.',
                    'Normes Sten Big Five, congruence hexagonale RIASEC, intelligence émotionnelle (ESII) et raisonnement fluide chronométré GCAT.',
                    'Normas Sten Big Five, congruência hexagonal RIASEC, Inteligência Emocional (ESII) e raciocínio fluido cronometrado GCAT.'
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#F5B544] tracking-wide">
                  {tr('02. Zero-Bias Calibration', '02. Calibration Sans Biais', '02. Calibração Sem Viés')}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {tr(
                    'Differential Item Functioning (DIF) audited across Anglophone, Francophone, and Lusophone cohorts with local African and global norms.',
                    'Fonctionnement différentiel d’item (DIF) audité sur des cohortes anglophones, francophones et lusophones avec normes locales.',
                    'Funcionamento Diferencial do Item (DIF) auditado em coortes anglófonas, francófonas e lusófonas com normas regionais e globais.'
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-sky-300 tracking-wide">
                  {tr('03. Verified Outcomes', '03. Résultats Vérifiés', '03. Resultados Verificados')}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {tr(
                    'Cryptographic SHA-256 credentials, multi-currency compensation benchmarks, and 4-phase ISCO-08 career transition roadmaps.',
                    'Attestations cryptographiques SHA-256, repères salariaux multidevises et feuilles de route CITP-08 en 4 phases.',
                    'Credenciais criptográficas SHA-256, referências salariais multimoeda e roteiros de transição ISCO-08 em 4 fases.'
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Hero 12-Second Cinematic Particle -> Silhouette -> Radar Sequence (aligned flush to max-w-6xl) */}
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
            viewport={{ once: true, amount: 'some' }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.55, ease: EASE_CALIBRATED }}
            className="mt-8 w-full vantage-glass rounded-3xl p-6 sm:p-9 shadow-2xl text-left"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 mb-6 gap-4 bg-[#0B1026]/55 px-5 py-4 rounded-2xl">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  {latestResults
                    ? tr(
                        'Five-Factor & Holland RIASEC Alignment',
                        'Alignement Cinq Facteurs & Holland RIASEC',
                        'Alinhamento Cinco Fatores e Holland RIASEC'
                      )
                    : `${activeSampleArchetype.label} (${activeSampleArchetype.holland})`}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {latestResults ? (
                  <span className="text-xs font-mono text-slate-300">
                    {tr('Code', 'Code', 'Código')}: {latestResults.riasec.hollandCode}
                  </span>
                ) : (
                  <div className="flex items-center gap-1 bg-[#0B1026] p-1 rounded-lg">
                    {sampleArchetypes.map((arch, idx) => (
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
                  className="text-xs font-semibold text-[#2DD4BF] hover:text-white transition-colors ml-1 whitespace-nowrap"
                >
                  {tr('Take live test →', 'Passer le test en direct →', 'Fazer teste ao vivo →')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-6 h-68 sm:h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    data={liveRadarData}
                    outerRadius="68%"
                    margin={{ top: 12, right: 28, bottom: 12, left: 28 }}
                  >
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="trait" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 10]} stroke="#475569" tick={false} />
                    <Radar
                      name={tr('Score', 'Score', 'Pontuação')}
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
                <div className="md:col-span-6 space-y-3.5">
                  <div className="p-4 bg-[#0B1026]/65 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        {tr('TOP MATCHED CAREER', 'MEILLEUR MÉTIER COMPATIBLE', 'MELHOR CARREIRA COMPATÍVEL')}
                      </span>
                      <strong className="text-sm sm:text-base font-semibold text-white">
                        {topCareer
                          ? topCareer.title
                          : tr(
                              'Complete assessment & index ISCO-08 roles',
                              'Complétez le bilan et indexez les métiers CITP-08',
                              'Conclua a avaliação e indexe funções ISCO-08'
                            )}
                      </strong>
                    </div>
                    <span className="text-base sm:text-lg font-bold text-[#2DD4BF] font-mono tabular-nums shrink-0">
                      {topCareer
                        ? `${topCareer.overallMatchScore}% ${tr('Fit', 'Accord', 'Ajuste')}`
                        : '—'}
                    </span>
                  </div>

                  <div className="p-4 bg-[#0B1026]/65 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        {tr('COGNITIVE APTITUDE BAND', 'NIVEAU D’APTITUDE COGNITIVE', 'FAIXA DE APTIDÃO COGNITIVA')}
                      </span>
                      <strong className="text-sm sm:text-base font-semibold text-white">
                        {latestResults.cognitive.overallPercentile}{' '}
                        {tr('Percentile', 'Percentile', 'Percentil')} ({latestResults.cognitive.overallBand})
                      </strong>
                    </div>
                    <span className="text-xs text-[#2DD4BF] font-medium font-mono shrink-0">
                      {tr('Calibrated', 'Calibré', 'Calibrado')}
                    </span>
                  </div>

                  <div className="p-4 bg-[#2DD4BF]/10 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] text-[#2DD4BF] block font-semibold">
                        {tr('PREDICTIVE SUCCESS FORECAST', 'PRÉVISION PRÉDICTIVE DE RÉUSSITE', 'PREVISÃO PREDITIVA DE SUCESSO')}
                      </span>
                      <strong className="text-xs sm:text-sm font-semibold text-white">
                        {latestResults.harmonicForecast
                          ? `${latestResults.harmonicForecast.educationalForecast.successProbability}% ${tr(
                              'Educational Likelihood',
                              'Probabilité académique',
                              'Probabilidade educacional'
                            )} · ${latestResults.harmonicForecast.careerForecast.longitudinalVelocity}`
                          : tr(
                              'Calculated upon assessment submission',
                              'Calculé dès la soumission du bilan',
                              'Calculado após submissão da avaliação'
                            )}
                      </strong>
                    </div>
                    <span className="text-xs text-[#F5B544] font-mono font-bold tabular-nums shrink-0">
                      {latestResults.harmonicForecast
                        ? `IPQ ${latestResults.harmonicForecast.inherentPotentialQuotient}/100`
                        : '—'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="md:col-span-6 p-6 sm:p-8 bg-[#0B1026]/65 rounded-2xl text-left space-y-3.5">
                  <div className="text-sm font-bold text-white">
                    {tr('Sample Personality Profile', 'Exemple de Profil Psychométrique', 'Perfil de Personalidade Modelo')}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {tr(
                      'Your live Five-Factor Sten radar, Holland RIASEC vector, cognitive percentile, and empirical career trajectory render here after you submit your real assessment.',
                      'Votre radar Sten en cinq facteurs, vecteur RIASEC de Holland, percentile cognitif et trajectoire professionnelle s’afficheront ici dès la soumission de votre bilan.',
                      'O seu radar Sten dos Cinco Fatores, vetor RIASEC de Holland, percentil cognitivo e trajetória profissional serão exibidos aqui após concluir a sua avaliação.'
                    )}
                  </p>
                  <div className="pt-1">
                    <button
                      onClick={() => handleNavigate('auth_signup')}
                      className="px-6 py-2.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors"
                    >
                      {tr(
                        'Create Account & Start Assessment →',
                        'Créer un compte & démarrer le bilan →',
                        'Criar Conta e Iniciar Avaliação →'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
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
      <section className="px-6 sm:px-10 w-full text-left">
        <div className="max-w-6xl mx-auto">
        <div className="mb-10 text-center max-w-3xl mx-auto">
          <KineticHeadline
            as="h2"
            className="text-3xl sm:text-4xl font-bold text-white tracking-tight"
            segments={[
              {
                text: tr(
                  'Solutions for Individuals, Institutions &',
                  'Solutions pour Particuliers, Institutions &',
                  'Soluções para Indivíduos, Instituições e'
                ),
              },
              { text: tr('Governments', 'Gouvernements', 'Governos'), variant: 'serif' },
            ]}
          />
          <p className="text-sm text-slate-400 mt-2">
            {tr(
              'Engineered to deliver concrete commercial and developmental return on investment.',
              'Conçue pour offrir un retour sur investissement concret sur le plan professionnel et éducatif.',
              'Concebida para gerar retorno concreto no desenvolvimento profissional e institucional.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {[
            {
              tag: tr('For Individuals', 'Pour les Particuliers', 'Para Indivíduos'),
              tagClass: 'text-[#2DD4BF]',
              title: tr(
                'Personal Career Intelligence Pass',
                'Passe d’Intelligence Carrière Personnel',
                'Passe Pessoal de Inteligência de Carreira'
              ),
              desc: tr(
                'Take the validated 25-minute psychometric battery. Get matched to high-demand careers with local salary benchmarks, academic requirements, and a personalized 4-phase milestone roadmap.',
                'Passez la batterie psychométrique validée en 25 minutes. Découvrez les métiers porteurs avec repères salariaux locaux, prérequis académiques et feuille de route en 4 phases.',
                'Realize a bateria psicométrica validada de 25 minutos. Receba carreiras em alta procura com referências salariais locais, requisitos académicos e roteiro em 4 fases.'
              ),
              bullets: [
                tr('· Holland RIASEC & Big Five Sten scoring', '· Scores Sten Big Five & Holland RIASEC', '· Pontuação Sten Big Five e RIASEC de Holland'),
                tr('· Timed GCAT cognitive problem solving', '· Raisonnement cognitif chronométré GCAT', '· Resolução cognitiva cronometrada GCAT'),
                tr('· Downloadable official PDF executive report', '· Rapport exécutif PDF officiel téléchargeable', '· Relatório executivo oficial em PDF'),
              ],
              cta: tr('Start Personal Assessment →', 'Démarrer le bilan personnel →', 'Iniciar Avaliação Pessoal →'),
              ctaClass: 'text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300',
              target: 'commercial_b2c',
            },
            {
              tag: tr('For Universities & HR', 'Pour Universités & RH', 'Para Universidades e RH'),
              tagClass: 'text-cyan-400',
              title: tr(
                'Institutional Talent Console',
                'Console des Talents Institutionnelle',
                'Consola Institucional de Talentos'
              ),
              desc: tr(
                'Assess incoming cohorts and graduate candidate pools at scale. Automatically identify department skill deficits, benchmark employability, and run recruitment campaigns with cut-off scoring.',
                'Évaluez les cohortes entrantes et les viviers de diplômés à grande échelle. Identifiez les déficits de compétences par département et pilotez vos campagnes avec seuils configurables.',
                'Avalie turmas académicas e bolsas de candidatos em escala. Identifique lacunas departamentais, meça a empregabilidade e execute campanhas com pontuações de corte.'
              ),
              bullets: [
                tr('· Cohort skills-gap deficit matrix & heatmaps', '· Matrice d’écarts de compétences par cohorte', '· Matriz e mapas de lacunas de competências'),
                tr('· Bulk campaign invitation manager', '· Gestionnaire d’invitations groupées', '· Gestor de convites de campanha em massa'),
                tr('· Minimum group-size anonymity safeguards', '· Seuils d’anonymat garantis par taille de groupe', '· Proteção de anonimato por dimensão mínima de grupo'),
              ],
              cta: tr('Access Institutional Console →', 'Accéder à la console institutionnelle →', 'Aceder à Consola Institucional →'),
              ctaClass: 'text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700',
              target: 'commercial_b2b',
            },
            {
              tag: tr('For Governments & NGOs', 'Pour Gouvernements & ONG', 'Para Governos e ONG'),
              tagClass: 'text-[#F5B544]',
              title: tr(
                'National Workforce Intelligence',
                'Intelligence Nationale de la Main-d’Œuvre',
                'Inteligência Nacional da Força de Trabalho'
              ),
              desc: tr(
                'Empower Ministries of Labour and Education with macro demographic indicators, youth aspiration versus demand modeling, and regional TVET curriculum retooling advisories.',
                'Outillez les ministères du Travail et de l’Éducation avec des indicateurs démographiques macro, la modélisation aspirations/demande et le pilotage des filières EFTP.',
                'Capacite Ministérios do Trabalho e Educação com indicadores macro-demográficos, modelagem de aspirações versus procura e orientações para currículos EFTP.'
              ),
              bullets: [
                tr('· Sub-national talent supply/demand mapping', '· Cartographie régionale offre/demande de talents', '· Mapeamento subnacional de oferta e procura de talentos'),
                tr('· Critical labor shortage forecasting', '· Prévision des pénuries critiques de main-d’œuvre', '· Previsão de escassez crítica de mão de obra'),
                tr('· Sovereign on-premise cloud infrastructure', '· Infrastructure cloud souveraine sur site', '· Infraestrutura cloud soberana on-premise'),
              ],
              cta: tr('Explore National Platform →', 'Explorer la plateforme nationale →', 'Explorar Plataforma Nacional →'),
              ctaClass: 'text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700',
              target: 'commercial_b2g',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.target}
              initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.45, delay: idx * 0.08, ease: EASE_CALIBRATED }
              }
              className="vantage-glass rounded-2xl p-8 flex flex-col justify-between transition-colors hover:bg-[#121c42]/80"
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

              <a
                href={buildViewPath(item.target)}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    handleNavigate(item.target);
                  }
                }}
                className={`mt-8 w-full py-3 px-4 text-xs font-bold rounded-xl transition-colors text-center block ${item.ctaClass}`}
              >
                {item.cta}
              </a>
            </motion.div>
          ))}
        </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. HOW IT WORKS: The 3-Step Candidate Journey (80ms Stagger)
      ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-10 w-full text-left">
        <div className="max-w-6xl mx-auto vantage-glass rounded-2xl p-8 sm:p-12 space-y-8 w-full">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {tr(
                'From Assessment to Career Mastery in Three Steps',
                'De l’Évaluation à la Maîtrise de Carrière en Trois Étapes',
                'Da Avaliação ao Domínio de Carreira em Três Etapas'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {tr(
                'Engineered with Classical Test Theory (CTT) and 2PL Item Response Theory (IRT).',
                'Conçu avec la Théorie Classique des Tests (TCT) et la Théorie de Réponse aux Items (TRI 2PL).',
                'Desenvolvido com Teoria Clássica dos Testes (TCT) e Teoria de Resposta ao Item (TRI 2PL).'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01.',
                accent: 'text-[#2DD4BF]',
                title: tr(
                  '25-Minute Assessment Battery',
                  'Batterie d’Évaluation en 25 Minutes',
                  'Bateria de Avaliação de 25 Minutos'
                ),
                body: tr(
                  'Complete our calibrated Big Five inventory, Holland RIASEC interest profile, Emotional Intelligence (ESII), and timed GCAT cognitive challenges without fatigue.',
                  'Complétez notre inventaire Big Five calibré, votre profil d’intérêts RIASEC, l’intelligence émotionnelle (ESII) et les défis cognitifs GCAT sans fatigue.',
                  'Complete o inventário Big Five calibrado, perfil de interesses RIASEC de Holland, Inteligência Emocional (ESII) e desafios cognitivos GCAT sem fadiga.'
                ),
              },
              {
                step: '02.',
                accent: 'text-cyan-400',
                title: tr(
                  'Multi-Factor Occupational Fit',
                  'Adéquation Professionnelle Multi-Facteurs',
                  'Compatibilidade Ocupacional Multifatorial'
                ),
                body: tr(
                  'Our matching engine ranks indexed ISCO-08 occupations using Holland hexagonal congruence, cognitive aptitude bands, and verified CV skill overlap.',
                  'Notre moteur classe les métiers CITP-08 indexés selon la congruence hexagonale de Holland, les bandes cognitives et le recouvrement des compétences du CV.',
                  'O nosso motor classifica profissões ISCO-08 indexadas com base na congruência hexagonal de Holland, faixas cognitivas e competências verificadas do CV.'
                ),
              },
              {
                step: '03.',
                accent: 'text-[#F5B544]',
                title: tr(
                  'Actionable Milestones & Report',
                  'Jalons Concrets & Rapport Officiel',
                  'Marcos Acionáveis e Relatório Oficial'
                ),
                body: tr(
                  'Execute your personal 0–3 month, 1-year, and 3-year roadmap with top university hubs, accredited certifications, and an official executive report.',
                  'Déployez votre feuille de route à 0–3 mois, 1 an et 3 ans avec pôles universitaires, certifications accréditées et rapport exécutif officiel.',
                  'Execute o seu roteiro pessoal de 0–3 meses, 1 ano e 3 anos com polos universitários de referência, certificações acreditadas e relatório executivo oficial.'
                ),
              },
            ].map((s, idx) => (
              <motion.div
                key={s.step}
                initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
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
          3B. AFRICAN & GLOBAL LABOR REALITY · CALIBRATED FOR THE AI ERA
      ───────────────────────────────────────────────────────────── */}
      <section className="px-6 sm:px-10 w-full">
        <div className="max-w-6xl mx-auto vantage-glass rounded-2xl p-8 sm:p-12 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2.5">
            <span className="text-[11px] font-mono text-[#2DD4BF] uppercase tracking-widest font-bold block">
              {tr(
                'Global & African Labor Market Grounding · 2025–2026',
                'Ancrage Marché du Travail Mondial & Africain · 2025–2026',
                'Ancoragem no Mercado de Trabalho Global e Africano · 2025–2026'
              )}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {tr(
                'African & Global Labor Reality, Calibrated for the AI Era',
                'Réalité de l’Emploi Africain & Mondial, Calibrée pour l’Ère IA',
                'Realidade Laboral Africana e Global, Calibrada para a Era da IA'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {tr(
                'Every Vantage assessment aligns cognitive adaptability, emotional intelligence, and vocational strengths against real continental youth employment dynamics and AI industrial restructuring.',
                'Chaque bilan Vantage aligne adaptabilité cognitive, intelligence émotionnelle et forces professionnelles sur les réalités de l’emploi des jeunes en Afrique et la transformation industrielle par l’IA.',
                'Cada avaliação Vantage alinha adaptabilidade cognitiva, inteligência emocional e forças vocacionais com a dinâmica real do emprego jovem e a reestruturação industrial por IA.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            <div className="p-5 bg-[#0B1026]/65 rounded-xl space-y-1.5">
              <span className="text-[11px] font-mono text-[#F5B544] uppercase font-bold block">
                {tr('Africa Youth Wave', 'Vague Jeunesse Afrique', 'Onda Jovem em África')}
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualYouthLaborEntrantsMillions}M vs{' '}
                {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualFormalJobsCreatedMillions}M
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  '11.5M young Africans enter the workforce yearly against 3.2M formal wage jobs—making high-leverage skills and borderless digital roles decisive.',
                  '11,5 M de jeunes Africains entrent chaque année sur le marché face à 3,2 M d’emplois formels—rendant les compétences à fort levier décisives.',
                  '11,5M de jovens africanos entram anualmente no mercado face a 3,2M de empregos formais—tornando competências de alto impacto decisivas.'
                )}
              </p>
            </div>

            <div className="p-5 bg-[#0B1026]/65 rounded-xl space-y-1.5">
              <span className="text-[11px] font-mono text-rose-400 uppercase font-bold block">
                {tr('Underemployment Reality', 'Réalité du Sous-Emploi', 'Realidade do Subemprego')}
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.expandedYouthUnemployedOrUnderemployedPct}%
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  'Expanded continental youth underutilization (alongside 78% informality and 13% global youth unemployment) demands precise, high-growth career targeting.',
                  'La sous-utilisation élargie des jeunes (78 % d’informalité ; 13 % de chômage des jeunes mondial) exige un ciblage professionnel rigoureux.',
                  'A subutilização alargada dos jovens (78% de informalidade e 13% de desemprego jovem global) exige orientação rigorosa para setores de procura real.'
                )}
              </p>
            </div>

            <div className="p-5 bg-[#0B1026]/65 rounded-xl space-y-1.5">
              <span className="text-[11px] font-mono text-[#2DD4BF] uppercase font-bold block">
                {tr('AI Industrial Shift', 'Mutation Industrielle IA', 'Mudança Industrial IA')}
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.jobsTransformedByAi2030Pct}% / {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.coreReskillingRequiredPct}%
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  '22% of global roles transform structurally by 2030 and 39% of core skills shift. Vantage scores your AI augmentation leverage and algorithmic verification.',
                  '22 % des emplois mondiaux se transforment d’ici 2030 et 39 % des compétences clés évoluent. Vantage mesure votre levier d’augmentation IA.',
                  '22% das funções globais transformam-se até 2030 e 39% das competências centrais mudam. A Vantage mede a sua alavancagem e verificação em IA.'
                )}
              </p>
            </div>

            <div className="p-5 bg-[#0B1026]/65 rounded-xl space-y-1.5">
              <span className="text-[11px] font-mono text-emerald-400 uppercase font-bold block">
                {tr('Human-Centric Moat', 'Rempart Humain', 'Diferencial Humano')}
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                EQ + GCAT
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  'Routine clerical tasks automate first; high-EQ leadership, systems architecture, clean energy grids, fintech, and health informatics surge across Africa.',
                  'Les tâches routinières s’automatisent ; le leadership à fort QE, l’architecture systèmes, les réseaux propres, la fintech et la santé numérique explosent.',
                  'Tarefas rotineiras automatizam-se; liderança com alto QE, arquitetura de sistemas, energia limpa, fintech e saúde digital lideram a procura.'
                )}
              </p>
            </div>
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
      <section className="px-6 sm:px-10 w-full text-center">
        <div className="max-w-6xl mx-auto">
        <div className="max-w-xl mx-auto mb-8">
          <h2 className="text-3xl font-bold text-white tracking-tight">
            {tr('Simple, Transparent Licensing', 'Licences Simples et Transparentes', 'Licenciamento Simples e Transparente')}
          </h2>
          <p className="text-xs text-slate-400 mt-2">
            {tr(
              'Multi-currency pricing tailored to African and international institutions.',
              'Tarification multidevise adaptée aux institutions africaines et internationales.',
              'Preços multimoeda adaptados a instituições africanas e internacionais.'
            )}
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
          <div className="vantage-glass rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-3 text-xs font-mono">
                <span className="text-[#2DD4BF] uppercase">{tr('Individual', 'Particulier', 'Individual')}</span>
                <span className="text-slate-300">{tr('Lifetime Access', 'Accès à vie', 'Acesso Vitalício')}</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{tr('Career Pass', 'Passe Carrière', 'Passe de Carreira')}</h3>
              <div className="text-3xl font-extrabold text-[#2DD4BF] font-mono tracking-tight mb-4">
                {tr('FREE', 'GRATUIT', 'GRATUITO')}
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mb-6">
                <li>✓ {tr('Full 6-Module Psychometric & ESII Battery', 'Batterie complète 6 modules & ESII', 'Bateria Completa de 6 Módulos e ESII')}</li>
                <li>✓ {tr('Timed GCAT Cognitive Aptitude', 'Aptitude cognitive chronométrée GCAT', 'Aptidão Cognitiva Cronometrada GCAT')}</li>
                <li>✓ {tr('Matched Career Pathways & Roadmap', 'Parcours métiers appariés & feuille de route', 'Percursos Profissionais e Roteiro')}</li>
                <li>✓ {tr('Downloadable Official PDF Report', 'Rapport PDF officiel téléchargeable', 'Relatório Oficial em PDF')}</li>
              </ul>
            </div>
            <button
              onClick={() => handleNavigate('commercial_b2c')}
              className="w-full py-3 px-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors text-center"
            >
              {tr('Start Free Assessment →', 'Démarrer le bilan gratuit →', 'Iniciar Avaliação Gratuita →')}
            </button>
          </div>

          {/* Card 2 */}
          <div className="vantage-glass rounded-2xl p-8 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex justify-between items-center mb-3 text-xs font-mono">
                <span className="text-[#2DD4BF] uppercase">{tr('Institutions', 'Institutions', 'Instituições')}</span>
                <span className="text-[#F5B544]">{tr('Most Popular', 'Le plus populaire', 'Mais Popular')}</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {tr('Campus & HR License', 'Licence Campus & RH', 'Licença Campus e RH')}
              </h3>
              <div className="text-3xl font-extrabold text-white font-mono tabular-nums mb-4">
                {formatPrice(3500)}
                <span className="text-xs text-slate-400 font-normal"> / {tr('year', 'an', 'ano')}</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mb-6">
                <li>✓ {tr('Up to 2,500 Candidate Assessments', 'Jusqu’à 2 500 évaluations candidats', 'Até 2.500 Avaliações de Candidatos')}</li>
                <li>✓ {tr('Cohort Skills-Gap Analytics', 'Analyse des écarts de compétences par cohorte', 'Analítica de Lacunas por Coorte')}</li>
                <li>✓ {tr('Departmental Talent Benchmarking', 'Comparatif des talents par département', 'Benchmarking Departamental de Talentos')}</li>
                <li>✓ {tr('Tokenized Campaign Invitations', 'Invitations de campagne par jeton sécurisé', 'Convites de Campanha com Token')}</li>
              </ul>
            </div>
            <button
              onClick={() => handleNavigate('institutional_payment')}
              className="w-full py-3 px-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors text-center"
            >
              {tr('Deploy Institutional License', 'Déployer la licence institutionnelle', 'Ativar Licença Institucional')}
            </button>
          </div>

          {/* Card 3 */}
          <div className="vantage-glass rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-3 text-xs font-mono">
                <span className="text-[#F5B544] uppercase">{tr('Public Sector', 'Secteur Public', 'Setor Público')}</span>
                <span className="text-slate-400">B2G</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {tr('Government Program', 'Programme Gouvernemental', 'Programa Governamental')}
              </h3>
              <div className="text-2xl font-bold text-white font-mono mb-4">
                {tr('Custom SLA', 'SLA sur mesure', 'SLA Personalizado')}
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mb-6">
                <li>✓ {tr('National Youth Talent Mapping', 'Cartographie nationale des talents jeunes', 'Mapeamento Nacional do Talento Jovem')}</li>
                <li>✓ {tr('Regional Labor Shortage Indicators', 'Indicateurs régionaux de pénurie d’emploi', 'Indicadores Regionais de Escassez Laboral')}</li>
                <li>✓ {tr('TVET Curriculum Reform Directives', 'Directives de réforme des programmes EFTP', 'Diretrizes de Reforma Curricular EFTP')}</li>
                <li>✓ {tr('Dedicated Psychometric Support', 'Support psychométrique dédié', 'Suporte Psicométrico Dedicado')}</li>
              </ul>
            </div>
            <button
              onClick={() => handleNavigate('government_consultation')}
              className="w-full py-3 px-4 text-xs font-bold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-center"
            >
              {tr('Request Government Consultation', 'Demander une consultation publique', 'Solicitar Consulta Governamental')}
            </button>
          </div>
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
      <section className="px-6 sm:px-10 w-full text-center">
        <div className="max-w-6xl mx-auto vantage-glass rounded-2xl p-10 sm:p-16 space-y-6 w-full">
          <KineticHeadline
            as="h2"
            className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight"
            segments={[
              {
                text: tr(
                  'Turn uncertainty into',
                  'Transformez l’incertitude en',
                  'Transforme a incerteza em'
                ),
              },
              {
                text: tr(
                  'verified career clarity.',
                  'clarté professionnelle vérifiée.',
                  'clareza profissional verificada.'
                ),
                variant: 'serif',
              },
            ]}
          />
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            {tr(
              'Create an account to complete the 25-minute psychometric battery and receive your calibrated career intelligence report.',
              'Créez un compte pour compléter la batterie psychométrique de 25 minutes et recevoir votre rapport calibré d’orientation professionnelle.',
              'Crie uma conta para concluir a bateria psicométrica de 25 minutos e receber o seu relatório calibrado de inteligência de carreira.'
            )}
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => handleNavigate('auth_signup')}
              className="px-8 py-4 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-all shadow-md active:scale-[0.98]"
            >
              {tr(
                'Start Full Assessment Battery',
                'Démarrer la batterie complète',
                'Iniciar Bateria Completa de Avaliação'
              )}
            </button>
            <button
              onClick={() => handleNavigate('gov_ethical_ai')}
              className="px-6 py-4 text-xs font-semibold text-slate-300 hover:text-white bg-[#0B1026] rounded-xl transition-colors"
            >
              {tr(
                'Governance & Compliance Charter',
                'Charte de gouvernance & conformité',
                'Carta de Governança e Conformidade'
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
