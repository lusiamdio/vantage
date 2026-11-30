/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Government Consultation Proposal Request Page
 * Enables ministries, public agencies, and development partners to submit
 * formal technical feasibility proposals for national workforce deployments.
 */

import React, { useState } from 'react';
import { useI18n } from '../../../services/i18nContext';

interface GovernmentConsultationPageProps {
  onNavigate: (view: string) => void;
  onOpenGovernmentConsole?: () => void;
}

export const GovernmentConsultationPage: React.FC<GovernmentConsultationPageProps> = ({
  onNavigate,
  onOpenGovernmentConsole,
}) => {
  const { tr } = useI18n();
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string>('');
  const [formData, setFormData] = useState({
    officialName: '',
    officialTitle: '',
    ministryOrAgency: '',
    governmentEmail: '',
    country: 'Kenya',
    targetCohortSize: '50,000 - 250,000 Youth',
    priorityObjectives: ['Youth TVET Retooling & Skills Mapping', 'Macro Labor Supply vs Demand Forecasting'],
    projectTimeline: 'Q1-Q2 2027 Implementation',
    hostingPreference: 'Sovereign National Cloud / On-Premise',
    notes: '',
  });

  const objectiveOptions = [
    'Youth TVET Retooling & Skills Mapping',
    'Macro Labor Supply vs Demand Forecasting',
    'National STEM & Emerging Technology Capacity',
    'AfCFTA Regional Mobility & Credential Portability',
    'Secondary to Tertiary Academic Tracking',
  ];

  const translateObjective = (obj: string) => {
    switch (obj) {
      case 'Youth TVET Retooling & Skills Mapping':
        return tr('Youth TVET Retooling & Skills Mapping', 'Réorientation EFTP des jeunes & cartographie des compétences', 'Reconversão EFTP juvenil e mapeamento de competências');
      case 'Macro Labor Supply vs Demand Forecasting':
        return tr('Macro Labor Supply vs Demand Forecasting', 'Prévision macroéconomique offre vs demande d’emploi', 'Previsão macroeconómica oferta vs procura laboral');
      case 'National STEM & Emerging Technology Capacity':
        return tr('National STEM & Emerging Technology Capacity', 'Capacité nationale STEM & technologies émergentes', 'Capacidade nacional STEM e tecnologias emergentes');
      case 'AfCFTA Regional Mobility & Credential Portability':
        return tr('AfCFTA Regional Mobility & Credential Portability', 'Mobilité régionale ZLECAf & portabilité des titres', 'Mobilidade regional ZCLCA e portabilidade de credenciais');
      case 'Secondary to Tertiary Academic Tracking':
        return tr('Secondary to Tertiary Academic Tracking', 'Suivi académique du secondaire au supérieur', 'Acompanhamento académico do secundário ao superior');
      default:
        return obj;
    }
  };

  const handleToggleObjective = (obj: string) => {
    setFormData((prev) => {
      const exists = prev.priorityObjectives.includes(obj);
      return {
        ...prev,
        priorityObjectives: exists
          ? prev.priorityObjectives.filter((item) => item !== obj)
          : [...prev.priorityObjectives, obj],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/commercial/government-consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officialName: formData.officialName.trim(),
          ministryOrAgency: formData.ministryOrAgency.trim(),
          governmentEmail: formData.governmentEmail.trim(),
          country: formData.country,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(
          data?.error ||
            tr(
              'Unable to submit consultation request. Check required fields.',
              'Impossible d’envoyer la demande de consultation. Vérifiez les champs requis.',
              'Não foi possível enviar o pedido de consulta. Verifique os campos obrigatórios.'
            )
        );
        return;
      }
      setReferenceId(data.referenceId || 'GOV-REQ-LOGGED');
      setSubmitted(true);
    } catch {
      setSubmitError(
        tr(
          'Network error submitting proposal request. Please try again.',
          'Erreur réseau lors de l’envoi de la demande. Veuillez réessayer.',
          'Erro de rede ao enviar o pedido de proposta. Tente novamente.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-12 max-w-6xl mx-auto space-y-12 text-slate-100">
      {/* Breadcrumb / Top Return */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => onNavigate('landing')}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          <span>{tr('← Back to Platform Overview', '← Retour à l’aperçu de la plateforme', '← Voltar à Visão Geral da Plataforma')}</span>
        </button>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono font-semibold">
          {tr('PUBLIC SECTOR & GOVERNMENT AFFAIRS', 'SECTEUR PUBLIC & AFFAIRES GOUVERNEMENTALES', 'SETOR PÚBLICO E ASSUNTOS GOVERNAMENTAIS')}
        </span>
      </div>

      {/* Header Banner */}
      <div className="space-y-4 text-left">
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {tr(
            'Request Public Sector Consultation & Feasibility Study',
            'Demander une consultation secteur public & étude de faisabilité',
            'Solicitar Consulta do Setor Público e Estudo de Viabilidade'
          )}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
          {tr(
            'Commission a customized government deployment proposal for Ministries of Labour, Ministries of Education, National TVET Authorities, and Regional Development Banks. Our advisory team coordinates ministerial briefings and sovereign data hosting architecture.',
            'Commandez une proposition de déploiement gouvernemental sur mesure pour les ministères du Travail, de l’Éducation, les autorités nationales EFTP et les banques régionales de développement.',
            'Encomende uma proposta personalizada de implantação governamental para Ministérios do Trabalho, Educação, Autoridades Nacionais de EFTP e Bancos Regionais de Desenvolvimento.'
          )}
        </p>
      </div>

      {/* Main Grid: Form + Proposal Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Proposal Intake Form */}
        <div className="lg:col-span-7 bg-slate-900 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6 text-left">
          {submitted ? (
            <div className="space-y-6 py-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-3xl font-bold mx-auto">
                ✓
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-white">
                  {tr('Government Consultation Proposal Logged', 'Demande de consultation gouvernementale enregistrée', 'Proposta de Consulta Governamental Registada')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  {tr(
                    'Your formal briefing request has been registered with the Vantage Public Sector Advisory Directorate. A senior labour economist will contact your office within 24 hours.',
                    'Votre demande de briefing officiel a été enregistrée auprès de la direction secteur public de Vantage. Un économiste du travail senior contactera votre cabinet sous 24 heures.',
                    'O seu pedido formal de briefing foi registado na Direção Consultiva do Setor Público do Vantage. Um economista laboral sénior contactará o seu gabinete em 24 horas.'
                  )}
                </p>
              </div>

              <div className="p-4 bg-slate-950/70 rounded-2xl text-xs text-slate-400 font-mono text-left space-y-1">
                {referenceId && (
                  <div><span className="text-slate-500">{tr('Reference ID:', 'Référence :', 'ID de Referência:')}</span> <span className="text-emerald-400">{referenceId}</span></div>
                )}
                <div><span className="text-slate-500">{tr('Official:', 'Responsable :', 'Responsável:')}</span> {formData.officialName} ({formData.officialTitle})</div>
                <div><span className="text-slate-500">{tr('Agency:', 'Organisme :', 'Organismo:')}</span> {formData.ministryOrAgency}</div>
                <div><span className="text-slate-500">{tr('Country:', 'Pays :', 'País:')}</span> {formData.country}</div>
                <div><span className="text-slate-500">{tr('Cohort Scale:', 'Taille cohorte :', 'Escala da Coorte:')}</span> {formData.targetCohortSize}</div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                {onOpenGovernmentConsole && (
                  <button
                    onClick={onOpenGovernmentConsole}
                    className="px-6 py-3 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all shadow-md"
                  >
                    {tr('Preview Live Workforce Console →', 'Aperçu de la console main-d’œuvre →', 'Pré-visualizar Consola Laboral →')}
                  </button>
                )}
                <button
                  onClick={() => onNavigate('landing')}
                  className="px-6 py-3 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-all"
                >
                  {tr('Return to Home', 'Retour à l’accueil', 'Voltar ao Início')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="pb-2">
                <span className="text-xs font-mono text-teal-400 font-bold block mb-1">{tr('SECTION 01', 'SECTION 01', 'SECÇÃO 01')}</span>
                <h3 className="text-base font-bold text-white">
                  {tr('Government Representative Information', 'Informations du représentant gouvernemental', 'Dados do Representante Governamental')}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {tr('Official Name', 'Nom officiel', 'Nome Oficial')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.officialName}
                    onChange={(e) => setFormData({ ...formData, officialName: e.target.value })}
                    placeholder={tr('Official Full Name', 'Nom complet officiel', 'Nome completo oficial')}
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {tr('Official Title / Position', 'Titre / Fonction officielle', 'Título / Cargo Oficial')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.officialTitle}
                    onChange={(e) => setFormData({ ...formData, officialTitle: e.target.value })}
                    placeholder={tr('e.g. Permanent Secretary / Director of TVET', 'ex. Secrétaire général / Directeur EFTP', 'ex.: Secretário Permanente / Diretor de EFTP')}
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {tr('Ministry, Authority or Agency', 'Ministère, autorité ou agence', 'Ministério, Autoridade ou Agência')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.ministryOrAgency}
                    onChange={(e) => setFormData({ ...formData, ministryOrAgency: e.target.value })}
                    placeholder={tr('e.g. Ministry of Labour & Social Protection', 'ex. Ministère du Travail', 'ex.: Ministério do Trabalho e Proteção Social')}
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {tr('Government Email Domain', 'E-mail gouvernemental', 'Domínio de E-mail Governamental')}
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.governmentEmail}
                    onChange={(e) => setFormData({ ...formData, governmentEmail: e.target.value })}
                    placeholder="official@ministry.gov"
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {tr('Country / Jurisdiction', 'Pays / Juridiction', 'País / Jurisdição')}
                  </label>
                  <select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  >
                    <option value="Kenya">{tr('Kenya', 'Kenya', 'Quénia')}</option>
                    <option value="South Africa">{tr('South Africa', 'Afrique du Sud', 'África do Sul')}</option>
                    <option value="Nigeria">{tr('Nigeria', 'Nigeria', 'Nigéria')}</option>
                    <option value="Ghana">Ghana</option>
                    <option value="Rwanda">Rwanda</option>
                    <option value="Tanzania">{tr('Tanzania', 'Tanzanie', 'Tanzânia')}</option>
                    <option value="Uganda">{tr('Uganda', 'Ouganda', 'Uganda')}</option>
                    <option value="Pan-African Multi-Country">{tr('Pan-African Multi-Country', 'Panafricain multi-pays', 'Pan-Africano Multipaís')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {tr('Target Youth Cohort Scale', 'Échelle cible de cohorte jeunesse', 'Escala Alvo de Coorte Juvenil')}
                  </label>
                  <select
                    value={formData.targetCohortSize}
                    onChange={(e) => setFormData({ ...formData, targetCohortSize: e.target.value })}
                    className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                  >
                    <option value="10,000 - 50,000 Youth">{tr('10,000 - 50,000 Youth (Provincial Pilot)', '10 000 - 50 000 jeunes (Pilote provincial)', '10.000 - 50.000 Jovens (Piloto Provincial)')}</option>
                    <option value="50,000 - 250,000 Youth">{tr('50,000 - 250,000 Youth (National Rollout)', '50 000 - 250 000 jeunes (Déploiement national)', '50.000 - 250.000 Jovens (Implantação Nacional)')}</option>
                    <option value="250,000+ Youth">{tr('250,000+ Youth (Continental / Nationwide)', '250 000+ jeunes (Continental / National)', '250.000+ Jovens (Continental / Nacional)')}</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 pb-1">
                <span className="text-xs font-mono text-teal-400 font-bold block mb-1">{tr('SECTION 02', 'SECTION 02', 'SECÇÃO 02')}</span>
                <h3 className="text-base font-bold text-white">
                  {tr('Strategic Policy Objectives', 'Objectifs politiques stratégiques', 'Objetivos Estratégicos de Política Pública')}
                </h3>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Select Priority Pillars', 'Sélectionner les piliers prioritaires', 'Selecionar Pilares Prioritários')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {objectiveOptions.map((obj) => {
                    const isChecked = formData.priorityObjectives.includes(obj);
                    return (
                      <button
                        type="button"
                        key={obj}
                        onClick={() => handleToggleObjective(obj)}
                        className={`p-3 rounded-xl text-xs text-left transition-all flex items-center justify-between ${
                          isChecked
                            ? 'bg-teal-950/60 text-teal-200 ring-1 ring-teal-400'
                            : 'bg-slate-950 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>{translateObjective(obj)}</span>
                        <span className="font-mono text-xs">{isChecked ? '✓' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {tr('Deployment Scope & Specific Directives (Optional)', 'Périmètre de déploiement & directives spécifiques (Optionnel)', 'Âmbito de Implantação e Diretivas Específicas (Opcional)')}
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder={tr(
                    'Specify TVET centers, national youth funds, timeline milestones, or budgetary frameworks...',
                    'Précisez les centres EFTP, fonds nationaux jeunesse, jalons ou cadres budgétaires...',
                    'Especifique centros de EFTP, fundos nacionais da juventude, marcos ou enquadramentos orçamentais...'
                  )}
                  className="w-full bg-slate-950 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-950/60 text-rose-200 text-xs">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-all shadow-lg active:scale-[0.99] text-center disabled:opacity-50"
              >
                {isSubmitting
                  ? tr('Submitting Proposal Request...', 'Envoi de la demande...', 'A enviar pedido de proposta...')
                  : tr('Submit Official Consultation Request →', 'Envoyer la demande officielle de consultation →', 'Enviar Pedido Oficial de Consulta →')}
              </button>

              <p className="text-[11px] text-slate-500 text-center">
                {tr(
                  'Submissions are treated with diplomatic confidentiality under national data protection frameworks (POPIA, NDPA, Kenya DPA).',
                  'Les demandes sont traitées avec confidentialité diplomatique selon les lois nationales de protection des données (POPIA, NDPA, Kenya DPA).',
                  'Os pedidos são tratados com confidencialidade diplomática ao abrigo dos quadros nacionais de proteção de dados (POPIA, NDPA, Kenya DPA).'
                )}
              </p>
            </form>
          )}
        </div>

        {/* Informational Side Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 rounded-3xl p-8 space-y-5 text-left">
            <span className="text-xs font-mono text-emerald-400 uppercase font-bold block">
              {tr('What Is Included In The Proposal', 'Contenu de la proposition', 'O que está incluído na proposta')}
            </span>
            <h3 className="text-xl font-bold text-white">
              {tr('Full Feasibility Dossier', 'Dossier complet de faisabilité', 'Dossiê Completo de Viabilidade')}
            </h3>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>
                  <strong>{tr('Sovereign Cloud Architecture:', 'Architecture Cloud Souverain :', 'Arquitetura de Nuvem Soberana:')}</strong>{' '}
                  {tr(
                    'Zero-data egress compliance ensuring citizen psychometric data stays within national borders.',
                    'Conformité zéro sortie de données garantissant le maintien des données citoyennes sur le territoire national.',
                    'Conformidade sem saída de dados garantindo que os dados psicométricos permanecem dentro das fronteiras nacionais.'
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>
                  <strong>{tr('TVET Retooling Matrix:', 'Matrice de réorientation EFTP :', 'Matriz de Reconversão EFTP:')}</strong>{' '}
                  {tr(
                    'Curricula adjustments indexed directly to ISCO-08 occupational shortages.',
                    'Ajustements des programmes indexés directement sur les pénuries de métiers ISCO-08.',
                    'Ajustes curriculares indexados diretamente aos défices ocupacionais ISCO-08.'
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>
                  <strong>{tr('Regional Currency Budgeting:', 'Budget en devises régionales :', 'Orçamentação em Moeda Regional:')}</strong>{' '}
                  {tr(
                    'Multi-year SLA structured in KES, ZAR, NGN, or USD.',
                    'SLA pluriannuel structuré en KES, ZAR, NGN ou USD.',
                    'SLA plurianual estruturado em KES, ZAR, NGN ou USD.'
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>
                  <strong>{tr('Psychometric Integrity Audits:', 'Audits d’intégrité psychométrique :', 'Auditorias de Integridade Psicométrica:')}</strong>{' '}
                  {tr(
                    'Comprehensive Differential Item Functioning (DIF) to avoid regional or language bias.',
                    'Analyse complète du fonctionnement différentiel des items (DIF) pour éviter tout biais régional ou linguistique.',
                    'Análise completa do Funcionamento Diferencial do Item (DIF) para evitar enviesamento regional ou linguístico.'
                  )}
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-slate-900/60 rounded-3xl p-6 text-left space-y-3">
            <span className="text-xs font-mono text-slate-400 uppercase font-bold block">
              {tr('Direct Diplomatic Liaison', 'Liaison diplomatique directe', 'Ligação Diplomática Direta')}
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {tr(
                'Prefer an encrypted diplomatic exchange or official bilateral call? Contact the Vantage Directorate of Public Sector Engagements directly:',
                'Vous préférez un échange diplomatique chiffré ou un appel bilatéral officiel ? Contactez directement la direction secteur public de Vantage :',
                'Prefere uma troca diplomática encriptada ou chamada bilateral oficial? Contacte diretamente a Direção de Relações Públicas do Vantage:'
              )}
            </p>
            <div className="p-3 bg-slate-950/70 rounded-xl text-xs font-mono text-teal-300">
              public-sector@vantage-talent.org
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
