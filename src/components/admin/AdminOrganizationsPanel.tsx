/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin Organizations, Licensing Tiers & Tenant Members Manager
 */

import React, { useState, useEffect } from 'react';
import { OrganizationRecord, OrganizationType, OrgMemberRecord, AdminUserRecord } from '../../types';
import { Building2, Plus, CheckCircle2, ShieldAlert, Edit3, Users, ArrowLeft } from 'lucide-react';

interface AdminOrganizationsPanelProps {
  organizations: OrganizationRecord[];
  orgMembers: OrgMemberRecord[];
  users: AdminUserRecord[];
  onSaveOrganization: (org: OrganizationRecord, isNew: boolean) => Promise<void>;
  onAddOrgMember: (member: OrgMemberRecord) => void;
  compactTables?: boolean;
}

export const AdminOrganizationsPanel: React.FC<AdminOrganizationsPanelProps> = ({
  organizations,
  orgMembers,
  users,
  onSaveOrganization,
  onAddOrgMember,
  compactTables = false,
}) => {
  const [editingOrg, setEditingOrg] = useState<OrganizationRecord | null>(null);
  const [isNewOrg, setIsNewOrg] = useState(false);
  const [selectedOrgIdForMembers, setSelectedOrgIdForMembers] = useState<string>(organizations[0]?.id || '');
  const [newMemberUserId, setNewMemberUserId] = useState<string>('');
  const [newMemberRole, setNewMemberRole] = useState<'owner' | 'admin' | 'evaluator' | 'member'>('admin');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!selectedOrgIdForMembers && organizations.length > 0) {
      setSelectedOrgIdForMembers(organizations[0].id);
    } else if (organizations.length === 0) {
      setSelectedOrgIdForMembers('');
    }
  }, [organizations, selectedOrgIdForMembers]);

  const openNewOrg = () => {
    setIsNewOrg(true);
    setEditingOrg({
      id: `org_${Date.now()}`,
      name: '',
      type: 'University',
      slug: '',
      domain: '',
      country: '',
      city: '',
      verified: true,
      licenseTier: 'Institutional Standard',
      maxCohortSeats: 1000,
      activeCohortSeats: 0,
      createdAt: new Date().toISOString(),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrg || !editingOrg.name.trim()) return;
    setIsSaving(true);
    const cleanSlug =
      editingOrg.slug.trim() ||
      editingOrg.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    await onSaveOrganization({ ...editingOrg, slug: cleanSlug }, isNewOrg);
    setIsSaving(false);
    setEditingOrg(null);
  };

  const handleAssignMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgIdForMembers || !newMemberUserId) return;
    const u = users.find((x) => x.id === newMemberUserId);
    if (!u) return;

    onAddOrgMember({
      id: `mem_${Date.now()}`,
      organizationId: selectedOrgIdForMembers,
      userId: u.id,
      userName: u.fullName,
      userEmail: u.email,
      roleInOrg: newMemberRole,
      createdAt: new Date().toISOString(),
    });
    setNewMemberUserId('');
  };

  const membersOfSelectedOrg = orgMembers.filter((m) => m.organizationId === selectedOrgIdForMembers);

  if (editingOrg) {
    return (
      <div className="max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setEditingOrg(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Organizations</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-teal-400" />
            <div>
              <h2 className="text-lg font-bold text-white">
                {isNewOrg ? 'Register Organization Tenant' : 'Edit Organization & License Seats'}
              </h2>
              <p className="text-xs text-slate-400">
                Configure institutional tenant domain, licensing tier, and cohort seat allocation.
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Organization Name</label>
                <input
                  type="text"
                  required
                  value={editingOrg.name}
                  onChange={(e) => setEditingOrg({ ...editingOrg, name: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Organization Type</label>
                <select
                  value={editingOrg.type}
                  onChange={(e) => setEditingOrg({ ...editingOrg, type: e.target.value as OrganizationType })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="University">University</option>
                  <option value="Enterprise HR">Enterprise HR</option>
                  <option value="Vocational Academy">Vocational Academy</option>
                  <option value="Government Agency">Government Agency</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Domain</label>
                <input
                  type="text"
                  value={editingOrg.domain}
                  onChange={(e) => setEditingOrg({ ...editingOrg, domain: e.target.value })}
                  placeholder="institution.edu"
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">License Tier</label>
                <input
                  type="text"
                  value={editingOrg.licenseTier}
                  onChange={(e) => setEditingOrg({ ...editingOrg, licenseTier: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Country</label>
                <input
                  type="text"
                  value={editingOrg.country}
                  onChange={(e) => setEditingOrg({ ...editingOrg, country: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Max Cohort Seats</label>
                <input
                  type="number"
                  min={10}
                  value={editingOrg.maxCohortSeats}
                  onChange={(e) =>
                    setEditingOrg({ ...editingOrg, maxCohortSeats: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Active Seats</label>
                <input
                  type="number"
                  min={0}
                  value={editingOrg.activeCohortSeats}
                  onChange={(e) =>
                    setEditingOrg({ ...editingOrg, activeCohortSeats: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setEditingOrg(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl"
              >
                {isSaving ? 'Saving...' : isNewOrg ? 'Create Organization' : 'Save Changes'}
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
          <h2 className="text-lg font-bold text-white tracking-tight">Organizations & Licensing Tenants</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verify partner universities, enterprises, and ministries; allocate cohort seats and manage tenant evaluators.
          </p>
        </div>

        <button
          onClick={openNewOrg}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register Organization</span>
        </button>
      </div>

      {/* Organizations Table */}
      <div className="bg-slate-900 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-3.5 px-4 font-medium">Organization</th>
                <th className="py-3.5 px-4 font-medium">Type &amp; Tier</th>
                <th className="py-3.5 px-4 font-medium">Location</th>
                <th className="py-3.5 px-4 font-medium">Seat Utilization</th>
                <th className="py-3.5 px-4 font-medium">Verification</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((org) => {
                const utilization =
                  org.maxCohortSeats > 0
                    ? Math.min(100, Math.round((org.activeCohortSeats / org.maxCohortSeats) * 100))
                    : 0;
                const cellPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={org.id} className="hover:bg-slate-850/40 transition-colors">
                    <td className={`${cellPad} px-4`}>
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-4 h-4 text-teal-400 shrink-0" />
                        <div>
                          <div className="font-semibold text-white">{org.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{org.domain || org.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className={`${cellPad} px-4`}>
                      <div className="text-slate-200 font-medium">{org.type}</div>
                      <div className="text-[11px] text-slate-400">{org.licenseTier}</div>
                    </td>
                    <td className={`${cellPad} px-4 text-slate-300`}>
                      {org.country} · {org.city}
                    </td>
                    <td className={`${cellPad} px-4 w-48`}>
                      <div className="flex justify-between text-[11px] font-mono tabular-nums mb-1">
                        <span className="text-white">{org.activeCohortSeats.toLocaleString()}</span>
                        <span className="text-slate-500">/ {org.maxCohortSeats.toLocaleString()} ({utilization}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-400" style={{ width: `${utilization}%` }} />
                      </div>
                    </td>
                    <td className={`${cellPad} px-4`}>
                      <button
                        onClick={() => onSaveOrganization({ ...org, verified: !org.verified }, false)}
                        className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${
                          org.verified ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                        title="Toggle verification status"
                      >
                        {org.verified ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Pending KYC</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className={`${cellPad} px-4 text-right`}>
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setSelectedOrgIdForMembers(org.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 text-slate-300 hover:text-teal-400 text-[11px]"
                        >
                          Members
                        </button>
                        <button
                          onClick={() => {
                            setIsNewOrg(false);
                            setEditingOrg({ ...org });
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-950"
                          title="Edit organization"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {organizations.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No organizations provisioned yet. Register a tenant or complete an institutional checkout to populate this table.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Organization Members Assignment */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Tenant Membership Registry</h3>
              <p className="text-xs text-slate-400">Map owners, admins, and evaluators to an institutional tenant.</p>
            </div>
          </div>

          <select
            value={selectedOrgIdForMembers}
            onChange={(e) => setSelectedOrgIdForMembers(e.target.value)}
            className="bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
          >
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleAssignMember} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <select
            value={newMemberUserId}
            onChange={(e) => setNewMemberUserId(e.target.value)}
            className="sm:col-span-6 bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
          >
            <option value="">Select user to assign to tenant...</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} ({u.email}) — {u.role}
              </option>
            ))}
          </select>
          <select
            value={newMemberRole}
            onChange={(e) => setNewMemberRole(e.target.value as any)}
            className="sm:col-span-3 bg-slate-950 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
          >
            <option value="owner">Role: Owner</option>
            <option value="admin">Role: Admin</option>
            <option value="evaluator">Role: Evaluator</option>
            <option value="member">Role: Member</option>
          </select>
          <button
            type="submit"
            disabled={!newMemberUserId}
            className="sm:col-span-3 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 rounded-xl transition-colors"
          >
            Assign Member
          </button>
        </form>

        <div className="space-y-1.5">
          {membersOfSelectedOrg.length > 0 ? (
            membersOfSelectedOrg.map((m) => (
              <div key={m.id} className="px-3.5 py-2.5 rounded-xl bg-slate-950/50 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-white">{m.userName || m.userId}</span>
                  <span className="text-slate-400 font-mono ml-2">{m.userEmail}</span>
                </div>
                <span className="font-mono text-teal-400 uppercase text-[11px]">{m.roleInOrg}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500 py-3">No members currently assigned to this tenant.</p>
          )}
        </div>
      </div>
    </div>
  );
};
