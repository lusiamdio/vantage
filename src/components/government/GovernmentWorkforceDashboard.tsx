/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage National Government Workforce Intelligence Console (B2G)
 * Macro labor-market indicators, youth career aspiration vs demand mismatches, and regional talent distribution.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { GovernmentWorkforceMetrics } from '../../types';
import { fetchGovernmentLiveRollup } from '../../services/supabase';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';
import {
  GLOBAL_AFRICA_MACRO_BENCHMARKS,
  AFRICAN_YOUTH_LABOR_BENCHMARKS,
  AI_INDUSTRIAL_SECTOR_SHIFTS,
  getLocalizedLaborText,
} from '../../data/laborMarketKnowledge';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface GovernmentWorkforceDashboardProps {
  govIndicators?: Record<string, GovernmentWorkforceMetrics>;
  compactTables?: boolean;
  language?: SupportedLanguage;
}

export const GovernmentWorkforceDashboard: React.FC<GovernmentWorkforceDashboardProps> = ({
  govIndicators = {},
  compactTables = false,
  language: languageProp,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = languageProp || ctxLanguage;
  const t = getTranslator(language);
  const dateLocale = language === 'fr' ? 'fr-FR' : language === 'pt' ? 'pt-PT' : 'en-US';
  const countryKeys = Object.keys(govIndicators);
  const [selectedCountryKey, setSelectedCountryKey] = useState<string>(countryKeys[0] || '');
  const [grantBudgetMillionUsd, setGrantBudgetMillionUsd] = useState<number>(25);
  const [liveRollup, setLiveRollup] = useState<{
    totalConsentedAssessments: number;
    countries: Array<{
      countryName: string;
      assessedCandidates: number;
      avgCognitivePercentile: number;
      avgEqScore: number | null;
      dominantHollandLetter: string;
    }>;
    generatedAt: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetchGovernmentLiveRollup().then((res) => {
      if (active && res) setLiveRollup(res);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (countryKeys.length > 0 && (!selectedCountryKey || !govIndicators[selectedCountryKey])) {
      setSelectedCountryKey(countryKeys[0]);
    }
  }, [countryKeys, selectedCountryKey, govIndicators]);

  const metrics = selectedCountryKey
    ? govIndicators[selectedCountryKey] || govIndicators[countryKeys[0]]
    : govIndicators[countryKeys[0]];

  const estimatedTraineesRetooled = grantBudgetMillionUsd * 3400;
  const estimatedDeficitReductionPct = Math.min(Math.round((grantBudgetMillionUsd / 60) * 45), 45);

  const quarterlyTrendData = useMemo(() => {
    if (!metrics) return [];
    const base = metrics.totalYouthAssessed || 1000;
    const avgGap =
      metrics.criticalShortageOccupations.length > 0
        ? Math.round(
            metrics.criticalShortageOccupations.reduce((s, o) => s + o.nationalDeficitPct, 0) /
              metrics.criticalShortageOccupations.length
          )
        : 24;
    return [
      { quarter: 'T1 2026', assessedTalent: Math.round(base * 0.72), projectedDeficitPct: avgGap },
      { quarter: 'T2 2026', assessedTalent: Math.round(base * 0.85), projectedDeficitPct: Math.max(4, Math.round(avgGap * 0.91)) },
      { quarter: 'T3 2026', assessedTalent: base, projectedDeficitPct: Math.max(4, Math.round(avgGap * 0.82)) },
      {
        quarter: tr('Q4 2026 (Proj.)', 'T4 2026 (Prév.)', 'T4 2026 (Prev.)'),
        assessedTalent: base + estimatedTraineesRetooled,
        projectedDeficitPct: Math.max(2, Math.round(avgGap * (1 - estimatedDeficitReductionPct / 100))),
      },
    ];
  }, [metrics, estimatedTraineesRetooled, estimatedDeficitReductionPct, tr]);

  const LiveRollupSection = liveRollup ? (
    <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono text-emerald-400 uppercase font-bold tracking-wider block mb-0.5">
            {tr('Live Anonymized Research Telemetry', 'Télémétrie de recherche anonymisée en direct', 'Telemetria de Investigação Anonimizada em Direto')}
          </span>
          <h2 className="text-base font-bold text-white">
            {tr(
              `Consented Candidate Workforce Rollup (${liveRollup.totalConsentedAssessments.toLocaleString()} Assessments)`,
              `Synthèse des candidats consentants (${liveRollup.totalConsentedAssessments.toLocaleString()} évaluations)`,
              `Agregado de Candidatos Consentidos (${liveRollup.totalConsentedAssessments.toLocaleString()} Avaliações)`
            )}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Aggregated strictly from candidates who enabled research anonymization in platform settings. Zero PII exposed.',
              'Agrégé uniquement à partir des candidats ayant activé l’anonymisation de recherche dans les paramètres. Aucune donnée personnelle exposée.',
              'Agregado estritamente a partir de candidatos que ativaram a anonimização de investigação nas definições. Zero dados pessoais expostos.'
            )}
          </p>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          {tr('Updated:', 'Mis à jour :', 'Atualizado:')} {new Date(liveRollup.generatedAt).toLocaleTimeString(dateLocale)}
        </span>
      </div>

      {liveRollup.countries.length === 0 ? (
        <div className="p-5 bg-slate-950/60 rounded-xl text-xs text-slate-400 text-center">
          {tr(
            'No consented candidate telemetry submitted yet. Live aggregations appear here automatically as candidates complete assessments.',
            'Aucune télémétrie de candidat consentant soumise pour l’instant. Les agrégations en direct apparaîtront ici dès que les candidats termineront leurs bilans.',
            'Ainda não foi submetida telemetria consentida. As agregações em direto aparecem aqui automaticamente à medida que os candidatos concluem as avaliações.'
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {liveRollup.countries.map((c) => (
            <div key={c.countryName} className="p-4 bg-slate-950/70 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">{c.countryName}</span>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {c.assessedCandidates} {tr('Assessed', 'Évalués', 'Avaliados')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                <div>
                  <span className="text-[10px] text-slate-500 block">{tr('Mean Cog %', 'Moy. Cog %', 'Média Cog %')}</span>
                  <span className="font-mono text-cyan-300 font-bold">{c.avgCognitivePercentile}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">{tr('Mean ESII', 'Moy. ESII', 'Média ESII')}</span>
                  <span className="font-mono text-teal-300 font-bold">
                    {c.avgEqScore !== null ? `${c.avgEqScore}/100` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">{tr('Top Code', 'Code dom.', 'Código Top')}</span>
                  <span className="font-mono text-white font-bold">{c.dominantHollandLetter}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  ) : null;

  const ContinentalMacroObservatory = (
    <div className="space-y-6">
      {/* Macro KPIs */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono text-amber-300 uppercase font-bold tracking-wider block mb-0.5">
              {tr(
                'Global & African Macroeconomic Reference · 2025–2026',
                'Référentiel Macro-Économique Mondial & Africain · 2025–2026',
                'Referencial Macroeconómico Global e Africano · 2025–2026'
              )}
            </span>
            <h2 className="text-lg font-bold text-white">
              {tr(
                'Continental Youth Unemployment, Formal Absorption & AI-Transition Observatory',
                'Observatoire Continental du Chômage des Jeunes, Emploi Formel & Transition IA',
                'Observatório Continental do Desemprego Jovem, Emprego Formal e Transição IA'
              )}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.sources}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div className="p-4 bg-slate-950/75 rounded-xl space-y-1">
            <span className="text-slate-400 block">
              {tr('Global Youth Unemployment', 'Chômage Jeunes Mondial', 'Desemprego Jovem Global')}
            </span>
            <strong className="text-2xl font-bold text-cyan-300 font-mono tabular-nums">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.youthUnemploymentPct}%
            </strong>
            <span className="text-[11px] text-slate-400 block">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.youthNeetPct}% {tr('Global NEET share', 'taux NEET mondial', 'taxa NEET global')}
            </span>
          </div>

          <div className="p-4 bg-slate-950/75 rounded-xl space-y-1">
            <span className="text-slate-400 block">
              {tr('Africa Population Under 25', 'Population Africaine < 25 ans', 'População Africana < 25 anos')}
            </span>
            <strong className="text-2xl font-bold text-teal-300 font-mono tabular-nums">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.populationUnder25Pct}%
            </strong>
            <span className="text-[11px] text-slate-400 block">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualYouthLaborEntrantsMillions}M {tr('new entrants/yr', 'entrants/an', 'entrantes/ano')}
            </span>
          </div>

          <div className="p-4 bg-slate-950/75 rounded-xl space-y-1">
            <span className="text-slate-400 block">
              {tr('Formal Wage Absorption Gap', 'Déficit d’Emplois Formels', 'Défice de Emprego Formal')}
            </span>
            <strong className="text-2xl font-bold text-rose-400 font-mono tabular-nums">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualFormalJobDeficitMillions}M/yr
            </strong>
            <span className="text-[11px] text-slate-400 block">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualFormalJobsCreatedMillions}M {tr('formal jobs vs 11.5M entrants', 'emplois vs 11,5 M entrants', 'empregos vs 11,5M entrantes')}
            </span>
          </div>

          <div className="p-4 bg-slate-950/75 rounded-xl space-y-1">
            <span className="text-slate-400 block">
              {tr('Expanded Youth Underemployment', 'Sous-emploi Jeunes Élargi', 'Subemprego Jovem Alargado')}
            </span>
            <strong className="text-2xl font-bold text-amber-300 font-mono tabular-nums">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.expandedYouthUnemployedOrUnderemployedPct}%
            </strong>
            <span className="text-[11px] text-slate-400 block">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.informalWorkforcePct}% {tr('informal employment', 'emploi informel', 'emprego informal')}
            </span>
          </div>

          <div className="p-4 bg-slate-950/75 rounded-xl space-y-1">
            <span className="text-slate-400 block">
              {tr('AI Job Transformation (2030)', 'Transformation IA (2030)', 'Transformação IA (2030)')}
            </span>
            <strong className="text-2xl font-bold text-emerald-300 font-mono tabular-nums">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.jobsTransformedByAi2030Pct}%
            </strong>
            <span className="text-[11px] text-slate-400 block">
              {GLOBAL_AFRICA_MACRO_BENCHMARKS.global.coreReskillingRequiredPct}% {tr('core skill disruption', 'mutation des compétences', 'mudança de competências')}
            </span>
          </div>
        </div>

        {/* 10-Country BarChart */}
        <div className="pt-2">
          <h3 className="text-sm font-bold text-white mb-1">
            {tr(
              'Key African Economies: Youth Unemployment vs. Expanded Underutilization & AI Readiness',
              'Économies Africaines Clés : Chômage des Jeunes vs Sous-utilisation & Préparation IA',
              'Principais Economias Africanas: Desemprego Jovem vs. Subutilização e Prontidão IA'
            )}
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            {tr(
              'Contrasting narrow ILO youth unemployment against expanded underemployment/NEET and national AI ecosystem readiness (0–100).',
              'Comparaison entre le chômage BIT strict, le sous-emploi élargi et l’indice national de préparation à l’IA (0–100).',
              'Contraste entre desemprego OIT restrito, subemprego alargado e índice nacional de prontidão para IA (0–100).'
            )}
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={AFRICAN_YOUTH_LABOR_BENCHMARKS} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                <XAxis dataKey="countryName" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar
                  dataKey="headlineYouthUnemploymentPct"
                  name={tr('Youth Unemp. (ILO %)', 'Chômage Jeunes (BIT %)', 'Desemp. Jovem (OIT %)')}
                  fill="#fb7185"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expandedYouthUnderemploymentPct"
                  name={tr('Expanded Underutilized %', 'Sous-emploi Élargi %', 'Subemprego Alargado %')}
                  fill="#fbbf24"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="aiReadinessIndex"
                  name={tr('AI Readiness Index', 'Indice Préparation IA', 'Índice Prontidão IA')}
                  fill="#2dd4bf"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Borderless 10-Country Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-3 px-3 font-medium rounded-l-lg">{tr('Country', 'Pays', 'País')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('Youth Unemp.', 'Chôm. Jeunes', 'Desemp. Jovem')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('Expanded Underemp.', 'Sous-emploi Élargi', 'Subemp. Alargado')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('Informal %', 'Informel %', 'Informal %')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('AI Index', 'Indice IA', 'Índice IA')}</th>
                <th className="py-3 px-3 font-medium">{tr('High-Demand Corridors', 'Filières Prioritaires', 'Corredores de Procura')}</th>
                <th className="py-3 px-3 font-medium rounded-r-lg">{tr('Strategic Opportunity Note', 'Note Stratégique', 'Nota Estratégica')}</th>
              </tr>
            </thead>
            <tbody>
              {AFRICAN_YOUTH_LABOR_BENCHMARKS.map((row) => {
                const cellPad = compactTables ? 'py-2' : 'py-3';
                return (
                  <tr key={row.countryCode} className="hover:bg-slate-850/60 transition-colors">
                    <td className={`${cellPad} px-3 font-semibold text-white whitespace-nowrap`}>
                      {row.countryName}
                      <span className="block text-[10px] text-slate-400 font-normal">{row.annualYouthEntrantsApprox}</span>
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-right text-rose-400 font-semibold tabular-nums`}>
                      {row.headlineYouthUnemploymentPct}%
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-right text-amber-300 font-semibold tabular-nums`}>
                      {row.expandedYouthUnderemploymentPct}%
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-right text-slate-300 tabular-nums`}>
                      {row.informalEmploymentPct}%
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-right text-teal-400 font-bold tabular-nums`}>
                      {row.aiReadinessIndex}/100
                    </td>
                    <td className={`${cellPad} px-3 text-cyan-300`}>
                      {row.highDemandCorridors.slice(0, 2).join(' · ')}
                    </td>
                    <td className={`${cellPad} px-3 text-slate-300 max-w-xs`}>
                      {getLocalizedLaborText(row.strategicOpportunityNote, language)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Industrial Sector Shift Matrix */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div>
          <span className="text-[11px] font-mono text-teal-400 uppercase font-bold tracking-wider block mb-0.5">
            {tr('AI Industrial Restructuring Matrix', 'Matrice de Restructuration Industrielle IA', 'Matriz de Reestruturação Industrial por IA')}
          </span>
          <h3 className="text-base font-bold text-white">
            {tr(
              'Sector Automation Exposure vs. AI-Augmented Demand Growth',
              'Exposition à l’Automatisation vs Croissance Augmentée par l’IA',
              'Exposição à Automação vs. Crescimento Aumentado por IA'
            )}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {AI_INDUSTRIAL_SECTOR_SHIFTS.map((shift) => (
            <div key={shift.id} className="p-4 bg-slate-950/75 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <strong className="text-white text-sm leading-snug">{getLocalizedLaborText(shift.sector, language)}</strong>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-900 text-teal-300 shrink-0">
                  {shift.africanDemandUrgency}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px] bg-slate-900/70 p-2.5 rounded-lg">
                <div>
                  <span className="text-slate-400 block">{tr('Routine Exposure', 'Exposition Tâches', 'Exposição Rotina')}</span>
                  <strong className="text-amber-300">{shift.automationExposurePct}%</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">{tr('AI Growth Delta', 'Croissance IA', 'Delta Crescimento IA')}</span>
                  <strong className={shift.augmentationGrowthPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {shift.augmentationGrowthPct >= 0 ? `+${shift.augmentationGrowthPct}%` : `${shift.augmentationGrowthPct}%`}
                  </strong>
                </div>
              </div>
              <p className="text-slate-300 leading-relaxed">{getLocalizedLaborText(shift.keyGuidance, language)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (countryKeys.length === 0 || !metrics) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-8">
        {ContinentalMacroObservatory}
        {LiveRollupSection}
        <div className="py-6 flex items-center justify-center">
          <div className="w-full max-w-xl bg-slate-900 rounded-3xl p-8 sm:p-10 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-400/15 text-emerald-300 flex items-center justify-center text-xl font-bold mx-auto font-mono">
              B2G
            </div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold block">
              {tr('National Workforce Registry Empty', 'Registre national de main-d’œuvre vide', 'Registo Nacional de Força de Trabalho Vazio')}
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {tr('No Sovereign Workforce Indicators Published Yet', 'Aucun indicateur souverain publié pour l’instant', 'Nenhum Indicador Soberano Publicado Ainda')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {tr(
                'National labor-market indicators, regional TVET metrics, and occupation shortages published via the Platform Admin Console will appear here immediately.',
                'Les indicateurs nationaux du marché du travail, les métriques EFTP régionales et les déficits publiés via la console d’administration apparaîtront ici immédiatement.',
                'Os indicadores nacionais do mercado de trabalho, métricas regionais de EFTP e carências ocupacionais publicados na Consola Admin aparecerão aqui de imediato.'
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Prepare chart data for Youth Aspiration vs Market Demand
  const mismatchChartData = (metrics.youthCareerAspirationVsMarketDemand || []).map((item) => ({
    sector: item.sector,
    youthInterestPct: item.youthInterestPct,
    marketOpeningsPct: item.marketOpeningsPct,
  }));

  const maxRegionalYouth = Math.max(1, ...metrics.regions.map((r) => r.assessedYouth || 1));

  const handleExportBrief = () => {
    const briefContent = `${tr('VANTAGE NATIONAL WORKFORCE & SKILLS-GAP INTELLIGENCE BRIEF', 'NOTE D’INTELLIGENCE NATIONALE VANTAGE SUR L’EMPLOI & LES COMPÉTENCES', 'RESUMO NACIONAL VANTAGE DE INTELIGÊNCIA DE FORÇA DE TRABALHO')}
${tr('Country:', 'Pays :', 'País:')} ${selectedCountryKey.toUpperCase()}
${tr('Generated:', 'Généré le :', 'Gerado em:')} ${new Date().toISOString()}
${tr('Total Assessed Youth:', 'Jeunes évalués :', 'Total de Jovens Avaliados:')} ${metrics.totalYouthAssessed.toLocaleString()}
${tr('Active Surveys:', 'Enquêtes actives :', 'Inquéritos Ativos:')} ${metrics.activeLaborSurveys}
${tr('Regions Monitored:', 'Régions suivies :', 'Regiões Monitorizadas:')} ${metrics.regions.length}

${tr('CRITICAL SHORTAGE OCCUPATIONS:', 'MÉTIERS EN PÉNURIE CRITIQUE :', 'OCUPAÇÕES COM CARÊNCIA CRÍTICA:')}
${metrics.criticalShortageOccupations.map((c) => `- ${c.title} (${tr('Sector', 'Secteur', 'Setor')}: ${c.sector}): ${c.nationalDeficitPct}% ${tr('National Deficit', 'Déficit national', 'Défice Nacional')}. ${tr('Advisory', 'Recommandation', 'Recomendação')}: ${c.recommendedCurriculumReform}`).join('\n')}

${tr('REGIONAL WORKFORCE DISTRIBUTION:', 'RÉPARTITION RÉGIONALE DE LA MAIN-D’ŒUVRE :', 'DISTRIBUIÇÃO REGIONAL DA FORÇA DE TRABALHO:')}
${metrics.regions.map((r) => `- ${r.regionName}: ${r.assessedYouth.toLocaleString()} ${tr('Youth Assessed', 'jeunes évalués', 'jovens avaliados')}, ${r.youthUnemploymentPct}% ${tr('Unemployment', 'chômage', 'desemprego')}, ${tr('Top Need', 'Besoin prioritaire', 'Necessidade prioritária')}: ${r.topEmergingNeed}`).join('\n')}
`;

    const blob = new Blob([briefContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Vantage_National_Brief_${selectedCountryKey.toUpperCase()}_2026.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <span>{tr('Public Sector Infrastructure', 'Infrastructure secteur public', 'Infraestrutura do Setor Público')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('National Labor Intelligence (B2G)', 'Intelligence nationale du travail (B2G)', 'Inteligência Laboral Nacional (B2G)')}</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-400 font-medium">
              {tr('POPIA / NDPA Compliant Aggregations', 'Agrégations conformes POPIA / NDPA', 'Agregações Conformes com POPIA / NDPA')}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.govTitle || tr('National Workforce & Skills-Gap Intelligence Console', 'Console Nationale d’Emploi & Déficits de Compétences', 'Consola Nacional de Emprego e Défice de Competências')}
          </h1>

          <p className="text-sm text-slate-400 mt-2 max-w-3xl leading-relaxed">
            {t.govSubtitle ||
              tr(
                'Real-time demographic psychometric mapping, regional talent supply/demand balancing, and evidence-based TVET/university curriculum intervention guidance.',
                'Cartographie psychométrique démographique en temps réel, équilibre offre/demande régionale et réforme des programmes EFTP/universitaires.',
                'Mapeamento psicométrico demográfico em tempo real, equilíbrio regional entre oferta e procura e reforma curricular universitária/TVET.'
              )}
          </p>
        </div>

        {/* Action & Country Selector */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={handleExportBrief}
            className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-lg transition-colors whitespace-nowrap"
          >
            {tr('Export Policy Brief ↓', 'Exporter la note d’orientation ↓', 'Exportar Nota de Política ↓')}
          </button>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400 font-medium whitespace-nowrap">
              {tr('Focus:', 'Pays :', 'Foco:')}
            </label>
            <select
              value={selectedCountryKey}
              onChange={(e) => setSelectedCountryKey(e.target.value)}
              className="bg-slate-900 text-xs text-white rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-teal-400 font-semibold"
            >
              {countryKeys.map((key) => (
                <option key={key} value={key}>
                  {govIndicators[key].countryName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Live Anonymized Candidate Rollup */}
      {LiveRollupSection}

      {/* Continental Africa & Global Youth Unemployment + AI Transition Observatory */}
      {ContinentalMacroObservatory}

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Total Assessed Youth & Learners', 'Total des jeunes & apprenants évalués', 'Total de Jovens e Formandos Avaliados')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {metrics.totalYouthAssessed.toLocaleString()}
          </div>
          <span className="text-xs text-teal-400 mt-2 block">
            {tr(
              `Representing ${metrics.regions.length} administrative economic zones`,
              `Représentant ${metrics.regions.length} zones économiques administratives`,
              `Representando ${metrics.regions.length} zonas económicas administrativas`
            )}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Active Longitudinal Labor Surveys', 'Enquêtes longitudinales actives sur l’emploi', 'Inquéritos Longitudinais Ativos ao Trabalho')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-cyan-400 font-mono tabular-nums">
            {metrics.activeLaborSurveys} {tr('Surveys', 'Enquêtes', 'Inquéritos')}
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {tr('National Employment Service & TVET Authority', 'Service national de l’emploi & autorité EFTP', 'Serviço Nacional de Emprego e Autoridade EFTP')}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Priority Critical Shortage Roles', 'Métiers en pénurie critique prioritaire', 'Funções Prioritárias com Carência Crítica')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-rose-400 font-mono tabular-nums">
            {metrics.criticalShortageOccupations.length} {tr('National Deficits', 'Déficits nationaux', 'Défices Nacionais')}
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {tr('Urgent vocational retooling required', 'Reconversion professionnelle urgente requise', 'Requalificação vocacional urgente necessária')}
          </span>
        </div>
      </div>

      {/* TVET Intervention Grant Allocation Simulator */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-teal-400 uppercase font-bold tracking-wider block mb-0.5">
              {tr('Policy Planning Model', 'Modèle de planification des politiques', 'Modelo de Planeamento de Políticas')}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {tr('TVET Retooling Grant Allocation & Impact Estimator', 'Allocation de subventions EFTP & estimateur d’impact', 'Alocação de Subsídios EFTP e Estimador de Impacto')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Simulate multilateral development grant impact on national occupational deficit closure.',
                'Simulez l’impact des subventions multilatérales sur la résorption du déficit national de compétences.',
                'Simule o impacto de subvenções multilaterais na redução do défice ocupacional nacional.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-6 bg-slate-950/70 p-4 rounded-xl shrink-0">
            <div>
              <span className="text-[11px] text-slate-500 block">{tr('TRAINEES UPSKILLED', 'APPRENANTS FORMÉS', 'FORMANDOS QUALIFICADOS')}</span>
              <span className="text-base font-bold text-teal-400 font-mono tabular-nums">
                ~{estimatedTraineesRetooled.toLocaleString()} {tr('Youth', 'Jeunes', 'Jovens')}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">{tr('DEFICIT REDUCTION', 'RÉDUCTION DU DÉFICIT', 'REDUÇÃO DO DÉFICE')}</span>
              <span className="text-base font-bold text-cyan-400 font-mono tabular-nums">
                -{estimatedDeficitReductionPct}% {tr('Deficit', 'Déficit', 'Défice')}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs text-slate-400 font-mono">
            <span>
              {tr(
                `Allocated Vocational Budget: $${grantBudgetMillionUsd} Million USD`,
                `Budget professionnel alloué : ${grantBudgetMillionUsd} M$ USD`,
                `Orçamento Vocacional Alocado: ${grantBudgetMillionUsd} M$ USD`
              )}
            </span>
            <span>
              {tr(
                'Est. Cost per Retooled Citizen: ~$295 USD',
                'Coût est. par citoyen formé : ~295 $ USD',
                'Custo est. por cidadão requalificado: ~295 $ USD'
              )}
            </span>
          </div>
          <input
            type="range"
            min="5"
            max="60"
            step="5"
            value={grantBudgetMillionUsd}
            onChange={(e) => setGrantBudgetMillionUsd(parseInt(e.target.value))}
            className="w-full accent-teal-400 h-2 bg-slate-950 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-500 font-mono">
            <span>{tr('$5M (Pilot Regional Scheme)', '5 M$ (Programme pilote régional)', '$5M (Programa Piloto Regional)')}</span>
            <span>{tr('$25M (Standard National Program)', '25 M$ (Programme national standard)', '$25M (Programa Nacional Padrão)')}</span>
            <span>{tr('$60M (World Bank / AfDB Multi-Year Compact)', '60 M$ (Pacte pluriannuel BM / BAD)', '$60M (Pacto Plurianual BM / BAD)')}</span>
          </div>
        </div>
      </div>

      {/* Dual Chart Grid: Youth Aspiration Mismatch + Multi-Quarter Supply Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-bold text-white">
                {tr('Youth Aspirations vs. Economic Openings', 'Aspirations des jeunes vs. débouchés économiques', 'Aspirações dos Jovens vs. Vagas Económicas')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr(
                  'Detects systemic labor supply mismatches across priority sectors',
                  'Détecte les déséquilibres systémiques entre offre et demande dans les secteurs prioritaires',
                  'Deteta desajustamentos sistémicos na oferta de trabalho em setores prioritários'
                )}
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mismatchChartData} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                <XAxis dataKey="sector" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis stroke="#64748b" domain={[0, 50]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar
                  dataKey="youthInterestPct"
                  name={tr('Youth Aspiration %', 'Aspirations jeunes %', 'Aspiração dos Jovens %')}
                  fill="#38bdf8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="marketOpeningsPct"
                  name={tr('Market Demand %', 'Demande du marché %', 'Procura de Mercado %')}
                  fill="#2dd4bf"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-base font-bold text-white">
              {tr('Multi-Quarter Workforce & TVET Intervention Trajectory', 'Trajectoire trimestrielle de la main-d’œuvre & EFTP', 'Trajetória Trimestral de Força de Trabalho e Intervenção EFTP')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                `Baseline assessment expansion and modeled Q4 deficit closure under $${grantBudgetMillionUsd}M TVET grant`,
                `Expansion des évaluations et résorption modélisée du déficit au T4 avec ${grantBudgetMillionUsd} M$ EFTP`,
                `Expansão da avaliação de base e redução modelada do défice no T4 com subsídio EFTP de $${grantBudgetMillionUsd}M`
              )}
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={quarterlyTrendData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <XAxis dataKey="quarter" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="assessedTalent"
                  name={tr('Assessed Talent', 'Talents évalués', 'Talento Avaliado')}
                  stroke="#2dd4bf"
                  fill="#2dd4bf"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Regional Talent Density SVG Bubble Grid & Table */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-base font-bold text-white mb-1">
            {tr('Sub-National Regional Workforce Distribution', 'Répartition régionale infranationale des talents', 'Distribuição Regional Subnacional da Força de Trabalho')}
          </h2>
          <p className="text-xs text-slate-400">
            {tr(
              'Spatial density map and granular provincial breakdowns identifying local talent density and targeted interventions.',
              'Carte de densité et ventilation provinciale identifiant le vivier local de talents et les interventions ciblées.',
              'Mapa de densidade espacial e detalhe provincial identificando a concentração local de talentos e intervenções direcionadas.'
            )}
          </p>
        </div>

        {metrics.regions.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {metrics.regions.map((reg) => {
              const ratio = Math.round(((reg.assessedYouth || 0) / maxRegionalYouth) * 100);
              return (
                <div key={reg.regionName} className="p-4 rounded-xl bg-slate-950/70 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{reg.regionName}</span>
                    <span className="text-[11px] font-mono text-teal-400">{reg.stemInterestPct}% STEM</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full"
                      style={{ width: `${Math.max(8, ratio)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>{reg.assessedYouth.toLocaleString()} {tr('assessed', 'évalués', 'avaliados')}</span>
                    <span className="text-rose-400">{reg.youthUnemploymentPct}% {tr('unemp.', 'chôm.', 'desemp.')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/40">
                <th className="py-3 px-3 font-medium rounded-l-lg">{tr('Province / Region', 'Province / Région', 'Província / Região')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('Youth Assessed', 'Jeunes évalués', 'Jovens Avaliados')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('Unemployment Rate', 'Taux de chômage', 'Taxa de Desemprego')}</th>
                <th className="py-3 px-3 font-medium text-right">{tr('STEM Aptitude %', 'Aptitude STEM %', 'Aptidão STEM %')}</th>
                <th className="py-3 px-3 font-medium">{tr('Critical Emerging Need', 'Besoin émergent critique', 'Necessidade Emergente Crítica')}</th>
                <th className="py-3 px-3 font-medium rounded-r-lg">{tr('Policy Recommendation', 'Recommandation politique', 'Recomendação de Política')}</th>
              </tr>
            </thead>
            <tbody>
              {metrics.regions.map((reg) => {
                const cellPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={reg.regionName} className="hover:bg-slate-850/60 transition-colors">
                    <td className={`${cellPad} px-3 font-semibold text-white`}>{reg.regionName}</td>
                    <td className={`${cellPad} px-3 font-mono text-right text-slate-300 tabular-nums`}>
                      {reg.assessedYouth.toLocaleString()}
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-right text-rose-400 tabular-nums font-semibold`}>
                      {reg.youthUnemploymentPct}%
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-right text-teal-400 tabular-nums font-medium`}>
                      {reg.stemInterestPct}%
                    </td>
                    <td className={`${cellPad} px-3 text-slate-300`}>{reg.topEmergingNeed}</td>
                    <td className={`${cellPad} px-3 text-slate-400`}>{reg.priorityIntervention}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Critical Shortage Occupations & Curricular Reform Advisory */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8">
        <h2 className="text-base font-bold text-white mb-1">
          {tr('National Priority Skills Shortages & Educational Curriculum Mandates', 'Pénuries nationales prioritaires & réformes des programmes', 'Carências Prioritárias de Competências e Reformas Curriculares')}
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          {tr(
            'High-urgency occupational gaps flagged for national scholarship funding and vocational modernization.',
            'Déficits professionnels urgents signalés pour le financement national des bourses et la modernisation des filières.',
            'Lacunas ocupacionais urgentes sinalizadas para financiamento nacional de bolsas e modernização vocacional.'
          )}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {metrics.criticalShortageOccupations.map((shortage) => (
            <div key={shortage.title} className="p-5 bg-slate-950/70 rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white">{shortage.title}</span>
                <span className="text-xs font-mono text-rose-400 font-semibold tabular-nums">
                  {shortage.nationalDeficitPct}% {tr('Deficit', 'Déficit', 'Défice')}
                </span>
              </div>
              <div className="text-xs text-slate-400 mb-2 font-medium">
                {tr('Sector:', 'Secteur :', 'Setor:')} {shortage.sector}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed pt-2">
                <strong className="text-teal-400">{tr('Curriculum Advisory:', 'Avis pédagogique :', 'Recomendação Curricular:')}</strong> {shortage.recommendedCurriculumReform}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
