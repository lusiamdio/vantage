/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage User Account, Localization & Data Controls Settings Webpage
 * All changes made on this page apply immediately across the entire platform.
 */

import React, { useState } from 'react';
import {
  UserProfile,
  UserRole,
  UserPlatformSettings,
  PreferredCurrency,
  AssessmentResultRecord,
} from '../../types';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';
import { exportPlatformUserDossier } from '../../services/supabase';

interface SettingsPageProps {
  userProfile: UserProfile | null;
  activeRole: UserRole;
  settings: UserPlatformSettings;
  assessmentResults: AssessmentResultRecord | null;
  onUpdateSettings: (patch: Partial<UserPlatformSettings>) => Promise<void> | void;
  onBack: () => void;
  onEditProfile: () => void;
  onOpenSecurityAudit: () => void;
  onRequestErasure: () => Promise<void> | void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  userProfile,
  activeRole,
  settings,
  assessmentResults,
  onUpdateSettings,
  onBack,
  onEditProfile,
  onOpenSecurityAudit,
  onRequestErasure,
}) => {
  const { tr } = useI18n();
  const [exportSuccess, setExportSuccess] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [confirmingErasure, setConfirmingErasure] = useState(false);

  const NORM_GROUP_OPTIONS = [
    { id: 'norm_tertiary_all', label: tr('Tertiary Graduate Reference Norm', 'Norme de référence des diplômés du supérieur', 'Norma de Referência de Licenciados do Superior') },
    { id: 'norm_tvet_applied', label: tr('Technical & TVET Applied Vocational Norm', 'Norme professionnelle technique & EFTP', 'Norma Vocacional Técnica e EFTP Aplicada') },
    { id: 'norm_stem_honors', label: tr('STEM Honors & Advanced Computing Norm', 'Norme STEM avancée & informatique', 'Norma STEM Avançada e Computação') },
    { id: 'norm_executive_leadership', label: tr('Executive & Institutional Leadership Norm', 'Norme de leadership exécutif & institutionnel', 'Norma de Liderança Executiva e Institucional') },
    { id: 'norm_secondary', label: tr('Senior Secondary & Pre-University Youth (16–19)', 'Jeunes du secondaire & pré-universitaires (16–19)', 'Ensino Secundário e Pré-Universitário (16–19)') },
    { id: 'norm_public_sector', label: tr('Public Administration & Policy Professionals', 'Professionnels de l’administration & politiques publiques', 'Profissionais da Administração e Políticas Públicas') },
  ];

  const applySetting = async (patch: Partial<UserPlatformSettings>, feedback: string) => {
    await onUpdateSettings(patch);
    setSavedBanner(`${feedback} · ${tr('Applied across platform', 'Appliqué sur toute la plateforme', 'Aplicado em toda a plataforma')}`);
    setTimeout(() => {
      setSavedBanner((prev) => (prev?.startsWith(feedback) ? null : prev));
    }, 3500);
  };

  const handleExportJson = async () => {
    const serverExport = await exportPlatformUserDossier();
    const exportPayload = serverExport || {
      candidateProfile: userProfile,
      role: activeRole,
      platformSettings: settings,
      assessmentSummary: assessmentResults
        ? {
            id: assessmentResults.id,
            completedAt: assessmentResults.completedAt,
            hollandCode: assessmentResults.riasec.hollandCode,
            cognitivePercentile: assessmentResults.cognitive.overallPercentile,
          }
        : null,
      dataPrivacyCompliance: ['POPIA Act 4 2013', 'NDPA 2023', 'Kenya DPA 2019', 'GDPR Article 20'],
      exportTimestamp: new Date().toISOString(),
      system: 'Vantage Career Intelligence Platform',
    };

    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(exportPayload, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `vantage_dossier_${userProfile?.id || 'candidate'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 text-left">
      {/* Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/70 p-6 sm:p-8 rounded-2xl">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
            <button
              type="button"
              onClick={onBack}
              className="text-teal-400 hover:text-teal-300 font-semibold transition-colors"
            >
              {tr('← Back', '← Retour', '← Voltar')}
            </button>
            <span aria-hidden="true">/</span>
            <span>{tr('Account Governance & Preferences', 'Gouvernance du compte & préférences', 'Governação da Conta e Preferências')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tr('Platform Settings & Data Controls', 'Paramètres de la plateforme & contrôle des données', 'Definições da Plataforma e Controlo de Dados')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            {tr(
              'Every preference configured here takes effect immediately across navigation, pricing currency, norm calibration curves, predictive forecasts, and data tables.',
              'Chaque préférence configurée ici s’applique immédiatement à la navigation, aux devises, aux courbes normatives, aux prévisions et aux tableaux.',
              'Cada preferência configurada aqui entra em vigor de imediato na navegação, moedas, curvas normativas, previsões e tabelas de dados.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onEditProfile}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors whitespace-nowrap"
          >
            {tr('Edit Profile', 'Modifier le profil', 'Editar Perfil')}
          </button>
          <button
            type="button"
            onClick={onOpenSecurityAudit}
            className="px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
          >
            {tr('Security Audit Console →', 'Console d’audit sécurité →', 'Consola de Auditoria de Segurança →')}
          </button>
        </div>
      </div>

      {/* Live Applied Toast Banner */}
      {savedBanner && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-teal-950/60 text-teal-200 text-xs font-medium flex items-center justify-between"
        >
          <span>{savedBanner}</span>
          <span className="font-mono text-teal-400">{tr('SYNCED', 'SYNCHRONISÉ', 'SINCRONIZADO')}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Account Overview & Localization Defaults */}
        <div className="lg:col-span-5 space-y-6">
          {/* Authenticated Profile Summary */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 uppercase font-bold">
                {tr('Authenticated Profile', 'Profil authentifié', 'Perfil Autenticado')}
              </span>
              <button
                type="button"
                onClick={onEditProfile}
                className="text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
              >
                {tr('Edit Profile →', 'Modifier le profil →', 'Editar Perfil →')}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-950/70 p-4 rounded-xl">
              <div>
                <span className="text-slate-500 block">{tr('Name', 'Nom', 'Nome')}</span>
                <strong className="text-white text-sm">
                  {userProfile?.fullName || tr('Guest Session', 'Session invité', 'Sessão de Convidado')}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">{tr('Email Address', 'Adresse e-mail', 'Endereço de E-mail')}</span>
                <span className="text-slate-300 font-mono break-all">
                  {userProfile?.email || tr('No email on file', 'Aucun e-mail enregistré', 'Sem e-mail registado')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{tr('Current Jurisdiction', 'Juridiction actuelle', 'Jurisdição Atual')}</span>
                <span className="text-slate-300">
                  {[userProfile?.country, userProfile?.city].filter(Boolean).join(', ') || tr('Unspecified', 'Non précisée', 'Não especificada')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{tr('Authorization Level', 'Niveau d’autorisation', 'Nível de Autorização')}</span>
                <span className="text-teal-400 font-semibold uppercase font-mono">{activeRole}</span>
              </div>
            </div>
          </div>

          {/* Language, Currency & Norm Calibration */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <span className="text-xs font-mono text-teal-400 uppercase font-bold block">
              {tr('Regional Localization & Calibration', 'Localisation régionale & calibrage', 'Localização Regional e Calibração')}
            </span>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Platform Display Language', 'Langue d’affichage de la plateforme', 'Idioma de Exibição da Plataforma')}
              </label>
              <select
                value={settings.language}
                onChange={(e) =>
                  applySetting(
                    { language: e.target.value as SupportedLanguage },
                    tr(
                      `Language switched to ${e.target.value.toUpperCase()}`,
                      `Langue changée en ${e.target.value.toUpperCase()}`,
                      `Idioma alterado para ${e.target.value.toUpperCase()}`
                    )
                  )
                }
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                {SUPPORTED_LANGUAGES.filter(
                  (lang) => lang.code === 'en' || lang.code === 'fr' || lang.code === 'pt'
                ).map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.name}) — {lang.region}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Default Compensation & Pricing Currency', 'Devise par défaut des salaires & tarifs', 'Moeda Predefinida de Salários e Planos')}
              </label>
              <div className="grid grid-cols-4 gap-2 p-1 bg-slate-950 rounded-xl">
                {(['USD', 'ZAR', 'KES', 'NGN'] as PreferredCurrency[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() =>
                      applySetting(
                        { preferredCurrency: cur },
                        tr(`Currency set to ${cur}`, `Devise définie sur ${cur}`, `Moeda definida para ${cur}`)
                      )
                    }
                    className={`py-2 text-xs font-mono font-bold rounded-lg transition-colors ${
                      settings.preferredCurrency === cur
                        ? 'bg-teal-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Default Psychometric Norm Reference Cohort', 'Cohorte normative psychométrique par défaut', 'Coorte Normativa Psicométrica Predefinida')}
              </label>
              <select
                value={settings.defaultNormGroupId}
                onChange={(e) =>
                  applySetting(
                    { defaultNormGroupId: e.target.value },
                    tr('Default normative cohort updated', 'Cohorte normative par défaut mise à jour', 'Coorte normativa predefinida atualizada')
                  )
                }
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                {NORM_GROUP_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right Column: Feature Controls, Telemetry & Statutory Sovereignty */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-mono text-slate-400 uppercase font-bold block">
              {tr('Platform Workspace & Telemetry Controls', 'Contrôles de l’espace de travail & télémétrie', 'Controlos do Espaço de Trabalho e Telemetria')}
            </span>

            <div className="space-y-3 text-xs">
              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    {tr('Longitudinal Career & Educational Success Forecasts', 'Prévisions longitudinales de réussite académique & professionnelle', 'Previsões Longitudinais de Sucesso Académico e Profissional')}
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    {tr(
                      'Display Inherent Potential Quotient (IPQ), mastery horizon estimates, and 5-year ascent trajectories across dashboards and reports.',
                      'Afficher le Quotient de Potentiel Inhérent (IPQ), les délais de maîtrise et les trajectoires à 5 ans dans les tableaux et rapports.',
                      'Apresentar o Quociente de Potencial Inerente (IPQ), horizontes de domínio e trajetórias de 5 anos nos painéis e relatórios.'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showPredictiveForecasts}
                  onChange={(e) =>
                    applySetting(
                      { showPredictiveForecasts: e.target.checked },
                      e.target.checked
                        ? tr('Predictive trajectory panels enabled', 'Panneaux de trajectoire activés', 'Painéis de trajetória ativados')
                        : tr('Predictive trajectory panels hidden', 'Panneaux de trajectoire masqués', 'Painéis de trajetória ocultados')
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    {tr('Compact High-Density Data Tables', 'Tableaux de données haute densité', 'Tabelas de Dados de Alta Densidade')}
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    {tr(
                      'Use tighter vertical row density in psychometric personality breakdowns and enterprise analytics tables.',
                      'Utiliser un espacement vertical réduit dans les tableaux de personnalité et d’analytique entreprise.',
                      'Utilizar menor densidade vertical nas tabelas de personalidade e analítica institucional.'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.compactTables}
                  onChange={(e) =>
                    applySetting(
                      { compactTables: e.target.checked },
                      e.target.checked
                        ? tr('Compact table density active', 'Densité compacte activée', 'Densidade compacta ativa')
                        : tr('Standard table density active', 'Densité standard activée', 'Densidade padrão ativa')
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    {tr('Career Milestones & Labor Alerts', 'Jalons de carrière & alertes marché', 'Marcos de Carreira e Alertas de Mercado')}
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    {tr(
                      'Receive alerts when emerging high-demand occupations matching your Holland RIASEC code are published.',
                      'Recevez des alertes lorsque de nouveaux métiers très demandés correspondant à votre code RIASEC sont publiés.',
                      'Receba alertas quando forem publicadas novas ocupações de elevada procura compatíveis com o seu código RIASEC.'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailAlerts}
                  onChange={(e) =>
                    applySetting(
                      { emailAlerts: e.target.checked },
                      e.target.checked
                        ? tr('Occupational alerts enabled', 'Alertes métiers activées', 'Alertas ocupacionais ativados')
                        : tr('Occupational alerts paused', 'Alertes métiers en pause', 'Alertas ocupacionais pausados')
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    {tr('Macro Economic Telemetry Sync', 'Synchronisation télémétrique macroéconomique', 'Sincronização de Telemetria Macroeconómica')}
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    {tr(
                      'Allow anonymous vocational trends to inform regional TVET and university curriculum planning.',
                      'Autoriser l’utilisation anonyme des tendances professionnelles pour orienter les programmes EFTP et universitaires.',
                      'Permitir que tendências vocacionais anónimas orientem o planeamento curricular regional de EFTP e ensino superior.'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.careerTelemetrics}
                  onChange={(e) =>
                    applySetting(
                      { careerTelemetrics: e.target.checked },
                      e.target.checked
                        ? tr('Macro telemetry sync enabled', 'Télémétrie macro activée', 'Telemetria macro ativada')
                        : tr('Macro telemetry sync disabled', 'Télémétrie macro désactivée', 'Telemetria macro desativada')
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    {tr('Differential Item Functioning (DIF) Anonymized Research', 'Recherche anonymisée sur le fonctionnement différentiel (DIF)', 'Investigação Anonimizada de Funcionamento Diferencial (DIF)')}
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    {tr(
                      'Allow cryptographically hashed response latencies to calibrate cross-cultural measurement invariance.',
                      'Autoriser l’usage de latences de réponse hachées pour calibrer l’invariance de mesure interculturelle.',
                      'Permitir que latências de resposta com hash criptográfico calibrem a invariância de medição intercultural.'
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.researchAnonymization}
                  onChange={(e) =>
                    applySetting(
                      { researchAnonymization: e.target.checked },
                      e.target.checked
                        ? tr('DIF research contribution enabled', 'Contribution recherche DIF activée', 'Contribuição para investigação DIF ativada')
                        : tr('DIF research opt-out saved', 'Retrait recherche DIF enregistré', 'Exclusão da investigação DIF guardada')
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>
            </div>
          </div>

          {/* Statutory Data Sovereignty */}
          <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-4">
            <div>
              <span className="text-xs font-mono text-teal-400 uppercase font-bold block mb-1">
                {tr('Data Sovereignty (POPIA / NDPA / GDPR)', 'Souveraineté des données (POPIA / NDPA / RGPD)', 'Soberania de Dados (POPIA / NDPA / RGPD)')}
              </span>
              <p className="text-xs text-slate-300">
                {tr(
                  'Download your complete profile, settings, and assessment dossier or trigger statutory right-to-erasure workflows.',
                  'Téléchargez l’intégralité de votre profil, paramètres et dossier d’évaluation ou déclenchez le droit à l’effacement.',
                  'Transfira o seu perfil completo, definições e dossiê de avaliação ou acione o direito legal ao apagamento.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>{tr('Download JSON Dossier', 'Télécharger le dossier JSON', 'Transferir Dossiê JSON')}</span>
                {exportSuccess && <span className="text-teal-400">{tr('✓ Downloaded', '✓ Téléchargé', '✓ Transferido')}</span>}
              </button>

              <button
                type="button"
                onClick={onOpenSecurityAudit}
                className="px-4 py-2.5 text-xs font-semibold text-teal-300 hover:text-white bg-teal-950/50 hover:bg-teal-950/80 rounded-xl transition-colors"
              >
                {tr('Cryptographic & Security Audit', 'Audit cryptographique & sécurité', 'Auditoria Criptográfica e de Segurança')}
              </button>

              {settings.erasureRequestedAt ? (
                <span className="text-xs text-rose-400 font-mono">
                  {tr(
                    `Right-to-erasure active (Logged ${new Date(settings.erasureRequestedAt).toLocaleDateString()})`,
                    `Droit à l’effacement actif (Enregistré le ${new Date(settings.erasureRequestedAt).toLocaleDateString()})`,
                    `Direito ao apagamento ativo (Registado em ${new Date(settings.erasureRequestedAt).toLocaleDateString()})`
                  )}
                </span>
              ) : confirmingErasure ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await onRequestErasure();
                      setConfirmingErasure(false);
                    }}
                    className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-colors"
                  >
                    {tr('Confirm Statutory Purge', 'Confirmer la suppression légale', 'Confirmar Eliminação Legal')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingErasure(false)}
                    className="px-3 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    {tr('Cancel', 'Annuler', 'Cancelar')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingErasure(true)}
                  className="px-4 py-2.5 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/30 hover:bg-rose-950/50 rounded-xl transition-colors"
                >
                  {tr('Request Right-to-Erasure', 'Demander l’effacement des données', 'Solicitar Direito ao Apagamento')}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors"
            >
              {tr('Done & Return', 'Terminer & retourner', 'Concluir e Voltar')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
