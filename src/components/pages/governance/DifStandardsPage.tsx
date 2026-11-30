/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Differential Item Functioning (DIF) Standards Page
 * Full dedicated webpage on mathematical measurement invariance and anti-bias psychometric standards.
 */

import React from 'react';
import { DifCalibrationAuditRecord } from '../../../types';
import { useI18n } from '../../../services/i18nContext';

interface DifStandardsPageProps {
  onNavigate: (view: string) => void;
  difAudits?: DifCalibrationAuditRecord[];
}

export const DifStandardsPage: React.FC<DifStandardsPageProps> = ({ onNavigate, difAudits = [] }) => {
  const { tr } = useI18n();

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-12">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <button onClick={() => onNavigate('landing')} className="hover:text-white transition-colors">
          {tr('Home', 'Accueil', 'Início')}
        </button>
        <span aria-hidden="true">/</span>
        <span>{tr('Governance & Standards', 'Gouvernance & Normes', 'Governança e Normas')}</span>
        <span aria-hidden="true">/</span>
        <span className="text-teal-400 font-medium">
          {tr('Differential Item Functioning (DIF) Standards', 'Normes de fonctionnement différentiel des items (DIF)', 'Normas de Funcionamento Diferencial do Item (DIF)')}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
          <span>{tr('Psychometric Measurement Invariance', 'Invariance de mesure psychométrique', 'Invariância de Medição Psicométrica')}</span>
          <span aria-hidden="true">·</span>
          <span>{tr('Algorithmic Bias Elimination', 'Élimination des biais algorithmiques', 'Eliminação de Enviesamento Algorítmico')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr(
            'Differential Item Functioning (DIF) Standards & Methodology',
            'Normes & Méthodologie de Fonctionnement Différentiel des Items (DIF)',
            'Normas e Metodologia de Funcionamento Diferencial do Item (DIF)'
          )}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-4xl leading-relaxed">
          {tr(
            'An assessment item exhibits Differential Item Functioning when individuals of the same underlying cognitive ability or personality trait level have different probabilities of answering correctly or endorsing the item due to demographic, linguistic, or cultural background. Vantage enforces automated statistical DIF screening on every question in our ecosystem.',
            'Un item présente un fonctionnement différentiel lorsque des individus de même niveau d’aptitude cognitive ou de trait de personnalité ont une probabilité différente de réponse selon leur origine démographique, linguistique ou culturelle. Vantage applique un filtrage statistique DIF automatisé à chaque question.',
            'Um item apresenta Funcionamento Diferencial quando indivíduos com o mesmo nível cognitivo ou traço de personalidade têm probabilidades diferentes de resposta devido à sua origem demográfica, linguística ou cultural. O Vantage aplica triagem estatística DIF automatizada a cada questão.'
          )}
        </p>
      </div>

      {/* Key Methodology Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">{tr('MATHEMATICAL MODEL', 'MODÈLE MATHÉMATIQUE', 'MODELO MATEMÁTICO')}</span>
          <h2 className="text-lg font-bold text-white">
            {tr('Mantel-Haenszel Delta Statistic', 'Statistique Delta de Mantel-Haenszel', 'Estatística Delta de Mantel-Haenszel')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'We evaluate the odds-ratio across matched ability strata conditioning on total raw score. Any item with an absolute Mantel-Haenszel Delta DIF value exceeding 1.5 logits (Educational Testing Service Category C) is automatically quarantined.',
              'Nous évaluons le rapport des cotes par strate de compétence selon le score brut total. Tout item dépassant 1,5 logit en valeur absolue (Catégorie C ETS) est mis en quarantaine automatiquement.',
              'Avaliamos a razão de probabilidades por estratos de aptidão condicionados à pontuação bruta. Qualquer item com Delta DIF superior a 1,5 logits (Categoria C ETS) é colocado automaticamente em quarentena.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">{tr('FACTORIAL INVARIANCE', 'INVARIANCE FACTORIELLE', 'INVARIÂNCIA FATORIAL')}</span>
          <h2 className="text-lg font-bold text-white">
            {tr('Multi-Group Confirmatory Factor Analysis (MGCFA)', 'Analyse factorielle confirmatoire multigroupes (MGCFA)', 'Análise Fatorial Confirmatória Multigrupo (MGCFA)')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'We evaluate structural equivalence across cohorts sequentially testing Configural Invariance (equal latent structure), Metric Invariance (equal factor loadings), and Scalar Invariance (equal indicator intercepts).',
              'Nous évaluons l’équivalence structurelle entre cohortes : invariance configurale (structure latente), métrique (saturations factorielles) et scalaire (ordonnées à l’origine).',
              'Avaliamos a equivalência estrutural entre coortes testando invariância configural (estrutura latente), métrica (cargas fatoriais) e escalar (interceções).'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-teal-400 font-bold block">{tr('ITEM RESPONSE THEORY', 'THÉORIE DE RÉPONSE AUX ITEMS', 'TEORIA DE RESPOSTA AO ITEM')}</span>
          <h2 className="text-lg font-bold text-white">
            {tr('Lord’s Chi-Square & 2PL ICC Overlap', 'Khi-deux de Lord & recouvrement CCI 2PL', 'Qui-quadrado de Lord e Sobreposição CCI 2PL')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {tr(
              'Using 2-Parameter Logistic (2PL) Item Characteristic Curves (ICC), we compare item difficulty (b) and item discrimination (a) parameters between reference and focal groups to detect non-uniform DIF anomalies.',
              'À l’aide des courbes caractéristiques d’items logistiques à 2 paramètres (2PL), nous comparons difficulté (b) et discrimination (a) entre groupes de référence et focaux.',
              'Usando Curvas Características do Item logísticas de 2 parâmetros (2PL), comparamos dificuldade (b) e discriminação (a) entre grupos de referência e focais.'
            )}
          </p>
        </div>
      </div>

      {/* Real-time Subgroup DIF Telemetry Table */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {tr('Cross-Cohort Invariance Audit Log', 'Journal d’audit d’invariance inter-cohortes', 'Registo de Auditoria de Invariância Intercoortes')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Live Differential Item Functioning records published by psychometric governance administrators',
                'Relevés DIF en direct publiés par les administrateurs de gouvernance psychométrique',
                'Registos DIF em tempo real publicados pelos administradores de governança psicométrica'
              )}
            </p>
          </div>
          <span className="text-xs font-mono text-teal-400 bg-slate-950/60 px-3 py-1.5 rounded-lg">
            {tr('Audits Logged:', 'Audits enregistrés :', 'Auditorias Registadas:')} {difAudits.length}
          </span>
        </div>

        {difAudits.length === 0 ? (
          <div className="p-8 bg-slate-950/60 rounded-xl text-center text-xs text-slate-400">
            {tr(
              'No Differential Item Functioning audits logged yet. Empirical DIF audits published from the Governance Admin Console will appear here.',
              'Aucun audit DIF enregistré pour le moment. Les audits publiés depuis la console d’administration apparaîtront ici.',
              'Ainda não existem auditorias DIF registadas. Auditorias empíricas publicadas pela consola de administração aparecerão aqui.'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 bg-slate-950/40">
                  <th className="py-3 px-3 font-medium rounded-l-lg">{tr('Item ID', 'ID Item', 'ID do Item')}</th>
                  <th className="py-3 px-3 font-medium">{tr('Reference vs. Focal Group', 'Groupe référence vs focal', 'Grupo Referência vs. Focal')}</th>
                  <th className="py-3 px-3 font-medium text-right">{tr('MH Chi-Sq', 'Khi-2 MH', 'Qui-Quad MH')}</th>
                  <th className="py-3 px-3 font-medium text-right">Delta DIF</th>
                  <th className="py-3 px-3 font-medium">{tr('Classification', 'Classification', 'Classificação')}</th>
                  <th className="py-3 px-3 font-medium rounded-r-lg">{tr('Invariance', 'Invariance', 'Invariância')}</th>
                </tr>
              </thead>
              <tbody>
                {difAudits.map((audit) => (
                  <tr key={audit.id} className="hover:bg-slate-850/60 transition-colors">
                    <td className="py-3.5 px-3 font-mono font-semibold text-white">{audit.itemId}</td>
                    <td className="py-3.5 px-3 text-slate-300">{audit.referenceGroup} vs. {audit.focalGroup}</td>
                    <td className="py-3.5 px-3 font-mono text-right text-slate-300 tabular-nums">{audit.mantelHaenszelChiSq}</td>
                    <td className="py-3.5 px-3 font-mono text-right text-teal-400 tabular-nums">{audit.deltaDifMetric}</td>
                    <td className="py-3.5 px-3 text-slate-300">{audit.classification}</td>
                    <td className="py-3.5 px-3">
                      <span className="text-teal-300 bg-teal-950/50 px-2 py-0.5 rounded text-[11px] font-medium">
                        {audit.invarianceConfirmed
                          ? tr('Invariant', 'Invariant', 'Invariante')
                          : tr('Flagged', 'Signalé', 'Sinalizado')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Item Quarantine Protocol */}
      <div className="bg-slate-900 rounded-2xl p-8 space-y-6">
        <h2 className="text-xl font-bold text-white">
          {tr('Automated Item Quarantine Protocol', 'Protocole automatisé de mise en quarantaine d’items', 'Protocolo Automatizado de Quarentena de Itens')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm text-slate-300">
          <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
            <span className="font-mono text-teal-400 font-bold block">{tr('STAGE 1: DETECTION', 'PHASE 1 : DÉTECTION', 'FASE 1: DETEÇÃO')}</span>
            <strong className="text-white block">{tr('Real-time Telemetry Flagging', 'Signalement télémétrique temps réel', 'Sinalização Telemetrica em Tempo Real')}</strong>
            <p className="text-slate-400 leading-relaxed">
              {tr(
                'When an item demonstrates MH Delta > 1.0 or differential item response slope (p < 0.01), it is flagged immediately by the real-time scoring engine.',
                'Lorsqu’un item présente un Delta MH > 1,0 ou une pente différentielle significative (p < 0,01), il est immédiatement signalé.',
                'Quando um item demonstra Delta MH > 1,0 ou declive diferencial (p < 0,01), é sinalizado imediatamente pelo motor de pontuação.'
              )}
            </p>
          </div>

          <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
            <span className="font-mono text-cyan-400 font-bold block">{tr('STAGE 2: QUARANTINE', 'PHASE 2 : QUARANTAINE', 'FASE 2: QUARENTENA')}</span>
            <strong className="text-white block">{tr('Score Isolation', 'Isolation du calcul', 'Isolamento de Pontuação')}</strong>
            <p className="text-slate-400 leading-relaxed">
              {tr(
                'Quarantined items are immediately stripped from candidate Sten score calculations while remaining in the question battery solely for research telemetry.',
                'Les items en quarantaine sont exclus du calcul des scores Sten tout en restant observés à des fins de recherche.',
                'Os itens em quarentena são removidos de imediato do cálculo dos scores Sten, permanecendo apenas para telemetria científica.'
              )}
            </p>
          </div>

          <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
            <span className="font-mono text-emerald-400 font-bold block">{tr('STAGE 3: EXPERT REVIEW', 'PHASE 3 : REVUE D’EXPERTS', 'FASE 3: REVISÃO PERICIAL')}</span>
            <strong className="text-white block">{tr('Psychometric Panel Review', 'Comité psychométrique', 'Painel Psicométrico')}</strong>
            <p className="text-slate-400 leading-relaxed">
              {tr(
                'A bi-annual panel of African psychometricians reviews linguistic syntax, cultural metaphors, and construct validity before retiring or re-authoring the item.',
                'Un comité semestriel de psychométriciens africains révise la syntaxe linguistique, les références culturelles et la validité de construit.',
                'Um painel semestral de psicometristas africanos revê sintaxe linguística, metáforas culturais e validade de construto antes de reformular ou retirar o item.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Statutory Alignment Box */}
      <div className="bg-slate-900 p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">
            {tr('Section 8 Employment Equity Act Compliance', 'Conformité Section 8 Employment Equity Act', 'Conformidade Secção 8 Employment Equity Act')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
            {tr(
              'Our DIF standards provide verified defense against algorithmic discrimination claims under South African, Nigerian, and international labor jurisprudence.',
              'Nos normes DIF offrent une garantie vérifiable contre toute discrimination algorithmique au regard du droit du travail sud-africain, nigérian et international.',
              'As nossas normas DIF oferecem defesa verificada contra alegações de discriminação algorítmica na jurisprudência laboral sul-africana, nigeriana e internacional.'
            )}
          </p>
        </div>

        <button
          onClick={() => onNavigate('gov_ethical_ai')}
          className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          {tr('View Governance Charter →', 'Consulter la charte de gouvernance →', 'Ver Carta de Governança →')}
        </button>
      </div>
    </div>
  );
};
