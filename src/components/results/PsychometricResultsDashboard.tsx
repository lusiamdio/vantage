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
import { useI18n } from '../../services/i18nContext';
import { ResultsRevealSequence, ShareableResultCard1080 } from './ResultsRevealSequence';
import { SuccessBadgeStudio } from './SuccessBadgeStudio';
import { TabularCounter } from '../motion/KineticTypography';

interface PsychometricResultsDashboardProps {
  results: AssessmentResultRecord | null;
  userProfile?: UserProfile | null;
  settings?: UserPlatformSettings;
  language?: SupportedLanguage;
  topCareerTitle?: string;
  playRevealOnMount?: boolean;
  onDismissReveal?: () => void;
  onNavigateToCareers: () => void;
  onNavigateToRoadmap: () => void;
  onNavigateToInterviewPrep?: () => void;
  onOpenReport: () => void;
  onOpenNormGroups: () => void;
  onEditProfile?: () => void;
  onStartAssessment?: () => void;
  onOpenVerification?: (verificationId: string) => void;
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
  language: languageProp,
  topCareerTitle,
  playRevealOnMount = false,
  onDismissReveal,
  onNavigateToCareers,
  onNavigateToRoadmap,
  onNavigateToInterviewPrep,
  onOpenReport,
  onOpenNormGroups,
  onEditProfile,
  onStartAssessment,
  onOpenVerification,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = languageProp || ctxLanguage;
  const t = getTranslator(language);
  const prefersReduced = useReducedMotion();
  const [showRevealSequence, setShowRevealSequence] = useState(
    Boolean(playRevealOnMount && !prefersReduced)
  );
  const [showShareableCard, setShowShareableCard] = useState(false);

  const normGroupLabels: Record<string, string> = {
    norm_tertiary_all: tr(
      'Tertiary Graduate Reference Norm',
      'Norme de référence diplômés du supérieur',
      'Norma de Referência de Diplomados'
    ),
    norm_tvet_applied: tr(
      'Technical & TVET Applied Vocational Norm',
      'Norme professionnelle technique & EFTP',
      'Norma Técnica e Vocacional EFTP'
    ),
    norm_stem_honors: tr(
      'STEM Honors & Advanced Computing Norm',
      'Norme STEM & informatique avancée',
      'Norma STEM e Computação Avançada'
    ),
    norm_executive_leadership: tr(
      'Executive & Institutional Leadership Norm',
      'Norme cadres dirigeants & leadership',
      'Norma de Liderança Executiva e Institucional'
    ),
    norm_secondary: tr(
      'Senior Secondary & Pre-University Youth (16–19)',
      'Lycéens & jeunes pré-universitaires (16–19 ans)',
      'Ensino Secundário e Pré-Universitário (16–19)'
    ),
    norm_public_sector: tr(
      'Public Administration & Policy Professionals',
      'Administration publique & politiques publiques',
      'Administração Pública e Políticas Públicas'
    ),
  };

  const activeNormLabel =
    normGroupLabels[settings?.defaultNormGroupId || 'norm_tertiary_all'] ||
    normGroupLabels.norm_tertiary_all;
  const showForecasts = settings?.showPredictiveForecasts ?? true;
  const compactRows = settings?.compactTables ?? false;

  if (!results) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-20 flex items-center justify-center">
        <div className="w-full max-w-xl vantage-glass rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#2DD4BF]/15 text-[#2DD4BF] flex items-center justify-center text-xl font-bold mx-auto font-mono">
            01
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {tr(
                'No Assessment Dossier Recorded Yet',
                'Aucun dossier d’évaluation enregistré',
                'Nenhum Dossiê de Avaliação Registado'
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {tr(
                'Complete the psychometric assessment battery to generate your Five-Factor Sten scores, Holland RIASEC vocational code, cognitive percentile, and predictive career trajectory.',
                'Complétez la batterie d’évaluation psychométrique pour générer vos scores Sten en cinq facteurs, votre code RIASEC de Holland, votre percentile cognitif et votre trajectoire de carrière.',
                'Conclua a bateria psicométrica para gerar as suas pontuações Sten dos Cinco Fatores, código vocacional RIASEC, percentil cognitivo e trajetória de carreira.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onStartAssessment && (
              <button
                onClick={onStartAssessment}
                className="px-6 py-3 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors shadow-sm"
              >
                {tr('Launch Assessment Battery →', 'Lancer la batterie d’évaluation →', 'Iniciar Bateria de Avaliação →')}
              </button>
            )}
            <button
              onClick={onNavigateToCareers}
              className="px-5 py-3 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
            >
              {tr('View Occupational Engine', 'Voir le moteur de carrières', 'Ver Motor Ocupacional')}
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
    { trait: tr('Openness', 'Ouverture', 'Abertura'), sten: results.bigFive.openness.sten, fullMark: 10, percentile: results.bigFive.openness.percentile },
    { trait: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), sten: results.bigFive.conscientiousness.sten, fullMark: 10, percentile: results.bigFive.conscientiousness.percentile },
    { trait: tr('Extraversion', 'Extraversion', 'Extroversão'), sten: results.bigFive.extraversion.sten, fullMark: 10, percentile: results.bigFive.extraversion.percentile },
    { trait: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), sten: results.bigFive.agreeableness.sten, fullMark: 10, percentile: results.bigFive.agreeableness.percentile },
    { trait: tr('Emotional Stability', 'Stabilité émotionnelle', 'Estabilidade Emocional'), sten: results.bigFive.emotionalStability.sten, fullMark: 10, percentile: results.bigFive.emotionalStability.percentile },
  ];

  const riasecBarData = [
    { code: 'R', name: tr('Realistic', 'Réaliste', 'Realista'), score: results.riasec.realistic },
    { code: 'I', name: tr('Investigative', 'Investigateur', 'Investigativo'), score: results.riasec.investigative },
    { code: 'A', name: tr('Artistic', 'Artistique', 'Artístico'), score: results.riasec.artistic },
    { code: 'S', name: tr('Social', 'Social', 'Social'), score: results.riasec.social },
    { code: 'E', name: tr('Enterprising', 'Entreprenant', 'Empreendedor'), score: results.riasec.enterprising },
    { code: 'C', name: tr('Conventional', 'Conventionnel', 'Convencional'), score: results.riasec.conventional },
  ];

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 bg-[#0B1026]">
      {/* Top Banner / Summary */}
      <motion.div
        initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReduced ? { duration: 0 } : { duration: 0.45, ease: EASE_CALM }}
        className="vantage-glass rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
            <span>
              {tr('Candidate:', 'Candidat :', 'Candidato:')}{' '}
              <strong className="text-slate-200">
                {userProfile?.fullName || tr('Assessed Individual', 'Candidat évalué', 'Indivíduo Avaliado')}
              </strong>
            </span>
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
            <span>
              {tr('Completed', 'Terminé le', 'Concluído em')} {new Date(results.completedAt).toLocaleDateString()}
            </span>
            <span aria-hidden="true">·</span>
            <span>{tr('Version', 'Version', 'Versão')} {results.assessmentVersion}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
            {tr(
              'Comprehensive Psychometric Intelligence Profile',
              'Profil Complet d’Intelligence Psychométrique',
              'Perfil Completo de Inteligência Psicométrica'
            )}
          </h1>

          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {tr('Primary Vocational Holland Code:', 'Code vocationnel principal de Holland :', 'Código Vocacional Principal de Holland:')}{' '}
            <strong className="text-[#2DD4BF] font-mono">{results.riasec.hollandCode}</strong> ({results.riasec.profileDescription})
          </p>

          {(userProfile?.educationalBackground ||
            (userProfile?.targetIndustries && userProfile.targetIndustries.length > 0) ||
            (userProfile?.preferredLanguages && userProfile.preferredLanguages.length > 0)) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-3">
              {userProfile.educationalBackground && (
                <span>
                  {tr('Academic Background:', 'Parcours académique :', 'Formação Académica:')}{' '}
                  <strong className="text-slate-200 font-medium">{userProfile.educationalBackground}</strong>
                </span>
              )}
              {userProfile.targetIndustries && userProfile.targetIndustries.length > 0 && (
                <span>
                  {tr('Focus Sectors:', 'Secteurs cibles :', 'Setores de Interesse:')}{' '}
                  <strong className="text-[#F5B544] font-medium">{userProfile.targetIndustries.join(', ')}</strong>
                </span>
              )}
              {userProfile.preferredLanguages && userProfile.preferredLanguages.length > 0 && (
                <span>
                  {tr('Working Languages:', 'Langues de travail :', 'Idiomas de Trabalho:')}{' '}
                  <strong className="text-slate-200 font-medium">{userProfile.preferredLanguages.join(', ')}</strong>
                </span>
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
              {tr('Replay Reveal', 'Rejouer la révélation', 'Rever Revelação')}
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
            {showShareableCard
              ? tr('Hide 1080×1080 Card', 'Masquer la carte 1080×1080', 'Ocultar Cartão 1080×1080')
              : tr('Shareable 1080×1080 Card', 'Carte partageable 1080×1080', 'Cartão Partilhável 1080×1080')}
          </button>
          {onEditProfile && (
            <button
              onClick={onEditProfile}
              className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors"
            >
              {tr('Edit Profile', 'Modifier le profil', 'Editar Perfil')}
            </button>
          )}
          <button
            onClick={onOpenNormGroups}
            className="px-4 py-2.5 text-xs font-semibold text-[#2DD4BF] hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors"
          >
            {tr('Benchmark Norm Group', 'Groupe normatif', 'Grupo Normativo')}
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
          {onNavigateToInterviewPrep && (
            <button
              onClick={onNavigateToInterviewPrep}
              className="px-4 py-2.5 text-xs font-semibold text-[#2DD4BF] hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('Mock Interview Studio', 'Studio d’Entretien IA', 'Estúdio de Entrevista IA')}
            </button>
          )}
          <button
            onClick={() => {
              document
                .getElementById('vantage-success-badge-section')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-4 py-2.5 text-xs font-bold text-[#0B1026] bg-[#F5B544] hover:bg-amber-300 rounded-xl transition-colors"
          >
            {tr('Success Badge ↓', 'Badge de Réussite ↓', 'Distintivo de Sucesso ↓')}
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

      {/* Official Vantage Success Badge Studio (PNG / PDF + Social Share + Verification Link) */}
      <SuccessBadgeStudio
        results={results}
        userProfile={userProfile}
        language={language}
        topCareerTitle={topCareerTitle}
        onStartAssessment={onStartAssessment}
        onOpenVerification={(verificationId) => onOpenVerification?.(verificationId)}
      />

      {/* Validity & Psychometric Calibration Telemetry */}
      <div className="vantage-glass rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="font-semibold text-slate-300">
            {tr('Instrument Protocol Status:', 'Statut du protocole :', 'Estado do Protocolo:')}
          </span>
          <span className="text-[#2DD4BF] font-medium">
            {results.validity.status.toUpperCase()} ({tr('Consistency Score:', 'Score de cohérence :', 'Índice de Consistência:')}{' '}
            <TabularCounter value={results.validity.consistencyScore} suffix="%" />)
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            {tr('Active Cohort:', 'Cohorte active :', 'Coorte Ativa:')} <strong className="text-[#F5B544]">{activeNormLabel}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            {tr('Modules Scored:', 'Modules notés :', 'Módulos Pontuados:')}{' '}
            <strong className="text-slate-200 font-mono">{results.assessedCategories?.length || 6}/6</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            {tr('Avg Reaction Time:', 'Temps de réaction moy. :', 'Tempo Médio de Reação:')}{' '}
            <span className="font-mono tabular-nums">{results.validity.averageReactionTimeMs}ms</span>
          </span>
        </div>
        <p className="text-slate-400 font-serif italic">
          {results.validity.notes}
        </p>
      </div>

      {results.assessedCategories && results.assessedCategories.length < 6 && (
        <div className="vantage-glass rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
          <span>
            <strong className="text-[#F5B544]">
              {tr('Single-Module / Partial Battery Detected:', 'Batterie partielle détectée :', 'Bateria Parcial Detetada:')}
            </strong>{' '}
            {tr(
              'Unattempted modules retain neutral reference baselines and were not fabricated. Complete the full 6-module battery for full career calibration.',
              'Les modules non complétés conservent des repères neutres sans fabrication. Complétez la batterie complète en 6 modules pour un étalonnage intégral.',
              'Os módulos não realizados mantêm referenciais neutros sem valores fabricados. Conclua a bateria completa de 6 módulos para calibração integral.'
            )}
          </span>
          {onStartAssessment && (
            <button
              onClick={onStartAssessment}
              className="px-4 py-1.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-lg transition-colors shrink-0"
            >
              {tr('Take Full Battery →', 'Passer la batterie complète →', 'Fazer Bateria Completa →')}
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
          className="vantage-glass rounded-2xl p-8 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {tr('Five-Factor Personality Matrix (FFM)', 'Matrice de Personnalité en Cinq Facteurs (FFM)', 'Matriz de Personalidade dos Cinco Fatores (FFM)')}
                </h2>
                <p className="text-xs text-slate-400">
                  {tr('Standardized Sten scores (1-10) against', 'Scores Sten standardisés (1-10) selon', 'Pontuações Sten padronizadas (1-10) face a')} {activeNormLabel}
                </p>
              </div>
            </div>

            <div className="h-64 w-full flex items-center justify-center my-2">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={bigFiveRadarData} outerRadius="75%">
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="trait" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 10]} stroke="#475569" tick={false} />
                  <Radar name={tr('Sten Score', 'Score Sten', 'Pontuação Sten')} dataKey="sten" stroke="#2DD4BF" fill="#2DD4BF" fillOpacity={0.36} isAnimationActive={!prefersReduced} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${compactRows ? 'space-y-1 p-3' : 'space-y-2 p-4'} pt-6 text-xs bg-[#0B1026]/55 rounded-xl mt-4`}>
            {bigFiveRadarData.map((d) => (
              <div key={d.trait} className={`flex items-center justify-between ${compactRows ? 'py-0.5' : 'py-1'}`}>
                <span className="text-slate-300">{d.trait}</span>
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">{d.percentile} {tr('%tile', '%ile', '%il')}</span>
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
          className="vantage-glass rounded-2xl p-8 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {tr('Holland Vocational Interests (RIASEC)', 'Intérêts Professionnels de Holland (RIASEC)', 'Interesses Vocacionais de Holland (RIASEC)')}
                </h2>
                <p className="text-xs text-slate-400">
                  {tr('Affinities across the 6 occupational work environments', 'Affinités sur les 6 environnements professionnels', 'Afinidades nos 6 ambientes ocupacionais')}
                </p>
              </div>
              <span className="font-mono text-xs px-3 py-1 bg-[#0B1026] text-[#2DD4BF] rounded-lg">
                {tr('Code:', 'Code :', 'Código:')} {results.riasec.hollandCode}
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
            <span className="text-white font-medium">{tr('Vocational Interpretation:', 'Interprétation vocationnelle :', 'Interpretação Vocacional:')}</span>{' '}
            {tr(
              'Primary concentration in',
              'Concentration dominante dans les pôles',
              'Concentração principal nos domínios'
            )}{' '}
            <strong className="text-[#F5B544]">{results.riasec.primaryCode}</strong>{' '}
            {tr('and', 'et', 'e')} <strong className="text-[#2DD4BF]">{results.riasec.secondaryCode}</strong>{' '}
            {tr(
              'domains indicates high compatibility with engineering, scientific inquiry, technical systems, or commercial leadership roles.',
              'indiquant une forte compatibilité avec l’ingénierie, la recherche scientifique, les systèmes techniques ou le leadership stratégique.',
              'indica elevada compatibilidade com engenharia, investigação científica, sistemas técnicos ou liderança comercial.'
            )}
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
          className="vantage-glass rounded-2xl p-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                {tr('General Cognitive Aptitude Battery (GCAT)', 'Batterie d’Aptitude Cognitive Générale (GCAT)', 'Bateria Geral de Aptidão Cognitiva (GCAT)')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr('Item-Response Theory (IRT) calibrated fluid and crystallized reasoning', 'Raisonnement fluide et cristallisé calibré par TRI', 'Raciocínio fluido e cristalizado calibrado por TRI')}
              </p>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-[#2DD4BF]">
                <TabularCounter value={results.cognitive.overallPercentile} suffix="%" />
              </div>
              <span className="text-xs text-slate-400 block">
                {results.cognitive.overallBand} {tr('Band', 'Niveau', 'Faixa')}
              </span>
            </div>
          </div>

          <div className="space-y-4 my-6">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">{tr('Numerical Problem Solving', 'Résolution numérique', 'Resolução Numérica de Problemas')}</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {results.cognitive.numerical.accuracyPct}% {tr('accuracy', 'précision', 'precisão')} · {results.cognitive.numerical.speedIndex}s {tr('avg', 'moy.', 'méd.')}
                </span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-400 h-full" style={{ width: `${results.cognitive.numerical.accuracyPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">{tr('Verbal Syllogisms & Logic', 'Syllogismes verbaux & logique', 'Silogismos Verbais e Lógica')}</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {results.cognitive.verbal.accuracyPct}% {tr('accuracy', 'précision', 'precisão')} · {results.cognitive.verbal.speedIndex}s {tr('avg', 'moy.', 'méd.')}
                </span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-[#2DD4BF] h-full" style={{ width: `${results.cognitive.verbal.accuracyPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">{tr('Abstract Pattern Induction', 'Induction de motifs abstraits', 'Indução Abstrata de Padrões')}</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {results.cognitive.abstractPattern.accuracyPct}% {tr('accuracy', 'précision', 'precisão')} · {results.cognitive.abstractPattern.speedIndex}s {tr('avg', 'moy.', 'méd.')}
                </span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-[#F5B544] h-full" style={{ width: `${results.cognitive.abstractPattern.accuracyPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">{tr('Deductive Multi-Constraint Reasoning', 'Raisonnement déductif multi-contraintes', 'Raciocínio Dedutivo Multirrestrição')}</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {results.cognitive.logicalDeduction.accuracyPct}% {tr('accuracy', 'précision', 'precisão')} · {results.cognitive.logicalDeduction.speedIndex}s {tr('avg', 'moy.', 'méd.')}
                </span>
              </div>
              <div className="w-full bg-[#0B1026] h-2 rounded-full overflow-hidden">
                <div className="bg-cyan-400 h-full" style={{ width: `${results.cognitive.logicalDeduction.accuracyPct}%` }} />
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#0B1026]/55 rounded-xl text-xs text-slate-400">
            {tr(
              'Cognitive aptitude evaluates speed of acquisition for new technological tools, complex system troubleshooting, and data analysis capacity.',
              'L’aptitude cognitive mesure la vitesse d’assimilation de nouveaux outils technologiques, le diagnostic de systèmes complexes et la capacité d’analyse de données.',
              'A aptidão cognitiva avalia a rapidez na assimilação de novas ferramentas tecnológicas, resolução de sistemas complexos e capacidade de análise de dados.'
            )}
          </div>
        </motion.div>

        {/* WORKPLACE SKILLS & CAREER VALUES */}
        <motion.div
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.2, ease: EASE_CALM }}
          className="vantage-glass rounded-2xl p-8 flex flex-col justify-between"
        >
          <div>
            <h2 className="text-base font-semibold text-white mb-1">
              {tr('Workplace Competencies & Motivators', 'Compétences & Moteurs Professionnels', 'Competências Profissionais e Motivadores')}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              {tr('African Union & World Economic Forum competency benchmarks', 'Référentiels Union africaine & Forum économique mondial', 'Referenciais de competências da União Africana e Fórum Económico Mundial')}
            </p>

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
              {tr('Primary Career Values', 'Valeurs professionnelles principales', 'Principais Valores de Carreira')}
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
              {tr('See matching career pathways →', 'Voir les parcours professionnels compatibles →', 'Ver percursos profissionais compatíveis →')}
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
          className="vantage-glass rounded-2xl p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">
                {tr('Emotional Competency Profile', 'Profil de Compétences Émotionnelles', 'Perfil de Competência Emocional')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr('Emotional & Social Intelligence Inventory (ESII)', 'Inventaire d’Intelligence Émotionnelle et Sociale (ESII)', 'Inventário de Inteligência Emocional e Social (ESII)')}
              </p>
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
              { label: tr('Self-Awareness', 'Conscience de soi', 'Autoconsciência'), val: results.emotionalCompetencies.selfAwareness, bar: 'bg-[#2DD4BF]' },
              { label: tr('Emotion Regulation', 'Régulation émotionnelle', 'Regulação Emocional'), val: results.emotionalCompetencies.emotionRegulation, bar: 'bg-cyan-400' },
              { label: tr('Cross-Cultural Empathy', 'Empathie interculturelle', 'Empatia Intercultural'), val: results.emotionalCompetencies.empathy, bar: 'bg-emerald-400' },
              { label: tr('Social & Conflict Deftness', 'Aisance sociale & médiation', 'Habilidade Social e Mediação'), val: results.emotionalCompetencies.socialDeftness, bar: 'bg-[#F5B544]' },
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
        const forecast = results.harmonicForecast?.aiIndustrialAlignment
          ? results.harmonicForecast
          : generateHarmonicPredictiveProfile(results, userProfile || undefined);
        const aiAlignment = forecast.aiIndustrialAlignment;
        return (
          <motion.div
            initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.45, delay: 0.15, ease: EASE_CALM }}
            className="vantage-glass rounded-2xl p-8 sm:p-10 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-[#2DD4BF]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {tr(
                    'Longitudinal Educational & Career Success Forecast',
                    'Prévision Longitudinale de Réussite Académique & Professionnelle',
                    'Previsão Longitudinal de Sucesso Académico e Profissional'
                  )}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                  {tr(
                    'Synthesizes cognitive grit, cyclical momentum cadence, and archetypal congruence to forecast academic mastery velocity and 5-year career ascent.',
                    'Synthétise ténacité cognitive, dynamique d’élan et congruence archétypale pour estimer la vélocité de maîtrise et la progression sur 5 ans.',
                    'Sintetiza persistência cognitiva, cadência de impulso e congruência arquetípica para projetar velocidade de domínio e ascensão a 5 anos.'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-4 bg-[#0B1026]/75 p-4 rounded-xl">
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">
                    {tr('Inherent Potential Quotient', 'Quotient de Potentiel Intrinsèque', 'Quociente de Potencial Inerente')}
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
                    <span className="text-xs font-semibold text-slate-300">
                      {tr('Inception Momentum', 'Élan d’Initiative', 'Impulso Inicial')}
                    </span>
                    <span className="font-mono text-[#2DD4BF] font-bold text-sm tabular-nums">
                      {forecast.triadicResonance.inceptionMomentum}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    {tr(
                      'Propensity to initiate novel ventures, creative velocity, and proactive autonomy.',
                      'Propension à lancer de nouvelles initiatives, vélocité créative et autonomie proactive.',
                      'Propensão para iniciar novos projetos, velocidade criativa e autonomia proativa.'
                    )}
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
                    <span className="text-xs font-semibold text-slate-300">
                      {tr('Structural Fortitude', 'Robustesse Structurelle', 'Robustez Estrutural')}
                    </span>
                    <span className="font-mono text-[#F5B544] font-bold text-sm tabular-nums">
                      {forecast.triadicResonance.structuralFortitude}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    {tr(
                      'Cognitive grit, institutional endurance, and emotional stability under high-stakes loads.',
                      'Endurance cognitive, persévérance organisationnelle et stabilité sous forte pression.',
                      'Persistência cognitiva, resistência institucional e estabilidade emocional sob pressão.'
                    )}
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
                    <span className="text-xs font-semibold text-slate-300">
                      {tr('Sovereign Mastery', 'Maîtrise Stratégique', 'Maestria Estratégica')}
                    </span>
                    <span className="font-mono text-cyan-400 font-bold text-sm tabular-nums">
                      {forecast.triadicResonance.sovereignMastery}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    {tr(
                      'Systems synthesis, ethical stewardship, strategic coordination, and leadership readiness.',
                      'Synthèse systémique, gouvernance éthique, coordination stratégique et posture de leadership.',
                      'Síntese sistémica, governança ética, coordenação estratégica e prontidão de liderança.'
                    )}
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
                    <h3 className="text-sm font-bold text-white">
                      {tr('Educational Trajectory Forecast', 'Prévision de Trajectoire Académique', 'Previsão de Trajetória Académica')}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {tr('Academic grit & curriculum retention indicators', 'Indicateurs de persévérance et de rétention académique', 'Indicadores de persistência e retenção curricular')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-[#2DD4BF]">
                      <TabularCounter value={forecast.educationalForecast.successProbability} suffix="%" />
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {tr('Completion Likelihood', 'Probabilité de réussite', 'Probabilidade de Conclusão')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">{tr('Optimal Learning Modality:', 'Modalité d’apprentissage optimale :', 'Modalidade Ideal de Aprendizagem:')}</span>
                    <span className="font-semibold text-[#2DD4BF]">{forecast.educationalForecast.optimalLearningCadence}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">{tr('Projected Mastery Horizon:', 'Horizon estimé de maîtrise :', 'Horizonte Estimado de Domínio:')}</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      ~{forecast.educationalForecast.projectedMasteryMonths} {tr('Months', 'Mois', 'Meses')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">{tr('Academic Grit & Retention Index:', 'Indice de rétention académique :', 'Índice de Persistência Académica:')}</span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">{forecast.educationalForecast.academicRetentionIndex}/100</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#0B1026]/55 p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {tr('Longitudinal Career Trajectory', 'Trajectoire Professionnelle Longitudinale', 'Trajetória Profissional Longitudinal')}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {tr('5-year ascent probability & cyclical cadence', 'Probabilité d’évolution à 5 ans & cadence', 'Probabilidade de ascensão a 5 anos e cadência')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-[#F5B544]">
                      <TabularCounter value={forecast.careerForecast.fiveYearAscentProbability} suffix="%" />
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {tr('Ascent Probability', 'Probabilité d’ascension', 'Probabilidade de Ascensão')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">{tr('Expression Archetype:', 'Archétype d’expression :', 'Arquétipo de Expressão:')}</span>
                    <span className="font-serif italic text-white truncate max-w-[220px]" title={forecast.expressionArchetype}>
                      {forecast.expressionArchetype}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">{tr('Longitudinal Velocity:', 'Vélocité longitudinale :', 'Velocidade Longitudinal:')}</span>
                    <span className="font-semibold text-[#2DD4BF] truncate max-w-[220px]">
                      {forecast.careerForecast.longitudinalVelocity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-900/60 rounded-lg">
                    <span className="text-slate-400">{tr('Cyclical Timing Cadence:', 'Cadence cyclique :', 'Cadência Cíclica:')}</span>
                    <span className="font-mono text-slate-300 truncate max-w-[220px]">
                      {forecast.careerForecast.cyclicalTimingPhase}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {aiAlignment && (
              <div className="mt-8 bg-[#0B1026]/65 p-6 sm:p-7 rounded-xl space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-mono text-[#2DD4BF] uppercase tracking-wider font-semibold block mb-1">
                      {tr(
                        'AI-Era Industrial Alignment · Global & African Labor Positioning',
                        'Alignement Industriel Ère IA · Positionnement Marché Mondial & Africain',
                        'Alinhamento Industrial Era IA · Posicionamento Global e Africano'
                      )}
                    </span>
                    <h3 className="text-base font-bold text-white">
                      {aiAlignment.alignmentBand}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 bg-slate-900/80 px-4 py-2.5 rounded-xl shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase tracking-wider">
                        {tr('AI-Era Readiness', 'Préparation Ère IA', 'Prontidão Era IA')}
                      </span>
                      <span className="text-lg font-bold text-[#2DD4BF] font-mono tabular-nums">
                        <TabularCounter value={aiAlignment.overallReadinessPct} suffix="%" />
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase tracking-wider">
                        {tr('Automation Exposure', 'Exposition Automatisation', 'Exposição Automação')}
                      </span>
                      <span className="text-xs font-semibold text-[#F5B544]">
                        {aiAlignment.automationExposureRisk}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {[
                    {
                      label: tr('AI-Era Readiness', 'Préparation Ère IA', 'Prontidão Era IA'),
                      val: aiAlignment.overallReadinessPct,
                      bar: 'bg-[#2DD4BF]',
                    },
                    {
                      label: tr('AI Augmentation Leverage', 'Levier d’Augmentation IA', 'Alavancagem de IA'),
                      val: aiAlignment.augmentationLeveragePct,
                      bar: 'bg-cyan-400',
                    },
                    {
                      label: tr('Human-Centric Moat (EQ & Leadership)', 'Rempart Humain (QE & Leadership)', 'Diferencial Humano (QE e Liderança)'),
                      val: aiAlignment.humanCentricMoatPct,
                      bar: 'bg-emerald-400',
                    },
                    {
                      label: tr('Adaptive Learning Agility', 'Agilité d’Apprentissage', 'Agilidade de Aprendizagem'),
                      val: aiAlignment.adaptiveLearningAgilityPct,
                      bar: 'bg-[#F5B544]',
                    },
                  ].map((item) => (
                    <div key={item.label} className="p-3.5 bg-slate-900/75 rounded-xl space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300 font-medium">{item.label}</span>
                        <span className="font-mono text-white font-bold tabular-nums">{item.val}%</span>
                      </div>
                      <div className="w-full bg-[#0B1026] h-1.5 rounded-full overflow-hidden">
                        <div className={`${item.bar} h-full rounded-full`} style={{ width: `${item.val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-slate-900/60 rounded-xl space-y-1.5">
                    <span className="text-[#F5B544] font-semibold block">
                      {tr(
                        'Global & African Youth Labor Positioning',
                        'Positionnement Marché Mondial & Emploi Jeunes Afrique',
                        'Posicionamento no Mercado Global e Emprego Jovem Africano'
                      )}
                    </span>
                    <p className="text-slate-300 leading-relaxed">{aiAlignment.globalAfricaPositioning}</p>
                  </div>
                  <div className="p-4 bg-slate-900/60 rounded-xl space-y-1.5">
                    <span className="text-[#2DD4BF] font-semibold block">
                      {tr(
                        'Human-in-the-Loop Advantage',
                        'Avantage Humain-dans-la-Boucle',
                        'Vantagem Humano-no-Circuito'
                      )}
                    </span>
                    <p className="text-slate-300 leading-relaxed">{aiAlignment.humanInTheLoopAdvantage}</p>
                  </div>
                </div>

                {aiAlignment.strategicShiftAdvice.length > 0 && (
                  <div className="p-4 bg-slate-900/50 rounded-xl space-y-2 text-xs">
                    <span className="text-slate-200 font-semibold block">
                      {tr(
                        'Priority AI-Industrial Shift Actions',
                        'Actions Prioritaires de Transition Industrielle IA',
                        'Ações Prioritárias de Transição Industrial com IA'
                      )}
                    </span>
                    <ul className="space-y-1.5 text-slate-300">
                      {aiAlignment.strategicShiftAdvice.slice(0, 3).map((advice, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#2DD4BF] font-mono font-bold">0{idx + 1}.</span>
                          <span>{advice}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        );
      })()}
    </div>
  );
};
