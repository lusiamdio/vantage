/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Enterprise Psychometric Career Intelligence Platform
 * Master Orchestrator Component
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import {
  UserProfile,
  UserRole,
  UserPlatformSettings,
  AssessmentResultRecord,
  CareerMatch,
  AssessmentCategory,
  AssessmentSection,
  EnterpriseCampaignRecord,
  GovernmentWorkforceMetrics,
  AdminUserRecord,
  DifCalibrationAuditRecord,
  AssessmentSessionSummary,
  RoadmapMilestone,
  CandidateResponse,
} from './types';
import { FULL_ASSESSMENT_SECTIONS } from './data/assessments';
import { BlogArticle, PLATFORM_BLOG_ARTICLES } from './data/blogArticles';
import { I18nProvider } from './services/i18nContext';
import { generateCareerRecommendations } from './services/recommendationEngine';
import { generateHarmonicPredictiveProfile } from './services/predictiveEngine';
import { applyNormGroupCalibration } from './services/scoringEngine';
import {
  buildViewPath,
  parseLocationToRoute,
  ParsedRouteLocation,
} from './services/routeRegistry';
import { syncDocumentSeo } from './services/seo';
import {
  supabase,
  getSupabaseCurrentUser,
  restoreAdminServerSession,
  logoutAdminServerSession,
  supabaseSignOut,
  syncUserProfileToSupabase,
  savePlatformUserSettings,
  fetchPlatformUserSettings,
  fetchPlatformUserProfile,
  saveAdminServerProfile,
  fetchAssessmentResultFromSupabase,
  logSecurityAuditToSupabase,
  PlatformLiveStats,
  fetchPlatformBootstrap,
  fetchPublicSummary,
  registerPlatformUser,
  submitPlatformAssessment,
  createPlatformCampaign,
  verifyCampaignInvitationToken,
  adminFetchServerState,
} from './services/supabase';

// Core Components & Layout
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { LandingView } from './components/landing/LandingView';
import { ArticleReaderPage } from './components/landing/ArticleReaderPage';
import { AuthPage } from './components/auth/AuthPage';
import { EditProfilePage } from './components/onboarding/EditProfilePage';
import { AssessmentCatalogue } from './components/assessment/AssessmentCatalogue';
import { AssessmentSessionRunner } from './components/assessment/AssessmentSessionRunner';
import { PsychometricResultsDashboard } from './components/results/PsychometricResultsDashboard';
import { BadgeVerificationPage } from './components/results/BadgeVerificationPage';
import { NormGroupSelectorPage } from './components/results/NormGroupSelectorPage';
import { CareerRecommendationsView } from './components/career/CareerRecommendationsView';
import { CareerDetailPage } from './components/career/CareerDetailPage';
import { CareerComparisonPage } from './components/career/CareerComparisonPage';
import { CareerRoadmapView } from './components/career/CareerRoadmapView';
import { MockInterviewPrepPage } from './components/career/MockInterviewPrepPage';
import { ProfessionalReportPage } from './components/report/ProfessionalReportPage';
import { InstitutionalDashboard } from './components/institutional/InstitutionalDashboard';
import { GovernmentWorkforceDashboard } from './components/government/GovernmentWorkforceDashboard';
import { PlatformAdminDashboard } from './components/admin/PlatformAdminDashboard';
import { PricingTiersView } from './components/pricing/PricingTiersView';
import { SettingsPage } from './components/profile/SettingsPage';
import { CommandPalettePage } from './components/common/CommandPalettePage';
import { SecurityAuditorPage } from './components/security/SecurityAuditorPage';

// Dedicated Full Webpages for Governance & Commercial Flows
import { EthicalAiGovernancePage } from './components/pages/governance/EthicalAiGovernancePage';
import { DifStandardsPage } from './components/pages/governance/DifStandardsPage';
import { PrivacyFrameworkPage } from './components/pages/governance/PrivacyFrameworkPage';
import { YouthSafeguardingPage } from './components/pages/governance/YouthSafeguardingPage';
import { B2CIndividualPassPage } from './components/pages/commercial/B2CIndividualPassPage';
import { B2BInstitutionalLicensingPage } from './components/pages/commercial/B2BInstitutionalLicensingPage';
import { B2GNationalDeploymentPage } from './components/pages/commercial/B2GNationalDeploymentPage';
import { InstitutionalPaymentPage } from './components/pages/commercial/InstitutionalPaymentPage';
import { GovernmentConsultationPage } from './components/pages/commercial/GovernmentConsultationPage';

const DEFAULT_USER_SETTINGS: UserPlatformSettings = {
  language: 'en',
  preferredCurrency: 'USD',
  defaultNormGroupId: 'norm_tertiary_all',
  emailAlerts: true,
  careerTelemetrics: true,
  researchAnonymization: true,
  showPredictiveForecasts: true,
  compactTables: false,
  erasureRequestedAt: null,
};

const SECONDARY_SUBPAGES = new Set([
  'edit_profile',
  'settings',
  'report',
  'security_audit',
  'search',
  'norm_groups',
  'career_detail',
  'career_comparison',
  'article',
  'auth',
  'verify_badge',
]);

function loadStoredSettings(): UserPlatformSettings {
  try {
    const raw = localStorage.getItem('vantage_user_settings');
    if (!raw) return DEFAULT_USER_SETTINGS;
    return { ...DEFAULT_USER_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

function applyProfileOverrideIfMatching(profile: UserProfile): UserProfile {
  try {
    const raw = localStorage.getItem('vantage_user_profile_override');
    if (!raw) return profile;
    const override = JSON.parse(raw) as Partial<UserProfile>;
    if (override.id === profile.id || override.email === profile.email) {
      return { ...profile, ...override };
    }
    return profile;
  } catch {
    return profile;
  }
}

interface HistorySnapshot {
  view: string;
  path: string;
  authMode?: 'signin' | 'signup';
  articleSlug?: string | null;
  verifyBadgeId?: string | null;
  careerId?: string | null;
}

interface NavigateOptions {
  authMode?: 'signin' | 'signup';
  article?: BlogArticle | null;
  verifyBadgeId?: string | null;
  career?: CareerMatch | null;
  replace?: boolean;
}

function resolveInitialRoute(): ParsedRouteLocation {
  if (typeof window === 'undefined') {
    return { view: 'landing', canonicalPath: '/', wasRedirectAlias: false };
  }
  return parseLocationToRoute(window.location.pathname, window.location.search);
}

class RouteErrorBoundary extends React.Component<
  { activeKey: string; onResetHome: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { activeKey: string; onResetHome: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { activeKey: string }) {
    if (prevProps.activeKey !== this.props.activeKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full px-6 py-20 flex items-center justify-center">
          <div className="w-full max-w-md bg-slate-900 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
            <h1 className="text-lg font-bold text-white">Unable to display this page</h1>
            <p className="text-xs text-slate-400">
              Something went wrong while loading this view. You can reload or return to the home page.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-colors"
              >
                Reload
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onResetHome();
                }}
                className="px-4 py-2 text-xs font-bold bg-teal-400 hover:bg-teal-300 text-slate-950 rounded-xl transition-colors"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const initialRouteRef = useRef<ParsedRouteLocation | null>(null);
  if (!initialRouteRef.current) {
    initialRouteRef.current = resolveInitialRoute();
  }
  const initialRoute = initialRouteRef.current;

  // Navigation & Role State
  const [activeView, setActiveView] = useState<string>(initialRoute.view);
  const [previousView, setPreviousView] = useState<string>('landing');
  const [activeRole, setActiveRole] = useState<UserRole>('individual');
  const [currentCanonicalPath, setCurrentCanonicalPath] = useState<string>(initialRoute.canonicalPath);

  const activeViewRef = useRef(activeView);
  const previousViewRef = useRef(previousView);
  activeViewRef.current = activeView;
  previousViewRef.current = previousView;

  // Candidate Profile State - Starts null so Landing Page appears first for unauthenticated visitors
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isHydratingSession, setIsHydratingSession] = useState<boolean>(true);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>(
    initialRoute.authMode || 'signin'
  );
  const [preferredAuthRole, setPreferredAuthRole] = useState<UserRole>('individual');

  // Persistent Live User Settings (propagates immediately across the entire platform)
  const [userSettings, setUserSettings] = useState<UserPlatformSettings>(loadStoredSettings);

  // Pending assessment launch intent (for redirecting guests through Sign-Up first)
  const [pendingAssessmentIntent, setPendingAssessmentIntent] = useState<
    'full' | AssessmentCategory | null
  >(null);

  // Sub-page contextual selection state
  const [selectedDetailCareer, setSelectedDetailCareer] = useState<CareerMatch | null>(null);
  const [pendingDeepCareerId, setPendingDeepCareerId] = useState<string | null>(
    initialRoute.careerId || null
  );
  const [selectedComparisonIds, setSelectedComparisonIds] = useState<string[]>([]);
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(
    initialRoute.articleSlug
      ? PLATFORM_BLOG_ARTICLES.find((a) => a.slug === initialRoute.articleSlug) || null
      : null
  );
  const [aiSeedMilestones, setAiSeedMilestones] = useState<RoadmapMilestone[] | null>(null);
  const [verifyBadgeId, setVerifyBadgeId] = useState<string | null>(
    initialRoute.verifyBadgeId || null
  );

  // Campaign Invite Token context from ?invite=TOKEN
  const [activeInviteToken, setActiveInviteToken] = useState<string | null>(null);
  const [inviteContext, setInviteContext] = useState<{
    token: string;
    campaignName?: string;
    organizationName?: string;
    organizationId?: string;
  } | null>(null);

  // Master platform datasets managed by PlatformAdminDashboard & synchronized across flows (starts completely empty)
  const [masterSections, setMasterSections] = useState<AssessmentSection[]>(FULL_ASSESSMENT_SECTIONS);
  const [masterOccupations, setMasterOccupations] = useState<CareerMatch[]>([]);
  const [masterCampaigns, setMasterCampaigns] = useState<EnterpriseCampaignRecord[]>([]);
  const [masterGovIndicators, setMasterGovIndicators] =
    useState<Record<string, GovernmentWorkforceMetrics>>({});
  const [masterDifAudits, setMasterDifAudits] = useState<DifCalibrationAuditRecord[]>([]);
  const [masterSessionSummaries, setMasterSessionSummaries] = useState<AssessmentSessionSummary[]>([]);
  const [platformStats, setPlatformStats] = useState<PlatformLiveStats>({
    assessedCandidates: 0,
    partnerOrganizations: 0,
    verifiedOrganizations: 0,
    indexedOccupations: 0,
    totalUsers: 0,
    activeCampaigns: 0,
  });

  // Admin role inspection state (allows platform_superadmin to inspect any role flow without losing Admin privilege)
  const [inspectedUserLabel, setInspectedUserLabel] = useState<string | null>(null);

  const [assessmentResults, setAssessmentResults] = useState<AssessmentResultRecord | null>(null);
  const [shouldPlayResultsReveal, setShouldPlayResultsReveal] = useState(false);
  const [activeSections, setActiveSections] = useState<AssessmentSection[]>(FULL_ASSESSMENT_SECTIONS);

  // Recommendations and Target Career (reactive strictly to live assessmentResults and masterOccupations)
  const careerMatches = assessmentResults
    ? generateCareerRecommendations(assessmentResults, userProfile || undefined, masterOccupations)
    : [];
  const [targetCareer, setTargetCareer] = useState<CareerMatch | null>(null);

  // Bidirectional Browser + In-App Navigation History Stack
  const initialSnapshot: HistorySnapshot = {
    view: initialRoute.view,
    path: initialRoute.canonicalPath,
    authMode: initialRoute.authMode,
    articleSlug: initialRoute.articleSlug || null,
    verifyBadgeId: initialRoute.verifyBadgeId || null,
    careerId: initialRoute.careerId || null,
  };
  const historyStackRef = useRef<HistorySnapshot[]>([initialSnapshot]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const historyIndexRef = useRef<number>(0);

  const applyHistorySnapshot = useCallback(
    (snap: HistorySnapshot) => {
      if (!SECONDARY_SUBPAGES.has(activeViewRef.current) && activeViewRef.current !== snap.view) {
        setPreviousView(activeViewRef.current);
      }
      if (snap.authMode) {
        setAuthInitialMode(snap.authMode);
      }
      if (snap.view === 'article') {
        const matched = snap.articleSlug
          ? PLATFORM_BLOG_ARTICLES.find((a) => a.slug === snap.articleSlug) || null
          : null;
        setActiveArticle(matched);
      }
      if (snap.view === 'verify_badge') {
        setVerifyBadgeId(snap.verifyBadgeId || null);
      }
      if (snap.view === 'career_detail' && snap.careerId) {
        const foundCareer =
          masterOccupations.find((o) => o.id === snap.careerId) ||
          careerMatches.find((o) => o.id === snap.careerId) ||
          null;
        if (foundCareer) {
          setSelectedDetailCareer(foundCareer);
        } else {
          setPendingDeepCareerId(snap.careerId);
        }
      }
      setActiveView(snap.view);
      setCurrentCanonicalPath(snap.path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [masterOccupations, careerMatches]
  );

  const applyHistorySnapshotRef = useRef(applyHistorySnapshot);
  applyHistorySnapshotRef.current = applyHistorySnapshot;

  const navigateTo = useCallback(
    (nextViewInput: string, opts?: NavigateOptions) => {
      const resolvedView = nextViewInput === 'auth_signup' ? 'auth' : nextViewInput;
      const resolvedAuthMode: 'signin' | 'signup' | undefined =
        nextViewInput === 'auth_signup'
          ? 'signup'
          : opts?.authMode || (resolvedView === 'auth' ? authInitialMode : undefined);

      if (resolvedAuthMode) {
        setAuthInitialMode(resolvedAuthMode);
      }
      if (opts?.article !== undefined) {
        setActiveArticle(opts.article);
      }
      if (opts?.verifyBadgeId !== undefined) {
        setVerifyBadgeId(opts.verifyBadgeId);
      }
      if (opts?.career !== undefined) {
        setSelectedDetailCareer(opts.career);
      }

      const nextArticleSlug =
        resolvedView === 'article'
          ? opts?.article?.slug || activeArticle?.slug || null
          : null;
      const nextVerifyId =
        resolvedView === 'verify_badge'
          ? opts?.verifyBadgeId || verifyBadgeId || null
          : null;
      const nextCareerId =
        resolvedView === 'career_detail'
          ? opts?.career?.id || selectedDetailCareer?.id || null
          : null;

      const canonicalPath = buildViewPath(resolvedView, {
        authMode: resolvedAuthMode,
        articleSlug: nextArticleSlug,
        verifyBadgeId: nextVerifyId,
        careerId: nextCareerId,
      });

      if (!SECONDARY_SUBPAGES.has(activeViewRef.current) && activeViewRef.current !== resolvedView) {
        setPreviousView(activeViewRef.current);
      }

      const snapshot: HistorySnapshot = {
        view: resolvedView,
        path: canonicalPath,
        authMode: resolvedAuthMode,
        articleSlug: nextArticleSlug,
        verifyBadgeId: nextVerifyId,
        careerId: nextCareerId,
      };

      const currentSnap = historyStackRef.current[historyIndexRef.current];
      const isSameLocation =
        currentSnap &&
        currentSnap.view === snapshot.view &&
        currentSnap.path === snapshot.path &&
        currentSnap.authMode === snapshot.authMode;

      if (typeof window !== 'undefined') {
        if (opts?.replace || isSameLocation) {
          historyStackRef.current[historyIndexRef.current] = snapshot;
          window.history.replaceState(
            { vantageIdx: historyIndexRef.current, snapshot },
            '',
            canonicalPath
          );
        } else {
          const nextStack = historyStackRef.current.slice(0, historyIndexRef.current + 1);
          nextStack.push(snapshot);
          const nextIdx = nextStack.length - 1;
          historyStackRef.current = nextStack;
          historyIndexRef.current = nextIdx;
          setHistoryIndex(nextIdx);
          window.history.pushState({ vantageIdx: nextIdx, snapshot }, '', canonicalPath);
        }
      }

      setActiveView(resolvedView);
      setCurrentCanonicalPath(canonicalPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeArticle?.slug, authInitialMode, selectedDetailCareer?.id, verifyBadgeId]
  );

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < historyStackRef.current.length - 1;

  const handleHistoryBack = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    if (typeof window !== 'undefined' && typeof window.history.state?.vantageIdx === 'number') {
      // Let browser history drive popstate so native & in-app Back stay 100% in sync without double-applying
      window.history.back();
      return;
    }
    const nextIdx = historyIndexRef.current - 1;
    const targetSnap = historyStackRef.current[nextIdx];
    historyIndexRef.current = nextIdx;
    setHistoryIndex(nextIdx);
    if (targetSnap) {
      applyHistorySnapshotRef.current(targetSnap);
    }
  }, []);

  const handleHistoryForward = useCallback(() => {
    if (historyIndexRef.current >= historyStackRef.current.length - 1) return;
    if (typeof window !== 'undefined' && typeof window.history.state?.vantageIdx === 'number') {
      window.history.forward();
      return;
    }
    const nextIdx = historyIndexRef.current + 1;
    const targetSnap = historyStackRef.current[nextIdx];
    historyIndexRef.current = nextIdx;
    setHistoryIndex(nextIdx);
    if (targetSnap) {
      applyHistorySnapshotRef.current(targetSnap);
    }
  }, []);

  const navigateBack = useCallback(() => {
    if (historyIndexRef.current > 0) {
      handleHistoryBack();
      return;
    }
    const fallback =
      activeRole === 'platform_superadmin'
        ? 'admin'
        : activeRole === 'institution_admin'
          ? 'institutional'
          : activeRole === 'government_analyst'
            ? 'government'
            : userProfile
              ? 'results'
              : 'landing';
    const target =
      previousViewRef.current && !SECONDARY_SUBPAGES.has(previousViewRef.current)
        ? previousViewRef.current
        : fallback;
    navigateTo(target);
  }, [activeRole, handleHistoryBack, navigateTo, userProfile]);

  // Sync HTML document language & RTL direction whenever userSettings.language changes
  useEffect(() => {
    document.documentElement.lang = userSettings.language;
    document.documentElement.dir = userSettings.language === 'ar' ? 'rtl' : 'ltr';
  }, [userSettings.language]);

  // Resolve deep-linked /careers/:id once occupation data loads
  useEffect(() => {
    if (!pendingDeepCareerId) return;
    const match =
      masterOccupations.find((o) => o.id === pendingDeepCareerId) ||
      careerMatches.find((o) => o.id === pendingDeepCareerId);
    if (match) {
      setSelectedDetailCareer(match);
      setPendingDeepCareerId(null);
    }
  }, [pendingDeepCareerId, masterOccupations, careerMatches]);

  // Synchronize Document Title, Meta Description, Canonical, OpenGraph, Twitter & JSON-LD per page
  useEffect(() => {
    const parsedForSeo = parseLocationToRoute(currentCanonicalPath);
    syncDocumentSeo(parsedForSeo, userSettings.language, {
      articleTitle: activeArticle?.title,
      articleDescription: activeArticle?.summary,
      articleAuthor: activeArticle?.author?.name,
      articleCategory: activeArticle?.category,
      careerTitle: selectedDetailCareer?.title,
      careerDescription: selectedDetailCareer?.jobDescription,
      verifyBadgeId: verifyBadgeId || undefined,
    });
  }, [
    activeView,
    currentCanonicalPath,
    userSettings.language,
    activeArticle,
    selectedDetailCareer,
    verifyBadgeId,
    authInitialMode,
  ]);

  // Initialize root history entry and listen to browser Back/Forward (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const inviteParam = urlParams.get('invite');
    const cleanUrl = inviteParam
      ? `${initialRoute.canonicalPath}?invite=${encodeURIComponent(inviteParam)}`
      : initialRoute.canonicalPath;

    window.history.replaceState(
      { vantageIdx: 0, snapshot: historyStackRef.current[0] },
      '',
      cleanUrl
    );

    const handlePopState = (event: PopStateEvent) => {
      const stateIdx = event.state?.vantageIdx;
      if (typeof stateIdx === 'number') {
        const targetSnap = historyStackRef.current[stateIdx] || event.state?.snapshot;
        if (targetSnap) {
          if (!historyStackRef.current[stateIdx]) {
            historyStackRef.current[stateIdx] = targetSnap;
          }
          historyIndexRef.current = stateIdx;
          setHistoryIndex(stateIdx);
          applyHistorySnapshotRef.current(targetSnap);
          return;
        }
      }
      const parsed = parseLocationToRoute(window.location.pathname, window.location.search);
      applyHistorySnapshotRef.current({
        view: parsed.view,
        path: parsed.canonicalPath,
        authMode: parsed.authMode,
        articleSlug: parsed.articleSlug || null,
        verifyBadgeId: parsed.verifyBadgeId || null,
        careerId: parsed.careerId || null,
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateSettings = useCallback(
    async (patch: Partial<UserPlatformSettings>) => {
      let mergedSettings: UserPlatformSettings = DEFAULT_USER_SETTINGS;
      setUserSettings((prev) => {
        mergedSettings = { ...prev, ...patch };
        try {
          localStorage.setItem('vantage_user_settings', JSON.stringify(mergedSettings));
        } catch {
          // Ignore storage quota exceptions
        }
        return mergedSettings;
      });

      if (patch.defaultNormGroupId) {
        const nextNormId = patch.defaultNormGroupId;
        setAssessmentResults((prevResults) => {
          if (!prevResults) return prevResults;
          return applyNormGroupCalibration(prevResults, nextNormId);
        });
      }

      if (userProfile) {
        await savePlatformUserSettings({
          userId: userProfile.id,
          email: userProfile.email,
          settings: mergedSettings,
        });
      }
    },
    [userProfile]
  );

  const handleSaveProfile = useCallback(
    async (prof: UserProfile) => {
      setUserProfile(prof);
      try {
        localStorage.setItem('vantage_user_profile_override', JSON.stringify(prof));
      } catch {
        // Ignore storage quota exceptions
      }

      // Immediately recompute predictive career/education forecast on active assessment results
      setAssessmentResults((prevResults) => {
        if (!prevResults) return prevResults;
        return {
          ...prevResults,
          userId: prof.id || prevResults.userId,
          harmonicForecast: generateHarmonicPredictiveProfile(prevResults, prof),
        };
      });

      // Sync to Supabase Auth metadata & public.profiles table
      await syncUserProfileToSupabase(prof, activeRole);

      // Persist in server store across devices
      if (activeRole === 'platform_superadmin') {
        await saveAdminServerProfile(prof);
      } else {
        await registerPlatformUser({
          id: prof.id,
          role: activeRole,
          fullName: prof.fullName,
          email: prof.email,
          country: prof.country,
          city: prof.city,
          ageBand: prof.ageBand,
          currentStatus: prof.currentStatus,
          educationalBackground: prof.educationalBackground,
          targetIndustries: prof.targetIndustries,
          preferredLanguages: prof.preferredLanguages,
          extractedSkills: prof.extractedSkills,
          organizationId: prof.organizationId,
          consentAccepted: prof.consentAccepted,
          consentDate: prof.consentDate,
          settings: userSettings,
          isProfileUpdate: true,
        });
      }
    },
    [activeRole, userSettings]
  );

  const refreshPlatformBootstrap = useCallback(async () => {
    const boot = await fetchPlatformBootstrap();
    if (boot) {
      setPlatformStats(boot.stats);
      setMasterOccupations(boot.occupations || []);
      setMasterCampaigns(boot.campaigns || []);
      setMasterGovIndicators(boot.govIndicators || {});
      setMasterDifAudits(boot.difAudits || []);
      if (boot.sections && boot.sections.length > 0) {
        setMasterSections(boot.sections);
        setActiveSections(boot.sections);
      }
      const adminStore = await adminFetchServerState();
      if (adminStore) {
        setMasterSessionSummaries(adminStore.sessionSummaries || []);
      }
      return;
    }

    const summary = await fetchPublicSummary();
    if (summary) {
      setPlatformStats({
        assessedCandidates: summary.stats.assessedCandidates,
        partnerOrganizations: summary.stats.partnerOrganizations,
        verifiedOrganizations: summary.stats.verifiedOrganizations,
        indexedOccupations: summary.stats.indexedOccupations,
        totalUsers: summary.stats.totalUsers || 0,
        activeCampaigns: summary.stats.activeCampaigns,
      });
      setMasterOccupations(summary.occupations || []);
      if (summary.sections && summary.sections.length > 0) {
        setMasterSections(summary.sections);
        setActiveSections(summary.sections);
      }
    }
    setMasterCampaigns([]);
    setMasterGovIndicators({});
    setMasterDifAudits([]);
    setMasterSessionSummaries([]);
  }, []);

  // Global Cmd+K / Ctrl+K keyboard shortcut listener & Session Restoration (Admin HMAC + Supabase + Bootstrap)
  useEffect(() => {
    let isMounted = true;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (activeViewRef.current === 'search') {
          navigateBack();
        } else {
          navigateTo('search');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const hydrateSession = async () => {
      try {
        const urlVerify = new URLSearchParams(window.location.search).get('verify');
        if (urlVerify && isMounted) {
          navigateTo('verify_badge', {
            verifyBadgeId: urlVerify.trim().toUpperCase(),
            replace: true,
          });
        }

        const urlInvite = new URLSearchParams(window.location.search).get('invite');
        if (urlInvite) {
          const verified = await verifyCampaignInvitationToken(urlInvite);
          if (isMounted && verified?.valid) {
            setActiveInviteToken(urlInvite);
            setInviteContext({
              token: urlInvite,
              campaignName: verified.campaignName,
              organizationName: verified.organizationName,
              organizationId: verified.organizationId,
            });
            setPendingAssessmentIntent('full');
            setPreferredAuthRole('individual');
            navigateTo('auth', { authMode: 'signup', replace: true });
          }
        }

        await refreshPlatformBootstrap();

        // 1. Check authoritative server-signed Admin session first
        const adminSession = await restoreAdminServerSession();
        if (isMounted && adminSession.authenticated && adminSession.profile) {
          const hydratedAdmin = applyProfileOverrideIfMatching(adminSession.profile);
          setUserProfile(hydratedAdmin);
          setActiveRole('platform_superadmin');

          const remoteAdminSettings = await fetchPlatformUserSettings({
            userId: hydratedAdmin.id,
            email: hydratedAdmin.email,
          });
          if (isMounted && remoteAdminSettings) {
            const mergedSettings = { ...DEFAULT_USER_SETTINGS, ...remoteAdminSettings };
            setUserSettings(mergedSettings);
            try {
              localStorage.setItem('vantage_user_settings', JSON.stringify(mergedSettings));
            } catch {
              // Ignore storage errors
            }
          }

          await refreshPlatformBootstrap();
          return;
        }

        // 2. Otherwise check Supabase Auth session
        const { user, profile, role } = await getSupabaseCurrentUser();
        if (isMounted && user && profile) {
          const remoteProfile = await fetchPlatformUserProfile({
            userId: profile.id,
            email: profile.email,
          });
          const mergedProfile = applyProfileOverrideIfMatching(
            remoteProfile ? { ...profile, ...(remoteProfile as Partial<UserProfile>) } : profile
          );
          setUserProfile(mergedProfile);
          setActiveRole(role);

          const remoteSettings = await fetchPlatformUserSettings({
            userId: mergedProfile.id,
            email: mergedProfile.email,
          });
          if (isMounted && remoteSettings) {
            const mergedSettings = { ...DEFAULT_USER_SETTINGS, ...remoteSettings };
            setUserSettings(mergedSettings);
            try {
              localStorage.setItem('vantage_user_settings', JSON.stringify(mergedSettings));
            } catch {
              // Ignore storage errors
            }
          }

          const savedResult = await fetchAssessmentResultFromSupabase(profile.id);
          if (isMounted && savedResult) {
            setAssessmentResults({
              ...savedResult,
              harmonicForecast: generateHarmonicPredictiveProfile(savedResult, mergedProfile),
            });
          }
        }
      } catch (err) {
        console.warn('Session hydration warning:', err);
      } finally {
        if (isMounted) {
          setIsHydratingSession(false);
        }
      }
    };

    hydrateSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_IN') {
        const adminCheck = await restoreAdminServerSession();
        if (adminCheck.authenticated) return;
        const { user, profile, role } = await getSupabaseCurrentUser();
        if (isMounted && user && profile) {
          setUserProfile(applyProfileOverrideIfMatching(profile));
          setActiveRole(role);
        }
      } else if (event === 'SIGNED_OUT') {
        const adminCheck = await restoreAdminServerSession();
        if (isMounted && !adminCheck.authenticated) {
          setUserProfile(null);
          setActiveRole('individual');
        }
      }
    });

    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
      authListener.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handlers
  const handleStartFullAssessment = () => {
    if (!userProfile) {
      setPendingAssessmentIntent('full');
      setPreferredAuthRole('individual');
      navigateTo('auth', { authMode: 'signup' });
      return;
    }
    setActiveSections(masterSections);
    navigateTo('session');
  };

  const handleStartSpecificBattery = (category: AssessmentCategory) => {
    if (!userProfile) {
      setPendingAssessmentIntent(category);
      setPreferredAuthRole('individual');
      navigateTo('auth', { authMode: 'signup' });
      return;
    }
    const matched = masterSections.filter((s) => s.category === category);
    if (matched.length > 0) {
      setActiveSections(matched);
    } else {
      setActiveSections(masterSections);
    }
    navigateTo('session');
  };

  const handleAssessmentComplete = async (
    newResults: AssessmentResultRecord,
    finalResponses: CandidateResponse[]
  ) => {
    const selectedNormId = newResults.normGroupId || userSettings.defaultNormGroupId;
    const calibratedResults = applyNormGroupCalibration(
      {
        ...newResults,
        userId: userProfile?.id || newResults.userId,
      },
      selectedNormId
    );
    let activeResults: AssessmentResultRecord = {
      ...calibratedResults,
      harmonicForecast: generateHarmonicPredictiveProfile(
        calibratedResults,
        userProfile || undefined
      ),
    };

    if (userProfile) {
      const serverRes = await submitPlatformAssessment({
        responses: finalResponses,
        normGroupId: selectedNormId,
        invitationToken: activeInviteToken || undefined,
      });
      if (serverRes?.saved && serverRes.assessment) {
        activeResults = {
          ...serverRes.assessment,
          harmonicForecast: generateHarmonicPredictiveProfile(
            serverRes.assessment,
            userProfile
          ),
        };
      }
    }

    setAssessmentResults(activeResults);
    const updatedCareers = generateCareerRecommendations(
      activeResults,
      userProfile || undefined,
      masterOccupations
    );
    if (updatedCareers.length > 0) {
      setTargetCareer(updatedCareers[0]);
    }
    if (activeInviteToken) {
      setActiveInviteToken(null);
      setInviteContext(null);
    }
    await refreshPlatformBootstrap();

    setShouldPlayResultsReveal(true);
    navigateTo('results');
  };

  const handleSelectRole = (role: UserRole, view: string) => {
    if (role !== 'platform_superadmin') {
      setPreferredAuthRole(role);
    }
    navigateTo(view);
  };

  const handleAuthenticate = async (role: UserRole, profile: UserProfile) => {
    const remoteProfile =
      role !== 'platform_superadmin'
        ? await fetchPlatformUserProfile({ userId: profile.id, email: profile.email })
        : null;
    const mergedProfile = applyProfileOverrideIfMatching(
      remoteProfile ? { ...profile, ...(remoteProfile as Partial<UserProfile>) } : profile
    );
    setActiveRole(role);
    setUserProfile(mergedProfile);
    setInspectedUserLabel(null);
    void refreshPlatformBootstrap();
    if (role === 'individual') {
      void fetchAssessmentResultFromSupabase(mergedProfile.id).then((savedResult) => {
        if (savedResult) {
          setAssessmentResults({
            ...savedResult,
            harmonicForecast: generateHarmonicPredictiveProfile(savedResult, mergedProfile),
          });
        }
      });
    }

    const remoteSettings = await fetchPlatformUserSettings({
      userId: mergedProfile.id,
      email: mergedProfile.email,
    });
    if (remoteSettings) {
      const mergedSettings = { ...DEFAULT_USER_SETTINGS, ...remoteSettings };
      setUserSettings(mergedSettings);
      try {
        localStorage.setItem('vantage_user_settings', JSON.stringify(mergedSettings));
      } catch {
        // Ignore storage errors
      }
    }

    if (pendingAssessmentIntent && (role === 'individual' || role === 'platform_superadmin')) {
      const intent = pendingAssessmentIntent;
      setPendingAssessmentIntent(null);
      if (intent === 'full') {
        setActiveSections(masterSections);
      } else {
        const matched = masterSections.filter((s) => s.category === intent);
        setActiveSections(matched.length > 0 ? matched : masterSections);
      }
      navigateTo('session');
      return;
    }

    setPendingAssessmentIntent(null);
    switch (role) {
      case 'institution_admin':
        navigateTo('institutional');
        break;
      case 'government_analyst':
        navigateTo('government');
        break;
      case 'platform_superadmin':
        navigateTo('admin');
        break;
      default:
        navigateTo('results');
        break;
    }
  };

  const tr = useCallback(
    (en: string, fr: string, pt: string) => {
      if (userSettings.language === 'fr') return fr;
      if (userSettings.language === 'pt') return pt;
      return en;
    },
    [userSettings.language]
  );

  // Dedicated Full-Page Unified Sign-In & Admin Command Portal
  if (activeView === 'auth') {
    return (
      <I18nProvider
        language={userSettings.language}
        onChangeLanguage={(lang) => handleUpdateSettings({ language: lang })}
      >
        <MotionConfig reducedMotion="user">
          <AuthPage
            initialMode={authInitialMode}
            activeRole={preferredAuthRole}
            onAuthenticate={handleAuthenticate}
            platformStats={platformStats}
            inviteContext={inviteContext}
            onModeChange={(mode) => navigateTo('auth', { authMode: mode })}
            onNavigateHome={() => navigateTo('landing')}
            onNavigateToPolicy={(pol) => {
              navigateTo(pol);
            }}
          />
        </MotionConfig>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider
      language={userSettings.language}
      onChangeLanguage={(lang) => handleUpdateSettings({ language: lang })}
    >
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#0B1026] text-slate-100 flex flex-col font-sans">
      {/* Strict Minimal Top Bar */}
      <Navbar
        activeView={activeView}
        setActiveView={navigateTo}
        userProfile={userProfile}
        activeRole={activeRole}
        currentLanguage={userSettings.language}
        onSelectLanguage={(lang) => handleUpdateSettings({ language: lang })}
        onOpenCommandPalette={() => navigateTo('search')}
        onOpenAuth={(mode?: 'signin' | 'signup') => {
          navigateTo('auth', { authMode: mode || 'signin' });
        }}
        onEditProfile={() => navigateTo('edit_profile')}
        onOpenSettings={() => navigateTo('settings')}
        onLogout={async () => {
          await logoutAdminServerSession();
          await supabaseSignOut();
          try {
            localStorage.removeItem('vantage_user_profile_override');
          } catch {
            // Ignore storage errors
          }
          setInspectedUserLabel(null);
          setUserProfile(null);
          setAssessmentResults(null);
          setTargetCareer(null);
          setSelectedDetailCareer(null);
          setActiveRole('individual');
          setMasterCampaigns([]);
          setMasterGovIndicators({});
          setMasterDifAudits([]);
          setMasterSessionSummaries([]);
          void refreshPlatformBootstrap();
          navigateTo('landing');
        }}
      />

      {/* Superadmin Cross-Role Inspection Banner */}
      {userProfile && activeRole === 'platform_superadmin' && activeView !== 'admin' && (
        <div className="bg-slate-900 px-6 sm:px-8 lg:px-12 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="font-mono text-cyan-400 font-semibold">
              {tr('SUPERADMIN OVERSIGHT', 'SUPERVISION SUPERADMIN', 'SUPERVISÃO SUPERADMIN')}
            </span>
            <span>·</span>
            <span>
              {tr('Viewing', 'Consultation de l’espace', 'Visualizando o espaço')}{' '}
              <strong className="text-white">{activeView}</strong>{' '}
              {tr('workspace', '', '')}
              {inspectedUserLabel ? ` (${inspectedUserLabel})` : ''}
            </span>
          </div>
          <button
            onClick={() => {
              setInspectedUserLabel(null);
              navigateTo('admin');
            }}
            className="px-3 py-1 rounded-lg bg-cyan-400 text-slate-950 font-semibold hover:bg-cyan-300 transition-colors"
          >
            {tr('Return to Admin Platform', 'Retour à la console Admin', 'Voltar à plataforma Admin')}
          </button>
        </div>
      )}

      {/* Main Content Router (100% Full Webpages — Zero Floating Modals) */}
      <main className="flex-1">
        <RouteErrorBoundary
          activeKey={currentCanonicalPath}
          onResetHome={() => navigateTo('landing', { replace: true })}
        >
        {isHydratingSession &&
        (activeView === 'institutional' ||
          activeView === 'government' ||
          activeView === 'admin' ||
          (activeView === 'career_detail' && pendingDeepCareerId && !selectedDetailCareer)) ? (
          <div className="min-h-[65vh] flex items-center justify-center px-6">
            <div className="text-center space-y-3">
              <div className="w-8 h-8 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400 font-mono">
                {tr('Restoring workspace...', 'Chargement de l’espace...', 'A restaurar espaço...')}
              </p>
            </div>
          </div>
        ) : (
        <>
        {/* Core View: Home Landing */}
        {activeView === 'landing' && (
          <LandingView
            onStartAssessment={handleStartFullAssessment}
            onExploreCareers={() => navigateTo('careers')}
            onSelectRole={handleSelectRole}
            onOpenGovernance={() => navigateTo('gov_ethical_ai')}
            onNavigate={navigateTo}
            onSelectArticle={(article) => {
              navigateTo('article', { article });
            }}
            platformStats={platformStats}
            latestResults={assessmentResults}
            topCareer={targetCareer || careerMatches[0] || null}
            preferredCurrency={userSettings.preferredCurrency}
            language={userSettings.language}
          />
        )}

        {/* Dedicated Webpage: Scientific Publication & Article Reader */}
        {activeView === 'article' && (
          <ArticleReaderPage
            article={activeArticle}
            onBack={navigateBack}
            onNavigate={navigateTo}
          />
        )}

        {/* Dedicated Webpage: Platform Directory & Quick Search */}
        {activeView === 'search' && (
          <CommandPalettePage
            onBack={navigateBack}
            onNavigate={navigateTo}
            onSelectRole={handleSelectRole}
            onSelectCareerForRoadmap={(car) => {
              setTargetCareer(car);
              navigateTo('roadmap');
            }}
            occupations={masterOccupations}
          />
        )}

        {/* Dedicated Webpage: Edit Profile & Candidate Calibration */}
        {activeView === 'edit_profile' && (
          <EditProfilePage
            initialProfile={userProfile}
            activeRole={activeRole}
            onSaveProfile={handleSaveProfile}
            onBack={navigateBack}
            onOpenSettings={() => navigateTo('settings')}
            onViewDossier={() => navigateTo('results')}
          />
        )}

        {/* Dedicated Webpage: Account Settings, Localization & Privacy Controls */}
        {activeView === 'settings' && (
          <SettingsPage
            userProfile={userProfile}
            activeRole={activeRole}
            settings={userSettings}
            assessmentResults={assessmentResults}
            onUpdateSettings={handleUpdateSettings}
            onBack={navigateBack}
            onEditProfile={() => navigateTo('edit_profile')}
            onOpenSecurityAudit={() => navigateTo('security_audit')}
            onRequestErasure={async () => {
              if (userProfile) {
                await logSecurityAuditToSupabase(
                  'RIGHT_TO_ERASURE',
                  `profiles/${userProfile.id}`,
                  'PURGE_QUEUED',
                  userProfile.id
                );
              }
            }}
          />
        )}

        {/* Dedicated Webpage: Cryptographic Integrity & Security Assurance */}
        {activeView === 'security_audit' && (
          <SecurityAuditorPage
            onBack={navigateBack}
            onOpenSettings={() => navigateTo('settings')}
            results={assessmentResults}
            settings={userSettings}
          />
        )}

        {/* Dedicated Webpage: Printable Official Executive Assessment Report */}
        {activeView === 'report' && (
          <ProfessionalReportPage
            onBack={navigateBack}
            onStartAssessment={handleStartFullAssessment}
            onEditProfile={() => navigateTo('edit_profile')}
            results={assessmentResults}
            targetCareer={targetCareer}
            userProfile={userProfile}
            settings={userSettings}
          />
        )}

        {/* Dedicated Webpage: Psychometric Norm-Group Benchmark & Sten Curve */}
        {activeView === 'norm_groups' && (
          <NormGroupSelectorPage
            results={assessmentResults}
            defaultNormGroupId={userSettings.defaultNormGroupId}
            onSetDefaultNormGroup={(normId) => {
              handleUpdateSettings({ defaultNormGroupId: normId });
            }}
            onBack={() => navigateTo('results')}
            onStartAssessment={handleStartFullAssessment}
          />
        )}

        {/* Core Module 1: Psychometric Battery Catalogue */}
        {activeView === 'assessments' && (
          <AssessmentCatalogue
            onStartFullAssessment={handleStartFullAssessment}
            onStartSpecificBattery={handleStartSpecificBattery}
            language={userSettings.language}
          />
        )}

        {/* Assessment Session Test Runner */}
        {activeView === 'session' && (
          <AssessmentSessionRunner
            sections={activeSections}
            userId={userProfile?.id || 'usr_current'}
            normGroupId={userSettings.defaultNormGroupId}
            language={userSettings.language}
            onComplete={handleAssessmentComplete}
            onExit={() => navigateTo('assessments')}
          />
        )}

        {/* Candidate Psychometric Results & Radar Dossier */}
        {activeView === 'results' && (
          <PsychometricResultsDashboard
            results={assessmentResults}
            userProfile={userProfile}
            settings={userSettings}
            language={userSettings.language}
            topCareerTitle={targetCareer?.title || careerMatches[0]?.title}
            playRevealOnMount={shouldPlayResultsReveal}
            onDismissReveal={() => setShouldPlayResultsReveal(false)}
            onNavigateToCareers={() => navigateTo('careers')}
            onNavigateToRoadmap={() => navigateTo('roadmap')}
            onNavigateToInterviewPrep={() => navigateTo('interview_prep')}
            onOpenReport={() => navigateTo('report')}
            onOpenNormGroups={() => navigateTo('norm_groups')}
            onEditProfile={() => navigateTo('edit_profile')}
            onStartAssessment={handleStartFullAssessment}
            onOpenVerification={(id) => {
              navigateTo('verify_badge', { verifyBadgeId: id });
            }}
          />
        )}

        {/* Public Credential Verification Page (/verify, /verify/:id or ?verify=VTG-BADGE-...) */}
        {activeView === 'verify_badge' && (
          <BadgeVerificationPage
            verificationId={verifyBadgeId}
            onLookupId={(id) => navigateTo('verify_badge', { verifyBadgeId: id })}
            onBackHome={() => navigateTo(assessmentResults ? 'results' : 'landing')}
            onStartAssessment={handleStartFullAssessment}
          />
        )}

        {/* Core Module 2: Occupational Matching Engine */}
        {activeView === 'careers' && (
          <CareerRecommendationsView
            careers={careerMatches}
            results={assessmentResults}
            userProfile={userProfile}
            settings={userSettings}
            language={userSettings.language}
            onSelectCareerForRoadmap={(career) => {
              setTargetCareer(career);
              navigateTo('roadmap');
            }}
            onNavigateToRoadmap={() => navigateTo('roadmap')}
            onNavigateToInterviewPrep={(career) => {
              if (career) setTargetCareer(career);
              navigateTo('interview_prep');
            }}
            onOpenCareerDetail={(career) => {
              navigateTo('career_detail', { career });
            }}
            onOpenComparison={(ids) => {
              setSelectedComparisonIds(ids);
              navigateTo('career_comparison');
            }}
            onStartAssessment={handleStartFullAssessment}
          />
        )}

        {/* Dedicated Webpage: Deep Career Intelligence Detail */}
        {activeView === 'career_detail' && (
          <CareerDetailPage
            career={selectedDetailCareer}
            onBack={() => navigateTo('careers')}
            results={assessmentResults}
            userProfile={userProfile}
            preferredCurrency={userSettings.preferredCurrency}
            onAddToRoadmap={(career) => {
              setTargetCareer(career);
              navigateTo('roadmap');
            }}
            onPracticeInterview={(career) => {
              setTargetCareer(career);
              navigateTo('interview_prep');
            }}
            onSaveAiMilestones={(career, milestones) => {
              setTargetCareer(career);
              setAiSeedMilestones(milestones);
              navigateTo('roadmap');
            }}
          />
        )}

        {/* Dedicated Webpage: Side-by-Side Career Comparison Matrix */}
        {activeView === 'career_comparison' && (
          <CareerComparisonPage
            availableCareers={careerMatches}
            initialCareerIds={selectedComparisonIds}
            preferredCurrency={userSettings.preferredCurrency}
            onBack={() => navigateTo('careers')}
            onSelectCareerForRoadmap={(career) => {
              setTargetCareer(career);
              navigateTo('roadmap');
            }}
          />
        )}

        {/* Candidate Milestone Roadmap */}
        {activeView === 'roadmap' && (
          <CareerRoadmapView
            targetCareer={targetCareer}
            userProfile={userProfile}
            settings={userSettings}
            language={userSettings.language}
            aiSeedMilestones={aiSeedMilestones}
            onBrowseCareers={() => navigateTo('careers')}
            onOpenReport={() => navigateTo('report')}
            onPracticeInterview={(career) => {
              setTargetCareer(career);
              navigateTo('interview_prep');
            }}
          />
        )}

        {/* AI-Powered Psychometric Mock Interview Studio */}
        {activeView === 'interview_prep' && (
          <MockInterviewPrepPage
            careers={careerMatches}
            initialCareer={targetCareer || careerMatches[0] || null}
            results={assessmentResults}
            userProfile={userProfile}
            settings={userSettings}
            onOpenAuth={(mode) => navigateTo('auth', { authMode: mode || 'signin' })}
            onStartAssessment={handleStartFullAssessment}
            onBrowseCareers={() => navigateTo('careers')}
          />
        )}

        {/* Core Module 3: Institutional Talent Analytics (Role Separated, Superadmin Accessible) */}
        {activeView === 'institutional' && (
          userProfile && (activeRole === 'institution_admin' || activeRole === 'platform_superadmin') ? (
            <InstitutionalDashboard
              campaigns={masterCampaigns}
              onUpdateCampaigns={setMasterCampaigns}
              sessionSummaries={masterSessionSummaries}
              userProfile={userProfile}
              isSuperadmin={activeRole === 'platform_superadmin'}
              language={userSettings.language}
              compactTables={userSettings.compactTables}
              onCreateCampaign={async (camp) => {
                const created = await createPlatformCampaign(camp);
                await refreshPlatformBootstrap();
                return created;
              }}
            />
          ) : (
            <div className="min-h-[75vh] flex items-center justify-center px-6 py-16 text-center">
              <div className="w-full max-w-lg bg-slate-900 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6 text-left border-none">
                <div className="w-12 h-12 rounded-2xl bg-teal-400/20 text-teal-300 flex items-center justify-center text-xl font-bold font-mono">
                  🏛️
                </div>
                <div>
                  <span className="text-[10px] font-mono text-teal-400 uppercase tracking-widest font-bold block mb-1">
                    {tr('Role Partitioned Workspace', 'Espace cloisonné par rôle', 'Espaço segmentado por função')}
                  </span>
                  <h2 className="text-2xl font-extrabold text-white tracking-tight">
                    {tr(
                      'University & Corporate HR Access Required',
                      'Accès Université & RH Entreprise requis',
                      'Acesso de Universidade e RH Corporativo necessário'
                    )}
                  </h2>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {tr(
                      'The Institutional Talent Analytics Console is strictly partitioned for authorized university deans, department heads, and corporate talent directors.',
                      'La console d’analyse des talents institutionnels est strictement réservée aux doyens d’université, chefs de département et directeurs des talents autorisés.',
                      'A consola institucional de análise de talentos é estritamente reservada a diretores universitários, chefes de departamento e diretores de talento autorizados.'
                    )}
                  </p>
                </div>

                <div className="p-4 bg-slate-950/70 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>{tr('Required Role:', 'Rôle requis :', 'Função necessária:')}</span>
                    <span className="text-teal-400 font-bold font-mono uppercase">
                      {tr('University & Enterprise HR (B2B)', 'Université & RH Entreprise (B2B)', 'Universidade e RH Corporativo (B2B)')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>{tr('Current Access:', 'Accès actuel :', 'Acesso atual:')}</span>
                    <span className="text-slate-200 font-mono">
                      {userProfile
                        ? tr(`Authenticated as ${activeRole}`, `Authentifié en tant que ${activeRole}`, `Autenticado como ${activeRole}`)
                        : tr('Unauthenticated Guest', 'Visiteur non authentifié', 'Visitante não autenticado')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={() => {
                      setPreferredAuthRole('institution_admin');
                      setAuthInitialMode('signin');
                      navigateTo('auth');
                    }}
                    className="flex-1 py-3 px-4 text-xs font-bold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors text-center"
                  >
                    {tr('Sign In as University / HR →', 'Connexion Université / RH →', 'Entrar como Universidade / RH →')}
                  </button>
                  <button
                    onClick={() => navigateTo('landing')}
                    className="py-3 px-4 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 rounded-xl transition-colors text-center"
                  >
                    {tr('Return Home', 'Retour à l’accueil', 'Voltar ao início')}
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {/* Core Module 4: National Labor Market Intelligence (Role Separated, Superadmin Accessible) */}
        {activeView === 'government' && (
          userProfile && (activeRole === 'government_analyst' || activeRole === 'platform_superadmin') ? (
            <GovernmentWorkforceDashboard
              govIndicators={masterGovIndicators}
              compactTables={userSettings.compactTables}
              language={userSettings.language}
            />
          ) : (
            <div className="min-h-[75vh] flex items-center justify-center px-6 py-16 text-center">
              <div className="w-full max-w-lg bg-slate-900 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6 text-left border-none">
                <div className="w-12 h-12 rounded-2xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center text-xl font-bold font-mono">
                  🌍
                </div>
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold block mb-1">
                    {tr('Role Partitioned Workspace', 'Espace cloisonné par rôle', 'Espaço segmentado por função')}
                  </span>
                  <h2 className="text-2xl font-extrabold text-white tracking-tight">
                    {tr(
                      'Government Analyst Access Required',
                      'Accès Analyste gouvernemental requis',
                      'Acesso de Analista Governamental necessário'
                    )}
                  </h2>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {tr(
                      'The National Workforce Intelligence Platform is strictly partitioned for authorized Ministry of Labour, TVET, and national planning authorities.',
                      'La plateforme nationale de renseignement sur la main-d’œuvre est strictement réservée aux ministères du Travail, à l’EFTP et aux autorités nationales de planification.',
                      'A plataforma nacional de inteligência laboral é estritamente reservada aos Ministérios do Trabalho, ensino técnico e autoridades nacionais de planeamento.'
                    )}
                  </p>
                </div>

                <div className="p-4 bg-slate-950/70 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>{tr('Required Role:', 'Rôle requis :', 'Função necessária:')}</span>
                    <span className="text-emerald-400 font-bold font-mono uppercase">
                      {tr('Ministry of Labour / TVET (B2G)', 'Ministère du Travail / EFTP (B2G)', 'Ministério do Trabalho / EFTP (B2G)')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>{tr('Current Access:', 'Accès actuel :', 'Acesso atual:')}</span>
                    <span className="text-slate-200 font-mono">
                      {userProfile
                        ? tr(`Authenticated as ${activeRole}`, `Authentifié en tant que ${activeRole}`, `Autenticado como ${activeRole}`)
                        : tr('Unauthenticated Guest', 'Visiteur non authentifié', 'Visitante não autenticado')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={() => {
                      setPreferredAuthRole('government_analyst');
                      setAuthInitialMode('signin');
                      navigateTo('auth');
                    }}
                    className="flex-1 py-3 px-4 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors text-center"
                  >
                    {tr('Sign In as Ministry Analyst →', 'Connexion Analyste ministériel →', 'Entrar como Analista Ministerial →')}
                  </button>
                  <button
                    onClick={() => navigateTo('landing')}
                    className="py-3 px-4 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 rounded-xl transition-colors text-center"
                  >
                    {tr('Return Home', 'Retour à l’accueil', 'Voltar ao início')}
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {/* Governance & Psychometrics Superadmin (Role Separated) */}
        {activeView === 'admin' && (
          userProfile && activeRole === 'platform_superadmin' ? (
            <PlatformAdminDashboard
              sections={masterSections}
              onUpdateSections={(updated) => {
                setMasterSections(updated);
                setActiveSections(updated);
              }}
              occupations={masterOccupations}
              onUpdateOccupations={(updated) => {
                setMasterOccupations(updated);
                if (updated.length > 0 && targetCareer && !updated.find((o) => o.id === targetCareer.id)) {
                  setTargetCareer(updated[0]);
                } else if (updated.length === 0) {
                  setTargetCareer(null);
                }
              }}
              campaigns={masterCampaigns}
              onUpdateCampaigns={setMasterCampaigns}
              govIndicators={masterGovIndicators}
              onUpdateGovIndicators={setMasterGovIndicators}
              compactTables={userSettings.compactTables}
              onInspectRoleWorkspace={(_targetRole, targetView, impersonatedUser?: AdminUserRecord) => {
                setInspectedUserLabel(
                  impersonatedUser ? `${impersonatedUser.fullName} · ${impersonatedUser.role}` : _targetRole
                );
                navigateTo(targetView);
              }}
              onPlatformCleared={() => {
                setAssessmentResults(null);
                setTargetCareer(null);
                setSelectedDetailCareer(null);
                setMasterOccupations([]);
                setMasterCampaigns([]);
                setMasterGovIndicators({});
                setMasterDifAudits([]);
                setMasterSessionSummaries([]);
                refreshPlatformBootstrap();
              }}
            />
          ) : (
            <div className="min-h-[75vh] flex items-center justify-center px-6 py-16 text-center">
              <div className="w-full max-w-lg bg-slate-900 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6 text-left border-none">
                <div className="w-12 h-12 rounded-2xl bg-cyan-400/20 text-cyan-300 flex items-center justify-center text-xl font-bold font-mono">
                  ⚙️
                </div>
                <div>
                  <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest font-bold block mb-1">
                    {tr('Role Partitioned Workspace', 'Espace cloisonné par rôle', 'Espaço segmentado por função')}
                  </span>
                  <h2 className="text-2xl font-extrabold text-white tracking-tight">
                    {tr(
                      'Psychometrics & Governance Admin Required',
                      'Accès Admin Psychométrie & Gouvernance requis',
                      'Acesso Admin de Psicometria e Governança necessário'
                    )}
                  </h2>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {tr(
                      'This administrative console controls Item Response Theory (IRT) parameter calibration, Differential Item Functioning (DIF) monitors, and test validity auditing.',
                      'Cette console administrative gère l’étalonnage des paramètres de la théorie de réponse aux items (TRI), le suivi du fonctionnement différentiel des items (DIF) et l’audit de validité.',
                      'Esta consola administrativa controla a calibração de parâmetros da Teoria de Resposta ao Item (TRI), monitores de Funcionamento Diferencial do Item (DIF) e auditoria de validade.'
                    )}
                  </p>
                </div>

                <div className="p-4 bg-slate-950/70 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>{tr('Required Role:', 'Rôle requis :', 'Função necessária:')}</span>
                    <span className="text-cyan-400 font-bold font-mono uppercase">
                      {tr('Platform Superadmin & Governance', 'Superadmin Plateforme & Gouvernance', 'Superadmin da Plataforma e Governança')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>{tr('Current Access:', 'Accès actuel :', 'Acesso atual:')}</span>
                    <span className="text-slate-200 font-mono">
                      {userProfile
                        ? tr(`Authenticated as ${activeRole}`, `Authentifié en tant que ${activeRole}`, `Autenticado como ${activeRole}`)
                        : tr('Unauthenticated Guest', 'Visiteur non authentifié', 'Visitante não autenticado')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={() => {
                      setAuthInitialMode('signin');
                      navigateTo('auth');
                    }}
                    className="flex-1 py-3 px-4 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors text-center"
                  >
                    {tr('Sign In via Unified Portal →', 'Connexion via le portail unifié →', 'Entrar pelo portal unificado →')}
                  </button>
                  <button
                    onClick={() => navigateTo('landing')}
                    className="py-3 px-4 text-xs font-semibold text-slate-300 hover:text-white bg-slate-950 rounded-xl transition-colors text-center"
                  >
                    {tr('Return Home', 'Retour à l’accueil', 'Voltar ao início')}
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {/* General Commercial Plans Overview */}
        {activeView === 'pricing' && (
          <PricingTiersView
            preferredCurrency={userSettings.preferredCurrency}
            onSelectPlan={(plan) => {
              if (plan.includes('Individual')) {
                navigateTo('commercial_b2c');
              } else if (plan.includes('Institutional')) {
                navigateTo('institutional_payment');
              } else {
                navigateTo('government_consultation');
              }
            }}
            onNavigate={navigateTo}
          />
        )}

        {/* Governance Link 1: Ethical AI & Psychometric Governance */}
        {activeView === 'gov_ethical_ai' && (
          <EthicalAiGovernancePage
            onNavigate={navigateTo}
            onStartAssessment={handleStartFullAssessment}
          />
        )}

        {/* Governance Link 2: Differential Item Functioning (DIF) Standards */}
        {activeView === 'gov_dif_standards' && (
          <DifStandardsPage
            difAudits={masterDifAudits}
            onNavigate={navigateTo}
          />
        )}

        {/* Governance Link 3: POPIA, NDPA & GDPR Privacy Framework */}
        {activeView === 'gov_privacy_framework' && (
          <PrivacyFrameworkPage onNavigate={navigateTo} />
        )}

        {/* Governance Link 4: Youth & Minor Safeguarding Policy */}
        {activeView === 'gov_youth_safeguarding' && (
          <YouthSafeguardingPage onNavigate={navigateTo} />
        )}

        {/* Commercial Link 1: B2C Individual Career Pass */}
        {activeView === 'commercial_b2c' && (
          <B2CIndividualPassPage
            onNavigate={navigateTo}
            onStartAssessment={handleStartFullAssessment}
          />
        )}

        {/* Commercial Link 2: B2B University & Corporate Licensing */}
        {activeView === 'commercial_b2b' && (
          <B2BInstitutionalLicensingPage
            onNavigate={navigateTo}
            onOpenInstitutionalConsole={() => {
              setPreferredAuthRole('institution_admin');
              navigateTo('institutional');
            }}
          />
        )}

        {/* Commercial Link 3: B2G National Deployment Agreements */}
        {activeView === 'commercial_b2g' && (
          <B2GNationalDeploymentPage
            onNavigate={navigateTo}
            onOpenGovernmentConsole={() => {
              setPreferredAuthRole('government_analyst');
              navigateTo('government');
            }}
          />
        )}

        {/* Dedicated Institutional License Payment Checkout Page (MPESA, EFT, Bank Wire, Google Pay) */}
        {activeView === 'institutional_payment' && (
          <InstitutionalPaymentPage
            onPaymentSuccess={() => {
              refreshPlatformBootstrap();
            }}
            onNavigate={(v) => {
              if (v === 'institutional' && (!userProfile || (activeRole !== 'institution_admin' && activeRole !== 'platform_superadmin'))) {
                setPreferredAuthRole('institution_admin');
                navigateTo('auth', { authMode: 'signin' });
              } else if (v === 'auth') {
                navigateTo('auth', { authMode: 'signin' });
              } else {
                navigateTo(v);
              }
            }}
          />
        )}

        {/* Dedicated Government Consultation Proposal Request Page */}
        {activeView === 'government_consultation' && (
          <GovernmentConsultationPage
            onNavigate={navigateTo}
            onOpenGovernmentConsole={() => {
              setPreferredAuthRole('government_analyst');
              navigateTo('government');
            }}
          />
        )}
        </>
        )}
        </RouteErrorBoundary>
      </main>

      {/* Editorial Footer */}
      <Footer
        onOpenGovernance={() => navigateTo('gov_ethical_ai')}
        setActiveView={navigateTo}
        currentLanguage={userSettings.language}
        onSelectLanguage={(lang) => handleUpdateSettings({ language: lang })}
      />
      </div>
      </MotionConfig>
    </I18nProvider>
  );
}
