/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin B2B Enterprise Campaigns & B2G National Workforce Indicators Panels
 */

import React, { useState, useEffect } from 'react';
import { useI18n } from '../../services/i18nContext';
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
  const { tr } = useI18n();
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
          <span>{tr('Back to Enterprise Campaigns', 'Retour aux campagnes B2B', 'Voltar às campanhas corporativas')}</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              {tr('Launch Enterprise Campaign', 'Lancer une campagne entreprise', 'Lançar campanha corporativa')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Assign tenant organization, candidate capacity, Cut-Off Sten threshold, and intake deadline.',
                'Attribuez l’organisation, la capacité de candidats, le seuil Sten et la date limite.',
                'Atribua organização, capacidade de candidatos, nota de corte Sten e prazo.'
              )}
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Campaign Title', 'Intitulé de la campagne', 'Título da campanha')}
              </label>
              <input
                type="text"
                required
                value={editingCamp.name}
                onChange={(e) => setEditingCamp({ ...editingCamp, name: e.target.value })}
                placeholder={tr('Cohort or graduate intake campaign title', 'Titre de campagne de recrutement ou cohorte', 'Título da campanha de seleção ou coorte')}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Target Role', 'Poste ciblé', 'Cargo-alvo')}
                </label>
                <input
                  type="text"
                  required
                  value={editingCamp.targetRole}
                  onChange={(e) => setEditingCamp({ ...editingCamp, targetRole: e.target.value })}
                  placeholder={tr('e.g. Graduate Engineering Track', 'ex. Programme jeunes diplômés ingénierie', 'ex. Trilha de engenharia trainee')}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Tenant Organization', 'Organisation partenaire', 'Organização parceira')}
                </label>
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
                  <option value="">{tr('Independent / Direct Cohort', 'Cohorte indépendante / directe', 'Coorte independente / direta')}</option>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Invites', 'Invitations', 'Convites')}
                </label>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Cut-Off Sten', 'Seuil Sten', 'Corte Sten')}
                </label>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Deadline', 'Échéance', 'Prazo')}
                </label>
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
                {tr('Cancel', 'Annuler', 'Cancelar')}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                {tr('Publish Campaign', 'Publier la campagne', 'Publicar campanha')}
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
          <h2 className="text-lg font-bold text-white tracking-tight">
            {tr('Enterprise Assessment Campaigns (B2B)', 'Campagnes d’évaluation entreprise (B2B)', 'Campanhas de avaliação corporativa (B2B)')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Oversee active institutional and corporate recruitment cohorts, adjust Sten cut-offs, or pause dispatches.',
              'Supervisez les cohortes de recrutement actives, ajustez les seuils Sten ou mettez en pause les envois.',
              'Gerencie coortes de recrutamento ativas, ajuste notas de corte Sten ou pause envios.'
            )}
          </p>
        </div>

        <button
          onClick={openNewCampaign}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{tr('Create Cohort Campaign', 'Créer une campagne', 'Criar campanha')}</span>
        </button>
      </div>

      <div className="bg-slate-900 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-3.5 px-4 font-medium">{tr('Campaign & Tenant', 'Campagne et organisation', 'Campanha e organização')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Target Role', 'Poste ciblé', 'Cargo-alvo')}</th>
                <th className="py-3.5 px-4 font-medium text-right">{tr('Participation', 'Participation', 'Participação')}</th>
                <th className="py-3.5 px-4 font-medium text-right">{tr('Cut-Off Sten', 'Seuil Sten', 'Corte Sten')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Status', 'Statut', 'Status')}</th>
                <th className="py-3.5 px-4 font-medium text-right">{tr('Deadline', 'Échéance', 'Prazo')}</th>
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
                            {camp.organizationName || tr('Partner Institution', 'Institution partenaire', 'Instituição parceira')}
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
                        <option value="Draft">{tr('Draft', 'Brouillon', 'Rascunho')}</option>
                        <option value="Active">{tr('Active', 'Active', 'Ativa')}</option>
                        <option value="Paused">{tr('Paused', 'En pause', 'Pausada')}</option>
                        <option value="Completed">{tr('Completed', 'Terminée', 'Concluída')}</option>
                        <option value="Archived">{tr('Archived', 'Archivée', 'Arquivada')}</option>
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
                    {tr(
                      'No assessment campaigns scheduled yet. Create a cohort campaign above or launch one from an institutional account.',
                      'Aucune campagne programmée pour le moment. Créez une campagne ci-dessus ou lancez-en une depuis un compte institutionnel.',
                      'Nenhuma campanha agendada ainda. Crie uma campanha acima ou inicie uma a partir de uma conta institucional.'
                    )}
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
  const { tr } = useI18n();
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
        setBulkJsonError(
          tr(
            'Payload must be a JSON object keyed by country slug (e.g. {"ghana": {...}}).',
            'Le JSON doit être un objet indexé par code pays (ex. {"ghana": {...}}).',
            'O payload deve ser um objeto JSON indexado por código de país (ex. {"ghana": {...}}).'
          )
        );
        return;
      }
      await onBulkImportGovIndicators(parsed as Record<string, GovernmentWorkforceMetrics>);
      setBulkJsonInput('');
      setShowBulkJson(false);
    } catch (err: any) {
      setBulkJsonError(err?.message || tr('Invalid JSON format.', 'Format JSON invalide.', 'Formato JSON inválido.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            {tr('Public Sector Workforce Indicators (B2G)', 'Indicateurs nationaux du travail (B2G)', 'Indicadores nacionais do trabalho (B2G)')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Manage national telemetry feeds published to Ministry of Labour and TVET Analyst consoles.',
              'Gérez les flux nationaux publiés vers les consoles des ministères du Travail et de l’EFTP.',
              'Gerencie os fluxos de telemetria publicados para os consoles dos ministérios do Trabalho e EPT.'
            )}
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
              <span>{tr('Bulk JSON Import', 'Import massif JSON', 'Importação em lote JSON')}</span>
            </button>
          )}
          <button
            onClick={() => setShowAddCountry(!showAddCountry)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr('Add Sovereign Nation Dataset', 'Ajouter un jeu national', 'Adicionar base nacional')}</span>
          </button>
        </div>
      </div>

      {showBulkJson && onBulkImportGovIndicators && (
        <div className="bg-slate-900 rounded-2xl p-5 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              {tr('Bulk Sovereign Workforce Dataset Importer (JSON)', 'Importateur massif de données nationales (JSON)', 'Importador em lote de dados nacionais (JSON)')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Paste a JSON object keyed by country code containing countryName, totalYouthAssessed, regions, and criticalShortageOccupations.',
                'Collez un objet JSON indexé par code pays contenant countryName, totalYouthAssessed, regions et criticalShortageOccupations.',
                'Cole um objeto JSON indexado por código do país contendo countryName, totalYouthAssessed, regions e criticalShortageOccupations.'
              )}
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
              {tr('Cancel', 'Annuler', 'Cancelar')}
            </button>
            <button
              type="button"
              onClick={handleBulkJsonImport}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl"
            >
              {tr('Publish JSON Datasets', 'Publier les jeux JSON', 'Publicar dados JSON')}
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
            <label className="block text-xs text-slate-300 mb-1">
              {tr('Country Slug', 'Identifiant pays', 'Slug do país')}
            </label>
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
            <label className="block text-xs text-slate-300 mb-1">
              {tr('Ministry / National Title', 'Ministère / Intitulé national', 'Ministério / Título nacional')}
            </label>
            <input
              type="text"
              required
              value={newCountryTitle}
              onChange={(e) => setNewCountryTitle(e.target.value)}
              placeholder={tr('Ministry of Labour & Employment', 'Ministère du Travail et de l’Emploi', 'Ministério do Trabalho e Emprego')}
              className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-3 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
          >
            {tr('Initialize Nation Feed', 'Initialiser le flux', 'Inicializar fluxo nacional')}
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Ministry / Entity Title', 'Ministère / Entité', 'Ministério / Entidade')}
                </label>
                <input
                  type="text"
                  value={countryName}
                  onChange={(e) => setCountryName(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Youth Assessed', 'Jeunes évalués', 'Jovens avaliados')}
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalAssessed}
                  onChange={(e) => setTotalAssessed(Number(e.target.value))}
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Active Labor Surveys', 'Enquêtes emploi actives', 'Pesquisas de trabalho ativas')}
                </label>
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
                {current.regions.length} {tr('Administrative Regions', 'régions administratives', 'regiões administrativas')} · {current.criticalShortageOccupations.length} {tr('National Deficit Advisories', 'alertes de déficit national', 'alertas nacionais de déficit')}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {savedNotice
                    ? tr('Synced to B2G Console', 'Synchronisé avec la console B2G', 'Sincronizado com o console B2G')
                    : tr('Publish National Indicators', 'Publier les indicateurs', 'Publicar indicadores nacionais')}
                </span>
              </button>
            </div>
          </form>
        </>
      ) : (
        <div className="bg-slate-900 rounded-2xl p-10 text-center text-xs text-slate-500">
          {tr(
            'No sovereign workforce datasets published yet. Click "Add Sovereign Nation Dataset" to initialize a ministry feed.',
            'Aucun jeu de données national publié pour le moment. Cliquez sur « Ajouter un jeu national » pour initialiser un flux ministériel.',
            'Nenhuma base nacional publicada ainda. Clique em "Adicionar base nacional" para inicializar um fluxo ministerial.'
          )}
        </div>
      )}
    </div>
  );
};
