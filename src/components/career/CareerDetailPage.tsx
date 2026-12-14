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
import { useI18n } from '../../services/i18nContext';

interface CareerDetailPageProps {
  career: CareerMatch | null;
  onBack: () => void;
  results: AssessmentResultRecord | null;
  userProfile?: UserProfile | null;
  preferredCurrency?: PreferredCurrency;
  onAddToRoadmap?: (career: CareerMatch) => void;
  onPracticeInterview?: (career: CareerMatch) => void;
  onSaveAiMilestones?: (career: CareerMatch, milestones: RoadmapMilestone[]) => void;
}

export const CareerDetailPage: React.FC<CareerDetailPageProps> = ({
  career,
  onBack,
  results,
  userProfile,
  preferredCurrency = 'USD',
  onAddToRoadmap,
  onPracticeInterview,
  onSaveAiMilestones,
}) => {
  const { language, tr } = useI18n();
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
          <h1 className="text-xl font-bold text-white">
            {tr('No Occupation Selected', 'Aucun métier sélectionné', 'Nenhuma Ocupação Selecionada')}
          </h1>
          <p className="text-xs text-slate-400">
            {tr(
              'Select an occupation from the Occupational Matching Engine to inspect full psychometric fit and compensation details.',
              'Sélectionnez un métier dans le moteur de correspondance pour inspecter l’adéquation psychométrique et la rémunération.',
              'Selecione uma ocupação no Motor de Correspondência Ocupacional para consultar a adequação psicométrica e os detalhes salariais.'
            )}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            {tr('← Back to Occupational Matches', '← Retour aux correspondances', '← Voltar às Correspondências')}
          </button>
        </div>
      </div>
    );
  }

  const handleGenerateAiIntelligence = async () => {
    if (!results) {
      setAiError(
        tr(
          'Complete an assessment first to generate a personalized psychometric career fit evaluation.',
          'Complétez d’abord une évaluation pour générer une analyse personnalisée d’adéquation.',
          'Conclua primeiro uma avaliação para gerar uma análise personalizada de adequação profissional.'
        )
      );
      return;
    }
    setLoadingAi(true);
    setAiError(null);
    try {
      const targetLang = language === 'fr' || language === 'pt' ? language : 'en';
      const data = await fetchAiCareerIntelligence(career.title, results, userProfile || undefined, targetLang);
      setAiAnalysis(data);
    } catch (err: any) {
      setAiAnalysis(null);
      setAiError(
        err?.message ||
          tr(
            'Live career fit evaluation is currently unavailable. Please try again later.',
            'L’évaluation en direct de l’adéquation professionnelle est temporairement indisponible. Réessayez plus tard.',
            'A avaliação em direto da adequação profissional está indisponível de momento. Tente novamente mais tarde.'
          )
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
              {tr('← Back to Matches', '← Retour aux correspondances', '← Voltar às Correspondências')}
            </button>
            <span aria-hidden="true">/</span>
            <span>{tr('ISCO-08 Code:', 'Code CITP-08 :', 'Código CIUO-08:')} {career.iscoCode}</span>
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
            <span className="text-[11px] text-slate-400 block">
              {tr('Overall Congruence', 'Congruence globale', 'Congruência Global')}
            </span>
          </div>
          {onPracticeInterview && (
            <button
              type="button"
              onClick={() => onPracticeInterview(career)}
              className="px-4 py-3 text-xs font-semibold text-teal-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('Practice Mock Interview', 'Entretien Simulé IA', 'Entrevista Simulada')}
            </button>
          )}
          {onAddToRoadmap && (
            <button
              type="button"
              onClick={() => onAddToRoadmap(career)}
              className="px-5 py-3 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('Set as Primary Direction →', 'Définir comme direction principale →', 'Definir como Direção Principal →')}
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-white mb-2">
              {tr('Occupational Scope', 'Périmètre professionnel', 'Âmbito Ocupacional')}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">{career.jobDescription}</p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl text-xs space-y-1">
            <span className="font-semibold text-slate-200 block">
              {tr('Psychometric Evidence Fit', 'Preuves d’adéquation psychométrique', 'Evidência Psicométrica de Adequação')}
              {userProfile?.fullName
                ? tr(` for ${userProfile.fullName}`, ` pour ${userProfile.fullName}`, ` para ${userProfile.fullName}`)
                : ''}
              :
            </span>
            <p className="text-slate-400 leading-relaxed">{career.psychometricEvidenceExplanation}</p>
          </div>

          {career.predictiveForecast && (career.predictiveForecast.aiAugmentationFitPct !== undefined || career.predictiveForecast.automationResiliencePct !== undefined) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-950/70 rounded-xl text-xs">
              <div>
                <span className="text-slate-400 block">
                  {tr('AI Augmentation Multiplier Fit', 'Adéquation Multiplicateur IA', 'Ajuste de Multiplicador IA')}
                </span>
                <strong className="text-teal-400 font-mono text-base tabular-nums">
                  {career.predictiveForecast.aiAugmentationFitPct ?? 75}%
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block">
                  {tr('Automation Resilience Index', 'Indice de Résilience Automatisation', 'Índice de Resiliência à Automação')}
                </span>
                <strong className="text-cyan-300 font-mono text-base tabular-nums">
                  {career.predictiveForecast.automationResiliencePct ?? 78}%
                </strong>
              </div>
              {career.predictiveForecast.aiShiftOutlook && (
                <p className="sm:col-span-2 text-[11px] text-slate-300 leading-relaxed pt-1">
                  {career.predictiveForecast.aiShiftOutlook}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Compensation & Currency */}
        <div className="bg-slate-900 p-6 sm:p-8 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 block mb-2">
              {tr('Labor Market Compensation', 'Rémunération sur le marché', 'Remuneração de Mercado')}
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
              {tr(
                'Calibrated to local enterprise & multinational wage indices.',
                'Calibré sur les indices salariaux locaux et internationaux.',
                'Calibrado pelos índices salariais empresariais locais e multinacionais.'
              )}
            </span>
          </div>

          <div className="mt-6 pt-4 text-xs text-slate-400 bg-slate-950/50 p-3.5 rounded-xl">
            {tr('Career Path:', 'Trajectoire professionnelle :', 'Percurso de Carreira:')}{' '}
            <strong className="text-slate-200 block mt-0.5">{career.growthPathway}</strong>
          </div>
        </div>
      </div>

      {/* Responsibilities & Technical Competencies */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
            {tr('Core Responsibilities', 'Responsabilités clés', 'Responsabilidades Principais')}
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
            {tr('Essential Technical Competencies', 'Compétences techniques essentielles', 'Competências Técnicas Essenciais')}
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
                {tr('Accredited Academic Programs', 'Programmes académiques accrédités', 'Programas Académicos Acreditados')}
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
                {tr('Accredited Global Certifications', 'Certifications internationales accréditées', 'Certificações Globais Acreditadas')}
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

      {/* Career Intelligence Deep-Dive Section */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              {tr('Career Fit & Pathway Evaluation', 'Évaluation d’adéquation et de parcours', 'Avaliação de Adequação e Percurso')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Synthesizes your Holland RIASEC code, cognitive scores, and live economic trends.',
                'Synthétise votre code Holland RIASEC, vos scores cognitifs et les tendances économiques actuelles.',
                'Sintetiza o seu código Holland RIASEC, pontuações cognitivas e tendências económicas atuais.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateAiIntelligence}
            disabled={loadingAi}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:bg-slate-700 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loadingAi
              ? tr('Synthesizing Psychometric Fit...', 'Synthèse psychométrique en cours...', 'A sintetizar adequação psicométrica...')
              : tr('Run Deep Fit Analysis', 'Lancer l’analyse approfondie', 'Executar Análise Profunda')}
          </button>
        </div>

        {aiError && (
          <div className="bg-rose-950/50 text-rose-200 p-4 rounded-xl text-xs">{aiError}</div>
        )}

        {aiAnalysis && (
          <div className="bg-slate-950/80 p-5 rounded-xl space-y-4 text-xs">
            <div>
              <span className="text-slate-400 font-medium block mb-1">
                {tr('Traceable Evidence Fit:', 'Adéquation fondée sur les preuves :', 'Adequação Baseada em Evidências:')}
              </span>
              <p className="text-slate-200 leading-relaxed">{aiAnalysis.traceableFitExplanation}</p>
            </div>

            {(aiAnalysis.africanMarketOutlook || aiAnalysis.actionableRoadmap?.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {aiAnalysis.africanMarketOutlook && (
                  <div className="space-y-2">
                    <span className="text-slate-400 font-medium block">
                      {tr('Global & African Market Drivers:', 'Moteurs du Marché Mondial & Africain :', 'Fatores do Mercado Global e Africano:')}
                    </span>
                    <p className="text-slate-300 leading-relaxed">{aiAnalysis.africanMarketOutlook.economicDrivers}</p>
                    {aiAnalysis.africanMarketOutlook.youthEmploymentStrategy && (
                      <p className="text-teal-300/90 leading-relaxed">
                        <strong className="text-teal-300">
                          {tr('Youth Employment Strategy:', 'Stratégie Emploi Jeunes :', 'Estratégia de Emprego Jovem:')}{' '}
                        </strong>
                        {aiAnalysis.africanMarketOutlook.youthEmploymentStrategy}
                      </p>
                    )}
                    {aiAnalysis.africanMarketOutlook.topHubs?.length > 0 && (
                      <span className="text-slate-400 mt-1 block">
                        {tr('Key Hubs:', 'Pôles clés :', 'Polos Principais:')} {aiAnalysis.africanMarketOutlook.topHubs.join(', ')}
                      </span>
                    )}
                  </div>
                )}

                {aiAnalysis.actionableRoadmap?.[0]?.milestone && (
                  <div className="space-y-2">
                    <span className="text-slate-400 font-medium block">
                      {tr('Recommended Actionable Milestones:', 'Jalons d’action recommandés :', 'Marcos de Ação Recomendados:')}
                    </span>
                    <ul className="space-y-1 text-slate-300">
                      {aiAnalysis.actionableRoadmap.slice(0, 3).map((item: any, idx: number) => (
                        <li key={idx}>
                          <strong className="text-teal-300">{item.phase || tr('Phase', 'Phase', 'Fase')}:</strong> {item.milestone}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {aiAnalysis.aiIndustrialImpact && (
              <div className="p-4 bg-slate-900/75 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-teal-300 font-semibold uppercase tracking-wider text-[11px]">
                    {tr('AI Industrial Transition & Resilience Outlook', 'Transition Industrielle IA & Résilience', 'Transição Industrial por IA e Resiliência')}
                  </span>
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-cyan-300">
                      {tr('Augmentation Fit:', 'Ajustement IA :', 'Ajuste IA:')} {aiAnalysis.aiIndustrialImpact.augmentationFitPct}%
                    </span>
                    <span className="text-amber-300">
                      {aiAnalysis.aiIndustrialImpact.automationResilienceRating}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-300 leading-relaxed">
                  <div>
                    <strong className="text-white block mb-0.5">
                      {tr('Human-AI Advantage:', 'Avantage Humain-IA :', 'Vantagem Humano-IA:')}
                    </strong>
                    {aiAnalysis.aiIndustrialImpact.humanAiEdge}
                  </div>
                  <div>
                    <strong className="text-white block mb-0.5">
                      {tr('2026–2030 Role Evolution:', 'Évolution du Métier 2026–2030 :', 'Evolução da Função 2026–2030:')}
                    </strong>
                    {aiAnalysis.aiIndustrialImpact.roleTransformationOutlook}
                  </div>
                </div>
                {aiAnalysis.aiIndustrialImpact.displacementMitigation && (
                  <p className="text-slate-400">
                    <strong className="text-slate-200">
                      {tr('Displacement Mitigation:', 'Atténuation du Risque :', 'Mitigação de Substituição:')}{' '}
                    </strong>
                    {aiAnalysis.aiIndustrialImpact.displacementMitigation}
                  </p>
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
                        title: item.milestone || tr(`Strategic Milestone ${idx + 1}`, `Jalon stratégique ${idx + 1}`, `Marco Estratégico ${idx + 1}`),
                        description:
                          item.focus ||
                          aiAnalysis.traceableFitExplanation ||
                          tr('Recommended occupational development milestone.', 'Jalon de développement professionnel recommandé.', 'Marco recomendado de desenvolvimento ocupacional.'),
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
                    ? tr('✓ Milestones Added to Your Roadmap', '✓ Jalons ajoutés à votre feuille de route', '✓ Marcos Adicionados ao Seu Roteiro')
                    : tr('Save Recommended Milestones to My Roadmap →', 'Enregistrer ces jalons dans ma feuille de route →', 'Guardar Marcos Recomendados no Meu Roteiro →')}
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
          {tr('← Return to Matches', '← Retour aux correspondances', '← Voltar às Correspondências')}
        </button>
        {onAddToRoadmap && (
          <button
            type="button"
            onClick={() => onAddToRoadmap(career)}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            {tr('Set as Primary Career Direction', 'Définir comme orientation principale', 'Definir como Direção Profissional Principal')}
          </button>
        )}
      </div>
    </div>
  );
};
