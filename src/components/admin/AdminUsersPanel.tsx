/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin Users & Role-Based Access Control (RBAC) Manager
 */

import React, { useState } from 'react';
import { useI18n } from '../../services/i18nContext';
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

const ROLE_COLORS: Record<UserRole, string> = {
  individual: 'text-teal-400',
  institution_admin: 'text-cyan-400',
  government_analyst: 'text-emerald-400',
  platform_superadmin: 'text-amber-400',
};

export const AdminUsersPanel: React.FC<AdminUsersPanelProps> = ({
  users,
  organizations,
  onSaveUser,
  onEraseUser,
  onInspectRoleWorkspace,
  compactTables = false,
}) => {
  const { tr } = useI18n();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmEraseId, setConfirmEraseId] = useState<string | null>(null);

  const roleLabels: Record<UserRole, string> = {
    individual: tr('Individual (B2C)', 'Individuel (B2C)', 'Individual (B2C)'),
    institution_admin: tr('Institution Admin (B2B)', 'Admin institution (B2B)', 'Admin instituição (B2B)'),
    government_analyst: tr('Government Analyst (B2G)', 'Analyste gouvernemental (B2G)', 'Analista governamental (B2G)'),
    platform_superadmin: tr('Platform Superadmin', 'Superadmin plateforme', 'Superadmin da plataforma'),
  };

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
          <span>{tr('Back to Users & Roles', 'Retour aux utilisateurs et rôles', 'Voltar para usuários e funções')}</span>
        </button>

        <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-400" />
            <div>
              <h2 className="text-lg font-bold text-white">
                {isNewUser
                  ? tr('Provision New User Account', 'Créer un compte utilisateur', 'Criar nova conta de usuário')
                  : tr('Manage User Role & Assignment', 'Gérer le rôle et l’affectation', 'Gerenciar função e atribuição')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr(
                  'Assign platform RBAC scope, organization tenancy, and statutory account status.',
                  'Attribuez la portée RBAC, l’organisation rattachée et le statut réglementaire du compte.',
                  'Atribua o escopo RBAC, a organização vinculada e o status regulatório da conta.'
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Full Legal Name', 'Nom légal complet', 'Nome legal completo')}
                </label>
                <input
                  type="text"
                  required
                  value={editingUser.fullName}
                  onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Email Address', 'Adresse e-mail', 'Endereço de e-mail')}
                </label>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Platform Role', 'Rôle plateforme', 'Função na plataforma')}
                </label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="individual">{tr('individual (B2C Candidate)', 'individual (Candidat B2C)', 'individual (Candidato B2C)')}</option>
                  <option value="institution_admin">{tr('institution_admin (B2B HR/Univ)', 'institution_admin (RH/Univ B2B)', 'institution_admin (RH/Univ B2B)')}</option>
                  <option value="government_analyst">{tr('government_analyst (B2G Ministry)', 'government_analyst (Ministère B2G)', 'government_analyst (Ministério B2G)')}</option>
                  <option value="platform_superadmin">{tr('platform_superadmin (Governance)', 'platform_superadmin (Gouvernance)', 'platform_superadmin (Governança)')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Organization Tenant', 'Organisation rattachée', 'Organização vinculada')}
                </label>
                <select
                  value={editingUser.organizationId || ''}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, organizationId: e.target.value || null })
                  }
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                >
                  <option value="">{tr('Independent (No Org)', 'Indépendant (Aucune org.)', 'Independente (Sem org.)')}</option>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Country', 'Pays', 'País')}
                </label>
                <input
                  type="text"
                  value={editingUser.country}
                  onChange={(e) => setEditingUser({ ...editingUser, country: e.target.value })}
                  className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {tr('Account Status', 'Statut du compte', 'Status da conta')}
                </label>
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
                  <option value="active">{tr('Active (Authorized)', 'Actif (Autorisé)', 'Ativo (Autorizado)')}</option>
                  <option value="suspended">{tr('Suspended (Access Revoked)', 'Suspendu (Accès révoqué)', 'Suspenso (Acesso revogado)')}</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                {tr('Cancel', 'Annuler', 'Cancelar')}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
              >
                {isSaving
                  ? tr('Saving...', 'Enregistrement...', 'Salvando...')
                  : isNewUser
                  ? tr('Provision Account', 'Créer le compte', 'Criar conta')
                  : tr('Save Changes', 'Enregistrer', 'Salvar alterações')}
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
          <h2 className="text-lg font-bold text-white tracking-tight">
            {tr('Users & Role Access Control', 'Utilisateurs et contrôle d’accès (RBAC)', 'Usuários e controle de acesso (RBAC)')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr(
              'Provision accounts, assign platform roles, map tenant organizations, and execute POPIA erasure requests.',
              'Créez des comptes, attribuez les rôles, associez les organisations et exécutez les demandes d’effacement POPIA.',
              'Crie contas, atribua funções na plataforma, vincule organizações e execute solicitações de exclusão POPIA.'
            )}
          </p>
        </div>

        <button
          onClick={openNewUserForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{tr('Provision User Account', 'Créer un utilisateur', 'Criar conta de usuário')}</span>
        </button>
      </div>

      {/* Role Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: tr('All Roles', 'Tous les rôles', 'Todas as funções') },
              { id: 'individual', label: tr('Candidate (B2C)', 'Candidat (B2C)', 'Candidato (B2C)') },
              { id: 'institution_admin', label: tr('Institutional (B2B)', 'Institutionnel (B2B)', 'Institucional (B2B)') },
              { id: 'government_analyst', label: tr('Government (B2G)', 'Gouvernement (B2G)', 'Governo (B2G)') },
              { id: 'platform_superadmin', label: tr('Superadmin', 'Superadmin', 'Superadmin') },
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
            placeholder={tr('Search name, email, country, org...', 'Rechercher nom, e-mail, pays, org...', 'Buscar nome, e-mail, país, org...')}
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
                <th className="py-3.5 px-4 font-medium">{tr('User / Identity', 'Utilisateur / Identité', 'Usuário / Identidade')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Assigned Role', 'Rôle attribué', 'Função atribuída')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Organization Tenant', 'Organisation', 'Organização')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Jurisdiction', 'Juridiction', 'Jurisdição')}</th>
                <th className="py-3.5 px-4 font-medium">{tr('Consent / Status', 'Consentement / Statut', 'Consentimento / Status')}</th>
                <th className="py-3.5 px-4 font-medium text-right">{tr('Actions', 'Actions', 'Ações')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const roleLabel = roleLabels[user.role] || roleLabels.individual;
                const roleColor = ROLE_COLORS[user.role] || ROLE_COLORS.individual;
                const isErased = user.accountStatus === 'erased';
                const cellPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={user.id} className="hover:bg-slate-850/40 transition-colors">
                    <td className={`${cellPad} px-4`}>
                      <div className="font-semibold text-white">{user.fullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{user.email}</div>
                    </td>
                    <td className={`${cellPad} px-4`}>
                      <span className={`font-mono font-semibold text-[11px] ${roleColor}`}>
                        {roleLabel}
                      </span>
                    </td>
                    <td className={`${cellPad} px-4 text-slate-300`}>
                      {user.organizationName || <span className="text-slate-500">{tr('Independent', 'Indépendant', 'Independente')}</span>}
                    </td>
                    <td className={`${cellPad} px-4 text-slate-300`}>
                      {user.country}, {user.city}
                    </td>
                    <td className={`${cellPad} px-4`}>
                      {isErased ? (
                        <span className="text-rose-400 font-mono text-[11px]">{tr('POPIA Purged', 'Effacé POPIA', 'Excluído POPIA')}</span>
                      ) : user.accountStatus === 'suspended' ? (
                        <span className="text-amber-400 font-mono text-[11px]">{tr('Suspended', 'Suspendu', 'Suspenso')}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{tr('Active', 'Actif', 'Ativo')}</span>
                        </span>
                      )}
                    </td>
                    <td className={`${cellPad} px-4 text-right`}>
                      <div className="inline-flex items-center gap-1.5">
                        {!isErased && user.role !== 'platform_superadmin' && (
                          <button
                            onClick={() => onInspectRoleWorkspace(user.role, user)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-teal-400 hover:bg-slate-950 transition-colors"
                            title={tr(`Inspect ${user.role} flow`, `Inspecter l’espace ${user.role}`, `Inspecionar fluxo ${user.role}`)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditUserForm(user)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-950 transition-colors"
                          title={tr('Edit user role & tenant', 'Modifier le rôle et l’organisation', 'Editar função e organização')}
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
                              {tr('Confirm Purge', 'Confirmer l’effacement', 'Confirmar exclusão')}
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmEraseId(user.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-950 transition-colors"
                              title={tr('POPIA Right-to-Erasure', 'Droit à l’effacement POPIA', 'Direito à exclusão POPIA')}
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
                      ? tr(
                          'No registered users yet. Real candidate, institutional, and government accounts will appear here automatically upon signup.',
                          'Aucun utilisateur enregistré pour le moment. Les comptes candidats, institutionnels et gouvernementaux apparaîtront ici automatiquement après inscription.',
                          'Nenhum usuário cadastrado ainda. Contas reais de candidatos, instituições e governo aparecerão aqui automaticamente após o cadastro.'
                        )
                      : tr(
                          'No matching accounts found for the selected role filter.',
                          'Aucun compte ne correspond au filtre de rôle sélectionné.',
                          'Nenhuma conta correspondente encontrada para o filtro selecionado.'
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
