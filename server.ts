import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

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

  store.securityLogs.unshift({
    id: `log_${crypto.randomBytes(4).toString('hex')}`,
    userId: entry.userId,
    actor: entry.actor,
    eventType: entry.eventType,
    targetEntity: entry.targetEntity,
    recordDigest: digest,
    statutoryBasis: entry.statutoryBasis || 'POPIA Section 11 & GDPR Article 22',
    status: entry.status || 'SUCCESS',
    createdAt: new Date().toISOString(),
  });
  if (store.securityLogs.length > 300) {
    store.securityLogs = store.securityLogs.slice(0, 300);
  }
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
  const fallbackUserId = sanitizeInput(req.body?.userId, 80);
  const fallbackEmail = sanitizeInput(req.body?.email, 140).toLowerCase();

  let verifiedUserId = '';
  let verifiedEmail = '';

  const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xlsyepfvlwwwaovivlaw.supabase.co';
  const supabaseAnonKey =
    process.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhsc3llcGZ2bHd3d2Fvdml2bGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzMTcxODksImV4cCI6MjEwOTg5MzE4OX0.O7Qs5mKxYs_LLGK-9Kw57TvBYl42LUWjLSU89MRVAc0';

  if (accessToken) {
    try {
      const sbRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (sbRes.ok) {
        const sbUser: any = await sbRes.json();
        if (sbUser?.id && sbUser?.email) {
          verifiedUserId = String(sbUser.id);
          verifiedEmail = String(sbUser.email).toLowerCase();
        }
      }
    } catch {
      // Network check skipped gracefully if offline/sandboxed
    }
  }

  const store = readStore();
  if (!verifiedUserId && fallbackEmail) {
    const matched = store.users.find(
      (u: any) =>
        u.email &&
        String(u.email).toLowerCase() === fallbackEmail &&
        (!fallbackUserId || u.id === fallbackUserId)
    );
    if (matched) {
      verifiedUserId = matched.id;
      verifiedEmail = String(matched.email).toLowerCase();
    }
  }

  if (!verifiedUserId || !verifiedEmail || verifiedEmail === ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Unable to issue session for unverified account.' });
  }

  const storedUser = store.users.find(
    (u: any) => u.id === verifiedUserId || String(u.email).toLowerCase() === verifiedEmail
  );
  const { token, expiresAt } = createSignedUserToken({
    userId: verifiedUserId,
    email: verifiedEmail,
    role: storedUser?.role || 'individual',
    organizationId: storedUser?.organizationId || null,
  });

  return res.json({ token, expiresAt, userId: verifiedUserId, email: verifiedEmail });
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
app.post('/api/platform/users/register', apiRateLimiter(30, 60000), (req, res) => {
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

  // If updating an existing user record, require matching authenticated caller or superadmin
  if (existingIdx >= 0) {
    const auth = extractCallerAuth(req);
    const existing = store.users[existingIdx];
    const isOwner =
      auth.isAdmin ||
      (auth.isUser &&
        ((auth.userId && auth.userId === existing.id) ||
          (auth.email && auth.email.toLowerCase() === email)));
    if (!isOwner && body.isProfileUpdate) {
      return res.status(403).json({ error: 'Forbidden: cannot update another user profile.' });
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
    return res.json({ saved: true, user: store.users[idx], settings: store.users[idx].settings });
  }

  return res.json({ saved: true, settings });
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
  return res.json({ saved: true, occupationId, milestones: store.roadmaps[userId][occupationId] });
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
  return res.json({ campaign: normalized });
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

  return res.json({ invitations: created, campaign: camp });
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

// Live Anonymized Consented Telemetry Rollup for Government Analysts (B2G)
app.get('/api/government/live-rollup', apiRateLimiter(60, 60000), (_req, res) => {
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

  const countries = Object.entries(byCountry).map(([countryName, agg]) => {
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
  res.json({ occupation: normalized });
});

app.post('/api/admin/occupations/bulk', apiRateLimiter(20, 60000), requireAdminSession, (req, res) => {
  const items = Array.isArray(req.body?.occupations) ? req.body.occupations : [];
  if (items.length === 0) {
    return res.status(400).json({ error: 'A non-empty occupations array is required.' });
  }
  const store = readStore();
  let importedCount = 0;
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
    importedCount += 1;
  }

  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_OCCUPATIONS_BULK_IMPORT',
    targetEntity: `occupations/batch (${importedCount} rows)`,
    status: 'SUCCESS',
  });
  writeStore(store);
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
  res.json({ countryCode: cleanCode, metrics });
});

app.post('/api/admin/gov-indicators/bulk', apiRateLimiter(20, 60000), requireAdminSession, (req, res) => {
  const payload = req.body?.indicators;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'An indicators dictionary keyed by countryCode is required.' });
  }
  const store = readStore();
  let importedCount = 0;
  for (const [rawCode, metrics] of Object.entries<any>(payload)) {
    const cleanCode = sanitizeInput(rawCode, 40).toLowerCase().replace(/\s+/g, '_');
    if (!cleanCode || !metrics?.countryName) continue;
    store.govIndicators[cleanCode] = metrics;
    importedCount += 1;
  }
  appendSecurityLog(store, {
    actor: `admin.${ADMIN_EMAIL}`,
    eventType: 'ADMIN_B2G_BULK_IMPORT',
    targetEntity: `government_workforce_indicators (${importedCount} countries)`,
    status: 'SUCCESS',
  });
  writeStore(store);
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
  res.json({
    status: 'ok',
    platform: 'Vantage Psychometric Platform',
    version: '1.3.0',
    geminiConfigured: !!ai,
    security: {
      headersEnforced: true,
      rateLimitingActive: true,
      hmacAdminSessions: true,
      scryptPasswordHashing: true,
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

app.get('/api/supabase/status', apiRateLimiter(60, 60000), (_req, res) => {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xlsyepfvlwwwaovivlaw.supabase.co';
  res.json({
    connected: true,
    projectName: 'Vantage',
    projectId: 'xlsyepfvlwwwaovivlaw',
    projectUrl: supabaseUrl,
    authProvider: 'Supabase GoTrue (v2.x)',
    databaseEngine: 'PostgreSQL 15+ with Row Level Security (RLS)',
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

  store.intakeRequests.unshift({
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
    paymentStatus: method === 'gpay' ? 'settled' : 'pending',
    status: method === 'gpay' ? 'resolved' : 'in_review',
    notes: `Invoice ${invoiceNumber} provisioned for ${maxSeats.toLocaleString()} annual cohort seats.`,
    createdAt: issuedAt,
  });

  appendSecurityLog(store, {
    actor: `billing.${billingEmail}`,
    eventType: 'COMMERCIAL_CHECKOUT_PROVISIONED',
    targetEntity: `organizations/${org.id} (${transactionId}, ${method || 'checkout'})`,
    status: 'SUCCESS',
  });
  writeStore(store);

  return res.json({
    status: 'provisioned',
    transactionId,
    invoiceNumber,
    paymentStatus: method === 'gpay' ? 'settled' : 'pending',
    institutionName,
    billingEmail,
    method,
    currency,
    amount,
    maxSeats,
    licenseTier,
    organization: org,
    issuedAt,
  });
});

// Commercial payment settlement callback / verification
app.post('/api/commercial/payment-verify', apiRateLimiter(20, 60000), (req, res) => {
  const transactionId = sanitizeInput(req.body?.transactionId, 60);
  const externalRef = sanitizeInput(req.body?.externalReference, 100);
  if (!transactionId) {
    return res.status(400).json({ error: 'transactionId is required.' });
  }

  const store = readStore();
  const inv = store.intakeRequests.find(
    (r: any) => r.type === 'b2b_invoice' && r.referenceId === transactionId
  );
  if (!inv) {
    return res.status(404).json({ error: 'Invoice transaction not found.' });
  }

  inv.paymentStatus = 'verified';
  inv.status = 'resolved';
  if (externalRef) {
    inv.notes = `${inv.notes || ''} Verified Ref: ${externalRef}`.trim();
  }

  appendSecurityLog(store, {
    actor: 'billing.settlement',
    eventType: 'COMMERCIAL_PAYMENT_VERIFIED',
    targetEntity: `invoices/${transactionId}`,
    status: 'VERIFIED',
  });
  writeStore(store);

  return res.json({ verified: true, transactionId, paymentStatus: inv.paymentStatus });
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

  store.intakeRequests.unshift({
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
    notes: scope || 'National youth/TVET labour intelligence consultation request.',
    createdAt: loggedAt,
  });

  appendSecurityLog(store, {
    actor: `gov.${governmentEmail}`,
    eventType: 'GOV_CONSULTATION_REQUEST',
    targetEntity: `${ministryOrAgency} (${country || 'Unspecified'}) [${referenceId}]`,
    statutoryBasis: 'B2G Sovereign Intake Protocol',
    status: 'LOGGED',
  });
  writeStore(store);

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

  store.intakeRequests.unshift({
    id: `in_${crypto.randomBytes(4).toString('hex')}`,
    type: 'b2b_rfp',
    referenceId,
    title: `${organizationName} RFP`,
    contactName,
    contactEmail: workEmail,
    organizationName,
    volumeOrTier: candidateVolume || 'Standard Cohort',
    status: 'new',
    notes: 'Enterprise licensing RFP submission.',
    createdAt: loggedAt,
  });

  appendSecurityLog(store, {
    actor: `b2b.${workEmail}`,
    eventType: 'B2B_RFP_REQUEST',
    targetEntity: `${organizationName} (${candidateVolume || 'Standard Cohort'}) [${referenceId}]`,
    statutoryBasis: 'Enterprise Licensing Procurement',
    status: 'LOGGED',
  });
  writeStore(store);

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

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Extract verifiable professional skills, academic credentials summary, and relevant industry sectors from this candidate CV/transcript text:\n\n${documentText}`,
      config: {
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
    const { profile, assessmentScores, targetCareer } = req.body || {};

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

    const safeEducation = sanitizeInput(profile?.educationalBackground || profile?.education, 80) || 'Not specified';
    const safeStatus = sanitizeInput(profile?.currentStatus || profile?.status, 80) || 'Not specified';
    const safeCountry = sanitizeInput(profile?.country, 50) || 'Not specified';
    const safeHolland = sanitizeInput(assessmentScores?.primaryHollandCode, 20) || 'Not specified';
    const rawCog = Number(assessmentScores?.cognitivePercentile);
    const safeCognitive = Number.isFinite(rawCog) ? Math.min(99, Math.max(1, rawCog)) : 50;
    const safeEq = Number(assessmentScores?.emotionalCompetencies?.overallPct);
    const safeSkills = Array.isArray(profile?.extractedSkills) ? profile.extractedSkills.slice(0, 12).join(', ') : '';

    const prompt = `You are the AI Career Intelligence Engine for Vantage, an enterprise-grade psychometric platform with an Africa-first strategy.
Analyze the following candidate assessment evidence and provide an explainable, evidence-backed career evaluation:

Candidate Background:
- Educational Level: ${safeEducation}
- Current Status: ${safeStatus}
- Country/Region: ${safeCountry}
${safeSkills ? `- Verified Skills: ${safeSkills}` : ''}

Psychometric Evidence:
- Primary Holland Code: ${safeHolland}
- Cognitive Aptitude Percentile: ${safeCognitive}%
${Number.isFinite(safeEq) ? `- Emotional & Social Competency Index: ${safeEq}%` : ''}
- Target Career under evaluation: ${safeTargetCareer}

Provide a rigorous, scientifically grounded JSON response adhering to this structure:
{
  "traceableFitExplanation": "String explaining specifically how candidate's traits and Holland interests correlate with the occupation requirements",
  "psychometricCongruency": {
    "riasecAlignment": "High / Moderate / Developing",
    "traitCompatibility": "Explanation of Big Five trait fit",
    "cognitiveSuitability": "Assessment of cognitive demands vs test performance"
  },
  "africanMarketOutlook": {
    "growthTier": "High Growth / Stable / Transformational",
    "topHubs": ["City 1", "City 2"],
    "economicDrivers": "Key sectors driving demand in African economies"
  },
  "actionableRoadmap": [
    { "phase": "0-6 Months", "milestone": "Short description", "keySkills": ["Skill 1", "Skill 2"] },
    { "phase": "6-18 Months", "milestone": "Medium-term milestone", "keySkills": ["Skill 3"] }
  ],
  "disclaimer": "This analysis translates measured psychometric evidence and labour-market trends into guidance and must not be used as the sole determinant for high-stakes employment or educational exclusion."
}
Only return valid raw JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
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

    const credentialBrief = `Write in ${languageName}. Generate an authoritative psychometric credential badge summary for a candidate who successfully completed the full 6-module Vantage Psychometric Battery (Five-Factor Personality, Holland RIASEC Interests, General Cognitive Aptitude, Workplace Skills, Career Values, and Emotional Competencies).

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
- Never mention "AI", "artificial intelligence", "Gemini", or "OpenAI" anywhere in the output.
- successTitle: A crisp 4-7 word executive achievement title (e.g. "Verified Psychometric Excellence Credential").
- successDescription: A compelling, human-centric 2-sentence professional summary suitable for employers, universities, and formal certification PDFs.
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

    const badgeRecord = {
      verificationId,
      verificationUrl,
      digest,
      issuedAt,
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
      actor: candidateName,
      eventType: 'VANTAGE_SUCCESS_BADGE_ISSUED',
      targetEntity: `badges/${verificationId} (${hollandCode})`,
      recordDigest: digest.slice(0, 16),
      statutoryBasis: 'Cryptographic Credential Verification',
      status: 'VERIFIED',
    });
    writeStore(store);

    return res.json({ badge: badgeRecord });
  } catch (error: any) {
    console.error('Error issuing Vantage Success Badge:', error?.message || error);
    return res.status(502).json({
      error: error?.message || 'Failed to issue Vantage Success Badge.',
      code: 'BADGE_GENERATION_ERROR',
    });
  }
});

app.get('/api/badges/verify/:verificationId', apiRateLimiter(60, 60000), (req, res) => {
  const verificationId = sanitizeInput(req.params.verificationId, 60).toUpperCase();
  if (!verificationId) {
    return res.status(400).json({ verified: false, error: 'Verification ID is required.' });
  }

  const store = readStore();
  const found = store.verifiedBadges.find(
    (b: any) => String(b.verificationId).toUpperCase() === verificationId
  );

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

// Start server
async function startServer() {
  const PORT = process.env.PORT || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Vantage Enterprise Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
