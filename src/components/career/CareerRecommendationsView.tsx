/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Occupational Matching Engine & Career Recommendations View
 * Dedicated full webpage for occupational matching, ISCO-08 taxonomy, and congruence algorithms.
 */

import React, { useState } from 'react';
import {
  CareerMatch,
  AssessmentResultRecord,
  UserProfile,
  UserPlatformSettings,
} from '../../types';

import { useI18n } from '../../services/i18nContext';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import {
  GLOBAL_AFRICA_MACRO_BENCHMARKS,
  AFRICAN_YOUTH_LABOR_BENCHMARKS,
} from '../../data/laborMarketKnowledge';

interface CareerRecommendationsViewProps {
  careers: CareerMatch[];
  results: AssessmentResultRecord | null;
  userProfile?: UserProfile | null;
  settings?: UserPlatformSettings;
  language?: SupportedLanguage;
  onSelectCareerForRoadmap: (career: CareerMatch) => void;
  onNavigateToRoadmap: () => void;
  onNavigateToInterviewPrep?: (career?: CareerMatch) => void;
  onOpenCareerDetail: (career: CareerMatch) => void;
  onOpenComparison: (selectedIds: string[]) => void;
  onStartAssessment?: () => void;
}

export const CareerRecommendationsView: React.FC<CareerRecommendationsViewProps> = ({
  careers,
  results,
  userProfile,
  settings,
  language: propLanguage,
  onSelectCareerForRoadmap,
  onNavigateToRoadmap,
  onNavigateToInterviewPrep,
  onOpenCareerDetail,
  onOpenComparison,
  onStartAssessment,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = propLanguage || ctxLanguage;
  const t = getTranslator(language);
  const [activeTab, setActiveTab] = useState<'matches' | 'architecture'>('matches');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');
  const [selectedDemandTier, setSelectedDemandTier] = useState<string>('all');
  const [acquiredSkills, setAcquiredSkills] = useState<string[]>([]);
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>(
    careers.slice(0, 2).map((c) => c.id)
  );

  const preferredCurrency = settings?.preferredCurrency || 'USD';
  const showForecasts = settings?.showPredictiveForecasts ?? true;
  const currencyKey = preferredCurrency.toLowerCase() as 'usd' | 'zar' | 'kes' | 'ngn';

  const industries = Array.from(new Set(careers.map((c) => c.industry)));
  const demandTiers = Array.from(new Set(careers.map((c) => c.demandTier)));

  const skillBoostOptions = [
    {
      id: 'ai_ops',
      label: tr(
        'AI Workflow Orchestration & Model Auditing',
        'Orchestration IA & Audit de Modèles',
        'Orquestração de Fluxos IA e Auditoria de Modelos'
      ),
    },
    {
      id: 'cloud',
      label: tr(
        'Cloud Architecture & Distributed Systems',
        'Architecture Cloud & Systèmes Distribués',
        'Arquitetura Cloud e Sistemas Distribuídos'
      ),
    },
    {
      id: 'finance',
      label: tr(
        'Financial Modeling & Risk Analytics',
        'Modélisation Financière & Analyse des Risques',
        'Modelagem Financeira e Análise de Risco'
      ),
    },
    {
      id: 'energy',
      label: tr(
        'Renewable Grid & Solar Engineering',
        'Réseaux Renouvelables & Ingénierie Solaire',
        'Redes Renováveis e Engenharia Solar'
      ),
    },
    {
      id: 'agile',
      label: tr(
        'Agile Product Delivery & PMP',
        'Livraison Produit Agile & PMP',
        'Entrega Ágil de Produto e PMP'
      ),
    },
    {
      id: 'health',
      label: tr(
        'Python, SQL & Health Informatics',
        'Python, SQL & Informatique de Santé',
        'Python, SQL e Informática em Saúde'
      ),
    },
  ];

  const toggleSkill = (skillId: string) => {
    if (acquiredSkills.includes(skillId)) {
      setAcquiredSkills(acquiredSkills.filter((s) => s !== skillId));
    } else {
      setAcquiredSkills([...acquiredSkills, skillId]);
    }
  };

  const calculateDynamicScore = (baseScore: number) => {
    // Each acquired skill boosts the score by 3%, max capped at 99%
    const boost = acquiredSkills.length * 3;
    return Math.min(baseScore + boost, 99);
  };

  const filteredCareers = careers.filter((c) => {
    if (selectedIndustry !== 'all' && c.industry !== selectedIndustry) return false;
    if (selectedDemandTier !== 'all' && c.demandTier !== selectedDemandTier) return false;
    return true;
  });

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 bg-slate-900/60 p-6 sm:p-8 rounded-2xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-wider mb-1">
            <span>{tr('Core Module 02', 'Module Central 02', 'Módulo Central 02')}</span>
            <span aria-hidden="true">·</span>
            <span>
              {tr(
                'ISCO-08 & Holland Hexagonal Matching',
                'Appariement CITP-08 & Hexagonal de Holland',
                'Correspondência CIUO-08 e Hexagonal de Holland'
              )}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            {tr(
              'Occupational Matching Engine',
              'Moteur de Correspondance Professionnelle',
              'Motor de Correspondência Ocupacional'
            )}
          </h1>
          <p className="text-sm text-slate-300 mt-2 max-w-3xl leading-relaxed">
            {results ? (
              <>
                {tr(
                  'Multi-attribute congruence calculation evaluating your measured Holland vocational code (',
                  'Calcul de congruence multi-attributs évaluant votre code professionnel de Holland mesuré (',
                  'Cálculo de congruência multiatributo que avalia o seu código vocacional de Holland medido ('
                )}
                <span className="text-teal-400 font-mono font-bold">{results.riasec.hollandCode}</span>
                {tr(
                  '), Five-Factor behavioral tendencies, and GCAT cognitive learning percentile against verified economic demand profiles.',
                  '), vos tendances comportementales Big Five et votre percentile cognitif GCAT face aux profils de demande économique vérifiés.',
                  '), tendências comportamentais dos Cinco Fatores e percentil cognitivo GCAT face aos perfis de procura económica verificados.'
                )}
              </>
            ) : (
              tr(
                'Multi-attribute congruence calculation evaluating measured Holland vocational codes, Five-Factor behavioral tendencies, and GCAT cognitive percentiles against live platform occupations.',
                'Calcul de congruence multi-attributs évaluant les codes professionnels de Holland mesurés, les tendances Big Five et les percentiles cognitifs GCAT face aux métiers en direct de la plateforme.',
                'Cálculo de congruência multiatributo avaliando códigos vocacionais de Holland medidos, tendências dos Cinco Fatores e percentis cognitivos GCAT face às ocupações ativas na plataforma.'
              )
            )}
          </p>
          {(userProfile?.city ||
            userProfile?.country ||
            (userProfile?.targetIndustries && userProfile.targetIndustries.length > 0)) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-2.5">
              {(userProfile.city || userProfile.country) && (
                <span>
                  {tr('Jurisdiction Calibration:', 'Calibrage juridictionnel :', 'Calibração Jurisdicional:')}{' '}
                  <strong className="text-slate-200">{[userProfile.city, userProfile.country].filter(Boolean).join(', ')}</strong>
                </span>
              )}
              {userProfile.targetIndustries && userProfile.targetIndustries.length > 0 && (
                <span>
                  {tr('Weighted Target Sectors:', 'Secteurs cibles pondérés :', 'Setores-Alvo Ponderados:')}{' '}
                  <strong className="text-teal-300">{userProfile.targetIndustries.join(', ')}</strong>
                </span>
              )}
              <span className="font-mono text-slate-300">
                {tr('Currency:', 'Devise :', 'Moeda:')} {preferredCurrency}
              </span>
              {userProfile.extractedSkills && userProfile.extractedSkills.length > 0 && (
                <span className="text-teal-400 font-mono">
                  · {userProfile.extractedSkills.length}{' '}
                  {tr('Verified CV Skills Active', 'Compétences CV vérifiées actives', 'Competências de CV Verificadas Ativas')}
                </span>
              )}
              {settings?.emailAlerts && (
                <span className="text-emerald-400 font-mono">
                  · {tr('Career Alerts Active', 'Alertes carrière actives', 'Alertas de Carreira Ativos')}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setActiveTab(activeTab === 'matches' ? 'architecture' : 'matches')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
              activeTab === 'architecture'
                ? 'bg-teal-400 text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-200 hover:text-white'
            }`}
          >
            {activeTab === 'architecture'
              ? tr('← View Live Matches', '← Voir les correspondances', '← Ver Correspondências Ativas')
              : tr('How the Engine Works', 'Comment fonctionne le moteur', 'Como Funciona o Motor')}
          </button>
          <button
            onClick={onNavigateToRoadmap}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shadow-sm"
          >
            {t.roadmap} →
          </button>
          {onNavigateToInterviewPrep && (
            <button
              onClick={() => onNavigateToInterviewPrep(filteredCareers[0] || careers[0])}
              className="px-4 py-2.5 text-xs font-semibold text-teal-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('Mock Interview Prep', 'Entretien Simulé IA', 'Entrevista Simulada')}
            </button>
          )}
        </div>
      </div>

      {/* Engine Architecture Deep-Dive Tab */}
      {activeTab === 'architecture' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
              <span className="text-xs font-mono text-teal-400 font-bold block">
                {tr('MATHEMATICAL MODEL 01', 'MODÈLE MATHÉMATIQUE 01', 'MODELO MATEMÁTICO 01')}
              </span>
              <h2 className="text-lg font-bold text-white">
                {tr(
                  'Holland Hexagonal Distance Calculus',
                  'Calcul de Distance Hexagonale de Holland',
                  'Cálculo de Distância Hexagonal de Holland'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'We compute geometric distance across the RIASEC circumplex. Adjacent codes yield higher baseline congruence than polar opposites. Weighted multi-rank weighting produces the final congruence coefficient.',
                  'Nous calculons la distance géométrique sur le circumplex RIASEC. Les codes adjacents génèrent une congruence de base supérieure aux pôles opposés. Une pondération multi-rang produit le coefficient final.',
                  'Calculamos a distância geométrica ao longo do circumplexo RIASEC. Códigos adjacentes produzem maior congruência base do que opostos polares. A ponderação multicamada gera o coeficiente final.'
                )}
              </p>
            </div>

            <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
              <span className="text-xs font-mono text-cyan-400 font-bold block">
                {tr('MATHEMATICAL MODEL 02', 'MODÈLE MATHÉMATIQUE 02', 'MODELO MATEMÁTICO 02')}
              </span>
              <h2 className="text-lg font-bold text-white">
                {tr(
                  'Five-Factor Euclidean Fit Vector',
                  'Vecteur d’Ajustement Euclidien Big Five',
                  'Vetor de Ajuste Euclidiano dos Cinco Fatores'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'Each ISCO-08 occupational archetype possesses an empirical target Sten range. The engine computes normalized Euclidean distance across personality dimensions, ensuring candidate dispositions thrive.',
                  'Chaque archétype professionnel CITP-08 possède une plage cible empirique en Stens. Le moteur calcule la distance euclidienne normalisée sur les traits de personnalité afin de garantir l’épanouissement.',
                  'Cada arquétipo ocupacional CIUO-08 possui um intervalo Sten alvo empírico. O motor calcula a distância euclidiana normalizada entre dimensões de personalidade para garantir adequação sustentável.'
                )}
              </p>
            </div>

            <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
              <span className="text-xs font-mono text-emerald-400 font-bold block">
                {tr('MATHEMATICAL MODEL 03', 'MODÈLE MATHÉMATIQUE 03', 'MODELO MATEMÁTICO 03')}
              </span>
              <h2 className="text-lg font-bold text-white">
                {tr(
                  'GCAT Cognitive Complexity Thresholds',
                  'Seuils de Complexité Cognitive GCAT',
                  'Limiares de Complexidade Cognitiva GCAT'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'Roles requiring high abstract modeling or quantitative deduction enforce cognitive percentile suitability floors. Candidates meeting complexity floors receive accelerated readiness multipliers.',
                  'Les rôles exigeant une modélisation abstraite ou une déduction quantitative élevée appliquent des planchers de percentiles cognitifs. Les candidats atteignant ces seuils bénéficient de multiplicateurs de préparation.',
                  'Funções que exigem elevada modelagem abstrata ou dedução quantitativa aplicam pisos de percentil cognitivo. Candidatos que cumprem os limiares recebem multiplicadores de prontidão.'
                )}
              </p>
            </div>

            <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
              <span className="text-xs font-mono text-violet-400 font-bold block">
                {tr('MATHEMATICAL MODEL 04', 'MODÈLE MATHÉMATIQUE 04', 'MODELO MATEMÁTICO 04')}
              </span>
              <h2 className="text-lg font-bold text-white">
                {tr(
                  'Harmonic Trajectory & Triadic Vector',
                  'Trajectoire Harmonique & Vecteur Triadique',
                  'Trajetória Harmónica e Vetor Triádico'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'Synthesizes Inception Momentum, Structural Fortitude, and Sovereign Mastery to calculate an Inherent Potential Quotient (IPQ), forecasting educational mastery timelines and 5-year career ascent velocity.',
                  'Synthétise l’Élan Initial, la Robustesse Structurelle et la Maîtrise Souveraine pour calculer un Quotient de Potentiel Inhérent (IPQ), prévoyant les délais de maîtrise académique et la progression à 5 ans.',
                  'Sintetiza Impulso Inicial, Fortitude Estrutural e Maestria Soberana para calcular o Quociente de Potencial Inerente (IPQ), prevendo prazos de domínio académico e velocidade de ascensão em 5 anos.'
                )}
              </p>
            </div>
          </div>

          <div className="bg-slate-900 p-8 sm:p-10 rounded-2xl space-y-6">
            <h2 className="text-xl font-bold text-white">
              {tr(
                'ISCO-08 Classification & Regional Labor Market Calibration',
                'Classification CITP-08 & Calibrage du Marché du Travail Régional',
                'Classificação CIUO-08 e Calibração do Mercado de Trabalho Regional'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
              {tr(
                'Vantage maps published occupations directly to the International Standard Classification of Occupations (ISCO-08). Each verified occupation record includes multi-currency compensation bands (USD, ZAR, KES, NGN), accredited academic hubs, and international professional credentials managed through the Platform Admin registry.',
                'Vantage relie directement les métiers publiés à la Classification Internationale Type des Professions (CITP-08 / ISCO-08). Chaque fiche vérifiée inclut des fourchettes salariales multidevises (USD, ZAR, KES, NGN), des pôles académiques accrédités et des certifications gérées via le registre administrateur.',
                'A Vantage mapeia ocupações publicadas diretamente para a Classificação Internacional Uniforme de Ocupações (CIUO-08 / ISCO-08). Cada registo verificado inclui faixas salariais multimoeda (USD, ZAR, KES, NGN), polos académicos acreditados e credenciais geridas pelo registo da plataforma.'
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-xs">
              <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-teal-400 font-mono font-bold block">
                  {tr('DIGITAL & CLOUD', 'NUMÉRIQUE & CLOUD', 'DIGITAL & CLOUD')}
                </span>
                <strong className="text-white block">
                  {tr(
                    'Software, Data & Fintech Infrastructure',
                    'Logiciel, Données & Infrastructure Fintech',
                    'Software, Dados e Infraestrutura Fintech'
                  )}
                </strong>
                <p className="text-slate-400">
                  {tr(
                    'Calibrated to enterprise cloud engineering, payment networks, and cyber defense demand.',
                    'Calibré sur l’ingénierie cloud d’entreprise, les réseaux de paiement et la cyberdéfense.',
                    'Calibrado para engenharia cloud empresarial, redes de pagamento e ciberdefesa.'
                  )}
                </p>
              </div>

              <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-cyan-400 font-mono font-bold block">
                  {tr('CLEAN ENERGY & GRID', 'ÉNERGIE PROPRE & RÉSEAU', 'ENERGIA LIMPA & REDE')}
                </span>
                <strong className="text-white block">
                  {tr(
                    'Renewable Systems & Industrial Power',
                    'Systèmes Renouvelables & Énergie Industrielle',
                    'Sistemas Renováveis e Energia Industrial'
                  )}
                </strong>
                <p className="text-slate-400">
                  {tr(
                    'Calibrated to solar micro-grids, electrical engineering, and climate infrastructure deployment.',
                    'Calibré sur les micro-réseaux solaires, le génie électrique et les infrastructures climatiques.',
                    'Calibrado para microrredes solares, engenharia elétrica e infraestruturas climáticas.'
                  )}
                </p>
              </div>

              <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-emerald-400 font-mono font-bold block">
                  {tr('TRADE & LOGISTICS', 'COMMERCE & LOGISTIQUE', 'COMÉRCIO & LOGÍSTICA')}
                </span>
                <strong className="text-white block">
                  {tr(
                    'Supply Chain & Industrial Operations',
                    'Chaîne Logistique & Opérations Industrielles',
                    'Cadeia de Abastecimento e Operações Industriais'
                  )}
                </strong>
                <p className="text-slate-400">
                  {tr(
                    'Calibrated to continental trade corridors, cold-chain agri-logistics, and port operations.',
                    'Calibré sur les corridors commerciaux continentaux, la chaîne du froid et les opérations portuaires.',
                    'Calibrado para corredores comerciais continentais, cadeia de frio agrologística e operações portuárias.'
                  )}
                </p>
              </div>

              <div className="p-4 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-purple-400 font-mono font-bold block">
                  {tr('HEALTH & BIOSCIENCE', 'SANTÉ & BIOSCIENCES', 'SAÚDE & BIOCIÊNCIAS')}
                </span>
                <strong className="text-white block">
                  {tr(
                    'Clinical Data & Biomedical Engineering',
                    'Données Cliniques & Génie Biomédical',
                    'Dados Clínicos e Engenharia Biomédica'
                  )}
                </strong>
                <p className="text-slate-400">
                  {tr(
                    'Calibrated to hospital informatics, public health surveillance, and biotech operations.',
                    'Calibré sur l’informatique hospitalière, la veille sanitaire et les opérations biotechnologiques.',
                    'Calibrado para informática hospitalar, vigilância em saúde pública e operações biotecnológicas.'
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Interactive Skills Retooling Simulator */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-mono text-teal-400 font-bold uppercase block">
                  {tr(
                    'Interactive Skills Retooling Simulator',
                    'Simulateur Interactif de Montée en Compétences',
                    'Simulador Interativo de Requalificação de Competências'
                  )}
                </span>
                <p className="text-xs text-slate-300">
                  {tr(
                    'Select certifications or skills you plan to acquire to simulate real-time occupational congruence surges:',
                    'Sélectionnez les certifications ou compétences envisagées pour simuler en direct l’évolution de votre congruence :',
                    'Selecione certificações ou competências que planeia adquirir para simular ganhos de congruência em tempo real:'
                  )}
                </p>
              </div>
              {acquiredSkills.length > 0 && (
                <span className="text-xs text-teal-400 font-mono font-semibold">
                  +{acquiredSkills.length * 3}%{' '}
                  {tr('Congruence Boost Active', 'Bonus de congruence actif', 'Reforço de Congruência Ativo')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {skillBoostOptions.map((skill) => {
                const isSelected = acquiredSkills.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    onClick={() => toggleSkill(skill.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-teal-400 text-slate-950 font-semibold shadow-sm'
                        : 'bg-slate-950 text-slate-300 hover:text-white hover:bg-slate-850'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '} {skill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Global & African Youth Labor Market Reality · AI Industrial Context */}
          <div className="bg-slate-900/75 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono text-amber-300 uppercase tracking-wider font-bold block">
                  {tr(
                    'Macro Labor & AI Transition Intelligence',
                    'Intelligence Macro-Économique & Transition IA',
                    'Inteligência Macroeconómica e Transição IA'
                  )}
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {tr(
                    'Global & African Youth Labor Reality · AI Industrial Calibration',
                    'Réalité de l’Emploi des Jeunes en Afrique & dans le Monde · Calibrage IA',
                    'Realidade do Emprego Jovem Africano e Global · Calibração Industrial IA'
                  )}
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {GLOBAL_AFRICA_MACRO_BENCHMARKS.referenceYear}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-slate-400 block">
                  {tr('Africa Formal Jobs vs Entrants', 'Emplois Formels vs Entrants (Afrique)', 'Empregos Formais vs Entrantes (África)')}
                </span>
                <strong className="text-teal-300 font-mono text-sm tabular-nums">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualFormalJobsCreatedMillions}M / {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualYouthLaborEntrantsMillions}M {tr('/yr', '/an', '/ano')}
                </strong>
                <span className="text-[11px] text-slate-400 block">
                  {tr('8.3M annual formal absorption gap', '8,3 M de déficit formel annuel', 'Défice formal anual de 8,3M')}
                </span>
              </div>

              <div className="p-3.5 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-slate-400 block">
                  {tr('Expanded Africa Youth Underutilization', 'Sous-utilisation Jeunes Afrique', 'Subutilização Jovem em África')}
                </span>
                <strong className="text-amber-300 font-mono text-sm tabular-nums">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.expandedYouthUnemployedOrUnderemployedPct}%
                </strong>
                <span className="text-[11px] text-slate-400 block">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.informalWorkforcePct}% {tr('informal sector share', 'secteur informel', 'setor informal')}
                </span>
              </div>

              <div className="p-3.5 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-slate-400 block">
                  {tr('Global Youth Unemployment', 'Chômage des Jeunes Mondial', 'Desemprego Jovem Global')}
                </span>
                <strong className="text-cyan-300 font-mono text-sm tabular-nums">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.youthUnemploymentPct}%
                </strong>
                <span className="text-[11px] text-slate-400 block">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.youthNeetPct}% {tr('NEET globally', 'NEET dans le monde', 'NEET globalmente')}
                </span>
              </div>

              <div className="p-3.5 bg-slate-950/70 rounded-xl space-y-1">
                <span className="text-slate-400 block">
                  {tr('AI Workforce Transformation (2030)', 'Transformation IA (2030)', 'Transformação por IA (2030)')}
                </span>
                <strong className="text-emerald-300 font-mono text-sm tabular-nums">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.jobsTransformedByAi2030Pct}% {tr('Roles', 'Métiers', 'Funções')}
                </strong>
                <span className="text-[11px] text-slate-400 block">
                  {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.coreReskillingRequiredPct}% {tr('core reskilling shift', 'requalification requise', 'requalificação exigida')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 pt-1">
              <span className="text-slate-400 font-medium">
                {tr('High-Growth African Hubs:', 'Pôles africains en forte croissance :', 'Polos Africanos de Alto Crescimento:')}
              </span>
              {AFRICAN_YOUTH_LABOR_BENCHMARKS.slice(0, 4).map((hub) => (
                <span key={hub.countryCode} className="px-2.5 py-1 rounded-lg bg-slate-950/80 text-slate-200 font-mono">
                  {hub.countryName}: {hub.highDemandCorridors[0]}
                </span>
              ))}
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-900/70 p-4 rounded-xl text-xs w-full">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">
                {tr('Industry:', 'Secteur :', 'Indústria:')}
              </span>
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="bg-slate-950 text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="all">
                  {tr(`All Industries (${careers.length})`, `Tous les secteurs (${careers.length})`, `Todas as Indústrias (${careers.length})`)}
                </option>
                {industries.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">
                {tr('Growth Tier:', 'Niveau de demande :', 'Nível de Procura:')}
              </span>
              <select
                value={selectedDemandTier}
                onChange={(e) => setSelectedDemandTier(e.target.value)}
                className="bg-slate-950 text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="all">
                  {tr('All Market Tiers', 'Tous les niveaux de marché', 'Todos os Níveis de Mercado')}
                </option>
                {demandTiers.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => onOpenComparison(selectedForComparison)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-teal-300 font-semibold rounded-lg transition-colors flex items-center gap-2"
            >
              <span>⚖️ {tr('Compare Careers', 'Comparer les métiers', 'Comparar Carreiras')}</span>
              <span className="px-1.5 py-0.2 bg-teal-400/20 text-teal-300 rounded text-[10px] font-mono">
                {selectedForComparison.length}
              </span>
            </button>

            <div className="text-slate-500 ml-auto hidden sm:block">
              {tr(
                `Showing ${filteredCareers.length} matching occupations`,
                `${filteredCareers.length} métiers correspondants affichés`,
                `A mostrar ${filteredCareers.length} ocupações correspondentes`
              )}
            </div>
          </div>

          {/* Career Cards Grid or Empty States */}
          {!results ? (
            <div className="bg-slate-900 rounded-2xl p-10 text-center space-y-4">
              <h2 className="text-lg font-bold text-white">
                {tr(
                  'Complete Your Psychometric Assessment First',
                  'Complétez d’abord votre évaluation psychométrique',
                  'Conclua Primeiro a Sua Avaliação Psicométrica'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                {tr(
                  'Personalized ISCO-08 occupational matching requires your completed Big Five, RIASEC, and cognitive scores.',
                  'L’appariement professionnel CITP-08 personnalisé requiert vos scores complets Big Five, RIASEC et cognitifs.',
                  'A correspondência ocupacional CIUO-08 personalizada requer as suas pontuações concluídas de Big Five, RIASEC e cognitivas.'
                )}
              </p>
              {onStartAssessment && (
                <button
                  onClick={onStartAssessment}
                  className="px-6 py-3 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
                >
                  {tr(
                    'Launch Assessment Battery →',
                    'Lancer la batterie d’évaluation →',
                    'Iniciar Bateria de Avaliação →'
                  )}
                </button>
              )}
            </div>
          ) : filteredCareers.length === 0 ? (
            <div className="bg-slate-900 rounded-2xl p-10 text-center space-y-3">
              <h2 className="text-lg font-bold text-white">
                {tr('No Occupations Indexed Yet', 'Aucun métier indexé pour le moment', 'Nenhuma Ocupação Indexada Ainda')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                {careers.length === 0
                  ? tr(
                      'The live ISCO-08 occupational taxonomy is currently empty. Occupations published by the Platform Admin will appear here with congruence scores.',
                      'La taxonomie professionnelle CITP-08 est actuellement vide. Les métiers publiés par l’administration apparaîtront ici avec leurs scores de congruence.',
                      'A taxonomia ocupacional CIUO-08 está atualmente vazia. As ocupações publicadas pela administração aparecerão aqui com pontuações de congruência.'
                    )
                  : tr(
                      'No occupations match your selected industry or growth tier filters.',
                      'Aucun métier ne correspond aux filtres de secteur ou de demande sélectionnés.',
                      'Nenhuma ocupação corresponde aos filtros de indústria ou nível de procura selecionados.'
                    )}
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            {filteredCareers.map((career) => {
              const dynamicScore = calculateDynamicScore(career.overallMatchScore);

              return (
                <div
                  key={career.id}
                  className="bg-slate-900 rounded-2xl p-7 flex flex-col justify-between hover:bg-slate-850 transition-all shadow-sm group"
                >
                  <div>
                    {/* Meta header */}
                    <div className="flex items-center justify-between gap-4 mb-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{tr('ISCO-08:', 'CITP-08 :', 'CIUO-08:')} {career.iscoCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-teal-400">{career.demandTier}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">{tr('Match', 'Score', 'Ajuste')}</span>
                        <span className="text-base font-bold text-teal-400 font-mono tabular-nums">
                          {dynamicScore}%
                        </span>
                      </div>
                    </div>

                    <h2 className="text-lg font-bold text-white mb-1 group-hover:text-teal-300 transition-colors">
                      {career.title}
                    </h2>

                    <span className="text-xs text-slate-400 block mb-3 font-medium">
                      {career.industry}
                    </span>

                    <p className="text-xs text-slate-300 leading-relaxed mb-4 line-clamp-2">
                      {career.jobDescription}
                    </p>

                    {/* Score breakdown strip */}
                    <div className="grid grid-cols-4 gap-2 p-3 bg-slate-950/70 rounded-xl text-[11px] mb-4 text-center">
                      <div>
                        <span className="text-slate-500 block">RIASEC</span>
                        <span className="text-slate-200 font-mono font-medium">{career.riasecCongruencePct}%</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">{tr('Personality', 'Personnalité', 'Personalidade')}</span>
                        <span className="text-slate-200 font-mono font-medium">{career.personalityFitPct}%</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">{tr('Cognitive', 'Cognitif', 'Cognitivo')}</span>
                        <span className="text-slate-200 font-mono font-medium">{career.cognitiveSuitabilityPct}%</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">{tr('Skills', 'Compétences', 'Competências')}</span>
                        <span className="text-teal-400 font-mono font-medium">
                          {Math.min(career.skillsReadinessPct + acquiredSkills.length * 5, 99)}%
                        </span>
                      </div>
                    </div>

                    {/* Predictive Trajectory & Harmonic Congruence Indicator */}
                    {showForecasts && career.predictiveForecast && (
                      <div className="mb-4 p-3 bg-teal-950/20 rounded-xl space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-teal-300 font-semibold flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                            {tr('Educational Success Forecast', 'Prévision de Réussite Académique', 'Previsão de Sucesso Académico')}
                          </span>
                          <span className="font-mono text-teal-300 font-bold">
                            {career.predictiveForecast.educationalSuccessProbability}%{' '}
                            {tr('Probable', 'Probable', 'Provável')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>
                            {tr('Mastery Horizon:', 'Horizon de maîtrise :', 'Horizonte de Domínio:')}{' '}
                            ~{career.predictiveForecast.projectedMasteryMonths} {tr('mo', 'mois', 'meses')}
                          </span>
                          <span>
                            {tr('Harmonic Resonance:', 'Résonance harmonique :', 'Ressonância Harmónica:')}{' '}
                            {career.predictiveForecast.harmonicResonanceScore}%
                          </span>
                        </div>
                        {(career.predictiveForecast.aiAugmentationFitPct !== undefined ||
                          career.predictiveForecast.automationResiliencePct !== undefined) && (
                          <div className="flex items-center justify-between text-[10px] pt-1 text-cyan-300 font-mono">
                            <span>
                              {tr('AI Multiplier Fit:', 'Multiplicateur IA :', 'Multiplicador IA:')}{' '}
                              <strong>{career.predictiveForecast.aiAugmentationFitPct ?? 75}%</strong>
                            </span>
                            <span>
                              {tr('Automation Resilience:', 'Résilience IA :', 'Resiliência Automação:')}{' '}
                              <strong className="text-emerald-300">
                                {career.predictiveForecast.automationResiliencePct ?? 78}%
                              </strong>
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Compensation preview */}
                    <div className="text-xs text-slate-400 mb-4">
                      <span>{tr(`Entry Benchmark (${preferredCurrency}):`, `Référence d’entrée (${preferredCurrency}) :`, `Referência Inicial (${preferredCurrency}):`)} </span>
                      <span className="text-white font-mono font-semibold">
                        {career.salaryEstimates[currencyKey] || career.salaryEstimates.usd || tr('Custom Market Band', 'Fourchette personnalisée', 'Faixa Personalizada')}
                      </span>
                      {currencyKey !== 'usd' && career.salaryEstimates.usd && (
                        <span className="text-slate-500"> ({career.salaryEstimates.usd})</span>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (selectedForComparison.includes(career.id)) {
                            setSelectedForComparison(selectedForComparison.filter((id) => id !== career.id));
                          } else {
                            setSelectedForComparison([...selectedForComparison.slice(0, 2), career.id]);
                          }
                        }}
                        className={`px-3 py-1.5 text-[11px] rounded-lg transition-colors font-medium flex items-center gap-1.5 ${
                          selectedForComparison.includes(career.id)
                            ? 'bg-teal-400 text-slate-950 font-bold'
                            : 'bg-slate-950 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>
                          {selectedForComparison.includes(career.id)
                            ? tr('✓ In Compare', '✓ Comparé', '✓ Comparado')
                            : tr('+ Compare', '+ Comparer', '+ Comparar')}
                        </span>
                      </button>

                      <button
                        onClick={() => onOpenCareerDetail(career)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors"
                      >
                        {tr('Deep Dive', 'Explorer', 'Analisar')}
                      </button>
                      {onNavigateToInterviewPrep && (
                        <button
                          onClick={() => onNavigateToInterviewPrep(career)}
                          className="px-3 py-1.5 text-xs font-medium text-teal-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                        >
                          {tr('Practice Interview', 'Entretien IA', 'Praticar Entrevista')}
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => onSelectCareerForRoadmap(career)}
                      className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors shadow-sm"
                    >
                      {tr('Select for Roadmap', 'Choisir comme feuille de route', 'Selecionar para Roteiro')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </>
      )}
    </div>
  );
};
