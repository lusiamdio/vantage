/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage B2B Institutional & Enterprise Licensing Commercial Page
 * Full dedicated commercial webpage for universities, colleges, corporate HR, and recruitment agencies.
 */

import React, { useState } from 'react';
import { useI18n } from '../../../services/i18nContext';

interface B2BInstitutionalLicensingPageProps {
  onNavigate: (view: string) => void;
  onOpenInstitutionalConsole: () => void;
}

export const B2BInstitutionalLicensingPage: React.FC<B2BInstitutionalLicensingPageProps> = ({
  onNavigate,
  onOpenInstitutionalConsole,
}) => {
  const { tr } = useI18n();
  const [rfpName, setRfpName] = useState('');
  const [rfpOrg, setRfpOrg] = useState('');
  const [rfpEmail, setRfpEmail] = useState('');
  const [rfpCohortSize, setRfpCohortSize] = useState('500 - 2,000 students/year');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rfpError, setRfpError] = useState<string | null>(null);

  const handleRfpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setRfpError(null);
    try {
      const res = await fetch('/api/commercial/rfp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: rfpName.trim(),
          organization: rfpOrg.trim(),
          email: rfpEmail.trim(),
          cohortSize: rfpCohortSize,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRfpError(
          data?.error ||
            tr(
              'Unable to submit RFP request.',
              'Impossible d’envoyer la demande de soumission.',
              'Não foi possível enviar o pedido de proposta.'
            )
        );
        return;
      }
      setSubmitted(true);
    } catch {
      setRfpError(
        tr(
          'Network error submitting institutional RFP request.',
          'Erreur réseau lors de l’envoi de la demande institutionnelle.',
          'Erro de rede ao enviar o pedido institucional.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 space-y-12">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <button onClick={() => onNavigate('landing')} className="hover:text-white transition-colors">
          {tr('Home', 'Accueil', 'Início')}
        </button>
        <span aria-hidden="true">/</span>
        <button onClick={() => onNavigate('pricing')} className="hover:text-white transition-colors">
          {tr('Commercial Models', 'Modèles Commerciaux', 'Modelos Comerciais')}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-teal-400 font-medium">
          {tr(
            'B2B University & Corporate Licensing',
            'Licences Universitaires & Entreprise B2B',
            'Licenciamento Universitário e Corporativo B2B'
          )}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-widest">
          <span>{tr('Enterprise & Higher Education', 'Entreprise & Enseignement Supérieur', 'Empresa e Ensino Superior')}</span>
          <span aria-hidden="true">·</span>
          <span>{tr('Cohort Analytics & Recruitment Automation', 'Analytique de Cohorte & Automatisation du Recrutement', 'Análise de Coortes e Automação de Recrutamento')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr(
            'Institutional Talent Intelligence & Enterprise Licensing',
            'Intelligence Institutionnelle des Talents & Licences Entreprise',
            'Inteligência Institucional de Talentos e Licenciamento Empresarial'
          )}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-4xl leading-relaxed">
          {tr(
            'Universities, colleges, and enterprise human capital teams use Vantage to assess student cohorts and recruitment candidate pools at scale. Detect faculty skill deficits, benchmark graduate employability, and execute bulk testing campaigns with customizable cut-off scoring standards.',
            'Les universités, établissements supérieurs et directions du capital humain utilisent Vantage pour évaluer les cohortes étudiantes et viviers de candidats à grande échelle. Détectez les déficits de compétences par faculté, évaluez l’employabilité des diplômés et pilotez des campagnes avec seuils personnalisés.',
            'Universidades, faculdades e equipas corporativas de capital humano utilizam o Vantage para avaliar coortes estudantis e grupos de candidatos em larga escala. Detete défices de competências por faculdade, avalie a empregabilidade e execute campanhas em massa com limiares personalizados.'
          )}
        </p>
      </div>

      {/* Licensing Tiers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Tier 1: Departmental */}
        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between hover:bg-slate-850 transition-colors">
          <div className="space-y-4">
            <span className="text-xs font-mono text-teal-400 uppercase font-bold">
              {tr('Department Tier', 'Offre Département', 'Nível Departamento')}
            </span>
            <h2 className="text-xl font-bold text-white">
              {tr('Academic Faculty Pass', 'Passe Faculté Académique', 'Passe de Faculdade Académica')}
            </h2>
            <div className="text-3xl font-extrabold text-white font-mono">
              $1,800 <span className="text-xs font-normal text-slate-400 font-sans">{tr('/ annum', '/ an', '/ ano')}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'Ideal for single academic departments, pilot university faculties, and boutique recruitment teams.',
                'Idéal pour un département académique unique, une faculté pilote ou une équipe de recrutement spécialisée.',
                'Ideal para departamentos académicos individuais, faculdades piloto e equipas especializadas de recrutamento.'
              )}
            </p>
            <ul className="space-y-2.5 text-xs text-slate-300 pt-4">
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Up to 350 candidate assessments/year', 'Jusqu’à 350 évaluations de candidats/an', 'Até 350 avaliações de candidatos/ano')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Faculty-level skills-gap matrix', 'Matrice des écarts de compétences par faculté', 'Matriz de défice de competências por faculdade')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Individual candidate PDF report exports', 'Exports de rapports PDF individuels par candidat', 'Exportações de relatórios PDF individuais')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('POPIA / NDPA compliant anonymity controls', 'Contrôles d’anonymat conformes POPIA / NDPA', 'Controlos de anonimato conformes POPIA / NDPA')}</span>
              </li>
            </ul>
          </div>

          <button
            onClick={onOpenInstitutionalConsole}
            className="mt-8 w-full py-3 px-4 text-xs font-bold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors text-center"
          >
            {tr('Launch Department Console', 'Ouvrir la console département', 'Abrir Consola de Departamento')}
          </button>
        </div>

        {/* Tier 2: Campus-Wide */}
        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between shadow-2xl relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-teal-400 text-slate-950 text-[11px] font-bold uppercase tracking-wider rounded-full">
            {tr('Recommended for Universities', 'Recommandé pour les universités', 'Recomendado para Universidades')}
          </div>

          <div className="space-y-4">
            <span className="text-xs font-mono text-teal-400 uppercase font-bold">
              {tr('Campus-Wide Tier', 'Offre Campus Global', 'Nível Campus Completo')}
            </span>
            <h2 className="text-xl font-bold text-white">
              {tr('Institutional Console', 'Console Institutionnelle', 'Consola Institucional')}
            </h2>
            <div className="text-3xl font-extrabold text-white font-mono">
              $3,500 <span className="text-xs font-normal text-slate-400 font-sans">{tr('/ annum', '/ an', '/ ano')}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'For comprehensive universities, colleges, and national graduate recruitment schemes.',
                'Pour les universités complètes, grandes écoles et programmes nationaux de recrutement de diplômés.',
                'Para universidades abrangentes, faculdades e programas nacionais de recrutamento de graduados.'
              )}
            </p>
            <ul className="space-y-2.5 text-xs text-slate-300 pt-4">
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Up to 1,500 candidate assessments/year', 'Jusqu’à 1 500 évaluations de candidats/an', 'Até 1.500 avaliações de candidatos/ano')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Cross-faculty benchmarking & heatmaps', 'Étalonnage inter-facultés & cartes thermiques', 'Benchmarking interfaculdades e mapas de calor')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Bulk campaign manager with custom cut-off Stens', 'Gestionnaire de campagnes avec seuils Sten personnalisés', 'Gestor de campanhas em massa com cortes Sten personalizados')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('LMS integration (Moodle, Canvas, Blackboard)', 'Intégration LMS (Moodle, Canvas, Blackboard)', 'Integração LMS (Moodle, Canvas, Blackboard)')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Dedicated institutional onboarding specialist', 'Spécialiste dédié à l’intégration institutionnelle', 'Especialista dedicado de integração institucional')}</span>
              </li>
            </ul>
          </div>

          <button
            onClick={() => onNavigate('institutional_payment')}
            className="mt-8 w-full py-3 px-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors text-center shadow-md active:scale-[0.99]"
          >
            {tr('Deploy Institutional License', 'Déployer la licence institutionnelle', 'Implementar Licença Institucional')}
          </button>
        </div>

        {/* Tier 3: Enterprise & Recruitment */}
        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between hover:bg-slate-850 transition-colors">
          <div className="space-y-4">
            <span className="text-xs font-mono text-cyan-400 uppercase font-bold">
              {tr('Enterprise Tier', 'Offre Entreprise', 'Nível Empresarial')}
            </span>
            <h2 className="text-xl font-bold text-white">
              {tr('Multinational HRIS Suite', 'Suite SIRH Multinationale', 'Suite HRIS Multinacional')}
            </h2>
            <div className="text-3xl font-extrabold text-white font-mono">
              {tr('Custom', 'Sur devis', 'Personalizado')} <span className="text-xs font-normal text-slate-400 font-sans">{tr('/ quote', '/ contrat', '/ orçamento')}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'For commercial banks, telecom operators, multi-campus university systems, and global recruitment agencies.',
                'Pour les banques commerciales, opérateurs télécoms, réseaux universitaires multi-campus et cabinets internationaux.',
                'Para bancos comerciais, operadoras de telecomunicações, redes universitárias multicampus e agências globais.'
              )}
            </p>
            <ul className="space-y-2.5 text-xs text-slate-300 pt-4">
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Unlimited or 10,000+ candidates', 'Illimité ou 10 000+ candidats', 'Ilimitado ou mais de 10.000 candidatos')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Full REST API & Webhook event streaming', 'API REST complète & flux d’événements Webhook', 'API REST completa e streaming de eventos Webhook')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('Custom norm group creation & proprietary benchmarks', 'Création de groupes normatifs et référentiels dédiés', 'Criação de grupos normativos e benchmarks próprios')}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-teal-400">✓</span>
                <span>{tr('99.9% SLA & dedicated data science support', 'SLA 99,9 % & support data science dédié', 'SLA de 99,9% e suporte dedicado em ciência de dados')}</span>
              </li>
            </ul>
          </div>

          <a
            href="#rfp-form"
            className="mt-8 w-full py-3 px-4 text-xs font-bold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors text-center block"
          >
            {tr('Request Enterprise RFP →', 'Demander un devis entreprise →', 'Solicitar Proposta Empresarial →')}
          </a>
        </div>
      </div>

      {/* Integration Stack Capabilities */}
      <div className="bg-slate-900 rounded-2xl p-8 sm:p-10 space-y-6">
        <h2 className="text-xl font-bold text-white">
          {tr(
            'Academic & Enterprise Integration Capabilities',
            'Capacités d’intégration académique & entreprise',
            'Capacidades de Integração Académica e Empresarial'
          )}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs text-slate-300">
          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">{tr('Learning Management Systems (LMS)', 'Systèmes de gestion de l’apprentissage (LMS)', 'Sistemas de Gestão da Aprendizagem (LMS)')}</strong>
            <p className="text-slate-400">
              {tr(
                'Native LTI 1.3 integrations for Canvas, Moodle, and Blackboard Learn. Embed assessments directly inside student orientation modules.',
                'Intégrations LTI 1.3 natives pour Canvas, Moodle et Blackboard Learn. Intégrez les évaluations directement dans les parcours d’orientation.',
                'Integrações nativas LTI 1.3 para Canvas, Moodle e Blackboard Learn. Incorpore avaliações diretamente nos módulos de orientação.'
              )}
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">{tr('HRIS & ATS Connectors', 'Connecteurs SIRH & ATS', 'Conectores HRIS e ATS')}</strong>
            <p className="text-slate-400">
              {tr(
                'Integrations for Workday, Greenhouse, BambooHR, and SAP SuccessFactors for automated candidate invite dispatch and score sync.',
                'Connecteurs Workday, Greenhouse, BambooHR et SAP SuccessFactors pour l’envoi automatisé d’invitations et la synchronisation des scores.',
                'Integrações para Workday, Greenhouse, BambooHR e SAP SuccessFactors para envio automático de convites e sincronização de pontuações.'
              )}
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">{tr('Single Sign-On (SSO)', 'Authentification unique (SSO)', 'Início de Sessão Único (SSO)')}</strong>
            <p className="text-slate-400">
              {tr(
                'SAML 2.0 and OpenID Connect (OIDC) compatibility with university Active Directory, Google Workspace, and Microsoft Entra ID.',
                'Compatibilité SAML 2.0 et OpenID Connect (OIDC) avec Active Directory, Google Workspace et Microsoft Entra ID.',
                'Compatibilidade SAML 2.0 e OpenID Connect (OIDC) com Active Directory universitário, Google Workspace e Microsoft Entra ID.'
              )}
            </p>
          </div>

          <div className="p-4 bg-slate-950/70 rounded-xl space-y-2">
            <strong className="text-white block">{tr('Automated Campaign Cut-offs', 'Seuils automatisés de campagne', 'Cortes Automatizados de Campanha')}</strong>
            <p className="text-slate-400">
              {tr(
                'Set multi-metric cut-off gates (e.g. GCAT > 70th percentile AND Conscientiousness Sten > 6) for automated graduate candidate routing.',
                'Définissez des seuils multimétriques (ex. GCAT > 70e percentile ET Conscienciosité Sten > 6) pour le tri automatisé des diplômés.',
                'Defina portas de corte multimétricas (ex.: GCAT > percentil 70 E Conscienciosidade Sten > 6) para triagem automática de candidatos.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* RFP Request Form */}
      <div id="rfp-form" className="bg-slate-900 rounded-2xl p-8 sm:p-10 space-y-6">
        <div className="max-w-2xl">
          <span className="text-xs font-mono text-teal-400 uppercase tracking-wider block mb-1">
            {tr('Institutional Procurement', 'Marchés Institutionnels', 'Contratação Institucional')}
          </span>
          <h2 className="text-2xl font-bold text-white">
            {tr('Request University or Enterprise Quotation', 'Demander un devis universitaire ou entreprise', 'Solicitar Cotação Universitária ou Empresarial')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {tr(
              'Our educational solutions team will prepare a customized proposal with regional currency invoicing (ZAR, KES, NGN, USD).',
              'Notre équipe de solutions éducatives préparera une proposition sur mesure avec facturation en devise régionale (ZAR, KES, NGN, USD).',
              'A nossa equipa de soluções educativas preparará uma proposta personalizada com faturação em moeda regional (ZAR, KES, NGN, USD).'
            )}
          </p>
        </div>

        {submitted ? (
          <div className="p-6 bg-teal-950/40 rounded-xl text-teal-200 text-xs sm:text-sm space-y-2">
            <strong className="text-white font-bold block text-base">
              {tr('Request Successfully Dispatched!', 'Demande envoyée avec succès !', 'Pedido Enviado com Sucesso!')}
            </strong>
            <p>
              {tr(
                'Our Higher Education Solutions Architect will review your institution’s requirements and respond within 24 business hours.',
                'Notre architecte des solutions académiques examinera les besoins de votre institution et répondra sous 24 heures ouvrées.',
                'O nosso Arquiteto de Soluções Académicas irá analisar os requisitos da sua instituição e responder dentro de 24 horas úteis.'
              )}
            </p>
          </div>
        ) : (
          <form onSubmit={handleRfpSubmit} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Your Full Name', 'Votre nom complet', 'O seu nome completo')}
                </label>
                <input
                  type="text"
                  required
                  value={rfpName}
                  onChange={(e) => setRfpName(e.target.value)}
                  placeholder={tr('Full Name', 'Nom complet', 'Nome completo')}
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('University / Organization', 'Université / Organisation', 'Universidade / Organização')}
                </label>
                <input
                  type="text"
                  required
                  value={rfpOrg}
                  onChange={(e) => setRfpOrg(e.target.value)}
                  placeholder={tr('University or Enterprise Name', 'Nom de l’université ou entreprise', 'Nome da Universidade ou Empresa')}
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Official Email Address', 'Adresse e-mail officielle', 'Endereço de e-mail oficial')}
                </label>
                <input
                  type="email"
                  required
                  value={rfpEmail}
                  onChange={(e) => setRfpEmail(e.target.value)}
                  placeholder="contact@institution.org"
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Expected Annual Cohort Size', 'Taille annuelle estimée de la cohorte', 'Dimensão Anual Esperada da Coorte')}
                </label>
                <select
                  value={rfpCohortSize}
                  onChange={(e) => setRfpCohortSize(e.target.value)}
                  className="w-full bg-slate-950 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="100 - 500 students/year">{tr('100 - 500 students/year', '100 - 500 étudiants/an', '100 - 500 estudantes/ano')}</option>
                  <option value="500 - 2,000 students/year">{tr('500 - 2,000 students/year', '500 - 2 000 étudiants/an', '500 - 2.000 estudantes/ano')}</option>
                  <option value="2,000 - 10,000 students/year">{tr('2,000 - 10,000 students/year', '2 000 - 10 000 étudiants/an', '2.000 - 10.000 estudantes/ano')}</option>
                  <option value="10,000+ students/year">{tr('10,000+ students/year (National / Multi-Campus)', '10 000+ étudiants/an (National / Multi-campus)', '10.000+ estudantes/ano (Nacional / Multicampus)')}</option>
                </select>
              </div>
            </div>

            {rfpError && (
              <div className="p-3 rounded-xl bg-rose-950/60 text-rose-200 text-xs">
                {rfpError}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm disabled:opacity-50"
              >
                {submitting
                  ? tr('Submitting Request...', 'Envoi en cours...', 'A enviar pedido...')
                  : tr('Submit Institutional RFP Request', 'Envoyer la demande de devis institutionnel', 'Enviar Pedido de Proposta Institucional')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
