/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin DIF Fairness Audits, Session Validity Telemetry & Security Audit Ledger
 */

import React, { useState } from 'react';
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
  const [logSearch, setLogSearch] = useState('');
  const [showDifForm, setShowDifForm] = useState(false);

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
          <span>Back to Governance Ledger</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">Record DIF Calibration Audit</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Log Mantel-Haenszel χ² and Delta DIF invariance metrics for psychometric fairness compliance.
            </p>
          </div>

          <form onSubmit={handleSubmitDif} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Psychometric Item</label>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">Focal Group</label>
                <input
                  type="text"
                  required
                  value={focalGroup}
                  onChange={(e) => setFocalGroup(e.target.value)}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Reference Group</label>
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
              <label className="block text-xs font-medium text-slate-300 mb-1">Auditor Notes</label>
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
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                Record Audit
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
          <h2 className="text-lg font-bold text-white tracking-tight">DIF Bias Governance & Security Ledger</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Run Mantel-Haenszel DIF invariance checks, inspect SHA-256 dossier checksums, and export statutory compliance logs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleExportAuditBundle}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Statutory Bundle</span>
          </button>
          <button
            onClick={() => setShowDifForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log DIF Audit</span>
          </button>
        </div>
      </div>

      {/* DIF Audits Table */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-teal-400" />
          <h3 className="text-sm font-bold text-white">Differential Item Functioning (DIF) Calibration History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-2.5 px-3 font-medium">Item ID</th>
                <th className="py-2.5 px-3 font-medium">Focal vs Reference Group</th>
                <th className="py-2.5 px-3 font-medium text-right">MH χ²</th>
                <th className="py-2.5 px-3 font-medium text-right">ΔDIF</th>
                <th className="py-2.5 px-3 font-medium">ETS Classification</th>
                <th className="py-2.5 px-3 font-medium text-right">Invariance</th>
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
                          <span>Confirmed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400 font-mono text-[11px]">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Flagged</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {difAudits.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No DIF calibration audits recorded yet. Log an audit once real cohort samples are collected.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidate Session Validity & Checksum Inspector */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white">Assessment Result Integrity & Validity Telemetry</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-2.5 px-3 font-medium">Candidate</th>
                <th className="py-2.5 px-3 font-medium">Holland</th>
                <th className="py-2.5 px-3 font-medium text-right">Cognitive</th>
                <th className="py-2.5 px-3 font-medium text-right">Consistency</th>
                <th className="py-2.5 px-3 font-medium">SHA-256 Digest</th>
                <th className="py-2.5 px-3 font-medium text-right">Status</th>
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
                        {s.validityStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {sessionSummaries.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No completed candidate assessment sessions recorded yet.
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
            <h3 className="text-sm font-bold text-white">Immutable Statutory Security Audit Log</h3>
          </div>
          <input
            type="text"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="Filter event, actor, or target..."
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
                    Target: {log.targetEntity} · {log.statutoryBasis}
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
              No statutory security audit events logged yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
