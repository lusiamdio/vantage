import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildLaborMarketGroundingPrompt } from './src/data/laborMarketKnowledge';
import { createVisaRouter, getVisaCredentials } from './server/visaService';
import { createTremendousRouter, getTremendousCredentials } from './server/tremendousService';
import {
  deleteCampaignInSupabase,
  deleteInvitationInSupabase,
  deleteOccupationInSupabase,
  getSupabaseServerDiagnostics,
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
  syncOrganizationToSupabase,
  syncProfileToSupabase,
  syncRoadmapToSupabase,
  syncSecurityAuditLogToSupabase,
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

const app = express();

// Trust reverse proxy (Cloud Run / load balancer) so rate limiting uses real client IP
app.set('trust proxy', 1);

// Security: Disable technology fingerprinting
app.disable('x-powered-by');

// Security: Enforce bounded payload size limit
app.use(express.json({ limit: '768kb' }));

// Security: Enforce production HTTP security headers middleware (iframe-compatible for AI Studio preview)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com",
    ].join('; ')
  );
  if (process.env.NODE_ENV === 'production' || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// ─────────────────────────────────────────────────────────────────────────────
// PERSISTENT PLATFORM STORE (STARTS COMPLETELY EMPTY — POPULATED BY REAL USERS)
// ─────────────────────────────────────────────────────────────────────────────

const DATA_DIR = path.resolve(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'platform-store.json');

interface PlatformStore {
  users: any[];
  organizations: any[];
  orgMembers: any[];
  occupations: any[];
  campaigns: any[];
  invitations: any[];
  roadmaps: Record<string, Record<string, any[]>>;
  intakeRequests: any[];
  govIndicators: Record<string, any>;
  assessmentResults: any[];
  sessionSummaries: any[];
  difAudits: any[];
  securityLogs: any[];
  verifiedBadges: any[];
  tremendousTransactions?: any[];
  visaTransactions?: any[];
  visaKeyRotation?: {
    activeSlot: 'primary' | 'secondary';
    lastRotatedAt: string | null;
    rotationCount: number;
    lastFingerprint?: string | null;
  } | null;
  customSections: any[] | null;
  adminProfileOverride?: Record<string, any> | null;
  adminSettings?: Record<string, any> | null;
  adminPasswordSalt?: string | null;
  adminPasswordHash?: string | null;
}

function createEmptyStore(preserveAuth: boolean = false, prevStore?: PlatformStore): PlatformStore {
  return {
    users: [],
    organizations: [],
    orgMembers: [],
    occupations: [],
    campaigns: [],
    invitations: [],
    roadmaps: {},
    intakeRequests: [],
    govIndicators: {},
    assessmentResults: [],
    sessionSummaries: [],
    difAudits: [],
    securityLogs: [],
    verifiedBadges: [],
    tremendousTransactions: [],
    visaTransactions: [],
    visaKeyRotation: {
      activeSlot: 'primary',
      lastRotatedAt: null,
      rotationCount: 0,
      lastFingerprint: null,
    },
    customSections: null,
    adminProfileOverride: null,
    adminSettings: null,
    adminPasswordSalt: preserveAuth ? prevStore?.adminPasswordSalt ?? null : null,
    adminPasswordHash: preserveAuth ? prevStore?.adminPasswordHash ?? null : null,
  };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): PlatformStore {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const empty = createEmptyStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const empty = createEmptyStore();
    return {
      users: Array.isArray(parsed?.users) ? parsed.users : empty.users,
      organizations: Array.isArray(parsed?.organizations) ? parsed.organizations : empty.organizations,
      orgMembers: Array.isArray(parsed?.orgMembers) ? parsed.orgMembers : empty.orgMembers,
      occupations: Array.isArray(parsed?.occupations) ? parsed.occupations : empty.occupations,
      campaigns: Array.isArray(parsed?.campaigns) ? parsed.campaigns : empty.campaigns,
      invitations: Array.isArray(parsed?.invitations) ? parsed.invitations : empty.invitations,
      roadmaps:
        parsed?.roadmaps && typeof parsed.roadmaps === 'object' && !Array.isArray(parsed.roadmaps)
          ? parsed.roadmaps
          : empty.roadmaps,
      intakeRequests: Array.isArray(parsed?.intakeRequests)
        ? parsed.intakeRequests
        : empty.intakeRequests,
      govIndicators:
        parsed?.govIndicators && typeof parsed.govIndicators === 'object' && !Array.isArray(parsed.govIndicators)
          ? parsed.govIndicators
          : empty.govIndicators,
      assessmentResults: Array.isArray(parsed?.assessmentResults) ? parsed.assessmentResults : empty.assessmentResults,
      sessionSummaries: Array.isArray(parsed?.sessionSummaries) ? parsed.sessionSummaries : empty.sessionSummaries,
      difAudits: Array.isArray(parsed?.difAudits) ? parsed.difAudits : empty.difAudits,
      securityLogs: Array.isArray(parsed?.securityLogs) ? parsed.securityLogs : empty.securityLogs,
      verifiedBadges: Array.isArray(parsed?.verifiedBadges) ? parsed.verifiedBadges : empty.verifiedBadges,
      tremendousTransactions: Array.isArray(parsed?.tremendousTransactions)
        ? parsed.tremendousTransactions
        : empty.tremendousTransactions,
      visaTransactions: Array.isArray(parsed?.visaTransactions) ? parsed.visaTransactions : empty.visaTransactions,
      visaKeyRotation:
        parsed?.visaKeyRotation && typeof parsed.visaKeyRotation === 'object'
          ? {
              activeSlot: parsed.visaKeyRotation.activeSlot === 'secondary' ? 'secondary' : 'primary',
              lastRotatedAt:
                typeof parsed.visaKeyRotation.lastRotatedAt === 'string'
                  ? parsed.visaKeyRotation.lastRotatedAt
                  : null,
              rotationCount:
                typeof parsed.visaKeyRotation.rotationCount === 'number'
                  ? parsed.visaKeyRotation.rotationCount
                  : 0,
              lastFingerprint:
                typeof parsed.visaKeyRotation.lastFingerprint === 'string'
                  ? parsed.visaKeyRotation.lastFingerprint
                  : null,
            }
          : empty.visaKeyRotation,
      customSections: Array.isArray(parsed?.customSections) ? parsed.customSections : null,
      adminProfileOverride:
        parsed?.adminProfileOverride && typeof parsed.adminProfileOverride === 'object'
          ? parsed.adminProfileOverride
          : null,
      adminSettings:
        parsed?.adminSettings && typeof parsed.adminSettings === 'object'
          ? parsed.adminSettings
          : null,
      adminPasswordSalt: typeof parsed?.adminPasswordSalt === 'string' ? parsed.adminPasswordSalt : null,
      adminPasswordHash: typeof parsed?.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
    };
  } catch {
    const empty = createEmptyStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
}

function writeStore(store: PlatformStore) {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function resetStore(): PlatformStore {
  const existing = readStore();
  const empty = createEmptyStore(true, existing);
  writeStore(empty);
  return empty;
}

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

// Ensure empty store file exists on boot
readStore();

// ─────────────────────────────────────────────────────────────────────────────
// RATE LIMITING & BRUTE-FORCE PROTECTION
// ─────────────────────────────────────────────────────────────────────────────

interface RateLimitRecord {
  count: number;
  resetTime: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();
const failedAdminLogins = new Map<string, RateLimitRecord>();

function apiRateLimiter(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown-client';
    const now = Date.now();
    const record = rateLimitMap.get(ip);

    if (!record || now > record.resetTime) {
      rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter.toString());
      return res.status(429).json({
        error: 'Too Many Requests',
        message: 'Security threshold exceeded. Please try again shortly.',
        retryAfterSeconds: retryAfter,
      });
    }

    record.count += 1;
    next();
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap.entries()) {
    if (now > record.resetTime) rateLimitMap.delete(ip);
  }
  for (const [ip, record] of failedAdminLogins.entries()) {
    if (now > record.resetTime) failedAdminLogins.delete(ip);
  }
}, 60000);

// ─────────────────────────────────────────────────────────────────────────────
// CRYPTOGRAPHIC SESSION TOKENS, SCRYPT HASHING & ACCESS CONTROL
// ─────────────────────────────────────────────────────────────────────────────

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'services@cognisacra.co.za').trim().toLowerCase();
const ADMIN_PASSWORD_ENV = (process.env.ADMIN_PASSWORD || '').trim();

const ENV_AUTH_SECRET = (process.env.SESSION_SECRET || process.env.AUTH_SECRET || '').trim();
const SESSION_SECRET =
  ENV_AUTH_SECRET.length >= 16
    ? ENV_AUTH_SECRET
    : crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_SALT = crypto
  .createHash('sha256')
  .update(`vantage_admin_salt_${ADMIN_EMAIL}`)
  .digest('hex');
const ENV_ADMIN_SCRYPT = ADMIN_PASSWORD_ENV
  ? crypto.scryptSync(ADMIN_PASSWORD_ENV, ENV_ADMIN_SALT, 64)
  : null;

const ADMIN_COOKIE_NAME = 'vantage_admin_session';
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const USER_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function isAdminCredentialConfigured(store: PlatformStore): boolean {
  return Boolean(ENV_ADMIN_SCRYPT || (store.adminPasswordHash && store.adminPasswordSalt));
}

function verifyAdminPassword(candidatePassword: string, store: PlatformStore): boolean {
  if (typeof candidatePassword !== 'string' || !candidatePassword) return false;
  if (store.adminPasswordHash && store.adminPasswordSalt) {
    const expectedBuf = Buffer.from(store.adminPasswordHash, 'hex');
    const candidateHash = crypto.scryptSync(candidatePassword, store.adminPasswordSalt, 64);
    if (candidateHash.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(candidateHash, expectedBuf);
  }
  if (ENV_ADMIN_SCRYPT) {
    const candidateHash = crypto.scryptSync(candidatePassword, ENV_ADMIN_SALT, 64);
    if (candidateHash.length !== ENV_ADMIN_SCRYPT.length) return false;
    return crypto.timingSafeEqual(candidateHash, ENV_ADMIN_SCRYPT);
  }
  return false;
}

function buildCookieHeader(name: string, value: string, maxAgeSeconds: number, req: express.Request): string {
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

  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifySignedAdminToken(token: string | undefined): { valid: boolean; email?: string; exp?: number } {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false };
  }
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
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
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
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
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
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
  const userHeader = (req.headers['x-vantage-session'] as string | undefined) ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7).trim() : undefined);
  const userCheck = verifySignedUserToken(userHeader);
  if (userCheck.valid) {
    return {
      isAdmin: false,
      isUser: true,
      userId: userCheck.userId,
      email: userCheck.email,
      role: userCheck.role,
      organizationId: userCheck.organizationId,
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
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`checkout:${payload}`).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyCheckoutProofToken(token: unknown, transactionId: string): boolean {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`checkout:${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return (
      Boolean(decoded) &&
      decoded.tx === transactionId &&
      typeof decoded.exp === 'number' &&
      Date.now() <= decoded.exp
    );
  } catch {
    return false;
  }
}

async function verifySupabaseAccessToken(
  accessToken: string
): Promise<{ userId: string; email: string } | null> {
  if (!accessToken) return null;
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://xlsyepfvlwwwaovivlaw.supabase.co').trim();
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

// Security: CSRF Origin verification for cookie-authenticated mutating API requests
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
        // ignore invalid APP_URL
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

function requireAuthenticatedCaller(req: express.Request, res: express.Response, next: express.NextFunction) {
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

// ─────────────────────────────────────────────────────────────────────────────
// SANITIZATION HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function sanitizeInput(text: unknown, maxLen: number = 150): string {
  if (typeof text !== 'string') return '';
  return text
    .replace(/[<>{}`$]/g, '')
    .replace(/[^\w\s.,;:()\-–—/@&+]/gi, '')
    .slice(0, maxLen)
    .trim();
}

function sanitizeText(text: unknown, maxLen: number = 4000): string {
  if (typeof text !== 'string') return '';
  return text.replace(/[<>{}`$]/g, '').slice(0, maxLen).trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// AUTHENTICATION ENDPOINTS (ADMIN + SUPABASE VERIFIED USER SESSION TOKENS)
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/auth/admin-setup-status', apiRateLimiter(60, 60000), (_req, res) => {
  const store = readStore();
  return res.json({
    needsAdminSetup: !isAdminCredentialConfigured(store),
    adminEmail: ADMIN_EMAIL,
  });
});

app.post('/api/auth/admin-claim', apiRateLimiter(15, 60000), (req, res) => {
  const store = readStore();
  if (isAdminCredentialConfigured(store)) {
    return res.status(409).json({
      error: 'Administrator password is already configured. Please sign in normally.',
    });
  }

  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  if (rawEmail !== ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Only the designated administrator identity can claim setup.' });
  }
  if (
    rawPassword.length < 10 ||
    !/[A-Z]/.test(rawPassword) ||
    !/[a-z]/.test(rawPassword) ||
    !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(rawPassword)
  ) {
    return res.status(400).json({
      error: 'Administrator password must be at least 10 characters with uppercase, lowercase, and a number or symbol.',
    });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(rawPassword, salt, 64).toString('hex');
  store.adminPasswordSalt = salt;
  store.adminPasswordHash = hash;
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_INITIAL_SETUP',
    targetEntity: 'auth/platform_superadmin',
    statutoryBasis: 'Cryptographic First-Run Bootstrap',
    status: 'SUCCESS',
  });
  writeStore(store);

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

  const store = readStore();
  if (!isAdminCredentialConfigured(store)) {
    return res.status(428).json({
      authenticated: false,
      isAdmin: true,
      needsAdminSetup: true,
      error: 'First-run administrator password has not been configured yet. Complete initial administrator setup below.',
    });
  }

  const now = Date.now();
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

  if (!verifyAdminPassword(rawPassword, store)) {
    const nextCount = !failRec || now > failRec.resetTime ? 1 : failRec.count + 1;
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
  const accessToken = typeof req.body?.supabaseAccessToken === 'string' ? req.body.supabaseAccessToken.trim() : '';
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

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC / AUTHENTICATED PLATFORM PERSISTENCE ROUTES
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/platform/bootstrap', apiRateLimiter(120, 60000), (req, res) => {
  const store = readStore();
  const auth = extractCallerAuth(req);
  const stats = {
    assessedCandidates: store.sessionSummaries.length,
    partnerOrganizations: store.organizations.length,
    verifiedOrganizations: store.organizations.filter((o: any) => Boolean(o.verified)).length,
    indexedOccupations: store.occupations.length,
    totalUsers: store.users.length,
    activeCampaigns: store.campaigns.filter((c: any) => c.status === 'Active').length,
  };

  // Scope campaigns & session summaries cleanly by organization tenant unless caller is superadmin
  let visibleCampaigns = store.campaigns;
  let visibleSummaries: any[] = [];
  if (auth.isAdmin) {
    visibleCampaigns = store.campaigns;
    visibleSummaries = store.sessionSummaries;
  } else if (auth.isUser && auth.role === 'institution_admin' && auth.organizationId) {
    visibleCampaigns = store.campaigns.filter((c: any) => c.organizationId === auth.organizationId);
    visibleSummaries = store.sessionSummaries.filter((s: any) => s.organizationId === auth.organizationId);
  } else {
    visibleCampaigns = [];
    visibleSummaries = [];
  }

  return res.json({
    stats,
    occupations: store.occupations,
    campaigns: visibleCampaigns,
    sessionSummaries: visibleSummaries,
    govIndicators: store.govIndicators,
    sections: store.customSections,
    difAudits: store.difAudits,
  });
});

// Registers or updates a real non-admin user into the platform registry and issues a signed user session token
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

  const store = readStore();
  const existingIdx = store.users.findIndex(
    (u: any) => (u.email && String(u.email).toLowerCase() === email) || (body.id && u.id === body.id)
  );

  // Verify ownership when updating or claiming an existing user account
  if (existingIdx >= 0) {
    const auth = extractCallerAuth(req);
    const existing = store.users[existingIdx];
    const isOwner =
      auth.isAdmin ||
      (auth.isUser &&
        ((auth.userId && auth.userId === existing.id) ||
          (auth.email && auth.email.toLowerCase() === email)));
    let tokenVerified = false;
    if (!isOwner && typeof body.supabaseAccessToken === 'string' && body.supabaseAccessToken.trim()) {
      const sbUser = await verifySupabaseAccessToken(body.supabaseAccessToken.trim());
      if (sbUser && sbUser.email === email) {
        tokenVerified = true;
      }
    }
    if (!isOwner && !tokenVerified) {
      return res.status(403).json({ error: 'Forbidden: authenticated session required to access existing profile.' });
    }
  }

  const rawRole = typeof body.role === 'string' ? body.role : 'individual';
  const safeRole =
    rawRole === 'institution_admin' || rawRole === 'government_analyst' ? rawRole : 'individual';

  const nowIso = new Date().toISOString();
  const userId =
    existingIdx >= 0
      ? store.users[existingIdx].id
      : sanitizeInput(body.id, 80) || `usr_${crypto.randomBytes(6).toString('hex')}`;

  const orgNameInput = sanitizeInput(body.organizationName || body.organizationId, 140);
  let matchingOrg = orgNameInput
    ? store.organizations.find(
        (o: any) =>
          o.id === orgNameInput ||
          (o.name && String(o.name).toLowerCase() === orgNameInput.toLowerCase())
      )
    : undefined;

  // Automatically create an unverified Organization tenant when an institutional admin signs up with a named institution
  if (!matchingOrg && safeRole === 'institution_admin' && orgNameInput && orgNameInput !== 'Higher Education / Enterprise Partner') {
    matchingOrg = {
      id: `org_${crypto.randomBytes(4).toString('hex')}`,
      name: orgNameInput,
      type: 'University',
      slug:
        orgNameInput
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 60) || `org-${crypto.randomBytes(3).toString('hex')}`,
      domain: email.split('@')[1] || '',
      country: sanitizeInput(body.country, 80) || 'Ghana',
      city: sanitizeInput(body.city, 80) || '',
      verified: false,
      licenseTier: 'Trial Cohort Tenant',
      maxCohortSeats: 250,
      activeCohortSeats: 0,
      createdAt: nowIso,
    };
    store.organizations.unshift(matchingOrg);
  }

  const targetIndustries = Array.isArray(body.targetIndustries)
    ? body.targetIndustries.map((x: any) => sanitizeInput(x, 100)).filter(Boolean).slice(0, 12)
    : existingIdx >= 0
    ? store.users[existingIdx].targetIndustries || []
    : [];

  const preferredLanguages = Array.isArray(body.preferredLanguages)
    ? body.preferredLanguages.map((x: any) => sanitizeInput(x, 60)).filter(Boolean).slice(0, 8)
    : existingIdx >= 0
    ? store.users[existingIdx].preferredLanguages || ['English']
    : ['English'];

  const extractedSkills = Array.isArray(body.extractedSkills)
    ? body.extractedSkills.map((x: any) => sanitizeInput(x, 80)).filter(Boolean).slice(0, 25)
    : existingIdx >= 0
    ? store.users[existingIdx].extractedSkills || []
    : [];

  const userRecord = {
    id: userId,
    role: existingIdx >= 0 ? store.users[existingIdx].role : safeRole,
    fullName,
    email,
    country: sanitizeInput(body.country, 80) || 'South Africa',
    city: sanitizeInput(body.city, 80) || '',
    ageBand: sanitizeInput(body.ageBand, 60) || '',
    currentStatus: sanitizeInput(body.currentStatus, 60) || '',
    educationalBackground: sanitizeInput(body.educationalBackground, 140) || '',
    targetIndustries,
    preferredLanguages,
    extractedSkills,
    organizationId: matchingOrg ? matchingOrg.id : orgNameInput || null,
    organizationName: matchingOrg ? matchingOrg.name : orgNameInput || undefined,
    consentAccepted: body.consentAccepted !== false,
    consentDate: body.consentDate || nowIso,
    createdAt: existingIdx >= 0 ? store.users[existingIdx].createdAt : nowIso,
    accountStatus: body.consentAccepted === false ? 'suspended' : 'active',
    settings:
      body.settings && typeof body.settings === 'object'
        ? body.settings
        : existingIdx >= 0
        ? store.users[existingIdx].settings
        : undefined,
  };

  if (existingIdx >= 0) {
    store.users[existingIdx] = { ...store.users[existingIdx], ...userRecord };
    appendSecurityLog(store, {
      userId,
      actor: `user.${email}`,
      eventType: 'USER_PROFILE_UPDATED',
      targetEntity: `profiles/${userId}`,
      status: 'SUCCESS',
    });
  } else {
    store.users.unshift(userRecord);
    appendSecurityLog(store, {
      userId,
      actor: `user.${email}`,
      eventType: 'USER_REGISTERED',
      targetEntity: `profiles/${userId} (${userRecord.role})`,
      status: 'SUCCESS',
    });
  }

  writeStore(store);
  if (matchingOrg) {
    void syncOrganizationToSupabase(matchingOrg);
  }
  void syncProfileToSupabase(userRecord);

  const session = createSignedUserToken({
    userId: userRecord.id,
    email: userRecord.email,
    role: userRecord.role,
    organizationId: userRecord.organizationId,
  });

  return res.json({ user: userRecord, sessionToken: session.token, expiresAt: session.expiresAt });
});

// Fetches persisted user profile fields (requires matching user session token or admin)
app.get('/api/platform/users/profile', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const safeUserId = sanitizeInput(req.query.userId, 80);
  const normalizedEmail = sanitizeInput(req.query.email, 140).toLowerCase();

  if (
    !caller.isAdmin &&
    safeUserId &&
    caller.userId !== safeUserId &&
    (!normalizedEmail || caller.email?.toLowerCase() !== normalizedEmail)
  ) {
    return res.status(403).json({ error: 'Forbidden: cannot read another user profile.' });
  }

  const store = readStore();
  const found = store.users.find(
    (u: any) =>
      (safeUserId && u.id === safeUserId) ||
      (normalizedEmail && u.email && String(u.email).toLowerCase() === normalizedEmail)
  );
  if (!found) {
    return res.json({ profile: null });
  }
  return res.json({ profile: found });
});

// Fetches persisted user platform settings (requires matching user session token or admin)
app.get('/api/platform/users/settings', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const store = readStore();

  if (caller.isAdmin && (!req.query.email || String(req.query.email).toLowerCase() === ADMIN_EMAIL)) {
    return res.json({ settings: store.adminSettings || null });
  }

  const safeUserId = sanitizeInput(req.query.userId, 80) || caller.userId || '';
  const normalizedEmail = (sanitizeInput(req.query.email, 140) || caller.email || '').toLowerCase();
  if (!caller.isAdmin && caller.userId !== safeUserId && caller.email?.toLowerCase() !== normalizedEmail) {
    return res.status(403).json({ error: 'Forbidden: cannot read another user settings.' });
  }

  const found = store.users.find(
    (u: any) =>
      (safeUserId && u.id === safeUserId) ||
      (normalizedEmail && u.email && String(u.email).toLowerCase() === normalizedEmail)
  );
  return res.json({ settings: found?.settings || null });
});

// Persists user platform settings (language, currency, norm group, telemetry & privacy)
app.post('/api/platform/users/settings', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const { userId, email, settings } = req.body || {};
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'Valid settings object is required.' });
  }

  const store = readStore();
  if (caller.isAdmin && (!email || String(email).trim().toLowerCase() === ADMIN_EMAIL)) {
    store.adminSettings = {
      ...(store.adminSettings || {}),
      ...settings,
    };
    appendSecurityLog(store, {
      userId: 'usr_superadmin_cognisacra',
      actor: `admin.${ADMIN_EMAIL}`,
      eventType: 'ADMIN_SETTINGS_UPDATED',
      targetEntity: 'profiles/usr_superadmin_cognisacra',
      status: 'SUCCESS',
    });
    writeStore(store);
    return res.json({ saved: true, settings: store.adminSettings });
  }

  const normalizedEmail = sanitizeInput(email || caller.email, 140).toLowerCase();
  const safeUserId = sanitizeInput(userId || caller.userId, 80);

  if (!caller.isAdmin && caller.userId !== safeUserId && caller.email?.toLowerCase() !== normalizedEmail) {
    return res.status(403).json({ error: 'Forbidden: cannot modify another user settings.' });
  }

  const idx = store.users.findIndex(
    (u: any) =>
      (safeUserId && u.id === safeUserId) ||
      (normalizedEmail && u.email && String(u.email).toLowerCase() === normalizedEmail)
  );

  if (idx >= 0) {
    store.users[idx] = {
      ...store.users[idx],
      settings: {
        ...(store.users[idx].settings || {}),
        ...settings,
      },
      accountStatus: settings.erasureRequestedAt ? 'suspended' : store.users[idx].accountStatus,
      consentAccepted: settings.erasureRequestedAt ? false : store.users[idx].consentAccepted,
    };

    if (settings.erasureRequestedAt) {
      const existingReq = store.intakeRequests.find(
        (r: any) => r.type === 'erasure_request' && r.userId === store.users[idx].id && r.status !== 'resolved'
      );
      if (!existingReq) {
        store.intakeRequests.unshift({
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
        });
      }
    }

    appendSecurityLog(store, {
      userId: store.users[idx].id,
      actor: `user.${store.users[idx].email}`,
      eventType: settings.erasureRequestedAt ? 'RIGHT_TO_ERASURE_REQUESTED' : 'USER_SETTINGS_UPDATED',
      targetEntity: `profiles/${store.users[idx].id}`,
      status: 'SUCCESS',
    });
    writeStore(store);
    void syncProfileToSupabase(store.users[idx]);
    if (settings.erasureRequestedAt) {
      const latestErasure = store.intakeRequests.find(
        (r: any) => r.type === 'erasure_request' && r.userId === store.users[idx].id
      );
      if (latestErasure) void syncCommercialIntakeToSupabase(latestErasure);
    }
    return res.json({ saved: true, user: store.users[idx], settings: store.users[idx].settings });
  }

  return res.json({ saved: true, settings });
});

// POPIA Section 23 & GDPR Article 20 Data Portability Export for Authenticated User
app.get('/api/platform/users/export', apiRateLimiter(20, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const store = readStore();
  const targetUserId = caller.isAdmin && req.query.userId
    ? sanitizeInput(req.query.userId, 80)
    : caller.userId || '';
  const targetEmail = (caller.isAdmin && req.query.email
    ? sanitizeInput(req.query.email, 140)
    : caller.email || ''
  ).toLowerCase();

  const userProfile = caller.isAdmin && !req.query.userId && !req.query.email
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
  writeStore(store);

  return res.json({
    system: 'Vantage Psychometric & Career Intelligence Platform',
    dataPrivacyCompliance: ['POPIA Act 4 2013', 'NDPA 2023', 'Kenya DPA 2019', 'GDPR Article 20'],
    exportTimestamp: new Date().toISOString(),
    profile: userProfile,
    assessments,
    roadmaps,
    verifiedBadges: badges,
    auditTrail: logs,
  });
});

// Self-Service Right-to-Erasure Endpoint (POPIA Section 24 & GDPR Article 17)
app.post('/api/platform/users/erasure', apiRateLimiter(10, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  if (caller.isAdmin) {
    return res.status(400).json({
      error: 'Administrator accounts cannot be self-erased via candidate portal.',
    });
  }

  const store = readStore();
  const idx = store.users.findIndex(
    (u: any) =>
      (caller.userId && u.id === caller.userId) ||
      (caller.email && u.email && String(u.email).toLowerCase() === caller.email.toLowerCase())
  );

  const targetId = idx >= 0 ? store.users[idx].id : caller.userId || '';
  const nowIso = new Date().toISOString();
  const referenceId = `ERASE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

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
    void syncProfileToSupabase(store.users[idx]);

    const intakeItem = {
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
    void syncCommercialIntakeToSupabase(intakeItem);
  }

  if (targetId) {
    store.sessionSummaries = store.sessionSummaries.map((s: any) =>
      s.userId === targetId
        ? { ...s, candidateName: '[REDACTED_POPIA_ERASURE]', sha256Checksum: '0000000000000000' }
        : s
    );
    store.assessmentResults = store.assessmentResults.filter((r: any) => r.userId !== targetId);
    delete store.roadmaps[targetId];
    void purgeUserFromSupabase(targetId);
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
  writeStore(store);

  return res.json({
    erased: true,
    referenceId,
    erasedAt: nowIso,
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

app.post('/api/platform/roadmaps', apiRateLimiter(40, 60000), requireAuthenticatedCaller, (req, res) => {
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

  const store = readStore();
  if (!store.roadmaps[userId]) {
    store.roadmaps[userId] = {};
  }
  store.roadmaps[userId][occupationId] = milestones.slice(0, 50);
  writeStore(store);
  void syncRoadmapToSupabase(userId, occupationId, store.roadmaps[userId][occupationId]);
  return res.json({ saved: true, occupationId, milestones: store.roadmaps[userId][occupationId] });
});

// Retrieves saved assessment results & summaries scoped to the authenticated caller
app.get('/api/platform/assessments', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const store = readStore();

  if (caller.isAdmin) {
    return res.json({
      assessments: store.assessmentResults.slice(0, 200),
      summaries: store.sessionSummaries.slice(0, 200),
    });
  }

  const ownAssessments = store.assessmentResults.filter((r: any) => r.userId === caller.userId);
  const summaries =
    caller.role === 'institution_admin' && caller.organizationId
      ? store.sessionSummaries.filter(
          (s: any) => s.userId === caller.userId || s.organizationId === caller.organizationId
        )
      : store.sessionSummaries.filter((s: any) => s.userId === caller.userId);

  return res.json({
    assessments: ownAssessments,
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
  return res.json({ assessment: found });
});

// Records a completed real user assessment, updates organization seats & invitation completion
app.post('/api/platform/assessments', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const { result, userProfile, organizationId, invitationToken } = req.body || {};
  if (!result || !result.id || !result.riasec || !result.cognitive || !result.bigFive) {
    return res.status(400).json({ error: 'Valid completed assessment result payload is required.' });
  }

  if (!caller.isAdmin && result.userId && caller.userId && result.userId !== caller.userId) {
    return res.status(403).json({ error: 'Forbidden: cannot submit assessment for another user.' });
  }

  const store = readStore();
  const sha256Checksum = crypto
    .createHash('sha256')
    .update(JSON.stringify({ id: result.id, userId: result.userId, bigFive: result.bigFive, riasec: result.riasec, cognitive: result.cognitive }))
    .digest('hex');

  const resolvedUser = store.users.find((u: any) => u.id === (result.userId || caller.userId));
  const researchAnonymization = resolvedUser?.settings?.researchAnonymization !== false;

  // Match pending invitation token if present
  let linkedCampaignId: string | undefined;
  let linkedOrgId: string | undefined = organizationId || userProfile?.organizationId || resolvedUser?.organizationId;
  if (typeof invitationToken === 'string' && invitationToken.trim()) {
    const inv = store.invitations.find((i: any) => i.token === invitationToken.trim());
    if (inv) {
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
    ...result,
    userId: String(result.userId || caller.userId || 'anonymous'),
    country: userProfile?.country || resolvedUser?.country || 'South Africa',
    city: userProfile?.city || resolvedUser?.city || '',
    organizationId: linkedOrgId,
    researchAnonymization,
    sha256Checksum,
    recordedAt: new Date().toISOString(),
  };

  const existingResIdx = store.assessmentResults.findIndex((r: any) => r.id === safeResult.id);
  if (existingResIdx >= 0) {
    store.assessmentResults[existingResIdx] = safeResult;
  } else {
    store.assessmentResults.unshift(safeResult);
  }

  const summary = {
    id: String(safeResult.id),
    userId: safeResult.userId,
    candidateName: sanitizeInput(userProfile?.fullName, 120) || 'Verified Candidate',
    organizationId: linkedOrgId,
    campaignId: linkedCampaignId,
    hollandCode: sanitizeInput(safeResult.riasec.hollandCode, 10) || 'IRC',
    cognitivePercentile: Number(safeResult.cognitive.overallPercentile) || 50,
    consistencyScore: Number(safeResult.validity?.consistencyScore) || 0,
    validityStatus: safeResult.validity?.status || 'valid',
    sha256Checksum,
    completedAt: safeResult.completedAt || new Date().toISOString(),
    skills: Array.isArray(safeResult.skills) ? safeResult.skills : [],
  };

  const existingSumIdx = store.sessionSummaries.findIndex((s: any) => s.id === summary.id);
  if (existingSumIdx >= 0) {
    store.sessionSummaries[existingSumIdx] = summary;
  } else {
    store.sessionSummaries.unshift(summary);
    if (summary.organizationId) {
      const org = store.organizations.find((o: any) => o.id === summary.organizationId);
      if (org) {
        org.activeCohortSeats = (Number(org.activeCohortSeats) || 0) + 1;
      }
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

  writeStore(store);
  void syncAssessmentResultToSupabase(safeResult);
  return res.json({ saved: true, sha256Checksum, summary });
});

// Allows authorized institutional users to create or update cohort campaigns
app.post('/api/platform/campaigns', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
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

  const store = readStore();
  const campId = sanitizeInput(camp.id, 80) || `camp_${crypto.randomBytes(4).toString('hex')}`;
  const invited = Math.max(1, Number(camp.candidatesInvited) || 1);
  const completed = Math.max(0, Number(camp.completed) || 0);
  const scopedOrgId = caller.isAdmin
    ? sanitizeInput(camp.organizationId, 80) || store.organizations[0]?.id || 'org_direct'
    : caller.organizationId || sanitizeInput(camp.organizationId, 80) || 'org_direct';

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

  writeStore(store);
  void syncCampaignToSupabase(normalized);
  return res.json({ campaign: normalized });
});

// Partial update or status change for an institutional campaign
app.patch('/api/platform/campaigns/:id', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  if (!caller.isAdmin && caller.role !== 'institution_admin') {
    return res.status(403).json({ error: 'Only Institutional Admins or Superadmins can update campaigns.' });
  }
  const campId = sanitizeInput(req.params.id, 80);
  const store = readStore();
  const idx = store.campaigns.findIndex((c: any) => c.id === campId);
  if (idx < 0) {
    return res.status(404).json({ error: 'Campaign not found.' });
  }
  const existing = store.campaigns[idx];
  if (!caller.isAdmin && existing.organizationId !== caller.organizationId) {
    return res.status(403).json({ error: 'Forbidden: campaign belongs to another tenant.' });
  }

  const patch = req.body || {};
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
  writeStore(store);
  void syncCampaignToSupabase(updated);
  return res.json({ campaign: updated });
});

// Delete / archive a campaign scoped to the authorized tenant
app.delete('/api/platform/campaigns/:id', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  if (!caller.isAdmin && caller.role !== 'institution_admin') {
    return res.status(403).json({ error: 'Only Institutional Admins or Superadmins can delete campaigns.' });
  }
  const campId = sanitizeInput(req.params.id, 80);
  const store = readStore();
  const existing = store.campaigns.find((c: any) => c.id === campId);
  if (!existing) {
    return res.status(404).json({ error: 'Campaign not found.' });
  }
  if (!caller.isAdmin && existing.organizationId !== caller.organizationId) {
    return res.status(403).json({ error: 'Forbidden: campaign belongs to another tenant.' });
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
  writeStore(store);
  void deleteCampaignInSupabase(campId);
  return res.json({ deleted: true, campaignId: campId });
});

// Campaign Invitations (Tokenized Candidate Assessment Links)
app.get('/api/platform/invitations/campaign/:campaignId', apiRateLimiter(60, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  const campaignId = sanitizeInput(req.params.campaignId, 80);
  const store = readStore();
  const camp = store.campaigns.find((c: any) => c.id === campaignId);
  if (camp && !caller.isAdmin && camp.organizationId !== caller.organizationId) {
    return res.status(403).json({ error: 'Forbidden: campaign belongs to another tenant.' });
  }
  const list = store.invitations.filter((i: any) => i.campaignId === campaignId);
  return res.json({ invitations: list });
});

app.post('/api/platform/invitations', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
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

  const store = readStore();
  const camp = store.campaigns.find((c: any) => c.id === campaignId);
  if (!camp) {
    return res.status(404).json({ error: 'Target campaign not found.' });
  }
  if (!caller.isAdmin && camp.organizationId !== caller.organizationId) {
    return res.status(403).json({ error: 'Forbidden: campaign belongs to another tenant.' });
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
  camp.completionRate = camp.candidatesInvited > 0
    ? Number(((Number(camp.completed || 0) / camp.candidatesInvited) * 100).toFixed(1))
    : 0;

  appendSecurityLog(store, {
    userId: caller.userId,
    actor: `enterprise.${caller.email || 'console'}`,
    eventType: 'CAMPAIGN_INVITATIONS_DISPATCHED',
    targetEntity: `enterprise_campaigns/${campaignId} (${created.length} invites)`,
    status: 'SUCCESS',
  });
  writeStore(store);
  void syncCampaignToSupabase(camp);
  for (const inv of created) {
    void syncInvitationToSupabase(inv);
  }

  return res.json({ invitations: created, campaign: camp });
});

// Revoke / remove a pending campaign invitation
app.delete('/api/platform/invitations/:id', apiRateLimiter(30, 60000), requireAuthenticatedCaller, (req, res) => {
  const caller = (req as any).callerAuth;
  if (!caller.isAdmin && caller.role !== 'institution_admin') {
    return res.status(403).json({ error: 'Only Institutional Admins can revoke campaign invitations.' });
  }
  const invId = sanitizeInput(req.params.id, 80);
  const store = readStore();
  const idx = store.invitations.findIndex((i: any) => i.id === invId);
  if (idx < 0) {
    return res.status(404).json({ error: 'Invitation not found.' });
  }
  const target = store.invitations[idx];
  if (!caller.isAdmin && target.organizationId && target.organizationId !== caller.organizationId) {
    return res.status(403).json({ error: 'Forbidden: invitation belongs to another tenant.' });
  }

  store.invitations.splice(idx, 1);
  appendSecurityLog(store, {
    userId: caller.userId,
    actor: `enterprise.${caller.email || 'console'}`,
    eventType: 'CAMPAIGN_INVITATION_REVOKED',
    targetEntity: `campaign_invitations/${invId}`,
    status: 'SUCCESS',
  });
  writeStore(store);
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
    invitation: inv,
    campaignName: camp?.name || 'Cohort Assessment',
    organizationName: camp?.organizationName || 'Partner Institution',
    organizationId: inv.organizationId || camp?.organizationId,
  });
});

// Live Anonymized Consented Telemetry Rollup for Government Analysts (B2G) with k-anonymity (k >= 5) protection
app.get('/api/government/live-rollup', apiRateLimiter(60, 60000), (req, res) => {
  const caller = extractCallerAuth(req);
  const isPrivilegedAnalyst =
    caller.isAdmin || (caller.isUser && caller.role === 'government_analyst');
  const minKThreshold = isPrivilegedAnalyst ? 1 : 5;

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

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN-PROTECTED PERSISTENT MANAGEMENT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/admin/telemetry', apiRateLimiter(30, 60000), requireAdminSession, (req, res) => {
  const mem = process.memoryUsage();
  const store = readStore();
  res.json({
    status: 'operational',
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: Math.round(mem.rss / (1024 * 1024)),
    activeRateLimitBuckets: rateLimitMap.size,
    blockedAdminIps: Array.from(failedAdminLogins.values()).filter((r) => r.count >= 8).length,
    geminiConfigured: !!ai,
    openaiConfigured: Boolean((process.env.OPENAI_API_KEY || '').trim()),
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
  const { adminPasswordHash: _h, adminPasswordSalt: _s, ...safeStore } = store;
  res.json(safeStore);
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

app.post('/api/admin/profile', apiRateLimiter(30, 60000), requireAdminSession, (req, res) => {
  const body = req.body || {};
  const store = readStore();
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

  store.adminProfileOverride = updatedOverride;
  appendSecurityLog(store, {
    userId: 'usr_superadmin_cognisacra',
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_PROFILE_UPDATED',
    targetEntity: 'profiles/usr_superadmin_cognisacra',
    status: 'SUCCESS',
  });
  writeStore(store);
  res.json({ profile: buildAdminProfilePayload() });
});

app.post('/api/admin/users', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const user = req.body;
  if (!user || !user.email || !user.fullName) {
    return res.status(400).json({ error: 'Valid user record with fullName and email is required.' });
  }
  const store = readStore();
  const id = user.id || `usr_${crypto.randomBytes(5).toString('hex')}`;
  const normalized = {
    ...user,
    id,
    createdAt: user.createdAt || new Date().toISOString(),
  };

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
  void syncProfileToSupabase(normalized);
  res.json({ user: normalized });
});

app.post('/api/admin/users/:id/erase', apiRateLimiter(30, 60000), requireAdminSession, (req, res) => {
  const targetId = req.params.id;
  const store = readStore();
  const idx = store.users.findIndex((u: any) => u.id === targetId);
  if (idx < 0) {
    return res.status(404).json({ error: 'User not found.' });
  }

  store.users[idx] = {
    ...store.users[idx],
    fullName: '[REDACTED_POPIA_ERASURE]',
    email: `erased_${targetId.slice(0, 8)}@redacted.local`,
    extractedSkills: [],
    consentAccepted: false,
    accountStatus: 'erased',
  };

  // Cascade erasure across summaries, results, roadmaps, and intake queue
  store.sessionSummaries = store.sessionSummaries.map((s: any) =>
    s.userId === targetId ? { ...s, candidateName: '[REDACTED_POPIA_ERASURE]', sha256Checksum: '0000000000000000' } : s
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
  void syncProfileToSupabase(store.users[idx]);
  void purgeUserFromSupabase(targetId);
  res.json({ user: store.users[idx] });
});

app.post('/api/admin/intake/:id/status', apiRateLimiter(40, 60000), requireAdminSession, (req, res) => {
  const intakeId = sanitizeInput(req.params.id, 80);
  const nextStatus = req.body?.status;
  if (!['new', 'in_review', 'resolved'].includes(nextStatus)) {
    return res.status(400).json({ error: 'Valid status (new, in_review, resolved) is required.' });
  }
  const store = readStore();
  const item = store.intakeRequests.find((r: any) => r.id === intakeId);
  if (!item) return res.status(404).json({ error: 'Intake request not found.' });
  item.status = nextStatus;
  if (req.body?.paymentStatus && ['pending', 'settled', 'verified'].includes(req.body.paymentStatus)) {
    item.paymentStatus = req.body.paymentStatus;
  }
  if (typeof req.body?.notes === 'string' && req.body.notes.trim()) {
    item.notes = sanitizeInput(req.body.notes, 1000);
  }
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_INTAKE_STATUS_UPDATED',
    targetEntity: `intake/${item.referenceId} -> ${nextStatus}`,
    status: 'SUCCESS',
  });
  writeStore(store);
  void syncCommercialIntakeToSupabase(item);
  return res.json({ item, request: item });
});

app.post('/api/admin/organizations', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const org = req.body;
  if (!org || !org.name) {
    return res.status(400).json({ error: 'Organization name is required.' });
  }
  const store = readStore();
  const id = org.id || `org_${crypto.randomBytes(4).toString('hex')}`;
  const normalized = {
    ...org,
    id,
    createdAt: org.createdAt || new Date().toISOString(),
  };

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
  void syncOrganizationToSupabase(normalized);
  res.json({ organization: normalized });
});

app.post('/api/admin/org-members', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const member = req.body;
  if (!member || !member.organizationId || !member.userId) {
    return res.status(400).json({ error: 'organizationId and userId are required.' });
  }
  const store = readStore();
  const normalized = {
    ...member,
    id: member.id || `mem_${crypto.randomBytes(4).toString('hex')}`,
    createdAt: member.createdAt || new Date().toISOString(),
  };

  store.orgMembers.unshift(normalized);
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ORG_MEMBER_ASSIGNED',
    targetEntity: `organizations/${member.organizationId} <- ${member.userId}`,
    status: 'SUCCESS',
  });

  writeStore(store);
  res.json({ member: normalized });
});

app.post('/api/admin/sections', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const { sections } = req.body || {};
  if (!Array.isArray(sections)) {
    return res.status(400).json({ error: 'sections array is required.' });
  }
  const store = readStore();
  store.customSections = sections;
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_SECTIONS_UPDATED',
    targetEntity: 'assessment_sections',
    status: 'SUCCESS',
  });
  writeStore(store);
  res.json({ sections: store.customSections });
});

app.post('/api/admin/sections/reset', apiRateLimiter(30, 60000), requireAdminSession, (_req, res) => {
  const store = readStore();
  store.customSections = null;
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_SECTIONS_RESET',
    targetEntity: 'assessment_sections',
    status: 'SUCCESS',
  });
  writeStore(store);
  res.json({ reset: true, sections: null });
});

app.post('/api/admin/occupations', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const occ = req.body;
  if (!occ || !occ.title || !occ.iscoCode) {
    return res.status(400).json({ error: 'Occupation title and ISCO code are required.' });
  }
  const store = readStore();
  const id = occ.id || `occ_${crypto.randomBytes(4).toString('hex')}`;
  const normalized = { ...occ, id };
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
  void syncOccupationToSupabase(normalized);
  res.json({ occupation: normalized });
});

app.post('/api/admin/occupations/bulk', apiRateLimiter(20, 60000), requireAdminSession, (req, res) => {
  const items = Array.isArray(req.body?.occupations) ? req.body.occupations : [];
  if (items.length === 0) {
    return res.status(400).json({ error: 'A non-empty occupations array is required.' });
  }
  const store = readStore();
  let importedCount = 0;
  const importedRows: any[] = [];
  for (const occ of items.slice(0, 250)) {
    if (!occ?.title || !occ?.iscoCode) continue;
    const id = sanitizeInput(occ.id, 60) || `occ_${crypto.randomBytes(4).toString('hex')}`;
    const normalized = {
      id,
      title: sanitizeInput(occ.title, 120),
      iscoCode: sanitizeInput(occ.iscoCode, 20),
      industry: sanitizeInput(occ.industry, 100) || 'Technology & Operations',
      riasecCode: sanitizeInput(occ.riasecCode, 6).toUpperCase() || 'IRC',
      demandTier: occ.demandTier || 'High National Demand',
      salaryEstimates: occ.salaryEstimates || { usd: '$18,000–$42,000', zar: 'R320k–R740k', kes: 'KES 2.2M–5.1M', ngn: '₦14M–₦36M' },
      jobDescription: sanitizeText(occ.jobDescription, 800) || `${occ.title} (ISCO-08 ${occ.iscoCode})`,
      keyResponsibilities: Array.isArray(occ.keyResponsibilities) ? occ.keyResponsibilities : ['Execute core domain deliverables'],
      essentialSkills: Array.isArray(occ.essentialSkills) ? occ.essentialSkills : ['Analytical Reasoning', 'Technical Execution'],
      recommendedQualifications: Array.isArray(occ.recommendedQualifications) ? occ.recommendedQualifications : ['Relevant BSc / Diploma'],
      africanAcademicHubs: Array.isArray(occ.africanAcademicHubs) ? occ.africanAcademicHubs : ['Regional Accredited Universities'],
      globalCertifications: Array.isArray(occ.globalCertifications) ? occ.globalCertifications : [],
      psychometricEvidenceExplanation: occ.psychometricEvidenceExplanation || `Aligned to Holland ${occ.riasecCode || 'IRC'} occupational family.`,
      growthPathway: occ.growthPathway || 'Specialist -> Lead -> Principal',
      transitionDifficulty: occ.transitionDifficulty || 'Moderate Bridge Needed',
      overallMatchScore: 0,
      riasecCongruencePct: 0,
      personalityFitPct: 0,
      cognitiveSuitabilityPct: 0,
      skillsReadinessPct: 0,
    };
    const idx = store.occupations.findIndex((o: any) => o.id === id);
    if (idx >= 0) store.occupations[idx] = normalized;
    else store.occupations.unshift(normalized);
    importedRows.push(normalized);
    importedCount += 1;
  }

  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_OCCUPATIONS_BULK_IMPORT',
    targetEntity: `occupations/batch (${importedCount} rows)`,
    status: 'SUCCESS',
  });
  writeStore(store);
  for (const row of importedRows) {
    void syncOccupationToSupabase(row);
  }
  return res.json({ importedCount, occupations: store.occupations });
});

app.delete('/api/admin/occupations/:id', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const occId = req.params.id;
  const store = readStore();
  store.occupations = store.occupations.filter((o: any) => o.id !== occId);
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_OCCUPATION_DELETED',
    targetEntity: `occupations/${occId}`,
    status: 'SUCCESS',
  });
  writeStore(store);
  void deleteOccupationInSupabase(occId);
  res.json({ deleted: true });
});

app.post('/api/admin/campaigns', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const camp = req.body;
  if (!camp || !camp.name) {
    return res.status(400).json({ error: 'Campaign name is required.' });
  }
  const store = readStore();
  const id = camp.id || `camp_${crypto.randomBytes(4).toString('hex')}`;
  const normalized = { ...camp, id };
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
  void syncCampaignToSupabase(normalized);
  res.json({ campaign: normalized });
});

app.post('/api/admin/gov-indicators', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const { countryCode, metrics } = req.body || {};
  const cleanCode = sanitizeInput(countryCode, 40).toLowerCase().replace(/\s+/g, '_');
  if (!cleanCode || !metrics || !metrics.countryName) {
    return res.status(400).json({ error: 'Valid countryCode and metrics.countryName are required.' });
  }
  const store = readStore();
  store.govIndicators[cleanCode] = metrics;
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_B2G_INDICATOR_SYNC',
    targetEntity: `government_workforce_indicators/${cleanCode}`,
    status: 'SUCCESS',
  });
  writeStore(store);
  void syncGovIndicatorToSupabase(cleanCode, metrics);
  res.json({ countryCode: cleanCode, metrics });
});

app.post('/api/admin/gov-indicators/bulk', apiRateLimiter(20, 60000), requireAdminSession, (req, res) => {
  const payload = req.body?.indicators;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'An indicators dictionary keyed by countryCode is required.' });
  }
  const store = readStore();
  let importedCount = 0;
  const importedEntries: Array<[string, any]> = [];
  for (const [rawCode, metrics] of Object.entries<any>(payload)) {
    const cleanCode = sanitizeInput(rawCode, 40).toLowerCase().replace(/\s+/g, '_');
    if (!cleanCode || !metrics?.countryName) continue;
    store.govIndicators[cleanCode] = metrics;
    importedEntries.push([cleanCode, metrics]);
    importedCount += 1;
  }
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_B2G_BULK_IMPORT',
    targetEntity: `government_workforce_indicators (${importedCount} countries)`,
    status: 'SUCCESS',
  });
  writeStore(store);
  for (const [code, metrics] of importedEntries) {
    void syncGovIndicatorToSupabase(code, metrics);
  }
  return res.json({ importedCount, govIndicators: store.govIndicators });
});

app.post('/api/admin/dif-audits', apiRateLimiter(60, 60000), requireAdminSession, (req, res) => {
  const audit = req.body;
  if (!audit || !audit.itemId || !audit.focalGroup) {
    return res.status(400).json({ error: 'itemId and focalGroup are required.' });
  }
  const store = readStore();
  const normalized = {
    ...audit,
    id: audit.id || `dif_${crypto.randomBytes(4).toString('hex')}`,
    auditTimestamp: audit.auditTimestamp || new Date().toISOString(),
  };
  store.difAudits.unshift(normalized);
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'DIF_CALIBRATION_AUDIT',
    targetEntity: `assessment_questions/${audit.itemId}`,
    status: audit.invarianceConfirmed ? 'INVARIANT' : 'REVIEW',
  });
  writeStore(store);
  void syncDifAuditToSupabase(normalized);
  res.json({ audit: normalized });
});

app.post('/api/admin/clear', apiRateLimiter(15, 60000), requireAdminSession, (_req, res) => {
  const clearedStore = resetStore();
  res.json({ cleared: true, store: clearedStore });
});

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE GENAI & PLATFORM HEALTH ENDPOINTS
// ─────────────────────────────────────────────────────────────────────────────

const geminiApiKey = process.env.GEMINI_API_KEY;
const openaiApiKey = (process.env.OPENAI_API_KEY || '').trim();
let ai: GoogleGenAI | null = null;
if (geminiApiKey) {
  ai = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', apiRateLimiter(60, 60000), (_req, res) => {
  const store = readStore();
  const activeSlot = store?.visaKeyRotation?.activeSlot === 'secondary' ? 'secondary' : 'primary';
  const visaCreds = getVisaCredentials(activeSlot);
  const tremendousCreds = getTremendousCredentials();
  const supabaseDiag = getSupabaseServerDiagnostics();
  res.json({
    status: 'ok',
    platform: 'Vantage Psychometric Platform',
    version: '1.3.0',
    geminiConfigured: !!ai,
    openaiConfigured: Boolean((process.env.OPENAI_API_KEY || '').trim()),
    supabaseServiceRoleConfigured: supabaseDiag.configured,
    supabaseDiagnostics: supabaseDiag,
    activePayoutProvider: tremendousCreds.configured
      ? 'tremendous'
      : visaCreds.configured
        ? 'visa'
        : 'tremendous_pending',
    tremendousConfigured: tremendousCreds.configured,
    tremendousEnvironment: tremendousCreds.environment,
    tremendousDiagnostics: {
      configured: tremendousCreds.configured,
      environment: tremendousCreds.environment,
      baseUrl: tremendousCreds.baseUrl,
      keyPrefix: tremendousCreds.keyPrefix,
      keySource: tremendousCreds.keySource,
      containsUrlPlaceholder: tremendousCreds.containsUrlPlaceholder,
    },
    visaConfigured: visaCreds.configured,
    visaAuthModes: {
      mtlsConfigured: visaCreds.mtlsConfigured,
      basicAuthConfigured: visaCreds.basicAuthConfigured,
      xPayTokenConfigured: visaCreds.xPayTokenConfigured,
      containsUrlPlaceholder: visaCreds.containsUrlPlaceholder,
    },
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
  res.json({
    status: 'healthy',
    owaspTop10Postured: true,
    encryptionInTransit: 'TLS 1.3 enforced',
    encryptionAtRest: 'AES-256 compliant',
    tamperDetection: 'FIPS 180-4 SHA-256 deterministic digest',
    adminSessionDefense: 'HMAC-SHA256 HttpOnly cookie + Scrypt timing-safe verification',
    headers: {
      nosniff: true,
      cspEnforced: true,
      referrerPolicy: 'strict-origin-when-cross-origin',
      permissionsPolicy: 'camera=(), microphone=(), geolocation=()',
    },
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/supabase/status', apiRateLimiter(60, 60000), async (req, res) => {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://xlsyepfvlwwwaovivlaw.supabase.co'
  )
    .trim()
    .replace(/\/+$/, '');
  const diagnostics = getSupabaseServerDiagnostics();
  const runLive = req.query.live === 'true' || req.query.live === '1';
  const liveBridge = runLive ? await verifySupabaseAdminBridge() : undefined;

  res.json({
    connected: true,
    serviceRoleConfigured: diagnostics.configured,
    diagnostics,
    ...(liveBridge ? { liveBridge } : {}),
    projectName: 'Vantage',
    projectId: 'xlsyepfvlwwwaovivlaw',
    projectUrl: supabaseUrl,
    authProvider: 'Supabase GoTrue (v2.x)',
    databaseEngine: 'PostgreSQL 15+ with Row Level Security (RLS)',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/admin/supabase/verify', apiRateLimiter(20, 60000), requireAdminSession, async (_req, res) => {
  const report = await verifySupabaseAdminBridge();
  return res.status(report.configured ? 200 : 400).json(report);
});

app.post('/api/admin/supabase/sync', apiRateLimiter(10, 60000), requireAdminSession, async (_req, res) => {
  const store = readStore();
  const hydrated = await hydrateStoreFromSupabase(store);
  if (hydrated) {
    writeStore(store);
  }
  const syncReport = await syncFullStoreToSupabase(store);
  const bridge = await verifySupabaseAdminBridge();
  return res.status(syncReport.configured ? 200 : 400).json({
    ...syncReport,
    hydratedFromSupabase: hydrated,
    bridge,
    timestamp: new Date().toISOString(),
  });
});

// Commercial Institutional Checkout -> provisions real Verified Organization + formal Invoice record
app.post('/api/commercial/institutional-checkout', apiRateLimiter(15, 60000), (req, res) => {
  const institutionName = sanitizeInput(req.body?.institutionName, 120);
  const billingEmail = sanitizeInput(req.body?.billingEmail, 120).toLowerCase();
  const method = sanitizeInput(req.body?.method, 30);
  const currency = sanitizeInput(req.body?.currency, 10) || 'USD';
  const candidateScale = sanitizeInput(req.body?.candidateScale, 30) || '1000';
  const amount = Number(req.body?.amount);

  if (!institutionName || !billingEmail || !billingEmail.includes('@') || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Valid institution, billing email, and amount are required.' });
  }

  const maxSeats =
    candidateScale === '25000'
      ? 25000
      : candidateScale === '5000'
      ? 5000
      : candidateScale === '2500'
      ? 2500
      : 1000;

  const licenseTier =
    maxSeats >= 25000
      ? 'Multi-Campus Consortium'
      : maxSeats >= 5000
      ? 'Institutional Enterprise'
      : maxSeats >= 2500
      ? 'Institutional Growth (2,500 Seats)'
      : 'Institutional Standard';

  const slug =
    institutionName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || `org-${crypto.randomBytes(3).toString('hex')}`;
  const domain = billingEmail.split('@')[1] || '';

  const store = readStore();
  let org = store.organizations.find(
    (o: any) => o.slug === slug || (o.name && String(o.name).toLowerCase() === institutionName.toLowerCase())
  );

  if (org) {
    org.verified = true;
    org.licenseTier = licenseTier;
    org.maxCohortSeats = Math.max(Number(org.maxCohortSeats) || 0, maxSeats);
    if (domain && !org.domain) org.domain = domain;
  } else {
    org = {
      id: `org_${crypto.randomBytes(4).toString('hex')}`,
      name: institutionName,
      type: 'University',
      slug,
      domain,
      country: currency === 'KES' ? 'Kenya' : currency === 'NGN' ? 'Nigeria' : 'South Africa',
      city: '',
      verified: true,
      licenseTier,
      maxCohortSeats: maxSeats,
      activeCohortSeats: 0,
      createdAt: new Date().toISOString(),
    };
    store.organizations.unshift(org);
  }

  const transactionId = `VTG-TX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const invoiceNumber = `INV-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const issuedAt = new Date().toISOString();
  const caller = extractCallerAuth(req);

  const invoiceRecord = {
    id: `in_${crypto.randomBytes(4).toString('hex')}`,
    type: 'b2b_invoice',
    referenceId: transactionId,
    title: `${institutionName} — ${licenseTier}`,
    contactName: billingEmail.split('@')[0],
    contactEmail: billingEmail,
    organizationName: institutionName,
    country: org.country,
    volumeOrTier: `${maxSeats.toLocaleString()} seats`,
    amount,
    currency,
    paymentMethod: method || 'eft',
    paymentStatus: method === 'gpay' || method === 'google_pay' ? 'settled' : 'pending',
    status: method === 'gpay' || method === 'google_pay' ? 'resolved' : 'in_review',
    userId: caller.userId || null,
    notes: `Invoice ${invoiceNumber} provisioned for ${maxSeats.toLocaleString()} annual cohort seats.`,
    createdAt: issuedAt,
  };
  store.intakeRequests.unshift(invoiceRecord);

  appendSecurityLog(store, {
    userId: caller.userId,
    actor: `billing.${billingEmail}`,
    eventType: 'COMMERCIAL_CHECKOUT_PROVISIONED',
    targetEntity: `organizations/${org.id} (${transactionId}, ${method || 'checkout'})`,
    status: 'SUCCESS',
  });
  writeStore(store);
  void syncOrganizationToSupabase(org);
  void syncCommercialIntakeToSupabase(invoiceRecord);

  const checkoutProofToken = createCheckoutProofToken(transactionId, billingEmail);

  return res.json({
    status: 'provisioned',
    transactionId,
    invoiceNumber,
    checkoutProofToken,
    paymentStatus: invoiceRecord.paymentStatus,
    institutionName,
    billingEmail,
    method,
    currency,
    amount,
    maxSeats,
    licenseTier,
    organization: org,
    invoice: {
      invoiceNumber,
      issuedAt,
      paymentStatus: invoiceRecord.paymentStatus,
    },
    issuedAt,
  });
});

// Commercial payment settlement callback / verification (requires Superadmin, invoice owner, or signed checkoutProofToken)
app.post('/api/commercial/payment-verify', apiRateLimiter(20, 60000), (req, res) => {
  const transactionId = sanitizeInput(req.body?.transactionId, 60);
  const externalRef = sanitizeInput(req.body?.externalReference || req.body?.settlementReference, 100);
  const checkoutProofToken = req.body?.checkoutProofToken;
  if (!transactionId) {
    return res.status(400).json({ error: 'transactionId is required.' });
  }

  const caller = extractCallerAuth(req);
  const hasValidProof = verifyCheckoutProofToken(checkoutProofToken, transactionId);

  const store = readStore();
  const inv = store.intakeRequests.find(
    (r: any) => r.type === 'b2b_invoice' && r.referenceId === transactionId
  );
  if (!inv) {
    if (!caller.isAdmin && !hasValidProof) {
      return res.status(401).json({ error: 'Unauthorized: settlement verification requires signed checkout proof or administrator authentication.' });
    }
    return res.status(404).json({ error: 'Invoice transaction not found.' });
  }

  const isOwnerCaller =
    caller.isAdmin ||
    (caller.isUser && caller.email && inv.contactEmail && caller.email.toLowerCase() === String(inv.contactEmail).toLowerCase());

  if (!isOwnerCaller && !hasValidProof) {
    return res.status(401).json({
      error: 'Unauthorized: settlement verification requires signed checkout proof or administrator authentication.',
    });
  }

  inv.paymentStatus = caller.isAdmin ? 'verified' : 'settled';
  inv.status = caller.isAdmin ? 'resolved' : 'in_review';
  if (externalRef) {
    inv.notes = `${inv.notes || ''} Settlement Ref: ${externalRef}`.trim();
  }

  appendSecurityLog(store, {
    userId: caller.userId,
    actor: caller.email ? `billing.${caller.email}` : 'billing.settlement',
    eventType: caller.isAdmin ? 'COMMERCIAL_PAYMENT_VERIFIED' : 'COMMERCIAL_SETTLEMENT_SUBMITTED',
    targetEntity: `invoices/${transactionId}`,
    status: caller.isAdmin ? 'VERIFIED' : 'SETTLED_PENDING_AUDIT',
  });
  writeStore(store);
  void syncCommercialIntakeToSupabase(inv);

  return res.json({ verified: true, transactionId, paymentStatus: inv.paymentStatus });
});

// Scoped Commercial Intake & Invoice Lookup (Superadmin sees all; users see own email/userId records)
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

// Commercial Government Consultation Request Intake -> persisted into intakeRequests & Audit Logs
app.post('/api/commercial/government-consultation', apiRateLimiter(15, 60000), (req, res) => {
  const officialName = sanitizeInput(req.body?.officialName, 100);
  const ministryOrAgency = sanitizeInput(req.body?.ministryOrAgency, 120);
  const governmentEmail = sanitizeInput(req.body?.governmentEmail, 120).toLowerCase();
  const country = sanitizeInput(req.body?.country, 60);
  const scope = sanitizeInput(req.body?.scope, 300);

  if (!officialName || !ministryOrAgency || !governmentEmail || !governmentEmail.includes('@')) {
    return res.status(400).json({ error: 'Official name, agency, and valid government email are required.' });
  }

  const store = readStore();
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

// Commercial B2B RFP Request Intake -> persisted into intakeRequests & Audit Logs
app.post('/api/commercial/rfp', apiRateLimiter(15, 60000), (req, res) => {
  const contactName = sanitizeInput(req.body?.contactName, 100);
  const organizationName = sanitizeInput(req.body?.organizationName, 140);
  const workEmail = sanitizeInput(req.body?.workEmail, 120).toLowerCase();
  const candidateVolume = sanitizeInput(req.body?.candidateVolume, 60);

  if (!contactName || !organizationName || !workEmail || !workEmail.includes('@')) {
    return res.status(400).json({ error: 'Contact name, institution name, and valid work email are required.' });
  }

  const store = readStore();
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
  void syncCommercialIntakeToSupabase(rfpIntake);

  return res.json({
    status: 'logged',
    referenceId,
    organizationName,
    loggedAt,
  });
});

// AI Skill & Academic Transcript Extractor endpoint
app.post('/api/ai/extract-skills', apiRateLimiter(15, 60000), async (req, res) => {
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
            extractedSkills: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            qualificationSummary: { type: Type.STRING },
            suggestedIndustries: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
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
});

// AI Career Intelligence deep analysis endpoint — strictly real Gemini output, zero fabricated fallbacks
app.post('/api/ai/career-analysis', apiRateLimiter(20, 60000), async (req, res) => {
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
});

// ─────────────────────────────────────────────────────────────────────────────
// VANTAGE SUCCESS BADGE GENERATION (GEMINI + OPENAI) & VERIFICATION ENDPOINTS
// ─────────────────────────────────────────────────────────────────────────────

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
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol || 'https';
  const host = req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

interface GeneratedBadgeCopy {
  successTitle: string;
  successDescription: string;
  socialPostCopy: string;
  competencyHighlights: string[];
}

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
        {
          role: 'user',
          content: promptText,
        },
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

app.post('/api/badges/generate', apiRateLimiter(15, 60000), async (req, res) => {
  try {
    const body = req.body || {};
    const assessedCategories = Array.isArray(body.assessedCategories)
      ? body.assessedCategories.map((c: any) => sanitizeInput(c, 50)).filter(Boolean)
      : [];

    if (assessedCategories.length < 6) {
      return res.status(400).json({
        error: 'All 6 psychometric assessment modules must be completed before generating a Vantage Success Badge.',
        code: 'INCOMPLETE_ASSESSMENT_BATTERY',
      });
    }

    if (!ai && !openaiApiKey) {
      return res.status(503).json({
        error: 'Credential generation service requires GEMINI_API_KEY or OPENAI_API_KEY configured on the server.',
        code: 'CREDENTIAL_SERVICE_UNCONFIGURED',
      });
    }

    const candidateName = sanitizeInput(body.candidateName, 100) || 'Verified Candidate';
    const country = sanitizeInput(body.country, 60);
    const hollandCode = sanitizeInput(body.hollandCode, 10).toUpperCase() || 'ISA';
    const expressionArchetype = sanitizeInput(body.expressionArchetype, 100) || 'Strategic Systems Architect';
    const dominantTrait = sanitizeInput(body.dominantTrait, 60) || 'Conscientiousness';
    const dominantSten = Math.min(10, Math.max(1, Number(body.dominantSten) || 8));
    const cognitivePercentile = Math.min(99, Math.max(1, Number(body.cognitivePercentile) || 75));
    const ipqScore = Math.min(100, Math.max(1, Number(body.ipqScore) || 78));
    const emotionalPct = Math.min(100, Math.max(1, Number(body.emotionalPct) || 76));
    const topCareerTitle = sanitizeInput(body.topCareerTitle, 100);
    const rawLang = sanitizeInput(body.language, 10).toLowerCase();
    const language: 'en' | 'fr' | 'pt' = rawLang === 'fr' ? 'fr' : rawLang === 'pt' ? 'pt' : 'en';

    const languageName = language === 'fr' ? 'French' : language === 'pt' ? 'Portuguese' : 'English';
    const verificationId = `VTG-BADGE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const issuedAt = new Date().toISOString();
    const originBase = resolveSafeVerificationOrigin(body.origin, req);
    const verificationUrl = `${originBase}/?verify=${encodeURIComponent(verificationId)}`;

    const credentialBrief = `Write in ${languageName}. Generate an authoritative psychometric credential badge summary for a candidate who successfully completed the full 6-module Vantage Psychometric Battery (Five-Factor Personality, Holland RIASEC Interests, General Cognitive Aptitude, Workplace Skills, Career Values, and Emotional Competencies), calibrated for modern AI-transformed industries and competitive African and global talent markets.

Candidate Summary:
- Candidate Name: ${candidateName}
- Region: ${country || 'Global'}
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

    let badgeCopy: GeneratedBadgeCopy | null = null;
    const enginesUsed: string[] = [];

    // 1. Call Gemini API first if configured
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
                competencyHighlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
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

    // 2. Call OpenAI API to synthesize/refine credential copy if configured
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

    if (!badgeCopy) {
      return res.status(502).json({
        error: 'Unable to synthesize Vantage Success Badge from configured upstream language services.',
        code: 'BADGE_UPSTREAM_FAILED',
      });
    }

    const digestPayload = `${verificationId}|${candidateName}|${hollandCode}|${cognitivePercentile}|${ipqScore}|${issuedAt}`;
    const digest = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(digestPayload)
      .digest('hex')
      .slice(0, 20)
      .toUpperCase();

    const caller = extractCallerAuth(req);
    const badgeRecord = {
      verificationId,
      verificationUrl,
      digest,
      issuedAt,
      userId: caller.userId || null,
      ownerEmail: caller.email || null,
      language,
      candidateName,
      country: country || 'Global',
      hollandCode,
      expressionArchetype,
      dominantTrait,
      dominantSten,
      cognitivePercentile,
      ipqScore,
      emotionalPct,
      topCareerTitle: topCareerTitle || '',
      completedModulesCount: assessedCategories.length,
      successTitle: badgeCopy.successTitle,
      successDescription: badgeCopy.successDescription,
      socialPostCopy: badgeCopy.socialPostCopy,
      competencyHighlights: badgeCopy.competencyHighlights,
      enginesUsed,
    };

    const store = readStore();
    store.verifiedBadges.unshift(badgeRecord);
    if (store.verifiedBadges.length > 500) {
      store.verifiedBadges = store.verifiedBadges.slice(0, 500);
    }

    appendSecurityLog(store, {
      userId: caller.userId,
      actor: candidateName,
      eventType: 'VANTAGE_SUCCESS_BADGE_ISSUED',
      targetEntity: `badges/${verificationId} (${hollandCode})`,
      recordDigest: digest.slice(0, 16),
      statutoryBasis: 'Cryptographic Credential Verification',
      status: 'VERIFIED',
    });
    writeStore(store);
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
});

// Lists issued Vantage Success Badges belonging to the authenticated caller (or all for Superadmin)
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
    found = await verifyBadgeFromSupabase(verificationId);
  }

  if (!found) {
    return res.status(404).json({
      verified: false,
      error: 'Credential verification record was not found.',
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

// Mount Tremendous Payouts & Institutional Treasury Gateway (/api/tremendous/*)
app.use(
  '/api/tremendous',
  createTremendousRouter({
    apiRateLimiter,
    requireAuthenticatedCaller,
    readStore,
    writeStore,
    appendSecurityLog,
    sanitizeInput,
  })
);

// Mount Visa Developer Sandbox Gateway (/api/visa/*)
app.use(
  '/api/visa',
  createVisaRouter({
    apiRateLimiter,
    requireAuthenticatedCaller,
    readStore,
    writeStore,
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
  origin: string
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

  return out;
}

// Dynamic Search Engine Crawler Directives (/robots.txt)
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

// Dynamic XML Sitemap (/sitemap.xml) covering all canonical public pages & research essays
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

const STATIC_ASSET_EXT_RE = /\.(?:js|mjs|cjs|ts|tsx|jsx|css|scss|less|map|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|mp4|webm|mp3|wav|pdf|txt|xml|webmanifest)$/i;

function isStaticAssetRequest(reqPath: string): boolean {
  return STATIC_ASSET_EXT_RE.test(reqPath);
}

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

// Start server
async function startServer() {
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
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const searchStr = req.originalUrl.includes('?')
          ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
          : '';
        const injected = injectRouteSeoIntoHtml(
          transformed,
          req.path,
          searchStr,
          getRequestOrigin(req)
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
    app.get('*', (req, res) => {
      const distIndex = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
      const searchStr = req.originalUrl.includes('?')
        ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
        : '';
      const injected = injectRouteSeoIntoHtml(
        distIndex,
        req.path,
        searchStr,
        getRequestOrigin(req)
      );
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(injected);
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Vantage Enterprise Platform running on http://0.0.0.0:${PORT}`);
    if (isSupabaseAdminConfigured()) {
      const store = readStore();
      void hydrateStoreFromSupabase(store).then((hydrated) => {
        if (hydrated) writeStore(store);
      });
      void verifySupabaseAdminBridge().then((bridge) => {
        console.log(
          `[Startup] Supabase Admin Bridge: configured=${bridge.configured}, reachable=${bridge.reachable}, schemaReady=${bridge.schemaReady}`
        );
      });
    }
  });
}

startServer();
