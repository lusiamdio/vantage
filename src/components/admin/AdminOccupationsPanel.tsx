/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin ISCO-08 Occupational Taxonomy Database Manager
 */

import React, { useState } from 'react';
import { useI18n } from '../../services/i18nContext';
import { CareerMatch } from '../../types';
import { Briefcase, Plus, Search, Edit3, Trash2, ArrowLeft, Upload } from 'lucide-react';

interface AdminOccupationsPanelProps {
  occupations: CareerMatch[];
  onSaveOccupation: (occ: CareerMatch, isNew: boolean) => Promise<void>;
  onBulkImportOccupations?: (items: CareerMatch[]) => Promise<void>;
  onDeleteOccupation: (occId: string) => Promise<void>;
  compactTables?: boolean;
}

export const AdminOccupationsPanel: React.FC<AdminOccupationsPanelProps> = ({
  occupations,
  onSaveOccupation,
  onBulkImportOccupations,
  onDeleteOccupation,
  compactTables = false,
}) => {
  const { tr } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingOcc, setEditingOcc] = useState<CareerMatch | null>(null);
  const [isNewOcc, setIsNewOcc] = useState(false);
  const [skillsText, setSkillsText] = useState('');
  const [hubsText, setHubsText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showBulkImporter, setShowBulkImporter] = useState(false);
  const [bulkRawInput, setBulkRawInput] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const demandTierLabel = (tier: CareerMatch['demandTier']) => {
    switch (tier) {
      case 'Exponential Growth':
        return tr('Exponential Growth', 'Croissance exponentielle', 'Crescimento exponencial');
      case 'High National Demand':
        return tr('High National Demand', 'Forte demande nationale', 'Alta demanda nacional');
      case 'Stable Professional':
        return tr('Stable Professional', 'Professionnel stable', 'Profissional estável');
      case 'Transformational':
        return tr('Transformational', 'Transformationnel', 'Transformacional');
      default:
        return tier;
    }
  };

  const filtered = occupations.filter((o) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      o.title.toLowerCase().includes(q) ||
      o.iscoCode.toLowerCase().includes(q) ||
      o.industry.toLowerCase().includes(q) ||
      o.riasecCode.toLowerCase().includes(q)
    );
  });

  const openNewForm = () => {
    setIsNewOcc(true);
    setSkillsText('');
    setHubsText('');
    setEditingOcc({
      id: `occ_${Date.now()}`,
      title: '',
      iscoCode: '2512',
      industry: 'Technology & Cloud Infrastructure',
      overallMatchScore: 0,
      riasecCode: 'IRC',
      riasecCongruencePct: 0,
      personalityFitPct: 0,
      cognitiveSuitabilityPct: 0,
      skillsReadinessPct: 0,
      demandTier: 'Exponential Growth',
      salaryEstimates: {
        usd: '',
        zar: '',
        kes: '',
        ngn: '',
      },
      jobDescription: '',
      keyResponsibilities: [],
      essentialSkills: [],
      recommendedQualifications: [],
      africanAcademicHubs: [],
      globalCertifications: [],
      psychometricEvidenceExplanation: '',
      growthPathway: '',
      transitionDifficulty: 'Moderate Bridge Needed',
    });
  };

  const openEditForm = (occ: CareerMatch) => {
    setIsNewOcc(false);
    setSkillsText(occ.essentialSkills.join(', '));
    setHubsText(occ.africanAcademicHubs.join(', '));
    setEditingOcc({ ...occ, salaryEstimates: { ...occ.salaryEstimates } });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOcc || !editingOcc.title.trim()) return;
    setIsSaving(true);
    const updated: CareerMatch = {
      ...editingOcc,
      essentialSkills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      africanAcademicHubs: hubsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    await onSaveOccupation(updated, isNewOcc);
    setIsSaving(false);
    setEditingOcc(null);
  };

  if (editingOcc) {
    return (
      <div className="max-w-4xl space-y-6">
        <button
          type="button"
          onClick={() => setEditingOcc(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr('Back to ISCO-08 Taxonomy', 'Retour à la taxonomie CITP-08', 'Voltar à taxonomia CIUO-08')}</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              {isNewOcc
                ? tr('Add ISCO-08 Occupation Profile', 'Ajouter un profil métier CITP-08', 'Adicionar perfil ocupacional CIUO-08')
                : tr(`Edit Occupation: ${editingOcc.title}`, `Modifier le métier : ${editingOcc.title}`, `Editar ocupação: ${editingOcc.title}`)}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Published benchmarks sync across Candidate Career Matching, Career Roadmaps, and Global Search.',
                'Les référentiels publiés se synchronisent avec l’appariement professionnel, les feuilles de route et la recherche.',
                'Os referenciais publicados sincronizam com a correspondência de carreiras, roteiros e busca global.'
              )}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Occupation Title', 'Intitulé du métier', 'Título da ocupação')}
                </label>
                <input
                  type="text"
                  required
                  value={editingOcc.title}
                  onChange={(e) => setEditingOcc({ ...editingOcc, title: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('ISCO-08 Code', 'Code CITP-08', 'Código CIUO-08')}
                </label>
                <input
                  type="text"
                  required
                  value={editingOcc.iscoCode}
                  onChange={(e) => setEditingOcc({ ...editingOcc, iscoCode: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Industry Sector', 'Secteur d’activité', 'Setor industrial')}
                </label>
                <input
                  type="text"
                  required
                  value={editingOcc.industry}
                  onChange={(e) => setEditingOcc({ ...editingOcc, industry: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Holland Code (3-Letter)', 'Code Holland (3 lettres)', 'Código Holland (3 letras)')}
                </label>
                <input
                  type="text"
                  maxLength={3}
                  required
                  value={editingOcc.riasecCode}
                  onChange={(e) =>
                    setEditingOcc({ ...editingOcc, riasecCode: e.target.value.toUpperCase() })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono uppercase focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Market Demand Tier', 'Niveau de demande du marché', 'Nível de demanda do mercado')}
                </label>
                <select
                  value={editingOcc.demandTier}
                  onChange={(e) =>
                    setEditingOcc({ ...editingOcc, demandTier: e.target.value as any })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="Exponential Growth">{tr('Exponential Growth', 'Croissance exponentielle', 'Crescimento exponencial')}</option>
                  <option value="High National Demand">{tr('High National Demand', 'Forte demande nationale', 'Alta demanda nacional')}</option>
                  <option value="Stable Professional">{tr('Stable Professional', 'Professionnel stable', 'Profissional estável')}</option>
                  <option value="Transformational">{tr('Transformational', 'Transformationnel', 'Transformacional')}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Job Description', 'Description du poste', 'Descrição do cargo')}
              </label>
              <textarea
                rows={3}
                required
                value={editingOcc.jobDescription}
                onChange={(e) => setEditingOcc({ ...editingOcc, jobDescription: e.target.value })}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  {tr('USD Estimate', 'Estimation USD', 'Estimativa USD')}
                </label>
                <input
                  type="text"
                  value={editingOcc.salaryEstimates.usd}
                  onChange={(e) =>
                    setEditingOcc({
                      ...editingOcc,
                      salaryEstimates: { ...editingOcc.salaryEstimates, usd: e.target.value },
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  {tr('ZAR Estimate', 'Estimation ZAR', 'Estimativa ZAR')}
                </label>
                <input
                  type="text"
                  value={editingOcc.salaryEstimates.zar}
                  onChange={(e) =>
                    setEditingOcc({
                      ...editingOcc,
                      salaryEstimates: { ...editingOcc.salaryEstimates, zar: e.target.value },
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  {tr('KES Estimate', 'Estimation KES', 'Estimativa KES')}
                </label>
                <input
                  type="text"
                  value={editingOcc.salaryEstimates.kes}
                  onChange={(e) =>
                    setEditingOcc({
                      ...editingOcc,
                      salaryEstimates: { ...editingOcc.salaryEstimates, kes: e.target.value },
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  {tr('NGN Estimate', 'Estimation NGN', 'Estimativa NGN')}
                </label>
                <input
                  type="text"
                  value={editingOcc.salaryEstimates.ngn}
                  onChange={(e) =>
                    setEditingOcc({
                      ...editingOcc,
                      salaryEstimates: { ...editingOcc.salaryEstimates, ngn: e.target.value },
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Essential Skills (comma-separated)', 'Compétences clés (séparées par des virgules)', 'Competências essenciais (separadas por vírgula)')}
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Academic Hubs (comma-separated)', 'Pôles académiques (séparés par des virgules)', 'Polos acadêmicos (separados por vírgula)')}
                </label>
                <input
                  type="text"
                  value={hubsText}
                  onChange={(e) => setHubsText(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setEditingOcc(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                {tr('Cancel', 'Annuler', 'Cancelar')}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                {isSaving
                  ? tr('Publishing...', 'Publication...', 'Publicando...')
                  : tr('Save Occupation', 'Enregistrer le métier', 'Salvar ocupação')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const handleBulkImport = async () => {
    const raw = bulkRawInput.trim();
    if (!raw || !onBulkImportOccupations) return;
    setBulkFeedback(null);

    try {
      let parsedList: CareerMatch[] = [];
      if (raw.startsWith('[')) {
        const json = JSON.parse(raw);
        if (!Array.isArray(json)) throw new Error('JSON must be an array of occupations.');
        parsedList = json.map((item: any, idx: number) => ({
          id: item.id || `occ_bulk_${Date.now()}_${idx}`,
          title: String(item.title || '').trim(),
          iscoCode: String(item.iscoCode || '2512'),
          industry: String(item.industry || 'General Industry'),
          overallMatchScore: 0,
          riasecCode: String(item.riasecCode || 'IRC').toUpperCase().slice(0, 3),
          riasecCongruencePct: 0,
          personalityFitPct: 0,
          cognitiveSuitabilityPct: 0,
          skillsReadinessPct: 0,
          demandTier: item.demandTier || 'High National Demand',
          salaryEstimates: item.salaryEstimates || { usd: '$35k-$65k', zar: 'R450k', kes: 'KSh 2.4M', ngn: '₦14M' },
          jobDescription: String(item.jobDescription || item.title || ''),
          keyResponsibilities: Array.isArray(item.keyResponsibilities) ? item.keyResponsibilities : [],
          essentialSkills: Array.isArray(item.essentialSkills) ? item.essentialSkills : [],
          recommendedQualifications: Array.isArray(item.recommendedQualifications) ? item.recommendedQualifications : [],
          africanAcademicHubs: Array.isArray(item.africanAcademicHubs) ? item.africanAcademicHubs : [],
          globalCertifications: Array.isArray(item.globalCertifications) ? item.globalCertifications : [],
          psychometricEvidenceExplanation: String(item.psychometricEvidenceExplanation || ''),
          growthPathway: String(item.growthPathway || ''),
          transitionDifficulty: (
            ['Entry / Direct', 'Moderate Bridge Needed', 'Specialized Degree Required'].includes(
              item.transitionDifficulty
            )
              ? item.transitionDifficulty
              : 'Moderate Bridge Needed'
          ) as CareerMatch['transitionDifficulty'],
        })).filter((o) => Boolean(o.title));
      } else {
        // CSV lines: title,iscoCode,industry,riasecCode,demandTier,usdSalary,skills(|-separated)
        const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        parsedList = lines
          .filter((l, i) => !(i === 0 && l.toLowerCase().startsWith('title,')))
          .map((line, idx) => {
            const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
            return {
              id: `occ_csv_${Date.now()}_${idx}`,
              title: cols[0] || '',
              iscoCode: cols[1] || '2512',
              industry: cols[2] || 'Technology & Industry',
              overallMatchScore: 0,
              riasecCode: (cols[3] || 'IRC').toUpperCase().slice(0, 3),
              riasecCongruencePct: 0,
              personalityFitPct: 0,
              cognitiveSuitabilityPct: 0,
              skillsReadinessPct: 0,
              demandTier: (cols[4] as CareerMatch['demandTier']) || 'High National Demand',
              salaryEstimates: { usd: cols[5] || '$35k-$60k', zar: '', kes: '', ngn: '' },
              jobDescription: `${cols[0]} (${cols[2] || 'ISCO-08'})`,
              keyResponsibilities: [],
              essentialSkills: cols[6] ? cols[6].split('|').map((s) => s.trim()).filter(Boolean) : [],
              recommendedQualifications: [],
              africanAcademicHubs: [],
              globalCertifications: [],
              psychometricEvidenceExplanation: '',
              growthPathway: '',
              transitionDifficulty: 'Moderate Bridge Needed' as const,
            };
          })
          .filter((o) => Boolean(o.title));
      }

      if (parsedList.length === 0) {
        setBulkFeedback(tr('No valid occupation rows detected.', 'Aucune ligne métier valide détectée.', 'Nenhuma linha de ocupação válida detectada.'));
        return;
      }

      setIsSaving(true);
      await onBulkImportOccupations(parsedList);
      setIsSaving(false);
      setBulkRawInput('');
      setShowBulkImporter(false);
      setBulkFeedback(
        tr(
          `Imported ${parsedList.length} ISCO-08 occupations.`,
          `${parsedList.length} métiers CITP-08 importés.`,
          `${parsedList.length} ocupações CIUO-08 importadas.`
        )
      );
    } catch (err: any) {
      setBulkFeedback(err?.message || tr('Unable to parse CSV/JSON payload.', 'Impossible d’analyser le fichier CSV/JSON.', 'Não foi possível analisar o CSV/JSON.'));
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            {tr('Occupational Taxonomy (ISCO-08)', 'Taxonomie professionnelle (CITP-08)', 'Taxonomia ocupacional (CIUO-08)')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Changes sync live to Candidate Career Matching, Career Roadmaps, and Global Search.',
              'Les modifications se synchronisent en direct avec l’appariement, les feuilles de route et la recherche.',
              'As alterações sincronizam ao vivo com correspondência de carreiras, roteiros e busca global.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onBulkImportOccupations && (
            <button
              type="button"
              onClick={() => setShowBulkImporter((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-200 bg-slate-900 hover:bg-slate-850 rounded-xl transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>{tr('Bulk CSV / JSON Import', 'Import massif CSV / JSON', 'Importação em lote CSV / JSON')}</span>
            </button>
          )}
          <button
            onClick={openNewForm}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr('Add ISCO-08 Occupation', 'Ajouter un métier CITP-08', 'Adicionar ocupação CIUO-08')}</span>
          </button>
        </div>
      </div>

      {showBulkImporter && onBulkImportOccupations && (
        <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              {tr('Bulk ISCO-08 Taxonomy Importer', 'Importateur massif de taxonomie CITP-08', 'Importador em lote da taxonomia CIUO-08')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Paste a JSON array of occupation objects or CSV lines (title,iscoCode,industry,riasecCode,demandTier,usdSalary,skill1|skill2).',
                'Collez un tableau JSON d’objets métiers ou des lignes CSV (title,iscoCode,industry,riasecCode,demandTier,usdSalary,skill1|skill2).',
                'Cole um array JSON de objetos de ocupação ou linhas CSV (title,iscoCode,industry,riasecCode,demandTier,usdSalary,skill1|skill2).'
              )}
            </p>
          </div>
          <textarea
            rows={5}
            value={bulkRawInput}
            onChange={(e) => setBulkRawInput(e.target.value)}
            placeholder="Renewable Energy Engineer,2149,Clean Energy,RIC,Exponential Growth,$45k-$80k,Solar Grid Design|SCADA|Python"
            className="w-full bg-slate-950 rounded-xl p-3.5 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
          {bulkFeedback && (
            <p className="text-xs text-amber-300">{bulkFeedback}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulkImporter(false)}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white"
            >
              {tr('Close', 'Fermer', 'Fechar')}
            </button>
            <button
              type="button"
              disabled={isSaving || !bulkRawInput.trim()}
              onClick={handleBulkImport}
              className="px-5 py-2 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl disabled:opacity-50"
            >
              {isSaving
                ? tr('Importing...', 'Importation...', 'Importando...')
                : tr('Import Batch to Taxonomy', 'Importer le lot dans la taxonomie', 'Importar lote para taxonomia')}
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="bg-slate-900 rounded-2xl p-4 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('Filter by title, ISCO code, industry, or RIASEC...', 'Filtrer par titre, code CITP, secteur ou RIASEC...', 'Filtrar por título, código CIUO, setor ou RIASEC...')}
            className="w-full bg-slate-950 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
        <span className="text-xs font-mono text-slate-400 tabular-nums">
          {filtered.length} {tr('Profiles Indexed', 'profils indexés', 'perfis indexados')}
        </span>
      </div>

      {/* Table */}
      <div className="bg-slate-900 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-3.5 px-4 font-medium">{tr('Occupation Title', 'Intitulé du métier', 'Título da ocupação')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('ISCO-08', 'CITP-08', 'CIUO-08')}</th>
                <th className="py-3.5 px-4 font-medium">Holland</th>
                <th className="py-3.5 px-4 font-medium">{tr('Demand Tier', 'Niveau de demande', 'Nível de demanda')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Salary Benchmark (USD)', 'Salaire de référence (USD)', 'Referência salarial (USD)')}</th>
                <th className="py-3.5 px-4 font-medium text-right">{tr('Actions', 'Actions', 'Ações')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((occ) => {
                const cellPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={occ.id} className="hover:bg-slate-850/40">
                    <td className={`${cellPad} px-4`}>
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-white">{occ.title}</div>
                          <div className="text-[11px] text-slate-400">{occ.industry}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`${cellPad} px-4 font-mono text-slate-300 tabular-nums`}>{occ.iscoCode}</td>
                    <td className={`${cellPad} px-4 font-mono font-bold text-cyan-400`}>{occ.riasecCode}</td>
                    <td className={`${cellPad} px-4 text-emerald-400 font-medium`}>{demandTierLabel(occ.demandTier)}</td>
                    <td className={`${cellPad} px-4 font-mono text-slate-300 tabular-nums`}>{occ.salaryEstimates.usd}</td>
                    <td className={`${cellPad} px-4 text-right`}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditForm(occ)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-950"
                          title={tr('Edit occupation', 'Modifier le métier', 'Editar ocupação')}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteOccupation(occ.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-950"
                          title={tr('Remove occupation', 'Supprimer le métier', 'Remover ocupação')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    {occupations.length === 0
                      ? tr(
                          'No ISCO-08 occupations configured yet. Click "Add ISCO-08 Occupation" to define career benchmarks.',
                          'Aucun métier CITP-08 configuré pour le moment. Cliquez sur « Ajouter un métier CITP-08 » pour définir des référentiels.',
                          'Nenhuma ocupação CIUO-08 configurada ainda. Clique em "Adicionar ocupação CIUO-08" para definir referenciais.'
                        )
                      : tr(
                          'No occupations match the active filter.',
                          'Aucun métier ne correspond au filtre actif.',
                          'Nenhuma ocupação corresponde ao filtro ativo.'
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
