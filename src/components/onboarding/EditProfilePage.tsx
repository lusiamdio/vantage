/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Candidate & User Calibration Profile Webpage
 * Dedicated full webpage whose updates propagate live across the entire platform.
 */

import React, { useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../../types';
import { extractSkillsFromDocumentText } from '../../services/recommendationEngine';
import { useI18n } from '../../services/i18nContext';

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
  const { tr } = useI18n();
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

  const translateIndustry = (ind: string): string => {
    switch (ind) {
      case 'Technology & Cloud Infrastructure':
        return tr('Technology & Cloud Infrastructure', 'Technologie & Infrastructure Cloud', 'Tecnologia e Infraestrutura Cloud');
      case 'Financial Technology & Digital Banking':
        return tr('Financial Technology & Digital Banking', 'Fintech & Banque Numérique', 'Tecnologia Financeira e Banca Digital');
      case 'Clean Energy & Infrastructure':
        return tr('Clean Energy & Infrastructure', 'Énergie Propre & Infrastructures', 'Energia Limpa e Infraestruturas');
      case 'Agriculture, Climate Tech & Food Systems':
        return tr('Agriculture, Climate Tech & Food Systems', 'Agriculture, Tech Climatique & Systèmes Alimentaires', 'Agricultura, Tecnologia Climática e Sistemas Alimentares');
      case 'Public Health & Health Informatics':
        return tr('Public Health & Health Informatics', 'Santé Publique & Informatique de Santé', 'Saúde Pública e Informática em Saúde');
      case 'Trade, Supply Chain & FMCG Logistics':
        return tr('Trade, Supply Chain & FMCG Logistics', 'Commerce, Logistique & Chaîne d’Approvisionnement', 'Comércio, Cadeia de Abastecimento e Logística');
      case 'Creative Arts & Digital Media':
        return tr('Creative Arts & Digital Media', 'Arts Créatifs & Médias Numériques', 'Artes Criativas e Média Digitais');
      case 'Public Administration & Governance':
        return tr('Public Administration & Governance', 'Administration Publique & Gouvernance', 'Administração Pública e Governação');
      default:
        return ind;
    }
  };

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
      setFormError(
        tr(
          'You must review and accept the psychometric data privacy notice to proceed.',
          'Vous devez consulter et accepter l’avis de confidentialité des données psychométriques pour continuer.',
          'Deve rever e aceitar o aviso de privacidade de dados psicométricos para continuar.'
        )
      );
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
      setExtractError(
        tr(
          'Paste at least a short CV summary or academic transcript to extract skills.',
          'Collez au moins un court résumé de CV ou relevé académique pour extraire les compétences.',
          'Cole pelo menos um breve resumo de CV ou histórico académico para extrair competências.'
        )
      );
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
        err?.message ||
          tr(
            'Unable to reach skill extraction service. You can still add skills manually below.',
            'Impossible de joindre le service d’extraction. Vous pouvez ajouter des compétences manuellement ci-dessous.',
            'Não foi possível contactar o serviço de extração. Pode ainda adicionar competências manualmente abaixo.'
          )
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
              {tr('← Back', '← Retour', '← Voltar')}
            </button>
            <span aria-hidden="true">/</span>
            <span>{tr('Account & Psychometric Calibration', 'Compte & Calibrage Psychométrique', 'Conta e Calibração Psicométrica')}</span>
            <span aria-hidden="true">·</span>
            <span className="uppercase font-mono text-slate-300">{activeRole}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {tr('Edit Profile & Calibration', 'Modifier le Profil & le Calibrage', 'Editar Perfil e Calibração')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            {tr(
              'Changes saved here immediately synchronize with your top bar identity, psychometric dossier, occupational ranking, milestone roadmap, and executive PDF report.',
              'Les modifications enregistrées ici se synchronisent immédiatement avec votre identité, votre dossier psychométrique, le classement des métiers, la feuille de route et le rapport PDF.',
              'As alterações guardadas aqui sincronizam de imediato com a sua identidade, dossiê psicométrico, classificação de carreiras, roteiro e relatório PDF.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-xl transition-colors whitespace-nowrap"
          >
            {tr('Platform Settings', 'Paramètres', 'Definições')}
          </button>
          <button
            type="button"
            onClick={onViewDossier}
            className="px-4 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
          >
            {tr('View My Dossier →', 'Voir mon dossier →', 'Ver o Meu Dossiê →')}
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
            <strong className="text-teal-300">
              {tr(
                `Profile updated and synchronized (${savedAt}).`,
                `Profil mis à jour et synchronisé (${savedAt}).`,
                `Perfil atualizado e sincronizado (${savedAt}).`
              )}
            </strong>{' '}
            {tr(
              'Your name, location, academic background, organization, and target industries are now live across the platform.',
              'Votre nom, localisation, parcours académique, organisation et secteurs cibles sont actifs sur toute la plateforme.',
              'O seu nome, localização, formação académica, organização e setores-alvo estão agora ativos em toda a plataforma.'
            )}
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-1.5 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {tr('Return to Previous View', 'Revenir à la vue précédente', 'Voltar à Vista Anterior')}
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
                {tr('Live Identity Preview', 'Aperçu en direct', 'Pré-visualização em Direto')}
              </span>
              <h2 className="text-lg font-bold text-white truncate">
                {fullName.trim() || tr('Unnamed Profile', 'Profil sans nom', 'Perfil Sem Nome')}
              </h2>
              <p className="text-xs text-slate-400 font-mono truncate">
                {email.trim() || tr('No email specified', 'Aucun e-mail spécifié', 'Nenhum e-mail especificado')}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs bg-slate-950/70 p-4 rounded-xl">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{tr('Jurisdiction', 'Juridiction', 'Jurisdição')}</span>
              <span className="text-slate-200 font-medium text-right">
                {[city.trim(), country.trim()].filter(Boolean).join(', ') || tr('Unspecified', 'Non précisé', 'Não especificado')}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{tr('Status', 'Statut', 'Estado')}</span>
              <span className="text-slate-200 font-medium text-right">{currentStatus}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{tr('Age Bracket', 'Tranche d’âge', 'Faixa Etária')}</span>
              <span className="text-slate-200 font-mono text-right">{ageBand}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{tr('Discipline', 'Discipline', 'Área Académica')}</span>
              <span className="text-slate-200 text-right truncate max-w-[190px]">
                {educationalBackground.trim() || tr('Not specified', 'Non précisée', 'Não especificada')}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{tr('Organization', 'Organisation', 'Organização')}</span>
              <span className="text-teal-300 text-right truncate max-w-[190px]">
                {organizationId.trim() || tr('Independent', 'Indépendant', 'Independente')}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">{tr('Languages', 'Langues', 'Idiomas')}</span>
              <span className="text-slate-200 text-right">
                {preferredLanguages.join(', ')}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-mono text-slate-400 uppercase block">
              {tr(
                `Selected Target Industries (${selectedIndustries.length})`,
                `Secteurs cibles sélectionnés (${selectedIndustries.length})`,
                `Setores-Alvo Selecionados (${selectedIndustries.length})`
              )}
            </span>
            {selectedIndustries.length > 0 ? (
              <div className="text-xs text-slate-300 space-y-1">
                {selectedIndustries.map((ind) => (
                  <div key={ind} className="flex items-center gap-2">
                    <span className="text-teal-400">·</span>
                    <span>{translateIndustry(ind)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {tr(
                  'No priority industries selected yet. Selecting sectors boosts matching congruence for aligned occupations.',
                  'Aucun secteur prioritaire sélectionné. Choisir des secteurs améliore la congruence des métiers alignés.',
                  'Nenhum setor prioritário selecionado. Selecionar setores reforça a congruência com ocupações alinhadas.'
                )}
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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Full Legal Name', 'Nom légal complet', 'Nome Legal Completo')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder={tr('Enter full legal name', 'Saisir le nom complet', 'Introduza o nome completo')}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Email Address', 'Adresse e-mail', 'Endereço de E-mail')}
              </label>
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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Country of Residence', 'Pays de résidence', 'País de Residência')}
              </label>
              <select
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="">{tr('Select country...', 'Sélectionner un pays...', 'Selecionar país...')}</option>
                <option value="Ghana">Ghana</option>
                <option value="Kenya">Kenya</option>
                <option value="Nigeria">Nigeria</option>
                <option value="South Africa">{tr('South Africa', 'Afrique du Sud', 'África do Sul')}</option>
                <option value="Rwanda">Rwanda</option>
                <option value="Uganda">{tr('Uganda', 'Ouganda', 'Uganda')}</option>
                <option value="Tanzania">{tr('Tanzania', 'Tanzanie', 'Tanzânia')}</option>
                <option value="Zambia">{tr('Zambia', 'Zambie', 'Zâmbia')}</option>
                <option value="Zimbabwe">Zimbabwe</option>
                <option value="Egypt">{tr('Egypt', 'Égypte', 'Egito')}</option>
                <option value="International / Other">{tr('International / Other', 'International / Autre', 'Internacional / Outro')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('City / Region', 'Ville / Région', 'Cidade / Região')}
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder={tr('City or region', 'Ville ou région', 'Cidade ou região')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Age Bracket', 'Tranche d’âge', 'Faixa Etária')}
              </label>
              <select
                value={ageBand}
                onChange={(e) => setAgeBand(e.target.value as UserProfile['ageBand'])}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="16-18 (Secondary)">{tr('16-18 (Secondary / High School)', '16-18 (Secondaire / Lycée)', '16-18 (Ensino Secundário)')}</option>
                <option value="19-24 (University/Grad)">{tr('19-24 (University / Recent Graduate)', '19-24 (Université / Jeune diplômé)', '19-24 (Universidade / Recém-Licenciado)')}</option>
                <option value="25-34 (Early Career)">{tr('25-34 (Early / Mid-Career Professional)', '25-34 (Début / Milieu de carrière)', '25-34 (Início / Meio de Carreira)')}</option>
                <option value="35+ (Experienced)">{tr('35+ (Experienced / Senior Specialist)', '35+ (Expérimenté / Spécialiste senior)', '35+ (Experiente / Especialista Sénior)')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Current Status', 'Statut actuel', 'Situação Atual')}
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value as UserProfile['currentStatus'])}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
              >
                <option value="University Student">{tr('University Student', 'Étudiant universitaire', 'Estudante Universitário')}</option>
                <option value="Graduate">{tr('Recent Graduate', 'Jeune diplômé', 'Recém-Licenciado')}</option>
                <option value="Secondary Student">{tr('Secondary Learner', 'Élève du secondaire', 'Estudante do Secundário')}</option>
                <option value="Employed Professional">{tr('Employed Professional', 'Professionnel en activité', 'Profissional Empregado')}</option>
                <option value="Career Changer">{tr('Career Transitioner', 'En reconversion professionnelle', 'Em Transição de Carreira')}</option>
                <option value="Entrepreneur">{tr('Founder / Entrepreneur', 'Fondateur / Entrepreneur', 'Fundador / Empreendedor')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Educational Discipline or Qualification', 'Discipline académique ou diplôme', 'Área Académica ou Qualificação')}
              </label>
              <input
                type="text"
                value={educationalBackground}
                onChange={(e) => setEducationalBackground(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder={tr(
                  'e.g. BSc Computer Science, Diploma in Engineering',
                  'ex. Licence Informatique, Diplôme d’ingénieur',
                  'ex. Licenciatura em Ciência da Computação, Engenharia'
                )}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {tr('Affiliated Institution / Organization (Optional)', 'Établissement / Organisation affiliée (Optionnel)', 'Instituição / Organização Afiliada (Opcional)')}
              </label>
              <input
                type="text"
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="w-full bg-slate-950 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-teal-400 transition-colors"
                placeholder={tr('Institution, company, or ministry name', 'Nom de l’université, entreprise ou ministère', 'Nome da instituição, empresa ou ministério')}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              {tr('Preferred Working Languages', 'Langues de travail préférées', 'Idiomas de Trabalho Preferidos')}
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
              {tr('Priority Target Industries (Select all that apply)', 'Secteurs cibles prioritaires (Sélection multiple)', 'Setores-Alvo Prioritários (Selecione os aplicáveis)')}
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
                    {translateIndustry(ind)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CV / Academic Transcript Skill Extractor */}
          <div className="p-5 bg-slate-950/60 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-teal-400 block">
                  {tr('CV & Academic Transcript Skill Extractor', 'Extracteur de Compétences CV & Relevés', 'Extrator de Competências de CV e Histórico')}
                </span>
                <span className="text-[11px] text-slate-400">
                  {tr(
                    'Paste CV text or upload a plain-text transcript (.txt/.md) to boost matching accuracy against ISCO-08 essential skills.',
                    'Collez votre CV ou importez un relevé texte (.txt/.md) pour affiner la correspondance CITP-08.',
                    'Cole o texto do seu CV ou carregue um documento (.txt/.md) para melhorar a precisão face às competências CIUO-08.'
                  )}
                </span>
              </div>
              <label className="px-3 py-1.5 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-lg cursor-pointer shrink-0">
                {tr('Upload .txt/.md', 'Importer .txt/.md', 'Carregar .txt/.md')}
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
              placeholder={tr(
                'Paste your CV summary, coursework, certifications, or technical competencies here...',
                'Collez ici votre résumé de CV, cours suivis, certifications ou compétences techniques...',
                'Cole aqui o resumo do seu CV, disciplinas, certificações ou competências técnicas...'
              )}
              className="w-full bg-slate-900 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleExtractSkills}
                disabled={extractingSkills}
                className="px-4 py-2 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 disabled:opacity-60 rounded-xl transition-colors"
              >
                {extractingSkills
                  ? tr('Extracting Competencies...', 'Extraction en cours...', 'A extrair competências...')
                  : tr('Extract Competencies', 'Extraire les compétences', 'Extrair Competências')}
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
                  placeholder={tr('Or add skill manually...', 'Ou ajouter manuellement...', 'Ou adicionar manualmente...')}
                  className="bg-slate-900 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
                <button
                  type="button"
                  onClick={handleAddManualSkill}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl"
                >
                  {tr('+ Add', '+ Ajouter', '+ Adicionar')}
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
                  {tr(
                    `Verified Profile Skills (${extractedSkills.length})`,
                    `Compétences vérifiées du profil (${extractedSkills.length})`,
                    `Competências Verificadas do Perfil (${extractedSkills.length})`
                  )}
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
                        title={tr('Remove skill', 'Retirer la compétence', 'Remover competência')}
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
                {tr(
                  'I authorize Vantage to process my assessment data in compliance with South Africa’s POPIA, Nigeria’s NDPA, Kenya’s Data Protection Act, and GDPR. My individual results remain confidential and will never be disclosed to third-party employers without my explicit prior authorization.',
                  'J’autorise Vantage à traiter mes données d’évaluation conformément aux lois POPIA, NDPA, Data Protection Act du Kenya et RGPD. Mes résultats individuels restent confidentiels et ne seront jamais divulgués à des tiers sans mon accord préalable.',
                  'Autorizo a Vantage a processar os meus dados de avaliação em conformidade com a POPIA, NDPA, Lei de Proteção de Dados do Quénia e RGPD. Os meus resultados individuais permanecem confidenciais e nunca serão divulgados a terceiros sem autorização prévia.'
                )}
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
              {tr('Cancel', 'Annuler', 'Cancelar')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm disabled:opacity-60"
            >
              {isSaving
                ? tr('Saving Profile...', 'Enregistrement...', 'A guardar perfil...')
                : tr('Save Profile Changes', 'Enregistrer les modifications', 'Guardar Alterações do Perfil')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
