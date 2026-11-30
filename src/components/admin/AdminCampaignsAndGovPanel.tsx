/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin B2B Enterprise Campaigns & B2G National Workforce Indicators Panels
 */

import React, { useState, useEffect } from 'react';
import {
  EnterpriseCampaignRecord,
  OrganizationRecord,
  GovernmentWorkforceMetrics,
} from '../../types';
import { ClipboardList, Globe2, Plus, Save, ArrowLeft, Upload } from 'lucide-react';

interface AdminCampaignsPanelProps {
  campaigns: EnterpriseCampaignRecord[];
  organizations: OrganizationRecord[];
  onSaveCampaign: (camp: EnterpriseCampaignRecord, isNew: boolean) => Promise<void>;
  compactTables?: boolean;
}

export const AdminCampaignsPanel: React.FC<AdminCampaignsPanelProps> = ({
  campaigns,
  organizations,
  onSaveCampaign,
  compactTables = false,
}) => {
  const [editingCamp, setEditingCamp] = useState<EnterpriseCampaignRecord | null>(null);
  const [isNewCamp, setIsNewCamp] = useState(false);

  const openNewCampaign = () => {
    setIsNewCamp(true);
    setEditingCamp({
      id: `camp_${Date.now()}`,
      organizationId: organizations[0]?.id || '',
      organizationName: organizations[0]?.name || '',
      name: '',
      targetRole: '',
      candidatesInvited: 100,
      completed: 0,
      completionRate: 0,
      deadline: '2026-12-31',
      status: 'Active',
      cutOffSten: 7.0,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCamp || !editingCamp.name.trim()) return;
    await onSaveCampaign(editingCamp, isNewCamp);
    setEditingCamp(null);
  };

  if (editingCamp) {
    return (
      <div className="max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setEditingCamp(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Enterprise Campaigns</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">Launch Enterprise Campaign</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Assign tenant organization, candidate capacity, Cut-Off Sten threshold, and intake deadline.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Campaign Title</label>
              <input
                type="text"
                required
                value={editingCamp.name}
                onChange={(e) => setEditingCamp({ ...editingCamp, name: e.target.value })}
                placeholder="Cohort or graduate intake campaign title"
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Role</label>
                <input
                  type="text"
                  required
                  value={editingCamp.targetRole}
                  onChange={(e) => setEditingCamp({ ...editingCamp, targetRole: e.target.value })}
                  placeholder="e.g. Graduate Engineering Track"
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Tenant Organization</label>
                <select
                  value={editingCamp.organizationId || ''}
                  onChange={(e) => {
                    const org = organizations.find((o) => o.id === e.target.value);
                    setEditingCamp({
                      ...editingCamp,
                      organizationId: e.target.value,
                      organizationName: org?.name,
                    });
                  }}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="">Independent / Direct Cohort</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Invites</label>
                <input
                  type="number"
                  min={1}
                  value={editingCamp.candidatesInvited}
                  onChange={(e) =>
                    setEditingCamp({ ...editingCamp, candidatesInvited: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Cut-Off Sten</label>
                <input
                  type="number"
                  step="0.5"
                  min={1}
                  max={10}
                  value={editingCamp.cutOffSten}
                  onChange={(e) =>
                    setEditingCamp({ ...editingCamp, cutOffSten: parseFloat(e.target.value) })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Deadline</label>
                <input
                  type="date"
                  value={editingCamp.deadline}
                  onChange={(e) => setEditingCamp({ ...editingCamp, deadline: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setEditingCamp(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                Publish Campaign
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Enterprise Assessment Campaigns (B2B)</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Oversee active institutional and corporate recruitment cohorts, adjust Sten cut-offs, or pause dispatches.
          </p>
        </div>

        <button
          onClick={openNewCampaign}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Cohort Campaign</span>
        </button>
      </div>

      <div className="bg-slate-900 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-3.5 px-4 font-medium">Campaign &amp; Tenant</th>
                <th className="py-3.5 px-4 font-medium">Target Role</th>
                <th className="py-3.5 px-4 font-medium text-right">Participation</th>
                <th className="py-3.5 px-4 font-medium text-right">Cut-Off Sten</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((camp) => {
                const cellPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={camp.id} className="hover:bg-slate-850/40">
                    <td className={`${cellPad} px-4`}>
                      <div className="flex items-center gap-2">
                        <ClipboardList className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-white">{camp.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {camp.organizationName || 'Partner Institution'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={`${cellPad} px-4 text-slate-300`}>{camp.targetRole}</td>
                    <td className={`${cellPad} px-4 text-right font-mono tabular-nums text-slate-300`}>
                      {camp.completed} / {camp.candidatesInvited} ({camp.completionRate}%)
                    </td>
                    <td className={`${cellPad} px-4 text-right font-mono tabular-nums text-teal-400 font-semibold`}>
                      {camp.cutOffSten.toFixed(1)}
                    </td>
                    <td className={`${cellPad} px-4`}>
                      <select
                        value={camp.status}
                        onChange={(e) => onSaveCampaign({ ...camp, status: e.target.value }, false)}
                        className="bg-slate-950 rounded-lg px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Active">Active</option>
                        <option value="Paused">Paused</option>
                        <option value="Completed">Completed</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </td>
                    <td className={`${cellPad} px-4 text-right font-mono text-slate-400 tabular-nums`}>
                      {camp.deadline}
                    </td>
                  </tr>
                );
              })}

              {campaigns.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No assessment campaigns scheduled yet. Create a cohort campaign above or launch one from an institutional account.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface AdminGovernmentPanelProps {
  govIndicators: Record<string, GovernmentWorkforceMetrics>;
  onSaveCountryIndicator: (countryKey: string, metrics: GovernmentWorkforceMetrics) => Promise<void>;
  onBulkImportGovIndicators?: (entries: Record<string, GovernmentWorkforceMetrics>) => Promise<void>;
}

export const AdminGovernmentPanel: React.FC<AdminGovernmentPanelProps> = ({
  govIndicators,
  onSaveCountryIndicator,
  onBulkImportGovIndicators,
}) => {
  const keys = Object.keys(govIndicators);
  const [selectedKey, setSelectedKey] = useState<string>(keys[0] || '');
  const current = selectedKey ? govIndicators[selectedKey] : govIndicators[keys[0]];

  const [countryName, setCountryName] = useState(current?.countryName || '');
  const [totalAssessed, setTotalAssessed] = useState(current?.totalYouthAssessed || 0);
  const [activeSurveys, setActiveSurveys] = useState(current?.activeLaborSurveys || 0);
  const [newCountryCode, setNewCountryCode] = useState('');
  const [newCountryTitle, setNewCountryTitle] = useState('');
  const [showAddCountry, setShowAddCountry] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showBulkJson, setShowBulkJson] = useState(false);
  const [bulkJsonInput, setBulkJsonInput] = useState('');
  const [bulkJsonError, setBulkJsonError] = useState<string | null>(null);

  useEffect(() => {
    const availableKeys = Object.keys(govIndicators);
    if (availableKeys.length === 0) {
      setSelectedKey('');
      setCountryName('');
      setTotalAssessed(0);
      setActiveSurveys(0);
      return;
    }
    const targetKey = govIndicators[selectedKey] ? selectedKey : availableKeys[0];
    if (targetKey !== selectedKey) setSelectedKey(targetKey);
    const target = govIndicators[targetKey];
    if (target) {
      setCountryName(target.countryName);
      setTotalAssessed(target.totalYouthAssessed);
      setActiveSurveys(target.activeLaborSurveys);
    }
  }, [govIndicators, selectedKey]);

  const handleSelectCountry = (key: string) => {
    setSelectedKey(key);
    const target = govIndicators[key];
    if (target) {
      setCountryName(target.countryName);
      setTotalAssessed(target.totalYouthAssessed);
      setActiveSurveys(target.activeLaborSurveys);
    }
  };

  const handleUpdateMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || !selectedKey) return;
    await onSaveCountryIndicator(selectedKey, {
      ...current,
      countryName,
      totalYouthAssessed: totalAssessed,
      activeLaborSurveys: activeSurveys,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddCountry = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCountryCode.trim().toLowerCase().replace(/\s+/g, '_');
    if (!code || !newCountryTitle.trim()) return;
    const starter: GovernmentWorkforceMetrics = {
      countryName: newCountryTitle.trim(),
      activeLaborSurveys: 0,
      totalYouthAssessed: 0,
      regions: [],
      criticalShortageOccupations: [],
      youthCareerAspirationVsMarketDemand: [],
    };
    await onSaveCountryIndicator(code, starter);
    setSelectedKey(code);
    setCountryName(starter.countryName);
    setTotalAssessed(0);
    setActiveSurveys(0);
    setNewCountryCode('');
    setNewCountryTitle('');
    setShowAddCountry(false);
  };

  const handleBulkJsonImport = async () => {
    setBulkJsonError(null);
    if (!bulkJsonInput.trim() || !onBulkImportGovIndicators) return;
    try {
      const parsed = JSON.parse(bulkJsonInput);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setBulkJsonError('Payload must be a JSON object keyed by country slug (e.g. {"ghana": {...}}).');
        return;
      }
      await onBulkImportGovIndicators(parsed as Record<string, GovernmentWorkforceMetrics>);
      setBulkJsonInput('');
      setShowBulkJson(false);
    } catch (err: any) {
      setBulkJsonError(err?.message || 'Invalid JSON format.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Public Sector Workforce Indicators (B2G)</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage national telemetry feeds published to Ministry of Labour and TVET Analyst consoles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onBulkImportGovIndicators && (
            <button
              type="button"
              onClick={() => setShowBulkJson((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-200 bg-slate-900 hover:bg-slate-850 rounded-xl transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bulk JSON Import</span>
            </button>
          )}
          <button
            onClick={() => setShowAddCountry(!showAddCountry)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Sovereign Nation Dataset</span>
          </button>
        </div>
      </div>

      {showBulkJson && onBulkImportGovIndicators && (
        <div className="bg-slate-900 rounded-2xl p-5 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-white">Bulk Sovereign Workforce Dataset Importer (JSON)</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Paste a JSON object keyed by country code containing <code>countryName</code>, <code>totalYouthAssessed</code>, <code>regions</code>, and <code>criticalShortageOccupations</code>.
            </p>
          </div>
          <textarea
            rows={5}
            value={bulkJsonInput}
            onChange={(e) => setBulkJsonInput(e.target.value)}
            placeholder='{"ghana": {"countryName": "Ghana Ministry of Employment", "activeLaborSurveys": 12, "totalYouthAssessed": 18500, "regions": [], "criticalShortageOccupations": [], "youthCareerAspirationVsMarketDemand": []}}'
            className="w-full bg-slate-950 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
          />
          {bulkJsonError && <p className="text-xs text-rose-400">{bulkJsonError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulkJson(false)}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkJsonImport}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl"
            >
              Publish JSON Datasets
            </button>
          </div>
        </div>
      )}

      {showAddCountry && (
        <form
          onSubmit={handleAddCountry}
          className="bg-slate-900 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-3">
            <label className="block text-xs text-slate-300 mb-1">Country Slug</label>
            <input
              type="text"
              required
              value={newCountryCode}
              onChange={(e) => setNewCountryCode(e.target.value)}
              placeholder="e.g. south_africa"
              className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>
          <div className="sm:col-span-6">
            <label className="block text-xs text-slate-300 mb-1">Ministry / National Title</label>
            <input
              type="text"
              required
              value={newCountryTitle}
              onChange={(e) => setNewCountryTitle(e.target.value)}
              placeholder="Ministry of Labour & Employment"
              className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-3 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
          >
            Initialize Nation Feed
          </button>
        </form>
      )}

      {keys.length > 0 && current ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {keys.map((key) => (
              <button
                key={key}
                onClick={() => handleSelectCountry(key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                  selectedKey === key
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="capitalize">{key.replace(/_/g, ' ')}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleUpdateMetrics}
            className="bg-slate-900 rounded-2xl p-6 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">Ministry / Entity Title</label>
                <input
                  type="text"
                  value={countryName}
                  onChange={(e) => setCountryName(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Youth Assessed</label>
                <input
                  type="number"
                  min={0}
                  value={totalAssessed}
                  onChange={(e) => setTotalAssessed(Number(e.target.value))}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Active Labor Surveys</label>
                <input
                  type="number"
                  min={0}
                  value={activeSurveys}
                  onChange={(e) => setActiveSurveys(Number(e.target.value))}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400">
                {current.regions.length} Administrative Regions · {current.criticalShortageOccupations.length} National Deficit Advisories
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savedNotice ? 'Synced to B2G Console' : 'Publish National Indicators'}</span>
              </button>
            </div>
          </form>
        </>
      ) : (
        <div className="bg-slate-900 rounded-2xl p-10 text-center text-xs text-slate-500">
          No sovereign workforce datasets published yet. Click "Add Sovereign Nation Dataset" to initialize a ministry feed.
        </div>
      )}
    </div>
  );
};
