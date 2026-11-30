/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Interactive Psychometric Norm-Group Benchmark & Sten Gaussian Curve Webpage
 * Allows candidates and psychometricians to inspect standardized Sten score distributions across demographic cohorts.
 */

import React, { useState, useEffect } from 'react';
import { AssessmentResultRecord } from '../../types';
import { useI18n } from '../../services/i18nContext';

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

export const NormGroupSelectorPage: React.FC<NormGroupSelectorPageProps> = ({
  results,
  defaultNormGroupId = 'norm_tertiary_all',
  onSetDefaultNormGroup,
  onBack,
  onStartAssessment,
}) => {
  const { tr } = useI18n();
  const [activeNormId, setActiveNormId] = useState<string>(defaultNormGroupId);
  const [selectedTrait, setSelectedTrait] = useState<string>('conscientiousness');

  const normGroups: NormGroup[] = [
    {
      id: 'norm_tertiary_all',
      name: tr('Tertiary Graduate Reference Norm', 'Norme de référence diplômés du supérieur', 'Norma de Referência de Diplomados'),
      cohortSize: tr('Live Cohort', 'Cohorte active', 'Coorte Ativa'),
      demographic: tr('Tertiary Degree Holders & Finalists (Ages 20–28)', 'Diplômés & finalistes du supérieur (20–28 ans)', 'Licenciados e Finalistas Universitários (20–28 anos)'),
      regionalScope: tr('Multi-Country Tertiary Baseline', 'Base tertiaire multi-pays', 'Referência Terciária Multipaís'),
      meanRaw: 5.5,
      sdRaw: 2.0,
      description: tr(
        'Standard tertiary baseline reflecting cross-faculty graduates in business, science, arts, and engineering.',
        'Référentiel universitaire standard couvrant les diplômés de commerce, sciences, lettres et ingénierie.',
        'Referência universitária padrão abrangendo graduados em gestão, ciências, humanidades e engenharia.'
      ),
    },
    {
      id: 'norm_tvet_applied',
      name: tr('Technical & TVET Applied Vocational Norm', 'Norme professionnelle technique & EFTP', 'Norma Técnica e Vocacional EFTP'),
      cohortSize: tr('Live Cohort', 'Cohorte active', 'Coorte Ativa'),
      demographic: tr('Polytechnic & TVET Diploma Holders (Ages 18–26)', 'Diplômés polytechniques & EFTP (18–26 ans)', 'Diplomados Politécnicos e EFTP (18–26 anos)'),
      regionalScope: tr('Technical Colleges & Apprenticeship Institutes', 'Écoles techniques & instituts d’apprentissage', 'Escolas Técnicas e Institutos Profissionais'),
      meanRaw: 5.2,
      sdRaw: 2.1,
      description: tr(
        'Calibrated for candidates pursuing hands-on mechatronics, renewable energy installations, industrial automation, and logistics.',
        'Calibré pour les profils en mécatronique, énergie renouvelable, automatisation industrielle et logistique.',
        'Calibrado para candidatos em mecatrónica, energias renováveis, automação industrial e logística.'
      ),
    },
    {
      id: 'norm_stem_honors',
      name: tr('STEM Honors & Advanced Computing Norm', 'Norme STEM & informatique avancée', 'Norma STEM e Computação Avançada'),
      cohortSize: tr('Live Cohort', 'Cohorte active', 'Coorte Ativa'),
      demographic: tr('Computer Science, Data Science, Electrical Eng & Physics Cohorts', 'Cohortes informatique, science des données, génie électrique & physique', 'Coortes de Informática, Ciência de Dados, Engenharia e Física'),
      regionalScope: tr('Accredited Research & Engineering Programs', 'Programmes accrédités de recherche & ingénierie', 'Programas Acreditados de Investigação e Engenharia'),
      meanRaw: 6.2,
      sdRaw: 1.8,
      description: tr(
        'High-discrimination baseline for technical roles demanding advanced algorithmic reasoning and complex abstractions.',
        'Référentiel hautement discriminant pour les métiers exigeant un raisonnement algorithmique et abstrait avancé.',
        'Referencial de elevada discriminação para funções técnicas com raciocínio algorítmico e abstração avançada.'
      ),
    },
    {
      id: 'norm_executive_leadership',
      name: tr('Executive & Institutional Leadership Norm', 'Norme cadres dirigeants & leadership', 'Norma de Liderança Executiva e Institucional'),
      cohortSize: tr('Live Cohort', 'Cohorte active', 'Coorte Ativa'),
      demographic: tr('Senior Managers, Directors & Civil Service Leaders (Ages 32+)', 'Cadres dirigeants, directeurs & hauts fonctionnaires (32+ ans)', 'Gestores Seniores, Diretores e Líderes Públicos (32+ anos)'),
      regionalScope: tr('Enterprise Corporates, Banks & Public Ministries', 'Grandes entreprises, banques & ministères', 'Empresas Corporativas, Bancos e Ministérios'),
      meanRaw: 5.9,
      sdRaw: 1.9,
      description: tr(
        'Calibrated for strategic ambiguity tolerance, multi-stakeholder negotiation, and high-pressure operational accountability.',
        'Calibré pour la tolérance à l’ambiguïté stratégique, la négociation multipartite et la responsabilité opérationnelle.',
        'Calibrado para tolerância à ambiguidade estratégica, negociação multipartes e responsabilidade operacional.'
      ),
    },
    {
      id: 'norm_secondary',
      name: tr('Senior Secondary & Pre-University Youth (16–19)', 'Lycéens & jeunes pré-universitaires (16–19 ans)', 'Ensino Secundário e Pré-Universitário (16–19)'),
      cohortSize: tr('Live Cohort', 'Cohorte active', 'Coorte Ativa'),
      demographic: tr('High School Finalists & University Entrants (Ages 16–19)', 'Bacheliers & nouveaux entrants universitaires (16–19 ans)', 'Finalistas do Secundário e Ingressantes (16–19 anos)'),
      regionalScope: tr('Secondary & Sixth-Form Foundations', 'Enseignement secondaire & classes préparatoires', 'Escolas Secundárias e Preparatórias'),
      meanRaw: 4.9,
      sdRaw: 2.1,
      description: tr(
        'Developmental career orientation baseline calibrated for degree and TVET pathway discovery prior to tertiary specialization.',
        'Référentiel d’orientation conçu pour guider le choix de filières universitaires ou techniques avant la spécialisation.',
        'Referência de orientação vocacional calibrada para descoberta de cursos superiores e técnicos antes da especialização.'
      ),
    },
    {
      id: 'norm_public_sector',
      name: tr('Public Administration & Policy Professionals', 'Administration publique & politiques publiques', 'Administração Pública e Políticas Públicas'),
      cohortSize: tr('Live Cohort', 'Cohorte active', 'Coorte Ativa'),
      demographic: tr('Civil Service, Regulation & Municipal Policy Specialists', 'Fonction publique, régulation & politiques territoriales', 'Função Pública, Regulação e Políticas Municipais'),
      regionalScope: tr('Ministries, Public Agencies & Statutory Bodies', 'Ministères, agences publiques & organismes statutaires', 'Ministérios, Agências Públicas e Organismos Reguladores'),
      meanRaw: 5.7,
      sdRaw: 1.9,
      description: tr(
        'Calibrated for institutional governance, policy formulation, ethical stewardship, and public programme coordination.',
        'Calibré pour la gouvernance institutionnelle, la formulation des politiques et la coordination des programmes publics.',
        'Calibrado para governança institucional, formulação de políticas, gestão ética e coordenação pública.'
      ),
    },
  ];

  useEffect(() => {
    if (defaultNormGroupId) {
      setActiveNormId(defaultNormGroupId);
    }
  }, [defaultNormGroupId]);

  if (!results) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg bg-slate-900 text-slate-100 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <h1 className="text-xl font-bold text-white">
            {tr('No Assessment Results Available', 'Aucun résultat d’évaluation disponible', 'Sem Resultados de Avaliação Disponíveis')}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            {tr(
              'Complete the psychometric assessment battery first to benchmark your standardized Sten scores against normative cohorts.',
              'Complétez d’abord la batterie psychométrique pour comparer vos scores Sten standardisés aux cohortes normatives.',
              'Conclua primeiro a bateria psicométrica para comparar as suas pontuações Sten com coortes normativas.'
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
                {tr('Launch Assessment Battery →', 'Lancer la batterie →', 'Iniciar Bateria de Avaliação →')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentNorm = normGroups.find((n) => n.id === activeNormId) || normGroups[0];
  const isDefault = activeNormId === defaultNormGroupId;

  const traitObj = (results.bigFive as unknown as Record<string, { sten?: number } | number>)[selectedTrait];
  const baseSten =
    typeof traitObj === 'object' && typeof traitObj?.sten === 'number'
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
              {tr('← Back to Dossier', '← Retour au dossier', '← Voltar ao Dossiê')}
            </button>
            <span aria-hidden="true">/</span>
            <span>{tr('Psychometric Standardization Engine', 'Moteur de standardisation psychométrique', 'Motor de Padronização Psicométrica')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('Classical Test Theory (CTT) & IRT Calibration', 'TCT & Calibration TRI', 'TCT e Calibração TRI')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tr('Normative Reference Groups & Sten Gaussian Curve', 'Groupes Normatifs de Référence & Courbe de Gauss Sten', 'Grupos Normativos de Referência e Curva Gaussiana Sten')}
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
              {isDefault
                ? tr('✓ Default Platform Cohort', '✓ Cohorte par défaut', '✓ Coorte Padrão da Plataforma')
                : tr('Set as Default Platform Cohort', 'Définir par défaut', 'Definir como Coorte Padrão')}
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
          >
            {tr('Done & Return', 'Terminer & retourner', 'Concluir e Voltar')}
          </button>
        </div>
      </div>

      {/* Norm Group Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {normGroups.map((norm) => {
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
                {isSelected && (
                  <span className="text-[10px] text-teal-300 font-mono">
                    {tr('ACTIVE', 'ACTIF', 'ATIVO')}
                  </span>
                )}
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
            {tr('ACTIVE REFERENCE COHORT', 'COHORTE DE RÉFÉRENCE ACTIVE', 'COORTE DE REFERÊNCIA ATIVA')}
          </span>
          <strong className="text-white text-base block">{currentNorm.name}</strong>
          <p className="text-slate-300 mt-1 max-w-2xl text-xs leading-relaxed">
            {currentNorm.description}
          </p>
        </div>
        <div className="flex items-center gap-6 text-right shrink-0 bg-slate-950/70 p-4 rounded-xl">
          <div>
            <span className="text-[10px] text-slate-500 font-mono block">
              {tr('SAMPLE SCOPE', 'PÉRIMÈTRE', 'ÂMBITO')}
            </span>
            <span className="text-white font-mono text-xs font-bold">{currentNorm.regionalScope}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-mono block">
              {tr('CALIBRATION', 'CALIBRATION', 'CALIBRAÇÃO')}
            </span>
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
            {tr('Select Trait or Cognitive Dimension', 'Sélectionner un trait ou une dimension', 'Selecionar Traço ou Dimensão Cognitiva')}
          </span>
          <span className="text-xs text-teal-400 font-mono font-bold">
            {tr('Calibrated Sten:', 'Sten calibré :', 'Sten Calibrado:')} {calibratedSten} / 10
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'conscientiousness', label: tr('Conscientiousness (Disciplined Execution)', 'Conscience professionnelle (Rigueur)', 'Conscienciosidade (Execução Disciplinada)') },
            { id: 'openness', label: tr('Openness to Experience (Cognitive Flexibility)', 'Ouverture (Flexibilité cognitive)', 'Abertura à Experiência (Flexibilidade Cognitiva)') },
            { id: 'extraversion', label: tr('Extraversion (Assertiveness & Energy)', 'Extraversion (Assertivité & Énergie)', 'Extroversão (Assertividade e Energia)') },
            { id: 'agreeableness', label: tr('Agreeableness (Empathetic Collaboration)', 'Agréabilité (Coopération empathique)', 'Amabilidade (Colaboração Empática)') },
            { id: 'emotionalStability', label: tr('Emotional Stability (Stress Resilience)', 'Stabilité émotionnelle (Résilience)', 'Estabilidade Emocional (Resiliência ao Stress)') },
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setSelectedTrait(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                selectedTrait === item.id
                  ? 'bg-teal-400 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Visual Gaussian Normal Bell Curve */}
        <div className="p-6 bg-slate-950 rounded-2xl space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{tr('Sten Normal Distribution Curve (Mean = 5.5, SD = 2.0)', 'Courbe normale Sten (Moyenne = 5,5 ; Écart-type = 2,0)', 'Curva de Distribuição Normal Sten (Média = 5,5; DP = 2,0)')}</span>
            <span className="font-mono text-teal-400">
              {tr('Candidate Position: Top', 'Position du candidat : Top', 'Posição do Candidato: Top')}{' '}
              {Math.round((1 - (calibratedSten / 10) * 0.9) * 100)}%{' '}
              {tr('of Cohort', 'de la cohorte', 'da Coorte')}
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
            <div>Sten 1<br /><span className="text-slate-600">{tr('Bottom 2%', 'Bas 2 %', 'Inferior 2%')}</span></div>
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
        <span>
          {tr(
            'International Test Commission (ITC) Guidelines for Standardizing Psychological Tests',
            'Lignes directrices ITC pour la standardisation des tests psychologiques',
            'Diretrizes ITC para Padronização de Testes Psicológicos'
          )}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="text-teal-400 hover:text-teal-300 transition-colors mt-2 sm:mt-0 font-semibold"
        >
          {tr('Return to Psychometric Dossier →', 'Retour au dossier psychométrique →', 'Voltar ao Dossiê Psicométrico →')}
        </button>
      </div>
    </div>
  );
};

