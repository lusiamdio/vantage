import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildLaborMarketGroundingPrompt } from './src/data/laborMarketKnowledge';
import { FULL_ASSESSMENT_SECTIONS } from './src/data/assessments';
import { OCCUPATIONAL_DATABASE } from './src/data/occupations';
import { calculatePsychometricScores, NORM_GROUP_CALIBRATIONS } from './src/services/scoringEngine';
import type { AssessmentCategory, AssessmentResultRecord, CandidateResponse } from './src/types';
import { createVisaRouter, getVisaCredentials } from './server/visaService';
import {
  createStripeCheckoutSession,
  createStripeRouter,
  fetchStripePaymentStatus,
  fromStripeMinorUnits,
  getStripeCredentials,
  verifyStripeWebhookSignature,
} from './server/stripeService';
import { PlatformStore, PlatformStoreManager } from './server/platformStore';
import {
  consumeSharedRateLimitInSupabase,
  deleteCampaignInSupabase,
  deleteInvitationInSupabase,
  deleteOccupationInSupabase,
  hydrateStoreFromSupabase,
  isSupabaseAdminConfigured,
  purgeUserFromSupabase,
  syncAssessmentResultToSupabase,
  syncCampaignToSupabase,
  syncCommercialIntakeToSupabase,
  syncDifAuditToSupabase,
  syncFullStoreToSupabase,
  syncGovIndicatorToSupabase,
  syncInvitationToSupabase,
  syncOccupationToSupabase,
  syncOrgMemberToSupabase,
  syncOrganizationToSupabase,
  syncProfileToSupabase,
  syncRoadmapToSupabase,
  syncSecurityAuditLogToSupabase,
  syncStripePayoutToSupabase,
  syncVerifiedBadgeToSupabase,
  syncVisaRotationToSupabase,
  syncVisaTransactionToSupabase,
  verifyBadgeFromSupabase,
  verifySupabaseAdminBridge,
} from './server/supabaseAdmin';
import {
  getPublicSitemapEntries,
  parseLocationToRoute,
  resolveSeoMetadata,
} from './src/services/routeRegistry';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const INSTITUTIONAL_PLANS: Record<
  '1000' | '2500' | '5000' | '25000',
  { maxSeats: number; baseUsd: number; licenseTier: string }
> = {
  '1000': { maxSeats: 1000, baseUsd: 3500, licenseTier: 'Institutional Standard' },
  '2500': { maxSeats: 2500, baseUsd: 7500, licenseTier: 'Institutional Growth (2,500 Seats)' },
  '5000': { maxSeats: 5000, baseUsd: 12000, licenseTier: 'Institutional Enterprise' },
  '25000': { maxSeats: 25000, baseUsd: 45000, licenseTier: 'Multi-Campus Consortium' },
};

export const CURRENCY_RATES: Record<'USD' | 'ZAR' | 'KES' | 'NGN', number> = {
  USD: 1,
  ZAR: 18.5,
  KES: 130,
  NGN: 1550,
};

const VALID_ASSESSMENT_CATEGORIES = new Set<AssessmentCategory>([
  'personality_big_five',
  'career_interests_riasec',
  'cognitive_aptitude',
  'workplace_skills',
  'career_values',
  'emotional_competencies',
]);

const ALLOWED_USER_SETTING_KEYS = new Set([
  'language',
  'preferredCurrency',
  'currency',
  'defaultNormGroupId',
  'normGroupId',
  'emailAlerts',
  'careerTelemetrics',
  'telemetryOptIn',
  'researchAnonymization',
  'showPredictiveForecasts',
  'compactTables',
  'compactView',
  'accessibilityMode',
  'highContrast',
  'notificationsEnabled',
  'erasureRequestedAt',
]);

export interface ServerSubkeys {
  sessionKey: Buffer;
  resultIntegrityKey: Buffer;
  badgeSigningKey: Buffer;
  checkoutProofKey: Buffer;
}

export interface RateLimitStore {
  consume(
    key: string,
    maxRequests: number,
    windowMs: number
  ): Promise<{
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
    count: number;
  }>;
}

export interface CreateAppOptions {
  sessionSecret?: string;
  resultIntegritySecret?: string;
  storePath?: string | null;
  adminEmail?: string;
  adminPassword?: string;
  adminPasswordHash?: string;
  paymentWebhookSecret?: string;
  trustedProxies?: string[] | string | boolean;
  rateLimitStore?: RateLimitStore;
  supabaseTokenVerifier?: (
    accessToken: string
  ) => Promise<{ userId: string; email: string } | null>;
  stripeExecuteRequest?: (
    baseUrl: string,
    secretKey: string,
    method: 'GET' | 'POST',
    upstreamPath: string,
    payload?: unknown
  ) => Promise<{ status: number; data: any }>;
  stripePaymentFetcher?: (identifier: string) => Promise<{
    configured: boolean;
    ok: boolean;
    paid: boolean;
    status?: string;
    amount?: number;
    currencyCode?: string;
    gatewayRef?: string;
    error?: string;
  }>;
  visaExecuteRequest?: (opts: {
    baseUrl: string;
    fullPath: string;
    method: 'GET' | 'POST';
    headers: Record<string, string>;
    requestBodyStr: string;
    agent?: any;
  }) => Promise<{ statusCode: number; body: string }>;
  aiClient?: GoogleGenAI | null;
  openaiApiKey?: string;
  badgeCopyGenerator?: (context: {
    candidateName: string;
    hollandCode: string;
    cognitivePercentile: number;
    ipqScore: number;
    language: 'en' | 'fr' | 'pt';
  }) => Promise<{
    successTitle: string;
    successDescription: string;
    socialPostCopy: string;
    competencyHighlights: string[];
  }>;
}

function isPlaceholderSecret(val: string): boolean {
  const lower = val.toLowerCase();
  return (
    !val ||
    val.length < 16 ||
    lower.includes('your-') ||
    lower.includes('placeholder') ||
    lower.includes('changeme') ||
    lower.startsWith('my_')
  );
}

export function validateStartupSecrets(env: Record<string, string | undefined> = process.env): {
  sessionSecret: string;
} {
  const raw = (env.SESSION_SECRET || env.AUTH_SECRET || '').trim();
  if (isPlaceholderSecret(raw)) {
    throw new Error(
      'FATAL: SESSION_SECRET environment variable must be set to a strong non-placeholder secret of at least 16 characters.'
    );
  }
  return { sessionSecret: raw };
}

export function deriveServerSubkeys(
  sessionSecret: string,
  resultIntegrityOverride?: string
): ServerSubkeys {
  const sessionKey = Buffer.from(
    crypto.hkdfSync('sha256', sessionSecret, 'vantage:salt:v1', 'vantage:session-auth', 32)
  );
  const integrityMaterial =
    resultIntegrityOverride && !isPlaceholderSecret(resultIntegrityOverride)
      ? resultIntegrityOverride
      : sessionSecret;
  const resultIntegrityKey = Buffer.from(
    crypto.hkdfSync('sha256', integrityMaterial, 'vantage:salt:v1', 'vantage:result-integrity', 32)
  );
  const badgeSigningKey = Buffer.from(
    crypto.hkdfSync('sha256', sessionSecret, 'vantage:salt:v1', 'vantage:badge-signing', 32)
  );
  const checkoutProofKey = Buffer.from(
    crypto.hkdfSync('sha256', sessionSecret, 'vantage:salt:v1', 'vantage:checkout-proof', 32)
  );
  return { sessionKey, resultIntegrityKey, badgeSigningKey, checkoutProofKey };
}

function canonicalAssessmentIntegrityPayload(result: Partial<AssessmentResultRecord>): string {
  return JSON.stringify({
    v: 2,
    id: String(result.id || ''),
    userId: String(result.userId || ''),
    completedAt: String(result.completedAt || ''),
    normGroupId: String(result.normGroupId || 'norm_tertiary_all'),
    assessedCategories: Array.isArray(result.assessedCategories)
      ? [...result.assessedCategories].sort()
      : [],
    validity: result.validity || {},
    bigFive: result.bigFive || {},
    riasec: result.riasec || {},
    cognitive: result.cognitive || {},
    emotionalCompetencies: result.emotionalCompetencies || null,
  });
}

export function computeAssessmentIntegrityDigest(
  result: Partial<AssessmentResultRecord>,
  key: Buffer
): string {
  return crypto
    .createHmac('sha256', key)
    .update(canonicalAssessmentIntegrityPayload(result))
    .digest('hex');
}

export function verifyAssessmentIntegrityDigest(
  result: Partial<AssessmentResultRecord> | null | undefined,
  key: Buffer
): boolean {
  if (!result || typeof result.sha256Checksum !== 'string' || !result.sha256Checksum) {
    return false;
  }
  const expected = computeAssessmentIntegrityDigest(result, key);
  const providedBuf = Buffer.from(result.sha256Checksum.toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expected.toLowerCase(), 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function canonicalBadgeSignaturePayload(badge: {
  verificationId: string;
  userId?: string | null;
  issuedAt: string;
  candidateName: string;
  country: string;
  hollandCode: string;
  expressionArchetype?: string | null;
  dominantTrait?: string | null;
  dominantSten?: number | null;
  cognitivePercentile?: number | null;
  ipqScore?: number | null;
  emotionalPct?: number | null;
  topCareerTitle?: string | null;
  completedModulesCount?: number | null;
}): string {
  return JSON.stringify({
    v: 2,
    verificationId: String(badge.verificationId || '').toUpperCase(),
    userId: String(badge.userId || ''),
    issuedAt: String(badge.issuedAt || ''),
    candidateName: String(badge.candidateName || ''),
    country: String(badge.country || 'Global'),
    hollandCode: String(badge.hollandCode || ''),
    expressionArchetype: String(badge.expressionArchetype || ''),
    dominantTrait: String(badge.dominantTrait || ''),
    dominantSten: Number(badge.dominantSten || 0),
    cognitivePercentile: Number(badge.cognitivePercentile || 0),
    ipqScore: Number(badge.ipqScore || 0),
    emotionalPct: Number(badge.emotionalPct || 0),
    topCareerTitle: String(badge.topCareerTitle || ''),
    completedModulesCount: Number(badge.completedModulesCount || 0),
  });
}

export function signBadgePayload(
  badge: Parameters<typeof canonicalBadgeSignaturePayload>[0],
  key: Buffer
): string {
  return crypto
    .createHmac('sha256', key)
    .update(canonicalBadgeSignaturePayload(badge))
    .digest('hex')
    .toUpperCase();
}

export function verifyBadgeDigest(
  badge: (Parameters<typeof canonicalBadgeSignaturePayload>[0] & { digest?: string }) | null | undefined,
  key: Buffer
): boolean {
  if (!badge || typeof badge.digest !== 'string' || badge.digest.length < 32) {
    return false;
  }
  const expected = signBadgePayload(badge, key);
  const actualBuf = Buffer.from(badge.digest.trim().toUpperCase(), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function sanitizeInput(text: unknown, maxLen: number = 150): string {
  if (typeof text !== 'string') return '';
  return text
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F<>{}`$]/g, '')
    .replace(/[^\p{L}\p{N}\p{M}\s.,;:()'"’‘\-–—/@&+_]/gu, '')
    .slice(0, maxLen)
    .trim();
}

function sanitizeText(text: unknown, maxLen: number = 4000): string {
  if (typeof text !== 'string') return '';
  return text
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>{}`$]/g, '')
    .slice(0, maxLen)
    .trim();
}

function resolveSafeVerificationOrigin(rawOrigin: unknown, req: express.Request): string {
  const candidate = typeof rawOrigin === 'string' ? rawOrigin.trim() : '';
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // fall through
    }
  }
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // fall through
    }
  }
  const proto = req.protocol === 'https' ? 'https' : 'http';
  const host = req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRequestOrigin(req: express.Request): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const protoHeader = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const proto = protoHeader.split(',')[0].trim();
  const hostHeader = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  const host = hostHeader.split(',')[0].trim();
  return `${proto}://${host}`;
}

function injectRouteSeoIntoHtml(
  html: string,
  pathname: string,
  search: string,
  origin: string,
  cspNonce?: string
): string {
  const parsed = parseLocationToRoute(pathname, search);
  const seo = resolveSeoMetadata(parsed, origin, 'en');
  const ogImageUrl = `${origin}/og-image.jpg`;

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seo.title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = out.replace(
    /<meta\s+name="keywords"[\s\S]*?\/>/i,
    `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`
  );
  out = out.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`
  );
  out = out.replace(
    /<meta\s+name="googlebot"[\s\S]*?\/>/i,
    `<meta name="googlebot" content="${escapeHtmlAttr(seo.robots)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
  );

  const canonicalAndHreflangTags = [
    `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="fr" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="pt" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
  ].join('\n    ');

  out = out.replace(/<\/head>/i, `    ${canonicalAndHreflangTags}\n  </head>`);

  if (cspNonce) {
    const escapedNonce = escapeHtmlAttr(cspNonce);
    out = out.replace(/<script\b(?![^>]*\bnonce=)([^>]*)>/gi, `<script nonce="${escapedNonce}"$1>`);
  }

  return out;
}

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|ts|tsx|jsx|css|scss|less|map|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|mp4|webm|mp3|wav|pdf|txt|xml|webmanifest)$/i;

function isStaticAssetRequest(reqPath: string): boolean {
  return STATIC_ASSET_EXT_RE.test(reqPath);
}

interface GeneratedBadgeCopy {
  successTitle: string;
  successDescription: string;
  socialPostCopy: string;
  competencyHighlights: string[];
}

export function createApp(options: CreateAppOptions = {}) {
  const { sessionSecret } = options.sessionSecret
    ? { sessionSecret: options.sessionSecret }
    : validateStartupSecrets();

  const subkeys = deriveServerSubkeys(
    sessionSecret,
    options.resultIntegritySecret || process.env.RESULT_INTEGRITY_SECRET
  );

  const ADMIN_EMAIL = (
    options.adminEmail ||
    process.env.ADMIN_EMAIL ||
    'services@cognisacra.co.za'
  )
    .trim()
    .toLowerCase();

  const rawAdminPassword = (
    options.adminPassword !== undefined ? options.adminPassword : process.env.ADMIN_PASSWORD || ''
  ).trim();
  const rawAdminPasswordHash = (
    options.adminPasswordHash !== undefined
      ? options.adminPasswordHash
      : process.env.ADMIN_PASSWORD_HASH || ''
  ).trim();

  const ENV_ADMIN_SALT = crypto
    .createHash('sha256')
    .update(`vantage_admin_salt_${ADMIN_EMAIL}`)
    .digest('hex');

  let parsedAdminHash: { salt: string; hashBuf: Buffer } | null = null;
  if (rawAdminPasswordHash) {
    const clean = rawAdminPasswordHash.replace(/^scrypt\$/i, '').replace('$', ':');
    const [salt, hex] = clean.split(':');
    if (salt && hex && /^[0-9a-f]+$/i.test(hex)) {
      parsedAdminHash = { salt, hashBuf: Buffer.from(hex, 'hex') };
    }
  }
  const ENV_ADMIN_SCRYPT = rawAdminPassword
    ? crypto.scryptSync(rawAdminPassword, ENV_ADMIN_SALT, 64)
    : null;

  const isAdminCredentialConfigured = (): boolean => Boolean(parsedAdminHash || ENV_ADMIN_SCRYPT);

  const verifyAdminPassword = (candidatePassword: string): boolean => {
    if (typeof candidatePassword !== 'string' || !candidatePassword) return false;
    if (parsedAdminHash) {
      const candidateHash = crypto.scryptSync(
        candidatePassword,
        parsedAdminHash.salt,
        parsedAdminHash.hashBuf.length
      );
      if (candidateHash.length !== parsedAdminHash.hashBuf.length) return false;
      return crypto.timingSafeEqual(candidateHash, parsedAdminHash.hashBuf);
    }
    if (ENV_ADMIN_SCRYPT) {
      const candidateHash = crypto.scryptSync(candidatePassword, ENV_ADMIN_SALT, 64);
      if (candidateHash.length !== ENV_ADMIN_SCRYPT.length) return false;
      return crypto.timingSafeEqual(candidateHash, ENV_ADMIN_SCRYPT);
    }
    return false;
  };

  const storeManager = new PlatformStoreManager(options.storePath);
  const readStore = (): PlatformStore => storeManager.readStore();
  const writeStore = (s: PlatformStore): void => storeManager.writeStore(s);

  const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiApiKey = (
    options.openaiApiKey !== undefined ? options.openaiApiKey : process.env.OPENAI_API_KEY || ''
  ).trim();
  const ai: GoogleGenAI | null =
    options.aiClient !== undefined
      ? options.aiClient
      : geminiApiKey
        ? new GoogleGenAI({
            apiKey: geminiApiKey,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
          })
        : null;

  const trustedProxyEnv = (process.env.TRUSTED_PROXY_IPS || '').trim();
  const trustedProxyConfig =
    options.trustedProxies !== undefined
      ? options.trustedProxies
      : trustedProxyEnv
        ? trustedProxyEnv.split(',').map((s) => s.trim()).filter(Boolean)
        : ['loopback', 'linklocal', 'uniquelocal'];

  const app = express();
  app.set('trust proxy', trustedProxyConfig);
  app.disable('x-powered-by');

  app.use(
    express.json({
      limit: '768kb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  const AI_STUDIO_FRAME_ANCESTORS = [
    "'self'",
    'https://aistudio.google.com',
    'https://makersuite.google.com',
    'https://aistudio.corp.google.com',
    'https://aistudio-prod.corp.google.com',
    'https://aistudio-preprod.corp.google.com',
    'https://aistudio-staging.corp.google.com',
    'https://aistudio-autopush.corp.google.com',
    'https://aistudio-dev.corp.google.com',
    'https://aistudio-internal.corp.google.com',
    'https://aistudio-preprod-internal.corp.google.com',
    'https://aistudio-staging-internal.corp.google.com',
    'https://aistudio-autopush-internal.corp.google.com',
    'https://aistudio-dev-internal.corp.google.com',
    'https://localhost.corp.google.com:26001',
  ].join(' ');

  app.use((req, res, next) => {
    const cspNonce = crypto.randomBytes(16).toString('base64');
    res.locals.cspNonce = cspNonce;
    const reqHostname = (req.hostname || '').toLowerCase();
    const isAiStudioPreviewHost = /^ais-(?:dev|pre)-[a-z0-9.-]+\.run\.app$/i.test(reqHostname);
    const frameAncestorsDirective = isAiStudioPreviewHost
      ? `frame-ancestors ${AI_STUDIO_FRAME_ANCESTORS}`
      : "frame-ancestors 'none'";

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (!isAiStudioPreviewHost) {
      res.setHeader('X-Frame-Options', 'DENY');
    } else {
      res.removeHeader('X-Frame-Options');
    }
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        `script-src 'self' 'nonce-${cspNonce}'`,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com",
        frameAncestorsDirective,
        "base-uri 'self'",
        "object-src 'none'",
      ].join('; ')
    );
    if (process.env.NODE_ENV === 'production' || req.protocol === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  function appendSecurityLog(
    store: PlatformStore,
    entry: {
      actor: string;
      eventType: string;
      targetEntity: string;
      recordDigest?: string;
      statutoryBasis?: string;
      status?: string;
      userId?: string;
    }
  ) {
    const digest =
      entry.recordDigest ||
      crypto
        .createHash('sha256')
        .update(`${entry.eventType}:${entry.targetEntity}:${Date.now()}`)
        .digest('hex')
        .slice(0, 16);

    const logEntry = {
      id: `log_${crypto.randomBytes(4).toString('hex')}`,
      userId: entry.userId,
      actor: entry.actor,
      eventType: entry.eventType,
      targetEntity: entry.targetEntity,
      recordDigest: digest,
      statutoryBasis: entry.statutoryBasis || 'POPIA Section 11 & GDPR Article 22',
      status: entry.status || 'SUCCESS',
      createdAt: new Date().toISOString(),
    };
    store.securityLogs.unshift(logEntry);
    if (store.securityLogs.length > 300) {
      store.securityLogs = store.securityLogs.slice(0, 300);
    }
    void syncSecurityAuditLogToSupabase(logEntry);
  }

  interface RateLimitRecord {
    count: number;
    resetTime: number;
  }
  const MAX_RATE_LIMIT_BUCKETS = 5000;
  const rateLimitMap = new Map<string, RateLimitRecord>();
  const userAiQuotaMap = new Map<string, RateLimitRecord>();
  const failedAdminLogins = new Map<string, RateLimitRecord>();

  let rateLimiterBucketSeq = 0;

  function pruneRateLimitMap(map: Map<string, RateLimitRecord>, now: number) {
    for (const [k, rec] of map.entries()) {
      if (now > rec.resetTime) {
        map.delete(k);
      }
    }
    while (map.size >= MAX_RATE_LIMIT_BUCKETS) {
      const oldestKey = map.keys().next().value;
      if (oldestKey === undefined) break;
      map.delete(oldestKey);
    }
  }

  async function consumeRateLimitBucket(
    map: Map<string, RateLimitRecord>,
    key: string,
    maxRequests: number,
    windowMs: number
  ): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number; count: number }> {
    if (options.rateLimitStore) {
      return options.rateLimitStore.consume(key, maxRequests, windowMs);
    }
    if (!process.env.VITEST && isSupabaseAdminConfigured() && process.env.RATE_LIMIT_BACKEND !== 'memory') {
      const shared = await consumeSharedRateLimitInSupabase(key, maxRequests, windowMs);
      if (shared) {
        return {
          ...shared,
          count: Math.max(0, maxRequests - shared.remaining),
        };
      }
    }

    const now = Date.now();
    pruneRateLimitMap(map, now);
    const existing = map.get(key);
    if (!existing || now > existing.resetTime) {
      map.set(key, { count: 1, resetTime: now + windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
        count: 1,
      };
    }

    if (existing.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetTime - now) / 1000)),
        count: existing.count,
      };
    }

    existing.count += 1;
    // Refresh insertion order for LRU eviction under cap
    map.delete(key);
    map.set(key, existing);
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetTime - now) / 1000)),
      count: existing.count,
    };
  }

  function apiRateLimiter(maxRequests: number, windowMs: number): express.RequestHandler {
    const bucketId = ++rateLimiterBucketSeq;
    return async (req, res, next) => {
      try {
        const ip = req.ip || req.socket.remoteAddress || 'unknown-client';
        const key = `api:${bucketId}:${ip}`;
        const decision = await consumeRateLimitBucket(rateLimitMap, key, maxRequests, windowMs);
        if (!decision.allowed) {
          res.setHeader('Retry-After', decision.retryAfterSeconds.toString());
          return res.status(429).json({
            error: 'Too Many Requests',
            message: 'Security threshold exceeded. Please try again shortly.',
            retryAfterSeconds: decision.retryAfterSeconds,
          });
        }
        next();
      } catch (err) {
        next(err);
      }
    };
  }

  function userAiQuotaLimiter(maxRequests: number, windowMs: number): express.RequestHandler {
    return async (req, res, next) => {
      try {
        const caller = (req as any).callerAuth;
        if (!caller?.userId) {
          return res.status(401).json({ error: 'Unauthorized', message: 'Authenticated session required.' });
        }
        const key = `ai:user:${caller.userId}:${req.path}`;
        const decision = await consumeRateLimitBucket(userAiQuotaMap, key, maxRequests, windowMs);
        if (!decision.allowed) {
          res.setHeader('Retry-After', decision.retryAfterSeconds.toString());
          return res.status(429).json({
            error: 'AI Quota Exceeded',
            message: 'Per-user AI quota reached. Please retry shortly.',
            retryAfterSeconds: decision.retryAfterSeconds,
          });
        }
        next();
      } catch (err) {
        next(err);
      }
    };
  }

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    pruneRateLimitMap(rateLimitMap, now);
    pruneRateLimitMap(userAiQuotaMap, now);
    pruneRateLimitMap(failedAdminLogins, now);
  }, 60000);
  if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();

  const ADMIN_COOKIE_NAME = 'vantage_admin_session';
  const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  const USER_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

  function buildCookieHeader(
    name: string,
    value: string,
    maxAgeSeconds: number,
    req: express.Request
  ): string {
    const isHttps = process.env.NODE_ENV === 'production' || req.headers['x-forwarded-proto'] === 'https';
    if (isHttps) {
      return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=None; Secure; Partitioned; Max-Age=${maxAgeSeconds}`;
    }
    return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
  }

  function createSignedAdminToken(email: string): { token: string; expiresAt: number } {
    const expiresAt = Date.now() + ADMIN_SESSION_TTL_MS;
    const nonce = crypto.randomBytes(16).toString('hex');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'usr_superadmin_cognisacra',
        email,
        role: 'platform_superadmin',
        exp: expiresAt,
        nonce,
      }),
      'utf8'
    ).toString('base64url');

    const sig = crypto.createHmac('sha256', subkeys.sessionKey).update(payload).digest('base64url');
    return { token: `${payload}.${sig}`, expiresAt };
  }

  function verifySignedAdminToken(token: string | undefined): {
    valid: boolean;
    email?: string;
    exp?: number;
  } {
    if (!token || typeof token !== 'string' || !token.includes('.')) {
      return { valid: false };
    }
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };
    const [payload, sig] = parts;

    const expectedSig = crypto
      .createHmac('sha256', subkeys.sessionKey)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return { valid: false };
    }

    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (
        !decoded ||
        decoded.role !== 'platform_superadmin' ||
        typeof decoded.email !== 'string' ||
        decoded.email.toLowerCase() !== ADMIN_EMAIL ||
        typeof decoded.exp !== 'number' ||
        Date.now() > decoded.exp
      ) {
        return { valid: false };
      }
      return { valid: true, email: decoded.email, exp: decoded.exp };
    } catch {
      return { valid: false };
    }
  }

  function createSignedUserToken(user: {
    userId: string;
    email: string;
    role: string;
    organizationId?: string | null;
  }): { token: string; expiresAt: number } {
    const expiresAt = Date.now() + USER_SESSION_TTL_MS;
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.userId,
        email: user.email.toLowerCase(),
        role: user.role,
        organizationId: user.organizationId || null,
        exp: expiresAt,
        nonce: crypto.randomBytes(12).toString('hex'),
      }),
      'utf8'
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', subkeys.sessionKey).update(payload).digest('base64url');
    return { token: `${payload}.${sig}`, expiresAt };
  }

  function verifySignedUserToken(token: string | undefined): {
    valid: boolean;
    userId?: string;
    email?: string;
    role?: string;
    organizationId?: string | null;
  } {
    if (!token || typeof token !== 'string' || !token.includes('.')) {
      return { valid: false };
    }
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', subkeys.sessionKey)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return { valid: false };
    }
    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (
        !decoded ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.exp !== 'number' ||
        Date.now() > decoded.exp
      ) {
        return { valid: false };
      }
      return {
        valid: true,
        userId: decoded.sub,
        email: decoded.email,
        role: decoded.role,
        organizationId: decoded.organizationId || null,
      };
    } catch {
      return { valid: false };
    }
  }

  function parseCookies(cookieHeader: string | undefined): Record<string, string> {
    const cookies: Record<string, string> = {};
    if (!cookieHeader) return cookies;
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) {
        try {
          cookies[key] = decodeURIComponent(val);
        } catch {
          cookies[key] = val;
        }
      }
    }
    return cookies;
  }

  function extractAdminTokenFromRequest(req: express.Request): string | undefined {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[ADMIN_COOKIE_NAME]) return cookies[ADMIN_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    return undefined;
  }

  function extractCallerAuth(req: express.Request): {
    isAdmin: boolean;
    isUser: boolean;
    userId?: string;
    email?: string;
    role?: string;
    organizationId?: string | null;
  } {
    const adminToken = extractAdminTokenFromRequest(req);
    const adminCheck = verifySignedAdminToken(adminToken);
    if (adminCheck.valid) {
      return {
        isAdmin: true,
        isUser: true,
        userId: 'usr_superadmin_cognisacra',
        email: adminCheck.email,
        role: 'platform_superadmin',
      };
    }
    const userHeader =
      (req.headers['x-vantage-session'] as string | undefined) ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7).trim()
        : undefined);
    const userCheck = verifySignedUserToken(userHeader);
    if (userCheck.valid) {
      const store = readStore();
      const liveUser = store.users.find((u: any) => u.id === userCheck.userId);
      if (liveUser && liveUser.accountStatus === 'suspended') {
        return { isAdmin: false, isUser: false };
      }
      return {
        isAdmin: false,
        isUser: true,
        userId: userCheck.userId,
        email: liveUser?.email || userCheck.email,
        role: liveUser?.role || userCheck.role,
        organizationId: liveUser?.organizationId ?? userCheck.organizationId,
      };
    }
    return { isAdmin: false, isUser: false };
  }

  function createCheckoutProofToken(transactionId: string, billingEmail: string): string {
    const exp = Date.now() + 2 * 60 * 60 * 1000;
    const payload = Buffer.from(
      JSON.stringify({ tx: transactionId, email: billingEmail.toLowerCase(), exp }),
      'utf8'
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', subkeys.checkoutProofKey)
      .update(`checkout:${payload}`)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  async function verifySupabaseAccessToken(
    accessToken: string
  ): Promise<{ userId: string; email: string } | null> {
    if (!accessToken) return null;
    if (options.supabaseTokenVerifier) {
      return options.supabaseTokenVerifier(accessToken);
    }
    const supabaseUrl = (
      process.env.SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      'https://xlsyepfvlwwwaovivlaw.supabase.co'
    ).trim();
    const supabaseAnonKey = (
      process.env.VITE_SUPABASE_ANON_KEY ||
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhsc3llcGZ2bHd3d2Fvdml2bGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzMTcxODksImV4cCI6MjEwOTg5MzE4OX0.O7Qs5mKxYs_LLGK-9Kw57TvBYl42LUWjLSU89MRVAc0'
    ).trim();
    try {
      const sbRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!sbRes.ok) return null;
      const sbUser: any = await sbRes.json();
      if (sbUser?.id && sbUser?.email) {
        return {
          userId: String(sbUser.id),
          email: String(sbUser.email).toLowerCase(),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  // CSRF Origin verification for cookie-authenticated mutating API requests
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }
    const cookies = parseCookies(req.headers.cookie);
    const hasAdminCookie = Boolean(cookies[ADMIN_COOKIE_NAME]);
    const hasExplicitTokenHeader = Boolean(req.headers.authorization || req.headers['x-vantage-session']);
    if (!hasAdminCookie || hasExplicitTokenHeader) {
      return next();
    }
    const originHeader = (req.headers.origin || req.headers.referer) as string | undefined;
    if (!originHeader) {
      return next();
    }
    try {
      const parsedOrigin = new URL(originHeader);
      const expectedHosts = new Set<string>();
      const rawHost = (req.headers['x-forwarded-host'] as string) || req.get('host') || '';
      for (const h of rawHost.split(',')) {
        if (h.trim()) expectedHosts.add(h.trim().toLowerCase());
      }
      if (process.env.APP_URL) {
        try {
          expectedHosts.add(new URL(process.env.APP_URL).host.toLowerCase());
        } catch {
          // ignore
        }
      }
      if (expectedHosts.size > 0 && !expectedHosts.has(parsedOrigin.host.toLowerCase())) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Cross-origin cookie mutation blocked.',
        });
      }
    } catch {
      return res.status(403).json({ error: 'Forbidden', message: 'Invalid request origin header.' });
    }
    next();
  });

  function requireAdminSession(req: express.Request, res: express.Response, next: express.NextFunction) {
    const token = extractAdminTokenFromRequest(req);
    const check = verifySignedAdminToken(token);
    if (!check.valid) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Valid Platform Superadmin authentication is required.',
      });
    }
    next();
  }

  function requireAuthenticatedCaller(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    const auth = extractCallerAuth(req);
    if (!auth.isAdmin && !auth.isUser) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authenticated session token is required.',
      });
    }
    (req as any).callerAuth = auth;
    next();
  }

  function buildAdminProfilePayload() {
    const store = readStore();
    const base = {
      id: 'usr_superadmin_cognisacra',
      fullName: 'CogniSacra Platform Administrator',
      email: ADMIN_EMAIL,
      country: 'South Africa',
      city: 'Johannesburg',
      ageBand: '35+ (Experienced)',
      currentStatus: 'Employed Professional',
      educationalBackground: 'Platform Governance & Psychometrics Authority',
      targetIndustries: ['Technology & Cloud Infrastructure', 'Public Administration & Governance'],
      preferredLanguages: ['English'],
      organizationId: 'CogniSacra Governance Directorate',
      consentAccepted: true,
      consentDate: new Date().toISOString(),
    };
    if (store.adminProfileOverride) {
      return {
        ...base,
        ...store.adminProfileOverride,
        id: 'usr_superadmin_cognisacra',
        email: ADMIN_EMAIL,
      };
    }
    return base;
  }

  function hasVerifiedOrgAdminAccess(
    store: PlatformStore,
    caller: { isAdmin: boolean; userId?: string; role?: string; organizationId?: string | null },
    orgId: string
  ): boolean {
    if (caller.isAdmin) return true;
    const org = store.organizations.find((o: any) => o.id === orgId);
    if (!org || !org.verified) return false;
    const member = store.orgMembers.find(
      (m: any) =>
        m.organizationId === orgId &&
        m.userId === caller.userId &&
        (m.roleInOrg === 'owner' || m.roleInOrg === 'admin')
    );
    if (member) return true;
    return caller.role === 'institution_admin' && caller.organizationId === orgId;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // AUTHENTICATION ENDPOINTS (OUT-OF-BAND ADMIN CREDENTIALS + USER TOKENS)
  // ───────────────────────────────────────────────────────────────────────────

  app.get('/api/auth/admin-setup-status', apiRateLimiter(60, 60000), (_req, res) => {
    const configured = isAdminCredentialConfigured();
    return res.json({
      adminConfigured: configured,
      needsAdminSetup: !configured,
    });
  });

  app.post('/api/auth/login', apiRateLimiter(30, 60000), (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown-client';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawEmail || !rawPassword) {
      return res.status(400).json({
        authenticated: false,
        isAdmin: false,
        error: 'Email and password are required.',
      });
    }

    if (rawEmail !== ADMIN_EMAIL) {
      return res.json({
        authenticated: false,
        isAdmin: false,
      });
    }

    if (!isAdminCredentialConfigured()) {
      return res.status(503).json({
        authenticated: false,
        isAdmin: true,
        error: 'Administrator credentials must be provisioned out of band via environment configuration.',
      });
    }

    const now = Date.now();
    pruneRateLimitMap(failedAdminLogins, now);
    const failRec = failedAdminLogins.get(ip);
    if (failRec && now <= failRec.resetTime && failRec.count >= 8) {
      const retryAfter = Math.ceil((failRec.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter.toString());
      return res.status(429).json({
        authenticated: false,
        isAdmin: true,
        error: `Too many failed administrator attempts. Retry in ${Math.ceil(retryAfter / 60)} minutes.`,
      });
    }

    if (!verifyAdminPassword(rawPassword)) {
      const nextCount = !failRec || now > failRec.resetTime ? 1 : failRec.count + 1;
      failedAdminLogins.delete(ip);
      failedAdminLogins.set(ip, { count: nextCount, resetTime: now + 15 * 60 * 1000 });
      return res.status(401).json({
        authenticated: false,
        isAdmin: true,
        error: 'Invalid administrator credentials. Please verify your email and password.',
      });
    }

    failedAdminLogins.delete(ip);
    const { token, expiresAt } = createSignedAdminToken(ADMIN_EMAIL);
    res.setHeader(
      'Set-Cookie',
      buildCookieHeader(ADMIN_COOKIE_NAME, token, Math.floor(ADMIN_SESSION_TTL_MS / 1000), req)
    );

    return res.json({
      authenticated: true,
      isAdmin: true,
      role: 'platform_superadmin',
      profile: buildAdminProfilePayload(),
      expiresAt,
    });
  });

  app.post('/api/auth/user-session', apiRateLimiter(40, 60000), async (req, res) => {
    const accessToken =
      typeof req.body?.supabaseAccessToken === 'string' ? req.body.supabaseAccessToken.trim() : '';
    if (!accessToken) {
      return res.status(401).json({ error: 'Verified authentication token is required.' });
    }

    const verified = await verifySupabaseAccessToken(accessToken);
    if (!verified || verified.email === ADMIN_EMAIL) {
      return res.status(401).json({ error: 'Unable to issue session for unverified account.' });
    }

    const store = readStore();
    const storedUser = store.users.find(
      (u: any) => u.id === verified.userId || String(u.email).toLowerCase() === verified.email
    );
    if (storedUser?.accountStatus === 'suspended' || storedUser?.accountStatus === 'erased') {
      return res.status(403).json({ error: 'Account is suspended or erased.' });
    }

    const { token, expiresAt } = createSignedUserToken({
      userId: verified.userId,
      email: verified.email,
      role: storedUser?.role || 'individual',
      organizationId: storedUser?.organizationId || null,
    });

    return res.json({ token, expiresAt, userId: verified.userId, email: verified.email });
  });

  app.get('/api/auth/admin-session', apiRateLimiter(60, 60000), (req, res) => {
    const token = extractAdminTokenFromRequest(req);
    const check = verifySignedAdminToken(token);
    if (!check.valid) {
      return res.json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      role: 'platform_superadmin',
      profile: buildAdminProfilePayload(),
      expiresAt: check.exp,
    });
  });

  app.post('/api/auth/logout', apiRateLimiter(30, 60000), (req, res) => {
    res.setHeader('Set-Cookie', buildCookieHeader(ADMIN_COOKIE_NAME, '', 0, req));
    res.json({ loggedOut: true });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // PUBLIC SUMMARY (NON-SENSITIVE) & ROLE-FILTERED AUTHENTICATED BOOTSTRAP
  // ───────────────────────────────────────────────────────────────────────────

  app.get('/api/platform/public-summary', apiRateLimiter(120, 60000), (_req, res) => {
    const store = readStore();
    return res.json({
      stats: {
        assessedCandidates: store.sessionSummaries.length,
        partnerOrganizations: store.organizations.length,
        verifiedOrganizations: store.organizations.filter((o: any) => Boolean(o.verified)).length,
        indexedOccupations: store.occupations.length,
        activeCampaigns: store.campaigns.filter((c: any) => c.status === 'Active').length,
      },
      occupations: store.occupations,
      sections: store.customSections,
    });
  });

  app.get('/api/platform/bootstrap', apiRateLimiter(120, 60000), requireAuthenticatedCaller, (req, res) => {
    const store = readStore();
    const caller = (req as any).callerAuth;
    const stats = {
      assessedCandidates: store.sessionSummaries.length,
      partnerOrganizations: store.organizations.length,
      verifiedOrganizations: store.organizations.filter((o: any) => Boolean(o.verified)).length,
      indexedOccupations: store.occupations.length,
      totalUsers: caller.isAdmin ? store.users.length : 0,
      activeCampaigns: store.campaigns.filter((c: any) => c.status === 'Active').length,
    };

    let visibleCampaigns: any[] = [];
    let visibleSummaries: any[] = [];
    if (caller.isAdmin) {
      visibleCampaigns = store.campaigns;
      visibleSummaries = store.sessionSummaries;
    } else if (caller.role === 'institution_admin' && caller.organizationId) {
      if (hasVerifiedOrgAdminAccess(store, caller, caller.organizationId)) {
        visibleCampaigns = store.campaigns.filter((c: any) => c.organizationId === caller.organizationId);
        visibleSummaries = store.sessionSummaries.filter((s: any) => s.organizationId === caller.organizationId);
      }
    }

    const canReadGovIndicators = caller.isAdmin || caller.role === 'government_analyst';
    const canReadDifAudits = caller.isAdmin;

    return res.json({
      stats,
      occupations: store.occupations,
      campaigns: visibleCampaigns,
      sessionSummaries: visibleSummaries,
      govIndicators: canReadGovIndicators ? store.govIndicators : {},
      sections: store.customSections,
      difAudits: canReadDifAudits ? store.difAudits : [],
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // USER REGISTRATION, SELF-SCOPED PROFILE & SETTINGS, ORG MEMBERSHIP
  // ───────────────────────────────────────────────────────────────────────────

  app.post('/api/platform/users/register', apiRateLimiter(30, 60000), async (req, res) => {
    const body = req.body || {};
    const email = sanitizeInput(body.email, 140).toLowerCase();
    const fullName = sanitizeInput(body.fullName, 120);

    if (!email || !email.includes('@') || !fullName) {
      return res.status(400).json({ error: 'Valid full name and email address are required.' });
    }
    if (email === ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Administrator identity cannot be modified via public registration.' });
    }

    const auth = extractCallerAuth(req);
    const rawSbToken =
      typeof body.supabaseAccessToken === 'string' ? body.supabaseAccessToken.trim() : '';
    const verifiedSbUser = rawSbToken ? await verifySupabaseAccessToken(rawSbToken) : null;

    const outcome = await storeManager.withMutation((store) => {
      const existingIdx = store.users.findIndex(
        (u: any) => (u.email && String(u.email).toLowerCase() === email) || (body.id && u.id === body.id)
      );

      if (existingIdx >= 0) {
        const existing = store.users[existingIdx];
        const isOwner =
          auth.isAdmin ||
          (auth.isUser &&
            auth.userId === existing.id &&
            auth.email?.toLowerCase() === String(existing.email).toLowerCase());
        const tokenVerified = Boolean(
          verifiedSbUser && verifiedSbUser.email === String(existing.email).toLowerCase()
        );
        if (!isOwner && !tokenVerified) {
          return {
            status: 403 as const,
            body: { error: 'Forbidden: authenticated session required to access existing profile.' },
          };
        }
      } else {
        const hasVerifiedEmailProof =
          auth.isAdmin ||
          (auth.isUser && auth.email?.toLowerCase() === email) ||
          Boolean(verifiedSbUser && verifiedSbUser.email === email);
        if (!hasVerifiedEmailProof) {
          return {
            status: 401 as const,
            body: {
              error: 'Verified email authentication token is required before creating a platform session.',
            },
          };
        }
      }

      const nowIso = new Date().toISOString();
      const existingUser = existingIdx >= 0 ? store.users[existingIdx] : null;
      const userId =
        existingUser?.id ||
        verifiedSbUser?.userId ||
        auth.userId ||
        sanitizeInput(body.id, 80) ||
        `usr_${crypto.randomBytes(6).toString('hex')}`;

      const targetIndustries = Array.isArray(body.targetIndustries)
        ? body.targetIndustries.map((x: any) => sanitizeInput(x, 100)).filter(Boolean).slice(0, 12)
        : existingUser?.targetIndustries || [];

      const preferredLanguages = Array.isArray(body.preferredLanguages)
        ? body.preferredLanguages.map((x: any) => sanitizeInput(x, 60)).filter(Boolean).slice(0, 8)
        : existingUser?.preferredLanguages || ['English'];

      const extractedSkills = Array.isArray(body.extractedSkills)
        ? body.extractedSkills.map((x: any) => sanitizeInput(x, 80)).filter(Boolean).slice(0, 25)
        : existingUser?.extractedSkills || [];

      // Self-registration ALWAYS defaults to 'individual' and zero org membership.
      // Consent timestamps are always server-authored on creation and preserved thereafter.
      const assignedRole = existingUser?.role || 'individual';
      const assignedOrgId = existingUser?.organizationId || null;
      const assignedOrgName = existingUser?.organizationName;
      const assignedAccountStatus = existingUser?.accountStatus || 'active';

      const userRecord = {
        id: userId,
        role: assignedRole,
        fullName,
        email: existingUser ? String(existingUser.email).toLowerCase() : email,
        country: sanitizeInput(body.country, 80) || 'South Africa',
        city: sanitizeInput(body.city, 80) || '',
        ageBand: sanitizeInput(body.ageBand, 60) || '',
        currentStatus: sanitizeInput(body.currentStatus, 60) || '',
        educationalBackground: sanitizeInput(body.educationalBackground, 140) || '',
        targetIndustries,
        preferredLanguages,
        extractedSkills,
        organizationId: assignedOrgId,
        organizationName: assignedOrgName,
        consentAccepted: existingUser ? existingUser.consentAccepted !== false : true,
        consentDate: existingUser?.consentDate || nowIso,
        createdAt: existingUser?.createdAt || nowIso,
        accountStatus: assignedAccountStatus,
        settings: existingUser?.settings,
      };

      if (existingIdx >= 0) {
        store.users[existingIdx] = { ...existingUser, ...userRecord };
        appendSecurityLog(store, {
          userId,
          actor: `user.${userRecord.email}`,
          eventType: 'USER_PROFILE_UPDATED',
          targetEntity: `profiles/${userId}`,
          status: 'SUCCESS',
        });
      } else {
        store.users.unshift(userRecord);
        appendSecurityLog(store, {
          userId,
          actor: `user.${userRecord.email}`,
          eventType: 'USER_REGISTERED',
          targetEntity: `profiles/${userId} (${userRecord.role})`,
          status: 'SUCCESS',
        });
      }

      return { status: 200 as const, userRecord };
    });

    if ('body' in outcome) {
      return res.status(outcome.status).json(outcome.body);
    }

    const { userRecord } = outcome;
    void syncProfileToSupabase(userRecord);

    const session = createSignedUserToken({
      userId: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
      organizationId: userRecord.organizationId,
    });

    return res.json({ user: userRecord, sessionToken: session.token, expiresAt: session.expiresAt });
  });

  // Strict self-scoped profile lookup (or admin override)
  app.get('/api/platform/users/profile', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const requestedUserId = sanitizeInput(req.query.userId, 80);
    const requestedEmail = sanitizeInput(req.query.email, 140).toLowerCase();

    if (!caller.isAdmin) {
      if (requestedUserId && requestedUserId !== caller.userId) {
        return res.status(403).json({ error: 'Forbidden: cannot read another user profile.' });
      }
      if (requestedEmail && requestedEmail !== String(caller.email || '').toLowerCase()) {
        return res.status(403).json({ error: 'Forbidden: cannot read another user profile.' });
      }
    }

    const store = readStore();
    const lookupUserId = caller.isAdmin ? requestedUserId : caller.userId || '';
    const lookupEmail = caller.isAdmin ? requestedEmail : String(caller.email || '').toLowerCase();

    const found = store.users.find(
      (u: any) =>
        (lookupUserId && u.id === lookupUserId) ||
        (lookupEmail && u.email && String(u.email).toLowerCase() === lookupEmail)
    );
    return res.json({ profile: found || null });
  });

  // Strict self-scoped settings lookup (or admin override)
  app.get('/api/platform/users/settings', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const requestedUserId = sanitizeInput(req.query.userId, 80);
    const requestedEmail = sanitizeInput(req.query.email, 140).toLowerCase();

    if (!caller.isAdmin) {
      if (requestedUserId && requestedUserId !== caller.userId) {
        return res.status(403).json({ error: 'Forbidden: cannot read another user settings.' });
      }
      if (requestedEmail && requestedEmail !== String(caller.email || '').toLowerCase()) {
        return res.status(403).json({ error: 'Forbidden: cannot read another user settings.' });
      }
    }

    const store = readStore();
    if (caller.isAdmin && (!requestedEmail || requestedEmail === ADMIN_EMAIL) && !requestedUserId) {
      return res.json({ settings: store.adminSettings || null });
    }

    const lookupUserId = caller.isAdmin ? requestedUserId : caller.userId || '';
    const lookupEmail = caller.isAdmin ? requestedEmail : String(caller.email || '').toLowerCase();

    const found = store.users.find(
      (u: any) =>
        (lookupUserId && u.id === lookupUserId) ||
        (lookupEmail && u.email && String(u.email).toLowerCase() === lookupEmail)
    );
    return res.json({ settings: found?.settings || null });
  });

  // Strict self-scoped settings update (does not mutate accountStatus or consentAccepted)
  app.post('/api/platform/users/settings', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    const { userId, email, settings } = req.body || {};
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      return res.status(400).json({ error: 'Valid settings object is required.' });
    }

    const requestedUserId = sanitizeInput(userId, 80);
    const requestedEmail = sanitizeInput(email, 140).toLowerCase();

    if (!caller.isAdmin) {
      if (requestedUserId && requestedUserId !== caller.userId) {
        return res.status(403).json({ error: 'Forbidden: cannot modify another user settings.' });
      }
      if (requestedEmail && requestedEmail !== String(caller.email || '').toLowerCase()) {
        return res.status(403).json({ error: 'Forbidden: cannot modify another user settings.' });
      }
    }

    const cleanSettings: Record<string, any> = {};
    for (const [key, value] of Object.entries(settings)) {
      if (ALLOWED_USER_SETTING_KEYS.has(key)) {
        cleanSettings[key] = value;
      }
    }

    const outcome = await storeManager.withMutation((store) => {
      if (caller.isAdmin && (!requestedEmail || requestedEmail === ADMIN_EMAIL) && !requestedUserId) {
        store.adminSettings = {
          ...(store.adminSettings || {}),
          ...cleanSettings,
        };
        appendSecurityLog(store, {
          userId: 'usr_superadmin_cognisacra',
          actor: `admin.${ADMIN_EMAIL}`,
          eventType: 'ADMIN_SETTINGS_UPDATED',
          targetEntity: 'profiles/usr_superadmin_cognisacra',
          status: 'SUCCESS',
        });
        return { kind: 'admin' as const, settings: store.adminSettings };
      }

      const targetUserId = caller.isAdmin && requestedUserId ? requestedUserId : caller.userId || '';
      const targetEmail =
        caller.isAdmin && requestedEmail ? requestedEmail : String(caller.email || '').toLowerCase();

      const idx = store.users.findIndex(
        (u: any) =>
          (targetUserId && u.id === targetUserId) ||
          (targetEmail && u.email && String(u.email).toLowerCase() === targetEmail)
      );

      if (idx < 0) {
        return { kind: 'error' as const, status: 404, error: 'User profile not found.' };
      }

      store.users[idx] = {
        ...store.users[idx],
        settings: {
          ...(store.users[idx].settings || {}),
          ...cleanSettings,
        },
      };

      let latestErasure: any = null;
      if (cleanSettings.erasureRequestedAt) {
        const existingReq = store.intakeRequests.find(
          (r: any) => r.type === 'erasure_request' && r.userId === store.users[idx].id && r.status !== 'resolved'
        );
        if (!existingReq) {
          latestErasure = {
            id: `in_${crypto.randomBytes(4).toString('hex')}`,
            type: 'erasure_request',
            referenceId: `ERASE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            title: `POPIA / GDPR Erasure Request — ${store.users[idx].fullName}`,
            contactName: store.users[idx].fullName,
            contactEmail: store.users[idx].email,
            organizationName: store.users[idx].organizationName || 'Independent Candidate',
            country: store.users[idx].country,
            userId: store.users[idx].id,
            status: 'new',
            notes: 'Submitted from Settings & Statutory Data Controls.',
            createdAt: new Date().toISOString(),
          };
          store.intakeRequests.unshift(latestErasure);
        } else {
          latestErasure = existingReq;
        }
      }

      appendSecurityLog(store, {
        userId: store.users[idx].id,
        actor: `user.${store.users[idx].email}`,
        eventType: cleanSettings.erasureRequestedAt ? 'RIGHT_TO_ERASURE_REQUESTED' : 'USER_SETTINGS_UPDATED',
        targetEntity: `profiles/${store.users[idx].id}`,
        status: 'SUCCESS',
      });
      return { kind: 'user' as const, user: store.users[idx], latestErasure };
    });

    if (outcome.kind === 'error') {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    if (outcome.kind === 'admin') {
      return res.json({ saved: true, settings: outcome.settings });
    }
    void syncProfileToSupabase(outcome.user);
    if (outcome.latestErasure) {
      void syncCommercialIntakeToSupabase(outcome.latestErasure);
    }
    return res.json({ saved: true, user: outcome.user, settings: outcome.user.settings });
  });

  // Organization admins (or superadmins) can grant verified membership and org roles
  app.post('/api/platform/org/members', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    const organizationId = sanitizeInput(req.body?.organizationId, 80) || caller.organizationId || '';
    const targetEmail = sanitizeInput(req.body?.email, 140).toLowerCase();
    const targetUserId = sanitizeInput(req.body?.userId, 80);
    const roleInOrg = ['owner', 'admin', 'member'].includes(req.body?.roleInOrg)
      ? req.body.roleInOrg
      : 'member';

    if (!organizationId || (!targetEmail && !targetUserId)) {
      return res.status(400).json({ error: 'organizationId and target userId or email are required.' });
    }

    const outcome = await storeManager.withMutation((store) => {
      if (!hasVerifiedOrgAdminAccess(store, caller, organizationId)) {
        return {
          status: 403 as const,
          error: 'Forbidden: verified organization administrator or superadmin access is required.',
        };
      }

      const userIdx = store.users.findIndex(
        (u: any) =>
          (targetUserId && u.id === targetUserId) ||
          (targetEmail && u.email && String(u.email).toLowerCase() === targetEmail)
      );
      if (userIdx < 0) {
        return { status: 404 as const, error: 'Target user not found.' };
      }

      const targetUser = store.users[userIdx];
      const org = store.organizations.find((o: any) => o.id === organizationId);
      const memberRecord = {
        id: `mem_${crypto.randomBytes(4).toString('hex')}`,
        organizationId,
        userId: targetUser.id,
        roleInOrg,
        createdAt: new Date().toISOString(),
      };

      const existingMemIdx = store.orgMembers.findIndex(
        (m: any) => m.organizationId === organizationId && m.userId === targetUser.id
      );
      if (existingMemIdx >= 0) {
        store.orgMembers[existingMemIdx] = { ...store.orgMembers[existingMemIdx], roleInOrg };
      } else {
        store.orgMembers.unshift(memberRecord);
      }

      targetUser.organizationId = organizationId;
      if (org?.name) targetUser.organizationName = org.name;
      if (roleInOrg === 'owner' || roleInOrg === 'admin') {
        targetUser.role = 'institution_admin';
      }

      appendSecurityLog(store, {
        userId: caller.userId,
        actor: caller.email || 'org.admin',
        eventType: 'ORG_MEMBER_GRANTED',
        targetEntity: `organizations/${organizationId} <- ${targetUser.id} (${roleInOrg})`,
        status: 'SUCCESS',
      });

      return { status: 200 as const, memberRecord, targetUser };
    });

    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }

    void syncProfileToSupabase(outcome.targetUser);
    void syncOrgMemberToSupabase(outcome.memberRecord);
    return res.json({ member: outcome.memberRecord, user: outcome.targetUser });
  });

  // POPIA Section 23 & GDPR Article 20 Data Portability Export for Authenticated User
  app.get('/api/platform/users/export', apiRateLimiter(20, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    const payload = await storeManager.withMutation((store) => {
      const targetUserId =
        caller.isAdmin && req.query.userId ? sanitizeInput(req.query.userId, 80) : caller.userId || '';
      const targetEmail = (
        caller.isAdmin && req.query.email ? sanitizeInput(req.query.email, 140) : caller.email || ''
      ).toLowerCase();

      const userProfile =
        caller.isAdmin && !req.query.userId && !req.query.email
          ? buildAdminProfilePayload()
          : store.users.find(
              (u: any) =>
                (targetUserId && u.id === targetUserId) ||
                (targetEmail && u.email && String(u.email).toLowerCase() === targetEmail)
            ) || null;

      const matchedUserId = userProfile?.id || targetUserId;
      const assessments = store.assessmentResults.filter((r: any) => r.userId === matchedUserId);
      const roadmaps = store.roadmaps[matchedUserId] || {};
      const badges = store.verifiedBadges.filter(
        (b: any) =>
          b.userId === matchedUserId ||
          (targetEmail && b.ownerEmail && String(b.ownerEmail).toLowerCase() === targetEmail)
      );
      const logs = store.securityLogs
        .filter((l: any) => l.userId === matchedUserId || (targetEmail && String(l.actor).includes(targetEmail)))
        .slice(0, 100);

      appendSecurityLog(store, {
        userId: matchedUserId,
        actor: targetEmail || caller.email || 'user.export',
        eventType: 'POPIA_PORTABILITY_EXPORT',
        targetEntity: `profiles/${matchedUserId}`,
        statutoryBasis: 'POPIA Section 23 & GDPR Article 20',
        status: 'EXPORTED',
      });

      return {
        system: 'Vantage Psychometric & Career Intelligence Platform',
        dataPrivacyCompliance: ['POPIA Act 4 2013', 'NDPA 2023', 'Kenya DPA 2019', 'GDPR Article 20'],
        exportTimestamp: new Date().toISOString(),
        profile: userProfile,
        assessments,
        roadmaps,
        verifiedBadges: badges,
        auditTrail: logs,
      };
    });

    return res.json(payload);
  });

  // Self-Service Right-to-Erasure Endpoint (POPIA Section 24 & GDPR Article 17)
  app.post('/api/platform/users/erasure', apiRateLimiter(10, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    if (caller.isAdmin) {
      return res.status(400).json({
        error: 'Administrator accounts cannot be self-erased via candidate portal.',
      });
    }

    const result = await storeManager.withMutation((store) => {
      const idx = store.users.findIndex(
        (u: any) =>
          (caller.userId && u.id === caller.userId) ||
          (caller.email && u.email && String(u.email).toLowerCase() === caller.email.toLowerCase())
      );

      const targetId = idx >= 0 ? store.users[idx].id : caller.userId || '';
      const nowIso = new Date().toISOString();
      const referenceId = `ERASE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      let updatedUser: any = null;
      let intakeItem: any = null;
      if (idx >= 0) {
        const originalEmail = store.users[idx].email;
        const originalName = store.users[idx].fullName;
        store.users[idx] = {
          ...store.users[idx],
          fullName: '[REDACTED_POPIA_ERASURE]',
          email: `erased_${targetId.slice(0, 8)}@redacted.local`,
          extractedSkills: [],
          consentAccepted: false,
          accountStatus: 'erased',
          settings: {
            ...(store.users[idx].settings || {}),
            erasureRequestedAt: nowIso,
          },
        };
        updatedUser = store.users[idx];

        intakeItem = {
          id: `in_${crypto.randomBytes(4).toString('hex')}`,
          type: 'erasure_request',
          referenceId,
          title: `Self-Service Erasure Completed — ${originalName}`,
          contactName: '[REDACTED]',
          contactEmail: originalEmail,
          organizationName: store.users[idx].organizationName || 'Independent Candidate',
          country: store.users[idx].country,
          userId: targetId,
          status: 'resolved',
          notes: 'Executed via authenticated self-service POPIA/GDPR erasure workflow.',
          createdAt: nowIso,
        };
        store.intakeRequests.unshift(intakeItem);
      }

      if (targetId) {
        store.sessionSummaries = store.sessionSummaries.map((s: any) =>
          s.userId === targetId
            ? { ...s, candidateName: '[REDACTED_POPIA_ERASURE]', sha256Checksum: '0000000000000000' }
            : s
        );
        store.assessmentResults = store.assessmentResults.filter((r: any) => r.userId !== targetId);
        delete store.roadmaps[targetId];
      }

      appendSecurityLog(store, {
        userId: targetId,
        actor: `user.${caller.email || targetId}`,
        eventType: 'RIGHT_TO_ERASURE',
        targetEntity: `profiles/${targetId} (Self-Service Cascade Purged)`,
        recordDigest: '0000000000000000',
        statutoryBasis: 'POPIA Section 24 & GDPR Art. 17',
        status: 'PURGED',
      });

      return { targetId, updatedUser, intakeItem, referenceId, nowIso };
    });

    if (result.updatedUser) void syncProfileToSupabase(result.updatedUser);
    if (result.intakeItem) void syncCommercialIntakeToSupabase(result.intakeItem);
    if (result.targetId) void purgeUserFromSupabase(result.targetId);

    return res.json({
      erased: true,
      referenceId: result.referenceId,
      erasedAt: result.nowIso,
    });
  });

  // Fetches or saves persistent Career Roadmaps per user + occupation
  app.get('/api/platform/roadmaps', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const userId = sanitizeInput(req.query.userId, 80) || caller.userId || '';
    const occupationId = sanitizeInput(req.query.occupationId, 80);

    if (!caller.isAdmin && caller.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden: cannot access another user roadmap.' });
    }

    const store = readStore();
    const userMaps = store.roadmaps[userId] || {};
    if (occupationId) {
      return res.json({ milestones: userMaps[occupationId] || null });
    }
    return res.json({ roadmaps: userMaps });
  });

  app.post('/api/platform/roadmaps', apiRateLimiter(40, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    const userId = sanitizeInput(req.body?.userId, 80) || caller.userId || '';
    const occupationId = sanitizeInput(req.body?.occupationId, 80);
    const milestones = req.body?.milestones;

    if (!userId || !occupationId || !Array.isArray(milestones)) {
      return res.status(400).json({ error: 'userId, occupationId, and milestones array are required.' });
    }
    if (!caller.isAdmin && caller.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden: cannot modify another user roadmap.' });
    }

    const savedMilestones = await storeManager.withMutation((store) => {
      if (!store.roadmaps[userId]) {
        store.roadmaps[userId] = {};
      }
      store.roadmaps[userId][occupationId] = milestones.slice(0, 50);
      return store.roadmaps[userId][occupationId];
    });
    void syncRoadmapToSupabase(userId, occupationId, savedMilestones);
    return res.json({ saved: true, occupationId, milestones: savedMilestones });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // SERVER-SIDE PSYCHOMETRIC SCORING & CRYPTOGRAPHIC INTEGRITY VERIFICATION
  // ───────────────────────────────────────────────────────────────────────────

  app.get('/api/platform/assessments', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const store = readStore();

    const attachVerification = (list: any[]) =>
      list.map((r: any) => ({
        ...r,
        integrityVerified: verifyAssessmentIntegrityDigest(r, subkeys.resultIntegrityKey),
      }));

    if (caller.isAdmin) {
      return res.json({
        assessments: attachVerification(store.assessmentResults.slice(0, 200)),
        summaries: store.sessionSummaries.slice(0, 200),
      });
    }

    const ownAssessments = store.assessmentResults.filter((r: any) => r.userId === caller.userId);
    const summaries =
      caller.role === 'institution_admin' &&
      caller.organizationId &&
      hasVerifiedOrgAdminAccess(store, caller, caller.organizationId)
        ? store.sessionSummaries.filter(
            (s: any) => s.userId === caller.userId || s.organizationId === caller.organizationId
          )
        : store.sessionSummaries.filter((s: any) => s.userId === caller.userId);

    return res.json({
      assessments: attachVerification(ownAssessments),
      summaries,
    });
  });

  app.get('/api/platform/assessments/:id', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const assessmentId = sanitizeInput(req.params.id, 80);
    const store = readStore();
    const found = store.assessmentResults.find((r: any) => r.id === assessmentId);
    if (!found) {
      return res.status(404).json({ error: 'Assessment result not found.' });
    }
    if (!caller.isAdmin && found.userId !== caller.userId) {
      return res.status(403).json({ error: 'Forbidden: cannot access another candidate assessment.' });
    }
    const integrityVerified = verifyAssessmentIntegrityDigest(found, subkeys.resultIntegrityKey);
    return res.json({
      assessment: { ...found, integrityVerified },
      integrityVerified,
    });
  });

  // Accepts ONLY raw candidate responses validated strictly against active catalogue questions
  // across all 6 modules; scores, percentile norms, forecasts, and HMAC digests are server-computed.
  app.post('/api/platform/assessments', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    const body = req.body || {};

    if (!Array.isArray(body.responses) || body.responses.length === 0) {
      return res.status(400).json({
        error: 'Raw psychometric item responses are required; client-computed scores are not accepted.',
      });
    }

    const outcome = await storeManager.withMutation((store) => {
      const sections =
        Array.isArray(store.customSections) && store.customSections.length > 0
          ? store.customSections
          : FULL_ASSESSMENT_SECTIONS;

      const questionCatalog = new Map<string, any>();
      for (const sec of sections) {
        if (!sec || !Array.isArray(sec.questions)) continue;
        for (const q of sec.questions) {
          if (!q || !q.id || q.difStatus === 'quarantined') continue;
          questionCatalog.set(String(q.id), q);
        }
      }

      const sanitizedResponses: CandidateResponse[] = [];
      const seenQuestionIds = new Set<string>();
      const representedCategories = new Set<AssessmentCategory>();

      for (const rawItem of body.responses.slice(0, 300)) {
        if (!rawItem || typeof rawItem.questionId !== 'string') {
          return {
            status: 400 as const,
            error: 'Each assessment response must include a valid catalogue questionId.',
          };
        }
        const qId = sanitizeInput(rawItem.questionId, 80);
        const catalogQuestion = questionCatalog.get(qId);
        if (!catalogQuestion) {
          return {
            status: 400 as const,
            error: `Invalid or quarantined psychometric questionId: ${qId || 'empty'}.`,
          };
        }
        if (seenQuestionIds.has(qId)) {
          return {
            status: 400 as const,
            error: `Duplicate psychometric response for questionId: ${qId}.`,
          };
        }
        if (rawItem.category && rawItem.category !== catalogQuestion.category) {
          return {
            status: 400 as const,
            error: `Category mismatch for psychometric questionId: ${qId}.`,
          };
        }

        const rawOptionId = sanitizeInput(
          rawItem.selectedOptionId ?? (rawItem.value !== undefined ? String(rawItem.value) : ''),
          80
        );
        const optionsList = Array.isArray(catalogQuestion.options) ? catalogQuestion.options : [];
        const matchedOption = optionsList.find((o: any) => String(o.id) === rawOptionId);
        if (!matchedOption) {
          return {
            status: 400 as const,
            error: `Invalid option selection for psychometric questionId: ${qId}.`,
          };
        }

        const rt = Number(rawItem.reactionTimeMs);
        seenQuestionIds.add(qId);
        representedCategories.add(catalogQuestion.category);
        sanitizedResponses.push({
          questionId: qId,
          category: catalogQuestion.category,
          dimension: catalogQuestion.dimension,
          selectedOptionId: String(matchedOption.id),
          numericValue:
            typeof matchedOption.scoreValue === 'number' ? matchedOption.scoreValue : undefined,
          reactionTimeMs: Number.isFinite(rt) && rt >= 0 ? Math.min(300000, rt) : 4500,
          timestamp: sanitizeInput(rawItem.timestamp, 40) || new Date().toISOString(),
        });
      }

      if (sanitizedResponses.length === 0) {
        return {
          status: 400 as const,
          error: 'No valid psychometric item responses were supplied.',
        };
      }

      for (const requiredCategory of VALID_ASSESSMENT_CATEGORIES) {
        if (!representedCategories.has(requiredCategory)) {
          return {
            status: 400 as const,
            error: `All 6 psychometric modules must be completed before scoring (missing ${requiredCategory}).`,
          };
        }
      }

      const normGroupInput = sanitizeInput(body.normGroupId, 60);
      const safeNormGroupId = NORM_GROUP_CALIBRATIONS[normGroupInput] ? normGroupInput : 'norm_tertiary_all';
      const authoritativeUserId = caller.userId || 'usr_anonymous';
      const computedResult = calculatePsychometricScores(
        sections,
        sanitizedResponses,
        authoritativeUserId,
        safeNormGroupId
      );
      computedResult.id = `res_${crypto.randomUUID()}`;

      const sha256Checksum = computeAssessmentIntegrityDigest(computedResult, subkeys.resultIntegrityKey);
      const resolvedUser = store.users.find((u: any) => u.id === authoritativeUserId);
      const researchAnonymization = resolvedUser?.settings?.researchAnonymization !== false;

      let linkedCampaignId: string | undefined;
      let linkedOrgId: string | undefined = resolvedUser?.organizationId || undefined;
      const invitationToken = typeof body.invitationToken === 'string' ? sanitizeInput(body.invitationToken, 80) : '';
      if (invitationToken) {
        const inv = store.invitations.find((i: any) => i.token === invitationToken);
        if (inv && inv.status !== 'expired') {
          inv.status = 'completed';
          inv.completedAt = new Date().toISOString();
          linkedCampaignId = inv.campaignId;
          linkedOrgId = inv.organizationId || linkedOrgId;

          const camp = store.campaigns.find((c: any) => c.id === inv.campaignId);
          if (camp) {
            camp.completed = (Number(camp.completed) || 0) + 1;
            const invitedCount = Math.max(1, Number(camp.candidatesInvited) || 1);
            camp.completionRate = Number(((camp.completed / invitedCount) * 100).toFixed(1));
          }
        }
      }

      const safeResult = {
        ...computedResult,
        userId: authoritativeUserId,
        country: resolvedUser?.country || 'South Africa',
        city: resolvedUser?.city || '',
        organizationId: linkedOrgId,
        researchAnonymization,
        sha256Checksum,
        integrityVerified: true,
        recordedAt: new Date().toISOString(),
      };

      store.assessmentResults.unshift(safeResult);

      const summary = {
        id: safeResult.id,
        userId: safeResult.userId,
        candidateName: sanitizeInput(resolvedUser?.fullName, 120) || 'Verified Candidate',
        organizationId: linkedOrgId,
        campaignId: linkedCampaignId,
        hollandCode: safeResult.riasec.hollandCode || 'IRC',
        cognitivePercentile: Number(safeResult.cognitive.overallPercentile) || 50,
        consistencyScore: Number(safeResult.validity?.consistencyScore) || 0,
        validityStatus: safeResult.validity?.status || 'valid',
        sha256Checksum,
        completedAt: safeResult.completedAt,
        skills: Array.isArray(safeResult.skills) ? safeResult.skills : [],
      };
      store.sessionSummaries.unshift(summary);

      if (summary.organizationId) {
        const org = store.organizations.find((o: any) => o.id === summary.organizationId);
        if (org) {
          org.activeCohortSeats = (Number(org.activeCohortSeats) || 0) + 1;
        }
      }

      appendSecurityLog(store, {
        userId: summary.userId,
        actor: `candidate.${summary.userId}`,
        eventType: 'ASSESSMENT_COMPLETED',
        targetEntity: `assessment_results/${summary.id}`,
        recordDigest: sha256Checksum.slice(0, 16),
        statutoryBasis: 'ITC Test Standards & POPIA Section 11',
        status: String(summary.validityStatus).toUpperCase(),
      });

      return { status: 200 as const, sha256Checksum, summary, safeResult };
    });

    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }

    void syncAssessmentResultToSupabase(outcome.safeResult);
    return res.json({
      saved: true,
      sha256Checksum: outcome.sha256Checksum,
      summary: outcome.summary,
      assessment: outcome.safeResult,
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // CAMPAIGNS, INVITATIONS & GOVERNMENT TELEMETRY (ROLE-GATED)
  // ───────────────────────────────────────────────────────────────────────────

  app.post('/api/platform/campaigns', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    if (!caller.isAdmin && caller.role !== 'institution_admin') {
      return res.status(403).json({ error: 'Only authorized Institutional Admins or Superadmins can manage campaigns.' });
    }

    const camp = req.body || {};
    const name = sanitizeInput(camp.name, 140);
    const targetRole = sanitizeInput(camp.targetRole, 120);
    if (!name || !targetRole) {
      return res.status(400).json({ error: 'Campaign name and target role are required.' });
    }

    const outcome = await storeManager.withMutation((store) => {
      const scopedOrgId = caller.isAdmin
        ? sanitizeInput(camp.organizationId, 80) || store.organizations[0]?.id || 'org_direct'
        : caller.organizationId || '';

      if (!caller.isAdmin && (!scopedOrgId || !hasVerifiedOrgAdminAccess(store, caller, scopedOrgId))) {
        return {
          status: 403 as const,
          error: 'Verified institutional license and organization admin membership are required.',
        };
      }

      const campId = sanitizeInput(camp.id, 80) || `camp_${crypto.randomBytes(4).toString('hex')}`;
      const invited = Math.max(1, Number(camp.candidatesInvited) || 1);
      const completed = Math.max(0, Number(camp.completed) || 0);

      const normalized = {
        id: campId,
        organizationId: scopedOrgId,
        organizationName: sanitizeInput(camp.organizationName, 140) || 'Partner Institution',
        createdBy: sanitizeInput(camp.createdBy, 80) || caller.userId,
        name,
        targetRole,
        candidatesInvited: invited,
        completed,
        completionRate: invited > 0 ? Number(((completed / invited) * 100).toFixed(1)) : 0,
        deadline: sanitizeInput(camp.deadline, 30) || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        status: camp.status === 'Draft' || camp.status === 'Completed' || camp.status === 'Archived' ? camp.status : 'Active',
        cutOffSten: Math.min(10, Math.max(1, Number(camp.cutOffSten) || 7)),
      };

      const idx = store.campaigns.findIndex((c: any) => c.id === normalized.id);
      if (idx >= 0) {
        store.campaigns[idx] = normalized;
      } else {
        store.campaigns.unshift(normalized);
      }

      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `enterprise.${caller.email || 'console'}`,
        eventType: 'CAMPAIGN_CREATED',
        targetEntity: `enterprise_campaigns/${normalized.id}`,
        status: 'SUCCESS',
      });

      return { status: 200 as const, normalized };
    });

    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    void syncCampaignToSupabase(outcome.normalized);
    return res.json({ campaign: outcome.normalized });
  });

  app.patch('/api/platform/campaigns/:id', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    if (!caller.isAdmin && caller.role !== 'institution_admin') {
      return res.status(403).json({ error: 'Only Institutional Admins or Superadmins can update campaigns.' });
    }
    const campId = sanitizeInput(req.params.id, 80);
    const patch = req.body || {};

    const outcome = await storeManager.withMutation((store) => {
      const idx = store.campaigns.findIndex((c: any) => c.id === campId);
      if (idx < 0) {
        return { status: 404 as const, error: 'Campaign not found.' };
      }
      const existing = store.campaigns[idx];
      if (!caller.isAdmin && !hasVerifiedOrgAdminAccess(store, caller, existing.organizationId)) {
        return { status: 403 as const, error: 'Forbidden: campaign belongs to another tenant or unverified org.' };
      }

      const nextStatus = ['Draft', 'Active', 'Paused', 'Completed', 'Archived'].includes(patch.status)
        ? patch.status
        : existing.status;
      const updated = {
        ...existing,
        name: patch.name ? sanitizeInput(patch.name, 140) : existing.name,
        targetRole: patch.targetRole ? sanitizeInput(patch.targetRole, 120) : existing.targetRole,
        deadline: patch.deadline ? sanitizeInput(patch.deadline, 30) : existing.deadline,
        cutOffSten:
          patch.cutOffSten !== undefined
            ? Math.min(10, Math.max(1, Number(patch.cutOffSten) || existing.cutOffSten))
            : existing.cutOffSten,
        candidatesInvited:
          patch.candidatesInvited !== undefined
            ? Math.max(1, Number(patch.candidatesInvited) || existing.candidatesInvited)
            : existing.candidatesInvited,
        status: nextStatus,
      };
      updated.completionRate =
        updated.candidatesInvited > 0
          ? Number((((Number(updated.completed) || 0) / updated.candidatesInvited) * 100).toFixed(1))
          : 0;

      store.campaigns[idx] = updated;
      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `enterprise.${caller.email || 'console'}`,
        eventType: 'CAMPAIGN_UPDATED',
        targetEntity: `enterprise_campaigns/${campId} -> ${updated.status}`,
        status: 'SUCCESS',
      });
      return { status: 200 as const, updated };
    });

    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    void syncCampaignToSupabase(outcome.updated);
    return res.json({ campaign: outcome.updated });
  });

  app.delete('/api/platform/campaigns/:id', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    if (!caller.isAdmin && caller.role !== 'institution_admin') {
      return res.status(403).json({ error: 'Only Institutional Admins or Superadmins can delete campaigns.' });
    }
    const campId = sanitizeInput(req.params.id, 80);
    const outcome = await storeManager.withMutation((store) => {
      const existing = store.campaigns.find((c: any) => c.id === campId);
      if (!existing) {
        return { status: 404 as const, error: 'Campaign not found.' };
      }
      if (!caller.isAdmin && !hasVerifiedOrgAdminAccess(store, caller, existing.organizationId)) {
        return { status: 403 as const, error: 'Forbidden: campaign belongs to another tenant.' };
      }

      store.campaigns = store.campaigns.filter((c: any) => c.id !== campId);
      store.invitations = store.invitations.filter((i: any) => i.campaignId !== campId);
      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `enterprise.${caller.email || 'console'}`,
        eventType: 'CAMPAIGN_DELETED',
        targetEntity: `enterprise_campaigns/${campId}`,
        status: 'SUCCESS',
      });
      return { status: 200 as const };
    });
    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    void deleteCampaignInSupabase(campId);
    return res.json({ deleted: true, campaignId: campId });
  });

  app.get(
    '/api/platform/invitations/campaign/:campaignId',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    (req, res) => {
      const caller = (req as any).callerAuth;
      const campaignId = sanitizeInput(req.params.campaignId, 80);
      const store = readStore();
      const camp = store.campaigns.find((c: any) => c.id === campaignId);
      if (!camp) {
        return res.status(404).json({ error: 'Campaign not found.' });
      }
      if (!caller.isAdmin && !hasVerifiedOrgAdminAccess(store, caller, camp.organizationId)) {
        return res.status(403).json({ error: 'Forbidden: campaign belongs to another tenant.' });
      }
      const list = store.invitations.filter((i: any) => i.campaignId === campaignId);
      return res.json({ invitations: list });
    }
  );

  app.post('/api/platform/invitations', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    if (!caller.isAdmin && caller.role !== 'institution_admin') {
      return res.status(403).json({ error: 'Only Institutional Admins can dispatch campaign invitations.' });
    }

    const campaignId = sanitizeInput(req.body?.campaignId, 80);
    const emailsRaw = Array.isArray(req.body?.emails)
      ? req.body.emails
      : typeof req.body?.email === 'string'
        ? [req.body.email]
        : [];

    if (!campaignId || emailsRaw.length === 0) {
      return res.status(400).json({ error: 'campaignId and at least one candidate email are required.' });
    }

    const outcome = await storeManager.withMutation((store) => {
      const camp = store.campaigns.find((c: any) => c.id === campaignId);
      if (!camp) {
        return { status: 404 as const, error: 'Target campaign not found.' };
      }
      if (!caller.isAdmin && !hasVerifiedOrgAdminAccess(store, caller, camp.organizationId)) {
        return { status: 403 as const, error: 'Forbidden: campaign belongs to another tenant.' };
      }

      const created: any[] = [];
      for (const rawEntry of emailsRaw.slice(0, 100)) {
        const email = sanitizeInput(rawEntry, 140).toLowerCase();
        if (!email || !email.includes('@')) continue;

        const existing = store.invitations.find(
          (i: any) => i.campaignId === campaignId && i.candidateEmail === email
        );
        if (existing) {
          created.push(existing);
          continue;
        }

        const inv = {
          id: `inv_${crypto.randomBytes(4).toString('hex')}`,
          campaignId,
          organizationId: camp.organizationId,
          candidateEmail: email,
          token: crypto.randomBytes(16).toString('hex'),
          status: 'pending',
          invitedAt: new Date().toISOString(),
        };
        store.invitations.unshift(inv);
        created.push(inv);
      }

      camp.candidatesInvited = Math.max(
        Number(camp.candidatesInvited) || 0,
        store.invitations.filter((i: any) => i.campaignId === campaignId).length
      );
      camp.completionRate =
        camp.candidatesInvited > 0
          ? Number(((Number(camp.completed || 0) / camp.candidatesInvited) * 100).toFixed(1))
          : 0;

      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `enterprise.${caller.email || 'console'}`,
        eventType: 'CAMPAIGN_INVITATIONS_DISPATCHED',
        targetEntity: `enterprise_campaigns/${campaignId} (${created.length} invites)`,
        status: 'SUCCESS',
      });
      return { status: 200 as const, created, camp };
    });

    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    void syncCampaignToSupabase(outcome.camp);
    for (const inv of outcome.created) {
      void syncInvitationToSupabase(inv);
    }

    return res.json({ invitations: outcome.created, campaign: outcome.camp });
  });

  app.delete('/api/platform/invitations/:id', apiRateLimiter(30, 60000), requireAuthenticatedCaller, async (req, res) => {
    const caller = (req as any).callerAuth;
    if (!caller.isAdmin && caller.role !== 'institution_admin') {
      return res.status(403).json({ error: 'Only Institutional Admins can revoke campaign invitations.' });
    }
    const invId = sanitizeInput(req.params.id, 80);
    const outcome = await storeManager.withMutation((store) => {
      const idx = store.invitations.findIndex((i: any) => i.id === invId);
      if (idx < 0) {
        return { status: 404 as const, error: 'Invitation not found.' };
      }
      const target = store.invitations[idx];
      if (!caller.isAdmin && target.organizationId && !hasVerifiedOrgAdminAccess(store, caller, target.organizationId)) {
        return { status: 403 as const, error: 'Forbidden: invitation belongs to another tenant.' };
      }

      store.invitations.splice(idx, 1);
      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `enterprise.${caller.email || 'console'}`,
        eventType: 'CAMPAIGN_INVITATION_REVOKED',
        targetEntity: `campaign_invitations/${invId}`,
        status: 'SUCCESS',
      });
      return { status: 200 as const };
    });
    if ('error' in outcome) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    void deleteInvitationInSupabase(invId);
    return res.json({ revoked: true, invitationId: invId });
  });

  app.get('/api/platform/invitations/verify/:token', apiRateLimiter(60, 60000), (req, res) => {
    const token = sanitizeInput(req.params.token, 80);
    const store = readStore();
    const inv = store.invitations.find((i: any) => i.token === token);
    if (!inv) {
      return res.status(404).json({ valid: false, error: 'Invitation token not found.' });
    }
    const camp = store.campaigns.find((c: any) => c.id === inv.campaignId);
    return res.json({
      valid: inv.status !== 'expired',
      invitation: {
        id: inv.id,
        campaignId: inv.campaignId,
        status: inv.status,
      },
      campaignName: camp?.name || 'Cohort Assessment',
      organizationName: camp?.organizationName || 'Partner Institution',
      organizationId: inv.organizationId || camp?.organizationId,
    });
  });

  // Government Analyst / Superadmin only B2G live telemetry rollup
  app.get('/api/government/live-rollup', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    if (!caller.isAdmin && caller.role !== 'government_analyst') {
      return res.status(403).json({
        error: 'Forbidden: Government Analyst or Superadmin credentials are required.',
      });
    }

    const minKThreshold = 5;
    const store = readStore();
    const consented = store.assessmentResults.filter((r: any) => r.researchAnonymization !== false);

    const byCountry: Record<
      string,
      { count: number; cogSum: number; hollandCounts: Record<string, number>; eqCount: number; eqSum: number }
    > = {};

    consented.forEach((r: any) => {
      const cName = r.country || 'South Africa';
      if (!byCountry[cName]) {
        byCountry[cName] = { count: 0, cogSum: 0, hollandCounts: {}, eqCount: 0, eqSum: 0 };
      }
      const bucket = byCountry[cName];
      bucket.count += 1;
      bucket.cogSum += Number(r.cognitive?.overallPercentile || 50);
      const code = r.riasec?.primaryCode || 'I';
      bucket.hollandCounts[code] = (bucket.hollandCounts[code] || 0) + 1;
      if (r.emotionalCompetencies?.overallPct !== undefined) {
        bucket.eqCount += 1;
        bucket.eqSum += Number(r.emotionalCompetencies.overallPct);
      }
    });

    let suppressedSmallCohorts = 0;
    const countries = Object.entries(byCountry)
      .filter(([, agg]) => {
        if (agg.count < minKThreshold) {
          suppressedSmallCohorts += 1;
          return false;
        }
        return true;
      })
      .map(([countryName, agg]) => {
        const sortedCodes = Object.entries(agg.hollandCounts).sort((a, b) => b[1] - a[1]);
        return {
          countryName,
          assessedCandidates: agg.count,
          avgCognitivePercentile: Math.round(agg.cogSum / Math.max(1, agg.count)),
          avgEqScore: agg.eqCount > 0 ? Math.round(agg.eqSum / agg.eqCount) : null,
          dominantHollandLetter: sortedCodes[0]?.[0] || 'I',
        };
      });

    return res.json({
      totalConsentedAssessments: consented.length,
      kAnonymityMinCohort: minKThreshold,
      suppressedSmallCohorts,
      countries,
      generatedAt: new Date().toISOString(),
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // ADMIN-PROTECTED PERSISTENT MANAGEMENT ROUTES
  // ───────────────────────────────────────────────────────────────────────────

  app.get('/api/admin/telemetry', apiRateLimiter(30, 60000), requireAdminSession, (_req, res) => {
    const mem = process.memoryUsage();
    const store = readStore();
    res.json({
      status: 'operational',
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: Math.round(mem.rss / (1024 * 1024)),
      activeRateLimitBuckets: rateLimitMap.size,
      blockedAdminIps: Array.from(failedAdminLogins.values()).filter((r) => r.count >= 8).length,
      geminiConfigured: !!ai,
      openaiConfigured: Boolean(openaiApiKey),
      supabaseServiceRoleConfigured: isSupabaseAdminConfigured(),
      adminIdentity: ADMIN_EMAIL,
      storeCounts: {
        users: store.users.length,
        organizations: store.organizations.length,
        occupations: store.occupations.length,
        campaigns: store.campaigns.length,
        assessments: store.sessionSummaries.length,
        intakeRequests: store.intakeRequests.length,
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/admin/state', apiRateLimiter(60, 60000), requireAdminSession, (_req, res) => {
    const store = readStore();
    res.json(store);
  });

  app.get('/api/admin/audit-logs', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
    const eventFilter = sanitizeInput(req.query.eventType, 80).toUpperCase();
    const search = sanitizeInput(req.query.search, 80).toLowerCase();
    const limit = Math.min(300, Math.max(1, Number(req.query.limit) || 100));
    const store = readStore();

    let logs = Array.isArray(store.securityLogs) ? store.securityLogs : [];
    if (eventFilter) {
      logs = logs.filter((l: any) => String(l.eventType || '').toUpperCase().includes(eventFilter));
    }
    if (search) {
      logs = logs.filter(
        (l: any) =>
          String(l.actor || '').toLowerCase().includes(search) ||
          String(l.targetEntity || '').toLowerCase().includes(search) ||
          String(l.eventType || '').toLowerCase().includes(search)
      );
    }
    return res.json({
      total: logs.length,
      logs: logs.slice(0, limit),
    });
  });

  app.post('/api/admin/profile', apiRateLimiter(30, 60000), requireAdminSession, async (req, res) => {
    const body = req.body || {};
    const updatedOverride = {
      fullName: sanitizeInput(body.fullName, 120) || 'CogniSacra Platform Administrator',
      country: sanitizeInput(body.country, 80) || 'South Africa',
      city: sanitizeInput(body.city, 80) || '',
      ageBand: sanitizeInput(body.ageBand, 60) || '35+ (Experienced)',
      currentStatus: sanitizeInput(body.currentStatus, 60) || 'Employed Professional',
      educationalBackground: sanitizeInput(body.educationalBackground, 140) || '',
      targetIndustries: Array.isArray(body.targetIndustries)
        ? body.targetIndustries.map((x: any) => sanitizeInput(x, 100)).filter(Boolean).slice(0, 12)
        : [],
      preferredLanguages: Array.isArray(body.preferredLanguages)
        ? body.preferredLanguages.map((x: any) => sanitizeInput(x, 60)).filter(Boolean).slice(0, 8)
        : ['English'],
      organizationId: sanitizeInput(body.organizationId, 140) || 'CogniSacra Governance Directorate',
      consentAccepted: body.consentAccepted !== false,
      consentDate: body.consentDate || new Date().toISOString(),
    };

    const profile = await storeManager.withMutation((store) => {
      store.adminProfileOverride = updatedOverride;
      appendSecurityLog(store, {
        userId: 'usr_superadmin_cognisacra',
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_PROFILE_UPDATED',
        targetEntity: 'profiles/usr_superadmin_cognisacra',
        status: 'SUCCESS',
      });
      writeStore(store);
      return buildAdminProfilePayload();
    });
    res.json({ profile });
  });

  app.post('/api/admin/users', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const user = req.body;
    if (!user || !user.email || !user.fullName) {
      return res.status(400).json({ error: 'Valid user record with fullName and email is required.' });
    }
    const id = user.id || `usr_${crypto.randomBytes(5).toString('hex')}`;
    const normalized = {
      ...user,
      id,
      createdAt: user.createdAt || new Date().toISOString(),
    };

    await storeManager.withMutation((store) => {
      const idx = store.users.findIndex((u: any) => u.id === id);
      if (idx >= 0) {
        store.users[idx] = normalized;
      } else {
        store.users.unshift(normalized);
      }

      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_USER_UPSERT',
        targetEntity: `profiles/${id} (${normalized.role})`,
        status: 'SUCCESS',
      });

      writeStore(store);
    });
    void syncProfileToSupabase(normalized);
    res.json({ user: normalized });
  });

  // Admin-only user account status management (suspension / reactivation)
  app.post('/api/admin/users/:id/status', apiRateLimiter(30, 60000), requireAdminSession, async (req, res) => {
    const targetId = sanitizeInput(req.params.id, 80);
    const nextStatus = req.body?.accountStatus;
    if (!['active', 'suspended', 'erased'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Valid accountStatus (active, suspended, erased) is required.' });
    }
    const updatedUser = await storeManager.withMutation((store) => {
      const idx = store.users.findIndex((u: any) => u.id === targetId);
      if (idx < 0) return null;
      store.users[idx] = {
        ...store.users[idx],
        accountStatus: nextStatus,
        ...(typeof req.body?.consentAccepted === 'boolean'
          ? { consentAccepted: req.body.consentAccepted }
          : nextStatus === 'suspended'
            ? { consentAccepted: false }
            : {}),
      };

      appendSecurityLog(store, {
        userId: targetId,
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_ACCOUNT_STATUS_CHANGED',
        targetEntity: `profiles/${targetId} -> ${nextStatus}`,
        status: 'SUCCESS',
      });
      writeStore(store);
      return store.users[idx];
    });
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found.' });
    }
    void syncProfileToSupabase(updatedUser);
    return res.json({ user: updatedUser });
  });

  app.post('/api/admin/users/:id/erase', apiRateLimiter(30, 60000), requireAdminSession, async (req, res) => {
    const targetId = sanitizeInput(req.params.id, 80);
    const erasedUser = await storeManager.withMutation((store) => {
      const idx = store.users.findIndex((u: any) => u.id === targetId);
      if (idx < 0) return null;

      store.users[idx] = {
        ...store.users[idx],
        fullName: '[REDACTED_POPIA_ERASURE]',
        email: `erased_${targetId.slice(0, 8)}@redacted.local`,
        extractedSkills: [],
        consentAccepted: false,
        accountStatus: 'erased',
      };

      store.sessionSummaries = store.sessionSummaries.map((s: any) =>
        s.userId === targetId
          ? { ...s, candidateName: '[REDACTED_POPIA_ERASURE]', sha256Checksum: '0000000000000000' }
          : s
      );
      store.assessmentResults = store.assessmentResults.filter((r: any) => r.userId !== targetId);
      delete store.roadmaps[targetId];
      store.intakeRequests = store.intakeRequests.map((reqItem: any) =>
        reqItem.type === 'erasure_request' && reqItem.userId === targetId
          ? { ...reqItem, status: 'resolved', contactName: '[REDACTED]', contactEmail: '[REDACTED]' }
          : reqItem
      );

      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'RIGHT_TO_ERASURE',
        targetEntity: `profiles/${targetId} (Cascade Purged)`,
        recordDigest: '0000000000000000',
        statutoryBasis: 'POPIA Section 24 & GDPR Art. 17',
        status: 'PURGED',
      });

      writeStore(store);
      return store.users[idx];
    });
    if (!erasedUser) {
      return res.status(404).json({ error: 'User not found.' });
    }
    void syncProfileToSupabase(erasedUser);
    void purgeUserFromSupabase(targetId);
    res.json({ user: erasedUser });
  });

  app.post('/api/admin/intake/:id/status', apiRateLimiter(40, 60000), requireAdminSession, async (req, res) => {
    const intakeId = sanitizeInput(req.params.id, 80);
    const nextStatus = req.body?.status;
    if (!['new', 'in_review', 'resolved'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Valid status (new, in_review, resolved) is required.' });
    }
    const item = await storeManager.withMutation((store) => {
      const found = store.intakeRequests.find((r: any) => r.id === intakeId);
      if (!found) return null;
      found.status = nextStatus;
      if (req.body?.paymentStatus && ['pending', 'settled', 'verified'].includes(req.body.paymentStatus)) {
        found.paymentStatus = req.body.paymentStatus;
      }
      if (typeof req.body?.notes === 'string' && req.body.notes.trim()) {
        found.notes = sanitizeInput(req.body.notes, 1000);
      }
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_INTAKE_STATUS_UPDATED',
        targetEntity: `intake/${found.referenceId} -> ${nextStatus}`,
        status: 'SUCCESS',
      });
      writeStore(store);
      return found;
    });
    if (!item) return res.status(404).json({ error: 'Intake request not found.' });
    void syncCommercialIntakeToSupabase(item);
    return res.json({ item, request: item });
  });

  app.post('/api/admin/organizations', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const org = req.body;
    if (!org || !org.name) {
      return res.status(400).json({ error: 'Organization name is required.' });
    }
    const id = org.id || `org_${crypto.randomBytes(4).toString('hex')}`;
    const normalized = {
      ...org,
      id,
      createdAt: org.createdAt || new Date().toISOString(),
    };

    await storeManager.withMutation((store) => {
      const idx = store.organizations.findIndex((o: any) => o.id === id);
      if (idx >= 0) {
        store.organizations[idx] = normalized;
      } else {
        store.organizations.unshift(normalized);
      }

      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_ORG_UPSERT',
        targetEntity: `organizations/${normalized.slug || id}`,
        status: 'SUCCESS',
      });

      writeStore(store);
    });
    void syncOrganizationToSupabase(normalized);
    res.json({ organization: normalized });
  });

  app.post('/api/admin/org-members', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const member = req.body;
    if (!member || !member.organizationId || !member.userId) {
      return res.status(400).json({ error: 'organizationId and userId are required.' });
    }
    const roleInOrg = ['owner', 'admin', 'member'].includes(member.roleInOrg)
      ? member.roleInOrg
      : 'admin';
    const normalized = {
      ...member,
      roleInOrg,
      id: member.id || `mem_${crypto.randomBytes(4).toString('hex')}`,
      createdAt: member.createdAt || new Date().toISOString(),
    };

    const updatedTargetUser = await storeManager.withMutation((store) => {
      store.orgMembers.unshift(normalized);
      const targetUser = store.users.find((u: any) => u.id === member.userId);
      if (targetUser) {
        targetUser.organizationId = member.organizationId;
        if (roleInOrg === 'owner' || roleInOrg === 'admin') {
          targetUser.role = 'institution_admin';
        }
      }

      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ORG_MEMBER_ASSIGNED',
        targetEntity: `organizations/${member.organizationId} <- ${member.userId}`,
        status: 'SUCCESS',
      });

      writeStore(store);
      return targetUser || null;
    });
    if (updatedTargetUser) {
      void syncProfileToSupabase(updatedTargetUser);
    }
    void syncOrgMemberToSupabase(normalized);
    res.json({ member: normalized });
  });

  app.post('/api/admin/sections', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const { sections } = req.body || {};
    if (!Array.isArray(sections)) {
      return res.status(400).json({ error: 'sections array is required.' });
    }
    const saved = await storeManager.withMutation((store) => {
      store.customSections = sections;
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_SECTIONS_UPDATED',
        targetEntity: 'assessment_sections',
        status: 'SUCCESS',
      });
      writeStore(store);
      return store.customSections;
    });
    res.json({ sections: saved });
  });

  app.post('/api/admin/sections/reset', apiRateLimiter(30, 60000), requireAdminSession, async (_req, res) => {
    await storeManager.withMutation((store) => {
      store.customSections = null;
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_SECTIONS_RESET',
        targetEntity: 'assessment_sections',
        status: 'SUCCESS',
      });
      writeStore(store);
    });
    res.json({ reset: true, sections: null });
  });

  app.post('/api/admin/occupations', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const occ = req.body;
    if (!occ || !occ.title || !occ.iscoCode) {
      return res.status(400).json({ error: 'Occupation title and ISCO code are required.' });
    }
    const id = occ.id || `occ_${crypto.randomBytes(4).toString('hex')}`;
    const normalized = { ...occ, id };
    await storeManager.withMutation((store) => {
      const idx = store.occupations.findIndex((o: any) => o.id === id);
      if (idx >= 0) {
        store.occupations[idx] = normalized;
      } else {
        store.occupations.unshift(normalized);
      }
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_OCCUPATION_UPSERT',
        targetEntity: `occupations/${id}`,
        status: 'SUCCESS',
      });
      writeStore(store);
    });
    void syncOccupationToSupabase(normalized);
    res.json({ occupation: normalized });
  });

  app.post('/api/admin/occupations/bulk', apiRateLimiter(20, 60000), requireAdminSession, async (req, res) => {
    const items = Array.isArray(req.body?.occupations) ? req.body.occupations : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'A non-empty occupations array is required.' });
    }
    const importedRows: any[] = [];
    for (const occ of items.slice(0, 250)) {
      if (!occ?.title || !occ?.iscoCode) continue;
      const id = sanitizeInput(occ.id, 60) || `occ_${crypto.randomBytes(4).toString('hex')}`;
      importedRows.push({
        id,
        title: sanitizeInput(occ.title, 120),
        iscoCode: sanitizeInput(occ.iscoCode, 20),
        industry: sanitizeInput(occ.industry, 100) || 'Technology & Operations',
        riasecCode: sanitizeInput(occ.riasecCode, 6).toUpperCase() || 'IRC',
        demandTier: occ.demandTier || 'High National Demand',
        salaryEstimates: occ.salaryEstimates || {
          usd: '$18,000–$42,000',
          zar: 'R320k–R740k',
          kes: 'KES 2.2M–5.1M',
          ngn: '₦14M–₦36M',
        },
        jobDescription: sanitizeText(occ.jobDescription, 800) || `${occ.title} (ISCO-08 ${occ.iscoCode})`,
        keyResponsibilities: Array.isArray(occ.keyResponsibilities)
          ? occ.keyResponsibilities
          : ['Execute core domain deliverables'],
        essentialSkills: Array.isArray(occ.essentialSkills)
          ? occ.essentialSkills
          : ['Analytical Reasoning', 'Technical Execution'],
        recommendedQualifications: Array.isArray(occ.recommendedQualifications)
          ? occ.recommendedQualifications
          : ['Relevant BSc / Diploma'],
        africanAcademicHubs: Array.isArray(occ.africanAcademicHubs)
          ? occ.africanAcademicHubs
          : ['Regional Accredited Universities'],
        globalCertifications: Array.isArray(occ.globalCertifications) ? occ.globalCertifications : [],
        psychometricEvidenceExplanation:
          occ.psychometricEvidenceExplanation || `Aligned to Holland ${occ.riasecCode || 'IRC'} occupational family.`,
        growthPathway: occ.growthPathway || 'Specialist -> Lead -> Principal',
        transitionDifficulty: occ.transitionDifficulty || 'Moderate Bridge Needed',
        overallMatchScore: 0,
        riasecCongruencePct: 0,
        personalityFitPct: 0,
        cognitiveSuitabilityPct: 0,
        skillsReadinessPct: 0,
      });
    }

    const allOccupations = await storeManager.withMutation((store) => {
      for (const normalized of importedRows) {
        const idx = store.occupations.findIndex((o: any) => o.id === normalized.id);
        if (idx >= 0) store.occupations[idx] = normalized;
        else store.occupations.unshift(normalized);
      }

      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_OCCUPATIONS_BULK_IMPORT',
        targetEntity: `occupations/batch (${importedRows.length} rows)`,
        status: 'SUCCESS',
      });
      writeStore(store);
      return [...store.occupations];
    });
    for (const row of importedRows) {
      void syncOccupationToSupabase(row);
    }
    return res.json({ importedCount: importedRows.length, occupations: allOccupations });
  });

  app.delete('/api/admin/occupations/:id', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const occId = sanitizeInput(req.params.id, 80);
    await storeManager.withMutation((store) => {
      store.occupations = store.occupations.filter((o: any) => o.id !== occId);
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_OCCUPATION_DELETED',
        targetEntity: `occupations/${occId}`,
        status: 'SUCCESS',
      });
      writeStore(store);
    });
    void deleteOccupationInSupabase(occId);
    res.json({ deleted: true });
  });

  app.post('/api/admin/campaigns', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const camp = req.body;
    if (!camp || !camp.name) {
      return res.status(400).json({ error: 'Campaign name is required.' });
    }
    const id = camp.id || `camp_${crypto.randomBytes(4).toString('hex')}`;
    const normalized = { ...camp, id };
    await storeManager.withMutation((store) => {
      const idx = store.campaigns.findIndex((c: any) => c.id === id);
      if (idx >= 0) {
        store.campaigns[idx] = normalized;
      } else {
        store.campaigns.unshift(normalized);
      }
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_CAMPAIGN_UPSERT',
        targetEntity: `enterprise_campaigns/${id}`,
        status: 'SUCCESS',
      });
      writeStore(store);
    });
    void syncCampaignToSupabase(normalized);
    res.json({ campaign: normalized });
  });

  app.post('/api/admin/gov-indicators', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const { countryCode, metrics } = req.body || {};
    const cleanCode = sanitizeInput(countryCode, 40).toLowerCase().replace(/\s+/g, '_');
    if (!cleanCode || !metrics || !metrics.countryName) {
      return res.status(400).json({ error: 'Valid countryCode and metrics.countryName are required.' });
    }
    await storeManager.withMutation((store) => {
      store.govIndicators[cleanCode] = metrics;
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_B2G_INDICATOR_SYNC',
        targetEntity: `government_workforce_indicators/${cleanCode}`,
        status: 'SUCCESS',
      });
      writeStore(store);
    });
    void syncGovIndicatorToSupabase(cleanCode, metrics);
    res.json({ countryCode: cleanCode, metrics });
  });

  app.post('/api/admin/gov-indicators/bulk', apiRateLimiter(20, 60000), requireAdminSession, async (req, res) => {
    const payload = req.body?.indicators;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'An indicators dictionary keyed by countryCode is required.' });
    }
    const importedEntries: Array<[string, any]> = [];
    for (const [rawCode, metrics] of Object.entries<any>(payload)) {
      const cleanCode = sanitizeInput(rawCode, 40).toLowerCase().replace(/\s+/g, '_');
      if (!cleanCode || !metrics?.countryName) continue;
      importedEntries.push([cleanCode, metrics]);
    }
    const govIndicators = await storeManager.withMutation((store) => {
      for (const [code, metrics] of importedEntries) {
        store.govIndicators[code] = metrics;
      }
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'ADMIN_B2G_BULK_IMPORT',
        targetEntity: `government_workforce_indicators (${importedEntries.length} countries)`,
        status: 'SUCCESS',
      });
      writeStore(store);
      return { ...store.govIndicators };
    });
    for (const [code, metrics] of importedEntries) {
      void syncGovIndicatorToSupabase(code, metrics);
    }
    return res.json({ importedCount: importedEntries.length, govIndicators });
  });

  app.post('/api/admin/dif-audits', apiRateLimiter(60, 60000), requireAdminSession, async (req, res) => {
    const audit = req.body;
    if (!audit || !audit.itemId || !audit.focalGroup) {
      return res.status(400).json({ error: 'itemId and focalGroup are required.' });
    }
    const normalized = {
      ...audit,
      id: audit.id || `dif_${crypto.randomBytes(4).toString('hex')}`,
      auditTimestamp: audit.auditTimestamp || new Date().toISOString(),
    };
    await storeManager.withMutation((store) => {
      store.difAudits.unshift(normalized);
      appendSecurityLog(store, {
        actor: `admin.${ADMIN_EMAIL}`,
        eventType: 'DIF_CALIBRATION_AUDIT',
        targetEntity: `assessment_questions/${audit.itemId}`,
        status: audit.invarianceConfirmed ? 'INVARIANT' : 'REVIEW',
      });
      writeStore(store);
    });
    void syncDifAuditToSupabase(normalized);
    res.json({ audit: normalized });
  });

  app.post('/api/admin/clear', apiRateLimiter(15, 60000), requireAdminSession, async (_req, res) => {
    const clearedStore = await storeManager.resetStore();
    res.json({ cleared: true, store: clearedStore });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // HEALTH, SECURITY POSTURE & STATUS ENDPOINTS (MINIMAL PUBLIC DISCLOSURE)
  // ───────────────────────────────────────────────────────────────────────────

  app.get('/api/health', apiRateLimiter(60, 60000), (_req, res) => {
    const store = readStore();
    const activeSlot = store?.visaKeyRotation?.activeSlot === 'secondary' ? 'secondary' : 'primary';
    const visaCreds = getVisaCredentials(activeSlot);
    const stripeCreds = getStripeCredentials();
    res.json({
      status: 'ok',
      platform: 'Vantage Psychometric Platform',
      version: '1.4.0',
      geminiConfigured: !!ai,
      openaiConfigured: Boolean(openaiApiKey),
      supabaseServiceRoleConfigured: isSupabaseAdminConfigured(),
      stripeConfigured: stripeCreds.configured,
      stripeWebhookConfigured: stripeCreds.webhookConfigured,
      stripeEnvironment: stripeCreds.environment,
      activePayoutProvider: stripeCreds.configured
        ? 'stripe'
        : visaCreds.configured
          ? 'visa'
          : 'stripe_pending',
      security: {
        headersEnforced: true,
        rateLimitingActive: true,
        hmacAdminSessions: true,
        scryptPasswordHashing: true,
        csrfOriginGuard: true,
        payloadCap: '768kb',
        xssMitigation: 'active',
        dataSovereignty: ['POPIA', 'NDPA', 'GDPR', 'Kenya DPA'],
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/security/posture', apiRateLimiter(30, 60000), (_req, res) => {
    const store = readStore();
    const cspHeader = String(res.getHeader('Content-Security-Policy') || '');
    const frameOptions = String(res.getHeader('X-Frame-Options') || '');
    const noSniffHeader = String(res.getHeader('X-Content-Type-Options') || '');
    const referrerHeader = String(res.getHeader('Referrer-Policy') || '');
    const permissionsHeader = String(res.getHeader('Permissions-Policy') || '');

    const totalAssessments = store.assessmentResults.length;
    let verifiedAssessmentCount = 0;
    let tamperedAssessmentCount = 0;
    for (const record of store.assessmentResults) {
      if (verifyAssessmentIntegrityDigest(record, subkeys.resultIntegrityKey)) {
        verifiedAssessmentCount += 1;
      } else {
        tamperedAssessmentCount += 1;
      }
    }

    let verifiedBadgeCount = 0;
    for (const badge of store.verifiedBadges) {
      if (verifyBadgeDigest(badge, subkeys.badgeSigningKey)) {
        verifiedBadgeCount += 1;
      }
    }

    const rateLimiterBackend = options.rateLimitStore
      ? 'injected_shared_store'
      : !process.env.VITEST && isSupabaseAdminConfigured() && process.env.RATE_LIMIT_BACKEND !== 'memory'
        ? 'supabase_postgres_rpc'
        : 'bounded_in_memory';

    const scriptDirective =
      cspHeader
        .split(';')
        .map((d) => d.trim())
        .find((d) => d.startsWith('script-src')) || '';
    const cspNonceActive =
      scriptDirective.includes("'nonce-") &&
      !scriptDirective.includes("'unsafe-inline'") &&
      !scriptDirective.includes("'unsafe-eval'");
    const frameAncestorsDenied = cspHeader.includes("frame-ancestors 'none'") && frameOptions === 'DENY';
    const frameAncestorsAllowlisted =
      cspHeader.includes('frame-ancestors ') &&
      cspHeader.includes('https://aistudio.google.com') &&
      !cspHeader.includes('frame-ancestors *');

    res.json({
      postureType: 'descriptive_runtime_summary',
      advisoryNotice:
        'Runtime configuration and cryptographic verification summary computed from live process state; not an external third-party compliance attestation.',
      status: tamperedAssessmentCount === 0 ? 'healthy' : 'integrity_warning',
      runtimeChecks: {
        cspNonceMode: cspNonceActive ? 'per_request_nonce' : 'unverified',
        frameAncestorsPolicy: frameAncestorsDenied
          ? 'deny_all'
          : frameAncestorsAllowlisted
            ? 'allowlisted_studio_ancestors'
            : 'permissive',
        rateLimiterBackend,
        trustedProxyConfigured: Boolean(trustedProxyConfig),
        trustedProxyScope: Array.isArray(trustedProxyConfig) ? trustedProxyConfig : String(trustedProxyConfig),
        adminCredentialConfigured: isAdminCredentialConfigured(),
        supabaseServiceRoleConfigured: isSupabaseAdminConfigured(),
        verifiedAssessmentCount,
        tamperedAssessmentCount,
        totalAssessmentCount: totalAssessments,
        verifiedBadgeCount,
      },
      headers: {
        nosniff: noSniffHeader === 'nosniff',
        cspEnforced: cspHeader.length > 0,
        cspNonceEnforced: cspNonceActive,
        frameOptions: frameOptions || null,
        referrerPolicy: referrerHeader || null,
        permissionsPolicy: permissionsHeader || null,
      },
      tamperDetection:
        'Keyed HMAC-SHA256 deterministic assessment & credential digests verified at read time',
      adminSessionDefense: 'HMAC-SHA256 HttpOnly cookie + Scrypt timing-safe verification',
      timestamp: new Date().toISOString(),
    });
  });

  // Bare status endpoint — omits projectId, URLs, and key-configuration metadata
  app.get('/api/supabase/status', apiRateLimiter(60, 60000), (_req, res) => {
    return res.json({ ok: true });
  });

  app.get('/api/admin/supabase/verify', apiRateLimiter(20, 60000), requireAdminSession, async (_req, res) => {
    const report = await verifySupabaseAdminBridge();
    return res.status(report.configured ? 200 : 400).json(report);
  });

  app.post('/api/admin/supabase/sync', apiRateLimiter(10, 60000), requireAdminSession, async (_req, res) => {
    const snapshotForHydrate = structuredClone(readStore());
    const hydrated = await hydrateStoreFromSupabase(snapshotForHydrate);
    const storeToSync = await storeManager.withMutation((store) => {
      if (hydrated) {
        const mergeArrayById = (target: any[], incoming: any[]) => {
          const seen = new Set(target.map((item: any) => item?.id).filter(Boolean));
          for (const item of incoming) {
            if (item?.id && !seen.has(item.id)) {
              target.push(item);
              seen.add(item.id);
            }
          }
        };
        mergeArrayById(store.users, snapshotForHydrate.users || []);
        mergeArrayById(store.organizations, snapshotForHydrate.organizations || []);
        mergeArrayById(store.orgMembers, snapshotForHydrate.orgMembers || []);
        mergeArrayById(store.occupations, snapshotForHydrate.occupations || []);
        mergeArrayById(store.campaigns, snapshotForHydrate.campaigns || []);
        mergeArrayById(store.invitations, snapshotForHydrate.invitations || []);
        mergeArrayById(store.intakeRequests, snapshotForHydrate.intakeRequests || []);
        mergeArrayById(store.assessmentResults, snapshotForHydrate.assessmentResults || []);
        mergeArrayById(store.sessionSummaries, snapshotForHydrate.sessionSummaries || []);
        mergeArrayById(store.difAudits, snapshotForHydrate.difAudits || []);
        mergeArrayById(store.verifiedBadges, snapshotForHydrate.verifiedBadges || []);
        mergeArrayById(
          (store.stripePayoutLedger ||= []),
          snapshotForHydrate.stripePayoutLedger || snapshotForHydrate.tremendousPayoutLedger || []
        );
        if (!store.customSections && snapshotForHydrate.customSections) {
          store.customSections = snapshotForHydrate.customSections;
        }
        writeStore(store);
      }
      return structuredClone(store);
    });
    const syncReport = await syncFullStoreToSupabase(storeToSync);
    const bridge = await verifySupabaseAdminBridge();
    return res.status(syncReport.configured ? 200 : 400).json({
      ...syncReport,
      hydratedFromSupabase: hydrated,
      bridge,
      timestamp: new Date().toISOString(),
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // COMMERCIAL INSTITUTIONAL CHECKOUT & GATEWAY WEBHOOK VERIFICATION
  // ───────────────────────────────────────────────────────────────────────────

  app.post(
    '/api/commercial/institutional-checkout',
    apiRateLimiter(15, 60000),
    requireAuthenticatedCaller,
    async (req, res) => {
      const caller = (req as any).callerAuth;
      const institutionName = sanitizeInput(req.body?.institutionName, 120);
      const billingEmail = sanitizeInput(req.body?.billingEmail || caller.email, 120).toLowerCase();
      const method = sanitizeInput(req.body?.method, 30).toLowerCase();
      const rawCurrency = sanitizeInput(req.body?.currency, 10).toUpperCase();
      const rawScale = String(req.body?.candidateScale ?? '1000').trim();
      const stripeInvoiceId = sanitizeInput(req.body?.stripeInvoiceId, 100) || undefined;
      const requestedStripeSessionId = sanitizeInput(req.body?.stripeSessionId, 100) || undefined;

      if (
        !institutionName ||
        !billingEmail ||
        !billingEmail.includes('@') ||
        !(rawScale in INSTITUTIONAL_PLANS) ||
        !(rawCurrency in CURRENCY_RATES)
      ) {
        return res.status(400).json({
          error: 'Valid institutionName, billingEmail, currency (USD/ZAR/KES/NGN), and candidateScale (1000/2500/5000/25000) are required.',
        });
      }

      const plan = INSTITUTIONAL_PLANS[rawScale as keyof typeof INSTITUTIONAL_PLANS];
      const currency = rawCurrency as keyof typeof CURRENCY_RATES;
      const rate = CURRENCY_RATES[currency];
      // Server-authoritative pricing — client-supplied req.body.amount is strictly ignored
      const expectedAmount = Math.round(plan.baseUsd * rate);
      const expectedAmountUsd = plan.baseUsd;

      const slug =
        institutionName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 60) || `org-${crypto.randomBytes(3).toString('hex')}`;
      const domain = billingEmail.split('@')[1] || '';

      const transactionId = `VTG-TX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const invoiceNumber = `INV-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const issuedAt = new Date().toISOString();

      const { org, invoiceRecord } = await storeManager.withMutation((store) => {
        let foundOrg = store.organizations.find(
          (o: any) => o.slug === slug || (o.name && String(o.name).toLowerCase() === institutionName.toLowerCase())
        );

        // NEVER verify or expand seats on checkout creation — wait for verified gateway confirmation
        if (!foundOrg) {
          foundOrg = {
            id: `org_${crypto.randomBytes(4).toString('hex')}`,
            name: institutionName,
            type: 'University',
            slug,
            domain,
            country: currency === 'KES' ? 'Kenya' : currency === 'NGN' ? 'Nigeria' : 'South Africa',
            city: '',
            verified: false,
            licenseTier: 'Pending Verification',
            maxCohortSeats: 0,
            activeCohortSeats: 0,
            createdAt: issuedAt,
          };
          store.organizations.unshift(foundOrg);
        }

        const inv = {
          id: `in_${crypto.randomBytes(4).toString('hex')}`,
          type: 'b2b_invoice',
          referenceId: transactionId,
          invoiceNumber,
          organizationId: foundOrg.id,
          title: `${institutionName} — ${plan.licenseTier}`,
          contactName: billingEmail.split('@')[0],
          contactEmail: billingEmail,
          organizationName: institutionName,
          country: foundOrg.country,
          volumeOrTier: `${plan.maxSeats.toLocaleString()} seats`,
          pendingMaxSeats: plan.maxSeats,
          pendingLicenseTier: plan.licenseTier,
          amount: expectedAmount,
          expectedAmountUsd,
          currency,
          paymentMethod: method || 'stripe',
          paymentStatus: 'pending',
          status: 'in_review',
          stripeInvoiceId: stripeInvoiceId || null,
          stripeSessionId: requestedStripeSessionId || null,
          userId: caller.userId || null,
          notes: `Invoice ${invoiceNumber} issued for ${plan.maxSeats.toLocaleString()} annual cohort seats (awaiting payment gateway confirmation).`,
          createdAt: issuedAt,
        };
        store.intakeRequests.unshift(inv);

        appendSecurityLog(store, {
          userId: caller.userId,
          actor: `billing.${billingEmail}`,
          eventType: 'COMMERCIAL_CHECKOUT_INITIATED',
          targetEntity: `organizations/${foundOrg.id} (${transactionId}, ${method || 'checkout'})`,
          status: 'PENDING_GATEWAY',
        });
        writeStore(store);
        return { org: foundOrg, invoiceRecord: inv };
      });

      // Optionally create a real hosted Stripe Checkout Session when paying via Stripe / Card / Google Pay
      let stripeSessionId: string | null = invoiceRecord.stripeSessionId || null;
      let checkoutUrl: string | null = null;
      const stripeCreds = getStripeCredentials();
      if (
        !stripeSessionId &&
        !stripeInvoiceId &&
        stripeCreds.configured &&
        (method === 'stripe' || method === 'google_pay') &&
        !process.env.VITEST
      ) {
        const createdSession = await createStripeCheckoutSession({
          transactionId,
          institutionName,
          billingEmail,
          amount: expectedAmount,
          currency,
          maxSeats: plan.maxSeats,
          licenseTier: plan.licenseTier,
          organizationId: org.id,
          origin: getRequestOrigin(req),
        });
        if (createdSession.ok && createdSession.sessionId) {
          stripeSessionId = createdSession.sessionId;
          checkoutUrl = createdSession.checkoutUrl || null;
          await storeManager.withMutation((store) => {
            const targetInv = store.intakeRequests.find((r: any) => r.referenceId === transactionId);
            if (targetInv) {
              targetInv.stripeSessionId = stripeSessionId;
              targetInv.checkoutUrl = checkoutUrl;
            }
            writeStore(store);
          });
          invoiceRecord.stripeSessionId = stripeSessionId;
        }
      }

      void syncOrganizationToSupabase(org);
      void syncCommercialIntakeToSupabase(invoiceRecord);

      const checkoutProofToken = createCheckoutProofToken(transactionId, billingEmail);

      return res.json({
        status: 'pending_payment',
        transactionId,
        invoiceNumber,
        checkoutProofToken,
        stripeSessionId,
        checkoutUrl,
        paymentStatus: invoiceRecord.paymentStatus,
        institutionName,
        billingEmail,
        method: invoiceRecord.paymentMethod,
        currency,
        amount: expectedAmount,
        maxSeats: plan.maxSeats,
        licenseTier: plan.licenseTier,
        organization: org,
        invoice: {
          invoiceNumber,
          issuedAt,
          paymentStatus: invoiceRecord.paymentStatus,
        },
        issuedAt,
      });
    }
  );

  function activateOrganizationFromSettledInvoice(store: PlatformStore, inv: any, gatewayRef: string) {
    const planSeats = Math.max(1000, Number(inv.pendingMaxSeats) || 1000);
    const planTier = inv.pendingLicenseTier || 'Institutional Standard';

    let org = store.organizations.find(
      (o: any) =>
        o.id === inv.organizationId ||
        (o.name && String(o.name).toLowerCase() === String(inv.organizationName || '').toLowerCase())
    );
    if (org) {
      org.verified = true;
      org.licenseTier = planTier;
      org.maxCohortSeats = Math.max(Number(org.maxCohortSeats) || 0, planSeats);
      void syncOrganizationToSupabase(org);
    }

    if (org && inv.userId) {
      const buyer = store.users.find((u: any) => u.id === inv.userId);
      if (buyer) {
        buyer.organizationId = org.id;
        buyer.organizationName = org.name;
        if (buyer.role === 'individual') {
          buyer.role = 'institution_admin';
        }
        const memberRecord = {
          id: `mem_${crypto.randomBytes(4).toString('hex')}`,
          organizationId: org.id,
          userId: buyer.id,
          roleInOrg: 'owner',
          createdAt: new Date().toISOString(),
        };
        const exists = store.orgMembers.some(
          (m: any) => m.organizationId === org.id && m.userId === buyer.id
        );
        if (!exists) {
          store.orgMembers.unshift(memberRecord);
        }
        void syncProfileToSupabase(buyer);
        void syncOrgMemberToSupabase(memberRecord);
      }
    }

    inv.paymentStatus = 'verified';
    inv.status = 'resolved';
    inv.gatewaySettlementId = gatewayRef;
    inv.settledAt = new Date().toISOString();
    inv.notes = `${inv.notes || ''} Gateway Settlement Verified: ${gatewayRef}`.trim();
    return org;
  }

  // Server-to-server gateway & Stripe webhook handler (HMAC-SHA256 verified against raw body)
  const handleVerifiedGatewayWebhook: express.RequestHandler = async (req, res) => {
    const stripeCreds = getStripeCredentials();
    const webhookSecret = (
      options.paymentWebhookSecret !== undefined
        ? options.paymentWebhookSecret
        : stripeCreds.webhookSecret || process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET || ''
    ).trim();

    if (isPlaceholderSecret(webhookSecret)) {
      return res.status(503).json({ error: 'Stripe / payment gateway webhook secret is not configured.' });
    }

    const rawBuf: Buffer = (req as any).rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
    const stripeSigHeader = String(req.headers['stripe-signature'] || '').trim();
    const genericSigHeader = String(
      req.headers['x-gateway-signature'] || req.headers['x-signature'] || ''
    ).trim();

    let signatureVerified = false;
    if (stripeSigHeader) {
      signatureVerified = verifyStripeWebhookSignature(rawBuf, stripeSigHeader, webhookSecret).valid;
    } else if (genericSigHeader) {
      const cleanedSig = genericSigHeader.replace(/^sha256=/i, '').toLowerCase();
      const expectedSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBuf)
        .digest('hex')
        .toLowerCase();
      const sigBuf = Buffer.from(cleanedSig, 'utf8');
      const expBuf = Buffer.from(expectedSig, 'utf8');
      signatureVerified = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
    }

    if (!signatureVerified) {
      return res.status(401).json({ error: 'Invalid payment gateway webhook signature.' });
    }

    const payload = req.body || {};
    const stripeObj = payload?.data?.object;
    const isStripeEvent = Boolean(
      typeof payload?.type === 'string' && stripeObj && typeof stripeObj === 'object'
    );

    const eventType = sanitizeInput(
      payload.type || payload.status || payload.event || payload.data?.status,
      60
    ).toLowerCase();

    let transactionId = sanitizeInput(
      stripeObj?.metadata?.transactionId ||
        stripeObj?.client_reference_id ||
        payload.transactionId ||
        payload.external_id ||
        payload.data?.transactionId,
      80
    );
    const stripeSessionId = isStripeEvent && String(stripeObj.id || '').startsWith('cs_')
      ? sanitizeInput(stripeObj.id, 100)
      : undefined;
    const stripeInvoiceId = isStripeEvent && String(stripeObj.id || '').startsWith('in_')
      ? sanitizeInput(stripeObj.id, 100)
      : undefined;

    let paidCurrency = sanitizeInput(
      stripeObj?.currency ||
        payload.currency ||
        payload.currency_code ||
        payload.currencyCode ||
        payload.data?.currency ||
        payload.data?.currency_code,
      10
    ).toUpperCase();

    let paidAmount: number;
    if (isStripeEvent) {
      const minorRaw =
        stripeObj.amount_total ?? stripeObj.amount_paid ?? stripeObj.amount_received ?? stripeObj.amount;
      paidAmount = Number.isFinite(Number(minorRaw)) && paidCurrency
        ? fromStripeMinorUnits(Number(minorRaw), paidCurrency)
        : NaN;
    } else {
      paidAmount = Number(payload.paidAmount ?? payload.amount ?? payload.data?.amount);
    }

    const gatewayRef =
      sanitizeInput(
        stripeObj?.payment_intent || stripeObj?.charge || stripeObj?.id || payload.gatewayReference || payload.settlementId || payload.id,
        80
      ) || `STR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const isStripeCheckoutCompleted =
      eventType === 'checkout.session.completed' &&
      String(stripeObj?.payment_status || '').toLowerCase() === 'paid';
    const isStripeInvoicePaid =
      eventType === 'invoice.paid' &&
      (String(stripeObj?.status || '').toLowerCase() === 'paid' || Boolean(stripeObj?.paid));
    const isStripeIntentSucceeded = eventType === 'payment_intent.succeeded';
    const isGenericSettlement = [
      'paid',
      'settled',
      'succeeded',
      'payment.succeeded',
      'invoice.paid',
    ].includes(eventType);

    if (
      isStripeEvent &&
      !isStripeCheckoutCompleted &&
      !isStripeInvoicePaid &&
      !isStripeIntentSucceeded
    ) {
      return res.status(200).json({ ignored: true, reason: `Non-settlement Stripe event: ${eventType}` });
    }
    if (!isStripeEvent && !isGenericSettlement) {
      return res.status(200).json({ ignored: true, reason: `Non-settlement status: ${eventType}` });
    }

    if (!transactionId && !stripeSessionId && !stripeInvoiceId) {
      return res.status(400).json({ error: 'transactionId is required in webhook payload.' });
    }

    const outcome = await storeManager.withMutation((store) => {
      const inv = store.intakeRequests.find(
        (r: any) =>
          (r.type === 'b2b_invoice' || r.type === 'b2b_prefund_invoice') &&
          ((transactionId && r.referenceId === transactionId) ||
            (stripeSessionId && r.stripeSessionId === stripeSessionId) ||
            (stripeInvoiceId && r.stripeInvoiceId === stripeInvoiceId))
      );
      if (!inv) {
        return { kind: 'not_found' as const };
      }

      if (inv.paymentStatus === 'verified') {
        return { kind: 'idempotent' as const, paymentStatus: inv.paymentStatus, transactionId: inv.referenceId };
      }

      const expectedCurrency = String(inv.currency || 'USD').toUpperCase();
      const expectedAmount = Number(inv.amount || 0);
      if (
        !paidCurrency ||
        paidCurrency !== expectedCurrency ||
        !Number.isFinite(paidAmount) ||
        Math.abs(paidAmount - expectedAmount) > 0.01
      ) {
        appendSecurityLog(store, {
          userId: inv.userId || undefined,
          actor: isStripeEvent ? 'gateway.stripe.webhook' : 'gateway.webhook',
          eventType: 'COMMERCIAL_PAYMENT_MISMATCH',
          targetEntity: `invoices/${inv.referenceId}`,
          status: 'REJECTED',
        });
        writeStore(store);
        return { kind: 'mismatch' as const };
      }

      const org = activateOrganizationFromSettledInvoice(store, inv, gatewayRef);
      appendSecurityLog(store, {
        userId: inv.userId || undefined,
        actor: isStripeEvent ? 'gateway.stripe.webhook' : 'gateway.webhook',
        eventType: 'COMMERCIAL_PAYMENT_VERIFIED',
        targetEntity: `invoices/${inv.referenceId} (${gatewayRef})`,
        status: 'VERIFIED',
      });
      writeStore(store);
      return { kind: 'settled' as const, inv, org };
    });

    if (outcome.kind === 'not_found') {
      return res.status(404).json({ error: 'Invoice transaction not found.' });
    }
    if (outcome.kind === 'idempotent') {
      return res.json({
        settled: true,
        idempotent: true,
        transactionId: outcome.transactionId,
        paymentStatus: outcome.paymentStatus,
      });
    }
    if (outcome.kind === 'mismatch') {
      return res.status(422).json({
        error: 'Gateway payment amount or currency does not match server invoice.',
      });
    }

    void syncCommercialIntakeToSupabase(outcome.inv);
    return res.json({
      settled: true,
      transactionId: outcome.inv.referenceId,
      paymentStatus: outcome.inv.paymentStatus,
      organizationVerified: Boolean(outcome.org?.verified),
      maxCohortSeats: outcome.org?.maxCohortSeats || 0,
    });
  };

  app.post('/api/commercial/gateway-webhook', apiRateLimiter(60, 60000), handleVerifiedGatewayWebhook);
  app.post('/api/stripe/webhook', apiRateLimiter(60, 60000), handleVerifiedGatewayWebhook);

  // Payment status verification — NEVER accepts free-text client settlementReference or self-settles
  app.post(
    '/api/commercial/payment-verify',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    async (req, res) => {
      const caller = (req as any).callerAuth;
      const transactionId = sanitizeInput(req.body?.transactionId, 60);
      if (!transactionId) {
        return res.status(400).json({ error: 'transactionId is required.' });
      }

      const snapshot = readStore();
      const invSnapshot = snapshot.intakeRequests.find(
        (r: any) => r.type === 'b2b_invoice' && r.referenceId === transactionId
      );
      if (!invSnapshot) {
        return res.status(404).json({ error: 'Invoice transaction not found.' });
      }

      const isOwnerOrAdmin =
        caller.isAdmin ||
        (invSnapshot.userId && caller.userId === invSnapshot.userId) ||
        (caller.email &&
          invSnapshot.contactEmail &&
          caller.email.toLowerCase() === String(invSnapshot.contactEmail).toLowerCase());
      if (!isOwnerOrAdmin) {
        return res.status(403).json({ error: 'Forbidden: cannot query another tenant invoice status.' });
      }

      // Query Stripe API OUTSIDE store mutation lock using server-stored stripeSessionId / stripeInvoiceId
      const stripeIdToCheck =
        invSnapshot.stripeSessionId || invSnapshot.stripeInvoiceId || invSnapshot.tremendousInvoiceId;
      const paymentFetcher = options.stripePaymentFetcher || fetchStripePaymentStatus;
      let upstreamResult: Awaited<ReturnType<typeof fetchStripePaymentStatus>> | null = null;
      if (invSnapshot.paymentStatus !== 'verified' && stripeIdToCheck) {
        upstreamResult = await paymentFetcher(stripeIdToCheck);
      }

      const result = await storeManager.withMutation((store) => {
        const inv = store.intakeRequests.find(
          (r: any) => r.type === 'b2b_invoice' && r.referenceId === transactionId
        );
        if (!inv) return { kind: 'not_found' as const };

        const storedGatewayId = inv.stripeSessionId || inv.stripeInvoiceId || inv.tremendousInvoiceId;
        if (inv.paymentStatus !== 'verified' && storedGatewayId && upstreamResult?.paid) {
          const expectedCurrency = String(inv.currency || 'USD').toUpperCase();
          const expectedAmount = Number(inv.amount || 0);
          const upstreamCurrency = String(upstreamResult.currencyCode || '').toUpperCase();
          const upstreamAmount = Number(upstreamResult.amount);
          const currencyMatches = Boolean(upstreamCurrency) && upstreamCurrency === expectedCurrency;
          const amountMatches = Number.isFinite(upstreamAmount) && Math.abs(upstreamAmount - expectedAmount) <= 0.01;

          if (!currencyMatches || !amountMatches) {
            appendSecurityLog(store, {
              userId: caller.userId,
              actor: 'gateway.stripe',
              eventType: 'COMMERCIAL_PAYMENT_MISMATCH',
              targetEntity: `invoices/${transactionId}`,
              status: 'REJECTED',
            });
            writeStore(store);
            return { kind: 'mismatch' as const };
          }

          const gatewayRef = upstreamResult.gatewayRef || `STR-${storedGatewayId}`;
          const org = activateOrganizationFromSettledInvoice(store, inv, gatewayRef);
          appendSecurityLog(store, {
            userId: caller.userId,
            actor: 'gateway.stripe',
            eventType: 'COMMERCIAL_PAYMENT_VERIFIED',
            targetEntity: `invoices/${transactionId} (${gatewayRef})`,
            status: 'VERIFIED',
          });
          writeStore(store);
          return { kind: 'verified_now' as const, inv, org };
        }

        const org = store.organizations.find((o: any) => o.id === inv.organizationId);
        return { kind: 'status' as const, inv, org };
      });

      if (result.kind === 'not_found') {
        return res.status(404).json({ error: 'Invoice transaction not found.' });
      }
      if (result.kind === 'mismatch') {
        return res.status(422).json({
          verified: false,
          error: 'Stripe payment amount or currency does not match server invoice.',
        });
      }
      if (result.kind === 'verified_now') {
        void syncCommercialIntakeToSupabase(result.inv);
        return res.json({
          verified: true,
          transactionId,
          paymentStatus: result.inv.paymentStatus,
          organizationVerified: Boolean(result.org?.verified),
        });
      }

      const isAlreadySettled = result.inv.paymentStatus === 'verified';
      return res.json({
        verified: isAlreadySettled,
        transactionId,
        paymentStatus: result.inv.paymentStatus,
        organizationVerified: Boolean(result.org?.verified),
        message: isAlreadySettled
          ? 'Payment confirmed by Stripe.'
          : 'Awaiting verified Stripe webhook or checkout confirmation.',
      });
    }
  );

  app.get('/api/commercial/intake', apiRateLimiter(40, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const store = readStore();
    const list = caller.isAdmin
      ? store.intakeRequests
      : store.intakeRequests.filter(
          (r: any) =>
            (caller.userId && r.userId === caller.userId) ||
            (caller.email && r.contactEmail && String(r.contactEmail).toLowerCase() === caller.email.toLowerCase())
        );
    return res.json({ intakeRequests: list.slice(0, 100) });
  });

  app.post('/api/commercial/government-consultation', apiRateLimiter(15, 60000), async (req, res) => {
    const officialName = sanitizeInput(req.body?.officialName, 100);
    const ministryOrAgency = sanitizeInput(req.body?.ministryOrAgency, 120);
    const governmentEmail = sanitizeInput(req.body?.governmentEmail, 120).toLowerCase();
    const country = sanitizeInput(req.body?.country, 60);
    const scope = sanitizeInput(req.body?.scope, 300);

    if (!officialName || !ministryOrAgency || !governmentEmail || !governmentEmail.includes('@')) {
      return res.status(400).json({ error: 'Official name, agency, and valid government email are required.' });
    }

    const referenceId = `GOV-REQ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const loggedAt = new Date().toISOString();
    const caller = extractCallerAuth(req);

    const govIntake = {
      id: `in_${crypto.randomBytes(4).toString('hex')}`,
      type: 'b2g_consultation',
      referenceId,
      title: `${ministryOrAgency} (${country || 'Pan-African'})`,
      contactName: officialName,
      contactEmail: governmentEmail,
      organizationName: ministryOrAgency,
      country: country || 'Unspecified',
      volumeOrTier: 'National B2G Deployment',
      status: 'new',
      userId: caller.userId || null,
      notes: scope || 'National youth/TVET labour intelligence consultation request.',
      createdAt: loggedAt,
    };

    await storeManager.withMutation((store) => {
      store.intakeRequests.unshift(govIntake);
      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `gov.${governmentEmail}`,
        eventType: 'GOV_CONSULTATION_REQUEST',
        targetEntity: `${ministryOrAgency} (${country || 'Unspecified'}) [${referenceId}]`,
        statutoryBasis: 'B2G Sovereign Intake Protocol',
        status: 'LOGGED',
      });
      writeStore(store);
    });
    void syncCommercialIntakeToSupabase(govIntake);

    return res.json({
      status: 'logged',
      referenceId,
      officialName,
      ministryOrAgency,
      country,
      loggedAt,
    });
  });

  app.post('/api/commercial/rfp', apiRateLimiter(15, 60000), async (req, res) => {
    const contactName = sanitizeInput(req.body?.contactName, 100);
    const organizationName = sanitizeInput(req.body?.organizationName, 140);
    const workEmail = sanitizeInput(req.body?.workEmail, 120).toLowerCase();
    const candidateVolume = sanitizeInput(req.body?.candidateVolume, 60);

    if (!contactName || !organizationName || !workEmail || !workEmail.includes('@')) {
      return res.status(400).json({ error: 'Contact name, institution name, and valid work email are required.' });
    }

    const referenceId = `RFP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const loggedAt = new Date().toISOString();
    const caller = extractCallerAuth(req);

    const rfpIntake = {
      id: `in_${crypto.randomBytes(4).toString('hex')}`,
      type: 'b2b_rfp',
      referenceId,
      title: `${organizationName} RFP`,
      contactName,
      contactEmail: workEmail,
      organizationName,
      volumeOrTier: candidateVolume || 'Standard Cohort',
      status: 'new',
      userId: caller.userId || null,
      notes: 'Enterprise licensing RFP submission.',
      createdAt: loggedAt,
    };

    await storeManager.withMutation((store) => {
      store.intakeRequests.unshift(rfpIntake);
      appendSecurityLog(store, {
        userId: caller.userId,
        actor: `b2b.${workEmail}`,
        eventType: 'B2B_RFP_REQUEST',
        targetEntity: `${organizationName} (${candidateVolume || 'Standard Cohort'}) [${referenceId}]`,
        statutoryBasis: 'Enterprise Licensing Procurement',
        status: 'LOGGED',
      });
      writeStore(store);
    });
    void syncCommercialIntakeToSupabase(rfpIntake);

    return res.json({
      status: 'logged',
      referenceId,
      organizationName,
      loggedAt,
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // AUTHENTICATED, PER-USER QUOTA-GATED AI ENDPOINTS
  // ───────────────────────────────────────────────────────────────────────────

  app.post(
    '/api/ai/extract-skills',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    userAiQuotaLimiter(10, 60000),
    async (req, res) => {
      try {
        const documentText = sanitizeText(req.body?.documentText, 6000);
        if (!documentText || documentText.length < 25) {
          return res.status(400).json({ error: 'Please paste at least 25 characters of CV or academic transcript text.' });
        }

        if (!ai) {
          return res.status(503).json({
            error: 'Live AI skill extraction is unavailable because GEMINI_API_KEY is not configured.',
            code: 'AI_SERVICE_UNCONFIGURED',
          });
        }

        const groundingBrief = buildLaborMarketGroundingPrompt();
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Extract verifiable professional skills, academic credentials summary, and high-growth industry sectors from this candidate CV/transcript text. Normalize technical/analytical capabilities against AI-augmented industry needs and high-demand African & global corridors:\n\n${documentText}`,
          config: {
            systemInstruction: `You are Vantage's Workforce Taxonomy & Competency Extractor.\n${groundingBrief}\nRecognize both domain fundamentals and AI-augmented / digital-export capabilities.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                extractedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                qualificationSummary: { type: Type.STRING },
                suggestedIndustries: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['extractedSkills', 'qualificationSummary', 'suggestedIndustries'],
            },
          },
        });

        const jsonText = response.text?.trim() || '';
        try {
          const parsed = JSON.parse(jsonText);
          return res.json({
            extractedSkills: Array.isArray(parsed.extractedSkills) ? parsed.extractedSkills.slice(0, 20) : [],
            qualificationSummary: String(parsed.qualificationSummary || ''),
            suggestedIndustries: Array.isArray(parsed.suggestedIndustries) ? parsed.suggestedIndustries.slice(0, 6) : [],
          });
        } catch {
          return res.status(502).json({
            error: 'AI skill extraction returned a malformed JSON payload.',
            code: 'AI_MALFORMED_RESPONSE',
          });
        }
      } catch (error: any) {
        console.error('Error extracting skills:', error?.message || error);
        return res.status(502).json({
          error: error?.message || 'Failed to extract skills from upstream Gemini model.',
          code: 'AI_UPSTREAM_ERROR',
        });
      }
    }
  );

  app.post(
    '/api/ai/career-analysis',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    userAiQuotaLimiter(12, 60000),
    async (req, res) => {
      try {
        const { profile, assessmentScores, targetCareer, language: rawLanguage } = req.body || {};
        const safeTargetCareer = sanitizeInput(targetCareer, 120);
        if (!safeTargetCareer) {
          return res.status(400).json({ error: 'A target occupation title is required for AI evaluation.' });
        }

        if (!ai) {
          return res.status(503).json({
            error: 'Live AI career evaluation is unavailable because GEMINI_API_KEY is not configured.',
            code: 'AI_SERVICE_UNCONFIGURED',
          });
        }

        const langCode = String(rawLanguage || 'en').toLowerCase();
        const languageName = langCode === 'fr' ? 'French' : langCode === 'pt' ? 'Portuguese' : 'English';
        const safeEducation = sanitizeInput(profile?.educationalBackground || profile?.education, 80) || 'Not specified';
        const safeStatus = sanitizeInput(profile?.currentStatus || profile?.status, 80) || 'Not specified';
        const safeCountry = sanitizeInput(profile?.country, 50) || 'Not specified';
        const safeHolland = sanitizeInput(assessmentScores?.primaryHollandCode, 20) || 'Not specified';
        const rawCog = Number(assessmentScores?.cognitivePercentile);
        const safeCognitive = Number.isFinite(rawCog) ? Math.min(99, Math.max(1, rawCog)) : 50;
        const safeEq = Number(assessmentScores?.emotionalCompetencies?.overallPct);
        const safeSkills = Array.isArray(profile?.extractedSkills) ? profile.extractedSkills.slice(0, 12).join(', ') : '';
        const measuredSkills = Array.isArray(assessmentScores?.skills)
          ? assessmentScores.skills.slice(0, 8).map((s: any) => `${s.name}: ${s.level}%`).join(', ')
          : '';
        const aiReadiness = assessmentScores?.aiIndustrialAlignment?.overallReadinessPct;
        const aiBand = sanitizeInput(assessmentScores?.aiIndustrialAlignment?.alignmentBand, 60);

        const groundingBrief = buildLaborMarketGroundingPrompt();

        const prompt = `Write all text fields strictly in ${languageName}.
Analyze the following candidate psychometric profile for the target occupation "${safeTargetCareer}" and evaluate how it aligns with both current AI-driven industrial transformation and African/global youth labor market realities.

Candidate Background:
- Educational Level: ${safeEducation}
- Current Status: ${safeStatus}
- Country/Region: ${safeCountry}
${safeSkills ? `- Verified CV Skills: ${safeSkills}` : ''}
${measuredSkills ? `- Measured Workplace Skills: ${measuredSkills}` : ''}

Psychometric Evidence:
- Primary Holland Code: ${safeHolland}
- Cognitive Aptitude Percentile: ${safeCognitive}%
${Number.isFinite(safeEq) ? `- Emotional & Social Competency Index: ${safeEq}%` : ''}
${Number.isFinite(aiReadiness) ? `- AI-Industrial Alignment Index: ${aiReadiness}% (${aiBand})` : ''}
- Target Career under evaluation: ${safeTargetCareer}`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction: `You are the Career & Labor-Market Intelligence Engine for Vantage, an Africa-first, globally calibrated psychometric platform.\n${groundingBrief}\nTranslate psychometric evidence honestly into AI-era positioning and concrete pathways that overcome youth unemployment and formal-job scarcity.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                traceableFitExplanation: { type: Type.STRING },
                psychometricCongruency: {
                  type: Type.OBJECT,
                  properties: {
                    riasecAlignment: { type: Type.STRING },
                    traitCompatibility: { type: Type.STRING },
                    cognitiveSuitability: { type: Type.STRING },
                  },
                  required: ['riasecAlignment', 'traitCompatibility', 'cognitiveSuitability'],
                },
                aiIndustrialImpact: {
                  type: Type.OBJECT,
                  properties: {
                    augmentationFitPct: { type: Type.INTEGER },
                    automationResilienceRating: { type: Type.STRING },
                    humanAiEdge: { type: Type.STRING },
                    roleTransformationOutlook: { type: Type.STRING },
                    displacementMitigation: { type: Type.STRING },
                  },
                  required: [
                    'augmentationFitPct',
                    'automationResilienceRating',
                    'humanAiEdge',
                    'roleTransformationOutlook',
                    'displacementMitigation',
                  ],
                },
                africanMarketOutlook: {
                  type: Type.OBJECT,
                  properties: {
                    growthTier: { type: Type.STRING },
                    topHubs: { type: Type.ARRAY, items: { type: Type.STRING } },
                    economicDrivers: { type: Type.STRING },
                    youthEmploymentStrategy: { type: Type.STRING },
                  },
                  required: ['growthTier', 'topHubs', 'economicDrivers', 'youthEmploymentStrategy'],
                },
                actionableRoadmap: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phase: { type: Type.STRING },
                      milestone: { type: Type.STRING },
                      focus: { type: Type.STRING },
                      keySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['phase', 'milestone', 'focus', 'keySkills'],
                  },
                },
                disclaimer: { type: Type.STRING },
              },
              required: [
                'traceableFitExplanation',
                'psychometricCongruency',
                'aiIndustrialImpact',
                'africanMarketOutlook',
                'actionableRoadmap',
                'disclaimer',
              ],
            },
          },
        });

        const jsonText = response.text?.trim() || '';
        try {
          const parsed = JSON.parse(jsonText);
          return res.json(parsed);
        } catch {
          return res.status(502).json({
            error: 'AI evaluation service returned a malformed response.',
            code: 'AI_MALFORMED_RESPONSE',
          });
        }
      } catch (error: any) {
        console.error('Error generating career intelligence:', error?.message || error);
        return res.status(502).json({
          error: error?.message || 'Failed to generate AI career intelligence from upstream model.',
          code: 'AI_UPSTREAM_ERROR',
          timestamp: new Date().toISOString(),
        });
      }
    }
  );

  // ───────────────────────────────────────────────────────────────────────────
  // AI-POWERED PSYCHOMETRIC MOCK INTERVIEW PREPARATION STUDIO
  // ───────────────────────────────────────────────────────────────────────────

  app.get(
    '/api/ai/mock-interview/sessions',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    (req, res) => {
      const caller = (req as any).callerAuth;
      const store = readStore();
      const sessions = (store.mockInterviewSessions || [])
        .filter((s: any) => s.userId === caller.userId)
        .sort(
          (a: any, b: any) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        )
        .slice(0, 20);
      return res.json({ sessions });
    }
  );

  app.post(
    '/api/ai/mock-interview/start',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    userAiQuotaLimiter(10, 60000),
    async (req, res) => {
      try {
        if (!ai) {
          return res.status(503).json({
            error: 'Live AI mock interview coaching is unavailable because GEMINI_API_KEY is not configured.',
            code: 'AI_SERVICE_UNCONFIGURED',
          });
        }

        const caller = (req as any).callerAuth;
        const body = req.body || {};
        const store = readStore();

        const requestedCareerId = sanitizeInput(body.careerId, 80);
        const requestedCareerTitle = sanitizeInput(body.careerTitle, 120);
        const allCatalogOccupations = [...OCCUPATIONAL_DATABASE, ...(store.occupations || [])];
        const matchedOccupation =
          allCatalogOccupations.find((o: any) => o.id === requestedCareerId) ||
          allCatalogOccupations.find(
            (o: any) => String(o.title || '').toLowerCase() === requestedCareerTitle.toLowerCase()
          ) ||
          allCatalogOccupations[0];

        const careerId = String(matchedOccupation?.id || requestedCareerId || 'occ_general');
        const careerTitle = String(matchedOccupation?.title || requestedCareerTitle || 'Digital Systems Analyst');
        const iscoCode = sanitizeInput(matchedOccupation?.iscoCode, 20) || '2512';
        const industry = sanitizeInput(matchedOccupation?.industry, 80) || 'Technology & Operations';

        const focusMode = ['balanced', 'technical_ai', 'behavioral_leadership'].includes(body.focusMode)
          ? (body.focusMode as 'balanced' | 'technical_ai' | 'behavioral_leadership')
          : 'balanced';
        const difficulty = ['entry_graduate', 'mid_specialist', 'senior_lead'].includes(body.difficulty)
          ? (body.difficulty as 'entry_graduate' | 'mid_specialist' | 'senior_lead')
          : 'entry_graduate';

        const rawLang = sanitizeInput(body.language, 10).toLowerCase();
        const language: 'en' | 'fr' | 'pt' = rawLang === 'fr' ? 'fr' : rawLang === 'pt' ? 'pt' : 'en';
        const languageName = language === 'fr' ? 'French' : language === 'pt' ? 'Portuguese' : 'English';

        // Resolve authoritative server-verified psychometric scores for caller
        const callerAssessments = (store.assessmentResults || []).filter(
          (r: any) => r.userId === caller.userId && verifyAssessmentIntegrityDigest(r, subkeys.resultIntegrityKey)
        );
        const requestedResultId = sanitizeInput(body.resultId, 80);
        const storedResult = requestedResultId
          ? callerAssessments.find((r: any) => r.id === requestedResultId) || callerAssessments[0]
          : callerAssessments[0];

        const storedProfile = store.users.find((u: any) => u.id === caller.userId);
        const candidateName = sanitizeInput(storedProfile?.fullName, 100) || 'Candidate';
        const candidateCountry = sanitizeInput(storedProfile?.country, 60) || 'Global';
        const candidateBackground = sanitizeInput(storedProfile?.educationalBackground, 100) || 'University / Applied Track';
        const candidateStatus = sanitizeInput(storedProfile?.currentStatus, 80) || 'Career Candidate';
        const cvSkills = Array.isArray(storedProfile?.extractedSkills)
          ? storedProfile.extractedSkills.slice(0, 10).map((s: any) => sanitizeInput(s, 50)).filter(Boolean)
          : [];

        let hollandCode = 'IRC';
        let cognitivePercentile = 70;
        let dominantTrait = 'Conscientiousness';
        let emotionalPct: number | undefined;
        let aiReadinessPct: number | undefined;
        let psychometricDetailsPrompt =
          'No stored psychometric battery recorded yet. Tailor questions toward core occupational competencies, structured reasoning, and career readiness.';

        if (storedResult) {
          hollandCode = sanitizeInput(storedResult.riasec?.hollandCode, 10).toUpperCase() || 'IRC';
          cognitivePercentile = Math.min(99, Math.max(1, Number(storedResult.cognitive?.overallPercentile) || 70));
          const bigFiveEntries = storedResult.bigFive
            ? [
                { label: 'Openness', sten: Number(storedResult.bigFive.openness?.sten ?? 6) },
                { label: 'Conscientiousness', sten: Number(storedResult.bigFive.conscientiousness?.sten ?? 6) },
                { label: 'Extraversion', sten: Number(storedResult.bigFive.extraversion?.sten ?? 5) },
                { label: 'Agreeableness', sten: Number(storedResult.bigFive.agreeableness?.sten ?? 6) },
                { label: 'Emotional Stability', sten: Number(storedResult.bigFive.emotionalStability?.sten ?? 6) },
              ]
            : [];
          const sortedTraits = [...bigFiveEntries].sort((a, b) => b.sten - a.sten);
          dominantTrait = sortedTraits[0]?.label || 'Conscientiousness';
          const lowestTrait = sortedTraits[sortedTraits.length - 1];
          if (Number.isFinite(Number(storedResult.emotionalCompetencies?.overallPct))) {
            emotionalPct = Number(storedResult.emotionalCompetencies.overallPct);
          }
          if (Number.isFinite(Number(storedResult.harmonicForecast?.aiIndustrialAlignment?.overallReadinessPct))) {
            aiReadinessPct = Number(storedResult.harmonicForecast.aiIndustrialAlignment.overallReadinessPct);
          }
          const topValues = Array.isArray(storedResult.careerValues)
            ? storedResult.careerValues.slice(0, 3).map((v: any) => `${v.name} (${v.importance}%)`).join(', ')
            : '';
          const topMeasuredSkills = Array.isArray(storedResult.skills)
            ? storedResult.skills.slice(0, 5).map((s: any) => `${s.name}: ${s.level}%`).join(', ')
            : '';

          psychometricDetailsPrompt = [
            `- Holland RIASEC Vocational Code: ${hollandCode} (${sanitizeInput(storedResult.riasec?.profileDescription, 140)})`,
            `- Big Five Sten Scores (1-10 scale): ${bigFiveEntries.map((t) => `${t.label}=${t.sten}`).join(', ')}`,
            `- Dominant Behavioral Trait: ${dominantTrait} (${sortedTraits[0]?.sten}/10); Developmental Watchpoint: ${lowestTrait?.label} (${lowestTrait?.sten}/10)`,
            `- Cognitive Aptitude Band: ${cognitivePercentile}th percentile (${sanitizeInput(storedResult.cognitive?.overallBand, 40)})`,
            emotionalPct !== undefined ? `- Emotional Competency Index: ${emotionalPct}%` : '',
            aiReadinessPct !== undefined ? `- AI-Industrial Alignment Index: ${aiReadinessPct}%` : '',
            topValues ? `- Core Career Values: ${topValues}` : '',
            topMeasuredSkills ? `- Measured Workplace Skills: ${topMeasuredSkills}` : '',
          ]
            .filter(Boolean)
            .join('\n');
        }

        const essentialSkills = Array.isArray(matchedOccupation?.essentialSkills)
          ? matchedOccupation.essentialSkills.slice(0, 6).join(', ')
          : '';
        const keyResponsibilities = Array.isArray(matchedOccupation?.keyResponsibilities)
          ? matchedOccupation.keyResponsibilities.slice(0, 4).join('; ')
          : '';
        const aiShift = sanitizeText(matchedOccupation?.aiAugmentationOpportunity, 300);

        const focusDescription =
          focusMode === 'technical_ai'
            ? 'Deep technical problem solving, domain architecture, and AI-augmented execution workflows.'
            : focusMode === 'behavioral_leadership'
              ? 'Behavioral STAR scenarios, stakeholder leadership, conflict navigation, and emotional regulation.'
              : 'Balanced 5-dimension hiring panel covering behavioral STAR, technical domain judgment, AI-augmented workflows, situational EQ, and role motivation.';

        const difficultyLabel =
          difficulty === 'senior_lead'
            ? 'Senior / Lead Specialist (strategic trade-offs, cross-team alignment, system ownership)'
            : difficulty === 'mid_specialist'
              ? 'Mid-Level Practitioner (independent delivery, ambiguity navigation, measurable outcomes)'
              : 'Graduate / Entry-Level High-Potential (foundational reasoning, learning velocity, structured execution)';

        const groundingBrief = buildLaborMarketGroundingPrompt();

        const prompt = `Write all human-readable text strictly in ${languageName}.
Generate a 5-question tailored mock interview simulation for:
Target Occupation: "${careerTitle}" (ISCO-08 ${iscoCode}, Industry: ${industry})
Difficulty Calibration: ${difficultyLabel}
Interview Panel Focus: ${focusDescription}

Occupation Evidence:
- Essential Skills: ${essentialSkills || 'Analytical problem solving, domain execution, AI fluency'}
- Key Responsibilities: ${keyResponsibilities || 'Execute role deliverables with measurable quality'}
${aiShift ? `- AI-Era Role Shift: ${aiShift}` : ''}

Candidate Profile & Psychometrics (${candidateName}, ${candidateStatus}, ${candidateCountry}, Academic Background: ${candidateBackground}):
${cvSkills.length > 0 ? `- Verified CV Skills: ${cvSkills.join(', ')}\n` : ''}${psychometricDetailsPrompt}

Requirements:
1. Generate exactly 5 distinct questions ordered 1 to 5 covering these competencyCategory values: "Behavioral (STAR)", "Technical & Domain", "AI-Augmented Workflow", "Situational & EQ", and "Role Motivation".
2. Explicitly weave the candidate's target role context and psychometric calibration (Holland ${hollandCode}, ${dominantTrait}, cognitive/EQ levers) into interviewerIntent, targetPsychometricTrait, and traitCoachingFocus without revealing raw test-taker private IDs.
3. recommendedFramework must be one of: "STAR", "CARL", "System Breakdown", "Metric-First".
4. keyRubricSignals must contain 3 concrete evidence points an evaluator looks for in a top answer.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction: `You are Vantage's Senior Executive Interview Coach & Psychometric Assessment Panelist.\n${groundingBrief}\nDesign structured, realistic, fair, and deeply tailored interview simulations that help candidates turn psychometric insights into persuasive hiring evidence.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                sessionBrief: { type: Type.STRING },
                traitCoachingFocus: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      order: { type: Type.INTEGER },
                      competencyCategory: { type: Type.STRING },
                      prompt: { type: Type.STRING },
                      interviewerIntent: { type: Type.STRING },
                      targetPsychometricTrait: { type: Type.STRING },
                      recommendedFramework: { type: Type.STRING },
                      suggestedDurationSec: { type: Type.INTEGER },
                      keyRubricSignals: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      'order',
                      'competencyCategory',
                      'prompt',
                      'interviewerIntent',
                      'targetPsychometricTrait',
                      'recommendedFramework',
                      'suggestedDurationSec',
                      'keyRubricSignals',
                    ],
                  },
                },
              },
              required: ['sessionBrief', 'traitCoachingFocus', 'questions'],
            },
          },
        });

        const rawJson = response.text?.trim() || '';
        let parsed: any;
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          return res.status(502).json({
            error: 'AI interview generator returned a malformed JSON payload.',
            code: 'AI_MALFORMED_RESPONSE',
          });
        }

        const allowedCategories = new Set([
          'Behavioral (STAR)',
          'Technical & Domain',
          'AI-Augmented Workflow',
          'Situational & EQ',
          'Role Motivation',
        ]);
        const allowedFrameworks = new Set(['STAR', 'CARL', 'System Breakdown', 'Metric-First']);

        const questions = Array.isArray(parsed?.questions)
          ? parsed.questions.slice(0, 5).map((q: any, idx: number) => ({
              id: `q_${idx + 1}_${crypto.randomBytes(3).toString('hex')}`,
              order: idx + 1,
              competencyCategory: allowedCategories.has(q?.competencyCategory)
                ? q.competencyCategory
                : ['Behavioral (STAR)', 'Technical & Domain', 'AI-Augmented Workflow', 'Situational & EQ', 'Role Motivation'][idx] || 'Behavioral (STAR)',
              prompt: sanitizeText(q?.prompt, 900) || `Describe how you approach core deliverables as a ${careerTitle}.`,
              interviewerIntent: sanitizeText(q?.interviewerIntent, 450) || 'Assess structured execution and domain clarity.',
              targetPsychometricTrait: sanitizeInput(q?.targetPsychometricTrait, 90) || `${dominantTrait} · ${hollandCode}`,
              recommendedFramework: allowedFrameworks.has(q?.recommendedFramework)
                ? q.recommendedFramework
                : 'STAR',
              suggestedDurationSec: Math.min(240, Math.max(60, Number(q?.suggestedDurationSec) || 120)),
              keyRubricSignals: Array.isArray(q?.keyRubricSignals)
                ? q.keyRubricSignals.slice(0, 4).map((s: any) => sanitizeText(s, 220)).filter(Boolean)
                : [],
            }))
          : [];

        if (questions.length === 0) {
          return res.status(502).json({
            error: 'AI interview generator returned an empty question set.',
            code: 'AI_EMPTY_OUTPUT',
          });
        }

        const nowIso = new Date().toISOString();
        const sessionRecord = {
          id: `iv_${crypto.randomUUID()}`,
          userId: caller.userId,
          careerId,
          careerTitle,
          iscoCode,
          industry,
          focusMode,
          difficulty,
          language,
          calibratedFromAssessment: Boolean(storedResult),
          assessmentResultId: storedResult?.id || null,
          psychometricSnapshot: {
            hollandCode,
            cognitivePercentile,
            dominantTrait,
            emotionalPct,
            aiReadinessPct,
          },
          sessionBrief: sanitizeText(parsed?.sessionBrief, 700),
          traitCoachingFocus: Array.isArray(parsed?.traitCoachingFocus)
            ? parsed.traitCoachingFocus.slice(0, 4).map((s: any) => sanitizeText(s, 240)).filter(Boolean)
            : [],
          questions,
          answers: {},
          debrief: null,
          averageScore: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        await storeManager.withMutation((freshStore) => {
          if (!Array.isArray(freshStore.mockInterviewSessions)) {
            freshStore.mockInterviewSessions = [];
          }
          freshStore.mockInterviewSessions.unshift(sessionRecord);

          // Keep up to 20 most recent sessions per user to keep store lean
          let callerCount = 0;
          freshStore.mockInterviewSessions = freshStore.mockInterviewSessions.filter((s: any) => {
            if (s.userId !== caller.userId) return true;
            callerCount += 1;
            return callerCount <= 20;
          });

          appendSecurityLog(freshStore, {
            userId: caller.userId,
            actor: caller.email,
            eventType: 'MOCK_INTERVIEW_SESSION_STARTED',
            targetEntity: `${careerTitle} (${sessionRecord.id})`,
            statutoryBasis: 'Candidate Career Development & AI Coaching',
            status: 'CREATED',
          });
          writeStore(freshStore);
        });

        return res.status(201).json({ session: sessionRecord });
      } catch (error: any) {
        console.error('Error starting mock interview session:', error?.message || error);
        return res.status(502).json({
          error: error?.message || 'Failed to generate tailored mock interview session.',
          code: 'AI_UPSTREAM_ERROR',
        });
      }
    }
  );

  app.post(
    '/api/ai/mock-interview/evaluate',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    userAiQuotaLimiter(20, 60000),
    async (req, res) => {
      try {
        if (!ai) {
          return res.status(503).json({
            error: 'Live AI interview coaching is unavailable because GEMINI_API_KEY is not configured.',
            code: 'AI_SERVICE_UNCONFIGURED',
          });
        }

        const caller = (req as any).callerAuth;
        const body = req.body || {};
        const sessionId = sanitizeInput(body.sessionId, 80);
        const questionId = sanitizeInput(body.questionId, 80);
        const answerText = sanitizeText(body.answerText, 5000);
        const rawDuration = Number(body.responseDurationSec);
        const responseDurationSec = Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.min(3600, Math.round(rawDuration))
          : undefined;

        if (!sessionId || !questionId) {
          return res.status(400).json({ error: 'sessionId and questionId are required.' });
        }
        if (!answerText || answerText.length < 20) {
          return res.status(400).json({
            error: 'Please write at least 20 characters in your interview response for accurate coaching feedback.',
          });
        }

        const store = readStore();
        const existingSession = (store.mockInterviewSessions || []).find(
          (s: any) => s.id === sessionId
        );
        if (!existingSession) {
          return res.status(404).json({ error: 'Mock interview session not found.' });
        }
        if (existingSession.userId !== caller.userId) {
          return res.status(403).json({ error: 'Forbidden: you do not own this mock interview session.' });
        }

        const question = (existingSession.questions || []).find((q: any) => q.id === questionId);
        if (!question) {
          return res.status(404).json({ error: 'Interview question not found in this session.' });
        }

        const rawLang = sanitizeInput(body.language || existingSession.language, 10).toLowerCase();
        const languageName = rawLang === 'fr' ? 'French' : rawLang === 'pt' ? 'Portuguese' : 'English';

        const prompt = `Write all feedback fields strictly in ${languageName}.
Evaluate this candidate's mock interview response honestly and constructively.

Target Role: ${existingSession.careerTitle} (ISCO-08 ${existingSession.iscoCode || '2512'}, ${existingSession.difficulty})
Candidate Psychometric Calibration:
- Holland Code: ${existingSession.psychometricSnapshot?.hollandCode || 'IRC'}
- Dominant Big Five Trait: ${existingSession.psychometricSnapshot?.dominantTrait || 'Conscientiousness'}
- Cognitive Percentile: ${existingSession.psychometricSnapshot?.cognitivePercentile || 70}%
${existingSession.psychometricSnapshot?.emotionalPct !== undefined ? `- Emotional Competency Index: ${existingSession.psychometricSnapshot.emotionalPct}%` : ''}

Interview Question (${question.competencyCategory}, Recommended Framework: ${question.recommendedFramework}):
"${question.prompt}"
Interviewer Intent: ${question.interviewerIntent}
Target Psychometric Trait: ${question.targetPsychometricTrait}
Key Rubric Signals: ${(question.keyRubricSignals || []).join(' | ')}

Candidate Response${responseDurationSec ? ` (practiced in ${responseDurationSec}s)` : ''}:
"""
${answerText}
"""

Scoring Rules:
- Be rigorous and honest: short, vague, or generic answers without specific actions or measurable outcomes should score lower (35-65) with concrete STAR/rubric gaps. Specific, evidence-backed answers score 75-95.
- readinessBand must be one of: "Executive Ready", "Strong Contender", "Developing", "Needs Restructuring".
- starAlignment scores (0-100 integers) grade how clearly Situation, Task, Action, and Result appear.
- calibratedSampleAnswer should rewrite/upgrade their real experience into a crisp, high-impact response fitting this role.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are an executive hiring panelist and psychometric career coach. Grade candidate responses rigorously against structured interview rubrics and provide actionable upgrades grounded in their measured profile.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: { type: Type.INTEGER },
                readinessBand: { type: Type.STRING },
                starAlignment: {
                  type: Type.OBJECT,
                  properties: {
                    situation: { type: Type.INTEGER },
                    task: { type: Type.INTEGER },
                    action: { type: Type.INTEGER },
                    result: { type: Type.INTEGER },
                  },
                  required: ['situation', 'task', 'action', 'result'],
                },
                psychometricAlignmentNote: { type: Type.STRING },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                refinements: { type: Type.ARRAY, items: { type: Type.STRING } },
                calibratedSampleAnswer: { type: Type.STRING },
                followUpProbe: { type: Type.STRING },
              },
              required: [
                'overallScore',
                'readinessBand',
                'starAlignment',
                'psychometricAlignmentNote',
                'strengths',
                'refinements',
                'calibratedSampleAnswer',
                'followUpProbe',
              ],
            },
          },
        });

        const rawJson = response.text?.trim() || '';
        let parsed: any;
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          return res.status(502).json({
            error: 'AI evaluation returned a malformed JSON payload.',
            code: 'AI_MALFORMED_RESPONSE',
          });
        }

        const clampScore = (v: any) => Math.min(100, Math.max(0, Math.round(Number(v) || 0)));
        const overallScore = clampScore(parsed?.overallScore);
        const allowedBands = new Set([
          'Executive Ready',
          'Strong Contender',
          'Developing',
          'Needs Restructuring',
        ]);
        const readinessBand = allowedBands.has(parsed?.readinessBand)
          ? parsed.readinessBand
          : overallScore >= 85
            ? 'Executive Ready'
            : overallScore >= 70
              ? 'Strong Contender'
              : overallScore >= 50
                ? 'Developing'
                : 'Needs Restructuring';

        const evaluation = {
          questionId,
          answerText,
          responseDurationSec,
          overallScore,
          readinessBand,
          starAlignment: {
            situation: clampScore(parsed?.starAlignment?.situation),
            task: clampScore(parsed?.starAlignment?.task),
            action: clampScore(parsed?.starAlignment?.action),
            result: clampScore(parsed?.starAlignment?.result),
          },
          psychometricAlignmentNote: sanitizeText(parsed?.psychometricAlignmentNote, 500),
          strengths: Array.isArray(parsed?.strengths)
            ? parsed.strengths.slice(0, 4).map((s: any) => sanitizeText(s, 220)).filter(Boolean)
            : [],
          refinements: Array.isArray(parsed?.refinements)
            ? parsed.refinements.slice(0, 4).map((s: any) => sanitizeText(s, 220)).filter(Boolean)
            : [],
          calibratedSampleAnswer: sanitizeText(parsed?.calibratedSampleAnswer, 1800),
          followUpProbe: sanitizeText(parsed?.followUpProbe, 400),
          evaluatedAt: new Date().toISOString(),
        };

        const targetSession = await storeManager.withMutation((freshStore) => {
          const found = (freshStore.mockInterviewSessions || []).find(
            (s: any) => s.id === sessionId && s.userId === caller.userId
          );
          if (!found) return null;

          if (!found.answers || typeof found.answers !== 'object') {
            found.answers = {};
          }
          found.answers[questionId] = evaluation;
          const scores = Object.values(found.answers)
            .map((a: any) => Number(a?.overallScore))
            .filter((n) => Number.isFinite(n));
          found.averageScore =
            scores.length > 0 ? Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length) : null;
          found.updatedAt = new Date().toISOString();

          writeStore(freshStore);
          return found;
        });
        if (!targetSession) {
          return res.status(404).json({ error: 'Mock interview session not found.' });
        }

        return res.json({ evaluation, session: targetSession });
      } catch (error: any) {
        console.error('Error evaluating mock interview answer:', error?.message || error);
        return res.status(502).json({
          error: error?.message || 'Failed to evaluate interview response.',
          code: 'AI_UPSTREAM_ERROR',
        });
      }
    }
  );

  app.post(
    '/api/ai/mock-interview/debrief',
    apiRateLimiter(15, 60000),
    requireAuthenticatedCaller,
    userAiQuotaLimiter(10, 60000),
    async (req, res) => {
      try {
        if (!ai) {
          return res.status(503).json({
            error: 'Live AI panel debrief is unavailable because GEMINI_API_KEY is not configured.',
            code: 'AI_SERVICE_UNCONFIGURED',
          });
        }

        const caller = (req as any).callerAuth;
        const body = req.body || {};
        const sessionId = sanitizeInput(body.sessionId, 80);
        if (!sessionId) {
          return res.status(400).json({ error: 'sessionId is required.' });
        }

        const store = readStore();
        const existingSession = (store.mockInterviewSessions || []).find(
          (s: any) => s.id === sessionId
        );
        if (!existingSession) {
          return res.status(404).json({ error: 'Mock interview session not found.' });
        }
        if (existingSession.userId !== caller.userId) {
          return res.status(403).json({ error: 'Forbidden: you do not own this mock interview session.' });
        }

        const answeredEntries = (existingSession.questions || [])
          .map((q: any) => ({ question: q, evaluation: existingSession.answers?.[q.id] }))
          .filter((item: any) => Boolean(item.evaluation));

        if (answeredEntries.length === 0) {
          return res.status(400).json({
            error: 'Submit at least one interview response before generating a hiring panel debrief.',
          });
        }

        const rawLang = sanitizeInput(body.language || existingSession.language, 10).toLowerCase();
        const languageName = rawLang === 'fr' ? 'French' : rawLang === 'pt' ? 'Portuguese' : 'English';

        const summaryTranscript = answeredEntries
          .map(
            (item: any) =>
              `Q${item.question.order} [${item.question.competencyCategory} | Score ${item.evaluation.overallScore}/100 (${item.evaluation.readinessBand})]: ${item.question.prompt}\nCandidate Answer Summary: ${item.evaluation.answerText.slice(0, 400)}\nRefinements Noted: ${(item.evaluation.refinements || []).join('; ')}`
          )
          .join('\n\n');

        const prompt = `Write all debrief text strictly in ${languageName}.
Synthesize an Executive Hiring Panel Debrief & 7-Day Interview Drill Plan for this candidate.

Target Occupation: ${existingSession.careerTitle} (${existingSession.difficulty})
Psychometric Snapshot: Holland ${existingSession.psychometricSnapshot?.hollandCode || 'IRC'}, Dominant Trait ${existingSession.psychometricSnapshot?.dominantTrait || 'Conscientiousness'}, Cognitive ${existingSession.psychometricSnapshot?.cognitivePercentile || 70}%
Questions Completed: ${answeredEntries.length} of ${(existingSession.questions || []).length}

Evaluated Responses:
${summaryTranscript}

Requirements:
- hiringVerdict must be one of: "Strong Hire Signal", "Conditional Hire Signal", "Coaching Required".
- topPsychometricEdges: 3 specific ways their measured personality/interests/cognition differentiate them in final-round interviews.
- criticalGapRisks: 2-3 clear risks observed in their responses that could stall an offer.
- sevenDayDrillPlan: exactly 3 milestones ("Days 1–2", "Days 3–5", "Days 6–7") with focusArea and concrete drillAction.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are the Chair of a Hiring Committee & Psychometric Assessment Director. Deliver a balanced, high-signal debrief and targeted 7-day preparation plan.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallReadinessScore: { type: Type.INTEGER },
                hiringVerdict: { type: Type.STRING },
                executiveSummary: { type: Type.STRING },
                topPsychometricEdges: { type: Type.ARRAY, items: { type: Type.STRING } },
                criticalGapRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
                sevenDayDrillPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      dayRange: { type: Type.STRING },
                      focusArea: { type: Type.STRING },
                      drillAction: { type: Type.STRING },
                    },
                    required: ['dayRange', 'focusArea', 'drillAction'],
                  },
                },
              },
              required: [
                'overallReadinessScore',
                'hiringVerdict',
                'executiveSummary',
                'topPsychometricEdges',
                'criticalGapRisks',
                'sevenDayDrillPlan',
              ],
            },
          },
        });

        const rawJson = response.text?.trim() || '';
        let parsed: any;
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          return res.status(502).json({
            error: 'AI panel debrief returned a malformed JSON payload.',
            code: 'AI_MALFORMED_RESPONSE',
          });
        }

        const allowedVerdicts = new Set([
          'Strong Hire Signal',
          'Conditional Hire Signal',
          'Coaching Required',
        ]);
        const overallReadinessScore = Math.min(
          100,
          Math.max(0, Math.round(Number(parsed?.overallReadinessScore) || existingSession.averageScore || 65))
        );

        const debrief = {
          overallReadinessScore,
          hiringVerdict: allowedVerdicts.has(parsed?.hiringVerdict)
            ? parsed.hiringVerdict
            : overallReadinessScore >= 80
              ? 'Strong Hire Signal'
              : overallReadinessScore >= 60
                ? 'Conditional Hire Signal'
                : 'Coaching Required',
          executiveSummary: sanitizeText(parsed?.executiveSummary, 800),
          topPsychometricEdges: Array.isArray(parsed?.topPsychometricEdges)
            ? parsed.topPsychometricEdges.slice(0, 4).map((s: any) => sanitizeText(s, 220)).filter(Boolean)
            : [],
          criticalGapRisks: Array.isArray(parsed?.criticalGapRisks)
            ? parsed.criticalGapRisks.slice(0, 4).map((s: any) => sanitizeText(s, 220)).filter(Boolean)
            : [],
          sevenDayDrillPlan: Array.isArray(parsed?.sevenDayDrillPlan)
            ? parsed.sevenDayDrillPlan.slice(0, 5).map((step: any, idx: number) => ({
                dayRange: sanitizeInput(step?.dayRange, 40) || `Day ${idx + 1}`,
                focusArea: sanitizeInput(step?.focusArea, 100) || 'Targeted Practice',
                drillAction: sanitizeText(step?.drillAction, 320),
              }))
            : [],
          generatedAt: new Date().toISOString(),
        };

        const targetSession = await storeManager.withMutation((freshStore) => {
          const found = (freshStore.mockInterviewSessions || []).find(
            (s: any) => s.id === sessionId && s.userId === caller.userId
          );
          if (!found) return null;
          found.debrief = debrief;
          found.updatedAt = new Date().toISOString();
          writeStore(freshStore);
          return found;
        });
        if (!targetSession) {
          return res.status(404).json({ error: 'Mock interview session not found.' });
        }

        return res.json({ debrief, session: targetSession });
      } catch (error: any) {
        console.error('Error generating mock interview debrief:', error?.message || error);
        return res.status(502).json({
          error: error?.message || 'Failed to generate hiring panel debrief.',
          code: 'AI_UPSTREAM_ERROR',
        });
      }
    }
  );

  // ───────────────────────────────────────────────────────────────────────────
  // VANTAGE SUCCESS BADGE GENERATION (AUTHENTICATED + SERVER-SOURCED SCORES)
  // ───────────────────────────────────────────────────────────────────────────

  async function generateBadgeCopyWithOpenAI(promptText: string): Promise<GeneratedBadgeCopy | null> {
    if (!openaiApiKey) return null;
    const openAiModel = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: openAiModel,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a psychometric credentialing writer. Return valid JSON only with keys: successTitle (string), successDescription (string, 2 concise professional sentences), socialPostCopy (string, polished social announcement without hashtags overload), competencyHighlights (array of 3 concise skill phrases). Never mention AI or artificial intelligence.',
          },
          { role: 'user', content: promptText },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`OpenAI upstream error (${res.status}): ${errText.slice(0, 180)}`);
    }

    const data: any = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') return null;
    const parsed = JSON.parse(content);
    if (!parsed?.successTitle || !parsed?.successDescription || !parsed?.socialPostCopy) {
      return null;
    }
    return {
      successTitle: sanitizeText(parsed.successTitle, 120),
      successDescription: sanitizeText(parsed.successDescription, 500),
      socialPostCopy: sanitizeText(parsed.socialPostCopy, 600),
      competencyHighlights: Array.isArray(parsed.competencyHighlights)
        ? parsed.competencyHighlights.map((x: any) => sanitizeInput(x, 70)).filter(Boolean).slice(0, 4)
        : [],
    };
  }

  app.post(
    '/api/badges/generate',
    apiRateLimiter(15, 60000),
    requireAuthenticatedCaller,
    async (req, res) => {
      try {
        const caller = (req as any).callerAuth;
        const body = req.body || {};
        const store = readStore();

        const requestedResultId = sanitizeInput(body.resultId, 80);
        const callerAssessments = store.assessmentResults.filter((r: any) => r.userId === caller.userId);
        const storedResult = requestedResultId
          ? callerAssessments.find((r: any) => r.id === requestedResultId)
          : callerAssessments[0];

        if (!storedResult) {
          return res.status(400).json({
            error: 'A completed, server-verified assessment record belonging to your account is required.',
            code: 'ASSESSMENT_RESULT_NOT_FOUND',
          });
        }

        if (!verifyAssessmentIntegrityDigest(storedResult, subkeys.resultIntegrityKey)) {
          return res.status(403).json({
            error: 'Assessment result failed server integrity verification.',
            code: 'INTEGRITY_CHECK_FAILED',
          });
        }

        const assessedCategories = Array.isArray(storedResult.assessedCategories)
          ? storedResult.assessedCategories
          : [];
        if (assessedCategories.length < 6) {
          return res.status(400).json({
            error: 'All 6 psychometric assessment modules must be completed before generating a Vantage Success Badge.',
            code: 'INCOMPLETE_ASSESSMENT_BATTERY',
          });
        }

        if (!options.badgeCopyGenerator && !ai && !openaiApiKey) {
          return res.status(503).json({
            error: 'Credential generation service requires GEMINI_API_KEY or OPENAI_API_KEY configured on the server.',
            code: 'CREDENTIAL_SERVICE_UNCONFIGURED',
          });
        }

        // Pull authoritative candidate identity & psychometric scores exclusively from server state
        const storedProfile = store.users.find((u: any) => u.id === caller.userId);
        const candidateName =
          sanitizeInput(storedProfile?.fullName, 100) ||
          (caller.isAdmin ? buildAdminProfilePayload().fullName : 'Verified Candidate');
        const country = sanitizeInput(storedProfile?.country || storedResult.country, 60) || 'Global';
        const hollandCode = sanitizeInput(storedResult.riasec?.hollandCode, 10).toUpperCase() || 'ISA';

        const bigFiveEntries = storedResult.bigFive
          ? [
              { label: 'Openness', score: storedResult.bigFive.openness?.sten ?? storedResult.bigFive.openness?.stenScore ?? 5 },
              { label: 'Conscientiousness', score: storedResult.bigFive.conscientiousness?.sten ?? storedResult.bigFive.conscientiousness?.stenScore ?? 5 },
              { label: 'Extraversion', score: storedResult.bigFive.extraversion?.sten ?? storedResult.bigFive.extraversion?.stenScore ?? 5 },
              { label: 'Agreeableness', score: storedResult.bigFive.agreeableness?.sten ?? storedResult.bigFive.agreeableness?.stenScore ?? 5 },
              { label: 'Emotional Stability', score: storedResult.bigFive.emotionalStability?.sten ?? storedResult.bigFive.emotionalStability?.stenScore ?? 5 },
            ]
          : [{ label: 'Conscientiousness', score: 8 }];
        const topTrait = bigFiveEntries.sort((a, b) => Number(b.score) - Number(a.score))[0];
        const dominantTrait = sanitizeInput(topTrait.label, 60);
        const dominantSten = Math.min(10, Math.max(1, Number(topTrait.score) || 8));

        const expressionArchetype =
          sanitizeInput(
            storedResult.harmonicForecast?.expressionArchetype || storedResult.harmonicForecast?.archetypeTitle,
            100
          ) || 'Strategic Systems Architect';
        const cognitivePercentile = Math.min(
          99,
          Math.max(1, Number(storedResult.cognitive?.overallPercentile) || 75)
        );
        const ipqScore = Math.min(
          100,
          Math.max(1, Number(storedResult.harmonicForecast?.inherentPotentialQuotient) || 78)
        );
        const emotionalPct = Math.min(
          100,
          Math.max(1, Number(storedResult.emotionalCompetencies?.overallPct) || 76)
        );

        const requestedCareer = sanitizeInput(body.topCareerTitle, 100);
        const validCareerTitles = new Set(
          [...OCCUPATIONAL_DATABASE, ...(store.occupations || [])].map((o: any) => String(o.title || '').toLowerCase())
        );
        const topCareerTitle =
          requestedCareer && validCareerTitles.has(requestedCareer.toLowerCase()) ? requestedCareer : '';

        const rawLang = sanitizeInput(body.language, 10).toLowerCase();
        const language: 'en' | 'fr' | 'pt' = rawLang === 'fr' ? 'fr' : rawLang === 'pt' ? 'pt' : 'en';
        const languageName = language === 'fr' ? 'French' : language === 'pt' ? 'Portuguese' : 'English';

        const verificationId = `VTG-BADGE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const issuedAt = new Date().toISOString();
        const originBase = resolveSafeVerificationOrigin(body.origin, req);
        const verificationUrl = `${originBase}/?verify=${encodeURIComponent(verificationId)}`;

        let badgeCopy: GeneratedBadgeCopy | null = null;
        const enginesUsed: string[] = [];

        if (options.badgeCopyGenerator) {
          badgeCopy = await options.badgeCopyGenerator({
            candidateName,
            hollandCode,
            cognitivePercentile,
            ipqScore,
            language,
          });
          enginesUsed.push('server');
        } else {
          const credentialBrief = `Write in ${languageName}. Generate an authoritative psychometric credential badge summary for a candidate who successfully completed the full 6-module Vantage Psychometric Battery (Five-Factor Personality, Holland RIASEC Interests, General Cognitive Aptitude, Workplace Skills, Career Values, and Emotional Competencies), calibrated for modern AI-transformed industries and competitive African and global talent markets.

Candidate Summary:
- Candidate Name: ${candidateName}
- Region: ${country}
- Expression Archetype: ${expressionArchetype}
- Holland Vocational Code: ${hollandCode}
- Dominant Personality Trait: ${dominantTrait} (Sten ${dominantSten}/10)
- Cognitive Aptitude Percentile: ${cognitivePercentile}th
- Emotional Competency Index: ${emotionalPct}%
- Inherent Potential Quotient (IPQ): ${ipqScore}/100
${topCareerTitle ? `- Aligned Career Pathway: ${topCareerTitle}` : ''}

Constraints:
- Strictly write in ${languageName}.
- Never mention "Gemini" or "OpenAI" or "AI-generated" anywhere in the output. Emphasize readiness for high-growth, technology-forward African and global economies.
- successTitle: A crisp 4-7 word executive achievement title (e.g. "Verified Psychometric Excellence Credential").
- successDescription: A compelling 2-sentence professional summary suitable for employers, universities, and formal certification PDFs.
- socialPostCopy: A first-person professional LinkedIn/social announcement (2-3 sentences) highlighting the achievement without including any URL (the verification URL will be appended cleanly in the UI).
- competencyHighlights: Exactly 3 short 2-4 word verified strength phrases.`;

          if (ai) {
            try {
              const geminiRes = await ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: credentialBrief,
                config: {
                  responseMimeType: 'application/json',
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      successTitle: { type: Type.STRING },
                      successDescription: { type: Type.STRING },
                      socialPostCopy: { type: Type.STRING },
                      competencyHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['successTitle', 'successDescription', 'socialPostCopy', 'competencyHighlights'],
                  },
                },
              });
              const rawJson = geminiRes.text?.trim() || '';
              const parsed = JSON.parse(rawJson);
              if (parsed?.successTitle && parsed?.successDescription && parsed?.socialPostCopy) {
                badgeCopy = {
                  successTitle: sanitizeText(parsed.successTitle, 120),
                  successDescription: sanitizeText(parsed.successDescription, 500),
                  socialPostCopy: sanitizeText(parsed.socialPostCopy, 600),
                  competencyHighlights: Array.isArray(parsed.competencyHighlights)
                    ? parsed.competencyHighlights.map((x: any) => sanitizeInput(x, 70)).filter(Boolean).slice(0, 4)
                    : [],
                };
                enginesUsed.push('gemini');
              }
            } catch (geminiErr: any) {
              console.warn('Gemini badge generation step failed:', geminiErr?.message || geminiErr);
            }
          }

          if (openaiApiKey) {
            try {
              const openAiPrompt = badgeCopy
                ? `${credentialBrief}\n\nRefine and elevate this initial credential draft into final publication quality JSON:\n${JSON.stringify(badgeCopy)}`
                : credentialBrief;
              const openAiCopy = await generateBadgeCopyWithOpenAI(openAiPrompt);
              if (openAiCopy) {
                badgeCopy = openAiCopy;
                enginesUsed.push('openai');
              }
            } catch (openAiErr: any) {
              console.warn('OpenAI badge generation step failed:', openAiErr?.message || openAiErr);
            }
          }
        }

        if (!badgeCopy) {
          return res.status(502).json({
            error: 'Unable to synthesize Vantage Success Badge from configured upstream language services.',
            code: 'BADGE_UPSTREAM_FAILED',
          });
        }

        const badgeCore = {
          verificationId,
          userId: caller.userId || null,
          issuedAt,
          candidateName,
          country,
          hollandCode,
          expressionArchetype,
          dominantTrait,
          dominantSten,
          cognitivePercentile,
          ipqScore,
          emotionalPct,
          topCareerTitle,
          completedModulesCount: assessedCategories.length,
        };
        const digest = signBadgePayload(badgeCore, subkeys.badgeSigningKey);

        const badgeRecord = {
          ...badgeCore,
          verificationUrl,
          digest,
          ownerEmail: caller.email || null,
          language,
          successTitle: badgeCopy.successTitle,
          successDescription: badgeCopy.successDescription,
          socialPostCopy: badgeCopy.socialPostCopy,
          competencyHighlights: badgeCopy.competencyHighlights,
          enginesUsed,
        };

        await storeManager.withMutation((freshStore) => {
          freshStore.verifiedBadges.unshift(badgeRecord);
          if (freshStore.verifiedBadges.length > 500) {
            freshStore.verifiedBadges = freshStore.verifiedBadges.slice(0, 500);
          }

          appendSecurityLog(freshStore, {
            userId: caller.userId,
            actor: candidateName,
            eventType: 'VANTAGE_SUCCESS_BADGE_ISSUED',
            targetEntity: `badges/${verificationId} (${hollandCode})`,
            recordDigest: digest.slice(0, 16),
            statutoryBasis: 'Cryptographic Credential Verification',
            status: 'VERIFIED',
          });
          writeStore(freshStore);
        });
        void syncVerifiedBadgeToSupabase(badgeRecord);

        const { ownerEmail: _omitEmail, ...publicBadge } = badgeRecord;
        return res.json({ badge: publicBadge });
      } catch (error: any) {
        console.error('Error issuing Vantage Success Badge:', error?.message || error);
        return res.status(502).json({
          error: error?.message || 'Failed to issue Vantage Success Badge.',
          code: 'BADGE_GENERATION_ERROR',
        });
      }
    }
  );

  app.get('/api/badges', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
    const caller = (req as any).callerAuth;
    const store = readStore();
    const badges = caller.isAdmin
      ? store.verifiedBadges
      : store.verifiedBadges.filter(
          (b: any) =>
            (caller.userId && b.userId === caller.userId) ||
            (caller.email && b.ownerEmail && String(b.ownerEmail).toLowerCase() === caller.email.toLowerCase())
        );

    return res.json({
      badges: badges.map(({ ownerEmail: _omit, ...rest }: any) => rest),
    });
  });

  app.get('/api/badges/verify/:verificationId', apiRateLimiter(60, 60000), async (req, res) => {
    const verificationId = sanitizeInput(req.params.verificationId, 60).toUpperCase();
    if (!verificationId) {
      return res.status(400).json({ verified: false, error: 'Verification ID is required.' });
    }

    const store = readStore();
    let found = store.verifiedBadges.find(
      (b: any) => String(b.verificationId).toUpperCase() === verificationId
    );

    if (!found) {
      found = await verifyBadgeFromSupabase(verificationId, (candidate) =>
        verifyBadgeDigest(candidate, subkeys.badgeSigningKey)
      );
    }

    if (!found || !verifyBadgeDigest(found, subkeys.badgeSigningKey)) {
      return res.status(404).json({
        verified: false,
        error: 'Credential verification record was not found or failed cryptographic signature verification.',
      });
    }

    return res.json({
      verified: true,
      badge: {
        verificationId: found.verificationId,
        verificationUrl: found.verificationUrl,
        digest: found.digest,
        issuedAt: found.issuedAt,
        language: found.language,
        candidateName: found.candidateName,
        country: found.country,
        hollandCode: found.hollandCode,
        expressionArchetype: found.expressionArchetype,
        dominantTrait: found.dominantTrait,
        dominantSten: found.dominantSten,
        cognitivePercentile: found.cognitivePercentile,
        ipqScore: found.ipqScore,
        emotionalPct: found.emotionalPct,
        topCareerTitle: found.topCareerTitle,
        completedModulesCount: found.completedModulesCount,
        successTitle: found.successTitle,
        successDescription: found.successDescription,
        socialPostCopy: found.socialPostCopy,
        competencyHighlights: found.competencyHighlights,
      },
    });
  });

  // Mount Stripe & Visa Developer Sandbox Routers
  app.use(
    '/api/stripe',
    createStripeRouter({
      apiRateLimiter,
      requireAuthenticatedCaller,
      readStore,
      writeStore,
      withMutation: (fn) => storeManager.withMutation(fn),
      hasVerifiedOrgAdminAccess,
      currencyRates: CURRENCY_RATES,
      onPayoutLedgerChanged: (entry) => {
        void syncStripePayoutToSupabase(entry);
      },
      executeRequest: options.stripeExecuteRequest,
      appendSecurityLog,
      sanitizeInput,
    })
  );

  app.use(
    '/api/visa',
    createVisaRouter({
      apiRateLimiter,
      requireAuthenticatedCaller,
      readStore,
      writeStore,
      withMutation: (fn) => storeManager.withMutation(fn),
      hasVerifiedOrgAdminAccess,
      executeRequest: options.visaExecuteRequest,
      appendSecurityLog,
      sanitizeInput,
      onVisaTxRecorded: (tx) => {
        void syncVisaTransactionToSupabase(tx);
      },
      onVisaRotationUpdated: (state) => {
        void syncVisaRotationToSupabase(state);
      },
    })
  );

  // Dynamic Search Engine Crawler Directives (/robots.txt) & Sitemap
  app.get('/robots.txt', (req, res) => {
    const origin = getRequestOrigin(req);
    res.type('text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /admin',
        'Disallow: /settings',
        'Disallow: /profile/edit',
        'Disallow: /assessments/session',
        'Disallow: /security-audit',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = getRequestOrigin(req);
    const lastmod = new Date().toISOString().split('T')[0];
    const entries = getPublicSitemapEntries();

    const urlNodes = entries
      .map((entry) => {
        const fullLoc = `${origin}${entry.path}`;
        const escapedLoc = escapeHtmlAttr(fullLoc);
        return [
          '  <url>',
          `    <loc>${escapedLoc}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          `    <changefreq>${entry.changefreq}</changefreq>`,
          `    <priority>${entry.priority.toFixed(2)}</priority>`,
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapedLoc}" />`,
          `    <xhtml:link rel="alternate" hreflang="en" href="${escapedLoc}" />`,
          `    <xhtml:link rel="alternate" hreflang="fr" href="${escapedLoc}" />`,
          `    <xhtml:link rel="alternate" hreflang="pt" href="${escapedLoc}" />`,
          '  </url>',
        ].join('\n');
      })
      .join('\n');

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      urlNodes,
      '</urlset>',
    ].join('\n');

    res.type('application/xml; charset=utf-8');
    res.send(xml);
  });

  // Canonical Redirect Middleware for Legacy/Shortcut URLs (301 Permanent Redirects)
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/assets/') ||
      req.path.startsWith('/@') ||
      req.path.startsWith('/src/') ||
      req.path.startsWith('/node_modules/') ||
      isStaticAssetRequest(req.path) ||
      req.path === '/robots.txt' ||
      req.path === '/sitemap.xml'
    ) {
      return next();
    }

    const queryStr = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    const parsed = parseLocationToRoute(req.path, queryStr);
    if (parsed.wasRedirectAlias && parsed.canonicalPath !== req.path) {
      const incomingParams = new URLSearchParams(queryStr);
      const inviteToken = incomingParams.get('invite');
      const redirectTarget = inviteToken
        ? `${parsed.canonicalPath}?invite=${encodeURIComponent(inviteToken)}`
        : parsed.canonicalPath;
      return res.redirect(301, redirectTarget);
    }
    return next();
  });

  return { app, storeManager, subkeys };
}

export async function startServer() {
  let sessionSecret: string;
  if (process.env.NODE_ENV === 'production') {
    ({ sessionSecret } = validateStartupSecrets());
  } else {
    try {
      ({ sessionSecret } = validateStartupSecrets());
    } catch {
      sessionSecret = crypto.randomBytes(32).toString('hex');
      console.warn(
        '[Startup Security Warning] SESSION_SECRET is not set; using an ephemeral in-memory development key. Configure SESSION_SECRET in Secrets before deploying to production.'
      );
    }
  }
  const { app, storeManager } = createApp({ sessionSecret });
  await storeManager.init();

  const PORT = process.env.PORT || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      if (
        req.method !== 'GET' ||
        req.path.startsWith('/api/') ||
        req.path.startsWith('/assets/') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/') ||
        isStaticAssetRequest(req.path)
      ) {
        return next();
      }

      try {
        const rawHtml = await fs.promises.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const searchStr = req.originalUrl.includes('?')
          ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
          : '';
        const injected = injectRouteSeoIntoHtml(
          transformed,
          req.path,
          searchStr,
          getRequestOrigin(req),
          (res.locals as any).cspNonce
        );
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(injected);
      } catch (err) {
        return next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req, res) => {
      const distIndex = await fs.promises.readFile(path.join(distDir, 'index.html'), 'utf-8');
      const searchStr = req.originalUrl.includes('?')
        ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
        : '';
      const injected = injectRouteSeoIntoHtml(
        distIndex,
        req.path,
        searchStr,
        getRequestOrigin(req),
        (res.locals as any).cspNonce
      );
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(injected);
    });
  }

  return app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Vantage Enterprise Platform running on http://0.0.0.0:${PORT}`);
    if (isSupabaseAdminConfigured()) {
      void verifySupabaseAdminBridge().then((bridge) => {
        console.log(
          `[Startup] Supabase Admin Bridge: configured=${bridge.configured}, reachable=${bridge.reachable}, schemaReady=${bridge.schemaReady}`
        );
      });
    }
  });
}

if (!process.env.VITEST && !process.env.VERCEL) {
  startServer().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}
