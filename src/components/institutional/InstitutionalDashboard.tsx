/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Institutional & Enterprise Dashboard (B2B)
 * University cohort analytics, corporate talent profiling, skills-gap heatmaps, and bulk assessment campaigns.
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  EnterpriseCampaignRecord,
  AssessmentSessionSummary,
  UserProfile,
  CampaignInvitationRecord,
} from '../../types';
import {
  createPlatformCampaign,
  fetchCampaignInvitations,
  dispatchCampaignInvitations,
} from '../../services/supabase';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';
import { TremendousPayoutsConsole } from '../payments/TremendousPayoutsConsole';

interface InstitutionalDashboardProps {
  campaigns?: EnterpriseCampaignRecord[];
  onUpdateCampaigns?: (campaigns: EnterpriseCampaignRecord[]) => void;
  sessionSummaries?: AssessmentSessionSummary[];
  userProfile?: UserProfile | null;
  isSuperadmin?: boolean;
  language?: SupportedLanguage;
  onCreateCampaign?: (campaign: Partial<EnterpriseCampaignRecord>) => Promise<EnterpriseCampaignRecord | null>;
  compactTables?: boolean;
}

const ANONYMITY_THRESHOLD = 15;

export const InstitutionalDashboard: React.FC<InstitutionalDashboardProps> = ({
  campaigns: externalCampaigns,
  onUpdateCampaigns,
  sessionSummaries = [],
  userProfile,
  isSuperadmin = false,
  language: languageProp,
  onCreateCampaign,
  compactTables = false,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = languageProp || ctxLanguage;
  const t = getTranslator(language);
  const [internalCampaigns, setInternalCampaigns] = useState<EnterpriseCampaignRecord[]>([]);
  const campaigns = externalCampaigns || internalCampaigns;
  const setCampaigns = onUpdateCampaigns || setInternalCampaigns;

  const organizationName =
    userProfile?.organizationId ||
    campaigns[0]?.organizationName ||
    tr('Institutional Tenant Workspace', 'Espace locataire institutionnel', 'Espaço Institucional de Inquilino');

  const [activeSection, setActiveSection] = useState<'cohort' | 'visa_b2b'>('cohort');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [simulatorSten, setSimulatorSten] = useState<number>(7.0);
  const [creatingCampaign, setCreatingCampaign] = useState(false);

  // Campaign Invite Management
  const [selectedInviteCampaignId, setSelectedInviteCampaignId] = useState<string>('');
  const [inviteEmailsInput, setInviteEmailsInput] = useState('');
  const [invitations, setInvitations] = useState<CampaignInvitationRecord[]>([]);
  const [dispatchingInvites, setDispatchingInvites] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [shortlistFilterOnly, setShortlistFilterOnly] = useState(false);

  // New campaign state
  const [newCampaignName, setNewCampaignName] = useState('');
  const [newTargetRole, setNewTargetRole] = useState('');
  const [newInvitedCount, setNewInvitedCount] = useState(250);
  const [newCutoffSten, setNewCutoffSten] = useState(7.0);

  // Scope sessionSummaries strictly to this institution when applicable
  const scopedSummaries = useMemo(() => {
    if (isSuperadmin || !userProfile?.organizationId) return sessionSummaries;
    return sessionSummaries.filter(
      (s) => !s.organizationId || s.organizationId === userProfile.organizationId
    );
  }, [sessionSummaries, userProfile?.organizationId, isSuperadmin]);

  // N >= 15 privacy protection gate (non-superadmin tenants see masked candidate identifiers below N=15)
  const meetsAnonymityThreshold = isSuperadmin || scopedSummaries.length >= ANONYMITY_THRESHOLD;

  // Approximate Sten conversion from cognitive percentile (Mean Sten 5.5, SD 2.0)
  const estimateSten = (percentile: number) => {
    const z = (percentile - 50) / 21;
    return Number(Math.max(1.0, Math.min(10.0, 5.5 + z * 2.0)).toFixed(1));
  };

  useEffect(() => {
    if (!selectedInviteCampaignId && campaigns.length > 0) {
      setSelectedInviteCampaignId(campaigns[0].id);
    }
  }, [campaigns, selectedInviteCampaignId]);

  useEffect(() => {
    if (!selectedInviteCampaignId) {
      setInvitations([]);
      return;
    }
    let active = true;
    fetchCampaignInvitations(selectedInviteCampaignId).then((list) => {
      if (active) setInvitations(list);
    });
    return () => {
      active = false;
    };
  }, [selectedInviteCampaignId]);

  // Compute live institutional metrics strictly from real records
  const totalCandidates = useMemo(() => {
    const campaignCompleted = campaigns.reduce((sum, c) => sum + (c.completed || 0), 0);
    return Math.max(scopedSummaries.length, campaignCompleted);
  }, [campaigns, scopedSummaries]);

  const totalInvited = useMemo(
    () => campaigns.reduce((sum, c) => sum + (c.candidatesInvited || 0), 0),
    [campaigns]
  );

  const completionRate = useMemo(() => {
    if (totalInvited > 0) {
      const completed = campaigns.reduce((sum, c) => sum + (c.completed || 0), 0);
      return Math.min(100, Math.round((completed / totalInvited) * 100));
    }
    return scopedSummaries.length > 0 ? 100 : 0;
  }, [campaigns, totalInvited, scopedSummaries]);

  const averageCognitivePercentile = useMemo(() => {
    if (scopedSummaries.length === 0) return 0;
    const sum = scopedSummaries.reduce((acc, s) => acc + (s.cognitivePercentile || 0), 0);
    return Math.round(sum / scopedSummaries.length);
  }, [scopedSummaries]);

  const topHollandCode = useMemo(() => {
    if (scopedSummaries.length === 0) return '—';
    const counts: Record<string, number> = {};
    for (const s of scopedSummaries) {
      if (s.hollandCode) counts[s.hollandCode] = (counts[s.hollandCode] || 0) + 1;
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted[0]?.[0] || '—';
  }, [scopedSummaries]);

  const shortlistedSummaries = useMemo(() => {
    return scopedSummaries.filter((s) => estimateSten(s.cognitivePercentile || 0) >= simulatorSten);
  }, [scopedSummaries, simulatorSten]);

  const displayedSummaries = shortlistFilterOnly ? shortlistedSummaries : scopedSummaries;

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignName.trim()) return;
    setCreatingCampaign(true);

    const draftPayload: Partial<EnterpriseCampaignRecord> = {
      organizationId: userProfile?.organizationId,
      organizationName,
      name: newCampaignName.trim(),
      targetRole: newTargetRole.trim() || 'General Graduate Cohort',
      candidatesInvited: newInvitedCount,
      completed: 0,
      completionRate: 0,
      deadline: '2026-12-31',
      status: 'Active',
      cutOffSten: newCutoffSten,
    };

    try {
      let persisted: EnterpriseCampaignRecord | null = null;
      if (onCreateCampaign) {
        persisted = await onCreateCampaign(draftPayload);
      } else {
        persisted = await createPlatformCampaign(draftPayload);
      }

      const finalRecord: EnterpriseCampaignRecord = persisted || {
        id: `camp_${Date.now()}`,
        organizationId: userProfile?.organizationId,
        organizationName,
        name: draftPayload.name || '',
        targetRole: draftPayload.targetRole || 'General Graduate Cohort',
        candidatesInvited: newInvitedCount,
        completed: 0,
        completionRate: 0,
        deadline: '2026-12-31',
        status: 'Active',
        cutOffSten: newCutoffSten,
      };

      setCampaigns([finalRecord, ...campaigns]);
      setSelectedInviteCampaignId(finalRecord.id);
      setShowCreateForm(false);
      setNewCampaignName('');
      setNewTargetRole('');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handleDispatchInvites = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInviteCampaignId || !inviteEmailsInput.trim()) return;
    const emails = inviteEmailsInput
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.includes('@'));
    if (emails.length === 0) return;

    setDispatchingInvites(true);
    try {
      const res = await dispatchCampaignInvitations(selectedInviteCampaignId, emails);
      if (res?.invitations) {
        setInvitations((prev) => [...res.invitations, ...prev]);
        setInviteEmailsInput('');
        if (res.campaign) {
          setCampaigns(
            campaigns.map((c) => (c.id === res.campaign!.id ? res.campaign! : c))
          );
        }
      }
    } finally {
      setDispatchingInvites(false);
    }
  };

  const handleCopyInviteLink = (token: string) => {
    const link = `${window.location.origin}/?invite=${token}`;
    navigator.clipboard?.writeText(link);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const campaignStatusLabel = (status: string) => {
    switch (status) {
      case 'Active':
        return tr('Active', 'Active', 'Ativa');
      case 'Draft':
        return tr('Draft', 'Brouillon', 'Rascunho');
      case 'Paused':
        return tr('Paused', 'En pause', 'Pausada');
      case 'Completed':
        return tr('Completed', 'Terminée', 'Concluída');
      case 'Archived':
        return tr('Archived', 'Archivée', 'Arquivada');
      default:
        return status;
    }
  };

  // CSV Export strictly from live records (respects N>=15 masking)
  const handleExportCohortCsv = () => {
    const headers = [
      tr('Record Type', 'Type d’enregistrement', 'Tipo de Registo'),
      tr('Name / Title', 'Nom / Titre', 'Nome / Título'),
      tr('Detail', 'Détail', 'Detalhe'),
      tr('Score / Count', 'Score / Nombre', 'Pontuação / Contagem'),
      tr('Status / Timestamp', 'Statut / Horodatage', 'Estado / Data'),
    ];
    const campaignRows = campaigns.map((c) => [
      `"${tr('Campaign', 'Campagne', 'Campanha')}"`,
      `"${c.name}"`,
      `"${c.targetRole}"`,
      `${c.completed}/${c.candidatesInvited}`,
      `"${c.status}"`,
    ]);
    const sessionRows = scopedSummaries.map((s, idx) => [
      `"${tr('Assessment Session', 'Session d’évaluation', 'Sessão de Avaliação')}"`,
      `"${meetsAnonymityThreshold ? s.candidateName : `${tr('Protected Candidate', 'Candidat protégé', 'Candidato Protegido')} #${idx + 1}`}"`,
      `"Holland: ${s.hollandCode}"`,
      `${s.cognitivePercentile}% (Sten ${estimateSten(s.cognitivePercentile || 0)})`,
      `"${s.validityStatus}"`,
    ]);

    const rows = [...campaignRows, ...sessionRows];
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Vantage_Cohort_Analytics_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Dynamic yield estimation grounded in real candidates when present
  const calculateSimulatedYield = (sten: number) => {
    if (totalCandidates === 0) return { qualifiedCount: 0, pct: 0 };
    if (scopedSummaries.length > 0) {
      const qCount = scopedSummaries.filter(
        (s) => estimateSten(s.cognitivePercentile || 0) >= sten
      ).length;
      return {
        qualifiedCount: qCount,
        pct: Math.round((qCount / scopedSummaries.length) * 100),
      };
    }
    const normalizedRatio = Math.max(0.08, Math.min(0.95, 1 - ((sten - 4.0) / 5.5) * 0.85));
    const pct = Math.round(normalizedRatio * 100);
    const qualifiedCount = Math.round(totalCandidates * normalizedRatio);
    return { qualifiedCount, pct };
  };

  const simulatedYield = calculateSimulatedYield(simulatorSten);

  if (showCreateForm) {
    return (
      <div className="w-full max-w-3xl mx-auto px-6 sm:px-10 py-12 space-y-6">
        <button
          type="button"
          onClick={() => setShowCreateForm(false)}
          className="text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          {tr('← Back to Cohort Analytics & Campaigns', '← Retour aux analyses de cohorte & campagnes', '← Voltar à Analítica de Coorte e Campanhas')}
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-teal-400 block mb-1">
              {organizationName} · {tr('Bulk Assessment Dispatch', 'Envoi d’évaluations groupées', 'Envio de Avaliações em Massa')}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              {tr('Create Assessment Campaign', 'Créer une campagne d’évaluation', 'Criar Campanha de Avaliação')}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {tr(
                'Configure bulk candidate invitations with cut-off scoring standards and cohort deadlines.',
                'Configurez des invitations groupées avec des seuils Sten et des échéances de cohorte.',
                'Configure convites em massa para candidatos com notas de corte Sten e prazos de coorte.'
              )}
            </p>
          </div>

          <form onSubmit={handleCreateCampaign} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Campaign Title', 'Titre de la campagne', 'Título da Campanha')}
              </label>
              <input
                type="text"
                required
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                placeholder={tr(
                  'e.g. 2026 Energy Engineering Graduate Intake',
                  'ex. Recrutement diplômés génie énergétique 2026',
                  'ex. Admissão de Licenciados em Engenharia de Energia 2026'
                )}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Target Role / Track', 'Poste / Filière cible', 'Função / Via Alvo')}
              </label>
              <input
                type="text"
                value={newTargetRole}
                onChange={(e) => setNewTargetRole(e.target.value)}
                placeholder={tr(
                  'e.g. Junior Solar Grid Engineers',
                  'ex. Ingénieurs réseaux solaires juniors',
                  'ex. Engenheiros Juniores de Redes Solares'
                )}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Candidate Invites', 'Invitations candidats', 'Convites a Candidatos')}
                </label>
                <input
                  type="number"
                  value={newInvitedCount}
                  onChange={(e) => setNewInvitedCount(Number(e.target.value))}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Cut-Off Sten (1-10)', 'Seuil Sten (1-10)', 'Nota de Corte Sten (1-10)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="10"
                  value={newCutoffSten}
                  onChange={(e) => setNewCutoffSten(Number(e.target.value))}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                {tr('Cancel', 'Annuler', 'Cancelar')}
              </button>
              <button
                type="submit"
                disabled={creatingCampaign}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl disabled:opacity-50"
              >
                {creatingCampaign
                  ? tr('Launching...', 'Lancement...', 'A lançar...')
                  : tr('Launch Campaign', 'Lancer la campagne', 'Lançar Campanha')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 print:bg-white print:text-slate-950">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <span>{organizationName}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('Enterprise B2B Tier', 'Offre Entreprise B2B', 'Nível Empresarial B2B')}</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-400 font-semibold">
              {tr('Multi-tenant Active', 'Multi-locataire actif', 'Multilocatário Ativo')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.institutionTitle || tr('Institutional Talent & Cohort Intelligence', 'Intelligence Institutionnelle & Cohortes', 'Inteligência Institucional e Coortes')}
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-3xl leading-relaxed">
            {t.institutionSubtitle ||
              tr(
                'Aggregated psychometric benchmarking, cohort assessment tracking, and recruitment assessment campaigns.',
                'Benchmarking psychométrique agrégé, suivi des cohortes et campagnes d’évaluation de recrutement.',
                'Referenciação psicométrica agregada, acompanhamento de coortes e campanhas de recrutamento.'
              )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveSection('cohort')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeSection === 'cohort' ? 'bg-teal-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tr('Cohort & Campaigns', 'Cohortes & Campagnes', 'Coortes e Campanhas')}
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('visa_b2b')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeSection === 'visa_b2b' ? 'bg-teal-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tr('Tremendous B2B & Payouts', 'Tremendous B2B & Paiements', 'Tremendous B2B e Pagamentos')}
            </button>
          </div>
          {activeSection === 'cohort' && (
            <>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-lg transition-colors whitespace-nowrap"
              >
                {tr('Print Cohort Report', 'Imprimer le rapport de cohorte', 'Imprimir Relatório de Coorte')}
              </button>
              <button
                onClick={handleExportCohortCsv}
                className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-lg transition-colors whitespace-nowrap"
              >
                {tr('Export Cohort CSV ↓', 'Exporter cohorte CSV ↓', 'Exportar Coorte CSV ↓')}
              </button>
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors shadow-sm whitespace-nowrap"
              >
                {tr('Create Assessment Campaign', 'Créer une campagne d’évaluation', 'Criar Campanha de Avaliação')}
              </button>
            </>
          )}
        </div>
      </div>

      {activeSection === 'visa_b2b' ? (
        <TremendousPayoutsConsole defaultTab="funding_invoices" />
      ) : (
        <>
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Assessed Candidates', 'Candidats évalués', 'Candidatos Avaliados')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {totalCandidates.toLocaleString()}
          </div>
          <span className="text-xs text-emerald-400 mt-2 block">
            {totalCandidates > 0
              ? tr('Verified completed batteries', 'Batteries complètes vérifiées', 'Baterias concluídas verificadas')
              : tr('Awaiting first candidate submission', 'En attente de la première soumission', 'A aguardar primeira submissão')}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Battery Completion Rate', 'Taux d’achèvement des batteries', 'Taxa de Conclusão da Bateria')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-teal-400 font-mono tabular-nums">
            {completionRate}%
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {campaigns.length}{' '}
            {campaigns.length === 1
              ? tr('active campaign', 'campagne active', 'campanha ativa')
              : tr('active campaigns', 'campagnes actives', 'campanhas ativas')}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Mean Cognitive Aptitude', 'Aptitude cognitive moyenne', 'Aptidão Cognitiva Média')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-cyan-400 font-mono tabular-nums">
            {averageCognitivePercentile > 0 ? `${averageCognitivePercentile}%` : '—'}
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {tr('Live IRT norm baseline', 'Référence normative TRI en direct', 'Linha de base normativa TRI em direto')}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            {tr('Dominant Holland Cluster', 'Cluster Holland dominant', 'Cluster Holland Dominante')}
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {topHollandCode}
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {tr('Most frequent vocational code', 'Code professionnel le plus fréquent', 'Código vocacional mais frequente')}
          </span>
        </div>
      </div>

      {/* Interactive Candidate Cut-Off Simulator Box */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-teal-400 uppercase font-bold tracking-wider block mb-0.5">
              {tr('Recruitment Analytics Simulator', 'Simulateur analytique de recrutement', 'Simulador Analítico de Recrutamento')}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {tr('Dynamic Cut-Off Sten & Shortlist Forecaster', 'Seuil Sten dynamique & prévision de présélection', 'Previsão Dinâmica de Corte Sten e Lista Curta')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Simulate candidate qualification pools against your live cohort before dispatching interview rounds.',
                'Simulez les viviers qualifiés de votre cohorte avant d’envoyer les invitations aux entretiens.',
                'Simule grupos de candidatos qualificados na sua coorte ativa antes de enviar rondas de entrevistas.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-950/70 p-3 rounded-xl shrink-0">
            <div>
              <span className="text-[11px] text-slate-500 block">{tr('QUALIFYING SHORTLIST', 'PRÉSÉLECTION QUALIFIÉE', 'LISTA CURTA QUALIFICADA')}</span>
              <span className="text-lg font-bold text-teal-400 font-mono tabular-nums">
                {simulatedYield.qualifiedCount} {tr('candidates', 'candidats', 'candidatos')} ({simulatedYield.pct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs text-slate-400 font-mono">
            <span>{tr('Sten Cut-off:', 'Seuil Sten :', 'Corte Sten:')} {simulatorSten.toFixed(1)} / 10.0</span>
            <span>
              {tr(
                `Yield: ${simulatedYield.pct}% of active cohort`,
                `Rendement : ${simulatedYield.pct} % de la cohorte active`,
                `Rendimento: ${simulatedYield.pct}% da coorte ativa`
              )}
            </span>
          </div>
          <input
            type="range"
            min="4.0"
            max="9.0"
            step="0.5"
            value={simulatorSten}
            onChange={(e) => setSimulatorSten(parseFloat(e.target.value))}
            className="w-full accent-teal-400 h-2 bg-slate-950 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-500 font-mono">
            <span>{tr('4.0 (Broad Vocational Intake)', '4.0 (Admission professionnelle large)', '4.0 (Admissão Vocacional Ampla)')}</span>
            <span>{tr('6.5 (Standard Graduate Bar)', '6.5 (Seuil standard diplômés)', '6.5 (Padrão de Licenciados)')}</span>
            <span>{tr('9.0 (Elite Technical Residency)', '9.0 (Résidence technique d’élite)', '9.0 (Residência Técnica de Elite)')}</span>
          </div>
        </div>
      </div>

      {/* Cohort Assessment Telemetry Table with N>=15 Identity Gate */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">
              {tr('Completed Cohort Assessments & Shortlist', 'Évaluations terminées & présélection', 'Avaliações de Coorte Concluídas e Lista Curta')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                `Live candidate evaluations synced from psychometric sessions compared against Sten ${simulatorSten.toFixed(1)}`,
                `Évaluations en direct synchronisées et comparées au seuil Sten ${simulatorSten.toFixed(1)}`,
                `Avaliações em direto sincronizadas a partir de sessões psicométricas face ao corte Sten ${simulatorSten.toFixed(1)}`
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShortlistFilterOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                shortlistFilterOnly
                  ? 'bg-teal-400 text-slate-950'
                  : 'bg-slate-950 text-slate-300 hover:text-white'
              }`}
            >
              {shortlistFilterOnly
                ? tr(`Shortlisted Only (${shortlistedSummaries.length})`, `Présélectionnés uniquement (${shortlistedSummaries.length})`, `Apenas Lista Curta (${shortlistedSummaries.length})`)
                : tr('Filter Qualifying Shortlist', 'Filtrer la présélection', 'Filtrar Lista Curta Qualificada')}
            </button>
            <span className="text-xs text-slate-500 font-mono">
              {tr('Records:', 'Dossiers :', 'Registos:')} {displayedSummaries.length}
            </span>
          </div>
        </div>

        {!meetsAnonymityThreshold && scopedSummaries.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-950/40 text-amber-200 text-xs leading-relaxed">
            <strong>
              {tr(
                `POPIA / GDPR Cohort Anonymity Gate (${scopedSummaries.length} / ${ANONYMITY_THRESHOLD}):`,
                `Seuil d’anonymat de cohorte POPIA / RGPD (${scopedSummaries.length} / ${ANONYMITY_THRESHOLD}) :`,
                `Portal de Anonimato de Coorte POPIA / RGPD (${scopedSummaries.length} / ${ANONYMITY_THRESHOLD}):`
              )}
            </strong>{' '}
            {tr(
              `Individual candidate names are automatically masked until at least ${ANONYMITY_THRESHOLD} candidates complete the battery for your institution. Aggregate percentiles and Sten eligibility remain active.`,
              `Les noms des candidats sont automatiquement masqués tant qu’au moins ${ANONYMITY_THRESHOLD} candidats n’ont pas terminé la batterie pour votre institution. Les centiles agrégés et l’éligibilité Sten restent actifs.`,
              `Os nomes individuais dos candidatos são mascarados automaticamente até pelo menos ${ANONYMITY_THRESHOLD} candidatos concluírem a bateria na sua instituição. Os percentis agregados e elegibilidade Sten mantêm-se ativos.`
            )}
          </div>
        )}

        {displayedSummaries.length === 0 ? (
          <div className="p-8 bg-slate-950/60 rounded-xl text-center text-xs text-slate-400">
            {scopedSummaries.length === 0
              ? tr(
                  'No candidate assessments completed yet for this institution. Dispatch campaign invite links below to begin collecting cohort evaluations.',
                  'Aucune évaluation terminée pour cette institution. Envoyez des liens d’invitation ci-dessous pour démarrer la collecte.',
                  'Ainda não há avaliações concluídas para esta instituição. Envie ligações de convite abaixo para começar a recolher dados.'
                )
              : tr(
                  `No candidates meet the Sten ${simulatorSten.toFixed(1)} threshold yet.`,
                  `Aucun candidat n’atteint encore le seuil Sten ${simulatorSten.toFixed(1)}.`,
                  `Nenhum candidato atinge ainda o limiar Sten ${simulatorSten.toFixed(1)}.`
                )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 bg-slate-950/40">
                  <th className="py-3 px-3 font-medium rounded-l-lg">{tr('Candidate', 'Candidat', 'Candidato')}</th>
                  <th className="py-3 px-3 font-medium">{tr('Holland Code', 'Code Holland', 'Código Holland')}</th>
                  <th className="py-3 px-3 font-medium text-right">{tr('Cognitive Percentile', 'Centile cognitif', 'Percentil Cognitivo')}</th>
                  <th className="py-3 px-3 font-medium text-right">{tr('Est. Sten', 'Sten est.', 'Sten Est.')}</th>
                  <th className="py-3 px-3 font-medium text-right">{tr('Consistency', 'Cohérence', 'Consistência')}</th>
                  <th className="py-3 px-3 font-medium">{tr('Shortlist Fit', 'Adéquation', 'Adequação')}</th>
                  <th className="py-3 px-3 font-medium rounded-r-lg">{tr('Validity', 'Validité', 'Validade')}</th>
                </tr>
              </thead>
              <tbody>
                {displayedSummaries.map((s, idx) => {
                  const rowPad = compactTables ? 'py-2' : 'py-3.5';
                  const stenVal = estimateSten(s.cognitivePercentile || 0);
                  const qualified = stenVal >= simulatorSten;
                  return (
                    <tr key={s.id} className="hover:bg-slate-850/60 transition-colors">
                      <td className={`${rowPad} px-3 font-medium text-white`}>
                        {meetsAnonymityThreshold
                          ? s.candidateName
                          : `${tr('Protected Candidate', 'Candidat protégé', 'Candidato Protegido')} #${idx + 1}`}
                      </td>
                      <td className={`${rowPad} px-3 font-mono text-teal-400`}>{s.hollandCode}</td>
                      <td className={`${rowPad} px-3 font-mono text-right text-slate-300 tabular-nums`}>
                        {s.cognitivePercentile}%
                      </td>
                      <td className={`${rowPad} px-3 font-mono text-right text-cyan-300 tabular-nums font-bold`}>
                        {stenVal.toFixed(1)}
                      </td>
                      <td className={`${rowPad} px-3 font-mono text-right text-slate-300 tabular-nums`}>
                        {s.consistencyScore}%
                      </td>
                      <td className={`${rowPad} px-3 font-mono`}>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            qualified
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : 'bg-slate-950 text-slate-400'
                          }`}
                        >
                          {qualified
                            ? tr('Meets Cut-Off', 'Seuil atteint', 'Atinge Corte')
                            : tr('Below Cut-Off', 'Sous le seuil', 'Abaixo do Corte')}
                        </span>
                      </td>
                      <td className={`${rowPad} px-3 font-mono uppercase text-emerald-400`}>{s.validityStatus}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Active Campaigns & Tokenized Candidate Invite Dispatch */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">
                {tr('Bulk Assessment Campaigns & Candidate Invites', 'Campagnes groupées & invitations candidats', 'Campanhas de Avaliação em Massa e Convites')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr(
                  'Dispatch unique candidate invitation tokens linked directly to your cohort campaigns',
                  'Générez des jetons d’invitation uniques directement liés à vos campagnes de cohorte',
                  'Envie tokens de convite únicos diretamente ligados às suas campanhas de coorte'
                )}
              </p>
            </div>
          </div>

          {campaigns.length === 0 ? (
            <div className="p-8 bg-slate-950/60 rounded-xl text-center text-xs text-slate-400">
              {tr(
                'No assessment campaigns created yet. Click “Create Assessment Campaign” to dispatch your first cohort.',
                'Aucune campagne créée pour l’instant. Cliquez sur « Créer une campagne d’évaluation » pour lancer votre première cohorte.',
                'Nenhuma campanha de avaliação criada ainda. Clique em “Criar Campanha de Avaliação” para lançar a sua primeira coorte.'
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {campaigns.map((camp) => {
                  const isSelected = camp.id === selectedInviteCampaignId;
                  return (
                    <button
                      type="button"
                      key={camp.id}
                      onClick={() => setSelectedInviteCampaignId(camp.id)}
                      className={`p-4 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-teal-950/40 ring-1 ring-teal-400/60'
                          : 'bg-slate-950/70 hover:bg-slate-950'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-white">{camp.name}</span>
                        <span className="text-[11px] font-mono text-teal-400">{campaignStatusLabel(camp.status)}</span>
                      </div>
                      <div className="text-xs text-slate-400 mb-2">
                        {tr('Target:', 'Cible :', 'Alvo:')} {camp.targetRole} · {tr('Cut-off Sten:', 'Seuil Sten :', 'Corte Sten:')} {camp.cutOffSten}
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>
                          {camp.completed} / {camp.candidatesInvited} {tr('completed', 'terminés', 'concluídos')} ({camp.completionRate}%)
                        </span>
                        <span>{tr('Deadline:', 'Échéance :', 'Prazo:')} {camp.deadline}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedInviteCampaignId && (
                <div className="p-5 rounded-xl bg-slate-950/70 space-y-4 print:hidden">
                  <div>
                    <span className="text-[11px] font-mono text-teal-400 uppercase font-bold block">
                      {tr('Tokenized Candidate Invitation Dispatch', 'Envoi d’invitations candidats par jeton', 'Envio de Convites Tokenizados a Candidatos')}
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {tr(
                        'Paste candidate email addresses (comma or newline separated) to generate campaign-bound assessment links.',
                        'Collez les adresses e-mail des candidats (séparées par virgule ou retour à la ligne) pour générer des liens liés à la campagne.',
                        'Cole os endereços de e-mail dos candidatos (separados por vírgula ou quebra de linha) para gerar ligações da campanha.'
                      )}
                    </p>
                  </div>

                  <form onSubmit={handleDispatchInvites} className="flex flex-col sm:flex-row gap-3">
                    <textarea
                      rows={2}
                      value={inviteEmailsInput}
                      onChange={(e) => setInviteEmailsInput(e.target.value)}
                      placeholder="candidat1@universite.org, candidat2@universite.org"
                      className="flex-1 bg-slate-900 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                    />
                    <button
                      type="submit"
                      disabled={dispatchingInvites || !inviteEmailsInput.trim()}
                      className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs whitespace-nowrap disabled:opacity-50"
                    >
                      {dispatchingInvites
                        ? tr('Generating Links...', 'Génération des liens...', 'A gerar ligações...')
                        : tr('Generate Invite Links', 'Générer les liens d’invitation', 'Gerar Ligações de Convite')}
                    </button>
                  </form>

                  {invitations.length > 0 && (
                    <div className="space-y-2 max-h-56 overflow-y-auto pt-2">
                      {invitations.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-white">{inv.candidateEmail}</span>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase ${
                                inv.status === 'completed'
                                  ? 'bg-emerald-400/15 text-emerald-300'
                                  : 'bg-cyan-400/15 text-cyan-300'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyInviteLink(inv.token)}
                            className="px-3 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-teal-400 font-mono text-[11px] transition-colors"
                          >
                            {copiedToken === inv.token
                              ? tr('Copied Link!', 'Lien copié !', 'Ligação copiada!')
                              : tr('Copy Invite Link', 'Copier le lien d’invitation', 'Copiar Ligação')}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 flex flex-wrap justify-between items-center gap-3 text-xs">
          <span className="text-slate-400">
            {tr(
              `Minimum Group Size Threshold: N ≥ ${ANONYMITY_THRESHOLD} (Protects individual anonymity)`,
              `Seuil minimal de groupe : N ≥ ${ANONYMITY_THRESHOLD} (Protège l’anonymat individuel)`,
              `Limiar Mínimo de Grupo: N ≥ ${ANONYMITY_THRESHOLD} (Protege o anonimato individual)`
            )}
          </span>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-teal-400 hover:text-teal-300 font-semibold transition-colors print:hidden"
          >
            {tr('+ Dispatch New Cohort', '+ Lancer une nouvelle cohorte', '+ Lançar Nova Coorte')}
          </button>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
