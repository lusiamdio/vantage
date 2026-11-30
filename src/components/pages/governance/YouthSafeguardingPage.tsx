/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Youth & Minor Safeguarding Policy Page
 * Full dedicated webpage on child data protection, ethical testing for learners, and institutional safeguards.
 */

import React from 'react';
import { useI18n } from '../../../services/i18nContext';

interface YouthSafeguardingPageProps {
  onNavigate: (view: string) => void;
}

export const YouthSafeguardingPage: React.FC<YouthSafeguardingPageProps> = ({ onNavigate }) => {
  const { tr } = useI18n();

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-12">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <button onClick={() => onNavigate('landing')} className="hover:text-white transition-colors">
          {tr('Home', 'Accueil', 'Início')}
        </button>
        <span aria-hidden="true">/</span>
        <span>{tr('Governance & Standards', 'Gouvernance et normes', 'Governança e padrões')}</span>
        <span aria-hidden="true">/</span>
        <span className="text-teal-400 font-medium">
          {tr(
            'Youth & Minor Safeguarding Policy',
            'Politique de protection de la jeunesse et des mineurs',
            'Política de proteção de jovens e menores'
          )}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
          <span>
            {tr(
              'Child Protection & Ethical Testing',
              'Protection de l’enfance et évaluation éthique',
              'Proteção infantil e avaliação ética'
            )}
          </span>
          <span aria-hidden="true">·</span>
          <span>{tr('Learners Aged 15–18', 'Apprenants âgés de 15 à 18 ans', 'Estudantes de 15 a 18 anos')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr(
            'Youth & Minor Safeguarding Policy',
            'Politique de protection de la jeunesse et des mineurs',
            'Política de proteção de jovens e menores'
          )}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-4xl leading-relaxed">
          {tr(
            'Secondary school learners exploring career directions require enhanced privacy, developmental framing, and psychological safeguards. Vantage enforces strict child protection measures ensuring testing remains an empowering, exploratory milestone rather than an exclusionary barrier.',
            'Les élèves du secondaire qui explorent des orientations professionnelles nécessitent une confidentialité renforcée, un cadrage développemental et des garanties psychologiques. Vantage applique des mesures strictes de protection de l’enfance pour que l’évaluation reste une étape exploratoire valorisante et jamais une barrière d’exclusion.',
            'Estudantes do ensino médio que exploram caminhos profissionais exigem privacidade reforçada, abordagem desenvolvimentista e salvaguardas psicológicas. A Vantage aplica medidas rigorosas de proteção infantil para que a avaliação permaneça um marco exploratório motivador, nunca uma barreira excludente.'
          )}
        </p>
      </div>

      {/* Four Core Youth Safeguards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('SAFEGUARD 01', 'GARANTIE 01', 'SALVAGUARDA 01')}
          </span>
          <h2 className="text-xl font-bold text-white">
            {tr(
              'Parental & School Guardian Consent',
              'Consentement parental et des tuteurs scolaires',
              'Consentimento dos pais e responsáveis escolares'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'For learners under 18 enrolled in secondary schools or junior colleges, Vantage mandates institutional enrollment via verified school authorities or affirmative digital parental/guardian consent. School counselors and mentors must be designated as responsible stewards before bulk assessment dispatch.',
              'Pour les apprenants de moins de 18 ans inscrits dans le secondaire, Vantage impose une inscription institutionnelle via des autorités scolaires vérifiées ou un consentement parental/tuteur numérique explicite. Les conseillers d’orientation doivent être désignés comme responsables avant tout envoi groupé.',
              'Para estudantes menores de 18 anos matriculados no ensino médio, a Vantage exige inscrição institucional por autoridades escolares verificadas ou consentimento digital afirmativo dos pais/responsáveis. Orientadores escolares devem ser designados como responsáveis antes do envio em lote.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('SAFEGUARD 02', 'GARANTIE 02', 'SALVAGUARDA 02')}
          </span>
          <h2 className="text-xl font-bold text-white">
            {tr(
              'Minimum Aggregation Threshold (N ≥ 15)',
              'Seuil minimal d’agrégation (N ≥ 15)',
              'Limite mínimo de agregação (N ≥ 15)'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'To prevent re-identification of young individuals in small classes or specialized rural TVET cohorts, institutional and government dashboards strictly suppress any reporting cell where fewer than 15 learners are represented. Individual scores are strictly confidential to the learner and designated counselor.',
              'Afin d’éviter la ré-identification des jeunes dans les petites classes ou les cohortes EFTP rurales spécialisées, les tableaux de bord institutionnels et gouvernementaux masquent strictement toute cellule comptant moins de 15 apprenants. Les scores individuels restent strictement confidentiels entre l’élève et son conseiller désigné.',
              'Para evitar a reidentificação de jovens em turmas pequenas ou coortes rurais especializadas de ensino técnico, os painéis institucionais e governamentais suprimem rigorosamente qualquer célula com menos de 15 estudantes. As pontuações individuais são estritamente confidenciais ao aluno e ao orientador designado.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('SAFEGUARD 03', 'GARANTIE 03', 'SALVAGUARDA 03')}
          </span>
          <h2 className="text-xl font-bold text-white">
            {tr(
              'Prohibition of High-Stakes Academic Streaming',
              'Interdiction de l’orientation scolaire sélective contraignante',
              'Proibição de direcionamento acadêmico eliminatório'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'Vantage psychometric scores must NEVER be used by school administrations to deny learners admission into academic subjects or vocational tracks. Our results represent personal developmental guidance to broaden horizon awareness, never deterministic ceilings.',
              'Les scores psychométriques Vantage ne doivent JAMAIS être utilisés par les directions scolaires pour refuser l’accès à des matières académiques ou filières professionnelles. Nos résultats constituent un accompagnement personnel visant à élargir les perspectives, jamais des plafonds déterministes.',
              'As pontuações psicométricas da Vantage NUNCA devem ser usadas por administrações escolares para negar aos estudantes o acesso a disciplinas acadêmicas ou trilhas vocacionais. Nossos resultados representam orientação pessoal para ampliar horizontes, nunca tetos determinísticos.'
            )}
          </p>
        </div>

        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <span className="text-xs font-mono text-teal-400 font-bold block">
            {tr('SAFEGUARD 04', 'GARANTIE 04', 'SALVAGUARDA 04')}
          </span>
          <h2 className="text-xl font-bold text-white">
            {tr(
              'Zero Commercial Targeting or Advertising',
              'Zéro ciblage commercial ni publicité',
              'Zero segmentação comercial ou publicidade'
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'The Vantage platform is 100% free of advertising, third-party trackers, commercial sponsored placements, and student behavioral monetization. Learner profiles are hermetically sealed from advertising networks and recruitment commercial bidding.',
              'La plateforme Vantage est 100 % exempte de publicité, de traceurs tiers, de contenus sponsorisés et de monétisation comportementale des élèves. Les profils des apprenants sont totalement isolés des régies publicitaires et des enchères commerciales de recrutement.',
              'A plataforma Vantage é 100% livre de publicidade, rastreadores de terceiros, patrocínios comerciais e monetização comportamental de estudantes. Os perfis dos alunos são hermeticamente isolados de redes de anúncios e lances comerciais de recrutamento.'
            )}
          </p>
        </div>
      </div>

      {/* Psychological Safety in Question Design */}
      <div className="bg-slate-900 p-8 sm:p-10 rounded-2xl space-y-6">
        <h2 className="text-xl font-bold text-white">
          {tr(
            'Psychological Safety in Cognitive & Behavioral Testing',
            'Sécurité psychologique dans les tests cognitifs et comportementaux',
            'Segurança psicológica em testes cognitivos e comportamentais'
          )}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-3xl leading-relaxed">
          {tr(
            'Testing anxiety can distort results and harm learner self-efficacy. Our assessment runner incorporates evidence-based psychological comfort features:',
            'L’anxiété liée aux tests peut fausser les résultats et nuire à la confiance de l’élève. Notre interface de passation intègre des mécanismes fondés sur la recherche pour préserver le confort psychologique :',
            'A ansiedade diante de provas pode distorcer resultados e prejudicar a autoconfiança do estudante. Nossa interface de avaliação incorpora recursos baseados em evidências para garantir conforto psicológico:'
          )}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-slate-300">
          <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">
              {tr('No Negative Marking', 'Aucune notation négative', 'Sem pontuação negativa')}
            </strong>
            <p className="text-slate-400">
              {tr(
                'GCAT cognitive items measure problem-solving speed and accuracy without penalizing exploratory deduction or calculated estimation.',
                'Les items cognitifs GCAT mesurent la vitesse et la précision de résolution sans pénaliser la déduction exploratoire ni l’estimation raisonnée.',
                'Os itens cognitivos GCAT medem velocidade e precisão na resolução de problemas sem penalizar a dedução exploratória ou estimativa calculada.'
              )}
            </p>
          </div>

          <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">
              {tr('Strengths-Based Reporting', 'Rapports axés sur les forces', 'Relatórios baseados em pontos fortes')}
            </strong>
            <p className="text-slate-400">
              {tr(
                'Reports emphasize vocational archetypes, emerging talent clusters, and growth pathways rather than low percentiles or deficit language.',
                'Les rapports mettent en avant les archétypes professionnels, les pôles de talents émergents et les parcours de progression plutôt que des percentiles faibles ou un langage déficitaire.',
                'Os relatórios destacam arquétipos vocacionais, conjuntos de talentos emergentes e trilhas de crescimento em vez de percentis baixos ou linguagem deficitária.'
              )}
            </p>
          </div>

          <div className="p-5 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">
              {tr('Pause & Resume Protocols', 'Protocoles de pause et reprise', 'Protocolos de pausa e retomada')}
            </strong>
            <p className="text-slate-400">
              {tr(
                'Learners facing bandwidth interruptions or cognitive fatigue can pause and resume batteries without loss of progress or scoring penalty.',
                'Les apprenants confrontés à des coupures réseau ou à une fatigue cognitive peuvent mettre en pause et reprendre leurs batteries sans perte de progression ni pénalité.',
                'Estudantes que enfrentem quedas de conexão ou fadiga cognitiva podem pausar e retomar as baterias sem perder progresso nem sofrer penalidade.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Counselor Integration Protocol */}
      <div className="bg-slate-900 p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">
            {tr(
              'School & University Counselor Portal',
              'Portail des conseillers scolaires et universitaires',
              'Portal de orientadores escolares e universitários'
            )}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
            {tr(
              'Educators and guidance counselors can access specialized training modules on interpreting psychometric reports and conducting constructive one-on-one student career advisory sessions.',
              'Les enseignants et conseillers d’orientation accèdent à des modules de formation spécialisés pour interpréter les rapports psychométriques et mener des entretiens individuels constructifs.',
              'Educadores e orientadores vocacionais têm acesso a módulos especializados de capacitação para interpretar relatórios psicométricos e conduzir sessões individuais construtivas de aconselhamento.'
            )}
          </p>
        </div>

        <button
          onClick={() => onNavigate('institutional')}
          className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          {tr('Institutional Console →', 'Console institutionnelle →', 'Console institucional →')}
        </button>
      </div>
    </div>
  );
};
