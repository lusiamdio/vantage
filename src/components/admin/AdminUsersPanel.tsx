/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin Users & Role-Based Access Control (RBAC) Manager
 */

import React, { useState } from 'react';
import { AdminUserRecord, OrganizationRecord, UserRole } from '../../types';
import {
  Search,
  UserPlus,
  ShieldCheck,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

interface AdminUsersPanelProps {
  users: AdminUserRecord[];
  organizations: OrganizationRecord[];
  onSaveUser: (user: AdminUserRecord, isNew: boolean) => Promise<void>;
  onEraseUser: (userId: string) => Promise<void>;
  onInspectRoleWorkspace: (role: UserRole, user?: AdminUserRecord) => void;
  compactTables?: boolean;
}

const ROLE_LABELS: Record<UserRole, { label: string; color: string }> = {
  individual: { label: 'Individual (B2C)', color: 'text-teal-400' },
  institution_admin: { label: 'Institution Admin (B2B)', color: 'text-cyan-400' },
  government_analyst: { label: 'Government Analyst (B2G)', color: 'text-emerald-400' },
  platform_superadmin: { label: 'Platform Superadmin', color: 'text-amber-400' },
};

export const AdminUsersPanel: React.FC<AdminUsersPanelProps> = ({
  users,
  organizations,
  onSaveUser,
  onEraseUser,
  onInspectRoleWorkspace,
  compactTables = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmEraseId, setConfirmEraseId] = useState<string | null>(null);

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.country.toLowerCase().includes(q) ||
      (u.organizationName || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const roleCounts = {
    all: users.length,
    individual: users.filter((u) => u.role === 'individual').length,
    institution_admin: users.filter((u) => u.role === 'institution_admin').length,
    government_analyst: users.filter((u) => u.role === 'government_analyst').length,
    platform_superadmin: users.filter((u) => u.role === 'platform_superadmin').length,
  };

  const openNewUserForm = () => {
    setIsNewUser(true);
    setEditingUser({
      id: `usr_${Date.now()}`,
      role: 'individual',
      fullName: '',
      email: '',
      country: 'South Africa',
      city: '',
      ageBand: '',
      currentStatus: 'Employed Professional',
      educationalBackground: '',
      organizationId: null,
      organizationName: '',
      consentAccepted: true,
      consentDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      accountStatus: 'active',
    });
  };

  const openEditUserForm = (user: AdminUserRecord) => {
    setIsNewUser(false);
    setEditingUser({ ...user });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editingUser.fullName.trim() || !editingUser.email.trim()) return;
    setIsSaving(true);
    const matchedOrg = organizations.find((o) => o.id === editingUser.organizationId);
    await onSaveUser(
      {
        ...editingUser,
        organizationName: matchedOrg?.name || editingUser.organizationName || undefined,
      },
      isNewUser
    );
    setIsSaving(false);
    setEditingUser(null);
  };

  if (editingUser) {
    return (
      <div className="max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setEditingUser(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Users &amp; Roles</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-400" />
            <div>
              <h2 className="text-lg font-bold text-white">
                {isNewUser ? 'Provision New User Account' : 'Manage User Role & Assignment'}
              </h2>
              <p className="text-xs text-slate-400">
                Assign platform RBAC scope, organization tenancy, and statutory account status.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  required
                  value={editingUser.fullName}
                  onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Platform Role</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="individual">individual (B2C Candidate)</option>
                  <option value="institution_admin">institution_admin (B2B HR/Univ)</option>
                  <option value="government_analyst">government_analyst (B2G Ministry)</option>
                  <option value="platform_superadmin">platform_superadmin (Governance)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Organization Tenant</label>
                <select
                  value={editingUser.organizationId || ''}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, organizationId: e.target.value || null })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="">Independent (No Org)</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.type})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Country</label>
                <input
                  type="text"
                  value={editingUser.country}
                  onChange={(e) => setEditingUser({ ...editingUser, country: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Account Status</label>
                <select
                  value={editingUser.accountStatus}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      accountStatus: e.target.value as 'active' | 'suspended' | 'erased',
                      consentAccepted: e.target.value === 'active',
                    })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="active">Active (Authorized)</option>
                  <option value="suspended">Suspended (Access Revoked)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
              >
                {isSaving ? 'Saving...' : isNewUser ? 'Provision Account' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Users & Role Access Control</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Provision accounts, assign platform roles, map tenant organizations, and execute POPIA erasure requests.
          </p>
        </div>

        <button
          onClick={openNewUserForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Provision User Account</span>
        </button>
      </div>

      {/* Role Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Roles' },
              { id: 'individual', label: 'Candidate (B2C)' },
              { id: 'institution_admin', label: 'Institutional (B2B)' },
              { id: 'government_analyst', label: 'Government (B2G)' },
              { id: 'platform_superadmin', label: 'Superadmin' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors tabular-nums ${
                roleFilter === tab.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/60'
              }`}
            >
              {tab.label} ({roleCounts[tab.id]})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, country, org..."
            className="w-full bg-slate-950 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="text-slate-400 bg-slate-950/50">
                <th className="py-3.5 px-4 font-medium">User / Identity</th>
                <th className="py-3.5 px-4 font-medium">Assigned Role</th>
                <th className="py-3.5 px-4 font-medium">Organization Tenant</th>
                <th className="py-3.5 px-4 font-medium">Jurisdiction</th>
                <th className="py-3.5 px-4 font-medium">Consent / Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const roleMeta = ROLE_LABELS[user.role] || ROLE_LABELS.individual;
                const isErased = user.accountStatus === 'erased';
                const cellPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={user.id} className="hover:bg-slate-850/40 transition-colors">
                    <td className={`${cellPad} px-4`}>
                      <div className="font-semibold text-white">{user.fullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{user.email}</div>
                    </td>
                    <td className={`${cellPad} px-4`}>
                      <span className={`font-mono font-semibold text-[11px] ${roleMeta.color}`}>
                        {roleMeta.label}
                      </span>
                    </td>
                    <td className={`${cellPad} px-4 text-slate-300`}>
                      {user.organizationName || <span className="text-slate-500">Independent</span>}
                    </td>
                    <td className={`${cellPad} px-4 text-slate-300`}>
                      {user.country}, {user.city}
                    </td>
                    <td className={`${cellPad} px-4`}>
                      {isErased ? (
                        <span className="text-rose-400 font-mono text-[11px]">POPIA Purged</span>
                      ) : user.accountStatus === 'suspended' ? (
                        <span className="text-amber-400 font-mono text-[11px]">Suspended</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      )}
                    </td>
                    <td className={`${cellPad} px-4 text-right`}>
                      <div className="inline-flex items-center gap-1.5">
                        {!isErased && user.role !== 'platform_superadmin' && (
                          <button
                            onClick={() => onInspectRoleWorkspace(user.role, user)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-teal-400 hover:bg-slate-950 transition-colors"
                            title={`Inspect ${user.role} flow`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditUserForm(user)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-950 transition-colors"
                          title="Edit user role & tenant"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {!isErased && user.role !== 'platform_superadmin' && (
                          confirmEraseId === user.id ? (
                            <button
                              onClick={async () => {
                                await onEraseUser(user.id);
                                setConfirmEraseId(null);
                              }}
                              className="px-2 py-1 rounded bg-rose-500 text-white text-[10px] font-semibold"
                            >
                              Confirm Purge
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmEraseId(user.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-950 transition-colors"
                              title="POPIA Right-to-Erasure"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    {users.length === 0
                      ? 'No registered users yet. Real candidate, institutional, and government accounts will appear here automatically upon signup.'
                      : 'No matching accounts found for the selected role filter.'}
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
