/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Enterprise Sign-In & Sign-Up Dedicated Webpage
 * Features calm 60fps neural field canvas, frosted-glass card reveal, and connection convergence pulse.
 */

import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { UserRole, UserProfile } from '../../types';
import { checkSupabaseHealth, PlatformLiveStats } from '../../services/supabase';
import { UnifiedAuthForm } from './UnifiedAuthForm';
import { NeuralFieldCanvas } from '../motion/NeuralFieldCanvas';
import { KineticHeadline, TabularCounter } from '../motion/KineticTypography';

interface AuthPageProps {
  initialMode?: 'signin' | 'signup';
  activeRole: UserRole;
  onAuthenticate: (role: UserRole, profile: UserProfile) => void;
  onNavigateHome: () => void;
  onNavigateToPolicy?: (policyView: string) => void;
  platformStats?: PlatformLiveStats;
  inviteContext?: {
    token: string;
    campaignName?: string;
    organizationName?: string;
  } | null;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'signin',
  activeRole,
  onAuthenticate,
  onNavigateHome,
  onNavigateToPolicy,
  platformStats,
  inviteContext = null,
}) => {
  const prefersReduced = useReducedMotion();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(initialMode);
  const [supabaseConnected, setSupabaseConnected] = useState(true);
  const [connectionMade, setConnectionMade] = useState(false);

  useEffect(() => {
    setAuthMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    checkSupabaseHealth().then((res) => {
      setSupabaseConnected(res.connected);
    });
  }, []);

  const assessedCount = platformStats?.assessedCandidates ?? 0;
  const organizationsCount = platformStats?.partnerOrganizations ?? 0;
  const occupationsCount = platformStats?.indexedOccupations ?? 0;

  return (
    <div className="relative min-h-screen bg-[#0B1026] text-slate-100 flex flex-col justify-between selection:bg-[#2DD4BF] selection:text-[#0B1026] overflow-x-hidden">
      {/* Subtle 6s Neural Constellation Background Canvas + Fine Grain */}
      <NeuralFieldCanvas convergePulse={connectionMade} />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 vantage-grain-overlay opacity-[0.03]"
      />

      {/* Top Navigation Strip */}
      <header className="relative z-10 w-full px-6 sm:px-10 lg:px-16 py-6 flex items-center justify-between">
        <button
          onClick={onNavigateHome}
          className="flex items-center text-left group focus:outline-none whitespace-nowrap shrink-0"
        >
          <span className="text-lg font-extrabold tracking-tight text-white group-hover:text-[#2DD4BF] transition-colors">
            Vantage
          </span>
        </button>

        <div className="flex items-center gap-4 shrink-0">
          <span className="hidden sm:inline text-xs text-slate-400">
            {authMode === 'signin' ? "Don't have an account?" : 'Already registered?'}
          </span>
          <button
            onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
            className="px-4 py-2 text-xs font-semibold rounded-xl vantage-glass hover:bg-slate-800/80 text-[#2DD4BF] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {authMode === 'signin' ? 'Create Account' : 'Sign In'}
          </button>
          <button
            onClick={onNavigateHome}
            className="text-xs text-slate-400 hover:text-white transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>← Home</span>
          </button>
        </div>
      </header>

      {/* Main Split Authentication Stack */}
      <main className="relative z-10 flex-1 w-full px-6 sm:px-10 lg:px-16 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
        {/* Left Column: Narrative & Live Metrics */}
        <div className="lg:col-span-6 space-y-8 text-left relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-20 w-96 h-96 bg-[#2DD4BF]/10 blur-[130px] rounded-full"
          />

          <div className="space-y-4 relative z-10">
            <div className="flex items-center gap-2 text-xs font-mono text-[#2DD4BF]">
              <span>Continental Talent Infrastructure</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F5B544]">Empirical Calibration</span>
            </div>

            <KineticHeadline
              as="h1"
              className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]"
              segments={[
                { text: 'Understand' },
                { text: 'your strengths,', variant: 'highlight', tooltip: 'Measured across Five-Factor traits & 2PL-IRT aptitude' },
                { text: 'discover' },
                { text: 'how you decide,', variant: 'serif' },
                { text: 'and build your future.' },
              ]}
            />

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Access the scientifically grounded psychometric platform combining 2PL Item Response Theory, Holland hexagonal alignment, and longitudinal career trajectory scoring.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2 relative z-10">
            <div className="p-4 vantage-glass rounded-2xl space-y-1 border border-white/5">
              <div className="text-xl sm:text-2xl font-black text-[#2DD4BF]">
                <TabularCounter value={assessedCount} />
              </div>
              <span className="text-[11px] text-slate-400 block leading-tight">Assessed Candidates</span>
            </div>
            <div className="p-4 vantage-glass rounded-2xl space-y-1 border border-white/5">
              <div className="text-xl sm:text-2xl font-black text-cyan-300">
                <TabularCounter value={organizationsCount} />
              </div>
              <span className="text-[11px] text-slate-400 block leading-tight">Verified Organizations</span>
            </div>
            <div className="p-4 vantage-glass rounded-2xl space-y-1 border border-white/5">
              <div className="text-xl sm:text-2xl font-black text-[#F5B544]">
                <TabularCounter value={occupationsCount} />
              </div>
              <span className="text-[11px] text-slate-400 block leading-tight">Indexed Occupations</span>
            </div>
          </div>

          <div className="p-6 vantage-glass rounded-2xl relative z-10 space-y-3 border border-white/5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[#2DD4BF] uppercase tracking-widest font-bold text-[10px]">
                Psychometric &amp; Governance Charter
              </span>
              <span className="font-mono text-slate-300">ITC &amp; EEA Compliant</span>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Every candidate record, cohort benchmark, and workforce indicator in this workspace is populated strictly from verified user assessments, institutional campaigns, and authorized administrative governance submissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 font-mono pt-2">
            <span>POPIA Act 4 (2013)</span>
            <span aria-hidden="true">·</span>
            <span>Nigeria NDPA 2023</span>
            <span aria-hidden="true">·</span>
            <span>Kenyan DPA 2019</span>
            <span aria-hidden="true">·</span>
            <span>EU GDPR Art. 22</span>
          </div>
        </div>

        {/* Right Column: Floating Frosted-Glass Auth Card (600ms fade + 20px upward ease) */}
        <motion.div
          className="lg:col-span-6 w-full max-w-xl mx-auto"
          initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
          }
        >
          <div className="vantage-glass rounded-3xl p-6 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.55)] border border-white/10 text-left relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-72 h-[2px] bg-gradient-to-r from-transparent via-[#2DD4BF] to-transparent opacity-80"
            />
            <UnifiedAuthForm
              initialMode={authMode}
              preferredRole={activeRole}
              supabaseConnected={supabaseConnected}
              inviteContext={inviteContext}
              onConnectionMade={() => setConnectionMade(true)}
              onAuthenticate={onAuthenticate}
              onNavigateToPolicy={onNavigateToPolicy}
            />
          </div>
        </motion.div>
      </main>

      {/* Bottom Brand Footer */}
      <footer className="relative z-10 w-full px-6 sm:px-10 lg:px-16 py-6 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>© {new Date().getFullYear()} Vantage Platform. All rights reserved.</div>
        <div className="flex items-center gap-4 text-[11px] font-mono">
          <span>AES-256 Encrypted</span>
          <span aria-hidden="true">·</span>
          <span>HMAC-SHA256 Sessions</span>
          <span aria-hidden="true">·</span>
          <span>ISO 27001 Aligned</span>
        </div>
      </footer>
    </div>
  );
};
