/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Admin Commercial Intake, RFP & Statutory POPIA Erasure Queue
 */

import React, { useState, useMemo } from 'react';
import { CommercialIntakeRecord, AdminUserRecord } from '../../types';
import { Inbox, CheckCircle2, Clock, Trash2, Building2, ShieldAlert } from 'lucide-react';

interface AdminIntakePanelProps {
  intakeRequests: CommercialIntakeRecord[];
  users: AdminUserRecord[];
  onUpdateIntakeStatus: (
    id: string,
    status: CommercialIntakeRecord['status'],
    notes?: string,
    paymentStatus?: CommercialIntakeRecord['paymentStatus']
  ) => Promise<void>;
  onEraseUser: (userId: string) => Promise<void>;
}

const TYPE_LABELS: Record<CommercialIntakeRecord['type'], string> = {
  b2b_rfp: 'B2B Enterprise RFP',
  b2g_consultation: 'B2G Ministry Consultation',
  b2b_invoice: 'B2B Invoice Settlement',
  erasure_request: 'POPIA / GDPR Erasure',
};

const STATUS_BADGE: Record<CommercialIntakeRecord['status'], string> = {
  new: 'bg-amber-400/15 text-amber-300',
  in_review: 'bg-cyan-400/15 text-cyan-300',
  resolved: 'bg-teal-400/15 text-teal-300',
};

export const AdminIntakePanel: React.FC<AdminIntakePanelProps> = ({
  intakeRequests,
  users,
  onUpdateIntakeStatus,
  onEraseUser,
}) => {
  const [filterType, setFilterType] = useState<'all' | CommercialIntakeRecord['type']>('all');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    if (filterType === 'all') return intakeRequests;
    return intakeRequests.filter((r) => r.type === filterType);
  }, [intakeRequests, filterType]);

  const handleStatusChange = async (
    id: string,
    status: CommercialIntakeRecord['status'],
    paymentStatus?: CommercialIntakeRecord['paymentStatus']
  ) => {
    setProcessingId(id);
    try {
      await onUpdateIntakeStatus(id, status, notesMap[id], paymentStatus);
    } finally {
      setProcessingId(null);
    }
  };

  const handleCascadeErasure = async (req: CommercialIntakeRecord) => {
    const targetId =
      req.userId ||
      users.find((u) => u.email.toLowerCase() === (req.contactEmail || '').toLowerCase())?.id;
    if (!targetId) {
      await handleStatusChange(req.id, 'resolved');
      return;
    }
    setProcessingId(req.id);
    try {
      await onEraseUser(targetId);
      await onUpdateIntakeStatus(req.id, 'resolved', 'Cascade erasure completed by Superadmin.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Inbox className="w-5 h-5 text-teal-400" />
            <span>Commercial Intake, Invoices &amp; Statutory Erasure Queue</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Review B2B institutional invoices, B2G ministry consultation requests, enterprise RFPs, and POPIA/GDPR erasure mandates.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1 rounded-xl text-xs">
          {(['all', 'b2b_invoice', 'b2b_rfp', 'b2g_consultation', 'erasure_request'] as const).map(
            (t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  filterType === t
                    ? 'bg-slate-800 text-teal-400'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t === 'all' ? `All (${intakeRequests.length})` : TYPE_LABELS[t]}
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No Intake Submissions in Queue</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Commercial checkout invoices, enterprise licensing inquiries, ministry consultations, and candidate POPIA erasure requests will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const isBusy = processingId === req.id;
            const matchedUser =
              req.userId ||
              users.find((u) => u.email.toLowerCase() === (req.contactEmail || '').toLowerCase())?.id;

            return (
              <div
                key={req.id}
                className="bg-slate-900 rounded-2xl p-6 space-y-4 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-slate-950 text-cyan-400 font-semibold">
                        {TYPE_LABELS[req.type]}
                      </span>
                      <span
                        className={`text-[11px] font-mono px-2.5 py-0.5 rounded-md uppercase font-semibold ${STATUS_BADGE[req.status]}`}
                      >
                        {req.status.replace('_', ' ')}
                      </span>
                      {req.paymentStatus && (
                        <span
                          className={`text-[11px] font-mono px-2.5 py-0.5 rounded-md uppercase font-semibold ${
                            req.paymentStatus === 'verified' || req.paymentStatus === 'settled'
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : 'bg-slate-950 text-slate-300'
                          }`}
                        >
                          Payment: {req.paymentStatus}
                        </span>
                      )}
                      {req.referenceId && (
                        <span className="text-[11px] font-mono text-teal-400">
                          Ref: {req.referenceId}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      {req.type === 'erasure_request' ? (
                        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : (
                        <Building2 className="w-4 h-4 text-teal-400 shrink-0" />
                      )}
                      <span>{req.organizationName || req.title || req.contactName || 'Unnamed Entity'}</span>
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      {req.contactName && <span>Contact: {req.contactName}</span>}
                      {req.contactEmail && <span className="font-mono">{req.contactEmail}</span>}
                      {req.country && <span>Country: {req.country}</span>}
                      {req.volumeOrTier && (
                        <span className="font-mono text-slate-300">
                          Tier/Volume: {req.volumeOrTier}
                        </span>
                      )}
                      {typeof req.amount === 'number' && (
                        <span className="font-mono text-teal-300 font-semibold">
                          Total: {req.currency || 'USD'} {req.amount.toLocaleString()}
                        </span>
                      )}
                      {req.paymentMethod && (
                        <span className="font-mono uppercase text-slate-400">
                          Method: {req.paymentMethod}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-slate-500 shrink-0">
                    <div>Submitted: {new Date(req.createdAt).toLocaleString()}</div>
                  </div>
                </div>

                {req.notes && (
                  <div className="p-3 bg-slate-950/60 rounded-xl text-xs text-slate-300 leading-relaxed">
                    {req.notes}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <input
                    type="text"
                    value={notesMap[req.id] ?? ''}
                    onChange={(e) => setNotesMap({ ...notesMap, [req.id]: e.target.value })}
                    placeholder="Add administrative review or settlement note..."
                    className="flex-1 bg-slate-950 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    {req.type === 'erasure_request' && matchedUser && req.status !== 'resolved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCascadeErasure(req)}
                        className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Execute Cascade Erasure</span>
                      </button>
                    )}

                    {req.type === 'b2b_invoice' &&
                      req.paymentStatus !== 'settled' &&
                      req.paymentStatus !== 'verified' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(req.id, 'resolved', 'settled')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Settled</span>
                        </button>
                      )}

                    {req.status === 'new' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(req.id, 'in_review')}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>In Review</span>
                      </button>
                    )}

                    {req.status !== 'resolved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(req.id, 'resolved')}
                        className="px-3 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Resolve</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
