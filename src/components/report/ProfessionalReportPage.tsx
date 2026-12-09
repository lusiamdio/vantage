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
import { useI18n } from '../../services/i18nContext';
import { VantageLogo } from '../common/VantageLogo';

interface ProfessionalReportPageProps {
  onBack: () => void;
  onStartAssessment?: () => void;
  onEditProfile?: () => void;
  results: AssessmentResultRecord | null;
  targetCareer: CareerMatch | null;
  userProfile?: UserProfile | null;
  settings?: UserPlatformSettings;
}

export const ProfessionalReportPage: React.FC<ProfessionalReportPageProps> = ({
  onBack,
  onStartAssessment,
  onEditProfile,
  results,
  targetCareer,
  userProfile,
  settings,
}) => {
  const { tr } = useI18n();

  const NORM_LABELS: Record<string, string> = {
    norm_tertiary_all: tr('Tertiary Graduate Reference Norm', 'Norme des diplômés du supérieur', 'Norma de Licenciados do Superior'),
    norm_tvet_applied: tr('Technical & TVET Applied Vocational Norm', 'Norme technique & EFTP appliquée', 'Norma Técnica e EFTP Aplicada'),
    norm_stem_honors: tr('STEM Honors & Advanced Computing Norm', 'Norme STEM avancée & informatique', 'Norma STEM Avançada e Computação'),
    norm_executive_leadership: tr('Executive & Institutional Leadership Norm', 'Norme de leadership exécutif', 'Norma de Liderança Executiva'),
    norm_secondary: tr('Senior Secondary & Pre-University Youth (16–19)', 'Secondaire & pré-universitaire (16–19)', 'Ensino Secundário e Pré-Universitário (16–19)'),
    norm_public_sector: tr('Public Administration & Policy Professionals', 'Administration publique & politiques', 'Administração Pública e Políticas'),
  };

  if (!results) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg bg-slate-900 text-slate-100 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <h1 className="text-xl font-bold text-white">
            {tr('No Assessment Results Available', 'Aucun résultat d’évaluation disponible', 'Nenhum Resultado de Avaliação Disponível')}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            {tr(
              'Complete the psychometric assessment battery first to generate your printable executive report.',
              'Complétez d’abord la batterie psychométrique pour générer votre rapport exécutif imprimable.',
              'Conclua primeiro a bateria de avaliação psicométrica para gerar o seu relatório executivo imprimível.'
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
            >
              {tr('← Back', '← Retour', '← Voltar')}
            </button>
            {onStartAssessment && (
              <button
                type="button"
                onClick={onStartAssessment}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
              >
                {tr('Launch Assessment Battery →', 'Lancer l’évaluation →', 'Iniciar Bateria de Avaliação →')}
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
    tr('Tertiary Graduate Reference Norm', 'Norme des diplômés du supérieur', 'Norma de Licenciados do Superior');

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
            {tr('← Back', '← Retour', '← Voltar')}
          </button>
          <span aria-hidden="true">/</span>
          <span>{tr('Executive Psychometric Report', 'Rapport psychométrique exécutif', 'Relatório Psicométrico Executivo')}</span>
        </div>

        <div className="flex items-center gap-3">
          {onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white bg-slate-900 rounded-xl transition-colors"
            >
              {tr('Edit Candidate Profile', 'Modifier le profil', 'Editar Perfil do Candidato')}
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
          >
            {tr('Print / Save as PDF', 'Imprimer / Enregistrer en PDF', 'Imprimir / Guardar como PDF')}
          </button>
        </div>
      </div>

      {/* Printable Report Document Sheet */}
      <div className="w-full max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-2xl p-6 sm:p-10 text-left print:p-0 print:shadow-none">
        {/* Report Document Header */}
        <div className="pb-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <VantageLogo surface="light" size="sm" />
                <span className="text-xs font-mono uppercase tracking-widest text-slate-500">
                  {tr('Vantage Career Intelligence Ecosystem', 'Écosystème d’Intelligence Carrière Vantage', 'Ecossistema de Inteligência de Carreira Vantage')}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
                {tr(
                  'Psychometric Assessment & Career Intelligence Report',
                  'Rapport d’Évaluation Psychométrique & Intelligence Carrière',
                  'Relatório de Avaliação Psicométrica e Inteligência de Carreira'
                )}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {tr(
                  'Standardized Evaluation of Personality, Interests, Cognitive Aptitude & Occupational Alignment',
                  'Évaluation standardisée de la personnalité, des intérêts, de l’aptitude cognitive et de l’alignement professionnel',
                  'Avaliação Padronizada de Personalidade, Interesses, Aptidão Cognitiva e Alinhamento Ocupacional'
                )}
              </p>
            </div>
            <div className="sm:text-right text-xs text-slate-500 font-mono shrink-0">
              <div>{tr('REPORT ID:', 'ID RAPPORT :', 'ID RELATÓRIO:')} {results.id.toUpperCase()}</div>
              <div>{tr('DATE:', 'DATE :', 'DATA:')} {new Date(results.completedAt).toLocaleDateString()}</div>
              <div>{tr('NORM:', 'NORME :', 'NORMA:')} {normLabel}</div>
            </div>
          </div>
        </div>

        {/* Section 1: Candidate Profile */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-100/70 rounded-xl mb-8 text-xs">
          <div>
            <span className="text-slate-500 block">{tr('Candidate Name', 'Nom du candidat', 'Nome do Candidato')}</span>
            <strong className="text-slate-900 font-semibold">
              {userProfile?.fullName || tr('Assessed Candidate', 'Candidat évalué', 'Candidato Avaliado')}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">{tr('Jurisdiction', 'Juridiction', 'Jurisdição')}</span>
            <strong className="text-slate-900 font-semibold">
              {[userProfile?.city, userProfile?.country].filter(Boolean).join(', ') || tr('Unspecified', 'Non précisée', 'Não especificada')}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">{tr('Status / Discipline', 'Statut / Discipline', 'Situação / Área')}</span>
            <strong className="text-slate-900 font-semibold">
              {userProfile?.currentStatus || tr('Assessed Candidate', 'Candidat évalué', 'Candidato Avaliado')}
              {userProfile?.educationalBackground ? ` · ${userProfile.educationalBackground}` : ''}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">{tr('Holland Vocational Code', 'Code professionnel de Holland', 'Código Vocacional de Holland')}</span>
            <strong className="text-teal-700 font-mono text-sm font-bold">
              {results.riasec.hollandCode}
            </strong>
          </div>
        </div>

        {/* Section 2: Executive Summary */}
        <div className="mb-8 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
            {tr('01. Executive Psychometric Synthesis', '01. Synthèse psychométrique exécutive', '01. Síntese Psicométrica Executiva')}
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed">
            {tr('The candidate demonstrates an analytical and structured vocational profile (Holland RIASEC: ', 'Le candidat présente un profil professionnel structuré et analytique (Holland RIASEC : ', 'O candidato demonstra um perfil vocacional analítico e estruturado (Holland RIASEC: ')}
            <strong className="font-mono">{results.riasec.hollandCode}</strong>
            {tr('). General cognitive aptitude places in the ', '). L’aptitude cognitive générale se situe au ', '). A aptidão cognitiva geral situa-se no ')}
            <strong className="font-mono">{results.cognitive.overallPercentile}{tr('th percentile', 'e percentile', 'º percentil')}</strong>
            {tr(', signifying calibrated capacity for structured learning, quantitative reasoning, and abstract troubleshooting. Five-Factor personality calibration highlights disciplined goal execution (Conscientiousness: ', ', reflétant une capacité calibrée d’apprentissage structuré, de raisonnement quantitatif et de résolution abstraite. Le profil Big Five met en évidence la rigueur d’exécution (Conscienciosité : ', ', indicando capacidade calibrada para aprendizagem estruturada, raciocínio quantitativo e resolução abstrata. A calibração Big Five destaca execução disciplinada (Conscienciosidade: ')}
            <strong className="font-mono">Sten {results.bigFive.conscientiousness.sten}/10</strong>
            {tr(') and intellectual curiosity (Openness: ', ') et la curiosité intellectuelle (Ouverture : ', ') e curiosidade intelectual (Abertura: ')}
            <strong className="font-mono">Sten {results.bigFive.openness.sten}/10</strong>).
          </p>
        </div>

        {/* Section 3: Five-Factor Personality Breakdown */}
        <div className="mb-8 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
            {tr('02. Five-Factor Personality Profile (Costa & McCrae Model)', '02. Profil de personnalité Big Five (Modèle Costa & McCrae)', '02. Perfil de Personalidade Cinco Fatores (Modelo Costa & McCrae)')}
          </h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-500 bg-slate-100/60">
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium rounded-l-lg`}>{tr('Dimension', 'Dimension', 'Dimensão')}</th>
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium`}>{tr('Sten Score (1-10)', 'Score Sten (1-10)', 'Pontuação Sten (1-10)')}</th>
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium`}>{tr('Percentile Rank', 'Rang percentile', 'Percentil')}</th>
                <th className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium rounded-r-lg`}>{tr('Norm Classification', 'Classification normative', 'Classificação Normativa')}</th>
              </tr>
            </thead>
            <tbody>
              {[
                [tr('Openness to Experience', 'Ouverture à l’expérience', 'Abertura à Experiência'), results.bigFive.openness],
                [tr('Conscientiousness', 'Conscienciosité', 'Conscienciosidade'), results.bigFive.conscientiousness],
                [tr('Extraversion', 'Extraversion', 'Extroversão'), results.bigFive.extraversion],
                [tr('Agreeableness', 'Agréabilité', 'Amabilidade'), results.bigFive.agreeableness],
                [tr('Emotional Stability', 'Stabilité émotionnelle', 'Estabilidade Emocional'), results.bigFive.emotionalStability],
              ].map(([label, metric]: any) => (
                <tr key={label} className="hover:bg-slate-50">
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-medium text-slate-900`}>{label}</td>
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-mono tabular-nums text-slate-800`}>
                    {metric.sten} / 10
                  </td>
                  <td className={`${compact ? 'py-1.5' : 'py-2.5'} px-3 font-mono tabular-nums text-slate-600`}>
                    {metric.percentile}{tr('th %tile', 'e %tile', 'º %til')}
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
            {tr('03. General Cognitive Aptitude Battery (GCAT)', '03. Batterie d’Aptitude Cognitive Générale (GCAT)', '03. Bateria de Aptidão Cognitiva Geral (GCAT)')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">{tr('Numerical Reasoning', 'Raisonnement numérique', 'Raciocínio Numérico')}</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.numerical.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">{tr('Speed:', 'Vitesse :', 'Velocidade:')} {results.cognitive.numerical.speedIndex}s {tr('avg', 'moy.', 'méd.')}</span>
            </div>
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">{tr('Verbal Syllogisms', 'Syllogismes verbaux', 'Silogismos Verbais')}</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.verbal.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">{tr('Speed:', 'Vitesse :', 'Velocidade:')} {results.cognitive.verbal.speedIndex}s {tr('avg', 'moy.', 'méd.')}</span>
            </div>
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">{tr('Abstract Patterns', 'Motifs abstraits', 'Padrões Abstratos')}</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.abstractPattern.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">
                {tr('Speed:', 'Vitesse :', 'Velocidade:')} {results.cognitive.abstractPattern.speedIndex}s {tr('avg', 'moy.', 'méd.')}
              </span>
            </div>
            <div className="p-4 bg-slate-100/70 rounded-xl">
              <span className="text-slate-500 block">{tr('Logical Constraints', 'Contraintes logiques', 'Restrições Lógicas')}</span>
              <strong className="text-slate-900 font-mono text-sm tabular-nums">
                {results.cognitive.logicalDeduction.accuracyPct}%
              </strong>
              <span className="text-slate-500 block mt-0.5">
                {tr('Speed:', 'Vitesse :', 'Velocidade:')} {results.cognitive.logicalDeduction.speedIndex}s {tr('avg', 'moy.', 'méd.')}
              </span>
            </div>
          </div>
        </div>

        {/* Emotional Competencies (Module 06) */}
        {results.emotionalCompetencies && (
          <div className="mb-8 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
                {tr('03B. Emotional & Social Intelligence Inventory (ESII)', '03B. Inventaire d’Intelligence Émotionnelle & Sociale (ESII)', '03B. Inventário de Inteligência Emocional e Social (ESII)')}
              </h2>
              <span className="text-xs font-mono font-bold text-teal-800">
                {results.emotionalCompetencies.overallPct}% · {results.emotionalCompetencies.band}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">{tr('Self-Awareness', 'Conscience de soi', 'Autoconsciência')}</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.selfAwareness}%
                </strong>
              </div>
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">{tr('Emotion Regulation', 'Régulation émotionnelle', 'Regulação Emocional')}</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.emotionRegulation}%
                </strong>
              </div>
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">{tr('Empathy', 'Empathie', 'Empatia')}</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {results.emotionalCompetencies.empathy}%
                </strong>
              </div>
              <div className="p-3.5 bg-slate-100/70 rounded-xl">
                <span className="text-slate-500 block">{tr('Social Deftness', 'Aisance sociale', 'Habilidade Social')}</span>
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
              {tr('04. Recommended Occupational Pathway & Labor Intelligence', '04. Parcours professionnel recommandé & données marché', '04. Percurso Ocupacional Recomendado e Dados de Mercado')}
            </h2>
            <div className="p-5 bg-slate-100/70 rounded-xl text-xs space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-base font-bold text-slate-950">{targetCareer.title}</span>
                <span className="font-mono text-teal-800 font-bold text-sm tabular-nums">
                  {targetCareer.overallMatchScore}% {tr('Congruence', 'Congruence', 'Congruência')}
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">{targetCareer.jobDescription}</p>
              <div className="pt-2 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 block">{tr('Demand Tier:', 'Niveau de demande :', 'Nível de Procura:')}</span>
                  <strong className="text-slate-800">{targetCareer.demandTier}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {tr('Estimated Compensation', 'Rémunération estimée', 'Remuneração Estimada')} ({currencyKey.toUpperCase()}):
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
            const forecast = results.harmonicForecast?.aiIndustrialAlignment
              ? results.harmonicForecast
              : generateHarmonicPredictiveProfile(results, userProfile || undefined);
            const aiAlignment = forecast.aiIndustrialAlignment;
            return (
              <>
                <div className="mb-8 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
                      {tr('05. Longitudinal Educational & Career Trajectory Forecast', '05. Prévision longitudinale académique & carrière', '05. Previsão Longitudinal de Trajetória Académica e Profissional')}
                    </h2>
                    <span className="text-xs font-mono font-bold text-teal-800">
                      IPQ: {forecast.inherentPotentialQuotient}/100
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs mb-3">
                    <div className="p-3.5 bg-slate-100 rounded-xl">
                      <span className="text-slate-500 block text-[11px]">{tr('Inception Momentum', 'Élan initial', 'Impulso Inicial')}</span>
                      <strong className="text-slate-900 font-mono text-sm">
                        {forecast.triadicResonance.inceptionMomentum}%
                      </strong>
                      <span className="text-slate-500 block text-[10px] mt-0.5">{tr('Autonomy & Initiation', 'Autonomie & initiative', 'Autonomia e Iniciativa')}</span>
                    </div>
                    <div className="p-3.5 bg-slate-100 rounded-xl">
                      <span className="text-slate-500 block text-[11px]">{tr('Structural Fortitude', 'Robustesse structurelle', 'Fortitude Estrutural')}</span>
                      <strong className="text-slate-900 font-mono text-sm">
                        {forecast.triadicResonance.structuralFortitude}%
                      </strong>
                      <span className="text-slate-500 block text-[10px] mt-0.5">
                        {tr('Cognitive Grit & Stability', 'Persévérance & stabilité', 'Persistência e Estabilidade')}
                      </span>
                    </div>
                    <div className="p-3.5 bg-slate-100 rounded-xl">
                      <span className="text-slate-500 block text-[11px]">{tr('Sovereign Mastery', 'Maîtrise souveraine', 'Maestria Soberana')}</span>
                      <strong className="text-slate-900 font-mono text-sm">
                        {forecast.triadicResonance.sovereignMastery}%
                      </strong>
                      <span className="text-slate-500 block text-[10px] mt-0.5">{tr('Strategic Command', 'Maîtrise stratégique', 'Comando Estratégico')}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 bg-teal-50/60 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-slate-900">{tr('Academic Completion Probability', 'Probabilité de réussite académique', 'Probabilidade de Conclusão Académica')}</strong>
                        <span className="font-mono text-teal-800 font-bold">
                          {forecast.educationalForecast.successProbability}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {tr('Optimal Learning Modality:', 'Modalité d’apprentissage optimale :', 'Modalidade Ótima de Aprendizagem:')}{' '}
                        <strong className="text-slate-800">
                          {forecast.educationalForecast.optimalLearningCadence}
                        </strong>
                        {tr('. Projected mastery horizon: ~', '. Horizon de maîtrise projeté : ~', '. Horizonte de domínio projetado: ~')}
                        {forecast.educationalForecast.projectedMasteryMonths} {tr('months', 'mois', 'meses')}.
                      </p>
                    </div>

                    <div className="p-4 bg-teal-50/60 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-slate-900">{tr('5-Year Career Ascent Velocity', 'Vélocité de progression à 5 ans', 'Velocidade de Ascensão a 5 Anos')}</strong>
                        <span className="font-mono text-teal-800 font-bold">
                          {forecast.careerForecast.fiveYearAscentProbability}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {tr('Cadence:', 'Cadence :', 'Cadência:')}{' '}
                        <strong className="text-slate-800">
                          {forecast.careerForecast.cyclicalTimingPhase}
                        </strong>
                        . {tr('Trajectory:', 'Trajectoire :', 'Trajetória:')} {forecast.careerForecast.longitudinalVelocity}.
                      </p>
                    </div>
                  </div>
                </div>

                {aiAlignment && (
                  <div className="mb-8 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-1">
                        {tr(
                          '05B. AI-Era Industrial Alignment & Labor Market Positioning',
                          '05B. Alignement Industriel Ère IA & Positionnement Marché',
                          '05B. Alinhamento Industrial Era IA e Posicionamento Laboral'
                        )}
                      </h2>
                      <span className="text-xs font-mono font-bold text-teal-800">
                        {aiAlignment.alignmentBand} · {aiAlignment.overallReadinessPct}%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3.5 bg-slate-100 rounded-xl">
                        <span className="text-slate-500 block text-[11px]">
                          {tr('AI-Era Readiness', 'Préparation Ère IA', 'Prontidão Era IA')}
                        </span>
                        <strong className="text-slate-900 font-mono text-sm">
                          {aiAlignment.overallReadinessPct}%
                        </strong>
                      </div>
                      <div className="p-3.5 bg-slate-100 rounded-xl">
                        <span className="text-slate-500 block text-[11px]">
                          {tr('Augmentation Leverage', 'Levier d’Augmentation', 'Alavancagem IA')}
                        </span>
                        <strong className="text-slate-900 font-mono text-sm">
                          {aiAlignment.augmentationLeveragePct}%
                        </strong>
                      </div>
                      <div className="p-3.5 bg-slate-100 rounded-xl">
                        <span className="text-slate-500 block text-[11px]">
                          {tr('Human-Centric Moat', 'Rempart Humain (QE)', 'Diferencial Humano')}
                        </span>
                        <strong className="text-slate-900 font-mono text-sm">
                          {aiAlignment.humanCentricMoatPct}%
                        </strong>
                      </div>
                      <div className="p-3.5 bg-slate-100 rounded-xl">
                        <span className="text-slate-500 block text-[11px]">
                          {tr('Adaptive Agility', 'Agilité Adaptative', 'Agilidade Adaptativa')}
                        </span>
                        <strong className="text-slate-900 font-mono text-sm">
                          {aiAlignment.adaptiveLearningAgilityPct}%
                        </strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-4 bg-slate-100 rounded-xl space-y-1">
                        <strong className="text-slate-900 block">
                          {tr('Global & African Market Positioning', 'Positionnement Marché Mondial & Africain', 'Posicionamento Global e Africano')}
                        </strong>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {aiAlignment.globalAfricaPositioning}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-100 rounded-xl space-y-1">
                        <strong className="text-slate-900 block">
                          {tr('Automation Risk & Human-in-the-Loop Edge', 'Risque d’Automatisation & Avantage Humain', 'Risco de Automação e Vantagem Humana')}
                        </strong>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          <span className="font-semibold text-teal-800">{aiAlignment.automationExposureRisk}:</span>{' '}
                          {aiAlignment.humanInTheLoopAdvantage}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            );
          })()}

        {/* Section 7: Governance & Disclaimers */}
        <div className="p-5 bg-slate-100 rounded-xl text-[11px] text-slate-600 leading-relaxed">
          <strong className="text-slate-900 block mb-1">
            {tr('Psychometric Governance & Statutory Disclaimers:', 'Gouvernance psychométrique & mentions légales :', 'Governação Psicométrica e Avisos Legais:')}
          </strong>
          {tr(
            'This report translates psychometric assessment evidence into career guidance and development planning. It does NOT constitute a clinical psychological or psychiatric diagnosis. Under South Africa’s Employment Equity Act & POPIA, Kenya’s Data Protection Act, and Nigeria’s NDPA, psychometric assessments must not be utilized as the sole deterministic basis for employment selection, student exclusion, or adverse educational determinations.',
            'Ce rapport traduit les données d’évaluation psychométrique en orientation professionnelle et planification du développement. Il ne constitue PAS un diagnostic psychologique ou psychiatrique clinique. Conformément aux lois POPIA, Employment Equity Act, DPA du Kenya et NDPA du Nigeria, aucune évaluation ne doit servir de critère exclusif et déterministe pour l’embauche ou l’exclusion académique.',
            'Este relatório traduz evidências psicométricas em orientação profissional e planeamento de desenvolvimento. NÃO constitui um diagnóstico psicológico ou psiquiátrico clínico. Ao abrigo das leis POPIA, Employment Equity Act, DPA do Quénia e NDPA da Nigéria, as avaliações psicométricas não devem ser usadas como base determinística única para seleção profissional ou exclusão educativa.'
          )}
        </div>
      </div>
    </div>
  );
};
