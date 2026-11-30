/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Career Comparison & Side-by-Side Analysis Webpage
 * Evaluates 2 or 3 high-growth occupations simultaneously across cognitive thresholds, salary, stress, and milestones.
 */

import React, { useState, useEffect } from 'react';
import { CareerMatch, PreferredCurrency } from '../../types';
import { useI18n } from '../../services/i18nContext';

interface CareerComparisonPageProps {
  availableCareers: CareerMatch[];
  initialCareerIds?: string[];
  preferredCurrency?: PreferredCurrency;
  onBack: () => void;
  onSelectCareerForRoadmap: (career: CareerMatch) => void;
}

type CurrencyCode = 'USD' | 'ZAR' | 'KES' | 'NGN';

export const CareerComparisonPage: React.FC<CareerComparisonPageProps> = ({
  availableCareers,
  initialCareerIds = [],
  preferredCurrency = 'USD',
  onBack,
  onSelectCareerForRoadmap,
}) => {
  const { tr } = useI18n();
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (initialCareerIds.length >= 2) return initialCareerIds.slice(0, 3);
    return availableCareers.slice(0, 2).map((c) => c.id);
  });
  const [currency, setCurrency] = useState<CurrencyCode>(preferredCurrency);

  useEffect(() => {
    setCurrency(preferredCurrency);
  }, [preferredCurrency]);

  useEffect(() => {
    const validInitial = initialCareerIds.filter((id) => availableCareers.some((c) => c.id === id));
    if (validInitial.length > 0) {
      setSelectedIds(validInitial.slice(0, 3));
    } else {
      setSelectedIds(availableCareers.slice(0, 2).map((c) => c.id));
    }
  }, [availableCareers, initialCareerIds]);

  const comparedCareers: CareerMatch[] = selectedIds
    .map((id) => availableCareers.find((c) => c.id === id) || null)
    .filter(Boolean) as CareerMatch[];

  const handleToggleCareer = (id: string) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 1) {
        setSelectedIds(selectedIds.filter((item) => item !== id));
      }
    } else if (selectedIds.length < 3) {
      setSelectedIds([...selectedIds, id]);
    } else {
      setSelectedIds([selectedIds[0], selectedIds[1], id]);
    }
  };

  const formatSalary = (c: CareerMatch) => {
    switch (currency) {
      case 'ZAR':
        return c.salaryEstimates.zar;
      case 'KES':
        return c.salaryEstimates.kes;
      case 'NGN':
        return c.salaryEstimates.ngn;
      default:
        return c.salaryEstimates.usd;
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-6 text-left">
      {/* Header & Controls */}
      <div className="bg-slate-900/70 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
            <button
              type="button"
              onClick={onBack}
              className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
            >
              {tr('← Back to Matches', '← Retour aux correspondances', '← Voltar às Correspondências')}
            </button>
            <span aria-hidden="true">/</span>
            <span>
              {tr(
                'Multi-Attribute Congruence Matrix',
                'Matrice de congruence multi-attributs',
                'Matriz de Congruência Multiatributo'
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {tr(
                `Comparing ${comparedCareers.length} Careers`,
                `Comparaison de ${comparedCareers.length} métiers`,
                `A comparar ${comparedCareers.length} carreiras`
              )}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tr(
              'Side-by-Side Career Evaluation',
              'Évaluation comparative des carrières',
              'Avaliação Comparativa de Carreiras'
            )}
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="p-1 bg-slate-950 rounded-xl flex items-center gap-1 text-xs font-mono">
            {(['USD', 'ZAR', 'KES', 'NGN'] as CurrencyCode[]).map((cur) => (
              <button
                type="button"
                key={cur}
                onClick={() => setCurrency(cur)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                  currency === cur
                    ? 'bg-teal-400 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cur}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
          >
            {tr('Done Comparing', 'Terminer la comparaison', 'Concluir Comparação')}
          </button>
        </div>
      </div>

      {/* Quick Career Selector Badges */}
      {availableCareers.length > 0 && (
        <div className="p-5 bg-slate-900 rounded-2xl space-y-2.5">
          <span className="text-[10px] font-mono text-slate-400 uppercase font-bold tracking-wider block">
            {tr(
              'Select Up to 3 Occupations to Compare',
              'Sélectionnez jusqu’à 3 métiers à comparer',
              'Selecione até 3 ocupações para comparar'
            )}
          </span>
          <div className="flex flex-wrap gap-2">
            {availableCareers.slice(0, 12).map((c) => {
              const isSelected = selectedIds.includes(c.id);
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => handleToggleCareer(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-2 ${
                    isSelected
                      ? 'bg-teal-400 text-slate-950 font-bold shadow-sm'
                      : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>{c.title}</span>
                  <span className="font-mono text-[10px]">{c.overallMatchScore}%</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Comparison Grid */}
      {comparedCareers.length === 0 ? (
        <div className="p-10 bg-slate-900 rounded-2xl text-center text-xs text-slate-400 space-y-3">
          <p>
            {tr(
              'No occupations available to compare yet. Complete your psychometric assessment and publish occupations in the platform registry to evaluate tracks side by side.',
              'Aucun métier disponible pour comparaison. Complétez votre évaluation psychométrique et publiez des métiers dans le registre pour comparer des parcours.',
              'Ainda não existem ocupações disponíveis para comparar. Conclua a sua avaliação psicométrica e publique ocupações no registo da plataforma para comparar percursos.'
            )}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
          >
            {tr('Return to Occupational Engine', 'Retour au moteur professionnel', 'Voltar ao Motor Ocupacional')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {comparedCareers.map((c, idx) => (
            <div
              key={c.id}
              className="bg-slate-900 rounded-2xl p-6 flex flex-col justify-between space-y-6 relative overflow-hidden"
            >
              {idx === 0 && (
                <div className="absolute top-0 right-0 px-3 py-1 bg-teal-400 text-slate-950 text-[10px] font-bold uppercase rounded-bl-xl font-mono">
                  {tr('Primary Fit', 'Adéquation principale', 'Ajuste Principal')}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-mono text-teal-400 uppercase tracking-wider block">
                    {tr('ISCO', 'CITP', 'CIUO')}-{c.iscoCode} · {c.industry}
                  </span>
                  <h2 className="text-lg font-bold text-white mt-1 leading-snug">{c.title}</h2>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-2xl font-extrabold text-teal-400 font-mono">
                      {c.overallMatchScore}%
                    </span>
                    <span className="text-xs text-slate-400">
                      {tr('Congruence Score', 'Score de congruence', 'Pontuação de Congruência')}
                    </span>
                  </div>
                </div>

                {/* Sub-Vector Dimension Bars */}
                <div className="space-y-2 p-3.5 bg-slate-950/70 rounded-xl text-xs">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">
                      {tr('RIASEC Fit', 'Adéquation RIASEC', 'Ajuste RIASEC')} ({c.riasecCode}):
                    </span>
                    <span className="text-white font-mono">{c.riasecCongruencePct}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-teal-400 h-full" style={{ width: `${c.riasecCongruencePct}%` }} />
                  </div>

                  <div className="flex justify-between text-[11px] pt-1">
                    <span className="text-slate-400">
                      {tr('Cognitive Aptitude Floor:', 'Seuil d’aptitude cognitive :', 'Limiar de Aptidão Cognitiva:')}
                    </span>
                    <span className="text-white font-mono">{c.cognitiveSuitabilityPct}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full" style={{ width: `${c.cognitiveSuitabilityPct}%` }} />
                  </div>

                  <div className="flex justify-between text-[11px] pt-1">
                    <span className="text-slate-400">
                      {tr('Personality & Stress Resilience:', 'Personnalité & résilience :', 'Personalidade e Resiliência:')}
                    </span>
                    <span className="text-white font-mono">{c.personalityFitPct}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-400 h-full" style={{ width: `${c.personalityFitPct}%` }} />
                  </div>
                </div>

                {/* Salary Telemetry */}
                <div className="p-3.5 bg-slate-950/70 rounded-xl space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase block">
                    {tr(`Verified ${currency} Compensation`, `Rémunération vérifiée (${currency})`, `Remuneração Verificada (${currency})`)}
                  </span>
                  <div className="text-sm font-bold text-white font-mono">{formatSalary(c)}</div>
                  <span className="text-[10px] text-teal-400 font-medium block">
                    {tr('Demand:', 'Demande :', 'Procura:')} {c.demandTier}
                  </span>
                </div>

                {/* Transition Difficulty & Degree Break-Even */}
                <div className="p-3.5 bg-slate-950/70 rounded-xl space-y-1.5 text-xs">
                  <span className="text-[10px] font-mono text-slate-400 uppercase block">
                    {tr(
                      'Education vs. Fast Micro-Credentials',
                      'Diplôme vs micro-certifications',
                      'Formação vs. Microcredenciais Rápidas'
                    )}
                  </span>
                  <span className="text-slate-200 font-semibold block text-[11px]">
                    {tr('Bridge:', 'Passerelle :', 'Transição:')} {c.transitionDifficulty}
                  </span>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div>
                      <strong>{tr('Key Cert:', 'Certification clé :', 'Certificação-Chave:')}</strong> {c.globalCertifications?.[0] || '—'}
                    </div>
                    {c.africanAcademicHubs?.length > 0 && (
                      <div>
                        <strong>{tr('Hubs:', 'Pôles :', 'Polos:')}</strong> {c.africanAcademicHubs.slice(0, 2).join(' · ')}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectCareerForRoadmap(c)}
                className="w-full py-2.5 px-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm text-center"
              >
                {tr(
                  'Set as Primary Target & View Roadmap →',
                  'Définir comme cible & voir la feuille de route →',
                  'Definir como Alvo Principal e Ver Roteiro →'
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Methodology Footnote */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 font-mono">
        <span>
          {tr(
            'ISCO-08 Aligned · Holland Hexagonal Euclidean Metric · Continuous Regional Labor Updates',
            'Aligné CITP-08 · Métrique euclidienne hexagonale de Holland · Mises à jour continues du marché',
            'Alinhado à CIUO-08 · Métrica Euclidiana Hexagonal de Holland · Atualizações Regionais Contínuas'
          )}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="text-teal-400 hover:text-teal-300 transition-colors mt-2 sm:mt-0 font-medium"
        >
          {tr('Return to Matches', 'Retour aux correspondances', 'Voltar às Correspondências')}
        </button>
      </div>
    </div>
  );
};
