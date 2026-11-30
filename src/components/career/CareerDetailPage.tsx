/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Career Detail & Deep Intelligence Webpage
 * Full occupational profile with multi-currency salaries, academic hubs, global certs, and explainable AI insights.
 */

import React, { useState, useEffect } from 'react';
import {
  CareerMatch,
  AssessmentResultRecord,
  UserProfile,
  PreferredCurrency,
  RoadmapMilestone,
} from '../../types';
import { fetchAiCareerIntelligence } from '../../services/recommendationEngine';

interface CareerDetailPageProps {
  career: CareerMatch | null;
  onBack: () => void;
  results: AssessmentResultRecord | null;
  userProfile?: UserProfile | null;
  preferredCurrency?: PreferredCurrency;
  onAddToRoadmap?: (career: CareerMatch) => void;
  onSaveAiMilestones?: (career: CareerMatch, milestones: RoadmapMilestone[]) => void;
}

export const CareerDetailPage: React.FC<CareerDetailPageProps> = ({
  career,
  onBack,
  results,
  userProfile,
  preferredCurrency = 'USD',
  onAddToRoadmap,
  onSaveAiMilestones,
}) => {
  const [currency, setCurrency] = useState<'usd' | 'zar' | 'kes' | 'ngn'>(
    preferredCurrency.toLowerCase() as 'usd' | 'zar' | 'kes' | 'ngn'
  );
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiMilestonesSaved, setAiMilestonesSaved] = useState(false);

  useEffect(() => {
    setCurrency(preferredCurrency.toLowerCase() as 'usd' | 'zar' | 'kes' | 'ngn');
  }, [preferredCurrency]);

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
    setAiMilestonesSaved(false);
  }, [career?.id]);

  if (!career) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg bg-slate-900 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <h1 className="text-xl font-bold text-white">No Occupation Selected</h1>
          <p className="text-xs text-slate-400">
            Select an occupation from the Occupational Matching Engine to inspect full psychometric fit and compensation details.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            ← Back to Occupational Matches
          </button>
        </div>
      </div>
    );
  }

  const handleGenerateAiIntelligence = async () => {
    if (!results) {
      setAiError('Complete an assessment first so AI intelligence can evaluate your psychometric scores.');
      return;
    }
    setLoadingAi(true);
    setAiError(null);
    try {
      const data = await fetchAiCareerIntelligence(career.title, results, userProfile || undefined);
      setAiAnalysis(data);
    } catch (err: any) {
      setAiAnalysis(null);
      setAiError(
        err?.message || 'Live AI analysis is currently unavailable. Please configure the Gemini API key on the server.'
      );
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 text-left">
      {/* Header */}
      <div className="bg-slate-900/70 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
            <button
              type="button"
              onClick={onBack}
              className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
            >
              ← Back to Matches
            </button>
            <span aria-hidden="true">/</span>
            <span>ISCO-08 Code: {career.iscoCode}</span>
            <span aria-hidden="true">·</span>
            <span>{career.industry}</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-400 font-medium">{career.demandTier}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {career.title}
          </h1>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right bg-slate-950/70 px-4 py-2.5 rounded-xl">
            <span className="text-2xl font-bold text-teal-400 font-mono tabular-nums">
              {career.overallMatchScore}%
            </span>
            <span className="text-[11px] text-slate-400 block">Overall Congruence</span>
          </div>
          {onAddToRoadmap && (
            <button
              type="button"
              onClick={() => onAddToRoadmap(career)}
              className="px-5 py-3 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
            >
              Set as Primary Direction →
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-white mb-2">Occupational Scope</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{career.jobDescription}</p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl text-xs space-y-1">
            <span className="font-semibold text-slate-200 block">
              Psychometric Evidence Fit{userProfile?.fullName ? ` for ${userProfile.fullName}` : ''}:
            </span>
            <p className="text-slate-400 leading-relaxed">{career.psychometricEvidenceExplanation}</p>
          </div>
        </div>

        {/* Compensation & Currency */}
        <div className="bg-slate-900 p-6 sm:p-8 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 block mb-2">
              Labor Market Compensation
            </span>
            <div className="flex items-center gap-1 mb-3">
              {(['usd', 'zar', 'kes', 'ngn'] as const).map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={`px-2.5 py-1 text-xs uppercase font-mono rounded transition-colors ${
                    currency === c
                      ? 'bg-teal-400 text-slate-950 font-semibold'
                      : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="text-xl font-bold text-white font-mono tabular-nums">
              {career.salaryEstimates[currency]}
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              Calibrated to local enterprise &amp; multinational wage indices.
            </span>
          </div>

          <div className="mt-6 pt-4 text-xs text-slate-400 bg-slate-950/50 p-3.5 rounded-xl">
            Career Path: <strong className="text-slate-200 block mt-0.5">{career.growthPathway}</strong>
          </div>
        </div>
      </div>

      {/* Responsibilities & Technical Competencies */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
            Core Responsibilities
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            {career.keyResponsibilities.map((resp, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-teal-400">·</span>
                <span>{resp}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
            Essential Technical Competencies
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            {career.essentialSkills.map((sk, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-cyan-400">·</span>
                <span>{sk}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Accredited Academic Programs & Global Certifications */}
      {(career.africanAcademicHubs?.length > 0 || career.globalCertifications?.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {career.africanAcademicHubs?.length > 0 && (
            <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                Accredited Academic Programs
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {career.africanAcademicHubs.map((hub, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="text-slate-500 font-mono">0{idx + 1}.</span>
                    <span>{hub}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {career.globalCertifications?.length > 0 && (
            <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                Accredited Global Certifications
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {career.globalCertifications.map((cert, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="text-slate-500 font-mono">✓</span>
                    <span>{cert}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* AI Career Intelligence Deep-Dive Section */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Explainable AI Career Intelligence Evaluation
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Synthesizes your Holland RIASEC code, cognitive scores, and live economic trends.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateAiIntelligence}
            disabled={loadingAi}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:bg-slate-700 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loadingAi ? 'Synthesizing Psychometric Fit...' : 'Run Deep AI Analysis'}
          </button>
        </div>

        {aiError && (
          <div className="bg-rose-950/50 text-rose-200 p-4 rounded-xl text-xs">{aiError}</div>
        )}

        {aiAnalysis && (
          <div className="bg-slate-950/80 p-5 rounded-xl space-y-4 text-xs">
            <div>
              <span className="text-slate-400 font-medium block mb-1">Traceable Evidence Fit:</span>
              <p className="text-slate-200 leading-relaxed">{aiAnalysis.traceableFitExplanation}</p>
            </div>

            {(aiAnalysis.africanMarketOutlook || aiAnalysis.actionableRoadmap?.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {aiAnalysis.africanMarketOutlook && (
                  <div>
                    <span className="text-slate-400 font-medium block mb-1">Market Drivers:</span>
                    <p className="text-slate-300">{aiAnalysis.africanMarketOutlook.economicDrivers}</p>
                    {aiAnalysis.africanMarketOutlook.topHubs?.length > 0 && (
                      <span className="text-slate-500 mt-1 block">
                        Key Hubs: {aiAnalysis.africanMarketOutlook.topHubs.join(', ')}
                      </span>
                    )}
                  </div>
                )}

                {aiAnalysis.actionableRoadmap?.[0]?.milestone && (
                  <div className="space-y-2">
                    <span className="text-slate-400 font-medium block">
                      Recommended Actionable Milestones:
                    </span>
                    <ul className="space-y-1 text-slate-300">
                      {aiAnalysis.actionableRoadmap.slice(0, 3).map((item: any, idx: number) => (
                        <li key={idx}>
                          <strong className="text-teal-300">{item.phase || 'Phase'}:</strong> {item.milestone}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {onSaveAiMilestones && aiAnalysis.actionableRoadmap?.length > 0 && (
              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const converted: RoadmapMilestone[] = aiAnalysis.actionableRoadmap.map(
                      (item: any, idx: number) => ({
                        id: `ai_${career.id}_${Date.now()}_${idx}`,
                        phase:
                          idx === 0
                            ? '0-3 Months (Immediate Skills)'
                            : idx === 1
                            ? '3-12 Months (Accreditation)'
                            : '1-2 Years (Practical Mastery)',
                        title: item.milestone || `AI Strategic Milestone ${idx + 1}`,
                        description:
                          item.focus ||
                          aiAnalysis.traceableFitExplanation ||
                          'AI-generated occupational development milestone.',
                        category: 'Skill Acquisition',
                        completed: false,
                      })
                    );
                    onSaveAiMilestones(career, converted);
                    setAiMilestonesSaved(true);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors"
                >
                  {aiMilestonesSaved
                    ? '✓ Milestones Added to Your Roadmap'
                    : 'Save Recommended Milestones to My Roadmap →'}
                </button>
              </div>
            )}

            {aiAnalysis.disclaimer && (
              <div className="text-slate-500 italic text-[11px] pt-2">{aiAnalysis.disclaimer}</div>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
        >
          ← Return to Matches
        </button>
        {onAddToRoadmap && (
          <button
            type="button"
            onClick={() => onAddToRoadmap(career)}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            Set as Primary Career Direction
          </button>
        )}
      </div>
    </div>
  );
};
