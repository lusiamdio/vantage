/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Professional Psychometric Career Report Webpage
 * Dedicated printable executive dossier adhering to International Test Commission (ITC) guidelines.
 */

import React from 'react';
import {
  AssessmentResultRecord,
  CareerMatch,
  UserProfile,
  UserPlatformSettings,
} from '../../types';
import { generateHarmonicPredictiveProfile } from '../../services/predictiveEngine';

interface ProfessionalReportPageProps {
  onBack: () => void;
  onStartAssessment?: () => void;
  onEditProfile?: () => void;
  results: AssessmentResultRecord | null;
  targetCareer: CareerMatch | null;
  userProfile?: UserProfile | null;
  settings?: UserPlatformSettings;
}

const NORM_LABELS: Record<string, string> = {
  norm_tertiary_all: 'Tertiary Graduate Reference Norm',
  norm_tvet_applied: 'Technical & TVET Applied Vocational Norm',
  norm_stem_honors: 'STEM Honors & Advanced Computing Norm',
  norm_executive_leadership: 'Executive & Institutional Leadership Norm',
  norm_secondary: 'Senior Secondary & Pre-University Youth (16–19)',
  norm_public_sector: 'Public Administration & Policy Professionals',
};

export const ProfessionalReportPage: React.FC<ProfessionalReportPageProps> = ({
  onBack,
  onStartAssessment,
  onEditProfile,
  results,
  targetCareer,
  userProfile,
  settings,
}) => {
  if (!results) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg bg-slate-900 text-slate-100 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <h1 className="text-xl font-bold text-white">No Assessment Results Available</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Complete the psychometric assessment battery first to generate your printable executive report.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
            >
              ← Back
            </button>
            {onStartAssessment && (
              <button
                type="button"
                onClick={onStartAssessment}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
              >
                Launch Assessment Battery →
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const showForecasts = settings?.showPredictiveForecasts ?? true;
  const compact = settings?.compactTables ?? false;
  const currencyKey = (settings?.preferredCurrency || 'USD').toLowerCase() as
    | 'usd'
    | 'zar'
    | 'kes'
    | 'ngn';
  const normLabel =
    NORM_LABELS[settings?.defaultNormGroupId || 'norm_tertiary_all'] ||
    'Sub-Saharan Pan-African Tertiary';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-6">
      {/* Webpage Action Toolbar (Hidden in print) */}
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <button
            type="button"
            onClick={onBack}
            className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
          >
            ← Back
          </button>
          <span aria-hidden="true">/</span>
          <span>Executive Psychometric Report</span>
        </div>

        <div className="flex items-center gap-3">
          {onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white bg-slate-900 rounded-xl transition-colors"
            >
              Edit Candidate Profile
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
          >
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Printable Report Document Sheet */}
      <div className="w-full max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-2xl p-6 sm:p-10 text-left print:p-0 print:shadow-none">
        {/* Report Document Header */}
        <div className="pb-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-1">
                Vantage Career Intelligence Ecosystem
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                Psychometric Assessment &amp; Career Intelligence Report
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Standardized Evaluation of Personality, Interests, Cognitive Aptitude &amp; Occupational Alignment
              </p>
            </div>
            <div className="sm:text-right text-xs text-slate-500 font-mono shrink-0">
              <div>REPORT ID: {results.id.toUpperCase()}</div>
              <div>DATE: {new Date(results.completedAt).toLocaleDateString()}</div>
              <div>NORM: {normLabel}</div>
            </div>
          </div>
        </div>

        {/* Section 1: Candidate Profile */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-100/70 rounded-xl mb-8 text-xs">
          <div>
            <span className="text-slate-500 block">Candidate Name</span>
            <strong className="text-slate-900 font-semibold">
              {userProfile?.fullName || 'Assessed Candidate'}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Jurisdiction</span>
            <strong className="text-slate-900 font-semibold">
              {[userProfile?.city, userProfile?.country].filter(Boolean).join(', ') || 'Unspecified'}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Status / Discipline</span>
            <strong className="text-slate-900 font-semibold">
              {userProfile?.currentStatus || 'Assessed Candidate'}
              {userProfile?.educationalBackground ? ` · ${userProfile.educationalBackground}` : ''}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Holland Vocational Code</span>
            <strong className="text-teal-700 font-mono text-sm font-bold">
              {results.riasec.hollandCode}
            </strong>
          </div>
        </div>

        {/* Section 2: Executive Summary */}
        <div className="mb-8 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
            01. Executive Psychometric Synthesis
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed">
            The candidate demonstrates an analytical and structured vocational profile (Holland RIASEC:{' '}
            <strong className="font-mono">{results.riasec.hollandCode}</strong>). General cognitive aptitude places in the{' '}
            <strong className="font-mono">{results.cognitive.overallPercentile}th percentile</strong>, signifying calibrated capacity for structured learning, quantitative reasoning, and abstract troubleshooting. Five-Factor personality calibration highlights disciplined goal execution (Conscientiousness:{' '}
            <strong className="font-mono">Sten {results.bigFive.conscientiousness.sten}/10</strong>) and intellectual curiosity (Openness:{' '}
            <strong className="font-mono">Sten {results.bigFive.openness.sten}/10</strong>).
          </p>
        </div>

        {/* Section 3: Five-Factor Personality Breakdown */}
        <div className="mb-8 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
            02. Five-Factor Personality Profile (Costa &amp; McCrae Model)
          </h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-500 bg-slate-100/60">
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium rounded-l-lg`}>Dimension</th>
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium`}>Sten Score (1-10)</th>
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium`}>Percentile Rank</th>
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium rounded-r-lg`}>Norm Classification</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Openness to Experience', results.bigFive.openness],
                ['Conscientiousness', results.bigFive.conscientiousness],
                ['Extraversion', results.bigFive.extraversion],
                ['Agreeableness', results.bigFive.agreeableness],
                ['Emotional Stability', results.bigFive.emotionalStability],
              ].map(([label, metric]: any) => (
                <tr key={label} className="hover:bg-slate-50">
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium text-slate-900`}>{label}</td>
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-mono tabular-nums text-slate-800`}>
                    {metric.sten} / 10
                  </td>
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-mono tabular-nums text-slate-600`}>
                    {metric.percentile}th %tile
                  </td>
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 text-slate-700`}>{metric.level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Section 4: Cognitive Aptitude Battery */}
        <div className="mb-8 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
            03. General Cognitive Aptitude Battery (GCAT)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">Numerical Reasoning</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.numerical.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">Speed: {results.cognitive.numerical.speedIndex}s avg</span>
            </div>
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">Verbal Syllogisms</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.verbal.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">Speed: {results.cognitive.verbal.speedIndex}s avg</span>
            </div>
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">Abstract Patterns</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.abstractPattern.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">
                Speed: {results.cognitive.abstractPattern.speedIndex}s avg
              </span>
            </div>
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">Logical Constraints</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.logicalDeduction.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">
                Speed: {results.cognitive.logicalDeduction.speedIndex}s avg
              </span>
            </div>
          </div>
        </div>

        {/* Emotional Competencies (Module 06) */}
        {results.emotionalCompetencies && (
          <div className="mb-8 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
                03B. Emotional &amp; Social Intelligence Inventory (ESII)
              </h2>
              <span className="text-xs font-mono font-bold text-teal-800">
                {results.emotionalCompetencies.overallPct}% · {results.emotionalCompetencies.band}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">Self-Awareness</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.selfAwareness}%
                </strong>
              </div>
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">Emotion Regulation</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.emotionRegulation}%
                </strong>
              </div>
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">Empathy</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.empathy}%
                </strong>
              </div>
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">Social Deftness</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.socialDeftness}%
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* Section 5: Target Career Alignment */}
        {targetCareer && (
          <div className="mb-8 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
              04. Recommended Occupational Pathway &amp; Labor Intelligence
            </h2>
            <div className="p-5 bg-slate-100/70 rounded-xl text-xs space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-base font-bold text-slate-950">{targetCareer.title}</span>
                <span className="font-mono text-teal-800 font-bold text-sm tabular-nums">
                  {targetCareer.overallMatchScore}% Congruence
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">{targetCareer.jobDescription}</p>
              <div className="pt-2 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 block">Demand Tier:</span>
                  <strong className="text-slate-800">{targetCareer.demandTier}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    Estimated Compensation ({currencyKey.toUpperCase()}):
                  </span>
                  <strong className="text-slate-800 font-mono">
                    {targetCareer.salaryEstimates[currencyKey]} ({targetCareer.salaryEstimates.usd})
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section 6: Longitudinal Educational & Career Success Forecasting */}
        {showForecasts &&
          (() => {
            const forecast =
              results.harmonicForecast ||
              generateHarmonicPredictiveProfile(results, userProfile || undefined);
            return (
              <div className="mb-8 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
                    05. Longitudinal Educational &amp; Career Trajectory Forecast
                  </h2>
                  <span className="text-xs font-mono font-bold text-teal-800">
                    IPQ: {forecast.inherentPotentialQuotient}/100
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs mb-3">
                  <div className="p-3.5 bg-slate-100 rounded-xl">
                    <span className="text-slate-500 block text-[11px]">Inception Momentum</span>
                    <strong className="text-slate-900 font-mono text-sm">
                      {forecast.triadicResonance.inceptionMomentum}%
                    </strong>
                    <span className="text-slate-500 block text-[10px] mt-0.5">Autonomy &amp; Initiation</span>
                  </div>
                  <div className="p-3.5 bg-slate-100 rounded-xl">
                    <span className="text-slate-500 block text-[11px]">Structural Fortitude</span>
                    <strong className="text-slate-900 font-mono text-sm">
                      {forecast.triadicResonance.structuralFortitude}%
                    </strong>
                    <span className="text-slate-500 block text-[10px] mt-0.5">
                      Cognitive Grit &amp; Stability
                    </span>
                  </div>
                  <div className="p-3.5 bg-slate-100 rounded-xl">
                    <span className="text-slate-500 block text-[11px]">Sovereign Mastery</span>
                    <strong className="text-slate-900 font-mono text-sm">
                      {forecast.triadicResonance.sovereignMastery}%
                    </strong>
                    <span className="text-slate-500 block text-[10px] mt-0.5">Strategic Command</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-teal-50/60 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-slate-900">Academic Completion Probability</strong>
                      <span className="font-mono text-teal-800 font-bold">
                        {forecast.educationalForecast.successProbability}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Optimal Learning Modality:{' '}
                      <strong className="text-slate-800">
                        {forecast.educationalForecast.optimalLearningCadence}
                      </strong>
                      . Projected mastery horizon: ~
                      {forecast.educationalForecast.projectedMasteryMonths} months.
                    </p>
                  </div>

                  <div className="p-4 bg-teal-50/60 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-slate-900">5-Year Career Ascent Velocity</strong>
                      <span className="font-mono text-teal-800 font-bold">
                        {forecast.careerForecast.fiveYearAscentProbability}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Cadence:{' '}
                      <strong className="text-slate-800">
                        {forecast.careerForecast.cyclicalTimingPhase}
                      </strong>
                      . Trajectory: {forecast.careerForecast.longitudinalVelocity}.
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* Section 7: Governance & Disclaimers */}
        <div className="p-5 bg-slate-100 rounded-xl text-[11px] text-slate-600 leading-relaxed">
          <strong className="text-slate-900 block mb-1">
            Psychometric Governance &amp; Statutory Disclaimers:
          </strong>
          This report translates psychometric assessment evidence into career guidance and development planning. It does NOT constitute a clinical psychological or psychiatric diagnosis. Under South Africa’s Employment Equity Act &amp; POPIA, Kenya’s Data Protection Act, and Nigeria’s NDPA, psychometric assessments must not be utilized as the sole deterministic basis for employment selection, student exclusion, or adverse educational determinations.
        </div>
      </div>
    </div>
  );
};
