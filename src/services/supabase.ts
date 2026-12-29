/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Supabase Client & Backend Database Integration Service
 * Configured with live project credentials for Project "Vantage" (xlsyepfvlwwwaovivlaw).
 */

import { createClient } from '@supabase/supabase-js';
import {
  UserProfile,
  UserRole,
  AssessmentResultRecord,
  CandidateResponse,
  CareerMatch,
  RoadmapMilestone,
  AdminUserRecord,
  OrganizationRecord,
  OrgMemberRecord,
  EnterpriseCampaignRecord,
  CampaignInvitationRecord,
  CommercialIntakeRecord,
  DifCalibrationAuditRecord,
  SecurityAuditLogRecord,
  AssessmentSection,
  AssessmentQuestion,
  GovernmentWorkforceMetrics,
  UserPlatformSettings,
} from '../types';

function sanitizeClientEnv(value: string | undefined, fallback: string): string {
  const cleaned = String(value ?? '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
  return cleaned || fallback;
}

function normalizeSupabaseNetworkError(err: unknown, fallbackMessage: string): Error {
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (/failed to fetch|load failed|networkerror/i.test(message)) {
    return new Error(
      'Unable to reach the authentication service. Please check your internet connection, disable any strict ad-blocker, and confirm VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured cleanly in your hosting environment.'
    );
  }
  return new Error(message || fallbackMessage);
}

// Supabase Project Credentials
export const SUPABASE_URL = sanitizeClientEnv(
  import.meta.env.VITE_SUPABASE_URL,
  'https://xlsyepfvlwwwaovivlaw.supabase.co'
).replace(/\/+$/, '');
export const SUPABASE_ANON_KEY = sanitizeClientEnv(
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhsc3llcGZ2bHd3d2Fvdml2bGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzMTcxODksImV4cCI6MjEwOTg5MzE4OX0.O7Qs5mKxYs_LLGK-9Kw57TvBYl42LUWjLSU89MRVAc0'
);
export const SUPABASE_PUBLISHABLE_KEY = sanitizeClientEnv(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  'sb_publishable_xWC-LRds0LCnXdNAWAzz1w_J5WwluaD'
);

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// In-memory signed server session token (never stored in localStorage/sessionStorage)
let memoryUserSessionToken: string | null = null;

export function setInMemoryUserSessionToken(token: string | null) {
  memoryUserSessionToken = token;
}

export function getAuthRequestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (memoryUserSessionToken) {
    headers['X-Vantage-Session'] = memoryUserSessionToken;
  }
  return headers;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. UNIFIED AUTHENTICATION & ADMIN COMMAND SESSION SERVICES
// ─────────────────────────────────────────────────────────────────────────────

export const ADMIN_COMMAND_EMAIL = 'services@cognisacra.co.za';

export async function checkAdminSetupStatus(): Promise<{
  adminConfigured: boolean;
  needsAdminSetup: boolean;
}> {
  try {
    const res = await fetch('/api/auth/admin-setup-status', { credentials: 'include' });
    if (!res.ok) return { adminConfigured: false, needsAdminSetup: false };
    const data = await res.json();
    return {
      adminConfigured: Boolean(data?.adminConfigured),
      needsAdminSetup: Boolean(data?.needsAdminSetup),
    };
  } catch {
    return { adminConfigured: false, needsAdminSetup: false };
  }
}

export async function exchangeServerUserSession(params: {
  supabaseAccessToken?: string;
  userId?: string;
  email?: string;
}): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/user-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.token) {
      setInMemoryUserSessionToken(data.token);
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AuthSignUpPayload {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  country?: string;
  organization?: string;
}

export interface AdminRuntimeTelemetry {
  status: string;
  uptimeSeconds: number;
  memoryMb: number;
  activeRateLimitBuckets: number;
  blockedAdminIps: number;
  geminiConfigured: boolean;
  openaiConfigured?: boolean;
  supabaseServiceRoleConfigured?: boolean;
  adminIdentity: string;
  timestamp: string;
}

/**
 * Verifies unified credentials against the Admin Command server gate first,
 * and falls through to Supabase GoTrue for standard user accounts.
 */
export async function unifiedLogin(
  rawEmail: string,
  password: string
): Promise<{
  user: any;
  profile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  error: Error | null;
}> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !password) {
    return {
      user: null,
      profile: null,
      role: 'individual',
      isAdmin: false,
      error: new Error('Email address and password are required.'),
    };
  }

  try {
    const serverRes = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    const serverData = await serverRes.json().catch(() => ({}));

    // Handle explicit server-side Admin authentication & brute-force rejection
    if (serverData?.isAdmin) {
      if (!serverRes.ok || !serverData?.authenticated || !serverData?.profile) {
        const err: any = new Error(
          serverData?.error || 'Invalid administrator credentials. Access denied.'
        );
        err.needsAdminSetup = Boolean(serverData?.needsAdminSetup);
        return {
          user: null,
          profile: null,
          role: 'individual',
          isAdmin: true,
          error: err,
        };
      }

      // Non-blocking background sync with Supabase Auth if the admin account also exists in GoTrue
      try {
        await supabase.auth.signInWithPassword({ email, password });
      } catch {
        // Admin server session cookie remains authoritative for Governance Control
      }

      return {
        user: { id: serverData.profile.id, email: serverData.profile.email },
        profile: serverData.profile as UserProfile,
        role: 'platform_superadmin',
        isAdmin: true,
        error: null,
      };
    }
  } catch (networkErr) {
    // If client tries admin login while backend auth server is unreachable, fail closed
    if (email === ADMIN_COMMAND_EMAIL || email.endsWith('@cognisacra.co.za')) {
      return {
        user: null,
        profile: null,
        role: 'individual',
        isAdmin: true,
        error: new Error('Unable to reach authentication server to verify administrator credentials.'),
      };
    }
  }

  // Standard user authentication via Supabase Auth
  const res = await supabaseSignIn(email, password);
  // Defense-in-depth: never allow client metadata to grant platform_superadmin outside /api/auth/login
  const safeRole: UserRole = res.role === 'platform_superadmin' ? 'individual' : res.role;
  return {
    user: res.user,
    profile: res.profile,
    role: safeRole,
    isAdmin: false,
    error: res.error,
  };
}

/**
 * Restores an active cryptographic Admin Command session from the HttpOnly server cookie.
 */
export async function restoreAdminServerSession(): Promise<{
  authenticated: boolean;
  profile: UserProfile | null;
  role: UserRole;
}> {
  try {
    const res = await fetch('/api/auth/admin-session', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return { authenticated: false, profile: null, role: 'individual' };
    const data = await res.json();
    if (data?.authenticated && data?.profile && data?.role === 'platform_superadmin') {
      return {
        authenticated: true,
        profile: data.profile as UserProfile,
        role: 'platform_superadmin',
      };
    }
    return { authenticated: false, profile: null, role: 'individual' };
  } catch {
    return { authenticated: false, profile: null, role: 'individual' };
  }
}

/**
 * Revokes the cryptographic Admin Command session cookie on the server.
 */
export async function logoutAdminServerSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Non-blocking logout cleanup
  }
}

/**
 * Fetches live runtime security telemetry (requires active Admin session cookie).
 */
export async function fetchAdminRuntimeTelemetry(): Promise<AdminRuntimeTelemetry | null> {
  try {
    const res = await fetch('/api/admin/telemetry', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return null;
    return (await res.json()) as AdminRuntimeTelemetry;
  } catch {
    return null;
  }
}

/**
 * Dispatches a real password recovery link via Supabase Auth.
 */
export async function supabaseResetPassword(email: string): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    return { error: error ? new Error(error.message) : null };
  } catch (err: any) {
    return { error: new Error(err?.message || 'Unable to send password recovery email.') };
  }
}

/**
 * Signs up a new user with Supabase Auth and provisions their profile record.
 * Public signup strictly enforces non-admin roles.
 */
export async function supabaseSignUp(payload: AuthSignUpPayload): Promise<{
  user: any;
  profile: UserProfile | null;
  requiresEmailConfirmation: boolean;
  error: Error | null;
}> {
  const normalizedEmail = payload.email.trim().toLowerCase();
  if (normalizedEmail === ADMIN_COMMAND_EMAIL) {
    return {
      user: null,
      profile: null,
      requiresEmailConfirmation: false,
      error: new Error('This administrator email is reserved and cannot be registered publicly.'),
    };
  }

  // Public self-registration ALWAYS creates an unprivileged 'individual' account.
  // Institutional & Ministry roles are granted solely by verified admins.
  const safeRole: UserRole = 'individual';

  try {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName,
          country: payload.country || 'Ghana',
        },
      },
    });

    if (error) {
      return {
        user: null,
        profile: null,
        requiresEmailConfirmation: false,
        error: normalizeSupabaseNetworkError(error, 'Registration failed.'),
      };
    }

    const requiresEmailConfirmation = !data.session;
    const userId = data.user?.id || '';
    const profile: UserProfile = {
      id: userId,
      fullName: payload.fullName,
      email: normalizedEmail,
      country: payload.country || 'South Africa',
      city: '',
      ageBand: '19-24 (University/Grad)',
      currentStatus: 'Graduate',
      educationalBackground: '',
      targetIndustries: [],
      preferredLanguages: ['English'],
      organizationId: undefined,
      consentAccepted: true,
      consentDate: new Date().toISOString(),
    };

    // Immediately mint server session token if email confirmation isn't pending
    if (data.session?.access_token && data.user?.email) {
      await exchangeServerUserSession({
        supabaseAccessToken: data.session.access_token,
        userId: data.user.id,
        email: data.user.email,
      });
    }

    // Attempt to upsert the profile into public.profiles when session exists (always default role)
    if (data.user?.id && data.session) {
      await supabase
        .from('profiles')
        .upsert({
          id: data.user.id,
          role: safeRole,
          full_name: payload.fullName,
          email: normalizedEmail,
          country: payload.country || 'Ghana',
          educational_background: '',
          consent_accepted: true,
          consent_date: new Date().toISOString(),
        })
        .select()
        .single();
    }

    return { user: data.user, profile, requiresEmailConfirmation, error: null };
  } catch (err: any) {
    return {
      user: null,
      profile: null,
      requiresEmailConfirmation: false,
      error: normalizeSupabaseNetworkError(err, 'Registration failed.'),
    };
  }
}

/**
 * Signs in an existing user with Supabase Auth email and password.
 */
export async function supabaseSignIn(
  email: string,
  password: string
): Promise<{ user: any; profile: UserProfile | null; role: UserRole; error: Error | null }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return {
        user: null,
        profile: null,
        role: 'individual',
        error: normalizeSupabaseNetworkError(error, 'Sign-in failed.'),
      };
    }

    // Trust ONLY the authoritative database profiles.role column (never client user_metadata)
    let role: UserRole = 'individual';
    let profile: UserProfile | null = null;

    if (data.user?.id) {
      const { data: dbProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (dbProfile) {
        const dbRole = dbProfile.role as UserRole;
        role = dbRole === 'platform_superadmin' ? 'individual' : dbRole;
        profile = {
          id: dbProfile.id,
          fullName: dbProfile.full_name,
          email: dbProfile.email,
          country: dbProfile.country,
          city: dbProfile.city || '',
          ageBand: (dbProfile.age_band as any) || '19-24 (University/Grad)',
          currentStatus: (dbProfile.current_status as any) || 'Graduate',
          educationalBackground: dbProfile.educational_background || '',
          targetIndustries: dbProfile.target_industries || [],
          preferredLanguages: dbProfile.preferred_languages || ['English'],
          organizationId: dbProfile.organization_id,
          consentAccepted: dbProfile.consent_accepted ?? true,
          consentDate: dbProfile.consent_date || new Date().toISOString(),
        };
      }
    }

    if (!profile && data.user) {
      profile = {
        id: data.user.id,
        fullName:
          data.user.user_metadata?.full_name ||
          email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        email: data.user.email || email,
        country: data.user.user_metadata?.country || 'South Africa',
        city: '',
        ageBand: '19-24 (University/Grad)',
        currentStatus: 'Graduate',
        educationalBackground: '',
        targetIndustries: [],
        preferredLanguages: ['English'],
        consentAccepted: true,
        consentDate: new Date().toISOString(),
      };
    }

    if (data.session?.access_token && data.user?.email) {
      await exchangeServerUserSession({
        supabaseAccessToken: data.session.access_token,
        userId: data.user.id,
        email: data.user.email,
      });
    }

    return { user: data.user, profile, role, error: null };
  } catch (err: any) {
    return {
      user: null,
      profile: null,
      role: 'individual',
      error: normalizeSupabaseNetworkError(err, 'Sign-in failed.'),
    };
  }
}

/**
 * Initiates Supabase OAuth authentication for Google Workspace or Microsoft.
 */
export async function supabaseOAuthSignIn(
  provider: 'google' | 'azure'
): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
      },
    });
    return { error: error ? new Error(error.message) : null };
  } catch (err: any) {
    return { error: new Error(err?.message || 'OAuth authentication failed.') };
  }
}

/**
 * Signs out from both Supabase Auth and the Admin Command server session.
 */
export async function supabaseSignOut(): Promise<void> {
  try {
    setInMemoryUserSessionToken(null);
    await Promise.all([supabase.auth.signOut(), logoutAdminServerSession()]);
  } catch (err) {
    console.error('Error during signOut:', err);
  }
}

/**
 * Retrieves the current authenticated user and profile from Supabase.
 */
export async function getSupabaseCurrentUser(): Promise<{
  user: any;
  profile: UserProfile | null;
  role: UserRole;
}> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { user: null, profile: null, role: 'individual' };
    }

    if (session?.access_token && user.email) {
      await exchangeServerUserSession({
        supabaseAccessToken: session.access_token,
        userId: user.id,
        email: user.email,
      });
    }

    // Trust ONLY the authoritative database profiles.role column
    let role: UserRole = 'individual';
    let profile: UserProfile | null = null;

    const { data: dbProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (dbProfile) {
      const dbRole = dbProfile.role as UserRole;
      role = dbRole === 'platform_superadmin' ? 'individual' : dbRole;
      profile = {
        id: dbProfile.id,
        fullName: dbProfile.full_name,
        email: dbProfile.email,
        country: dbProfile.country,
        city: dbProfile.city || '',
        ageBand: (dbProfile.age_band as any) || '19-24 (University/Grad)',
        currentStatus: (dbProfile.current_status as any) || 'Graduate',
        educationalBackground: dbProfile.educational_background || '',
        targetIndustries: dbProfile.target_industries || [],
        preferredLanguages: dbProfile.preferred_languages || ['English'],
        extractedSkills: dbProfile.extracted_skills || [],
        organizationId: dbProfile.organization_id,
        consentAccepted: dbProfile.consent_accepted ?? true,
        consentDate: dbProfile.consent_date || new Date().toISOString(),
      };
    }

    return { user, profile, role };
  } catch (err) {
    console.error('Error fetching Supabase current user:', err);
    return { user: null, profile: null, role: 'individual' };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. DATABASE & ASSESSMENT PERSISTENCE
// -----------------------------------------------------------------------------

/**
 * Saves candidate response items into Supabase public.candidate_responses
 */
export async function saveAssessmentResponsesToSupabase(
  sessionId: string,
  userId: string,
  responses: CandidateResponse[]
): Promise<boolean> {
  try {
    const payload = responses.map((r) => ({
      session_id: sessionId,
      user_id: userId,
      question_id: r.questionId,
      category: r.category,
      dimension: r.dimension,
      selected_option_id: r.selectedOptionId,
      numeric_value: r.numericValue,
      reaction_time_ms: r.reactionTimeMs,
      recorded_at: r.timestamp || new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('candidate_responses')
      .upsert(payload, { onConflict: 'session_id, question_id' });

    if (error) {
      console.warn('Supabase candidate_responses insert error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Error saving responses to Supabase:', err);
    return false;
  }
}

/**
 * Assessment results are computed and persisted exclusively by the server (/api/platform/assessments)
 * using the service role. Browser-direct inserts into assessment_results are blocked by RLS.
 */
export async function fetchAssessmentResultFromSupabase(
  userId: string
): Promise<AssessmentResultRecord | null> {
  try {
    // Prefer authoritative server-verified assessment record first
    const serverAssessments = await fetchPlatformAssessments();
    if (serverAssessments?.assessments?.length) {
      return serverAssessments.assessments[0];
    }

    const { data, error } = await supabase
      .from('assessment_results')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.session_id || data.id,
      userId: data.user_id,
      completedAt: data.completed_at,
      assessmentVersion: data.assessment_version,
      validity: data.validity,
      bigFive: data.big_five,
      riasec: data.riasec,
      cognitive: data.cognitive,
      careerValues: data.career_values || [],
      skills: data.skills || [],
      sha256Checksum: data.sha256_checksum || undefined,
    };
  } catch (err) {
    console.error('Error loading result from Supabase:', err);
    return null;
  }
}

/**
 * Saves career roadmap milestones for a user into Supabase public.career_roadmaps
 */
export async function saveRoadmapMilestonesToSupabase(
  userId: string,
  occupationId: string,
  milestones: RoadmapMilestone[]
): Promise<boolean> {
  try {
    const records = milestones.map((m, index) => ({
      user_id: userId,
      occupation_id: occupationId,
      phase: m.phase,
      title: m.title,
      description: m.description,
      category: m.category,
      completed: m.completed,
      resource_link: m.resourceLink,
      order_index: index,
    }));

    const { error } = await supabase.from('career_roadmaps').upsert(records);
    if (error) {
      console.warn('Supabase career_roadmaps upsert warning:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Error saving roadmap to Supabase:', err);
    return false;
  }
}

/**
 * Fetches assessment sections from Supabase public.assessment_sections
 */
export async function fetchAssessmentSectionsFromSupabase(): Promise<any[] | null> {
  try {
    const { data, error } = await supabase
      .from('assessment_sections')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return data;
  } catch (err) {
    console.error('Error fetching assessment sections from Supabase:', err);
    return null;
  }
}

/**
 * Fetches occupations from Supabase public.occupations
 */
export async function fetchOccupationsFromSupabase(): Promise<any[] | null> {
  try {
    const { data, error } = await supabase
      .from('occupations')
      .select('*')
      .order('title', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return data;
  } catch (err) {
    console.error('Error fetching occupations from Supabase:', err);
    return null;
  }
}

/**
 * Logs a statutory security or audit trail event to Supabase public.security_audit_logs
 */
export async function logSecurityAuditToSupabase(
  eventType: string,
  targetEntity: string,
  status: string = 'SUCCESS',
  userId?: string
): Promise<void> {
  try {
    await supabase.from('security_audit_logs').insert({
      user_id: userId || null,
      actor: userId ? `user.${userId}` : 'anonymous',
      event_type: eventType,
      target_entity: targetEntity,
      status,
      statutory_basis: 'POPIA Section 11 & GDPR Article 22',
    });
  } catch (err) {
    // Non-blocking telemetry
    console.warn('Supabase security log warning:', err);
  }
}

/**
 * Checks connection health to the Supabase project
 */
export async function checkSupabaseHealth(): Promise<{
  connected: boolean;
  project: string;
  url: string;
  error?: string;
}> {
  try {
    const { error } = await supabase.from('organizations').select('count', { count: 'exact', head: true });
    if (error && error.code !== 'PGRST116') {
      return {
        connected: false,
        project: 'Vantage (xlsyepfvlwwwaovivlaw)',
        url: SUPABASE_URL,
        error: error.message,
      };
    }
    return {
      connected: true,
      project: 'Vantage (xlsyepfvlwwwaovivlaw)',
      url: SUPABASE_URL,
    };
  } catch (err: any) {
    return {
      connected: false,
      project: 'Vantage (xlsyepfvlwwwaovivlaw)',
      url: SUPABASE_URL,
      error: err.message,
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. PLATFORM SUPERADMIN CRUD SERVICES (1:1 with supabase/schema.sql)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetch all user profiles across all 4 roles (requires platform_superadmin RLS or returns empty array)
 */
export async function adminFetchAllProfiles(): Promise<{ data: AdminUserRecord[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*, organizations(name)')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return { data: null, error: error?.message };
    }

    const mapped: AdminUserRecord[] = data.map((row: any) => ({
      id: row.id,
      role: row.role as UserRole,
      fullName: row.full_name,
      email: row.email,
      country: row.country || 'South Africa',
      city: row.city || '',
      ageBand: row.age_band || '',
      currentStatus: row.current_status || '',
      educationalBackground: row.educational_background || '',
      organizationId: row.organization_id,
      organizationName: row.organizations?.name || undefined,
      consentAccepted: row.consent_accepted ?? true,
      consentDate: row.consent_date || row.created_at,
      createdAt: row.created_at,
      accountStatus: row.consent_accepted === false ? 'suspended' : 'active',
    }));

    return { data: mapped };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

/**
 * Update a user's role, organization assignment, or profile metadata
 */
export async function adminUpdateUserProfile(user: AdminUserRecord): Promise<{ synced: boolean; error?: string }> {
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id);
    if (!isUuid) {
      await logSecurityAuditToSupabase('ADMIN_USER_UPDATE', `profiles/${user.id}`, 'LOCAL_SYNC');
      return { synced: false };
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        role: user.role,
        full_name: user.fullName,
        country: user.country,
        city: user.city,
        educational_background: user.educationalBackground,
        organization_id: user.organizationId || null,
        consent_accepted: user.consentAccepted,
      })
      .eq('id', user.id);

    await logSecurityAuditToSupabase(
      'ADMIN_ROLE_UPDATED',
      `profiles/${user.id} (${user.role})`,
      error ? 'FALLBACK' : 'SUCCESS'
    );

    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Fetch all organizations (B2B/B2G tenants)
 */
export async function adminFetchOrganizations(): Promise<{ data: OrganizationRecord[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return { data: null, error: error?.message };

    const mapped: OrganizationRecord[] = data.map((row: any) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      slug: row.slug,
      domain: row.domain || '',
      country: row.country || 'Ghana',
      city: row.city || '',
      verified: Boolean(row.verified),
      licenseTier: row.license_tier || 'Institutional Standard',
      maxCohortSeats: row.max_cohort_seats ?? 500,
      activeCohortSeats: row.active_cohort_seats ?? 0,
      createdAt: row.created_at,
    }));

    return { data: mapped };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

/**
 * Create or update an organization in Supabase
 */
export async function adminUpsertOrganization(org: OrganizationRecord): Promise<{ synced: boolean; error?: string }> {
  try {
    const payload: any = {
      name: org.name,
      type: org.type,
      slug: org.slug,
      domain: org.domain,
      country: org.country,
      city: org.city,
      verified: org.verified,
      license_tier: org.licenseTier,
      max_cohort_seats: org.maxCohortSeats,
      active_cohort_seats: org.activeCohortSeats,
    };

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(org.id);
    if (isUuid) {
      payload.id = org.id;
    }

    const { error } = await supabase.from('organizations').upsert(payload, { onConflict: 'slug' });
    await logSecurityAuditToSupabase('ADMIN_ORG_UPSERT', `organizations/${org.slug}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Fetch organization members
 */
export async function adminFetchOrgMembers(): Promise<{ data: OrgMemberRecord[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('organization_members')
      .select('*, profiles(full_name, email)')
      .order('created_at', { ascending: false });

    if (error || !data) return { data: null, error: error?.message };

    return {
      data: data.map((row: any) => ({
        id: row.id,
        organizationId: row.organization_id,
        userId: row.user_id,
        userName: row.profiles?.full_name,
        userEmail: row.profiles?.email,
        roleInOrg: row.role_in_org,
        createdAt: row.created_at,
      })),
    };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

/**
 * Upsert Assessment Section
 */
export async function adminUpsertAssessmentSection(section: AssessmentSection): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('assessment_sections').upsert({
      id: section.id,
      title: section.title,
      category: section.category,
      description: section.description,
      scientific_foundation: section.scientificFoundation,
      instructions: section.instructions,
      estimated_minutes: section.estimatedMinutes,
      is_timed: section.isTimed,
      total_time_seconds: section.totalTimeSeconds || null,
    });

    await logSecurityAuditToSupabase('ADMIN_SECTION_UPSERT', `assessment_sections/${section.id}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Upsert Assessment Question (including 2PL-IRT & DIF metadata)
 */
export async function adminUpsertAssessmentQuestion(question: AssessmentQuestion): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('assessment_questions').upsert({
      id: question.id,
      section_id: question.sectionId,
      category: question.category,
      dimension: question.dimension,
      facet: question.facet || null,
      prompt: question.prompt,
      format: question.format,
      options: question.options,
      is_reverse_scored: Boolean(question.isReverseScored),
      time_limit_seconds: question.timeLimitSeconds || null,
      difficulty_level: question.difficultyLevel || 'moderate',
      scenario_context: question.scenarioContext || null,
      irt_discrimination_a: question.irtDiscriminationA ?? 1.2,
      irt_difficulty_b: question.irtDifficultyB ?? 0.0,
      dif_status: question.difStatus || 'Invariant (Zero Bias)',
    });

    await logSecurityAuditToSupabase('ADMIN_ITEM_CALIBRATION', `assessment_questions/${question.id}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Delete Assessment Question
 */
export async function adminDeleteAssessmentQuestion(questionId: string): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('assessment_questions').delete().eq('id', questionId);
    await logSecurityAuditToSupabase('ADMIN_ITEM_DELETED', `assessment_questions/${questionId}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Upsert Occupation in ISCO-08 Taxonomy
 */
export async function adminUpsertOccupation(occ: CareerMatch): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('occupations').upsert({
      id: occ.id,
      title: occ.title,
      isco_code: occ.iscoCode,
      industry: occ.industry,
      riasec_code: occ.riasecCode,
      demand_tier: occ.demandTier,
      salary_estimates: occ.salaryEstimates,
      job_description: occ.jobDescription,
      key_responsibilities: occ.keyResponsibilities,
      essential_skills: occ.essentialSkills,
      recommended_qualifications: occ.recommendedQualifications,
      african_academic_hubs: occ.africanAcademicHubs,
      global_certifications: occ.globalCertifications,
      psychometric_evidence_explanation: occ.psychometricEvidenceExplanation,
      growth_pathway: occ.growthPathway,
      transition_difficulty: occ.transitionDifficulty,
    });

    await logSecurityAuditToSupabase('ADMIN_OCCUPATION_UPSERT', `occupations/${occ.id}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Delete Occupation
 */
export async function adminDeleteOccupation(occId: string): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('occupations').delete().eq('id', occId);
    await logSecurityAuditToSupabase('ADMIN_OCCUPATION_DELETED', `occupations/${occId}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Fetch all Enterprise Campaigns
 */
export async function adminFetchAllCampaigns(): Promise<{ data: EnterpriseCampaignRecord[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('enterprise_campaigns')
      .select('*, organizations(name)')
      .order('created_at', { ascending: false });

    if (error || !data) return { data: null, error: error?.message };

    return {
      data: data.map((row: any) => {
        const invited = row.candidates_invited || 0;
        const completed = row.completed_count || 0;
        return {
          id: row.id,
          organizationId: row.organization_id,
          organizationName: row.organizations?.name || 'Enterprise Tenant',
          createdBy: row.created_by,
          name: row.name,
          targetRole: row.target_role,
          candidatesInvited: invited,
          completed,
          completionRate: invited > 0 ? Number(((completed / invited) * 100).toFixed(1)) : 0,
          deadline: row.deadline,
          status: row.status,
          cutOffSten: Number(row.cut_off_sten || 7.0),
        };
      }),
    };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

/**
 * Upsert or update status on an Enterprise Campaign
 */
export async function adminUpsertCampaign(camp: EnterpriseCampaignRecord): Promise<{ synced: boolean; error?: string }> {
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(camp.id);
    if (!isUuid) {
      await logSecurityAuditToSupabase('ADMIN_CAMPAIGN_UPDATED', `enterprise_campaigns/${camp.id}`, 'LOCAL_SYNC');
      return { synced: false };
    }

    const { error } = await supabase
      .from('enterprise_campaigns')
      .update({
        name: camp.name,
        target_role: camp.targetRole,
        candidates_invited: camp.candidatesInvited,
        cut_off_sten: camp.cutOffSten,
        deadline: camp.deadline,
        status: camp.status,
      })
      .eq('id', camp.id);

    await logSecurityAuditToSupabase('ADMIN_CAMPAIGN_UPDATED', `enterprise_campaigns/${camp.id}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Fetch and Upsert Government Workforce Indicators
 */
export async function adminFetchGovIndicators(): Promise<{ data: Record<string, GovernmentWorkforceMetrics> | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('government_workforce_indicators')
      .select('*')
      .order('country_code', { ascending: true });

    if (error || !data || data.length === 0) return { data: null, error: error?.message };

    const record: Record<string, GovernmentWorkforceMetrics> = {};
    data.forEach((row: any) => {
      record[row.country_code] = {
        countryName: row.country_name,
        activeLaborSurveys: row.active_labor_surveys,
        totalYouthAssessed: row.total_youth_assessed,
        regions: row.regions || [],
        criticalShortageOccupations: row.critical_shortage_occupations || [],
        youthCareerAspirationVsMarketDemand: row.youth_vs_market_demand || [],
      };
    });
    return { data: record };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

export async function adminUpsertGovIndicator(
  countryCode: string,
  metrics: GovernmentWorkforceMetrics
): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('government_workforce_indicators')
      .upsert(
        {
          country_code: countryCode.toLowerCase(),
          country_name: metrics.countryName,
          reporting_year: 2026,
          reporting_quarter: 4,
          active_labor_surveys: metrics.activeLaborSurveys,
          total_youth_assessed: metrics.totalYouthAssessed,
          regions: metrics.regions,
          critical_shortage_occupations: metrics.criticalShortageOccupations,
          youth_vs_market_demand: metrics.youthCareerAspirationVsMarketDemand,
        },
        { onConflict: 'country_code, reporting_year, reporting_quarter' }
      );

    await logSecurityAuditToSupabase('ADMIN_B2G_INDICATOR_SYNC', `government_workforce_indicators/${countryCode}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Fetch and Record DIF Calibration Audits
 */
export async function adminFetchDifAudits(): Promise<{ data: DifCalibrationAuditRecord[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('dif_calibration_audits')
      .select('*')
      .order('audit_timestamp', { ascending: false });

    if (error || !data) return { data: null, error: error?.message };

    return {
      data: data.map((row: any) => ({
        id: row.id,
        itemId: row.item_id,
        focalGroup: row.focal_group,
        referenceGroup: row.reference_group,
        mantelHaenszelChiSq: Number(row.mantel_haenszel_chi_sq),
        deltaDifMetric: Number(row.delta_dif_metric),
        classification: row.classification,
        invarianceConfirmed: Boolean(row.invariance_confirmed),
        auditTimestamp: row.audit_timestamp,
        notes: row.notes || '',
      })),
    };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

export async function adminCreateDifAudit(audit: Omit<DifCalibrationAuditRecord, 'id' | 'auditTimestamp'>): Promise<{ synced: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('dif_calibration_audits').insert({
      item_id: audit.itemId,
      focal_group: audit.focalGroup,
      reference_group: audit.referenceGroup,
      mantel_haenszel_chi_sq: audit.mantelHaenszelChiSq,
      delta_dif_metric: audit.deltaDifMetric,
      classification: audit.classification,
      invariance_confirmed: audit.invarianceConfirmed,
      notes: audit.notes,
    });

    await logSecurityAuditToSupabase('DIF_CALIBRATION_AUDIT', `assessment_questions/${audit.itemId}`, error ? 'LOCAL_SYNC' : 'SUCCESS');
    if (error) return { synced: false, error: error.message };
    return { synced: true };
  } catch (err: any) {
    return { synced: false, error: err?.message };
  }
}

/**
 * Fetch Security Audit Logs
 */
export async function adminFetchSecurityLogs(): Promise<{ data: SecurityAuditLogRecord[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('security_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) return { data: null, error: error?.message };

    return {
      data: data.map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        actor: row.actor,
        eventType: row.event_type,
        targetEntity: row.target_entity,
        recordDigest: row.record_digest,
        statutoryBasis: row.statutory_basis || 'POPIA Section 11 & GDPR Article 22',
        status: row.status,
        createdAt: row.created_at,
      })),
    };
  } catch (err: any) {
    return { data: null, error: err?.message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. PERSISTENT BACKEND PLATFORM STORE & ADMIN SERVER API HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export interface PlatformLiveStats {
  assessedCandidates: number;
  partnerOrganizations: number;
  verifiedOrganizations: number;
  indexedOccupations: number;
  totalUsers: number;
  activeCampaigns: number;
}

export interface PlatformBootstrapPayload {
  stats: PlatformLiveStats;
  occupations: CareerMatch[];
  campaigns: EnterpriseCampaignRecord[];
  sessionSummaries?: any[];
  govIndicators: Record<string, GovernmentWorkforceMetrics>;
  sections: AssessmentSection[] | null;
  difAudits: DifCalibrationAuditRecord[];
}

export interface PersistentAdminStoreState {
  users: AdminUserRecord[];
  organizations: OrganizationRecord[];
  orgMembers: OrgMemberRecord[];
  occupations: CareerMatch[];
  campaigns: EnterpriseCampaignRecord[];
  invitations?: CampaignInvitationRecord[];
  intakeRequests?: CommercialIntakeRecord[];
  govIndicators: Record<string, GovernmentWorkforceMetrics>;
  assessmentResults: AssessmentResultRecord[];
  sessionSummaries: any[];
  difAudits: DifCalibrationAuditRecord[];
  securityLogs: SecurityAuditLogRecord[];
  customSections: AssessmentSection[] | null;
}

export interface PublicSummaryPayload {
  stats: Omit<PlatformLiveStats, 'totalUsers'> & { totalUsers?: number };
  occupations: CareerMatch[];
  sections: AssessmentSection[] | null;
}

export async function fetchPublicSummary(): Promise<PublicSummaryPayload | null> {
  try {
    const res = await fetch('/api/platform/public-summary', {
      credentials: 'include',
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicSummaryPayload;
  } catch {
    return null;
  }
}

export async function fetchPlatformBootstrap(): Promise<PlatformBootstrapPayload | null> {
  try {
    const res = await fetch('/api/platform/bootstrap', {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    return (await res.json()) as PlatformBootstrapPayload;
  } catch {
    return null;
  }
}

export async function registerPlatformUser(payload: {
  id?: string;
  role?: UserRole;
  fullName: string;
  email: string;
  country?: string;
  city?: string;
  ageBand?: string;
  currentStatus?: string;
  educationalBackground?: string;
  targetIndustries?: string[];
  preferredLanguages?: string[];
  extractedSkills?: string[];
  organizationId?: string;
  organizationName?: string;
  consentAccepted?: boolean;
  consentDate?: string;
  settings?: UserPlatformSettings;
  isProfileUpdate?: boolean;
}): Promise<AdminUserRecord | null> {
  try {
    let supabaseAccessToken: string | undefined;
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      supabaseAccessToken = session?.access_token;
    } catch {
      // Optional session token attach
    }
    const res = await fetch('/api/platform/users/register', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({
        ...payload,
        ...(supabaseAccessToken ? { supabaseAccessToken } : {}),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.sessionToken) {
      setInMemoryUserSessionToken(data.sessionToken);
    }
    return data?.user || null;
  } catch {
    return null;
  }
}

export async function syncUserProfileToSupabase(
  profile: UserProfile,
  _role?: UserRole
): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.auth.updateUser({
      data: {
        full_name: profile.fullName,
        country: profile.country,
        city: profile.city,
      },
    });
    // Never write privileged role/organization_id from client; database trigger protects those columns
    await supabase
      .from('profiles')
      .update({
        full_name: profile.fullName,
        email: profile.email,
        country: profile.country,
        city: profile.city,
        age_band: profile.ageBand,
        current_status: profile.currentStatus,
        educational_background: profile.educationalBackground,
        target_industries: profile.targetIndustries,
        preferred_languages: profile.preferredLanguages,
        extracted_skills: profile.extractedSkills || [],
        consent_accepted: profile.consentAccepted,
        consent_date: profile.consentDate,
      })
      .eq('id', user.id);
  } catch {
    // Non-blocking sync when Supabase session is absent or superadmin local
  }
}

export async function savePlatformUserSettings(payload: {
  userId?: string;
  email?: string;
  settings: UserPlatformSettings;
}): Promise<boolean> {
  try {
    const res = await fetch('/api/platform/users/settings', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchPlatformUserSettings(params: {
  userId?: string;
  email?: string;
}): Promise<UserPlatformSettings | null> {
  try {
    const qs = new URLSearchParams();
    if (params.userId) qs.set('userId', params.userId);
    if (params.email) qs.set('email', params.email);
    const res = await fetch(`/api/platform/users/settings?${qs.toString()}`, {
      method: 'GET',
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.settings as UserPlatformSettings) || null;
  } catch {
    return null;
  }
}

export async function fetchPlatformUserProfile(params: {
  userId?: string;
  email?: string;
}): Promise<Partial<UserProfile> | null> {
  try {
    const qs = new URLSearchParams();
    if (params.userId) qs.set('userId', params.userId);
    if (params.email) qs.set('email', params.email);
    const res = await fetch(`/api/platform/users/profile?${qs.toString()}`, {
      method: 'GET',
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.profile || null;
  } catch {
    return null;
  }
}

export async function saveAdminServerProfile(profile: UserProfile): Promise<UserProfile | null> {
  try {
    const res = await fetch('/api/admin/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(profile),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.profile as UserProfile) || null;
  } catch {
    return null;
  }
}

export async function submitPlatformAssessment(payload: {
  responses: CandidateResponse[];
  normGroupId?: string;
  invitationToken?: string;
}): Promise<{
  saved: boolean;
  sha256Checksum?: string;
  summary?: any;
  assessment?: AssessmentResultRecord;
} | null> {
  try {
    const res = await fetch('/api/platform/assessments', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function assignOrganizationMember(payload: {
  organizationId: string;
  userId?: string;
  email?: string;
  roleInOrg: 'owner' | 'admin' | 'member';
}): Promise<{ member: OrgMemberRecord; user: AdminUserRecord } | null> {
  try {
    const res = await fetch('/api/platform/org/members', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function adminSetUserStatus(
  userId: string,
  accountStatus: 'active' | 'suspended' | 'erased',
  consentAccepted?: boolean
): Promise<AdminUserRecord | null> {
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ accountStatus, consentAccepted }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user || null;
  } catch {
    return null;
  }
}

export async function fetchPlatformRoadmap(userId: string, occupationId: string): Promise<RoadmapMilestone[] | null> {
  try {
    const qs = new URLSearchParams({ userId, occupationId });
    const res = await fetch(`/api/platform/roadmaps?${qs.toString()}`, {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.milestones) ? data.milestones : null;
  } catch {
    return null;
  }
}

export async function savePlatformRoadmap(
  userId: string,
  occupationId: string,
  milestones: RoadmapMilestone[]
): Promise<boolean> {
  try {
    const res = await fetch('/api/platform/roadmaps', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({ userId, occupationId, milestones }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createPlatformCampaign(
  campaign: Partial<EnterpriseCampaignRecord>
): Promise<EnterpriseCampaignRecord | null> {
  try {
    const res = await fetch('/api/platform/campaigns', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(campaign),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.campaign || null;
  } catch {
    return null;
  }
}

export async function fetchCampaignInvitations(campaignId: string): Promise<CampaignInvitationRecord[]> {
  try {
    const res = await fetch(`/api/platform/invitations/campaign/${encodeURIComponent(campaignId)}`, {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.invitations) ? data.invitations : [];
  } catch {
    return [];
  }
}

export async function dispatchCampaignInvitations(
  campaignId: string,
  emails: string[]
): Promise<{ invitations: CampaignInvitationRecord[]; campaign?: EnterpriseCampaignRecord } | null> {
  try {
    const res = await fetch('/api/platform/invitations', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({ campaignId, emails }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function verifyCampaignInvitationToken(token: string): Promise<{
  valid: boolean;
  invitation?: CampaignInvitationRecord;
  campaignName?: string;
  organizationName?: string;
  organizationId?: string;
} | null> {
  try {
    const res = await fetch(`/api/platform/invitations/verify/${encodeURIComponent(token)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchGovernmentLiveRollup(): Promise<{
  totalConsentedAssessments: number;
  countries: Array<{
    countryName: string;
    assessedCandidates: number;
    avgCognitivePercentile: number;
    avgEqScore: number | null;
    dominantHollandLetter: string;
  }>;
  generatedAt: string;
} | null> {
  try {
    const res = await fetch('/api/government/live-rollup', { credentials: 'include' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function adminFetchServerState(): Promise<PersistentAdminStoreState | null> {
  try {
    const res = await fetch('/api/admin/state', { credentials: 'include' });
    if (!res.ok) return null;
    return (await res.json()) as PersistentAdminStoreState;
  } catch {
    return null;
  }
}

export async function adminPostServerAction<T = any>(
  endpoint: string,
  method: 'POST' | 'DELETE' = 'POST',
  body?: unknown
): Promise<T | null> {
  try {
    const res = await fetch(endpoint, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function adminClearPlatformData(): Promise<PersistentAdminStoreState | null> {
  const res = await adminPostServerAction<{ cleared: boolean; store: PersistentAdminStoreState }>(
    '/api/admin/clear',
    'POST'
  );
  return res?.store || null;
}

export async function fetchPlatformAssessments(): Promise<{
  assessments: AssessmentResultRecord[];
  summaries: any[];
} | null> {
  try {
    const res = await fetch('/api/platform/assessments', {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchPlatformAssessmentById(id: string): Promise<AssessmentResultRecord | null> {
  try {
    const res = await fetch(`/api/platform/assessments/${encodeURIComponent(id)}`, {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.assessment as AssessmentResultRecord) || null;
  } catch {
    return null;
  }
}

export async function exportPlatformUserDossier(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch('/api/platform/users/export', {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function requestSelfServiceErasure(): Promise<{
  erased: boolean;
  referenceId?: string;
  erasedAt?: string;
} | null> {
  try {
    const res = await fetch('/api/platform/users/erasure', {
      method: 'POST',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function updatePlatformCampaign(
  campaignId: string,
  patch: Partial<EnterpriseCampaignRecord>
): Promise<EnterpriseCampaignRecord | null> {
  try {
    const res = await fetch(`/api/platform/campaigns/${encodeURIComponent(campaignId)}`, {
      method: 'PATCH',
      headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(patch),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.campaign || null;
  } catch {
    return null;
  }
}

export async function deletePlatformCampaign(campaignId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/platform/campaigns/${encodeURIComponent(campaignId)}`, {
      method: 'DELETE',
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function revokeCampaignInvitation(invitationId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/platform/invitations/${encodeURIComponent(invitationId)}`, {
      method: 'DELETE',
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchUserVerifiedBadges(): Promise<any[]> {
  try {
    const res = await fetch('/api/badges', {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.badges) ? data.badges : [];
  } catch {
    return [];
  }
}

export async function fetchScopedCommercialIntake(): Promise<CommercialIntakeRecord[]> {
  try {
    const res = await fetch('/api/commercial/intake', {
      headers: getAuthRequestHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.intakeRequests) ? data.intakeRequests : [];
  } catch {
    return [];
  }
}

export async function fetchAdminAuditLogs(params?: {
  eventType?: string;
  search?: string;
  limit?: number;
}): Promise<{ total: number; logs: SecurityAuditLogRecord[] } | null> {
  try {
    const qs = new URLSearchParams();
    if (params?.eventType) qs.set('eventType', params.eventType);
    if (params?.search) qs.set('search', params.search);
    if (params?.limit) qs.set('limit', String(params.limit));
    const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`, {
      credentials: 'include',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function resetAdminCustomSections(): Promise<boolean> {
  const res = await adminPostServerAction<{ reset: boolean }>('/api/admin/sections/reset', 'POST');
  return Boolean(res?.reset);
}




