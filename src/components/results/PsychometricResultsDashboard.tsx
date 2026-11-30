/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Psychometric Results Dashboard
 * Integrates 10-second Results Reveal Sequence, Shareable 1080x1080 Square Card, and 100ms cascading insight panels.
 */

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AssessmentResultRecord, UserProfile, UserPlatformSettings } from '../../types';
import { generateHarmonicPredictiveProfile } from '../../services/predictiveEngine';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { ResultsRevealSequence, ShareableResultCard1080 } from './ResultsRevealSequence';
import { TabularCounter } from '../motion/KineticTypography';

interface PsychometricResultsDashboardProps {
  results: AssessmentResultRecord | null;
  userProfile?: UserProfile | null;
  settings?: UserPlatformSettings;
  language?: SupportedLanguage;
  playRevealOnMount?: boolean;
  onDismissReveal?: () => void;
  onNavigateToCareers: () => void;
  onNavigateToRoadmap: () => void;
  onOpenReport: () => void;
  onOpenNormGroups: () => void;
  onEditProfile?: () => void;
  onStartAssessment?: () => void;
}

const NORM_GROUP_LABELS: Record<string, string> = {
  norm_tertiary_all: 'Tertiary Graduate Reference Norm',
  norm_tvet_applied: 'Technical & TVET Applied Vocational Norm',
  norm_stem_honors: 'STEM Honors & Advanced Computing Norm',
  norm_executive_leadership: 'Executive & Institutional Leadership Norm',
  norm_secondary: 'Senior Secondary & Pre-University Youth (16–19)',
  norm_public_sector: 'Public Administration & Policy Professionals',
};

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export const PsychometricResultsDashboard: React.FC<PsychometricResultsDashboardProps> = ({
  results,
  userProfile,
  settings,
  language = 'en',
  playRevealOnMount = false,
  onDismissReveal,
  onNavigateToCareers,
  onNavigateToRoadmap,
  onOpenReport,
  onOpenNormGroups,
  onEditProfile,
  onStartAssessment,
}) => {
  const t = getTranslator(language);
  const prefersReduced = useReducedMotion();
  const [showRevealSequence, setShowRevealSequence] = useState(
    Boolean(playRevealOnMount && !prefersReduced)
  );
  const [showShareableCard, setShowShareableCard] = useState(false);

  const activeNormLabel =
    NORM_GROUP_LABELS[settings?.defaultNormGroupId || 'norm_tertiary_all'] ||
    NORM_GROUP_LABELS.norm_tertiary_all;
  const showForecasts = settings?.showPredictiveForecasts ?? true;
  const compactRows = settings?.compactTables ?? false;

  if (!results) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-20 flex items-center justify-center">
        <div className="w-full max-w-xl vantage-glass rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-2xl border border-white/5">
          <div className="w-12 h-12 rounded-2xl bg-[#2DD4BF]/15 text-[#2DD4BF] flex items-center justify-center text-xl font-bold mx-auto font-mono">
            01
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-mono text-[#2DD4BF] uppercase tracking-widest font-bold block">
              Psychometric Profile Empty
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              No Assessment Dossier Recorded Yet
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Complete the psychometric assessment battery to generate your Five-Factor Sten scores, Holland RIASEC vocational code, cognitive percentile, and predictive career trajectory.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onStartAssessment && (
              <button
                onClick={onStartAssessment}
                className="px-6 py-3 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
              >
                Launch Assessment Battery →
              </button>
            )}
            <button
              onClick={onNavigateToCareers}
              className="px-5 py-3 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
            >
              View Occupational Engine
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showRevealSequence) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-10">
        <ResultsRevealSequence
          results={results}
          userProfile={userProfile}
          onCompleteReveal={() => {
            setShowRevealSequence(false);
            onDismissReveal?.();
          }}
        />
      </div>
    );
  }

  const bigFiveRadarData = [
    { trait: 'Openness', sten: results.bigFive.openness.sten, fullMark: 10, percentile: results.bigFive.openness.percentile },
    { trait: 'Conscientiousness', sten: results.bigFive.conscientiousness.sten, fullMark: 10, percentile: results.bigFive.conscientiousness.percentile },
    { trait: 'Extraversion', sten: results.bigFive.extraversion.sten, fullMark: 10, percentile: results.bigFive.extraversion.percentile },
    { trait: 'Agreeableness', sten: results.bigFive.agreeableness.sten, fullMark: 10, percentile: results.bigFive.agreeableness.percentile },
    { trait: 'Emotional Stability', sten: results.bigFive.emotionalStability.sten, fullMark: 10, percentile: results.bigFive.emotionalStability.percentile },
  ];

  const riasecBarData = [
    { code: 'R', name: 'Realistic', score: results.riasec.realistic },
    { code: 'I', name: 'Investigative', score: results.riasec.investigative },
    { code: 'A', name: 'Artistic', score: results.riasec.artistic },
    { code: 'S', name: 'Social', score: results.riasec.social },
    { code: 'E', name: 'Enterprising', score: results.riasec.enterprising },
    { code: 'C', name: 'Conventional', score: results.riasec.conventional },
  ];

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 bg-[#0B1026]">
      {/* Top Banner / Summary */}
      <motion.div
        initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.45, ease: EASE_CALM }}
        className="vantage-glass rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl border border-white/5"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
            <span>Candidate: <strong className="text-slate-200">{userProfile?.fullName || 'Assessed Individual'}</strong></span>
            {(userProfile?.city || userProfile?.country) && (
              <>
                <span aria-hidden="true">·</span>
                <span>{[userProfile.city, userProfile.country].filter(Boolean).join(', ')}</span>
              </>
            )}
            {userProfile?.currentStatus && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#2DD4BF]">{userProfile.currentStatus}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Completed {new Date(results.completedAt).toLocaleDateString()}</span>
            <span aria-hidden="true">·</span>
            <span>Version {results.assessmentVersion}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
            Comprehensive Psychometric Intelligence Profile
          </h1>

          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Primary Vocational Holland Code: <strong className="text-[#2DD4BF] font-mono">{results.riasec.hollandCode}</strong> ({results.riasec.profileDescription})
          </p>

          {(userProfile?.educationalBackground ||
            (userProfile?.targetIndustries && userProfile.targetIndustries.length > 0) ||
            (userProfile?.preferredLanguages && userProfile.preferredLanguages.length > 0)) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-3">
              {userProfile.educationalBackground && (
                <span>Academic Background: <strong className="text-slate-200 font-medium">{userProfile.educationalBackground}</strong></span>
              )}
              {userProfile.targetIndustries && userProfile.targetIndustries.length > 0 && (
                <span>Focus Sectors: <strong className="text-[#F5B544] font-medium">{userProfile.targetIndustries.join(', ')}</strong></span>
              )}
              {userProfile.preferredLanguages && userProfile.preferredLanguages.length > 0 && (
                <span>Working Languages: <strong className="text-slate-200 font-medium">{userProfile.preferredLanguages.join(', ')}</strong></span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!prefersReduced && (
            <button
              onClick={() => setShowRevealSequence(true)}
              className="px-4 py-2.5 text-xs font-semibold text-[#F5B544] hover:text-white bg-[#0B1026]/80 rounded-xl transition-colors"
            >
              Replay Reveal
            </button>
          )}
          <button
            onClick={() => setShowShareableCard(!showShareableCard)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors ${
              showShareableCard
                ? 'bg-[#F5B544] text-[#0B1026]'
                : 'text-slate-200 hover:text-white bg-[#0B1026]/80'
            }`}
          >
            {showShareableCard ? 'Hide 1080×1080 Card' : 'Shareable 1080×1080 Card'}
          </button>
          {onEditProfile && (
            <button
              onClick={onEditProfile}
              className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Edit Profile
            </button>
          )}
          <button
            onClick={onOpenNormGroups}
            className="px-4 py-2.5 text-xs font-semibold text-[#2DD4BF] hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors"
          >
            Benchmark Norm Group
          </button>
          <button
            onClick={onNavigateToCareers}
            className="px-5 py-2.5 text-xs font-semibold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
          >
            {t.careers}
          </button>
          <button
            onClick={onNavigateToRoadmap}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors"
          >
            {t.roadmap}
          </button>
          <button
            onClick={onOpenReport}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors"
          >
            {t.printReport}
          </button>
        </div>
      </motion.div>

      {/* Inline Shareable 1080x1080 Social Card Variant */}
      {showShareableCard && (
        <ShareableResultCard1080 results={results} userProfile={userProfile} />
      )}

      {/* Validity & Psychometric Calibration Telemetry */}
      <div className="vantage-glass rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs border border-white/5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="font-semibold text-slate-300">Instrument Protocol Status:</span>
          <span className="text-[#2DD4BF] font-medium">
            {results.validity.status.toUpperCase()} (Consistency Score: <TabularCounter value={results.validity.consistencyScore} suffix="%" />)
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            Active Cohort: <strong className="text-[#F5B544]">{activeNormLabel}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            Modules Scored: <strong className="text-slate-200 font-mono">{results.assessedCategories?.length || 6}/6</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            Avg Reaction Time: <span className="font-mono tabular-nums">{results.validity.averageReactionTimeMs}ms</span>
          </span>
        </div>
        <p className="text-slate-400 font-serif italic">
          {results.validity.notes}
        </p>
      </div>

      {results.assessedCategories && results.assessedCategories.length < 6 && (
        <div className="vantage-glass rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200 border border-[#F5B544]/25">
          <span>
            <strong className="text-[#F5B544]">Single-Module / Partial Battery Detected:</strong> Unattempted modules retain neutral reference baselines and were not fabricated. Complete the full 6-module battery for full career calibration.
          </span>
          {onStartAssessment && (
            <button
              onClick={onStartAssessment}
              className="px-4 py-1.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-lg transition-colors shrink-0"
            >
              Take Full Battery →
            </button>
          )}
        </div>
      )}

      {/* Grid: Big Five Radar & Holland RIASEC Distribution (100ms Stagger) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
        {/* BIG FIVE RADAR */}
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.1, ease: EASE_CALM }}
          className="vantage-glass rounded-2xl p-8 flex flex-col justify-between border border-white/5"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">Five-Factor Personality Matrix (FFM)</h2>
                <p className="text-xs text-slate-400">Standardized Sten scores (1-10) against {activeNormLabel}</p>
              </div>
            </div>

            <div className="h-64 w-full flex items-center justify-center my-2">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={bigFiveRadarData} outerRadius="75%">
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="trait" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 10]} stroke="#475569" tick={false} />
                  <Radar name="Sten Score" dataKey="sten" stroke="#2DD4BF" fill="#2DD4BF" fillOpacity={0.36} isAnimationActive={!prefersReduced} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${compactRows ? 'space-y-1 p-3' : 'space-y-2 p-4'} pt-6 text-xs bg-[#0B1026]/55 rounded-xl mt-4`}>
            {bigFiveRadarData.map((d) => (
              <div key={d.trait} className={`flex items-center justify-between ${compactRows ? 'py-0.5' : 'py-1'}`}>
                <span className="text-slate-300">{d.trait}</span>
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">{d.percentile}th %tile</span>
                  <span className="font-mono text-[#2DD4BF] font-semibold w-14 text-right tabular-nums">Sten {d.sten}/10</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* HOLLAND RIASEC INTERESTS */}
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.2, ease: EASE_CALM }}
          className="vantage-glass rounded-2xl p-8 flex flex-col justify-between border border-white/5"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">Holland Vocational Interests (RIASEC)</h2>
                <p className="text-xs text-slate-400">Affinities across the 6 occupational work environments</p>
              </div>
              <span className="font-mono text-xs px-3 py-1 bg-[#0B1026] text-[#2DD4BF] rounded-lg">
                Code: {results.riasec.hollandCode}
              </span>
            </div>

            <div className="h-64 w-full my-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riasecBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B1026', border: 'none', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                  />
                  <Bar dataKey="score" fill="#2DD4BF" radius={[6, 6, 0, 0]} isAnimationActive={!prefersReduced} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-4 bg-[#0B1026]/55 rounded-xl text-xs text-slate-300 leading-relaxed mt-4">
            <span className="text-white font-medium">Vocational Interpretation:</span> Primary concentration in <strong className="text-[#F5B544]">{results.riasec.primaryCode}</strong> and <strong className="text-[#2DD4BF]">{results.riasec.secondaryCode}</strong> domains indicates high compatibility with engineering, scientific inquiry, technical systems, or commercial leadership roles.
          </div>
        </motion.div>
      </div>

      {/* Cognitive Aptitude & Future Skills Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
        {/* COGNITIVE APTITUDE BATTERY */}
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.1, ease: EASE_CALM }}
          className="vantage-glass rounded-2xl p-8 border border-white/5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">General Cognitive Aptitude Battery (GCAT)</h2>
              <p className="text-xs text-slate-400">Item-Response Theory (IRT) calibrated fluid and crystallized reasoning</p>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-[#2DD4BF]">
                <TabularCounter value={results.cognitive.overallPercentile} suffix="th" />
              </div>
              <span className="text-xs text-slate-400 block">{results.cognitive.overallBand} Band</span>
            </div>
          </div>

          <div className="space-y-4 my-6">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">Numerical Problem Solving</span>
                <span className="font-mono text-slate-400 tabular-nums">{results.cognitive.numerical.accuracyPct}% accuracy · {results.cognitive.numerical.speedIndex}s avg</span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-400 h-full" style={{ width: `${results.cognitive.numerical.accuracyPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">Verbal Syllogisms &amp; Logic</span>
                <span className="font-mono text-slate-400 tabular-nums">{results.cognitive.verbal.accuracyPct}% accuracy · {results.cognitive.verbal.speedIndex}s avg</span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-[#2DD4BF] h-full" style={{ width: `${results.cognitive.verbal.accuracyPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">Abstract Pattern Induction</span>
                <span className="font-mono text-slate-400 tabular-nums">{results.cognitive.abstractPattern.accuracyPct}% accuracy · {results.cognitive.abstractPattern.speedIndex}s avg</span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-[#F5B544] h-full" style={{ width: `${results.cognitive.abstractPattern.accuracyPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">Deductive Multi-Constraint Reasoning</span>
                <span className="font-mono text-slate-400 tabular-nums">{results.cognitive.logicalDeduction.accuracyPct}% accuracy · {results.cognitive.logicalDeduction.speedIndex}s avg</span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-cyan-400 h-full" style={{ width: `${results.cognitive.logicalDeduction.accuracyPct}%` }} />
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#0B1026]/55 rounded-xl text-xs text-slate-400">
            Cognitive aptitude evaluates speed of acquisition for new technological tools, complex system troubleshooting, and data analysis capacity.
          </div>
        </motion.div>

        {/* WORKPLACE SKILLS & CAREER VALUES */}
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.2, ease: EASE_CALM }}
          className="vantage-glass rounded-2xl p-8 flex flex-col justify-between border border-white/5"
        >
          <div>
            <h2 className="text-base font-semibold text-white mb-1">Workplace Competencies &amp; Motivators</h2>
            <p className="text-xs text-slate-400 mb-4">African Union &amp; World Economic Forum competency benchmarks</p>

            <div className="space-y-3 mb-6">
              {results.skills.slice(0, 4).map((sk) => (
                <div key={sk.name} className="flex items-center justify-between py-2 px-3 bg-[#0B1026]/45 rounded-lg text-xs">
                  <span className="text-slate-300">{sk.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">{sk.readiness}</span>
                    <span className="font-mono text-[#2DD4BF] font-semibold tabular-nums">{sk.level}%</span>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Primary Career Values
            </h3>
            <div className="space-y-2">
              {results.careerValues.slice(0, 3).map((val) => (
                <div key={val.id} className="p-3 bg-[#0B1026]/55 rounded-lg text-xs flex items-center justify-between">
                  <span className="text-slate-200">{val.name}</span>
                  <span className="font-mono text-[#F5B544] font-medium tabular-nums">{val.importance}/100</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 flex justify-end">
            <button
              onClick={onNavigateToCareers}
              className="text-xs text-[#2DD4BF] hover:text-white font-semibold flex items-center gap-1 transition-colors"
            >
              See matching career pathways →
            </button>
          </div>
        </motion.div>
      </div>

      {/* 6th Module: Emotional & Social Competencies */}
      {results.emotionalCompetencies && (
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.15, ease: EASE_CALM }}
          className="vantage-glass rounded-2xl p-8 space-y-6 border border-white/5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono text-[#2DD4BF] uppercase tracking-wider font-bold block mb-1">
                Module 06 · Emotional &amp; Social Intelligence Inventory (ESII)
              </span>
              <h2 className="text-lg font-bold text-white">Emotional Competency Profile</h2>
            </div>
            <div className="flex items-center gap-4 bg-[#0B1026]/75 px-4 py-2.5 rounded-xl">
              <div className="text-right">
                <div className="text-xl font-bold text-[#2DD4BF]">
                  <TabularCounter value={results.emotionalCompetencies.overallPct} suffix="%" />
                </div>
                <span className="text-[11px] text-[#F5B544] block">
                  {results.emotionalCompetencies.band}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              { label: 'Self-Awareness', val: results.emotionalCompetencies.selfAwareness, bar: 'bg-[#2DD4BF]' },
              { label: 'Emotion Regulation', val: results.emotionalCompetencies.emotionRegulation, bar: 'bg-cyan-400' },
              { label: 'Cross-Cultural Empathy', val: results.emotionalCompetencies.empathy, bar: 'bg-emerald-400' },
              { label: 'Social & Conflict Deftness', val: results.emotionalCompetencies.socialDeftness, bar: 'bg-[#F5B544]' },
            ].map((eq) => (
              <div key={eq.label} className="p-4 bg-[#0B1026]/65 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">{eq.label}</span>
                  <span className="font-mono text-white font-bold tabular-nums">{eq.val}%</span>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                  <div className={`${eq.bar} h-full rounded-full`} style={{ width: `${eq.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* PREDICTIVE TRAJECTORY & LONGITUDINAL SUCCESS INTELLIGENCE */}
      {showForecasts && (() => {
        const forecast = results.harmonicForecast || generateHarmonicPredictiveProfile(results, userProfile || undefined);
        return (
          <motion.div
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.15, ease: EASE_CALM }}
            className="vantage-glass rounded-2xl p-8 sm:p-10 shadow-2xl relative overflow-hidden border border-white/5"
          >
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-[#2DD4BF]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
              <div>
                <div className="flex items-center gap-2 mb-2 text-xs font-mono">
                  <span className="text-[#2DD4BF] font-semibold">
                    PREDICTIVE INTELLIGENCE ENGINE
                  </span>
                  <span aria-hidden="true" className="text-slate-500">·</span>
                  <span className="text-slate-400">
                    Triadic Vector &amp; Harmonic Resonance
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Longitudinal Educational &amp; Career Success Forecast
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                  Synthesizes cognitive grit, cyclical momentum cadence, and archetypal congruence to forecast academic mastery velocity and 5-year career ascent.
                </p>
              </div>

              <div className="flex items-center gap-4 bg-[#0B1026]/75 p-4 rounded-xl">
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">
                    Inherent Potential Quotient
                  </span>
                  <span className="text-2xl font-bold text-[#F5B544]">
                    <TabularCounter value={forecast.inherentPotentialQuotient} suffix="/100" />
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#2DD4BF]/12 flex items-center justify-center text-[#2DD4BF] font-mono font-bold text-sm">
                  IPQ
                </div>
              </div>
            </div>

            {/* Triadic Structural Vector (3 Pillars) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-[#0B1026]/65 p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-300">Inception Momentum</span>
                    <span className="font-mono text-[#2DD4BF] font-bold text-sm tabular-nums">
                      {forecast.triadicResonance.inceptionMomentum}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    Propensity to initiate novel ventures, creative velocity, and proactive autonomy.
                  </p>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#2DD4BF] h-full rounded-full transition-all"
                    style={{ width: `${forecast.triadicResonance.inceptionMomentum}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#0B1026]/65 p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-300">Structural Fortitude</span>
                    <span className="font-mono text-[#F5B544] font-bold text-sm tabular-nums">
                      {forecast.triadicResonance.structuralFortitude}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    Cognitive grit, institutional endurance, and emotional stability under high-stakes loads.
                  </p>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#F5B544] h-full rounded-full transition-all"
                    style={{ width: `${forecast.triadicResonance.structuralFortitude}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#0B1026]/65 p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-300">Sovereign Mastery</span>
                    <span className="font-mono text-cyan-400 font-bold text-sm tabular-nums">
                      {forecast.triadicResonance.sovereignMastery}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    Systems synthesis, ethical stewardship, strategic coordination, and leadership readiness.
                  </p>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-cyan-400 h-full rounded-full transition-all"
                    style={{ width: `${forecast.triadicResonance.sovereignMastery}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Dual Forecast Panels: Educational & Career */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#0B1026]/55 p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">Educational Trajectory Forecast</h3>
                    <p className="text-[11px] text-slate-400">Academic grit &amp; curriculum retention indicators</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-[#2DD4BF]">
                      <TabularCounter value={forecast.educationalForecast.successProbability} suffix="%" />
                    </span>
                    <span className="block text-[10px] text-slate-400">Completion Likelihood</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">Optimal Learning Modality:</span>
                    <span className="font-semibold text-[#2DD4BF]">{forecast.educationalForecast.optimalLearningCadence}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">Projected Mastery Horizon:</span>
                    <span className="font-mono font-semibold text-white tabular-nums">~{forecast.educationalForecast.projectedMasteryMonths} Months</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">Academic Grit &amp; Retention Index:</span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">{forecast.educationalForecast.academicRetentionIndex}/100</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#0B1026]/55 p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">Longitudinal Career Trajectory</h3>
                    <p className="text-[11px] text-slate-400">5-year ascent probability &amp; cyclical cadence</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-[#F5B544]">
                      <TabularCounter value={forecast.careerForecast.fiveYearAscentProbability} suffix="%" />
                    </span>
                    <span className="block text-[10px] text-slate-400">Ascent Probability</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">Expression Archetype:</span>
                    <span className="font-serif italic text-white truncate max-w-[220px]" title={forecast.expressionArchetype}>
                      {forecast.expressionArchetype}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">Longitudinal Velocity:</span>
                    <span className="font-semibold text-[#2DD4BF] truncate max-w-[220px]">
                      {forecast.careerForecast.longitudinalVelocity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">Cyclical Timing Cadence:</span>
                    <span className="font-mono text-slate-300 truncate max-w-[220px]">
                      {forecast.careerForecast.cyclicalTimingPhase}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })()}
    </div>
  );
};
