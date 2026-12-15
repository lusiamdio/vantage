/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Server-side Supabase PostgreSQL Synchronization Bridge
 * Uses SUPABASE_SERVICE_ROLE_KEY exclusively in Node.js server memory (never exposed to browser).
 * Gracefully operates as an optional persistence layer alongside .data/platform-store.json.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const DEFAULT_SUPABASE_URL = 'https://xlsyepfvlwwwaovivlaw.supabase.co';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^["']|["']$/g, '').trim();
}

function resolveServiceRoleEnv(): { key: string; source: string | null } {
  const candidates: Array<[string, string | undefined]> = [
    ['SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY],
    ['SUPABASE_SERVICE_KEY', process.env.SUPABASE_SERVICE_KEY],
    ['SUPABASE_SECRET_KEY', process.env.SUPABASE_SECRET_KEY],
    ['SUPABASE_SERVICE_ROLE', process.env.SUPABASE_SERVICE_ROLE],
    ['SERVICE_ROLE_KEY', process.env.SERVICE_ROLE_KEY],
    ['VITE_SUPABASE_SERVICE_ROLE_KEY', process.env.VITE_SUPABASE_SERVICE_ROLE_KEY],
  ];
  for (const [name, raw] of candidates) {
    const cleaned = cleanEnvValue(raw);
    if (cleaned) {
      return { key: cleaned, source: name };
    }
  }
  return { key: '', source: null };
}

export function getSupabaseServerConfig(): {
  url: string;
  serviceRoleKey: string;
  configured: boolean;
} {
  const rawUrl = cleanEnvValue(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/+$/, '');
  const { key: serviceRoleKey } = resolveServiceRoleEnv();
  const lowerKey = serviceRoleKey.toLowerCase();
  const urlValid = Boolean(rawUrl && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(rawUrl));
  const keyValid = Boolean(
    serviceRoleKey &&
      !lowerKey.includes('your-') &&
      !lowerKey.startsWith('my_') &&
      !lowerKey.includes('placeholder') &&
      !/^https?:\/\//i.test(serviceRoleKey) &&
      serviceRoleKey.length >= 20
  );
  return { url: rawUrl, serviceRoleKey, configured: urlValid && keyValid };
}

export function getSupabaseServerDiagnostics(): {
  urlValid: boolean;
  serviceRoleKeyPresent: boolean;
  serviceRoleKeyValid: boolean;
  configured: boolean;
  keyFormat: 'jwt' | 'sb_secret' | 'custom' | 'none';
  keySource: string | null;
  missingReason: string | null;
} {
  const rawUrl = cleanEnvValue(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/+$/, '');
  const { key, source } = resolveServiceRoleEnv();
  const urlValid = Boolean(rawUrl && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(rawUrl));
  const serviceRoleKeyPresent = Boolean(key);
  const lowerKey = key.toLowerCase();
  const serviceRoleKeyValid = Boolean(
    key &&
      !lowerKey.includes('your-') &&
      !lowerKey.startsWith('my_') &&
      !lowerKey.includes('placeholder') &&
      !/^https?:\/\//i.test(key) &&
      key.length >= 20
  );
  const keyFormat: 'jwt' | 'sb_secret' | 'custom' | 'none' = !key
    ? 'none'
    : key.startsWith('eyJ')
      ? 'jwt'
      : key.startsWith('sb_secret_')
        ? 'sb_secret'
        : 'custom';

  let missingReason: string | null = null;
  if (!urlValid) {
    missingReason = 'invalid_supabase_url';
  } else if (!serviceRoleKeyPresent) {
    missingReason = 'missing_service_role_key';
  } else if (!serviceRoleKeyValid) {
    missingReason = 'invalid_service_role_key_format';
  }

  return {
    urlValid,
    serviceRoleKeyPresent,
    serviceRoleKeyValid,
    configured: urlValid && serviceRoleKeyValid,
    keyFormat,
    keySource: source,
    missingReason,
  };
}

export function isSupabaseAdminConfigured(): boolean {
  return getSupabaseServerConfig().configured;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const { url, serviceRoleKey, configured } = getSupabaseServerConfig();
  if (!configured) return null;
  const key = `${url}:${crypto.createHash('sha256').update(serviceRoleKey).digest('hex').slice(0, 12)}`;
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedConfigKey = key;
  }
  return cachedClient;
}

export async function verifySupabaseAdminBridge(): Promise<{
  configured: boolean;
  reachable: boolean;
  authAdminOk: boolean;
  schemaReady: boolean;
  diagnostics: ReturnType<typeof getSupabaseServerDiagnostics>;
  error?: string;
}> {
  const diagnostics = getSupabaseServerDiagnostics();
  const client = getSupabaseAdminClient();
  if (!client || !diagnostics.configured) {
    return {
      configured: false,
      reachable: false,
      authAdminOk: false,
      schemaReady: false,
      diagnostics,
      error: diagnostics.missingReason || 'SUPABASE_SERVICE_ROLE_KEY is not configured.',
    };
  }

  let schemaReady = false;
  let reachable = false;
  let authAdminOk = false;
  const errors: string[] = [];

  try {
    const { error: dbErr } = await client
      .from('organizations')
      .select('id', { count: 'exact', head: true });
    if (!dbErr) {
      reachable = true;
      schemaReady = true;
    } else {
      reachable = true;
      errors.push(dbErr.message);
    }
  } catch (err: any) {
    errors.push(err?.message || 'Database query failed');
  }

  try {
    const { error: authErr } = await client.auth.admin.listUsers({ page: 1, perPage: 1 });
    if (!authErr) {
      reachable = true;
      authAdminOk = true;
    } else {
      errors.push(authErr.message);
    }
  } catch (err: any) {
    errors.push(err?.message || 'Auth admin check failed');
  }

  return {
    configured: true,
    reachable,
    authAdminOk,
    schemaReady,
    diagnostics,
    error: errors.length > 0 ? errors.join(' | ') : undefined,
  };
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Deterministically maps any non-UUID identifier (e.g. "org_abc123", "camp_xyz")
 * into a stable RFC 4122 v4-formatted UUID so Postgres UUID primary/foreign keys never fail with 22P02.
 */
export function toDeterministicUuid(rawId: unknown): string {
  if (isValidUuid(rawId)) return rawId.trim().toLowerCase();
  const source = typeof rawId === 'string' && rawId.trim() ? rawId.trim() : crypto.randomUUID();
  const hash = crypto.createHash('sha256').update(`vantage:${source}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x40;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

async function safeSync(label: string, fn: (client: SupabaseClient) => Promise<{ error: any } | void>): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client) return false;
  try {
    const res = await fn(client);
    if (res && res.error) {
      console.warn(`[SupabaseAdmin] ${label} sync warning:`, res.error.message || res.error);
      return false;
    }
    return true;
  } catch (err: any) {
    console.warn(`[SupabaseAdmin] ${label} sync exception:`, err?.message || err);
    return false;
  }
}

export async function syncOrganizationToSupabase(org: any): Promise<boolean> {
  if (!org || !org.id || !org.name) return false;
  return safeSync('organizations', async (client) => {
    return await client.from('organizations').upsert(
      {
        id: toDeterministicUuid(org.id),
        name: String(org.name),
        type: ['University', 'Enterprise HR', 'Vocational Academy', 'Government Agency'].includes(org.type)
          ? org.type
          : 'University',
        slug: String(org.slug || org.id),
        domain: org.domain || null,
        country: org.country || 'South Africa',
        city: org.city || null,
        verified: Boolean(org.verified),
        license_tier: org.licenseTier || 'Institutional Standard',
        max_cohort_seats: Math.max(1, Number(org.maxCohortSeats) || 500),
        active_cohort_seats: Math.max(0, Number(org.activeCohortSeats) || 0),
      },
      { onConflict: 'slug' }
    );
  });
}

export async function syncProfileToSupabase(user: any): Promise<boolean> {
  if (!user || !isValidUuid(user.id)) return false;
  return safeSync('profiles', async (client) => {
    const safeRole = ['individual', 'institution_admin', 'government_analyst', 'platform_superadmin'].includes(user.role)
      ? user.role
      : 'individual';
    return await client.from('profiles').upsert(
      {
        id: user.id,
        role: safeRole,
        full_name: user.fullName || 'Verified Candidate',
        email: String(user.email || '').toLowerCase(),
        country: user.country || 'South Africa',
        city: user.city || '',
        age_band: user.ageBand || '19-24 (University/Grad)',
        current_status: user.currentStatus || 'University Student',
        educational_background: user.educationalBackground || '',
        target_industries: Array.isArray(user.targetIndustries) ? user.targetIndustries : [],
        preferred_languages: Array.isArray(user.preferredLanguages) ? user.preferredLanguages : ['en'],
        extracted_skills: Array.isArray(user.extractedSkills) ? user.extractedSkills : [],
        settings: user.settings && typeof user.settings === 'object' ? user.settings : {},
        organization_id: user.organizationId ? toDeterministicUuid(user.organizationId) : null,
        consent_accepted: user.consentAccepted !== false,
        consent_date: user.consentDate || new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  });
}

export async function syncOccupationToSupabase(occ: any): Promise<boolean> {
  if (!occ || !occ.id || !occ.title) return false;
  return safeSync('occupations', async (client) => {
    const validDemand = [
      'Exponential Growth',
      'High National Demand',
      'Stable Professional',
      'Transformational',
    ].includes(occ.demandTier)
      ? occ.demandTier
      : 'High National Demand';
    const validTransition = [
      'Entry / Direct',
      'Moderate Bridge Needed',
      'Specialized Degree Required',
    ].includes(occ.transitionDifficulty)
      ? occ.transitionDifficulty
      : 'Moderate Bridge Needed';

    return await client.from('occupations').upsert(
      {
        id: String(occ.id),
        title: String(occ.title),
        isco_code: String(occ.iscoCode || '2512'),
        industry: String(occ.industry || 'Technology & Operations'),
        riasec_code: String(occ.riasecCode || 'IRC'),
        demand_tier: validDemand,
        salary_estimates: occ.salaryEstimates || {},
        job_description: String(occ.jobDescription || occ.title),
        key_responsibilities: Array.isArray(occ.keyResponsibilities) ? occ.keyResponsibilities : [],
        essential_skills: Array.isArray(occ.essentialSkills) ? occ.essentialSkills : [],
        recommended_qualifications: Array.isArray(occ.recommendedQualifications)
          ? occ.recommendedQualifications
          : [],
        african_academic_hubs: Array.isArray(occ.africanAcademicHubs) ? occ.africanAcademicHubs : [],
        global_certifications: Array.isArray(occ.globalCertifications) ? occ.globalCertifications : [],
        psychometric_evidence_explanation: String(occ.psychometricEvidenceExplanation || ''),
        growth_pathway: String(occ.growthPathway || 'Specialist -> Lead'),
        transition_difficulty: validTransition,
        ai_resilience_tier: occ.aiResilienceTier || 'AI-Augmented Specialist',
        ai_automation_exposure: Number.isFinite(Number(occ.aiAutomationExposure))
          ? Number(occ.aiAutomationExposure)
          : 25,
        ai_augmentation_opportunity: occ.aiAugmentationOpportunity || null,
        youth_employment_outlook: occ.youthEmploymentOutlook || null,
        regional_macro_context: occ.regionalMacroContext || {},
      },
      { onConflict: 'id' }
    );
  });
}

export async function deleteOccupationInSupabase(occId: string): Promise<boolean> {
  if (!occId) return false;
  return safeSync('occupations:delete', async (client) => {
    return await client.from('occupations').delete().eq('id', occId);
  });
}

export async function syncCampaignToSupabase(camp: any): Promise<boolean> {
  if (!camp || !camp.id || !camp.name) return false;
  return safeSync('enterprise_campaigns', async (client) => {
    const validStatus = ['Draft', 'Active', 'Paused', 'Completed', 'Archived'].includes(camp.status)
      ? camp.status
      : 'Active';
    return await client.from('enterprise_campaigns').upsert(
      {
        id: toDeterministicUuid(camp.id),
        organization_id: toDeterministicUuid(camp.organizationId || 'org_direct'),
        organization_name: camp.organizationName || 'Partner Institution',
        created_by: isValidUuid(camp.createdBy) ? camp.createdBy : null,
        name: String(camp.name),
        target_role: String(camp.targetRole || 'General Cohort'),
        candidates_invited: Math.max(0, Number(camp.candidatesInvited) || 0),
        completed_count: Math.max(0, Number(camp.completed) || 0),
        cut_off_sten: Math.min(10, Math.max(1, Number(camp.cutOffSten) || 7)),
        deadline: camp.deadline || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        status: validStatus,
      },
      { onConflict: 'id' }
    );
  });
}

export async function deleteCampaignInSupabase(campaignId: string): Promise<boolean> {
  if (!campaignId) return false;
  return safeSync('enterprise_campaigns:delete', async (client) => {
    return await client.from('enterprise_campaigns').delete().eq('id', toDeterministicUuid(campaignId));
  });
}

export async function syncInvitationToSupabase(inv: any): Promise<boolean> {
  if (!inv || !inv.campaignId || !inv.candidateEmail || !inv.token) return false;
  return safeSync('campaign_invitations', async (client) => {
    const validStatus = ['pending', 'started', 'completed', 'expired'].includes(inv.status)
      ? inv.status
      : 'pending';
    return await client.from('campaign_invitations').upsert(
      {
        id: toDeterministicUuid(inv.id || inv.token),
        campaign_id: toDeterministicUuid(inv.campaignId),
        candidate_email: String(inv.candidateEmail).toLowerCase(),
        candidate_user_id: isValidUuid(inv.candidateUserId) ? inv.candidateUserId : null,
        token: String(inv.token),
        status: validStatus,
        invited_at: inv.invitedAt || new Date().toISOString(),
        completed_at: inv.completedAt || null,
      },
      { onConflict: 'campaign_id, candidate_email' }
    );
  });
}

export async function deleteInvitationInSupabase(invitationId: string): Promise<boolean> {
  if (!invitationId) return false;
  return safeSync('campaign_invitations:delete', async (client) => {
    return await client.from('campaign_invitations').delete().eq('id', toDeterministicUuid(invitationId));
  });
}

export async function syncCommercialIntakeToSupabase(item: any): Promise<boolean> {
  if (!item || !item.referenceId) return false;
  return safeSync('commercial_intake_requests', async (client) => {
    return await client.from('commercial_intake_requests').upsert(
      {
        id: toDeterministicUuid(item.id || item.referenceId),
        intake_type: String(item.type || 'b2b_rfp'),
        reference_id: String(item.referenceId),
        title: String(item.title || item.organizationName || 'Commercial Intake'),
        contact_name: String(item.contactName || 'Unknown'),
        contact_email: String(item.contactEmail || 'noreply@vantage.local').toLowerCase(),
        organization_name: String(item.organizationName || 'Independent'),
        organization_id: item.organizationId ? toDeterministicUuid(item.organizationId) : null,
        country: item.country || null,
        volume_or_tier: item.volumeOrTier || null,
        pending_max_seats: Number.isFinite(Number(item.pendingMaxSeats)) ? Number(item.pendingMaxSeats) : null,
        pending_license_tier: item.pendingLicenseTier || null,
        amount: Number.isFinite(Number(item.amount)) ? Number(item.amount) : null,
        expected_amount_usd: Number.isFinite(Number(item.expectedAmountUsd))
          ? Number(item.expectedAmountUsd)
          : null,
        currency: item.currency || null,
        payment_method: item.paymentMethod || null,
        payment_status: item.paymentStatus || 'pending',
        status: item.status || 'new',
        tremendous_invoice_id:
          item.stripeSessionId || item.stripeInvoiceId || item.tremendousInvoiceId || null,
        gateway_settlement_id: item.gatewaySettlementId || null,
        settled_at: item.settledAt || null,
        user_id: isValidUuid(item.userId) ? item.userId : null,
        notes: item.notes || null,
      },
      { onConflict: 'reference_id' }
    );
  });
}

export async function syncStripePayoutToSupabase(entry: any): Promise<boolean> {
  if (!entry || !entry.correlationId) return false;
  return safeSync('tremendous_payout_ledger', async (client) => {
    const validStatus = ['reserved', 'disbursed', 'canceled', 'failed'].includes(entry.status)
      ? entry.status
      : 'reserved';
    return await client.from('tremendous_payout_ledger').upsert(
      {
        id: toDeterministicUuid(entry.id || entry.correlationId),
        organization_id: entry.organizationId ? toDeterministicUuid(entry.organizationId) : null,
        invoice_reference_id: entry.invoiceReferenceId || null,
        tremendous_order_id: entry.stripeTransferId || entry.tremendousOrderId || null,
        tremendous_reward_id: entry.stripePayoutId || entry.tremendousRewardId || null,
        recipient_email: String(entry.recipientEmail || '').toLowerCase(),
        recipient_name: String(entry.recipientName || 'Candidate'),
        amount: Math.max(0.01, Number(entry.amount) || 0.01),
        currency_code: String(entry.currencyCode || 'USD').toUpperCase(),
        amount_usd: Math.max(0.01, Number(entry.amountUsd) || 0.01),
        status: validStatus,
        correlation_id: String(entry.correlationId),
        actor_user_id: isValidUuid(entry.actorUserId) ? entry.actorUserId : null,
        actor_email: entry.actorEmail ? String(entry.actorEmail).toLowerCase() : null,
      },
      { onConflict: 'correlation_id' }
    );
  });
}

export const syncTremendousPayoutToSupabase = syncStripePayoutToSupabase;

export async function consumeSharedRateLimitInSupabase(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number } | null> {
  const client = getSupabaseAdminClient();
  if (!client) return null;
  try {
    const { data, error } = await client.rpc('consume_rate_limit', {
      p_bucket_key: bucketKey,
      p_max_requests: maxRequests,
      p_window_ms: windowMs,
    });
    if (error || !data) return null;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== 'boolean') return null;
    return {
      allowed: row.allowed,
      remaining: Number(row.remaining ?? 0),
      retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
    };
  } catch {
    return null;
  }
}

export async function syncVerifiedBadgeToSupabase(badge: any): Promise<boolean> {
  if (!badge || !badge.verificationId) return false;
  return safeSync('verified_badges', async (client) => {
    return await client.from('verified_badges').upsert(
      {
        verification_id: String(badge.verificationId),
        verification_url: String(badge.verificationUrl),
        digest: String(badge.digest),
        user_id: isValidUuid(badge.userId) ? badge.userId : null,
        candidate_name: String(badge.candidateName || 'Verified Candidate'),
        country: String(badge.country || 'Global'),
        language: String(badge.language || 'en'),
        holland_code: String(badge.hollandCode || 'IRC'),
        expression_archetype: badge.expressionArchetype || null,
        dominant_trait: badge.dominantTrait || null,
        dominant_sten: Number.isFinite(Number(badge.dominantSten)) ? Number(badge.dominantSten) : null,
        cognitive_percentile: Number.isFinite(Number(badge.cognitivePercentile))
          ? Number(badge.cognitivePercentile)
          : null,
        ipq_score: Number.isFinite(Number(badge.ipqScore)) ? Number(badge.ipqScore) : null,
        emotional_pct: Number.isFinite(Number(badge.emotionalPct)) ? Number(badge.emotionalPct) : null,
        top_career_title: badge.topCareerTitle || null,
        completed_modules_count: Math.max(1, Number(badge.completedModulesCount) || 6),
        success_title: String(badge.successTitle || 'Verified Psychometric Excellence Credential'),
        success_description: String(badge.successDescription || ''),
        social_post_copy: String(badge.socialPostCopy || ''),
        competency_highlights: Array.isArray(badge.competencyHighlights) ? badge.competencyHighlights : [],
        ai_alignment_summary: badge.aiAlignmentSummary || {},
        issued_at: badge.issuedAt || new Date().toISOString(),
      },
      { onConflict: 'verification_id' }
    );
  });
}

export async function syncOrgMemberToSupabase(member: any): Promise<boolean> {
  if (!member || !member.organizationId || !isValidUuid(member.userId)) return false;
  return safeSync('organization_members', async (client) => {
    const validRole = ['owner', 'admin', 'member'].includes(member.roleInOrg)
      ? member.roleInOrg
      : 'admin';
    return await client.from('organization_members').upsert(
      {
        id: isValidUuid(member.id) ? member.id : toDeterministicUuid(`orgmem:${member.organizationId}:${member.userId}`),
        organization_id: toDeterministicUuid(member.organizationId),
        user_id: member.userId,
        role_in_org: validRole,
      },
      { onConflict: 'organization_id, user_id' }
    );
  });
}

export async function verifyBadgeFromSupabase(
  verificationId: string,
  verifySignature?: (badge: any) => boolean
): Promise<any | null> {
  const client = getSupabaseAdminClient();
  if (!client || !verificationId) return null;
  try {
    const { data, error } = await client
      .from('verified_badges')
      .select('*')
      .ilike('verification_id', verificationId.trim())
      .maybeSingle();
    if (error || !data) return null;
    const badge = {
      verificationId: data.verification_id,
      verificationUrl: data.verification_url,
      digest: data.digest,
      userId: data.user_id || null,
      issuedAt: data.issued_at,
      language: data.language,
      candidateName: data.candidate_name,
      country: data.country,
      hollandCode: data.holland_code,
      expressionArchetype: data.expression_archetype,
      dominantTrait: data.dominant_trait,
      dominantSten: Number(data.dominant_sten || 8),
      cognitivePercentile: Number(data.cognitive_percentile || 75),
      ipqScore: Number(data.ipq_score || 78),
      emotionalPct: Number(data.emotional_pct || 76),
      topCareerTitle: data.top_career_title || '',
      completedModulesCount: Number(data.completed_modules_count || 6),
      successTitle: data.success_title,
      successDescription: data.success_description,
      socialPostCopy: data.social_post_copy,
      competencyHighlights: Array.isArray(data.competency_highlights) ? data.competency_highlights : [],
    };
    if (verifySignature && !verifySignature(badge)) {
      console.warn('[SupabaseAdmin] Rejected badge with invalid cryptographic digest:', verificationId);
      return null;
    }
    return badge;
  } catch {
    return null;
  }
}

export async function syncVisaTransactionToSupabase(tx: any): Promise<boolean> {
  if (!tx || !tx.correlationId) return false;
  return safeSync('visa_gateway_transactions', async (client) => {
    const validGroup = ['account_wallet', 'visa_direct', 'card_validation', 'b2b_vpa_pop'].includes(tx.group)
      ? tx.group
      : 'visa_direct';
    const validStatus = ['SUCCESS', 'UPSTREAM_ERROR', 'UNCONFIGURED'].includes(tx.status)
      ? tx.status
      : 'UNCONFIGURED';
    return await client.from('visa_gateway_transactions').insert({
      id: toDeterministicUuid(tx.id || tx.correlationId),
      user_id: isValidUuid(tx.userId) ? tx.userId : null,
      organization_id: tx.organizationId ? toDeterministicUuid(tx.organizationId) : null,
      endpoint_group: validGroup,
      operation_id: String(tx.operationId || 'unknown'),
      http_method: tx.method === 'GET' ? 'GET' : 'POST',
      upstream_path: String(tx.upstreamPath || '/'),
      actor_email: String(tx.actorEmail || 'unknown').toLowerCase(),
      actor_role: String(tx.actorRole || 'guest'),
      status: validStatus,
      http_status: Number(tx.httpStatus) || 500,
      correlation_id: String(tx.correlationId),
      key_slot: tx.keySlot === 'secondary' ? 'secondary' : 'primary',
      masked_summary: String(tx.maskedSummary || ''),
    });
  });
}

export async function syncVisaRotationToSupabase(rotation: any): Promise<boolean> {
  if (!rotation) return false;
  return safeSync('visa_key_rotation_state', async (client) => {
    return await client.from('visa_key_rotation_state').upsert(
      {
        id: 'default',
        active_slot: rotation.activeSlot === 'secondary' ? 'secondary' : 'primary',
        effective_slot: rotation.effectiveSlot === 'secondary' ? 'secondary' : 'primary',
        active_fingerprint: rotation.activeFingerprint || rotation.lastFingerprint || null,
        secondary_fingerprint: rotation.secondaryFingerprint || null,
        rotation_count: Math.max(0, Number(rotation.rotationCount) || 0),
        last_rotated_by: isValidUuid(rotation.lastRotatedBy) ? rotation.lastRotatedBy : null,
        last_rotated_at: rotation.lastRotatedAt || null,
      },
      { onConflict: 'id' }
    );
  });
}

export async function syncGovIndicatorToSupabase(countryCode: string, metrics: any): Promise<boolean> {
  if (!countryCode || !metrics?.countryName) return false;
  return safeSync('government_workforce_indicators', async (client) => {
    return await client.from('government_workforce_indicators').upsert(
      {
        country_code: countryCode.toLowerCase(),
        country_name: String(metrics.countryName),
        reporting_year: 2026,
        reporting_quarter: 4,
        active_labor_surveys: Number(metrics.activeLaborSurveys) || 0,
        total_youth_assessed: Number(metrics.totalYouthAssessed) || 0,
        regions: Array.isArray(metrics.regions) ? metrics.regions : [],
        critical_shortage_occupations: Array.isArray(metrics.criticalShortageOccupations)
          ? metrics.criticalShortageOccupations
          : [],
        youth_vs_market_demand: Array.isArray(metrics.youthCareerAspirationVsMarketDemand)
          ? metrics.youthCareerAspirationVsMarketDemand
          : [],
      },
      { onConflict: 'country_code, reporting_year, reporting_quarter' }
    );
  });
}

export async function syncDifAuditToSupabase(audit: any): Promise<boolean> {
  if (!audit || !audit.itemId || !audit.focalGroup) return false;
  return safeSync('dif_calibration_audits', async (client) => {
    return await client.from('dif_calibration_audits').insert({
      id: toDeterministicUuid(audit.id),
      item_id: String(audit.itemId),
      focal_group: String(audit.focalGroup),
      reference_group: String(audit.referenceGroup || 'Urban Benchmark Sample'),
      mantel_haenszel_chi_sq: Number(audit.mantelHaenszelChiSq) || 0,
      delta_dif_metric: Number(audit.deltaDifMetric) || 0,
      classification: String(audit.classification || 'A (Negligible DIF)'),
      invariance_confirmed: Boolean(audit.invarianceConfirmed),
      auditor_id: isValidUuid(audit.auditorId) ? audit.auditorId : null,
      audit_timestamp: audit.auditTimestamp || new Date().toISOString(),
      notes: audit.notes || null,
    });
  });
}

export async function syncAssessmentResultToSupabase(safeResult: any): Promise<boolean> {
  if (!safeResult || !isValidUuid(safeResult.userId)) return false;
  return safeSync('assessment_results', async (client) => {
    const sessionUuid = toDeterministicUuid(`session:${safeResult.id}`);
    const resultUuid = toDeterministicUuid(safeResult.id);
    const orgUuid = safeResult.organizationId ? toDeterministicUuid(safeResult.organizationId) : null;

    const sessionRes = await client.from('assessment_sessions').upsert(
      {
        id: sessionUuid,
        user_id: safeResult.userId,
        organization_id: orgUuid,
        status: 'completed',
        completed_at: safeResult.completedAt || new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (sessionRes.error) return sessionRes;

    return await client.from('assessment_results').upsert(
      {
        id: resultUuid,
        session_id: sessionUuid,
        user_id: safeResult.userId,
        assessment_version: safeResult.assessmentVersion || 'v2.4-SubSaharanNorms',
        norm_group_id: safeResult.normGroupId || null,
        assessed_categories: Array.isArray(safeResult.assessedCategories)
          ? safeResult.assessedCategories
          : [],
        validity: safeResult.validity || {},
        big_five: safeResult.bigFive || {},
        riasec: safeResult.riasec || {},
        cognitive: safeResult.cognitive || {},
        career_values: Array.isArray(safeResult.careerValues) ? safeResult.careerValues : [],
        skills: Array.isArray(safeResult.skills) ? safeResult.skills : [],
        emotional_competencies: safeResult.emotionalCompetencies || {},
        harmonic_forecast: safeResult.harmonicForecast || {},
        ai_industrial_alignment: safeResult.harmonicForecast?.aiIndustrialAlignment || {},
        sha256_checksum: String(safeResult.sha256Checksum || ''),
        completed_at: safeResult.completedAt || new Date().toISOString(),
      },
      { onConflict: 'session_id' }
    );
  });
}

export async function syncSecurityAuditLogToSupabase(entry: {
  id?: string;
  userId?: string;
  actor: string;
  eventType: string;
  targetEntity: string;
  recordDigest?: string;
  statutoryBasis?: string;
  status?: string;
}): Promise<boolean> {
  return safeSync('security_audit_logs', async (client) => {
    return await client.from('security_audit_logs').insert({
      id: toDeterministicUuid(entry.id),
      user_id: isValidUuid(entry.userId) ? entry.userId : null,
      actor: String(entry.actor || 'system'),
      event_type: String(entry.eventType || 'AUDIT_EVENT'),
      target_entity: String(entry.targetEntity || 'platform'),
      record_digest: entry.recordDigest || null,
      statutory_basis: entry.statutoryBasis || 'POPIA Section 11 & GDPR Article 22',
      status: String(entry.status || 'SUCCESS'),
    });
  });
}

export async function syncRoadmapToSupabase(
  userId: string,
  occupationId: string,
  milestones: any[]
): Promise<boolean> {
  if (!isValidUuid(userId) || !occupationId || !Array.isArray(milestones)) return false;
  return safeSync('career_roadmaps', async (client) => {
    const delRes = await client
      .from('career_roadmaps')
      .delete()
      .eq('user_id', userId)
      .eq('occupation_id', occupationId);
    if (delRes.error) return delRes;
    if (milestones.length === 0) return { error: null };

    const rows = milestones.slice(0, 50).map((m: any, idx: number) => ({
      id: isValidUuid(m?.id) ? m.id : toDeterministicUuid(`roadmap:${userId}:${occupationId}:${idx}:${m?.title || idx}`),
      user_id: userId,
      occupation_id: String(occupationId),
      phase: String(m?.phase || '0-3 Months (Immediate Skills)'),
      title: String(m?.title || `Milestone ${idx + 1}`),
      description: String(m?.description || ''),
      category: String(m?.category || 'Skill Acquisition'),
      completed: Boolean(m?.completed),
      completed_at: m?.completed ? m?.completedAt || new Date().toISOString() : null,
      resource_link: m?.resourceLink || null,
      order_index: idx,
    }));

    return await client.from('career_roadmaps').insert(rows);
  });
}

export async function purgeUserFromSupabase(userId: string): Promise<boolean> {
  if (!isValidUuid(userId)) return false;
  return safeSync('profiles:purge', async (client) => {
    await client.from('career_roadmaps').delete().eq('user_id', userId);
    await client.from('career_recommendations').delete().eq('user_id', userId);
    await client.from('candidate_responses').delete().eq('user_id', userId);
    await client.from('assessment_results').delete().eq('user_id', userId);
    await client.from('assessment_sessions').delete().eq('user_id', userId);
    return await client
      .from('profiles')
      .update({
        full_name: '[REDACTED_POPIA_ERASURE]',
        email: `erased_${userId.slice(0, 8)}@redacted.local`,
        extracted_skills: [],
        consent_accepted: false,
      })
      .eq('id', userId);
  });
}

export async function syncFullStoreToSupabase(store: any): Promise<{
  configured: boolean;
  syncedCounts: Record<string, number>;
}> {
  if (!isSupabaseAdminConfigured() || !store) {
    return { configured: false, syncedCounts: {} };
  }
  const counts: Record<string, number> = {
    organizations: 0,
    orgMembers: 0,
    profiles: 0,
    occupations: 0,
    campaigns: 0,
    invitations: 0,
    assessmentResults: 0,
    verifiedBadges: 0,
    difAudits: 0,
    govIndicators: 0,
    intakeRequests: 0,
    roadmaps: 0,
  };

  for (const org of store.organizations || []) {
    if (await syncOrganizationToSupabase(org)) counts.organizations += 1;
  }
  for (const user of store.users || []) {
    if (await syncProfileToSupabase(user)) counts.profiles += 1;
  }
  for (const member of store.orgMembers || []) {
    if (await syncOrgMemberToSupabase(member)) counts.orgMembers += 1;
  }
  for (const occ of store.occupations || []) {
    if (await syncOccupationToSupabase(occ)) counts.occupations += 1;
  }
  for (const camp of store.campaigns || []) {
    if (await syncCampaignToSupabase(camp)) counts.campaigns += 1;
  }
  for (const inv of store.invitations || []) {
    if (await syncInvitationToSupabase(inv)) counts.invitations += 1;
  }
  for (const res of store.assessmentResults || []) {
    if (await syncAssessmentResultToSupabase(res)) counts.assessmentResults += 1;
  }
  for (const badge of store.verifiedBadges || []) {
    if (await syncVerifiedBadgeToSupabase(badge)) counts.verifiedBadges += 1;
  }
  for (const audit of store.difAudits || []) {
    if (await syncDifAuditToSupabase(audit)) counts.difAudits += 1;
  }
  for (const [countryCode, metrics] of Object.entries(store.govIndicators || {})) {
    if (await syncGovIndicatorToSupabase(countryCode, metrics)) counts.govIndicators += 1;
  }
  for (const intake of store.intakeRequests || []) {
    if (await syncCommercialIntakeToSupabase(intake)) counts.intakeRequests += 1;
  }
  for (const payout of store.stripePayoutLedger || store.tremendousPayoutLedger || []) {
    await syncStripePayoutToSupabase(payout);
  }
  for (const [uid, occMaps] of Object.entries(store.roadmaps || {})) {
    if (occMaps && typeof occMaps === 'object') {
      for (const [occId, milestones] of Object.entries(occMaps as Record<string, any[]>)) {
        if (await syncRoadmapToSupabase(uid, occId, milestones)) counts.roadmaps += 1;
      }
    }
  }
  if (store.visaKeyRotation) {
    await syncVisaRotationToSupabase(store.visaKeyRotation);
  }

  return { configured: true, syncedCounts: counts };
}

export async function hydrateStoreFromSupabase(store: any): Promise<boolean> {
  const client = getSupabaseAdminClient();
  if (!client || !store) return false;
  let mutated = false;

  try {
    if (!Array.isArray(store.organizations) || store.organizations.length === 0) {
      const { data: orgs } = await client.from('organizations').select('*').limit(500);
      if (Array.isArray(orgs) && orgs.length > 0) {
        store.organizations = orgs.map((o: any) => ({
          id: o.id,
          name: o.name,
          type: o.type,
          slug: o.slug,
          domain: o.domain,
          country: o.country,
          city: o.city,
          verified: Boolean(o.verified),
          licenseTier: o.license_tier,
          maxCohortSeats: o.max_cohort_seats,
          activeCohortSeats: o.active_cohort_seats,
          createdAt: o.created_at,
        }));
        mutated = true;
      }
    }

    if (!Array.isArray(store.users) || store.users.length === 0) {
      const { data: profiles } = await client.from('profiles').select('*').limit(1000);
      if (Array.isArray(profiles) && profiles.length > 0) {
        store.users = profiles.map((p: any) => ({
          id: p.id,
          role: p.role || 'individual',
          fullName: p.full_name,
          email: String(p.email || '').toLowerCase(),
          country: p.country || 'South Africa',
          city: p.city || '',
          ageBand: p.age_band || '',
          currentStatus: p.current_status || '',
          educationalBackground: p.educational_background || '',
          targetIndustries: Array.isArray(p.target_industries) ? p.target_industries : [],
          preferredLanguages: Array.isArray(p.preferred_languages) ? p.preferred_languages : ['English'],
          extractedSkills: Array.isArray(p.extracted_skills) ? p.extracted_skills : [],
          settings: p.settings && typeof p.settings === 'object' ? p.settings : undefined,
          organizationId: p.organization_id || null,
          consentAccepted: p.consent_accepted !== false,
          consentDate: p.consent_date,
          createdAt: p.created_at,
          accountStatus: p.consent_accepted === false ? 'suspended' : 'active',
        }));
        mutated = true;
      }
    }

    if (!Array.isArray(store.orgMembers) || store.orgMembers.length === 0) {
      const { data: members } = await client.from('organization_members').select('*').limit(500);
      if (Array.isArray(members) && members.length > 0) {
        store.orgMembers = members.map((m: any) => ({
          id: m.id,
          organizationId: m.organization_id,
          userId: m.user_id,
          roleInOrg: m.role_in_org,
          createdAt: m.created_at,
        }));
        mutated = true;
      }
    }

    if (!Array.isArray(store.occupations) || store.occupations.length === 0) {
      const { data: occs } = await client.from('occupations').select('*').limit(500);
      if (Array.isArray(occs) && occs.length > 0) {
        store.occupations = occs.map((o: any) => ({
          id: o.id,
          title: o.title,
          iscoCode: o.isco_code,
          industry: o.industry,
          riasecCode: o.riasec_code,
          demandTier: o.demand_tier,
          salaryEstimates: o.salary_estimates || {},
          jobDescription: o.job_description,
          keyResponsibilities: Array.isArray(o.key_responsibilities) ? o.key_responsibilities : [],
          essentialSkills: Array.isArray(o.essential_skills) ? o.essential_skills : [],
          recommendedQualifications: Array.isArray(o.recommended_qualifications) ? o.recommended_qualifications : [],
          africanAcademicHubs: Array.isArray(o.african_academic_hubs) ? o.african_academic_hubs : [],
          globalCertifications: Array.isArray(o.global_certifications) ? o.global_certifications : [],
          psychometricEvidenceExplanation: o.psychometric_evidence_explanation || '',
          growthPathway: o.growth_pathway || '',
          transitionDifficulty: o.transition_difficulty || 'Moderate Bridge Needed',
          aiResilienceTier: o.ai_resilience_tier,
          aiAutomationExposure: o.ai_automation_exposure,
          aiAugmentationOpportunity: o.ai_augmentation_opportunity,
          youthEmploymentOutlook: o.youth_employment_outlook,
          regionalMacroContext: o.regional_macro_context || {},
        }));
        mutated = true;
      }
    }

    if (!Array.isArray(store.campaigns) || store.campaigns.length === 0) {
      const { data: camps } = await client.from('enterprise_campaigns').select('*').limit(300);
      if (Array.isArray(camps) && camps.length > 0) {
        store.campaigns = camps.map((c: any) => {
          const invited = Number(c.candidates_invited || 0);
          const completed = Number(c.completed_count || 0);
          return {
            id: c.id,
            organizationId: c.organization_id,
            organizationName: c.organization_name || 'Partner Institution',
            createdBy: c.created_by || null,
            name: c.name,
            targetRole: c.target_role,
            candidatesInvited: invited,
            completed,
            completionRate: invited > 0 ? Number(((completed / invited) * 100).toFixed(1)) : 0,
            cutOffSten: Number(c.cut_off_sten || 7),
            deadline: c.deadline,
            status: c.status || 'Active',
          };
        });
        mutated = true;
      }
    }

    if (!Array.isArray(store.invitations) || store.invitations.length === 0) {
      const { data: invs } = await client.from('campaign_invitations').select('*').limit(500);
      if (Array.isArray(invs) && invs.length > 0) {
        store.invitations = invs.map((i: any) => ({
          id: i.id,
          campaignId: i.campaign_id,
          candidateEmail: i.candidate_email,
          candidateUserId: i.candidate_user_id || null,
          token: i.token,
          status: i.status || 'pending',
          invitedAt: i.invited_at,
          completedAt: i.completed_at,
        }));
        mutated = true;
      }
    }

    if (!Array.isArray(store.intakeRequests) || store.intakeRequests.length === 0) {
      const { data: intakes } = await client
        .from('commercial_intake_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);
      if (Array.isArray(intakes) && intakes.length > 0) {
        store.intakeRequests = intakes.map((r: any) => ({
          id: r.id,
          type: r.intake_type,
          referenceId: r.reference_id,
          title: r.title,
          contactName: r.contact_name,
          contactEmail: r.contact_email,
          organizationName: r.organization_name,
          organizationId: r.organization_id || null,
          country: r.country,
          volumeOrTier: r.volume_or_tier,
          pendingMaxSeats: r.pending_max_seats ?? undefined,
          pendingLicenseTier: r.pending_license_tier || undefined,
          amount: r.amount !== null && r.amount !== undefined ? Number(r.amount) : undefined,
          expectedAmountUsd:
            r.expected_amount_usd !== null && r.expected_amount_usd !== undefined
              ? Number(r.expected_amount_usd)
              : undefined,
          currency: r.currency,
          paymentMethod: r.payment_method,
          paymentStatus: r.payment_status,
          status: r.status,
          stripeSessionId:
            typeof r.tremendous_invoice_id === 'string' && r.tremendous_invoice_id.startsWith('cs_')
              ? r.tremendous_invoice_id
              : undefined,
          stripeInvoiceId:
            typeof r.tremendous_invoice_id === 'string' && r.tremendous_invoice_id.startsWith('in_')
              ? r.tremendous_invoice_id
              : undefined,
          tremendousInvoiceId: r.tremendous_invoice_id || null,
          gatewaySettlementId: r.gateway_settlement_id || undefined,
          settledAt: r.settled_at || undefined,
          userId: r.user_id,
          notes: r.notes,
          createdAt: r.created_at,
        }));
        mutated = true;
      }
    }

    if (
      (!Array.isArray(store.stripePayoutLedger) || store.stripePayoutLedger.length === 0) &&
      (!Array.isArray(store.tremendousPayoutLedger) || store.tremendousPayoutLedger.length === 0)
    ) {
      const { data: payouts } = await client
        .from('tremendous_payout_ledger')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (Array.isArray(payouts) && payouts.length > 0) {
        const mapped = payouts.map((p: any) => ({
          id: p.id,
          organizationId: p.organization_id || null,
          invoiceReferenceId: p.invoice_reference_id || null,
          stripeTransferId: p.tremendous_order_id || null,
          stripePayoutId: p.tremendous_reward_id || null,
          tremendousOrderId: p.tremendous_order_id || null,
          tremendousRewardId: p.tremendous_reward_id || null,
          recipientEmail: String(p.recipient_email || '').toLowerCase(),
          recipientName: p.recipient_name,
          amount: Number(p.amount),
          currencyCode: p.currency_code,
          amountUsd: Number(p.amount_usd),
          status: p.status,
          correlationId: p.correlation_id,
          actorUserId: p.actor_user_id || null,
          actorEmail: p.actor_email || null,
          createdAt: p.created_at,
        }));
        store.stripePayoutLedger = mapped;
        store.tremendousPayoutLedger = mapped;
        mutated = true;
      }
    }

    if (!store.govIndicators || Object.keys(store.govIndicators).length === 0) {
      const { data: govs } = await client.from('government_workforce_indicators').select('*').limit(100);
      if (Array.isArray(govs) && govs.length > 0) {
        const mapped: Record<string, any> = {};
        for (const g of govs) {
          mapped[g.country_code] = {
            countryName: g.country_name,
            activeLaborSurveys: g.active_labor_surveys,
            totalYouthAssessed: g.total_youth_assessed,
            regions: Array.isArray(g.regions) ? g.regions : [],
            criticalShortageOccupations: Array.isArray(g.critical_shortage_occupations)
              ? g.critical_shortage_occupations
              : [],
            youthCareerAspirationVsMarketDemand: Array.isArray(g.youth_vs_market_demand)
              ? g.youth_vs_market_demand
              : [],
          };
        }
        store.govIndicators = mapped;
        mutated = true;
      }
    }

    if (!Array.isArray(store.difAudits) || store.difAudits.length === 0) {
      const { data: audits } = await client
        .from('dif_calibration_audits')
        .select('*')
        .order('audit_timestamp', { ascending: false })
        .limit(200);
      if (Array.isArray(audits) && audits.length > 0) {
        store.difAudits = audits.map((a: any) => ({
          id: a.id,
          itemId: a.item_id,
          focalGroup: a.focal_group,
          referenceGroup: a.reference_group,
          mantelHaenszelChiSq: Number(a.mantel_haenszel_chi_sq || 0),
          deltaDifMetric: Number(a.delta_dif_metric || 0),
          classification: a.classification,
          invarianceConfirmed: Boolean(a.invariance_confirmed),
          auditorId: a.auditor_id,
          auditTimestamp: a.audit_timestamp,
          notes: a.notes,
        }));
        mutated = true;
      }
    }

    if (!Array.isArray(store.assessmentResults) || store.assessmentResults.length === 0) {
      const { data: results } = await client
        .from('assessment_results')
        .select('*')
        .order('completed_at', { ascending: false })
        .limit(500);
      if (Array.isArray(results) && results.length > 0) {
        const userMap = new Map<string, any>((store.users || []).map((u: any) => [u.id, u]));
        store.assessmentResults = results.map((r: any) => {
          const owner = userMap.get(r.user_id);
          return {
            id: r.id,
            userId: r.user_id,
            completedAt: r.completed_at,
            assessmentVersion: r.assessment_version,
            normGroupId: r.norm_group_id || 'norm_tertiary_all',
            assessedCategories: Array.isArray(r.assessed_categories) ? r.assessed_categories : [],
            validity: r.validity || {},
            bigFive: r.big_five || {},
            riasec: r.riasec || {},
            cognitive: r.cognitive || {},
            careerValues: Array.isArray(r.career_values) ? r.career_values : [],
            skills: Array.isArray(r.skills) ? r.skills : [],
            emotionalCompetencies: r.emotional_competencies || undefined,
            harmonicForecast: r.harmonic_forecast || {},
            sha256Checksum: r.sha256_checksum || '',
            country: owner?.country || 'South Africa',
            city: owner?.city || '',
            organizationId: owner?.organizationId || null,
            researchAnonymization: owner?.settings?.researchAnonymization !== false,
          };
        });
        if (!Array.isArray(store.sessionSummaries) || store.sessionSummaries.length === 0) {
          store.sessionSummaries = store.assessmentResults.map((r: any) => {
            const owner = userMap.get(r.userId);
            return {
              id: r.id,
              userId: r.userId,
              candidateName: owner?.fullName || 'Verified Candidate',
              organizationId: owner?.organizationId || null,
              hollandCode: r.riasec?.hollandCode || 'IRC',
              cognitivePercentile: Number(r.cognitive?.overallPercentile || 50),
              consistencyScore: Number(r.validity?.consistencyScore || 0),
              validityStatus: r.validity?.status || 'valid',
              sha256Checksum: r.sha256Checksum || '',
              completedAt: r.completedAt,
              skills: Array.isArray(r.skills) ? r.skills : [],
            };
          });
        }
        mutated = true;
      }
    }

    if (!Array.isArray(store.verifiedBadges) || store.verifiedBadges.length === 0) {
      const { data: badges } = await client.from('verified_badges').select('*').limit(500);
      if (Array.isArray(badges) && badges.length > 0) {
        store.verifiedBadges = badges.map((b: any) => ({
          verificationId: b.verification_id,
          verificationUrl: b.verification_url,
          digest: b.digest,
          userId: b.user_id,
          candidateName: b.candidate_name,
          country: b.country,
          language: b.language,
          hollandCode: b.holland_code,
          expressionArchetype: b.expression_archetype,
          dominantTrait: b.dominant_trait,
          dominantSten: Number(b.dominant_sten || 8),
          cognitivePercentile: Number(b.cognitive_percentile || 75),
          ipqScore: Number(b.ipq_score || 78),
          emotionalPct: Number(b.emotional_pct || 76),
          topCareerTitle: b.top_career_title || '',
          completedModulesCount: Number(b.completed_modules_count || 6),
          successTitle: b.success_title,
          successDescription: b.success_description,
          socialPostCopy: b.social_post_copy,
          competencyHighlights: Array.isArray(b.competency_highlights) ? b.competency_highlights : [],
          issuedAt: b.issued_at,
        }));
        mutated = true;
      }
    }

    if (!store.roadmaps || Object.keys(store.roadmaps).length === 0) {
      const { data: rms } = await client
        .from('career_roadmaps')
        .select('*')
        .order('order_index', { ascending: true })
        .limit(1000);
      if (Array.isArray(rms) && rms.length > 0) {
        const grouped: Record<string, Record<string, any[]>> = {};
        for (const r of rms) {
          if (!r.user_id || !r.occupation_id) continue;
          if (!grouped[r.user_id]) grouped[r.user_id] = {};
          if (!grouped[r.user_id][r.occupation_id]) grouped[r.user_id][r.occupation_id] = [];
          grouped[r.user_id][r.occupation_id].push({
            id: r.id,
            phase: r.phase,
            title: r.title,
            description: r.description,
            category: r.category,
            completed: Boolean(r.completed),
            completedAt: r.completed_at || undefined,
            resourceLink: r.resource_link || undefined,
          });
        }
        store.roadmaps = grouped;
        mutated = true;
      }
    }

    if (!Array.isArray(store.securityLogs) || store.securityLogs.length === 0) {
      const { data: logs } = await client
        .from('security_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (Array.isArray(logs) && logs.length > 0) {
        store.securityLogs = logs.map((l: any) => ({
          id: l.id,
          userId: l.user_id || undefined,
          actor: l.actor,
          eventType: l.event_type,
          targetEntity: l.target_entity,
          recordDigest: l.record_digest,
          statutoryBasis: l.statutory_basis,
          status: l.status,
          createdAt: l.created_at,
        }));
        mutated = true;
      }
    }
  } catch (err: any) {
    console.warn('[SupabaseAdmin] hydrate warning:', err?.message || err);
  }

  return mutated;
}
