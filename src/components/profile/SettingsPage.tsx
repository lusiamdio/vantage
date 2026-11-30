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

const NORM_GROUP_OPTIONS = [
  { id: 'norm_tertiary_all', label: 'Tertiary Graduate Reference Norm' },
  { id: 'norm_tvet_applied', label: 'Technical & TVET Applied Vocational Norm' },
  { id: 'norm_stem_honors', label: 'STEM Honors & Advanced Computing Norm' },
  { id: 'norm_executive_leadership', label: 'Executive & Institutional Leadership Norm' },
  { id: 'norm_secondary', label: 'Senior Secondary & Pre-University Youth (16–19)' },
  { id: 'norm_public_sector', label: 'Public Administration & Policy Professionals' },
];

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
  const [exportSuccess, setExportSuccess] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [confirmingErasure, setConfirmingErasure] = useState(false);

  const applySetting = async (patch: Partial<UserPlatformSettings>, feedback: string) => {
    await onUpdateSettings(patch);
    setSavedBanner(`${feedback} · Applied across platform`);
    setTimeout(() => {
      setSavedBanner((prev) => (prev?.startsWith(feedback) ? null : prev));
    }, 3500);
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(
        JSON.stringify(
          {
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
          },
          null,
          2
        )
      );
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
              ← Back
            </button>
            <span aria-hidden="true">/</span>
            <span>Account Governance &amp; Preferences</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Platform Settings &amp; Data Controls
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Every preference configured here takes effect immediately across navigation, pricing currency, norm calibration curves, predictive forecasts, and data tables.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onEditProfile}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors whitespace-nowrap"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={onOpenSecurityAudit}
            className="px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
          >
            Security Audit Console →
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
          <span className="font-mono text-teal-400">SYNCED</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Account Overview & Localization Defaults */}
        <div className="lg:col-span-5 space-y-6">
          {/* Authenticated Profile Summary */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 uppercase font-bold">
                Authenticated Profile
              </span>
              <button
                type="button"
                onClick={onEditProfile}
                className="text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors"
              >
                Edit Profile →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-950/70 p-4 rounded-xl">
              <div>
                <span className="text-slate-500 block">Name</span>
                <strong className="text-white text-sm">
                  {userProfile?.fullName || 'Guest Session'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Email Address</span>
                <span className="text-slate-300 font-mono break-all">
                  {userProfile?.email || 'No email on file'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Current Jurisdiction</span>
                <span className="text-slate-300">
                  {[userProfile?.country, userProfile?.city].filter(Boolean).join(', ') || 'Unspecified'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Authorization Level</span>
                <span className="text-teal-400 font-semibold uppercase font-mono">{activeRole}</span>
              </div>
            </div>
          </div>

          {/* Language, Currency & Norm Calibration */}
          <div className="bg-slate-900 rounded-2xl p-6 space-y-5">
            <span className="text-xs font-mono text-teal-400 uppercase font-bold block">
              Regional Localization &amp; Calibration
            </span>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Platform Display Language
              </label>
              <select
                value={settings.language}
                onChange={(e) =>
                  applySetting(
                    { language: e.target.value as SupportedLanguage },
                    `Language switched to ${e.target.value.toUpperCase()}`
                  )
                }
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.name}) — {lang.region}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Default Compensation &amp; Pricing Currency
              </label>
              <div className="grid grid-cols-4 gap-2 p-1 bg-slate-950 rounded-xl">
                {(['USD', 'ZAR', 'KES', 'NGN'] as PreferredCurrency[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() =>
                      applySetting({ preferredCurrency: cur }, `Currency set to ${cur}`)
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
                Default Psychometric Norm Reference Cohort
              </label>
              <select
                value={settings.defaultNormGroupId}
                onChange={(e) =>
                  applySetting(
                    { defaultNormGroupId: e.target.value },
                    'Default normative cohort updated'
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
              Platform Workspace &amp; Telemetry Controls
            </span>

            <div className="space-y-3 text-xs">
              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    Longitudinal Career &amp; Educational Success Forecasts
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    Display Inherent Potential Quotient (IPQ), mastery horizon estimates, and 5-year ascent trajectories across dashboards and reports.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showPredictiveForecasts}
                  onChange={(e) =>
                    applySetting(
                      { showPredictiveForecasts: e.target.checked },
                      e.target.checked
                        ? 'Predictive trajectory panels enabled'
                        : 'Predictive trajectory panels hidden'
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">Compact High-Density Data Tables</strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    Use tighter vertical row density in psychometric personality breakdowns and enterprise analytics tables.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.compactTables}
                  onChange={(e) =>
                    applySetting(
                      { compactTables: e.target.checked },
                      e.target.checked ? 'Compact table density active' : 'Standard table density active'
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">Career Milestones &amp; Labor Alerts</strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    Receive alerts when emerging high-demand occupations matching your Holland RIASEC code are published.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailAlerts}
                  onChange={(e) =>
                    applySetting(
                      { emailAlerts: e.target.checked },
                      e.target.checked ? 'Occupational alerts enabled' : 'Occupational alerts paused'
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">Macro Economic Telemetry Sync</strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    Allow anonymous vocational trends to inform regional TVET and university curriculum planning.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.careerTelemetrics}
                  onChange={(e) =>
                    applySetting(
                      { careerTelemetrics: e.target.checked },
                      e.target.checked ? 'Macro telemetry sync enabled' : 'Macro telemetry sync disabled'
                    )
                  }
                  className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400"
                />
              </label>

              <label className="flex items-start justify-between gap-4 p-4 bg-slate-950/60 rounded-xl cursor-pointer hover:bg-slate-950 transition-colors">
                <div>
                  <strong className="text-white block">
                    Differential Item Functioning (DIF) Anonymized Research
                  </strong>
                  <span className="text-slate-400 text-[11px] leading-relaxed">
                    Allow cryptographically hashed response latencies to calibrate cross-cultural measurement invariance.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.researchAnonymization}
                  onChange={(e) =>
                    applySetting(
                      { researchAnonymization: e.target.checked },
                      e.target.checked ? 'DIF research contribution enabled' : 'DIF research opt-out saved'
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
                Data Sovereignty (POPIA / NDPA / GDPR)
              </span>
              <p className="text-xs text-slate-300">
                Download your complete profile, settings, and assessment dossier or trigger statutory right-to-erasure workflows.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors flex items-center gap-2"
              >
                <span>Download JSON Dossier</span>
                {exportSuccess && <span className="text-teal-400">✓ Downloaded</span>}
              </button>

              <button
                type="button"
                onClick={onOpenSecurityAudit}
                className="px-4 py-2.5 text-xs font-semibold text-teal-300 hover:text-white bg-teal-950/50 hover:bg-teal-950/80 rounded-xl transition-colors"
              >
                Cryptographic &amp; Security Audit
              </button>

              {settings.erasureRequestedAt ? (
                <span className="text-xs text-rose-400 font-mono">
                  Right-to-erasure active (Logged {new Date(settings.erasureRequestedAt).toLocaleDateString()})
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
                    Confirm Statutory Purge
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingErasure(false)}
                    className="px-3 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingErasure(true)}
                  className="px-4 py-2.5 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/30 hover:bg-rose-950/50 rounded-xl transition-colors"
                >
                  Request Right-to-Erasure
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
              Done &amp; Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
