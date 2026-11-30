/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Platform Directory & Quick Search Webpage
 * Full-page navigation hub across live occupations, modules, policies, and workflows.
 */

import React, { useState, useEffect, useRef } from 'react';
import { UserRole, CareerMatch } from '../../types';

interface CommandPalettePageProps {
  onBack: () => void;
  onNavigate: (view: string) => void;
  onSelectRole: (role: UserRole, view: string) => void;
  onSelectCareerForRoadmap?: (career: CareerMatch) => void;
  occupations?: CareerMatch[];
}

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'occupations' | 'modules' | 'governance' | 'commercial' | 'actions';
  badge: string;
  action: () => void;
}

export const CommandPalettePage: React.FC<CommandPalettePageProps> = ({
  onBack,
  onNavigate,
  onSelectRole,
  onSelectCareerForRoadmap,
  occupations = [],
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const staticCommands: CommandItem[] = [
    {
      id: 'act_auth',
      title: 'Sign In / Enterprise Registration',
      subtitle: 'Open dedicated authentication portal with Google, Microsoft 365 & credentials',
      category: 'actions',
      badge: 'AUTH',
      action: () => onNavigate('auth'),
    },
    {
      id: 'act_profile',
      title: 'Edit Candidate Profile & Calibration',
      subtitle: 'Update name, jurisdiction, academic discipline, and priority target industries',
      category: 'actions',
      badge: 'PROFILE',
      action: () => onNavigate('edit_profile'),
    },
    {
      id: 'act_settings',
      title: 'Data Sovereignty & Platform Settings',
      subtitle: 'Configure language, default currency, norm group, telemetry & export JSON dossier',
      category: 'actions',
      badge: 'SETTINGS',
      action: () => onNavigate('settings'),
    },
    {
      id: 'act_security',
      title: 'Security & Cryptographic Audit Console',
      subtitle: 'Inspect SHA-256 digest, OWASP Top 10 mitigation & statutory compliance',
      category: 'actions',
      badge: 'SECURITY',
      action: () => onNavigate('security_audit'),
    },
    {
      id: 'act_report',
      title: 'Official PDF Career Intelligence Report',
      subtitle: 'View and print your standardized psychometric Sten profile report',
      category: 'actions',
      badge: 'REPORT',
      action: () => onNavigate('report'),
    },
    {
      id: 'mod_landing',
      title: 'Home & Executive Overview',
      subtitle: 'Vantage landing page with platform overview and scientific publications',
      category: 'modules',
      badge: 'HOME',
      action: () => onNavigate('landing'),
    },
    {
      id: 'mod_assessments',
      title: 'Psychometric Battery Catalogue',
      subtitle: 'Browse Big Five, Holland RIASEC, and GCAT cognitive assessment units',
      category: 'modules',
      badge: 'CORE',
      action: () => onNavigate('assessments'),
    },
    {
      id: 'mod_session',
      title: 'Launch 25-Minute Assessment Battery',
      subtitle: 'Start real-time adaptive psychometric test',
      category: 'actions',
      badge: 'TEST',
      action: () => onNavigate('session'),
    },
    {
      id: 'mod_results',
      title: 'Candidate Psychometric Results Dossier',
      subtitle: 'Inspect Five-Factor radar chart, RIASEC code, and Sten distribution',
      category: 'modules',
      badge: 'RESULTS',
      action: () => onNavigate('results'),
    },
    {
      id: 'mod_norm_groups',
      title: 'Normative Reference Groups & Sten Gaussian Curve',
      subtitle: 'Compare Sten scores against Tertiary, TVET, STEM, or Executive cohorts',
      category: 'modules',
      badge: 'NORMS',
      action: () => onNavigate('norm_groups'),
    },
    {
      id: 'mod_careers',
      title: 'Occupational Matching Engine',
      subtitle: 'Ranked career congruence, salary benchmarks, and skills retooling',
      category: 'modules',
      badge: 'MATCH',
      action: () => onNavigate('careers'),
    },
    {
      id: 'mod_compare',
      title: 'Side-by-Side Career Evaluation',
      subtitle: 'Compare up to 3 occupations across RIASEC congruence, cognitive floor, and pay',
      category: 'modules',
      badge: 'COMPARE',
      action: () => onNavigate('career_comparison'),
    },
    {
      id: 'mod_roadmap',
      title: 'Actionable Career Milestone Roadmap',
      subtitle: '0–3 month, 1-year, and 3-year milestones with accredited credentials',
      category: 'modules',
      badge: 'PLAN',
      action: () => onNavigate('roadmap'),
    },
    {
      id: 'mod_institutional',
      title: 'Institutional Talent Analytics Console',
      subtitle: 'Cohort skills-gap matrix, cut-off simulator, and campaign dispatch',
      category: 'modules',
      badge: 'B2B',
      action: () => onSelectRole('institution_admin', 'institutional'),
    },
    {
      id: 'mod_government',
      title: 'National Workforce Intelligence Platform',
      subtitle: 'Youth talent mapping, TVET reform tracking, and policy briefs',
      category: 'modules',
      badge: 'B2G',
      action: () => onSelectRole('government_analyst', 'government'),
    },
    {
      id: 'mod_admin',
      title: 'Psychometrics & Governance Admin Dashboard',
      subtitle: 'Platform governance, DIF monitoring, and catalog management',
      category: 'modules',
      badge: 'ADMIN',
      action: () => onSelectRole('platform_superadmin', 'admin'),
    },
    {
      id: 'gov_ethical_ai',
      title: 'Ethical AI & Psychometric Governance Charter',
      subtitle: 'Non-deterministic decision principles and algorithmic safeguards',
      category: 'governance',
      badge: 'POLICY',
      action: () => onNavigate('gov_ethical_ai'),
    },
    {
      id: 'gov_dif',
      title: 'Differential Item Functioning (DIF) Standards',
      subtitle: 'Empirical measurement invariance and Mantel-Haenszel Delta stats',
      category: 'governance',
      badge: 'DIF',
      action: () => onNavigate('gov_dif_standards'),
    },
    {
      id: 'gov_privacy',
      title: 'POPIA, NDPA & GDPR Privacy Framework',
      subtitle: 'Candidate data sovereignty, AES-256 encryption, and zero selling',
      category: 'governance',
      badge: 'LEGAL',
      action: () => onNavigate('gov_privacy_framework'),
    },
    {
      id: 'gov_youth',
      title: 'Youth & Minor Safeguarding Policy',
      subtitle: 'Parental affirmative consent, age gates, and anti-exploitation charter',
      category: 'governance',
      badge: 'YOUTH',
      action: () => onNavigate('gov_youth_safeguarding'),
    },
    {
      id: 'comm_b2c',
      title: 'B2C Individual Career Pass (Free)',
      subtitle: '100% Free personal psychometric profiling, career discovery & roadmaps',
      category: 'commercial',
      badge: 'FREE',
      action: () => onNavigate('commercial_b2c'),
    },
    {
      id: 'comm_b2b',
      title: 'B2B University & Corporate Licensing',
      subtitle: 'Cohort talent analytics, department skills-gap matrices & LMS integration',
      category: 'commercial',
      badge: 'PLANS',
      action: () => onNavigate('commercial_b2b'),
    },
    {
      id: 'comm_b2b_payment',
      title: 'Deploy Institutional License (Payment Checkout)',
      subtitle: 'Provision institutional seats via MPESA, EFT, Bank Transfer, and Google Pay',
      category: 'commercial',
      badge: 'CHECKOUT',
      action: () => onNavigate('institutional_payment'),
    },
    {
      id: 'comm_b2g',
      title: 'B2G National Deployment Agreements',
      subtitle: 'Sovereign cloud infrastructure and youth labor telemetry',
      category: 'commercial',
      badge: 'B2G',
      action: () => onNavigate('commercial_b2g'),
    },
    {
      id: 'comm_b2g_proposal',
      title: 'Request Government Consultation & Feasibility Proposal',
      subtitle: 'Formal ministerial briefing intake and TVET retooling feasibility',
      category: 'commercial',
      badge: 'PROPOSAL',
      action: () => onNavigate('government_consultation'),
    },
  ];

  const occupationCommands: CommandItem[] = occupations.map((occ) => ({
    id: `occ_${occ.id}`,
    title: occ.title,
    subtitle: `${occ.industry} · ISCO ${occ.iscoCode} · Holland: ${occ.riasecCode} · Demand: ${occ.demandTier}`,
    category: 'occupations',
    badge: 'CAREER',
    action: () => {
      if (onSelectCareerForRoadmap) {
        onSelectCareerForRoadmap(occ);
      }
      onNavigate('careers');
    },
  }));

  const allCommands = [...staticCommands, ...occupationCommands];

  const filteredCommands = allCommands.filter((cmd) => {
    if (activeCategory !== 'all' && cmd.category !== activeCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.subtitle.toLowerCase().includes(q) ||
      cmd.badge.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q)
    );
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length)
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onBack();
    }
  };

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-6 text-left">
      {/* Page Header */}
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
            <span>Platform Command &amp; Directory Search</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Search Modules, Occupations &amp; Policies
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {occupations.length} live occupations indexed · Filter by category or jump directly to any workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors self-start sm:self-auto"
        >
          Close Search
        </button>
      </div>

      {/* Search Bar & Category Filter */}
      <div className="bg-slate-900 rounded-2xl p-6 space-y-4">
        <div className="p-3.5 bg-slate-950 rounded-xl flex items-center gap-3">
          <svg
            className="w-5 h-5 text-teal-400 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a workspace, occupation, report, or policy..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-white px-2"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'all', label: 'All Routes' },
            { id: 'modules', label: 'Workspaces' },
            { id: 'actions', label: 'Account & Tools' },
            { id: 'occupations', label: `Occupations (${occupations.length})` },
            { id: 'governance', label: 'Governance & Legal' },
            { id: 'commercial', label: 'Plans & Checkout' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                setSelectedIndex(0);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                activeCategory === cat.id
                  ? 'bg-teal-400 text-slate-950'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {filteredCommands.length > 0 ? (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={cmd.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl transition-colors text-left ${
                    isSelected
                      ? 'bg-teal-950/70 text-white ring-1 ring-teal-400/50'
                      : 'bg-slate-950/70 hover:bg-slate-950 text-slate-200'
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate text-white">{cmd.title}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-teal-400 shrink-0">
                        {cmd.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-1">{cmd.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono text-teal-400 shrink-0">→</span>
                </button>
              );
            })
          ) : (
            <div className="md:col-span-2 p-10 text-center text-slate-400 text-xs space-y-2 bg-slate-950/60 rounded-xl">
              <p>No matches found for &ldquo;{searchQuery}&rdquo;.</p>
              <p className="text-[11px] text-slate-500">
                Try searching for &ldquo;settings&rdquo;, &ldquo;profile&rdquo;, &ldquo;report&rdquo;, or &ldquo;policy&rdquo;.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
