/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin DIF Fairness Audits, Session Validity Telemetry & Security Audit Ledger
 */

import React, { useState } from 'react';
import { useI18n } from '../../services/i18nContext';
import {
  DifCalibrationAuditRecord,
  SecurityAuditLogRecord,
  AssessmentSessionSummary,
  AssessmentSection,
} from '../../types';
import { ShieldCheck, Scale, Download, Plus, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';

interface AdminGovernancePanelProps {
  difAudits: DifCalibrationAuditRecord[];
  securityLogs: SecurityAuditLogRecord[];
  sessionSummaries: AssessmentSessionSummary[];
  sections: AssessmentSection[];
  onCreateDifAudit: (audit: Omit<DifCalibrationAuditRecord, 'id' | 'auditTimestamp'>) => Promise<void>;
  compactTables?: boolean;
}

export const AdminGovernancePanel: React.FC<AdminGovernancePanelProps> = ({
  difAudits,
  securityLogs,
  sessionSummaries,
  sections,
  onCreateDifAudit,
  compactTables = false,
}) => {
  const { tr } = useI18n();
  const [logSearch, setLogSearch] = useState('');
  const [showDifForm, setShowDifForm] = useState(false);

  const validityLabel = (status: string) => {
    if (status === 'valid') return tr('valid', 'valide', 'válido');
    if (status === 'flagged') return tr('flagged', 'signalé', 'sinalizado');
    return status;
  };

  // New DIF Audit Form
  const allItemIds = sections.flatMap((s) => s.questions.map((q) => q.id));
  const [itemId, setItemId] = useState(allItemIds[0] || '');
  const [focalGroup, setFocalGroup] = useState('');
  const [referenceGroup, setReferenceGroup] = useState('');
  const [chiSq, setChiSq] = useState(0);
  const [deltaDif, setDeltaDif] = useState(0);
  const [notes, setNotes] = useState('');

  const filteredLogs = securityLogs.filter((l) => {
    const q = logSearch.trim().toLowerCase();
    return (
      !q ||
      l.eventType.toLowerCase().includes(q) ||
      l.actor.toLowerCase().includes(q) ||
      l.targetEntity.toLowerCase().includes(q) ||
      l.status.toLowerCase().includes(q)
    );
  });

  const handleSubmitDif = async (e: React.FormEvent) => {
    e.preventDefault();
    const classification =
      deltaDif < 1.0
        ? 'A (Negligible DIF)'
        : deltaDif <= 1.5
        ? 'B (Moderate DIF — Monitored)'
        : 'C (Significant DIF — Quarantine Recommended)';
    await onCreateDifAudit({
      itemId,
      focalGroup,
      referenceGroup,
      mantelHaenszelChiSq: chiSq,
      deltaDifMetric: deltaDif,
      classification,
      invarianceConfirmed: deltaDif <= 1.5,
      auditorName: 'Platform Governance Admin',
      notes,
    });
    setShowDifForm(false);
  };

  const handleExportAuditBundle = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      complianceFrameworks: ['POPIA Act 4 (2013)', 'Nigeria NDPA 2023', 'GDPR Article 22', 'SA EEA Section 8'],
      difCalibrationAudits: difAudits,
      securityAuditLogs: securityLogs,
      assessmentSessionChecksums: sessionSummaries,
    };
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `Vantage_Governance_Audit_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (showDifForm) {
    return (
      <div className="max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setShowDifForm(false)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{tr('Back to Governance Ledger', 'Retour au registre de gouvernance', 'Voltar ao registro de governança')}</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              {tr('Record DIF Calibration Audit', 'Enregistrer un audit DIF', 'Registrar auditoria de calibração DIF')}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr(
                'Log Mantel-Haenszel χ² and Delta DIF invariance metrics for psychometric fairness compliance.',
                'Consignez les métriques χ² de Mantel-Haenszel et Delta DIF pour la conformité d’équité psychométrique.',
                'Registre métricas χ² de Mantel-Haenszel e Delta DIF para conformidade de equidade psicométrica.'
              )}
            </p>
          </div>

          <form onSubmit={handleSubmitDif} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Psychometric Item', 'Item psychométrique', 'Item psicométrico')}
              </label>
              <select
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                {allItemIds.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Focal Group', 'Groupe focal', 'Grupo focal')}
                </label>
                <input
                  type="text"
                  required
                  value={focalGroup}
                  onChange={(e) => setFocalGroup(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Reference Group', 'Groupe de référence', 'Grupo de referência')}
                </label>
                <input
                  type="text"
                  required
                  value={referenceGroup}
                  onChange={(e) => setReferenceGroup(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Mantel-Haenszel χ²</label>
                <input
                  type="number"
                  step="0.001"
                  value={chiSq}
                  onChange={(e) => setChiSq(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Delta DIF (Δ)</label>
                <input
                  type="number"
                  step="0.01"
                  value={deltaDif}
                  onChange={(e) => setDeltaDif(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {tr('Auditor Notes', 'Notes de l’auditeur', 'Notas do auditor')}
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>
            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowDifForm(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                {tr('Cancel', 'Annuler', 'Cancelar')}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                {tr('Record Audit', 'Enregistrer l’audit', 'Registrar auditoria')}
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
            {tr('DIF Bias Governance & Security Ledger', 'Gouvernance des biais DIF et registre de sécurité', 'Governança de viés DIF e registro de segurança')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Run Mantel-Haenszel DIF invariance checks, inspect SHA-256 dossier checksums, and export statutory compliance logs.',
              'Exécutez les contrôles d’invariance DIF Mantel-Haenszel, vérifiez les empreintes SHA-256 et exportez les journaux légaux.',
              'Execute verificações DIF Mantel-Haenszel, inspecione somas SHA-256 e exporte registros de conformidade.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleExportAuditBundle}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tr('Export Statutory Bundle', 'Exporter le dossier légal', 'Exportar pacote legal')}</span>
          </button>
          <button
            onClick={() => setShowDifForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr('Log DIF Audit', 'Journaliser audit DIF', 'Registrar auditoria DIF')}</span>
          </button>
        </div>
      </div>

      {/* DIF Audits Table */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-teal-400" />
          <h3 className="text-sm font-bold text-white">
            {tr('Differential Item Functioning (DIF) Calibration History', 'Historique de calibrage DIF', 'Histórico de calibração DIF')}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-2.5 px-3 font-medium">{tr('Item ID', 'ID Item', 'ID do item')}</th>
                <th className="py-2.5 px-3 font-medium">{tr('Focal vs Reference Group', 'Groupe focal vs référence', 'Grupo focal vs referência')}</th>
                <th className="py-2.5 px-3 font-medium text-right">MH χ²</th>
                <th className="py-2.5 px-3 font-medium text-right">ΔDIF</th>
                <th className="py-2.5 px-3 font-medium">{tr('ETS Classification', 'Classification ETS', 'Classificação ETS')}</th>
                <th className="py-2.5 px-3 font-medium text-right">{tr('Invariance', 'Invariance', 'Invariância')}</th>
              </tr>
            </thead>
            <tbody>
              {difAudits.map((audit) => {
                const cellPad = compactTables ? 'py-2' : 'py-3';
                return (
                  <tr key={audit.id} className="hover:bg-slate-850/40">
                    <td className={`${cellPad} px-3 font-mono font-semibold text-white`}>{audit.itemId}</td>
                    <td className={`${cellPad} px-3 text-slate-300`}>
                      <div>{audit.focalGroup}</div>
                      <div className="text-[11px] text-slate-500">vs. {audit.referenceGroup}</div>
                    </td>
                    <td className={`${cellPad} px-3 text-right font-mono tabular-nums text-slate-300`}>
                      {audit.mantelHaenszelChiSq.toFixed(3)}
                    </td>
                    <td className={`${cellPad} px-3 text-right font-mono tabular-nums text-cyan-400 font-semibold`}>
                      {audit.deltaDifMetric.toFixed(2)}
                    </td>
                    <td className={`${cellPad} px-3 text-slate-300`}>{audit.classification}</td>
                    <td className={`${cellPad} px-3 text-right`}>
                      {audit.invarianceConfirmed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{tr('Confirmed', 'Confirmée', 'Confirmada')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400 font-mono text-[11px]">
                          <AlertTriangle className="w-3 h-3" />
                          <span>{tr('Flagged', 'Signalée', 'Sinalizada')}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {difAudits.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {tr(
                      'No DIF calibration audits recorded yet. Log an audit once real cohort samples are collected.',
                      'Aucun audit de calibrage DIF enregistré pour le moment. Enregistrez un audit dès que des échantillons réels sont collectés.',
                      'Nenhuma auditoria de calibração DIF registrada ainda. Registre uma auditoria quando houver amostras reais coletadas.'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidate Session Validity & Checksum Inspector */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white">
          {tr('Assessment Result Integrity & Validity Telemetry', 'Intégrité et validité des résultats d’évaluation', 'Integridade e validade dos resultados')}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-2.5 px-3 font-medium">{tr('Candidate', 'Candidat', 'Candidato')}</th>
                <th className="py-2.5 px-3 font-medium">Holland</th>
                <th className="py-2.5 px-3 font-medium text-right">{tr('Cognitive', 'Cognitif', 'Cognitivo')}</th>
                <th className="py-2.5 px-3 font-medium text-right">{tr('Consistency', 'Cohérence', 'Consistência')}</th>
                <th className="py-2.5 px-3 font-medium">{tr('SHA-256 Digest', 'Empreinte SHA-256', 'Resumo SHA-256')}</th>
                <th className="py-2.5 px-3 font-medium text-right">{tr('Status', 'Statut', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              {sessionSummaries.map((s) => {
                const cellPad = compactTables ? 'py-2' : 'py-3';
                return (
                  <tr key={s.id} className="hover:bg-slate-850/40">
                    <td className={`${cellPad} px-3 font-medium text-white`}>{s.candidateName}</td>
                    <td className={`${cellPad} px-3 font-mono text-teal-400 font-bold`}>{s.hollandCode}</td>
                    <td className={`${cellPad} px-3 text-right font-mono tabular-nums text-slate-300`}>
                      {s.cognitivePercentile}th %tile
                    </td>
                    <td className={`${cellPad} px-3 text-right font-mono tabular-nums text-slate-300`}>
                      {s.consistencyScore}%
                    </td>
                    <td className={`${cellPad} px-3 font-mono text-slate-500 text-[11px]`}>
                      {s.sha256Checksum.slice(0, 16)}...
                    </td>
                    <td className={`${cellPad} px-3 text-right font-mono uppercase text-[11px]`}>
                      <span className={s.validityStatus === 'valid' ? 'text-emerald-400' : 'text-amber-400'}>
                        {validityLabel(s.validityStatus)}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {sessionSummaries.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {tr(
                      'No completed candidate assessment sessions recorded yet.',
                      'Aucune session d’évaluation terminée enregistrée pour le moment.',
                      'Nenhuma sessão de avaliação concluída registrada ainda.'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Audit Log Feed */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              {tr('Immutable Statutory Security Audit Log', 'Journal d’audit de sécurité réglementaire immuable', 'Log imutável de auditoria de segurança regulatória')}
            </h3>
          </div>
          <input
            type="text"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder={tr('Filter event, actor, or target...', 'Filtrer événement, acteur ou cible...', 'Filtrar evento, ator ou alvo...')}
            className="bg-slate-950 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400 w-full sm:w-64"
          />
        </div>

        <div className="space-y-1.5">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log) => (
              <div key={log.id} className="px-3.5 py-2.5 rounded-xl bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-white">{log.eventType}</span>
                    <span className="text-slate-500 font-mono text-[11px]">{log.actor}</span>
                  </div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    {tr('Target:', 'Cible :', 'Alvo:')} {log.targetEntity} · {log.statutoryBasis}
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 font-mono text-[11px]">
                  <span className="text-teal-400">{log.status}</span>
                  <span className="text-slate-500 tabular-nums">{log.createdAt.slice(0, 19).replace('T', ' ')}</span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">
              {tr(
                'No statutory security audit events logged yet.',
                'Aucun événement d’audit de sécurité enregistré pour le moment.',
                'Nenhum evento de auditoria de segurança registrado ainda.'
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
