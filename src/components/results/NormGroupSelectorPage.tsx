/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Interactive Psychometric Norm-Group Benchmark & Sten Gaussian Curve Webpage
 * Allows candidates and psychometricians to inspect standardized Sten score distributions across demographic cohorts.
 */

import React, { useState, useEffect } from 'react';
import { AssessmentResultRecord } from '../../types';

interface NormGroupSelectorPageProps {
  results: AssessmentResultRecord | null;
  defaultNormGroupId?: string;
  onSetDefaultNormGroup?: (normId: string) => void;
  onBack: () => void;
  onStartAssessment?: () => void;
}

interface NormGroup {
  id: string;
  name: string;
  cohortSize: string;
  demographic: string;
  regionalScope: string;
  meanRaw: number;
  sdRaw: number;
  description: string;
}

const NORM_GROUPS: NormGroup[] = [
  {
    id: 'norm_tertiary_all',
    name: 'Tertiary Graduate Reference Norm',
    cohortSize: 'Live Cohort',
    demographic: 'Tertiary Degree Holders & Finalists (Ages 20–28)',
    regionalScope: 'Multi-Country Tertiary Baseline',
    meanRaw: 5.5,
    sdRaw: 2.0,
    description:
      'Standard tertiary baseline reflecting cross-faculty graduates in business, science, arts, and engineering.',
  },
  {
    id: 'norm_tvet_applied',
    name: 'Technical & TVET Applied Vocational Norm',
    cohortSize: 'Live Cohort',
    demographic: 'Polytechnic & TVET Diploma Holders (Ages 18–26)',
    regionalScope: 'Technical Colleges & Apprenticeship Institutes',
    meanRaw: 5.2,
    sdRaw: 2.1,
    description:
      'Calibrated for candidates pursuing hands-on mechatronics, renewable energy installations, industrial automation, and logistics.',
  },
  {
    id: 'norm_stem_honors',
    name: 'STEM Honors & Advanced Computing Norm',
    cohortSize: 'Live Cohort',
    demographic: 'Computer Science, Data Science, Electrical Eng & Physics Cohorts',
    regionalScope: 'Accredited Research & Engineering Programs',
    meanRaw: 6.2,
    sdRaw: 1.8,
    description:
      'High-discrimination baseline for technical roles demanding advanced algorithmic reasoning and complex abstractions.',
  },
  {
    id: 'norm_executive_leadership',
    name: 'Executive & Institutional Leadership Norm',
    cohortSize: 'Live Cohort',
    demographic: 'Senior Managers, Directors & Civil Service Leaders (Ages 32+)',
    regionalScope: 'Enterprise Corporates, Banks & Public Ministries',
    meanRaw: 5.9,
    sdRaw: 1.9,
    description:
      'Calibrated for strategic ambiguity tolerance, multi-stakeholder negotiation, and high-pressure operational accountability.',
  },
  {
    id: 'norm_secondary',
    name: 'Senior Secondary & Pre-University Youth (16–19)',
    cohortSize: 'Live Cohort',
    demographic: 'High School Finalists & University Entrants (Ages 16–19)',
    regionalScope: 'Secondary & Sixth-Form Foundations',
    meanRaw: 4.9,
    sdRaw: 2.1,
    description:
      'Developmental career orientation baseline calibrated for degree and TVET pathway discovery prior to tertiary specialization.',
  },
  {
    id: 'norm_public_sector',
    name: 'Public Administration & Policy Professionals',
    cohortSize: 'Live Cohort',
    demographic: 'Civil Service, Regulation & Municipal Policy Specialists',
    regionalScope: 'Ministries, Public Agencies & Statutory Bodies',
    meanRaw: 5.7,
    sdRaw: 1.9,
    description:
      'Calibrated for institutional governance, policy formulation, ethical stewardship, and public programme coordination.',
  },
];

export const NormGroupSelectorPage: React.FC<NormGroupSelectorPageProps> = ({
  results,
  defaultNormGroupId = 'norm_tertiary_all',
  onSetDefaultNormGroup,
  onBack,
  onStartAssessment,
}) => {
  const [activeNormId, setActiveNormId] = useState<string>(defaultNormGroupId);
  const [selectedTrait, setSelectedTrait] = useState<string>('conscientiousness');

  useEffect(() => {
    if (defaultNormGroupId) {
      setActiveNormId(defaultNormGroupId);
    }
  }, [defaultNormGroupId]);

  if (!results) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg bg-slate-900 text-slate-100 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <h1 className="text-xl font-bold text-white">No Assessment Results Available</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Complete the psychometric assessment battery first to benchmark your standardized Sten scores against normative cohorts.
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

  const currentNorm = NORM_GROUPS.find((n) => n.id === activeNormId) || NORM_GROUPS[0];
  const isDefault = activeNormId === defaultNormGroupId;

  const traitObj = (results.bigFive as any)?.[selectedTrait];
  const baseSten =
    typeof traitObj?.sten === 'number'
      ? traitObj.sten
      : typeof traitObj === 'number'
      ? traitObj
      : 5.5;
  const adjustment = (5.5 - currentNorm.meanRaw) * 0.7;
  const calibratedSten = Math.min(10, Math.max(1, Math.round((baseSten + adjustment) * 10) / 10));

  const generateBellCurvePoints = () => {
    const points: string[] = [];
    const width = 500;
    const height = 180;
    const mean = width / 2;
    const stdDev = width / 6;

    for (let x = 0; x <= width; x += 5) {
      const exponent = -Math.pow(x - mean, 2) / (2 * Math.pow(stdDev, 2));
      const y = height - height * 0.85 * Math.exp(exponent) - 15;
      points.push(`${x},${y}`);
    }
    return points.join(' ');
  };

  const candidateX = 30 + ((calibratedSten - 1) / 9) * 440;
  const candidateMean = 250;
  const candidateStdDev = 500 / 6;
  const candidateExponent =
    -Math.pow(candidateX - candidateMean, 2) / (2 * Math.pow(candidateStdDev, 2));
  const candidateY = 180 - 180 * 0.85 * Math.exp(candidateExponent) - 15;

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 text-left">
      {/* Page Header */}
      <div className="bg-slate-900/70 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
            <button
              type="button"
              onClick={onBack}
              className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
            >
              ← Back to Dossier
            </button>
            <span aria-hidden="true">/</span>
            <span>Psychometric Standardization Engine</span>
            <span aria-hidden="true">·</span>
            <span>Classical Test Theory (CTT) &amp; IRT Calibration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Normative Reference Groups &amp; Sten Gaussian Curve
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {onSetDefaultNormGroup && (
            <button
              type="button"
              onClick={() => onSetDefaultNormGroup(activeNormId)}
              disabled={isDefault}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                isDefault
                  ? 'bg-teal-950/70 text-teal-300 cursor-default'
                  : 'bg-slate-800 hover:bg-slate-750 text-white'
              }`}
            >
              {isDefault ? '✓ Default Platform Cohort' : 'Set as Default Platform Cohort'}
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
          >
            Done &amp; Return
          </button>
        </div>
      </div>

      {/* Norm Group Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {NORM_GROUPS.map((norm) => {
          const isSelected = activeNormId === norm.id;
          return (
            <button
              type="button"
              key={norm.id}
              onClick={() => setActiveNormId(norm.id)}
              className={`p-4 rounded-2xl text-left transition-all ${
                isSelected
                  ? 'bg-teal-950/80 ring-1 ring-teal-400 text-white shadow-md'
                  : 'bg-slate-900 hover:bg-slate-850 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono text-teal-400 font-bold">{norm.cohortSize}</span>
                {isSelected && <span className="text-[10px] text-teal-300 font-mono">ACTIVE</span>}
              </div>
              <strong className="text-sm font-bold block text-white leading-tight">{norm.name}</strong>
              <span className="text-[11px] text-slate-400 block mt-1.5 line-clamp-2">
                {norm.demographic}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Norm Details */}
      <div className="p-6 bg-slate-900 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div>
          <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block mb-1">
            ACTIVE REFERENCE COHORT
          </span>
          <strong className="text-white text-base block">{currentNorm.name}</strong>
          <p className="text-slate-300 mt-1 max-w-2xl text-xs leading-relaxed">
            {currentNorm.description}
          </p>
        </div>
        <div className="flex items-center gap-6 text-right shrink-0 bg-slate-950/70 p-4 rounded-xl">
          <div>
            <span className="text-[10px] text-slate-500 font-mono block">SAMPLE SCOPE</span>
            <span className="text-white font-mono text-xs font-bold">{currentNorm.regionalScope}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-mono block">CALIBRATION</span>
            <span className="text-teal-400 font-mono text-xs font-bold">
              μ={currentNorm.meanRaw}, σ={currentNorm.sdRaw}
            </span>
          </div>
        </div>
      </div>

      {/* Trait Selector */}
      <div className="bg-slate-900 p-6 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono text-slate-400 uppercase font-bold">
            Select Trait or Cognitive Dimension
          </span>
          <span className="text-xs text-teal-400 font-mono font-bold">
            Calibrated Sten: {calibratedSten} / 10
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'conscientiousness', label: 'Conscientiousness (Disciplined Execution)' },
            { id: 'openness', label: 'Openness to Experience (Cognitive Flexibility)' },
            { id: 'extraversion', label: 'Extraversion (Assertiveness & Energy)' },
            { id: 'agreeableness', label: 'Agreeableness (Empathetic Collaboration)' },
            { id: 'emotionalStability', label: 'Emotional Stability (Stress Resilience)' },
          ].map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => setSelectedTrait(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                selectedTrait === t.id
                  ? 'bg-teal-400 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Visual Gaussian Normal Bell Curve */}
        <div className="p-6 bg-slate-950 rounded-2xl space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sten Normal Distribution Curve (Mean = 5.5, SD = 2.0)</span>
            <span className="font-mono text-teal-400">
              Candidate Position: Top {Math.round((1 - (calibratedSten / 10) * 0.9) * 100)}% of Cohort
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 500 200" className="w-full h-56 select-none">
              <line x1="0" y1="180" x2="500" y2="180" stroke="#334155" strokeWidth="2" />
              <polygon
                points={`0,180 ${generateBellCurvePoints()} 500,180`}
                fill="url(#tealGradientPage)"
                opacity="0.25"
              />
              <polyline points={generateBellCurvePoints()} fill="none" stroke="#2dd4bf" strokeWidth="2.5" />
              <line
                x1={candidateX}
                y1={candidateY}
                x2={candidateX}
                y2="180"
                stroke="#38bdf8"
                strokeWidth="2"
                strokeDasharray="4 2"
              />
              <circle cx={candidateX} cy={candidateY} r="6" fill="#38bdf8" />
              <text
                x={candidateX}
                y={Math.max(25, candidateY - 12)}
                fill="#38bdf8"
                fontSize="11"
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
              >
                Sten {calibratedSten}
              </text>

              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => {
                const xPos = 30 + ((s - 1) / 9) * 440;
                return (
                  <g key={s}>
                    <line x1={xPos} y1="180" x2={xPos} y2="186" stroke="#475569" strokeWidth="1.5" />
                    <text
                      x={xPos}
                      y="196"
                      fill="#94a3b8"
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {s}
                    </text>
                  </g>
                );
              })}

              <defs>
                <linearGradient id="tealGradientPage" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.0" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 text-center font-mono text-[10px] text-slate-400 pt-2">
            <div>Sten 1<br /><span className="text-slate-600">Bottom 2%</span></div>
            <div>Sten 2<br /><span className="text-slate-600">Top 96%</span></div>
            <div>Sten 3<br /><span className="text-slate-600">Top 89%</span></div>
            <div>Sten 4<br /><span className="text-slate-600">Top 77%</span></div>
            <div>Sten 5<br /><span className="text-slate-600">Top 60%</span></div>
            <div>Sten 6<br /><span className="text-slate-600">Top 40%</span></div>
            <div>Sten 7<br /><span className="text-slate-600">Top 23%</span></div>
            <div>Sten 8<br /><span className="text-teal-400 font-bold">Top 11%</span></div>
            <div>Sten 9<br /><span className="text-teal-300 font-bold">Top 4%</span></div>
            <div>Sten 10<br /><span className="text-emerald-400 font-bold">Top 1%</span></div>
          </div>
        </div>
      </div>

      {/* Footer note */}
      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 font-mono">
        <span>International Test Commission (ITC) Guidelines for Standardizing Psychological Tests</span>
        <button
          type="button"
          onClick={onBack}
          className="text-teal-400 hover:text-teal-300 transition-colors mt-2 sm:mt-0 font-semibold"
        >
          Return to Psychometric Dossier →
        </button>
      </div>
    </div>
  );
};
