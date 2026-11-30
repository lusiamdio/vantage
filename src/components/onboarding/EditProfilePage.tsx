/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Candidate & User Calibration Profile Webpage
 * Dedicated full webpage whose updates propagate live across the entire platform.
 */

import React, { useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../../types';
import { extractSkillsFromDocumentText } from '../../services/recommendationEngine';

interface EditProfilePageProps {
  initialProfile: UserProfile | null;
  activeRole: UserRole;
  onSaveProfile: (profile: UserProfile) => Promise<void> | void;
  onBack: () => void;
  onOpenSettings: () => void;
  onViewDossier: () => void;
}

const INDUSTRIES_LIST = [
  'Technology & Cloud Infrastructure',
  'Financial Technology & Digital Banking',
  'Clean Energy & Infrastructure',
  'Agriculture, Climate Tech & Food Systems',
  'Public Health & Health Informatics',
  'Trade, Supply Chain & FMCG Logistics',
  'Creative Arts & Digital Media',
  'Public Administration & Governance',
];

const LANGUAGE_OPTIONS = ['English', 'Français', 'Kiswahili', 'Português', 'العربية'];

export const EditProfilePage: React.FC<EditProfilePageProps> = ({
  initialProfile,
  activeRole,
  onSaveProfile,
  onBack,
  onOpenSettings,
  onViewDossier,
}) => {
  const [fullName, setFullName] = useState(initialProfile?.fullName || '');
  const [email, setEmail] = useState(initialProfile?.email || '');
  const [country, setCountry] = useState(initialProfile?.country || '');
  const [city, setCity] = useState(initialProfile?.city || '');
  const [ageBand, setAgeBand] = useState<UserProfile['ageBand']>(
    initialProfile?.ageBand || '19-24 (University/Grad)'
  );
  const [currentStatus, setCurrentStatus] = useState<UserProfile['currentStatus']>(
    initialProfile?.currentStatus || 'University Student'
  );
  const [educationalBackground, setEducationalBackground] = useState(
    initialProfile?.educationalBackground || ''
  );
  const [organizationId, setOrganizationId] = useState(initialProfile?.organizationId || '');
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(
    initialProfile?.targetIndustries || []
  );
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(
    initialProfile?.preferredLanguages && initialProfile.preferredLanguages.length > 0
      ? initialProfile.preferredLanguages
      : ['English']
  );
  const [extractedSkills, setExtractedSkills] = useState<string[]>(
    initialProfile?.extractedSkills || []
  );
  const [cvText, setCvText] = useState('');
  const [manualSkillInput, setManualSkillInput] = useState('');
  const [extractingSkills, setExtractingSkills] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(initialProfile?.consentAccepted ?? true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setFullName(initialProfile?.fullName || '');
    setEmail(initialProfile?.email || '');
    setCountry(initialProfile?.country || '');
    setCity(initialProfile?.city || '');
    setAgeBand(initialProfile?.ageBand || '19-24 (University/Grad)');
    setCurrentStatus(initialProfile?.currentStatus || 'University Student');
    setEducationalBackground(initialProfile?.educationalBackground || '');
    setOrganizationId(initialProfile?.organizationId || '');
    setSelectedIndustries(initialProfile?.targetIndustries || []);
    setPreferredLanguages(
      initialProfile?.preferredLanguages && initialProfile.preferredLanguages.length > 0
        ? initialProfile.preferredLanguages
        : ['English']
    );
    setExtractedSkills(initialProfile?.extractedSkills || []);
    setConsentAccepted(initialProfile?.consentAccepted ?? true);
    setFormError(null);
  }, [initialProfile]);

  const toggleIndustry = (ind: string) => {
    setSelectedIndustries((prev) =>
      prev.includes(ind) ? prev.filter((i) => i !== ind) : [...prev, ind]
    );
  };

  const toggleLanguage = (lang: string) => {
    setPreferredLanguages((prev) => {
      if (prev.includes(lang)) {
        return prev.length > 1 ? prev.filter((l) => l !== lang) : prev;
      }
      return [...prev, lang];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentAccepted) {
      setFormError('You must review and accept the psychometric data privacy notice to proceed.');
      return;
    }
    setFormError(null);
    setIsSaving(true);

    const updatedProfile: UserProfile = {
      id: initialProfile?.id || `usr_${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      country: country.trim(),
      city: city.trim(),
      ageBand,
      currentStatus,
      educationalBackground: educationalBackground.trim(),
      targetIndustries: selectedIndustries,
      preferredLanguages,
      extractedSkills,
      organizationId: organizationId.trim() || undefined,
      consentAccepted,
      consentDate: new Date().toISOString(),
    };

    try {
      await onSaveProfile(updatedProfile);
      setSavedAt(new Date().toLocaleTimeString());
    } finally {
      setIsSaving(false);
    }
  };

  const handleExtractSkills = async () => {
    if (cvText.trim().length < 12) {
      setExtractError('Paste at least a short CV summary or academic transcript to extract skills.');
      return;
    }
    setExtractingSkills(true);
    setExtractError(null);
    try {
      const parsed = await extractSkillsFromDocumentText(cvText.trim());
      if (parsed.extractedSkills?.length) {
        setExtractedSkills((prev) =>
          Array.from(new Set([...prev, ...parsed.extractedSkills]))
        );
      }
      if (parsed.qualificationSummary && !educationalBackground.trim()) {
        setEducationalBackground(parsed.qualificationSummary);
      }
      setCvText('');
    } catch (err: any) {
      setExtractError(
        err?.message || 'Unable to reach AI skill extraction service. You can still add skills manually below.'
      );
    } finally {
      setExtractingSkills(false);
    }
  };

  const handleAddManualSkill = () => {
    const clean = manualSkillInput.trim();
    if (!clean) return;
    if (!extractedSkills.includes(clean)) {
      setExtractedSkills((prev) => [...prev, clean]);
    }
    setManualSkillInput('');
  };

  const initials = (() => {
    const clean = fullName.trim();
    if (!clean) return 'U';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  })();

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 text-left">
      {/* Top Breadcrumb & Navigation Strip */}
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
            <span>Account &amp; Psychometric Calibration</span>
            <span aria-hidden="true">·</span>
            <span className="uppercase font-mono text-slate-300">{activeRole}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Edit Profile &amp; Calibration
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Changes saved here immediately synchronize with your top bar identity, psychometric dossier, occupational ranking, milestone roadmap, and executive PDF report.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors whitespace-nowrap"
          >
            Platform Settings
          </button>
          <button
            type="button"
            onClick={onViewDossier}
            className="px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
          >
            View My Dossier →
          </button>
        </div>
      </div>

      {/* Saved Confirmation Banner */}
      {savedAt && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-teal-950/60 text-teal-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <strong className="text-teal-300">Profile updated and synchronized ({savedAt}).</strong>{' '}
            Your name, location, academic background, organization, and target industries are now live across the page and platform.
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-1.5 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Return to Previous View
          </button>
        </div>
      )}

      {/* Main Split Layout: Live Identity Summary + Edit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live Reflected Identity Preview */}
        <aside className="lg:col-span-4 bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-400/20 text-teal-300 font-bold font-mono text-lg flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-mono text-teal-400 uppercase block">
                Live Identity Preview
              </span>
              <h2 className="text-lg font-bold text-white truncate">
                {fullName.trim() || 'Unnamed Profile'}
              </h2>
              <p className="text-xs text-slate-400 font-mono truncate">
                {email.trim() || 'No email specified'}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs bg-slate-950/70 p-4 rounded-xl">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Jurisdiction</span>
              <span className="text-slate-200 font-medium text-right">
                {[city.trim(), country.trim()].filter(Boolean).join(', ') || 'Unspecified'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Status</span>
              <span className="text-slate-200 font-medium text-right">{currentStatus}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Age Bracket</span>
              <span className="text-slate-200 font-mono text-right">{ageBand}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Discipline</span>
              <span className="text-slate-200 text-right truncate max-w-[190px]">
                {educationalBackground.trim() || 'Not specified'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Organization</span>
              <span className="text-teal-300 text-right truncate max-w-[190px]">
                {organizationId.trim() || 'Independent'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Languages</span>
              <span className="text-slate-200 text-right">
                {preferredLanguages.join(', ')}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-mono text-slate-400 uppercase block">
              Selected Target Industries ({selectedIndustries.length})
            </span>
            {selectedIndustries.length > 0 ? (
              <div className="text-xs text-slate-300 space-y-1">
                {selectedIndustries.map((ind) => (
                  <div key={ind} className="flex items-center gap-2">
                    <span className="text-teal-400">·</span>
                    <span>{ind}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No priority industries selected yet. Selecting sectors boosts matching congruence for aligned occupations.
              </p>
            )}
          </div>
        </aside>

        {/* Right: Complete Profile Editor Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-slate-900 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Legal Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder="Enter full legal name"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder="name@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Country of Residence</label>
              <select
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="">Select country...</option>
                <option value="Ghana">Ghana</option>
                <option value="Kenya">Kenya</option>
                <option value="Nigeria">Nigeria</option>
                <option value="South Africa">South Africa</option>
                <option value="Rwanda">Rwanda</option>
                <option value="Uganda">Uganda</option>
                <option value="Tanzania">Tanzania</option>
                <option value="Zambia">Zambia</option>
                <option value="Zimbabwe">Zimbabwe</option>
                <option value="Egypt">Egypt</option>
                <option value="International / Other">International / Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">City / Region</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder="City or region"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Age Bracket</label>
              <select
                value={ageBand}
                onChange={(e) => setAgeBand(e.target.value as UserProfile['ageBand'])}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="16-18 (Secondary)">16-18 (Secondary / High School)</option>
                <option value="19-24 (University/Grad)">19-24 (University / Recent Graduate)</option>
                <option value="25-34 (Early Career)">25-34 (Early / Mid-Career Professional)</option>
                <option value="35+ (Experienced)">35+ (Experienced / Senior Specialist)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Current Status</label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value as UserProfile['currentStatus'])}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="University Student">University Student</option>
                <option value="Graduate">Recent Graduate</option>
                <option value="Secondary Student">Secondary Learner</option>
                <option value="Employed Professional">Employed Professional</option>
                <option value="Career Changer">Career Transitioner</option>
                <option value="Entrepreneur">Founder / Entrepreneur</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Educational Discipline or Qualification
              </label>
              <input
                type="text"
                value={educationalBackground}
                onChange={(e) => setEducationalBackground(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder="e.g. BSc Computer Science, Diploma in Engineering"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Affiliated Institution / Organization (Optional)
              </label>
              <input
                type="text"
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder="Institution, company, or ministry name"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Preferred Working Languages
            </label>
            <div className="flex flex-wrap gap-2">
              {LANGUAGE_OPTIONS.map((lang) => {
                const isSelected = preferredLanguages.includes(lang);
                return (
                  <button
                    type="button"
                    key={lang}
                    onClick={() => toggleLanguage(lang)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-teal-400 text-slate-950 font-semibold'
                        : 'bg-slate-950 text-slate-400 hover:bg-slate-850 hover:text-white'
                    }`}
                  >
                    {isSelected ? '✓ ' : ''}{lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Priority Target Industries (Select all that apply)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {INDUSTRIES_LIST.map((ind) => {
                const isSelected = selectedIndustries.includes(ind);
                return (
                  <button
                    type="button"
                    key={ind}
                    onClick={() => toggleIndustry(ind)}
                    className={`text-left text-xs px-3.5 py-2.5 rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-teal-950/70 text-teal-200 ring-1 ring-teal-400/50'
                        : 'bg-slate-950 text-slate-400 hover:bg-slate-850 hover:text-white'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          {/* AI CV / Academic Transcript Skill Extractor */}
          <div className="p-5 bg-slate-950/60 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-mono text-teal-400 uppercase font-bold block">
                  AI CV &amp; Academic Transcript Skill Extractor
                </span>
                <span className="text-[11px] text-slate-400">
                  Paste CV text or upload a plain-text transcript (.txt/.md) to boost matching accuracy against ISCO-08 essential skills.
                </span>
              </div>
              <label className="px-3 py-1.5 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-lg cursor-pointer shrink-0">
                Upload .txt/.md
                <input
                  type="file"
                  accept=".txt,.md,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setCvText(String(reader.result || '').slice(0, 8000));
                    };
                    reader.readAsText(file);
                  }}
                />
              </label>
            </div>

            <textarea
              rows={3}
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="Paste your CV summary, coursework, certifications, or technical competencies here..."
              className="w-full bg-slate-900 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleExtractSkills}
                disabled={extractingSkills}
                className="px-4 py-2 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:opacity-60 rounded-xl transition-colors"
              >
                {extractingSkills ? 'Extracting Competencies...' : 'Extract Skills with AI'}
              </button>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={manualSkillInput}
                  onChange={(e) => setManualSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddManualSkill();
                    }
                  }}
                  placeholder="Or add skill manually..."
                  className="bg-slate-900 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
                <button
                  type="button"
                  onClick={handleAddManualSkill}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl"
                >
                  + Add
                </button>
              </div>
            </div>

            {extractError && (
              <div className="p-3 rounded-xl bg-rose-950/60 text-rose-300 text-xs">
                {extractError}
              </div>
            )}

            {extractedSkills.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-mono text-slate-400 uppercase block">
                  Verified Profile Skills ({extractedSkills.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {extractedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-950/70 text-teal-200 text-xs"
                    >
                      <span>{sk}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExtractedSkills((prev) => prev.filter((item) => item !== sk))
                        }
                        className="text-teal-400 hover:text-rose-300"
                        title="Remove skill"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Privacy & POPIA/NDPA Consent */}
          <div className="p-4 bg-slate-950/70 rounded-xl space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-1 h-4 w-4 rounded bg-slate-900 border-none text-teal-500 focus:ring-teal-400 focus:ring-offset-slate-950"
              />
              <span className="text-xs text-slate-300 leading-relaxed">
                I authorize Vantage to process my assessment data in compliance with South Africa’s POPIA, Nigeria’s NDPA, Kenya’s Data Protection Act, and GDPR. My individual results remain confidential and will never be disclosed to third-party employers without my explicit prior authorization.
              </span>
            </label>
            {formError && (
              <div className="p-3 rounded-xl bg-rose-950/60 text-rose-300 text-xs font-medium">
                {formError}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm disabled:opacity-60"
            >
              {isSaving ? 'Saving Profile...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
