/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage POPIA, NDPA & GDPR Privacy Framework Page
 * Full dedicated webpage on statutory privacy, data sovereignty, and candidate protections.
 */

import React from 'react';
import { useI18n } from '../../../services/i18nContext';

interface PrivacyFrameworkPageProps {
  onNavigate: (view: string) => void;
}

export const PrivacyFrameworkPage: React.FC<PrivacyFrameworkPageProps> = ({ onNavigate }) => {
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
          {tr('POPIA, NDPA & GDPR Privacy Framework', 'Cadre de confidentialité POPIA, NDPA & RGPD', 'Quadro de Privacidade POPIA, NDPA e RGPD')}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
          <span>{tr('Enterprise Data Sovereignty', 'Souveraineté des données entreprise', 'Soberania de Dados Empresariais')}</span>
          <span aria-hidden="true">·</span>
          <span>{tr('Pan-African Statutory Compliance', 'Conformité réglementaire panafricaine', 'Conformidade Legal Pan-Africana')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr('POPIA, NDPA & GDPR Data Privacy Framework', 'Cadre de confidentialité des données POPIA, NDPA & RGPD', 'Quadro de Privacidade de Dados POPIA, NDPA e RGPD')}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-4xl leading-relaxed">
          {tr(
            'Psychometric assessment records represent special personal data revealing cognitive capacity, behavioral traits, and professional aspirations. Vantage is engineered from the database level up to comply with South Africa’s POPIA, Nigeria’s NDPA 2023, Kenya’s Data Protection Act, and Europe’s GDPR.',
            'Les dossiers d’évaluation psychométrique constituent des données personnelles sensibles révélant les capacités cognitives, traits comportementaux et aspirations professionnelles. Vantage est conçu dès la base de données pour respecter la loi POPIA (Afrique du Sud), le NDPA 2023 (Nigeria), le Data Protection Act (Kenya) et le RGPD européen.',
            'Os registos de avaliação psicométrica representam dados pessoais especiais que revelam capacidade cognitiva, traços comportamentais e aspirações profissionais. O Vantage foi concebido desde a base de dados para cumprir a POPIA da África do Sul, a NDPA 2023 da Nigéria, a Lei de Proteção de Dados do Quénia e o RGPD europeu.'
          )}
        </p>
      </div>

      {/* Statutory Law Matrix Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* POPIA (South Africa) */}
        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-teal-400 font-bold">{tr('SOUTH AFRICA', 'AFRIQUE DU SUD', 'ÁFRICA DO SUL')}</span>
            <span className="text-xs text-slate-500 font-mono">{tr('Act No. 4 of 2013', 'Loi n° 4 de 2013', 'Lei n.º 4 de 2013')}</span>
          </div>
          <h2 className="text-xl font-bold text-white">
            {tr('Protection of Personal Information Act (POPIA)', 'Protection of Personal Information Act (POPIA)', 'Lei de Proteção de Informações Pessoais (POPIA)')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'POPIA classifies psychometric and psychological test outcomes under strict processing conditions. Vantage complies across all 8 Information Protection Principles:',
              'La loi POPIA soumet les résultats de tests psychométriques à des conditions strictes de traitement. Vantage respecte les 8 principes de protection :',
              'A POPIA classifica os resultados psicométricos sob condições estritas de tratamento. O Vantage cumpre todos os 8 Princípios de Proteção de Informação:'
            )}
          </p>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>
                <strong>{tr('Explicit Candidate Consent:', 'Consentement explicite du candidat :', 'Consentimento Explícito do Candidato:')}</strong>{' '}
                {tr('Section 11 mandate for prior affirmative consent before assessment generation.', 'Obligation de consentement préalable explicite (Section 11) avant toute évaluation.', 'Mandato da Secção 11 para consentimento prévio afirmativo antes da avaliação.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>
                <strong>{tr('Purpose Specification:', 'Finalité déterminée :', 'Especificação de Finalidade:')}</strong>{' '}
                {tr('Data collected solely for career guidance, developmental roadmap formulation, or authorised institutional recruitment.', 'Données collectées uniquement pour l’orientation professionnelle, la feuille de route ou le recrutement autorisé.', 'Dados recolhidos exclusivamente para orientação de carreira, roteiros de desenvolvimento ou recrutamento autorizado.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-400 font-bold">✓</span>
              <span>
                <strong>{tr('Right to Correction & Deletion:', 'Droit de rectification & suppression :', 'Direito de Retificação e Eliminação:')}</strong>{' '}
                {tr('Section 24 right for candidates to request permanent cryptographic erasure of their assessment records.', 'Droit (Section 24) de demander l’effacement cryptographique définitif de ses dossiers.', 'Direito da Secção 24 para solicitar o apagamento criptográfico permanente dos registos.')}
              </span>
            </li>
          </ul>
        </div>

        {/* NDPA (Nigeria) */}
        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-400 font-bold">{tr('NIGERIA', 'NIGERIA', 'NIGÉRIA')}</span>
            <span className="text-xs text-slate-500 font-mono">{tr('NDPA 2023 / NDPC Regulated', 'Régulé NDPA 2023 / NDPC', 'Regulado NDPA 2023 / NDPC')}</span>
          </div>
          <h2 className="text-xl font-bold text-white">
            {tr('Nigeria Data Protection Act (NDPA 2023)', 'Nigeria Data Protection Act (NDPA 2023)', 'Lei de Proteção de Dados da Nigéria (NDPA 2023)')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'The NDPA establishes statutory protections for Nigerian citizens’ personal data. Vantage enforces full compliance with the Nigeria Data Protection Commission (NDPC):',
              'Le NDPA établit des garanties légales pour les données des citoyens nigérians. Vantage assure une conformité totale avec la NDPC :',
              'A NDPA estabelece proteções legais para os dados pessoais dos cidadãos nigerianos. O Vantage garante conformidade total com a NDPC:'
            )}
          </p>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 font-bold">✓</span>
              <span>
                <strong>{tr('Data Minimization:', 'Minimisation des données :', 'Minimização de Dados:')}</strong>{' '}
                {tr('Only gathering psychometric responses and demographic data directly necessary to generate career insights.', 'Collecte limitée aux réponses psychométriques et données démographiques strictement nécessaires.', 'Recolha apenas de respostas psicométricas e dados demográficos estritamente necessários.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 font-bold">✓</span>
              <span>
                <strong>{tr('Data Protection Impact Assessments (DPIA):', 'Analyses d’impact (AIPD) :', 'Avaliações de Impacto (AIPD):')}</strong>{' '}
                {tr('Bi-annual algorithmic risk evaluations on recruitment cohort analytics.', 'Évaluations semestrielles des risques algorithmiques sur l’analytique de recrutement.', 'Avaliações semestrais de risco algorítmico na análise de coortes.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-cyan-400 font-bold">✓</span>
              <span>
                <strong>{tr('Cross-Border Transfer Safeguards:', 'Garanties de transfert transfrontalier :', 'Salvaguardas de Transferência Transfronteiriça:')}</strong>{' '}
                {tr('Section 41 adequacy protections preventing unauthorized server storage outside approved jurisdictions.', 'Protections d’adéquation (Section 41) empêchant tout stockage hors des juridictions approuvées.', 'Proteções de adequação da Secção 41 contra armazenamento não autorizado fora das jurisdições aprovadas.')}
              </span>
            </li>
          </ul>
        </div>

        {/* Kenya DPA */}
        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-emerald-400 font-bold">{tr('KENYA', 'KENYA', 'QUÉNIA')}</span>
            <span className="text-xs text-slate-500 font-mono">DPA 2019 / ODPC</span>
          </div>
          <h2 className="text-xl font-bold text-white">
            {tr('Kenya Data Protection Act (2019)', 'Kenya Data Protection Act (2019)', 'Lei de Proteção de Dados do Quénia (2019)')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'Under the Office of the Data Protection Commissioner (ODPC) of Kenya, Vantage adheres to strict localization and candidate dignity safeguards:',
              'Sous l’autorité de l’ODPC du Kenya, Vantage applique des garanties strictes de localisation et de dignité des candidats :',
              'Sob supervisão do ODPC do Quénia, o Vantage cumpre salvaguardas rigorosas de localização e dignidade do candidato:'
            )}
          </p>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">✓</span>
              <span>
                <strong>{tr('National TVET & Public University Safeguards:', 'Garanties EFTP & universités publiques :', 'Salvaguardas EFTP e Universidades Públicas:')}</strong>{' '}
                {tr('Aggregation and anonymization of public sector labor surveys.', 'Agrégation et anonymisation des enquêtes publiques sur le marché du travail.', 'Agregação e anonimização de inquéritos laborais do setor público.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">✓</span>
              <span>
                <strong>{tr('Right to Object to Automated Profiling:', 'Droit d’opposition au profilage automatisé :', 'Direito de Oposição à Definição de Perfis:')}</strong>{' '}
                {tr('Section 35 granting candidates the right not to be subject to a purely automated career determination.', 'La section 35 garantit le droit de ne pas dépendre d’une décision purement automatisée.', 'Secção 35 que garante o direito a não ficar sujeito a determinação puramente automatizada.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">✓</span>
              <span>
                <strong>{tr('Secure Data Retention:', 'Conservation sécurisée :', 'Retenção Segura de Dados:')}</strong>{' '}
                {tr('Enforcing strict 24-month inactive candidate data retirement policies unless explicit renewal is requested.', 'Purge stricte après 24 mois d’inactivité sauf renouvellement explicite.', 'Aplicação rigorosa de eliminação após 24 meses de inatividade salvo renovação explícita.')}
              </span>
            </li>
          </ul>
        </div>

        {/* EU GDPR */}
        <div className="bg-slate-900 p-8 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-purple-400 font-bold">{tr('INTERNATIONAL', 'INTERNATIONAL', 'INTERNACIONAL')}</span>
            <span className="text-xs text-slate-500 font-mono">{tr('EU Regulation 2016/679', 'Règlement UE 2016/679', 'Regulamento UE 2016/679')}</span>
          </div>
          <h2 className="text-xl font-bold text-white">
            {tr('General Data Protection Regulation (GDPR)', 'Règlement général sur la protection des données (RGPD)', 'Regulamento Geral sobre a Proteção de Dados (RGPD)')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tr(
              'For international candidates, diaspora applicants, and multinational employers operating in Africa:',
              'Pour les candidats internationaux, la diaspora et les employeurs multinationaux opérant en Afrique :',
              'Para candidatos internacionais, candidatos da diáspora e empregadores multinacionais a operar em África:'
            )}
          </p>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">✓</span>
              <span>
                <strong>{tr('Article 22 (Automated Decision-Making):', 'Article 22 (Décision automatisée) :', 'Artigo 22.º (Decisões Automatizadas):')}</strong>{' '}
                {tr('Full right to human review and explanation for any algorithmically matched hiring shortlist.', 'Droit intégral à une révision humaine et explication pour toute présélection algorithmique.', 'Direito pleno a revisão humana e explicação em qualquer pré-seleção algorítmica.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">✓</span>
              <span>
                <strong>{tr('Article 17 (Right to be Forgotten):', 'Article 17 (Droit à l’oubli) :', 'Artigo 17.º (Direito ao Apagamento):')}</strong>{' '}
                {tr('Instant, programmatic cryptographic erasure of all assessment telemetry upon user request.', 'Effacement cryptographique instantané et programmatique sur simple demande.', 'Apagamento criptográfico instantâneo e programático a pedido do utilizador.')}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 font-bold">✓</span>
              <span>
                <strong>{tr('Article 20 (Data Portability):', 'Article 20 (Portabilité des données) :', 'Artigo 20.º (Portabilidade dos Dados):')}</strong>{' '}
                {tr('Export your complete psychometric dossier in machine-readable JSON or standard PDF format at any time.', 'Exportez votre dossier psychométrique complet en JSON ou PDF à tout moment.', 'Exporte o seu dossiê psicométrico completo em JSON legível ou PDF padrão a qualquer momento.')}
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Security Architecture Box */}
      <div className="bg-slate-900 p-8 sm:p-10 rounded-2xl space-y-6">
        <h2 className="text-xl font-bold text-white">
          {tr('Cryptographic & Data Security Architecture', 'Architecture cryptographique & sécurité des données', 'Arquitetura Criptográfica e Segurança de Dados')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs text-slate-300">
          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <span className="text-teal-400 font-mono font-bold block">{tr('ENCRYPTION AT REST', 'CHIFFREMENT AU REPOS', 'ENCRIPTAÇÃO EM REPOUSO')}</span>
            <strong className="text-white block">AES-256 GCM</strong>
            <p className="text-slate-400">
              {tr('All candidate identifiers and raw test responses are encrypted using envelope keys rotated automatically.', 'Tous les identifiants et réponses brutes sont chiffrés avec rotation automatique des clés.', 'Todos os identificadores e respostas brutas são encriptados com rotação automática de chaves.')}
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <span className="text-teal-400 font-mono font-bold block">{tr('TRANSIT SECURITY', 'SÉCURITÉ EN TRANSIT', 'SEGURANÇA EM TRÂNSITO')}</span>
            <strong className="text-white block">TLS 1.3 Strict</strong>
            <p className="text-slate-400">
              {tr('HSTS preloaded with perfect forward secrecy across all browser client connections and API endpoints.', 'HSTS préchargé avec confidentialité persistante sur toutes les connexions navigateur et API.', 'HSTS pré-carregado com sigilo perfeito em todas as ligações de navegador e API.')}
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <span className="text-teal-400 font-mono font-bold block">{tr('ACCESS CONTROL', 'CONTRÔLE D’ACCÈS', 'CONTROLO DE ACESSO')}</span>
            <strong className="text-white block">{tr('Zero Commercial Selling', 'Zéro revente commerciale', 'Zero Venda Comercial')}</strong>
            <p className="text-slate-400">
              {tr('Vantage will NEVER monetize candidate personal data, train external models on candidate identities, or sell data to brokers.', 'Vantage ne monétisera JAMAIS vos données personnelles ni ne les vendra à des courtiers.', 'O Vantage NUNCA monetizará dados pessoais de candidatos nem venderá dados a corretores.')}
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <span className="text-teal-400 font-mono font-bold block">{tr('AUDITABILITY', 'AUDITABILITÉ', 'AUDITABILIDADE')}</span>
            <strong className="text-white block">{tr('Immutable Audit Trails', 'Journaux d’audit immuables', 'Registos de Auditoria Imutáveis')}</strong>
            <p className="text-slate-400">
              {tr('Every record access, scoring request, and consent grant is logged in append-only cryptographic audit logs.', 'Chaque accès, calcul de score et consentement est inscrit dans des journaux cryptographiques en ajout seul.', 'Cada acesso, pedido de pontuação e consentimento é registado em logs criptográficos imutáveis.')}
            </p>
          </div>
        </div>
      </div>

      {/* Privacy Officer Contact */}
      <div className="bg-slate-900 p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">
            {tr('Exercise Your Statutory Privacy Rights', 'Exercer vos droits légaux à la vie privée', 'Exerça os seus Direitos Legais de Privacidade')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
            {tr(
              'Candidates can request data export, audit log inspection, or immediate record purging by contacting our Data Protection Officer at privacy@vantage-talent.org.',
              'Les candidats peuvent demander l’exportation, l’inspection des journaux d’audit ou la suppression immédiate en écrivant à privacy@vantage-talent.org.',
              'Os candidatos podem solicitar exportação de dados, inspeção de auditoria ou eliminação imediata através de privacy@vantage-talent.org.'
            )}
          </p>
        </div>

        <button
          onClick={() => onNavigate('gov_youth_safeguarding')}
          className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          {tr('View Youth Safeguarding Policy →', 'Politique de protection des mineurs →', 'Ver Política de Proteção Juvenil →')}
        </button>
      </div>
    </div>
  );
};
