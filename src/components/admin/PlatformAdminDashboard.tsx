/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Complete Platform Administration & Governance Console
 * Full multi-role RBAC, Organizations, Psychometric 2PL-IRT Item Bank, ISCO-08 Occupations,
 * Enterprise Campaigns, B2G Indicators, DIF Bias Audits, and Live Server/Supabase Sync.
 */

import React, { useState, useEffect } from 'react';
import { useI18n } from '../../services/i18nContext';
import { VantageLogo } from '../common/VantageLogo';
import {
  AdminWorkspaceTab,
  AdminUserRecord,
  OrganizationRecord,
  OrgMemberRecord,
  AssessmentSection,
  AssessmentQuestion,
  CareerMatch,
  EnterpriseCampaignRecord,
  GovernmentWorkforceMetrics,
  DifCalibrationAuditRecord,
  SecurityAuditLogRecord,
  AssessmentSessionSummary,
  CommercialIntakeRecord,
  UserRole,
} from '../../types';
import { FULL_ASSESSMENT_SECTIONS } from '../../data/assessments';
import {
  adminFetchAllProfiles,
  adminUpdateUserProfile,
  adminFetchOrganizations,
  adminUpsertOrganization,
  adminFetchOrgMembers,
  adminUpsertAssessmentSection,
  adminUpsertAssessmentQuestion,
  adminDeleteAssessmentQuestion,
  adminUpsertOccupation,
  adminDeleteOccupation,
  adminFetchAllCampaigns,
  adminUpsertCampaign,
  adminFetchGovIndicators,
  adminUpsertGovIndicator,
  adminFetchDifAudits,
  adminCreateDifAudit,
  adminFetchSecurityLogs,
  checkSupabaseHealth,
  fetchAdminRuntimeTelemetry,
  AdminRuntimeTelemetry,
  adminFetchServerState,
  adminPostServerAction,
  adminClearPlatformData,
} from '../../services/supabase';
import { AdminUsersPanel } from './AdminUsersPanel';
import { AdminOrganizationsPanel } from './AdminOrganizationsPanel';
import { AdminPsychometricsPanel } from './AdminPsychometricsPanel';
import { AdminOccupationsPanel } from './AdminOccupationsPanel';
import { AdminCampaignsPanel, AdminGovernmentPanel } from './AdminCampaignsAndGovPanel';
import { AdminGovernancePanel } from './AdminGovernancePanel';
import { AdminIntakePanel } from './AdminIntakePanel';
import { TremendousPayoutsConsole } from '../payments/TremendousPayoutsConsole';
import {
  LayoutDashboard,
  Users,
  Building2,
  BrainCircuit,
  Briefcase,
  ClipboardList,
  Globe2,
  ShieldCheck,
  RefreshCw,
  ArrowUpRight,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  Trash2,
  Inbox,
  CreditCard,
} from 'lucide-react';

interface PlatformAdminDashboardProps {
  sections: AssessmentSection[];
  onUpdateSections: (sections: AssessmentSection[]) => void;
  occupations: CareerMatch[];
  onUpdateOccupations: (occupations: CareerMatch[]) => void;
  campaigns: EnterpriseCampaignRecord[];
  onUpdateCampaigns: (campaigns: EnterpriseCampaignRecord[]) => void;
  govIndicators: Record<string, GovernmentWorkforceMetrics>;
  onUpdateGovIndicators: (indicators: Record<string, GovernmentWorkforceMetrics>) => void;
  onInspectRoleWorkspace: (role: UserRole, targetView: string, impersonatedUser?: AdminUserRecord) => void;
  onPlatformCleared?: () => void;
  compactTables?: boolean;
}

export const PlatformAdminDashboard: React.FC<PlatformAdminDashboardProps> = ({
  sections,
  onUpdateSections,
  occupations,
  onUpdateOccupations,
  campaigns,
  onUpdateCampaigns,
  govIndicators,
  onUpdateGovIndicators,
  onInspectRoleWorkspace,
  onPlatformCleared,
  compactTables = false,
}) => {
  const { tr } = useI18n();
  const [activeTab, setActiveTab] = useState<AdminWorkspaceTab>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationRecord[]>([]);
  const [orgMembers, setOrgMembers] = useState<OrgMemberRecord[]>([]);
  const [difAudits, setDifAudits] = useState<DifCalibrationAuditRecord[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityAuditLogRecord[]>([]);
  const [sessionSummaries, setSessionSummaries] = useState<AssessmentSessionSummary[]>([]);
  const [intakeRequests, setIntakeRequests] = useState<CommercialIntakeRecord[]>([]);

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'connected' | 'serverSynced' | 'supabaseSynced' | 'localActive' | 'storeCleared'>('connected');
  const [dbHealthy, setDbHealthy] = useState(true);
  const [runtimeTelemetry, setRuntimeTelemetry] = useState<AdminRuntimeTelemetry | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const loadAllFromBackend = async () => {
    setIsSyncing(true);
    try {
      const [
        serverState,
        healthRes,
        profilesRes,
        orgsRes,
        membersRes,
        campsRes,
        govRes,
        difRes,
        logsRes,
        telemetryRes,
      ] = await Promise.all([
        adminFetchServerState(),
        checkSupabaseHealth(),
        adminFetchAllProfiles(),
        adminFetchOrganizations(),
        adminFetchOrgMembers(),
        adminFetchAllCampaigns(),
        adminFetchGovIndicators(),
        adminFetchDifAudits(),
        adminFetchSecurityLogs(),
        fetchAdminRuntimeTelemetry(),
      ]);

      setDbHealthy(healthRes.connected);
      if (telemetryRes) setRuntimeTelemetry(telemetryRes);

      if (serverState) {
        setUsers(serverState.users || []);
        setOrganizations(serverState.organizations || []);
        setOrgMembers(serverState.orgMembers || []);
        setDifAudits(serverState.difAudits || []);
        setSecurityLogs(serverState.securityLogs || []);
        setSessionSummaries(serverState.sessionSummaries || []);
        setIntakeRequests(serverState.intakeRequests || []);
        onUpdateOccupations(serverState.occupations || []);
        onUpdateCampaigns(serverState.campaigns || []);
        onUpdateGovIndicators(serverState.govIndicators || {});
        if (serverState.customSections && serverState.customSections.length > 0) {
          onUpdateSections(serverState.customSections);
        }
      }

      // Merge any live authenticated Supabase rows only if non-empty and not redundant
      if (!serverState || serverState.users.length === 0) {
        if (profilesRes.data && profilesRes.data.length > 0) setUsers(profilesRes.data);
      }
      if (!serverState || serverState.organizations.length === 0) {
        if (orgsRes.data && orgsRes.data.length > 0) setOrganizations(orgsRes.data);
      }
      if (!serverState || serverState.orgMembers.length === 0) {
        if (membersRes.data && membersRes.data.length > 0) setOrgMembers(membersRes.data);
      }
      if (!serverState || serverState.campaigns.length === 0) {
        if (campsRes.data && campsRes.data.length > 0) onUpdateCampaigns(campsRes.data);
      }
      if (!serverState || Object.keys(serverState.govIndicators || {}).length === 0) {
        if (govRes.data && Object.keys(govRes.data).length > 0) {
          onUpdateGovIndicators(govRes.data);
        }
      }
      if (!serverState || serverState.difAudits.length === 0) {
        if (difRes.data && difRes.data.length > 0) setDifAudits(difRes.data);
      }
      if (!serverState || serverState.securityLogs.length === 0) {
        if (logsRes.data && logsRes.data.length > 0) setSecurityLogs(logsRes.data);
      }

      setSyncStatus(serverState ? 'serverSynced' : healthRes.connected ? 'supabaseSynced' : 'localActive');
    } catch {
      setSyncStatus('localActive');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    loadAllFromBackend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshServerStateOnly = async () => {
    const serverState = await adminFetchServerState();
    if (serverState) {
      setSecurityLogs(serverState.securityLogs || []);
      setSessionSummaries(serverState.sessionSummaries || []);
      setIntakeRequests(serverState.intakeRequests || []);
    }
  };

  // Handlers
  const handleSaveUser = async (user: AdminUserRecord, isNew: boolean) => {
    if (isNew) {
      setUsers((prev) => [user, ...prev]);
    } else {
      setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
    }
    await Promise.all([
      adminPostServerAction('/api/admin/users', 'POST', user),
      !isNew ? adminUpdateUserProfile(user) : Promise.resolve({ synced: false }),
    ]);
    await refreshServerStateOnly();
  };

  const handleEraseUser = async (userId: string) => {
    const res = await adminPostServerAction<{ user: AdminUserRecord }>(`/api/admin/users/${userId}/erase`, 'POST');
    if (res?.user) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                fullName: '[REDACTED_POPIA_ERASURE]',
                email: `erased_${u.id.slice(-6)}@redacted.local`,
                consentAccepted: false,
                accountStatus: 'erased',
              }
            : u
        )
      );
    }
    await refreshServerStateOnly();
  };

  const handleSaveOrganization = async (org: OrganizationRecord, isNew: boolean) => {
    if (isNew) {
      setOrganizations((prev) => [org, ...prev]);
    } else {
      setOrganizations((prev) => prev.map((o) => (o.id === org.id ? org : o)));
    }
    await Promise.all([
      adminPostServerAction('/api/admin/organizations', 'POST', org),
      adminUpsertOrganization(org),
    ]);
    await refreshServerStateOnly();
  };

  const handleAddOrgMember = async (member: OrgMemberRecord) => {
    setOrgMembers((prev) => [member, ...prev]);
    await adminPostServerAction('/api/admin/org-members', 'POST', member);
    await refreshServerStateOnly();
  };

  const handleSaveQuestion = async (sectionId: string, question: AssessmentQuestion, isNew: boolean) => {
    const updated = sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      const questions = isNew
        ? [...sec.questions, question]
        : sec.questions.map((q) => (q.id === question.id ? question : q));
      return { ...sec, questions };
    });
    onUpdateSections(updated);
    await Promise.all([
      adminPostServerAction('/api/admin/sections', 'POST', { sections: updated }),
      adminUpsertAssessmentQuestion(question),
    ]);
    await refreshServerStateOnly();
  };

  const handleDeleteQuestion = async (sectionId: string, questionId: string) => {
    const updated = sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      return { ...sec, questions: sec.questions.filter((q) => q.id !== questionId) };
    });
    onUpdateSections(updated);
    await Promise.all([
      adminPostServerAction('/api/admin/sections', 'POST', { sections: updated }),
      adminDeleteAssessmentQuestion(questionId),
    ]);
    await refreshServerStateOnly();
  };

  const handleUpdateSectionMeta = async (section: AssessmentSection) => {
    const updated = sections.map((s) => (s.id === section.id ? section : s));
    onUpdateSections(updated);
    await Promise.all([
      adminPostServerAction('/api/admin/sections', 'POST', { sections: updated }),
      adminUpsertAssessmentSection(section),
    ]);
    await refreshServerStateOnly();
  };

  const handleSaveOccupation = async (occ: CareerMatch, isNew: boolean) => {
    if (isNew) {
      onUpdateOccupations([occ, ...occupations]);
    } else {
      onUpdateOccupations(occupations.map((o) => (o.id === occ.id ? occ : o)));
    }
    await Promise.all([
      adminPostServerAction('/api/admin/occupations', 'POST', occ),
      adminUpsertOccupation(occ),
    ]);
    await refreshServerStateOnly();
  };

  const handleDeleteOccupation = async (occId: string) => {
    onUpdateOccupations(occupations.filter((o) => o.id !== occId));
    await Promise.all([
      adminPostServerAction(`/api/admin/occupations/${occId}`, 'DELETE'),
      adminDeleteOccupation(occId),
    ]);
    await refreshServerStateOnly();
  };

  const handleSaveCampaign = async (camp: EnterpriseCampaignRecord, isNew: boolean) => {
    if (isNew) {
      onUpdateCampaigns([camp, ...campaigns]);
    } else {
      onUpdateCampaigns(campaigns.map((c) => (c.id === camp.id ? camp : c)));
    }
    await Promise.all([
      adminPostServerAction('/api/admin/campaigns', 'POST', camp),
      adminUpsertCampaign(camp),
    ]);
    await refreshServerStateOnly();
  };

  const handleSaveCountryIndicator = async (countryKey: string, metrics: GovernmentWorkforceMetrics) => {
    onUpdateGovIndicators({ ...govIndicators, [countryKey]: metrics });
    await Promise.all([
      adminPostServerAction('/api/admin/gov-indicators', 'POST', { countryCode: countryKey, metrics }),
      adminUpsertGovIndicator(countryKey, metrics),
    ]);
    await refreshServerStateOnly();
  };

  const handleCreateDifAudit = async (audit: Omit<DifCalibrationAuditRecord, 'id' | 'auditTimestamp'>) => {
    const res = await adminPostServerAction<{ audit: DifCalibrationAuditRecord }>('/api/admin/dif-audits', 'POST', audit);
    const newAudit: DifCalibrationAuditRecord = res?.audit || {
      ...audit,
      id: `dif_${Date.now()}`,
      auditTimestamp: new Date().toISOString(),
    };
    setDifAudits((prev) => [newAudit, ...prev]);
    await adminCreateDifAudit(audit);
    await refreshServerStateOnly();
  };

  const handleBulkImportOccupations = async (items: CareerMatch[]) => {
    const res = await adminPostServerAction<{ occupations: CareerMatch[] }>(
      '/api/admin/occupations/bulk',
      'POST',
      { occupations: items }
    );
    if (res?.occupations) {
      onUpdateOccupations(res.occupations);
    } else {
      onUpdateOccupations([...items, ...occupations]);
    }
    await refreshServerStateOnly();
  };

  const handleBulkImportGovIndicators = async (entries: Record<string, GovernmentWorkforceMetrics>) => {
    const res = await adminPostServerAction<{ govIndicators: Record<string, GovernmentWorkforceMetrics> }>(
      '/api/admin/gov-indicators/bulk',
      'POST',
      { indicators: entries }
    );
    if (res?.govIndicators) {
      onUpdateGovIndicators(res.govIndicators);
    } else {
      onUpdateGovIndicators({ ...govIndicators, ...entries });
    }
    await refreshServerStateOnly();
  };

  const handleUpdateIntakeStatus = async (
    id: string,
    status: CommercialIntakeRecord['status'],
    notes?: string,
    paymentStatus?: CommercialIntakeRecord['paymentStatus']
  ) => {
    const res = await adminPostServerAction<{ request?: CommercialIntakeRecord; item?: CommercialIntakeRecord }>(
      `/api/admin/intake/${encodeURIComponent(id)}/status`,
      'POST',
      { status, notes, paymentStatus }
    );
    const updated = res?.request || res?.item;
    if (updated) {
      setIntakeRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } else {
      setIntakeRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                notes: notes ?? r.notes,
                paymentStatus: paymentStatus ?? r.paymentStatus,
              }
            : r
        )
      );
    }
    await refreshServerStateOnly();
  };

  const handleClearAllData = async () => {
    setIsClearing(true);
    await adminClearPlatformData();
    setUsers([]);
    setOrganizations([]);
    setOrgMembers([]);
    setDifAudits([]);
    setSecurityLogs([]);
    setSessionSummaries([]);
    setIntakeRequests([]);
    onUpdateOccupations([]);
    onUpdateCampaigns([]);
    onUpdateGovIndicators({});
    onUpdateSections(FULL_ASSESSMENT_SECTIONS);
    if (onPlatformCleared) onPlatformCleared();
    setConfirmClearAll(false);
    setIsClearing(false);
    setSyncStatus('storeCleared');
  };

  const totalQuestions = sections.reduce((sum, s) => sum + s.questions.length, 0);
  const totalAllocatedSeats = organizations.reduce((sum, o) => sum + o.activeCohortSeats, 0);

  const syncMessageMap: Record<typeof syncStatus, string> = {
    connected: tr('Connected', 'Connecté', 'Conectado'),
    serverSynced: tr('Server Store Synced', 'Serveur synchronisé', 'Servidor sincronizado'),
    supabaseSynced: tr('Supabase Synced', 'Supabase synchronisé', 'Supabase sincronizado'),
    localActive: tr('Local Workspace Active', 'Espace local actif', 'Ambiente local ativo'),
    storeCleared: tr('Platform Store Cleared', 'Données réinitialisées', 'Dados da plataforma limpos'),
  };

  const navItems: { id: AdminWorkspaceTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: tr('Command Overview', 'Vue d’ensemble', 'Visão geral'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: tr('Users & Roles', 'Utilisateurs et rôles', 'Usuários e funções'), icon: <Users className="w-4 h-4" />, count: users.length },
    { id: 'organizations', label: tr('Organizations', 'Organisations', 'Organizações'), icon: <Building2 className="w-4 h-4" />, count: organizations.length },
    { id: 'psychometrics', label: tr('Psychometric Items', 'Items psychométriques', 'Itens psicométricos'), icon: <BrainCircuit className="w-4 h-4" />, count: totalQuestions },
    { id: 'occupations', label: tr('Occupations (ISCO-08)', 'Métiers (CITP-08)', 'Ocupações (CIUO-08)'), icon: <Briefcase className="w-4 h-4" />, count: occupations.length },
    { id: 'campaigns', label: tr('B2B Campaigns', 'Campagnes B2B', 'Campanhas B2B'), icon: <ClipboardList className="w-4 h-4" />, count: campaigns.length },
    { id: 'government', label: tr('B2G Indicators', 'Indicateurs B2G', 'Indicadores B2G'), icon: <Globe2 className="w-4 h-4" />, count: Object.keys(govIndicators).length },
    { id: 'intake', label: tr('Commercial Intake & POPIA', 'Demandes et POPIA', 'Solicitações e POPIA'), icon: <Inbox className="w-4 h-4" />, count: intakeRequests.length },
    { id: 'visa_treasury', label: tr('Tremendous Payouts & B2B', 'Paiements Tremendous & B2B', 'Pagamentos Tremendous e B2B'), icon: <CreditCard className="w-4 h-4" /> },
    { id: 'governance', label: tr('DIF & Security Logs', 'Journaux DIF et sécurité', 'Logs DIF e segurança'), icon: <ShieldCheck className="w-4 h-4" />, count: difAudits.length },
  ];

  const activeNavMeta = navItems.find((n) => n.id === activeTab) || navItems[0];

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-slate-950">
      {/* Left Workspace Sidebar (Minimizable, Strictly Borderless) */}
      <aside
        className={`w-full shrink-0 bg-slate-900/40 transition-all duration-200 flex flex-col justify-between ${
          isSidebarCollapsed
            ? 'lg:w-[76px] p-3 lg:py-5 lg:px-2.5 space-y-4'
            : 'lg:w-64 xl:w-72 p-4 sm:p-5 space-y-6'
        }`}
      >
        <div className="space-y-5">
          <div
            className={`flex items-center ${
              isSidebarCollapsed ? 'justify-between lg:justify-center' : 'justify-between px-2'
            }`}
          >
            {isSidebarCollapsed ? (
              <VantageLogo size="sm" showWordmark={false} />
            ) : (
              <div className="space-y-1.5 min-w-0">
                <VantageLogo size="sm" />
                <div className="space-y-0.5 pt-0.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-teal-400 font-semibold block truncate">
                    {tr('Platform Superadmin', 'Superadmin plateforme', 'Superadmin da plataforma')}
                  </span>
                  <h1 className="text-sm font-bold text-white tracking-tight truncate">
                    {tr('Governance Control', 'Contrôle gouvernance', 'Controle de governança')}
                  </h1>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-850 text-slate-400 hover:text-white transition-colors shrink-0"
              title={isSidebarCollapsed ? tr('Expand side menu', 'Déplier le menu', 'Expandir menu') : tr('Minimize side menu', 'Réduire le menu', 'Recolher menu')}
              aria-label={isSidebarCollapsed ? tr('Expand side menu', 'Déplier le menu', 'Expandir menu') : tr('Minimize side menu', 'Réduire le menu', 'Recolher menu')}
              aria-expanded={!isSidebarCollapsed}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-teal-400" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`flex items-center gap-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isSidebarCollapsed
                      ? 'justify-center px-3 py-2.5 lg:w-full'
                      : 'justify-between px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-teal-400' : 'text-slate-500'}>{item.icon}</span>
                    {!isSidebarCollapsed && <span>{item.label}</span>}
                  </span>
                  {!isSidebarCollapsed && typeof item.count === 'number' && (
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Cross-Role Workspace Switcher */}
        <div className="hidden lg:block pt-4 space-y-2.5">
          {!isSidebarCollapsed && (
            <span className="px-2 text-[11px] font-mono text-slate-500 uppercase tracking-wider block">
              {tr('Inspect Role Flows', 'Inspecter les rôles', 'Inspecionar perfis')}
            </span>
          )}
          <div className="space-y-1.5">
            <button
              onClick={() => onInspectRoleWorkspace('individual', 'results')}
              title={tr('Inspect Candidate (B2C)', 'Inspecter Candidat (B2C)', 'Inspecionar Candidato (B2C)')}
              aria-label={tr('Inspect Candidate (B2C)', 'Inspecter Candidat (B2C)', 'Inspecionar Candidato (B2C)')}
              className={`w-full flex items-center rounded-xl text-xs text-slate-300 hover:text-white bg-slate-900/70 hover:bg-slate-900 transition-colors ${
                isSidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
              }`}
            >
              {isSidebarCollapsed ? (
                <UserCheck className="w-4 h-4 text-teal-400" />
              ) : (
                <>
                  <span>{tr('Candidate (B2C)', 'Candidat (B2C)', 'Candidato (B2C)')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-teal-400" />
                </>
              )}
            </button>
            <button
              onClick={() => onInspectRoleWorkspace('institution_admin', 'institutional')}
              title={tr('Inspect Institutional (B2B)', 'Inspecter Institution (B2B)', 'Inspecionar Institucional (B2B)')}
              aria-label={tr('Inspect Institutional (B2B)', 'Inspecter Institution (B2B)', 'Inspecionar Institucional (B2B)')}
              className={`w-full flex items-center rounded-xl text-xs text-slate-300 hover:text-white bg-slate-900/70 hover:bg-slate-900 transition-colors ${
                isSidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
              }`}
            >
              {isSidebarCollapsed ? (
                <Building2 className="w-4 h-4 text-cyan-400" />
              ) : (
                <>
                  <span>{tr('Institutional (B2B)', 'Institutionnel (B2B)', 'Institucional (B2B)')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
                </>
              )}
            </button>
            <button
              onClick={() => onInspectRoleWorkspace('government_analyst', 'government')}
              title={tr('Inspect Government (B2G)', 'Inspecter Gouvernement (B2G)', 'Inspecionar Governo (B2G)')}
              aria-label={tr('Inspect Government (B2G)', 'Inspecter Gouvernement (B2G)', 'Inspecionar Governo (B2G)')}
              className={`w-full flex items-center rounded-xl text-xs text-slate-300 hover:text-white bg-slate-900/70 hover:bg-slate-900 transition-colors ${
                isSidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
              }`}
            >
              {isSidebarCollapsed ? (
                <Globe2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <>
                  <span>{tr('Government (B2G)', 'Gouvernement (B2G)', 'Governo (B2G)')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                </>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="flex-1 min-w-0 p-6 sm:p-8 lg:p-10 space-y-8">
        {/* Contextual Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{tr('Admin Platform', 'Plateforme Admin', 'Plataforma Admin')}</span>
            <span>/</span>
            <span className="text-white font-semibold">{activeNavMeta.label}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-400">
              <Database className={`w-3.5 h-3.5 ${dbHealthy ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span>{syncMessageMap[syncStatus]}</span>
            </div>
            <button
              onClick={loadAllFromBackend}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-850 rounded-xl transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-teal-400' : ''}`} />
              <span>{tr('Refresh Store', 'Actualiser', 'Atualizar dados')}</span>
            </button>

            {confirmClearAll ? (
              <div className="inline-flex items-center gap-2">
                <button
                  onClick={handleClearAllData}
                  disabled={isClearing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {isClearing
                      ? tr('Clearing...', 'Suppression...', 'Limpando...')
                      : tr('Confirm Wipe All Data', 'Confirmer la réinitialisation', 'Confirmar limpeza total')}
                  </span>
                </button>
                <button
                  onClick={() => setConfirmClearAll(false)}
                  className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-900 rounded-xl"
                >
                  {tr('Cancel', 'Annuler', 'Cancelar')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 bg-rose-950/30 hover:bg-rose-950/50 rounded-xl transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr('Clear Platform Data', 'Effacer les données', 'Limpar dados da plataforma')}</span>
              </button>
            )}
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Primary KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-slate-900 rounded-2xl p-5">
                <span className="text-xs text-slate-400 block mb-1">
                  {tr('Registered Platform Accounts', 'Comptes enregistrés', 'Contas registradas na plataforma')}
                </span>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  {users.length}
                </div>
                <span className="text-xs text-teal-400 mt-2 block">
                  {tr('Populated as real users register', 'Alimenté lors des inscriptions réelles', 'Preenchido com cadastros reais')}
                </span>
              </div>

              <div className="bg-slate-900 rounded-2xl p-5">
                <span className="text-xs text-slate-400 block mb-1">
                  {tr('Verified Tenant Organizations', 'Organisations vérifiées', 'Organizações verificadas')}
                </span>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  {organizations.filter((o) => o.verified).length} / {organizations.length}
                </div>
                <span className="text-xs text-slate-400 mt-2 block font-mono tabular-nums">
                  {totalAllocatedSeats.toLocaleString()} {tr('active cohort seats', 'places de cohorte actives', 'vagas ativas em coortes')}
                </span>
              </div>

              <div className="bg-slate-900 rounded-2xl p-5">
                <span className="text-xs text-slate-400 block mb-1">
                  {tr('Psychometric Item Bank', 'Banque d’items psychométriques', 'Banco de itens psicométricos')}
                </span>
                <div className="text-2xl font-bold text-cyan-400 font-mono tabular-nums">
                  {totalQuestions} {tr('Items', 'Items', 'Itens')}
                </div>
                <span className="text-xs text-slate-400 mt-2 block">
                  {sections.length} {tr('batteries', 'batteries', 'baterias')} · {occupations.length} {tr('ISCO-08 careers', 'métiers CITP-08', 'carreiras CIUO-08')}
                </span>
              </div>

              <div className="bg-slate-900 rounded-2xl p-5">
                <span className="text-xs text-slate-400 block mb-1">
                  {tr('Completed Assessments & Audits', 'Évaluations et audits terminés', 'Avaliações e auditorias concluídas')}
                </span>
                <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
                  {sessionSummaries.length} {tr('Sessions', 'Sessions', 'Sessões')}
                </div>
                <span className="text-xs text-slate-400 mt-2 block">
                  {difAudits.length} {tr('DIF audits', 'audits DIF', 'auditorias DIF')} · {securityLogs.length} {tr('security events', 'événements sécurité', 'eventos de segurança')}
                </span>
              </div>
            </div>

            {/* First-Time Quick Setup Checklist when workspace is completely clean */}
            {users.length === 0 && occupations.length === 0 && campaigns.length === 0 && (
              <div className="bg-slate-900/95 rounded-2xl p-6 space-y-4">
                <div>
                  <span className="text-[10px] font-mono text-teal-400 uppercase tracking-widest font-bold block">
                    {tr('Clean Workspace · Onboarding Checklist', 'Espace vierge · Liste d’initialisation', 'Ambiente limpo · Checklist inicial')}
                  </span>
                  <h2 className="text-base font-bold text-white mt-0.5">
                    {tr('Initialize Your Live Platform Datasets', 'Initialiser vos jeux de données en production', 'Inicializar conjuntos de dados da plataforma')}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {tr(
                      'Zero synthetic records exist in storage. Use the quick actions below to index real ISCO-08 occupations, provision partner institutions, or publish sovereign labor indicators.',
                      'Aucune donnée synthétique n’est stockée. Utilisez les raccourcis ci-dessous pour indexer des métiers CITP-08, provisionner des institutions partenaires ou publier des indicateurs nationaux.',
                      'Nenhum registro sintético existe no armazenamento. Use as ações rápidas abaixo para indexar ocupações CIUO-08 reais, provisionar instituições parceiras ou publicar indicadores trabalhistas.'
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab('occupations')}
                    className="p-4 rounded-xl bg-slate-950/70 hover:bg-slate-950 text-left space-y-1 transition-colors"
                  >
                    <span className="font-bold text-teal-400 block">
                      {tr('1. Index ISCO-08 Careers →', '1. Indexer les métiers CITP-08 →', '1. Indexar carreiras CIUO-08 →')}
                    </span>
                    <span className="text-slate-400 block">
                      {tr('Add or bulk-import occupations for candidate matching.', 'Ajouter ou importer en masse des métiers pour le matching.', 'Adicionar ou importar ocupações para correspondência de candidatos.')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('organizations')}
                    className="p-4 rounded-xl bg-slate-950/70 hover:bg-slate-950 text-left space-y-1 transition-colors"
                  >
                    <span className="font-bold text-cyan-400 block">
                      {tr('2. Provision Partner Tenant →', '2. Provisionner un partenaire →', '2. Provisionar parceiro →')}
                    </span>
                    <span className="text-slate-400 block">
                      {tr('Onboard universities or corporate HR teams.', 'Intégrer des universités ou équipes RH d’entreprise.', 'Integrar universidades ou equipes corporativas de RH.')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('government')}
                    className="p-4 rounded-xl bg-slate-950/70 hover:bg-slate-950 text-left space-y-1 transition-colors"
                  >
                    <span className="font-bold text-emerald-400 block">
                      {tr('3. Publish B2G Feeds →', '3. Publier les flux B2G →', '3. Publicar fluxos B2G →')}
                    </span>
                    <span className="text-slate-400 block">
                      {tr('Upload national labor telemetry for Ministry portals.', 'Importer la télémétrie nationale pour les portails ministériels.', 'Enviar telemetria nacional do trabalho para portais ministeriais.')}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Live Server Runtime & Cryptographic Security Posture */}
            {runtimeTelemetry && (
              <div className="bg-slate-900/90 rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">
                    {tr('Command Auth Session', 'Session d’administration', 'Sessão administrativa')}
                  </span>
                  <strong className="text-teal-400 font-mono">{runtimeTelemetry.adminIdentity}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {tr('Server Uptime & Memory', 'Disponibilité et mémoire serveur', 'Uptime e memória do servidor')}
                  </span>
                  <strong className="text-white font-mono tabular-nums">
                    {runtimeTelemetry.uptimeSeconds}s · {runtimeTelemetry.memoryMb} MB
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {tr('Rate-Limit & Brute-Force Guard', 'Protection débit et force brute', 'Limite de taxa e força bruta')}
                  </span>
                  <strong className="text-white font-mono tabular-nums">
                    {runtimeTelemetry.activeRateLimitBuckets} {tr('buckets', 'compartiments', 'grupos')} · {runtimeTelemetry.blockedAdminIps} {tr('blocked', 'bloqués', 'bloqueados')}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {tr('Auth & Cookie Integrity', 'Intégrité Auth et cookies', 'Integridade de Auth e cookies')}
                  </span>
                  <strong className="text-emerald-400 font-mono">HMAC-SHA256 + Scrypt</strong>
                </div>
              </div>
            )}

            {/* Role Workspace Launchpad */}
            <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-white">
                  {tr('Role Flow Oversight & Live Workspace Inspector', 'Supervision des rôles et inspecteur d’espace', 'Supervisão de fluxos e inspetor ao vivo')}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tr(
                    'Launch any role workspace directly as Superadmin to verify flows, psychometric scoring, B2B cohorts, or B2G labor intelligence.',
                    'Ouvrez directement n’importe quel espace rôle en tant que Superadmin pour vérifier les parcours, le scoring psychométrique, les cohortes B2B ou les indicateurs B2G.',
                    'Abra qualquer espaço de perfil como Superadmin para verificar fluxos, pontuação psicométrica, coortes B2B ou inteligência B2G.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-950/70 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-teal-400 font-semibold mb-1">
                      {tr('B2C CANDIDATE FLOW', 'PARCOURS CANDIDAT B2C', 'FLUXO CANDIDATO B2C')}
                    </div>
                    <h3 className="text-sm font-bold text-white">
                      {tr('Assessments, Dossier & Careers', 'Évaluations, dossier et carrières', 'Avaliações, dossiê e carreiras')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {tr(
                        'Inspect timed cognitive batteries, radar dossiers, ISCO-08 career matches, and career roadmaps.',
                        'Inspectez les batteries cognitives chronométrées, profils radar, correspondances CITP-08 et feuilles de route.',
                        'Inspecione baterias cognitivas cronometradas, dossiês radar, carreiras CIUO-08 e roteiros profissionais.'
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onInspectRoleWorkspace('individual', 'results')}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors"
                    >
                      {tr('Inspect Candidate Dossier', 'Inspecter le dossier', 'Inspecionar dossiê')}
                    </button>
                    <button
                      onClick={() => setActiveTab('occupations')}
                      className="px-3 py-2 text-xs text-slate-300 hover:text-white bg-slate-900 rounded-lg"
                    >
                      {tr('Manage Careers', 'Gérer les métiers', 'Gerir carreiras')}
                    </button>
                  </div>
                </div>

                <div className="bg-slate-950/70 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-cyan-400 font-semibold mb-1">
                      {tr('B2B INSTITUTIONAL FLOW', 'PARCOURS INSTITUTIONNEL B2B', 'FLUXO INSTITUCIONAL B2B')}
                    </div>
                    <h3 className="text-sm font-bold text-white">
                      {tr('Institutions & Enterprise HR', 'Institutions et RH d’entreprise', 'Instituições e RH corporativo')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {tr(
                        'Inspect cohort benchmarks, Sten yield simulator, skills-gap matrices, and bulk recruitment campaigns.',
                        'Inspectez les références de cohorte, simulateur Sten, matrices d’écarts de compétences et campagnes de recrutement.',
                        'Inspecione benchmarks de coorte, simulador Sten, matrizes de lacunas e campanhas de recrutamento em lote.'
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onInspectRoleWorkspace('institution_admin', 'institutional')}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
                    >
                      {tr('Inspect B2B Console', 'Inspecter console B2B', 'Inspecionar console B2B')}
                    </button>
                    <button
                      onClick={() => setActiveTab('campaigns')}
                      className="px-3 py-2 text-xs text-slate-300 hover:text-white bg-slate-900 rounded-lg"
                    >
                      {tr('Manage Campaigns', 'Gérer les campagnes', 'Gerir campanhas')}
                    </button>
                  </div>
                </div>

                <div className="bg-slate-950/70 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-emerald-400 font-semibold mb-1">
                      {tr('B2G PUBLIC SECTOR FLOW', 'PARCOURS SECTEUR PUBLIC B2G', 'FLUXO SETOR PÚBLICO B2G')}
                    </div>
                    <h3 className="text-sm font-bold text-white">
                      {tr('Ministry of Labour & TVET', 'Ministère du Travail et EFTP', 'Ministério do Trabalho e EPT')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {tr(
                        'Inspect regional talent distribution, TVET grant allocation estimator, and national shortage reports.',
                        'Inspectez la répartition régionale des talents, l’estimateur de bourses EFTP et les pénuries nationales.',
                        'Inspecione distribuição regional de talentos, estimador de bolsas técnicas e escassez nacional.'
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onInspectRoleWorkspace('government_analyst', 'government')}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
                    >
                      {tr('Inspect B2G Console', 'Inspecter console B2G', 'Inspecionar console B2G')}
                    </button>
                    <button
                      onClick={() => setActiveTab('government')}
                      className="px-3 py-2 text-xs text-slate-300 hover:text-white bg-slate-900 rounded-lg"
                    >
                      {tr('Edit Indicators', 'Éditer indicateurs', 'Editar indicadores')}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Statutory Audit Activity */}
            <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">
                  {tr('Recent Platform Governance Events', 'Événements récents de gouvernance', 'Eventos recentes de governança')}
                </h2>
                <button
                  onClick={() => setActiveTab('governance')}
                  className="text-xs font-medium text-teal-400 hover:text-teal-300"
                >
                  {tr('View Full Audit Ledger →', 'Voir le registre complet →', 'Ver registro completo →')}
                </button>
              </div>
              <div className="space-y-1.5">
                {securityLogs.length > 0 ? (
                  securityLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-white">{log.eventType}</span>
                        <span className="text-slate-400 ml-2">{log.targetEntity}</span>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-[11px]">
                        <span className="text-teal-400">{log.status}</span>
                        <span className="text-slate-500 tabular-nums">{log.createdAt.slice(0, 10)}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    {tr(
                      'No governance events logged yet. Events appear automatically as real users register, complete assessments, or organizations are provisioned.',
                      'Aucun événement de gouvernance enregistré pour le moment. Les événements apparaissent automatiquement lors des inscriptions, évaluations ou créations d’organisations.',
                      'Nenhum evento de governança registrado ainda. Os eventos aparecem automaticamente conforme usuários se cadastram, concluem avaliações ou organizações são criadas.'
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <AdminUsersPanel
            users={users}
            organizations={organizations}
            onSaveUser={handleSaveUser}
            onEraseUser={handleEraseUser}
            compactTables={compactTables}
            onInspectRoleWorkspace={(role, user) => {
              const viewMap: Record<UserRole, string> = {
                individual: 'results',
                institution_admin: 'institutional',
                government_analyst: 'government',
                platform_superadmin: 'admin',
              };
              onInspectRoleWorkspace(role, viewMap[role], user);
            }}
          />
        )}

        {activeTab === 'organizations' && (
          <AdminOrganizationsPanel
            organizations={organizations}
            orgMembers={orgMembers}
            users={users}
            onSaveOrganization={handleSaveOrganization}
            onAddOrgMember={handleAddOrgMember}
            compactTables={compactTables}
          />
        )}

        {activeTab === 'psychometrics' && (
          <AdminPsychometricsPanel
            sections={sections}
            onSaveQuestion={handleSaveQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onUpdateSectionMeta={handleUpdateSectionMeta}
            compactTables={compactTables}
          />
        )}

        {activeTab === 'occupations' && (
          <AdminOccupationsPanel
            occupations={occupations}
            onSaveOccupation={handleSaveOccupation}
            onBulkImportOccupations={handleBulkImportOccupations}
            onDeleteOccupation={handleDeleteOccupation}
            compactTables={compactTables}
          />
        )}

        {activeTab === 'campaigns' && (
          <AdminCampaignsPanel
            campaigns={campaigns}
            organizations={organizations}
            onSaveCampaign={handleSaveCampaign}
            compactTables={compactTables}
          />
        )}

        {activeTab === 'government' && (
          <AdminGovernmentPanel
            govIndicators={govIndicators}
            onSaveCountryIndicator={handleSaveCountryIndicator}
            onBulkImportGovIndicators={handleBulkImportGovIndicators}
          />
        )}

        {activeTab === 'intake' && (
          <AdminIntakePanel
            intakeRequests={intakeRequests}
            users={users}
            onUpdateIntakeStatus={handleUpdateIntakeStatus}
            onEraseUser={handleEraseUser}
          />
        )}

        {activeTab === 'visa_treasury' && <TremendousPayoutsConsole />}

        {activeTab === 'governance' && (
          <AdminGovernancePanel
            difAudits={difAudits}
            securityLogs={securityLogs}
            sessionSummaries={sessionSummaries}
            sections={sections}
            onCreateDifAudit={handleCreateDifAudit}
            compactTables={compactTables}
          />
        )}
      </div>
    </div>
  );
};
