/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Assessment Catalogue
 * Borderless, Corner-to-Corner Layout.
 */

import React from 'react';
import { getLocalizedAssessmentMetadata } from '../../data/assessments';
import { AssessmentCategory } from '../../types';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';

interface AssessmentCatalogueProps {
  onStartFullAssessment: () => void;
  onStartSpecificBattery: (category: AssessmentCategory) => void;
  language?: SupportedLanguage;
}

export const AssessmentCatalogue: React.FC<AssessmentCatalogueProps> = ({
  onStartFullAssessment,
  onStartSpecificBattery,
  language: languageProp,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = languageProp || ctxLanguage;
  const t = getTranslator(language);
  const batteries = getLocalizedAssessmentMetadata(language);

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-6 bg-slate-900/60 p-6 rounded-2xl">
        <div>
          <span className="text-xs font-mono text-teal-400 uppercase tracking-wider block mb-1">
            {t.assessments}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {tr(
              'Scientifically Validated Assessment Suite',
              'Batterie d’Évaluation Scientifiquement Validée',
              'Bateria de Avaliação Cientificamente Validada'
            )}
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed">
            {tr(
              'Standardized 6-module psychometric suite (Big Five, Holland RIASEC, GCAT Cognitive, Values, Workplace Skills, and Emotional & Social Intelligence) calibrated via 2PL-IRT and CTT.',
              'Suite psychométrique standardisée en 6 modules (Big Five, Holland RIASEC, Aptitude cognitive GCAT, Valeurs, Compétences et Intelligence émotionnelle) calibrée via TRI-2PL et TCT.',
              'Suite psicométrica padronizada de 6 módulos (Big Five, Holland RIASEC, Aptidão Cognitiva GCAT, Valores, Competências Profissionais e Inteligência Emocional) calibrada via TRI-2PL e TCT.'
            )}
          </p>
        </div>

        <button
          onClick={onStartFullAssessment}
          className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-md whitespace-nowrap shrink-0"
        >
          {t.startFullBattery}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {batteries.map((meta) => {
          return (
            <div
              key={meta.id}
              className="bg-slate-900 rounded-2xl p-7 flex flex-col justify-between hover:bg-slate-850 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span>{tr('Version', 'Version', 'Versão')} {meta.version}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{meta.targetMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{meta.totalQuestions} items</span>
                </div>

                <h2 className="text-lg font-semibold text-white mb-2 leading-snug">
                  {meta.title}
                </h2>

                <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                  {meta.tagline}
                </p>

                <div className="p-4 bg-slate-950/60 rounded-xl mb-6 space-y-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">
                      {tr('Scientific Model:', 'Modèle scientifique :', 'Modelo Científico:')}
                    </span>
                    <span className="text-slate-300 font-medium">{meta.scientificModel}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {tr('Reliability Index:', 'Indice de fiabilité :', 'Índice de Fiabilidade:')}
                    </span>
                    <span className="text-teal-400 font-mono">
                      {tr("Cronbach's α", 'α de Cronbach', 'α de Cronbach')} = {meta.reliabilityAlpha.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {tr('Norm Reference:', 'Référentiel normatif :', 'Referência Normativa:')}
                    </span>
                    <span className="text-slate-400">{meta.normReference}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onStartSpecificBattery(meta.category)}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors text-center"
              >
                {tr('Launch Specific Module', 'Lancer ce module spécifique', 'Iniciar Módulo Específico')}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

