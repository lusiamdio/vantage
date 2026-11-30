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
  language = 'en',
  onCreateCampaign,
  compactTables = false,
}) => {
  const t = getTranslator(language);
  const [internalCampaigns, setInternalCampaigns] = useState<EnterpriseCampaignRecord[]>([]);
  const campaigns = externalCampaigns || internalCampaigns;
  const setCampaigns = onUpdateCampaigns || setInternalCampaigns;

  const organizationName =
    userProfile?.organizationId ||
    campaigns[0]?.organizationName ||
    'Institutional Tenant Workspace';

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

  // CSV Export strictly from live records (respects N>=15 masking)
  const handleExportCohortCsv = () => {
    const headers = ['Record Type', 'Name / Title', 'Detail', 'Score / Count', 'Status / Timestamp'];
    const campaignRows = campaigns.map((c) => [
      '"Campaign"',
      `"${c.name}"`,
      `"${c.targetRole}"`,
      `${c.completed}/${c.candidatesInvited}`,
      `"${c.status}"`,
    ]);
    const sessionRows = scopedSummaries.map((s, idx) => [
      '"Assessment Session"',
      `"${meetsAnonymityThreshold ? s.candidateName : `Protected Candidate #${idx + 1}`}"`,
      `"Holland: ${s.hollandCode}"`,
      `${s.cognitivePercentile}th %tile (Sten ${estimateSten(s.cognitivePercentile || 0)})`,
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
          ← Back to Cohort Analytics &amp; Campaigns
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-teal-400 block mb-1">
              {organizationName} · Bulk Assessment Dispatch
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-white">Create Assessment Campaign</h1>
            <p className="text-xs text-slate-400 mt-1">
              Configure bulk candidate invitations with cut-off scoring standards and cohort deadlines.
            </p>
          </div>

          <form onSubmit={handleCreateCampaign} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Campaign Title</label>
              <input
                type="text"
                required
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                placeholder="e.g. 2026 Energy Engineering Graduate Intake"
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Role / Track</label>
              <input
                type="text"
                value={newTargetRole}
                onChange={(e) => setNewTargetRole(e.target.value)}
                placeholder="e.g. Junior Solar Grid Engineers"
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Candidate Invites</label>
                <input
                  type="number"
                  value={newInvitedCount}
                  onChange={(e) => setNewInvitedCount(Number(e.target.value))}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Cut-Off Sten (1-10)</label>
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
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingCampaign}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl disabled:opacity-50"
              >
                {creatingCampaign ? 'Launching...' : 'Launch Campaign'}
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
            <span>Enterprise B2B Tier</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-400 font-semibold">Multi-tenant Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.institutionTitle || 'Institutional Talent & Cohort Intelligence'}
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-3xl leading-relaxed">
            {t.institutionSubtitle ||
              'Aggregated psychometric benchmarking, cohort assessment tracking, and recruitment assessment campaigns.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 print:hidden">
          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-lg transition-colors whitespace-nowrap"
          >
            Print Cohort Report
          </button>
          <button
            onClick={handleExportCohortCsv}
            className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-lg transition-colors whitespace-nowrap"
          >
            Export Cohort CSV ↓
          </button>
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors shadow-sm whitespace-nowrap"
          >
            Create Assessment Campaign
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            Assessed Candidates
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
            {totalCandidates.toLocaleString()}
          </div>
          <span className="text-xs text-emerald-400 mt-2 block">
            {totalCandidates > 0 ? 'Verified completed batteries' : 'Awaiting first candidate submission'}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            Battery Completion Rate
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-teal-400 font-mono tabular-nums">
            {completionRate}%
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {campaigns.length} active campaign{campaigns.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            Mean Cognitive Aptitude
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-cyan-400 font-mono tabular-nums">
            {averageCognitivePercentile > 0 ? `${averageCognitivePercentile}th %tile` : '—'}
          </div>
          <span className="text-xs text-slate-400 mt-2 block">Live IRT norm baseline</span>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl">
          <span className="text-xs font-medium text-slate-400 block mb-1">
            Dominant Holland Cluster
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {topHollandCode}
          </div>
          <span className="text-xs text-slate-400 mt-2 block">Most frequent vocational code</span>
        </div>
      </div>

      {/* Interactive Candidate Cut-Off Simulator Box */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-teal-400 uppercase font-bold tracking-wider block mb-0.5">
              Recruitment Analytics Simulator
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Dynamic Cut-Off Sten &amp; Shortlist Forecaster
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate candidate qualification pools against your live cohort before dispatching interview rounds.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-950/70 p-3 rounded-xl shrink-0">
            <div>
              <span className="text-[11px] text-slate-500 block">QUALIFYING SHORTLIST</span>
              <span className="text-lg font-bold text-teal-400 font-mono tabular-nums">
                {simulatedYield.qualifiedCount} candidates ({simulatedYield.pct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex justify-between text-xs text-slate-400 font-mono">
            <span>Sten Cut-off: {simulatorSten.toFixed(1)} / 10.0</span>
            <span>Yield: {simulatedYield.pct}% of active cohort</span>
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
            <span>4.0 (Broad Vocational Intake)</span>
            <span>6.5 (Standard Graduate Bar)</span>
            <span>9.0 (Elite Technical Residency)</span>
          </div>
        </div>
      </div>

      {/* Cohort Assessment Telemetry Table with N>=15 Identity Gate */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Completed Cohort Assessments &amp; Shortlist</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live candidate evaluations synced from psychometric sessions compared against Sten {simulatorSten.toFixed(1)}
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
                ? `Shortlisted Only (${shortlistedSummaries.length})`
                : 'Filter Qualifying Shortlist'}
            </button>
            <span className="text-xs text-slate-500 font-mono">Records: {displayedSummaries.length}</span>
          </div>
        </div>

        {!meetsAnonymityThreshold && scopedSummaries.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-950/40 text-amber-200 text-xs leading-relaxed">
            <strong>POPIA / GDPR Cohort Anonymity Gate ({scopedSummaries.length} / {ANONYMITY_THRESHOLD}):</strong>{' '}
            Individual candidate names are automatically masked until at least {ANONYMITY_THRESHOLD} candidates complete the battery for your institution. Aggregate percentiles and Sten eligibility remain active.
          </div>
        )}

        {displayedSummaries.length === 0 ? (
          <div className="p-8 bg-slate-950/60 rounded-xl text-center text-xs text-slate-400">
            {scopedSummaries.length === 0
              ? 'No candidate assessments completed yet for this institution. Dispatch campaign invite links below to begin collecting cohort evaluations.'
              : `No candidates meet the Sten ${simulatorSten.toFixed(1)} threshold yet.`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 bg-slate-950/40">
                  <th className="py-3 px-3 font-medium rounded-l-lg">Candidate</th>
                  <th className="py-3 px-3 font-medium">Holland Code</th>
                  <th className="py-3 px-3 font-medium text-right">Cognitive Percentile</th>
                  <th className="py-3 px-3 font-medium text-right">Est. Sten</th>
                  <th className="py-3 px-3 font-medium text-right">Consistency</th>
                  <th className="py-3 px-3 font-medium">Shortlist Fit</th>
                  <th className="py-3 px-3 font-medium rounded-r-lg">Validity</th>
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
                        {meetsAnonymityThreshold ? s.candidateName : `Protected Candidate #${idx + 1}`}
                      </td>
                      <td className={`${rowPad} px-3 font-mono text-teal-400`}>{s.hollandCode}</td>
                      <td className={`${rowPad} px-3 font-mono text-right text-slate-300 tabular-nums`}>
                        {s.cognitivePercentile}th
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
                          {qualified ? 'Meets Cut-Off' : 'Below Cut-Off'}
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
              <h2 className="text-base font-bold text-white">Bulk Assessment Campaigns &amp; Candidate Invites</h2>
              <p className="text-xs text-slate-400">
                Dispatch unique candidate invitation tokens linked directly to your cohort campaigns
              </p>
            </div>
          </div>

          {campaigns.length === 0 ? (
            <div className="p-8 bg-slate-950/60 rounded-xl text-center text-xs text-slate-400">
              No assessment campaigns created yet. Click &ldquo;Create Assessment Campaign&rdquo; to dispatch your first cohort.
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
                        <span className="text-[11px] font-mono text-teal-400">{camp.status}</span>
                      </div>
                      <div className="text-xs text-slate-400 mb-2">
                        Target: {camp.targetRole} · Cut-off Sten: {camp.cutOffSten}
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>
                          {camp.completed} / {camp.candidatesInvited} completed ({camp.completionRate}%)
                        </span>
                        <span>Deadline: {camp.deadline}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedInviteCampaignId && (
                <div className="p-5 rounded-xl bg-slate-950/70 space-y-4 print:hidden">
                  <div>
                    <span className="text-[11px] font-mono text-teal-400 uppercase font-bold block">
                      Tokenized Candidate Invitation Dispatch
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Paste candidate email addresses (comma or newline separated) to generate campaign-bound assessment links.
                    </p>
                  </div>

                  <form onSubmit={handleDispatchInvites} className="flex flex-col sm:flex-row gap-3">
                    <textarea
                      rows={2}
                      value={inviteEmailsInput}
                      onChange={(e) => setInviteEmailsInput(e.target.value)}
                      placeholder="candidate1@university.ac.za, candidate2@university.ac.za"
                      className="flex-1 bg-slate-900 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                    />
                    <button
                      type="submit"
                      disabled={dispatchingInvites || !inviteEmailsInput.trim()}
                      className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs whitespace-nowrap disabled:opacity-50"
                    >
                      {dispatchingInvites ? 'Generating Links...' : 'Generate Invite Links'}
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
                            {copiedToken === inv.token ? 'Copied Link!' : 'Copy Invite Link'}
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
            Minimum Group Size Threshold: N ≥ {ANONYMITY_THRESHOLD} (Protects individual anonymity)
          </span>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-teal-400 hover:text-teal-300 font-semibold transition-colors print:hidden"
          >
            + Dispatch New Cohort
          </button>
        </div>
      </div>
    </div>
  );
};
