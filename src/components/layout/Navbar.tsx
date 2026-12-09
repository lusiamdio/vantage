/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Top Bar Contract: [Brand title, one line] — [nav links] — [1 primary action]
 * Includes professional Profile Dropdown with Edit Profile, Settings, Switch Role, and Logout.
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { UserProfile, UserRole } from '../../types';
import { SupportedLanguage, SUPPORTED_LANGUAGES, TRANSLATIONS } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';
import { buildViewPath } from '../../services/routeRegistry';
import { VantageLogo } from '../common/VantageLogo';

interface NavbarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  userProfile: UserProfile | null;
  activeRole: UserRole;
  currentLanguage: SupportedLanguage;
  onSelectLanguage?: (lang: SupportedLanguage) => void;
  onOpenCommandPalette: () => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onEditProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onGoBack?: () => void;
  onGoForward?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  setActiveView,
  userProfile,
  activeRole,
  currentLanguage,
  onSelectLanguage,
  onOpenCommandPalette,
  onOpenAuth,
  onEditProfile,
  onOpenSettings,
  onLogout,
  canGoBack = false,
  canGoForward = false,
  onGoBack,
  onGoForward,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { tr } = useI18n();
  const prefersReduced = useReducedMotion();
  const t = TRANSLATIONS[currentLanguage] || TRANSLATIONS.en;

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isDropdownOpen]);

  const getRoleLabel = () => {
    switch (activeRole) {
      case 'institution_admin':
        return tr('University / HR', 'Université / RH', 'Universidade / RH');
      case 'government_analyst':
        return tr('Ministry / Gov', 'Ministère / État', 'Ministério / Estado');
      case 'platform_superadmin':
        return tr('Psychometrics Admin', 'Admin Psychométrie', 'Admin Psicometria');
      default:
        return tr('Candidate', 'Candidat', 'Candidato');
    }
  };

  const getUserInitials = () => {
    if (!userProfile?.fullName) return 'U';
    const parts = userProfile.fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const roleNavLinks: { label: string; view: string; isActive: boolean }[] = !userProfile
    ? [
        { label: t.overview, view: 'landing', isActive: activeView === 'landing' },
        { label: t.assessments, view: 'assessments', isActive: activeView === 'assessments' },
        {
          label: t.commercialPlans,
          view: 'pricing',
          isActive: activeView === 'pricing' || activeView.startsWith('commercial_'),
        },
        {
          label: t.privacyGovernance,
          view: 'gov_ethical_ai',
          isActive: activeView.startsWith('gov_'),
        },
      ]
    : activeRole === 'individual'
      ? [
          { label: t.assessments, view: 'assessments', isActive: activeView === 'assessments' },
          { label: t.results, view: 'results', isActive: activeView === 'results' },
          { label: t.careers, view: 'careers', isActive: activeView === 'careers' },
          { label: t.roadmap, view: 'roadmap', isActive: activeView === 'roadmap' },
          {
            label: t.commercialPlans,
            view: 'pricing',
            isActive: activeView === 'pricing' || activeView.startsWith('commercial_'),
          },
        ]
      : activeRole === 'institution_admin'
        ? [
            { label: t.institutionPortal, view: 'institutional', isActive: activeView === 'institutional' },
            { label: t.commercialPlans, view: 'commercial_b2b', isActive: activeView === 'commercial_b2b' },
            { label: t.assessments, view: 'assessments', isActive: activeView === 'assessments' },
          ]
        : activeRole === 'government_analyst'
          ? [
              { label: t.govPortal, view: 'government', isActive: activeView === 'government' },
              { label: t.commercialPlans, view: 'commercial_b2g', isActive: activeView === 'commercial_b2g' },
              {
                label: t.privacyGovernance,
                view: 'gov_ethical_ai',
                isActive: activeView.startsWith('gov_'),
              },
            ]
          : [
              { label: tr('Admin Platform', 'Plateforme Admin', 'Plataforma Admin'), view: 'admin', isActive: activeView === 'admin' },
              { label: tr('B2B Console', 'Console B2B', 'Consola B2B'), view: 'institutional', isActive: activeView === 'institutional' },
              { label: tr('B2G Telemetry', 'Télémétrie B2G', 'Telemetria B2G'), view: 'government', isActive: activeView === 'government' },
              { label: tr('DIF Standards', 'Normes DIF', 'Normas DIF'), view: 'gov_dif_standards', isActive: activeView === 'gov_dif_standards' },
              {
                label: t.privacyGovernance,
                view: 'gov_privacy_framework',
                isActive: activeView === 'gov_privacy_framework',
              },
            ];

  const handleMobileNavigate = (view: string) => {
    setIsMobileMenuOpen(false);
    setActiveView(view);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B1026]/85 backdrop-blur-md">
      <div className="w-full px-6 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Wordmark, Back/Forward History & Quick Search Trigger */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                handleMobileNavigate('landing');
              }
            }}
            className="text-left whitespace-nowrap shrink-0 cursor-pointer focus:outline-none group"
          >
            <VantageLogo animated wordmarkClassName="group-hover:text-teal-400 transition-colors" />
          </a>

          {/* Back / Forward Navigation History Controls */}
          {(onGoBack || onGoForward) && (
            <div className="flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-xl shrink-0">
              <button
                type="button"
                onClick={onGoBack}
                disabled={!canGoBack}
                title={tr('Back', 'Précédent', 'Voltar')}
                aria-label={tr('Back', 'Précédent', 'Voltar')}
                className={`p-1.5 rounded-lg transition-colors ${
                  canGoBack
                    ? 'text-slate-200 hover:text-teal-300 hover:bg-slate-800 cursor-pointer'
                    : 'text-slate-600 cursor-not-allowed'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onGoForward}
                disabled={!canGoForward}
                title={tr('Forward', 'Suivant', 'Avançar')}
                aria-label={tr('Forward', 'Suivant', 'Avançar')}
                className={`p-1.5 rounded-lg transition-colors ${
                  canGoForward
                    ? 'text-slate-200 hover:text-teal-300 hover:bg-slate-800 cursor-pointer'
                    : 'text-slate-600 cursor-not-allowed'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}

          {/* Desktop Quick Command Palette Link */}
          <a
            href="/directory"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onOpenCommandPalette();
              }
            }}
            className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-slate-200 text-xs transition-colors"
            title={t.searchPlaceholder}
          >
            <svg className="w-3.5 h-3.5 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-slate-300 font-medium">{t.commandKHint}</span>
            <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-slate-950 text-slate-400 rounded">
              ⌘K
            </kbd>
          </a>

          {/* Mobile Search Icon Trigger */}
          <a
            href="/directory"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onOpenCommandPalette();
              }
            }}
            className="sm:hidden p-2 rounded-xl bg-slate-900 hover:bg-slate-850 text-teal-400 transition-colors"
            aria-label={t.commandKHint}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </a>
        </div>

        {/* Zone 2: Desktop Navigation Links (Crawlable <a> tags + SPA pushState) */}
        <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold text-slate-300" aria-label="Primary">
          {roleNavLinks.map((item) => (
            <a
              key={item.view}
              href={buildViewPath(item.view)}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  setActiveView(item.view);
                }
              }}
              className={`whitespace-nowrap shrink-0 hover:text-white transition-colors ${
                item.isActive
                  ? activeRole === 'government_analyst'
                    ? 'text-emerald-400 font-bold'
                    : activeRole === 'platform_superadmin'
                      ? 'text-cyan-400 font-bold'
                      : 'text-teal-400 font-bold'
                  : ''
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language Switcher, Profile Dropbox & Mobile Menu Button */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {onSelectLanguage && (
            <div
              className="hidden xl:flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-xl text-[11px] font-mono shrink-0"
              role="group"
              aria-label={tr('Select language', 'Choisir la langue', 'Selecionar idioma')}
            >
              {SUPPORTED_LANGUAGES.filter(
                (l) => l.code === 'en' || l.code === 'fr' || l.code === 'pt'
              ).map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLanguage(l.code)}
                  title={`${l.nativeName} (${l.name})`}
                  aria-pressed={currentLanguage === l.code}
                  className={`px-2 py-1 rounded-lg uppercase transition-colors cursor-pointer ${
                    currentLanguage === l.code
                      ? 'bg-slate-800 text-teal-400 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {l.code}
                </button>
              ))}
            </div>
          )}

          {/* Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            {userProfile ? (
              <div className="relative">
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-850 rounded-xl transition-all whitespace-nowrap shrink-0 focus:outline-none"
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="true"
                >
                  <div className="w-6 h-6 rounded-full bg-teal-400/20 text-teal-300 font-bold font-mono text-[11px] flex items-center justify-center">
                    {getUserInitials()}
                  </div>
                  <span className="truncate max-w-[100px] sm:max-w-[160px] font-semibold text-white">
                    {userProfile.fullName.split(' ')[0]}
                  </span>
                  <span className="text-slate-400 font-mono text-[11px] hidden sm:inline">
                    ({getRoleLabel()})
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                      isDropdownOpen ? 'rotate-180 text-teal-400' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Profile Dropdown Popover */}
                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-slate-900 rounded-2xl p-3 shadow-2xl z-50 text-left space-y-1">
                    {/* User info card */}
                    <div className="p-3 bg-slate-950/70 rounded-xl mb-2 space-y-1">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-teal-400/20 text-teal-300 font-bold font-mono text-xs flex items-center justify-center shrink-0">
                          {getUserInitials()}
                        </div>
                        <div className="truncate">
                          <span className="text-xs font-bold text-white block truncate">
                            {userProfile.fullName}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate font-mono">
                            {userProfile.email}
                          </span>
                        </div>
                      </div>
                      <div className="pt-2 flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">{tr('Role:', 'Rôle :', 'Perfil:')}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-teal-400 font-mono font-medium">
                          {getRoleLabel()}
                        </span>
                      </div>
                    </div>

                    {/* Menu Option 1: Edit Profile */}
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onEditProfile();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors text-left"
                    >
                      <svg className="w-4 h-4 text-teal-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>{t.profileEdit}</span>
                    </button>

                    {/* Menu Option 2: Settings */}
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onOpenSettings();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors text-left"
                    >
                      <svg className="w-4 h-4 text-cyan-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{t.settings}</span>
                    </button>

                    {/* Menu Option 3: Switch Role */}
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onOpenAuth();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors text-left"
                    >
                      <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      <span>{tr('Switch Role / Workspace', 'Changer de rôle / espace', 'Mudar de perfil / espaço')}</span>
                    </button>

                    {onSelectLanguage && (
                      <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="text-slate-400">{tr('Language:', 'Langue :', 'Idioma:')}</span>
                        <div className="flex items-center gap-1 bg-slate-950/80 p-0.5 rounded-lg">
                          {SUPPORTED_LANGUAGES.filter(
                            (l) => l.code === 'en' || l.code === 'fr' || l.code === 'pt'
                          ).map((l) => (
                            <button
                              key={l.code}
                              type="button"
                              onClick={() => onSelectLanguage(l.code)}
                              aria-pressed={currentLanguage === l.code}
                              className={`px-2 py-0.5 rounded uppercase transition-colors ${
                                currentLanguage === l.code
                                  ? 'bg-slate-800 text-teal-400 font-bold'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {l.code}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-1" />

                    {/* Menu Option 4: Logout */}
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors text-left"
                    >
                      <svg className="w-4 h-4 text-rose-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      <span>{t.logout}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <a
                  href="/auth"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onOpenAuth('signin');
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  {t.signIn}
                </a>
                <a
                  href="/auth/signup"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onOpenAuth('signup');
                    }
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  {t.createAccount}
                </a>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-200 hover:text-white transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-slate-950/98 px-6 pb-6 pt-2 space-y-2 shadow-2xl">
          <div className="space-y-1">
            {roleNavLinks.map((item) => (
              <a
                key={item.view}
                href={buildViewPath(item.view)}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    handleMobileNavigate(item.view);
                  }
                }}
                className={`block w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  item.isActive
                    ? 'bg-slate-900 text-teal-400 font-bold'
                    : 'text-slate-300 hover:bg-slate-900/60 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="/directory"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  setIsMobileMenuOpen(false);
                  onOpenCommandPalette();
                }
              }}
              className="block w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-900/60 hover:text-white transition-colors"
            >
              {tr('Platform Search & Directory', 'Recherche & Répertoire', 'Pesquisa e Diretório')}
            </a>
          </div>

          {onSelectLanguage && (
            <div className="pt-2 flex items-center justify-between px-2 text-xs font-mono">
              <span className="text-slate-400">{tr('Language:', 'Langue :', 'Idioma:')}</span>
              <div className="flex items-center gap-1.5">
                {SUPPORTED_LANGUAGES.filter(
                  (l) => l.code === 'en' || l.code === 'fr' || l.code === 'pt'
                ).map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => onSelectLanguage(l.code)}
                    aria-pressed={currentLanguage === l.code}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      currentLanguage === l.code
                        ? 'bg-slate-900 text-teal-400 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {l.flag} {l.nativeName}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!userProfile && (
            <div className="pt-2 grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAuth('signin');
                }}
                className="py-2.5 px-4 text-xs font-semibold text-slate-200 bg-slate-900 rounded-xl text-center"
              >
                {t.signIn}
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAuth('signup');
                }}
                className="py-2.5 px-4 text-xs font-bold text-slate-950 bg-teal-400 rounded-xl text-center"
              >
                {t.createAccount}
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
