/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Server-side Visa Developer Sandbox Proxy & Cryptographic Gateway
 * Covers:
 * - Visa Direct Account & Wallet (/visapayouts/...)
 * - Visa Direct (/visadirect/... & /visaaliasdirectory/...)
 * - Card Validation (/pav/v1/cardvalidation)
 * - Visa B2B Payables & POP (/vpa/... & /pop/v1/eligibility/card)
 */

import express from 'express';
import https from 'https';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface VisaRouterDeps {
  apiRateLimiter: (maxRequests: number, windowMs: number) => express.RequestHandler;
  requireAuthenticatedCaller: express.RequestHandler;
  readStore: () => any;
  writeStore: (store: any) => void;
  withMutation?: <T>(fn: (store: any) => Promise<T> | T) => Promise<T>;
  hasVerifiedOrgAdminAccess?: (store: any, caller: any, orgId: string) => boolean;
  executeRequest?: (opts: {
    baseUrl: string;
    fullPath: string;
    method: 'GET' | 'POST';
    headers: Record<string, string>;
    requestBodyStr: string;
    agent?: https.Agent;
  }) => Promise<{ statusCode: number; body: string }>;
  appendSecurityLog: (
    store: any,
    entry: {
      actor: string;
      eventType: string;
      targetEntity: string;
      recordDigest?: string;
      statutoryBasis?: string;
      status?: string;
      userId?: string;
    }
  ) => void;
  sanitizeInput: (text: unknown, maxLen?: number) => string;
  onVisaTxRecorded?: (tx: any) => void;
  onVisaRotationUpdated?: (rotationState: any) => void;
}

const ALLOWED_VISA_HOSTS = new Set(['sandbox.api.visa.com', 'api.visa.com']);
const SAFE_ID_REGEX = /^[A-Za-z0-9_.:-]{1,80}$/;

function resolveVisaBaseUrl(): string {
  const raw = (process.env.VISA_BASE_URL || 'https://sandbox.api.visa.com').trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' && ALLOWED_VISA_HOSTS.has(parsed.hostname)) {
      return `https://${parsed.hostname}`;
    }
  } catch {
    // fallback to sandbox
  }
  return 'https://sandbox.api.visa.com';
}

function normalizePem(raw: string | undefined): string {
  if (!raw) return '';
  return raw.replace(/\\n/g, '\n').trim();
}

function readOptionalCertFile(envPath: string | undefined): string {
  if (!envPath) return '';
  const trimmed = envPath.trim();
  if (!trimmed) return '';
  try {
    const resolved = path.resolve(process.cwd(), trimmed);
    const cwdPrefix = process.cwd() + path.sep;
    if (!resolved.startsWith(cwdPrefix)) return '';
    if (fs.existsSync(resolved)) {
      return fs.readFileSync(resolved, 'utf8').trim();
    }
  } catch {
    return '';
  }
  return '';
}

function computeCredentialFingerprint(parts: string[]): string | null {
  const nonEmpty = parts.filter((p) => p.length > 0);
  if (nonEmpty.length === 0) return null;
  const hash = crypto.createHash('sha256').update(nonEmpty.join('|'), 'utf8').digest('hex');
  return `sha256:${hash.slice(0, 12)}`;
}

function cleanVisaEnv(val: string | undefined): string {
  if (!val) return '';
  return val.trim().replace(/^["']|["']$/g, '').trim();
}

function getVisaCredentialSlot(slot: 'primary' | 'secondary') {
  const suffix = slot === 'secondary' ? '_NEXT' : '';
  const userId = cleanVisaEnv(
    process.env[`VISA_USER_ID${suffix}`] ||
      (slot === 'primary'
        ? process.env.VISA_USERNAME ||
          process.env.VISA_USER ||
          process.env.VISA_BASIC_AUTH_USER_ID ||
          process.env.VISA_CLIENT_USER_ID
        : '')
  );
  const password = cleanVisaEnv(
    process.env[`VISA_PASSWORD${suffix}`] ||
      (slot === 'primary'
        ? process.env.VISA_PASS ||
          process.env.VISA_BASIC_AUTH_PASSWORD ||
          process.env.VISA_CLIENT_PASSWORD
        : '')
  );
  const apiKey = cleanVisaEnv(
    process.env[`VISA_API_KEY${suffix}`] ||
      (slot === 'primary'
        ? process.env.VISA_KEY_ID ||
          process.env.VISA_XPAY_API_KEY ||
          process.env.VISA_APP_KEY
        : '')
  );
  const sharedSecret = cleanVisaEnv(
    process.env[`VISA_SHARED_SECRET${suffix}`] ||
      (slot === 'primary'
        ? process.env.VISA_SECRET_KEY ||
          process.env.VISA_SECRET ||
          process.env.VISA_API_SECRET ||
          process.env.VISA_XPAY_SHARED_SECRET
        : '')
  );

  const clientCert =
    normalizePem(
      cleanVisaEnv(
        process.env[`VISA_CLIENT_CERT_PEM${suffix}`] ||
          (slot === 'primary' ? process.env.VISA_CLIENT_CERT || process.env.VISA_CERT_PEM : '')
      )
    ) || readOptionalCertFile(process.env[`VISA_CLIENT_CERT_PATH${suffix}`]);
  const clientKey =
    normalizePem(
      cleanVisaEnv(
        process.env[`VISA_CLIENT_KEY_PEM${suffix}`] ||
          (slot === 'primary' ? process.env.VISA_CLIENT_KEY || process.env.VISA_KEY_PEM : '')
      )
    ) || readOptionalCertFile(process.env[`VISA_CLIENT_KEY_PATH${suffix}`]);
  const caCert =
    normalizePem(
      cleanVisaEnv(
        process.env[`VISA_CA_CERT_PEM${suffix}`] ||
          (slot === 'primary' ? process.env.VISA_CA_CERT : '')
      )
    ) || readOptionalCertFile(process.env[`VISA_CA_CERT_PATH${suffix}`]);

  const looksLikeUrl = (val: string) => /^https?:\/\//i.test(val.trim());
  const containsUrlPlaceholder = [
    userId,
    password,
    apiKey,
    sharedSecret,
    clientCert,
    clientKey,
  ].some(looksLikeUrl);

  const mtlsConfigured = Boolean(clientCert && clientKey && !looksLikeUrl(clientCert) && !looksLikeUrl(clientKey));
  const basicAuthConfigured = Boolean(userId && password && !looksLikeUrl(userId) && !looksLikeUrl(password));
  const xPayTokenConfigured = Boolean(apiKey && sharedSecret && !looksLikeUrl(apiKey) && !looksLikeUrl(sharedSecret));
  const configured = (mtlsConfigured && basicAuthConfigured) || xPayTokenConfigured;
  const fingerprint = computeCredentialFingerprint([
    userId,
    password,
    apiKey,
    sharedSecret,
    clientCert,
    clientKey,
  ]);

  return {
    slot,
    userId,
    password,
    apiKey,
    sharedSecret,
    clientCert,
    clientKey,
    caCert,
    mtlsConfigured,
    basicAuthConfigured,
    xPayTokenConfigured,
    configured,
    containsUrlPlaceholder,
    fingerprint,
  };
}

export function getVisaCredentials(preferredSlot: 'primary' | 'secondary' = 'primary') {
  const baseUrl = resolveVisaBaseUrl();
  const primary = getVisaCredentialSlot('primary');
  const secondary = getVisaCredentialSlot('secondary');
  const active = preferredSlot === 'secondary' && secondary.configured ? secondary : primary;

  const missingEnvVars: string[] = [];
  if (!active.basicAuthConfigured && !active.xPayTokenConfigured) {
    missingEnvVars.push('VISA_USER_ID', 'VISA_PASSWORD');
  }
  if (active.basicAuthConfigured && !active.mtlsConfigured) {
    missingEnvVars.push('VISA_CLIENT_CERT_PEM', 'VISA_CLIENT_KEY_PEM');
  }
  if (!active.configured && !active.xPayTokenConfigured) {
    missingEnvVars.push('VISA_API_KEY (or mTLS certs)', 'VISA_SHARED_SECRET (or mTLS certs)');
  }

  return {
    baseUrl,
    activeSlot: preferredSlot,
    effectiveSlot: active.slot,
    secondaryConfigured: secondary.configured,
    secondaryFingerprint: secondary.fingerprint,
    fingerprint: active.fingerprint,
    userId: active.userId,
    password: active.password,
    apiKey: active.apiKey,
    sharedSecret: active.sharedSecret,
    clientCert: active.clientCert,
    clientKey: active.clientKey,
    caCert: active.caCert,
    mtlsConfigured: active.mtlsConfigured,
    basicAuthConfigured: active.basicAuthConfigured,
    xPayTokenConfigured: active.xPayTokenConfigured,
    configured: active.configured,
    containsUrlPlaceholder: active.containsUrlPlaceholder,
    missingEnvVars: Array.from(new Set(missingEnvVars)),
  };
}

/**
 * Generates Visa X-Pay-Token:
 * xv2:{timestamp}:{HMAC-SHA256(sharedSecret, timestamp + resourcePath + queryString + requestBody)}
 */
function buildXPayToken(
  sharedSecret: string,
  resourcePath: string,
  queryString: string,
  requestBody: string
): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const preHashString = `${timestamp}${resourcePath}${queryString}${requestBody}`;
  const hashString = crypto
    .createHmac('sha256', sharedSecret)
    .update(preHashString, 'utf8')
    .digest('hex');
  return `xv2:${timestamp}:${hashString}`;
}

/**
 * PCI-DSS sanitization: redacts PANs, CVVs, and secrets before persisting or logging.
 */
function maskSensitiveFields(value: unknown, depth: number = 0): unknown {
  if (depth > 6) return '[REDACTED_DEPTH]';
  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => maskSensitiveFields(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (
        lower.includes('primaryaccountnumber') ||
        lower.includes('cardnumber') ||
        lower === 'pan' ||
        lower.includes('accountnumber')
      ) {
        const s = typeof v === 'string' ? v.replace(/\s+/g, '') : '';
        out[k] = s.length >= 4 ? `**** **** **** ${s.slice(-4)}` : '****';
      } else if (
        lower.includes('cvv') ||
        lower.includes('securitycode') ||
        lower.includes('pin') ||
        lower.includes('password') ||
        lower.includes('secret')
      ) {
        out[k] = '***';
      } else {
        out[k] = maskSensitiveFields(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

const SAFE_VISA_SUMMARY_FIELDS = new Set([
  'status',
  'payoutStatus',
  'payoutId',
  'transactionIdentifier',
  'actionCode',
  'approvalCode',
  'responseCode',
  'processingStatus',
  'quoteId',
  'fxRate',
  'sourceAmount',
  'sourceCurrencyCode',
  'destinationAmount',
  'destinationCurrencyCode',
  'cardEligibility',
  'eligible',
  'isValid',
  'cvv2ResultCode',
  'addressVerificationResult',
  'alias',
  'aliasType',
  'recipientPrimaryAccountNumber',
  'issuerName',
  'cardType',
  'accountStatus',
  'message',
  'statusDescription',
]);

function pickSafeVisaFields(value: unknown, depth: number = 0): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!value || typeof value !== 'object' || depth > 2) return out;
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SAFE_VISA_SUMMARY_FIELDS.has(key)) {
      out[key] =
        val && typeof val === 'object' && !Array.isArray(val)
          ? pickSafeVisaFields(val, depth + 1)
          : val;
    } else if (
      depth === 0 &&
      ['payoutDetail', 'transactionDetail', 'response', 'statusDetail', 'quoteDetail'].includes(key) &&
      val &&
      typeof val === 'object' &&
      !Array.isArray(val)
    ) {
      const nested = pickSafeVisaFields(val, depth + 1);
      if (Object.keys(nested).length > 0) out[key] = nested;
    }
  }
  return out;
}

export function filterVisaPayloadForCaller(
  operationId: string,
  maskedBody: unknown,
  isSuperadmin: boolean
): unknown {
  if (isSuperadmin) return maskedBody;
  if (!maskedBody || typeof maskedBody !== 'object') {
    return { operationId, summaryOnly: true };
  }
  if (Array.isArray(maskedBody)) {
    return { operationId, count: maskedBody.length, summaryOnly: true };
  }
  const filtered = pickSafeVisaFields(maskedBody);
  return {
    operationId,
    summaryOnly: true,
    ...filtered,
  };
}

export const VISA_ENDPOINT_CATALOG = [
  // Visa Direct Account and Wallet
  {
    id: 'payouts_fx_quotes',
    group: 'account_wallet' as const,
    method: 'POST' as const,
    upstreamPath: '/visapayouts/managedLiquidityFX/v1/quotes',
    proxyPath: '/api/visa/payouts/fx-quotes',
    description: 'Managed Liquidity FX quotes for cross-border account & wallet payouts',
  },
  {
    id: 'payouts_v2_status',
    group: 'account_wallet' as const,
    method: 'GET' as const,
    upstreamPath: '/visapayouts/v2/payouts/{payoutId}',
    proxyPath: '/api/visa/payouts/v2/:payoutId',
    description: 'Retrieve Visa Direct Account & Wallet payout status by payoutId',
  },
  {
    id: 'payouts_v3_metadata',
    group: 'account_wallet' as const,
    method: 'GET' as const,
    upstreamPath: '/visapayouts/v3/payouts/metadata',
    proxyPath: '/api/visa/payouts/v3/metadata',
    description: 'Retrieve dynamic country/rail payout validation schema & required fields',
  },
  {
    id: 'payouts_v3_create',
    group: 'account_wallet' as const,
    method: 'POST' as const,
    upstreamPath: '/visapayouts/v3/payouts',
    proxyPath: '/api/visa/payouts/v3',
    description: 'Initiate bank account or digital wallet payout via Visa Payouts v3',
  },
  // Visa Direct
  {
    id: 'direct_adjustment',
    group: 'visa_direct' as const,
    method: 'POST' as const,
    upstreamPath: '/visadirect/v1/adjustment',
    proxyPath: '/api/visa/direct/adjustment',
    description: 'Submit Visa Direct funds transfer adjustment',
  },
  {
    id: 'direct_cancel',
    group: 'visa_direct' as const,
    method: 'POST' as const,
    upstreamPath: '/visadirect/fundstransfer/cancel',
    proxyPath: '/api/visa/direct/funds-transfer/cancel',
    description: 'Cancel an eligible Visa Direct Original Credit Transaction (OCT)',
  },
  {
    id: 'direct_reverse',
    group: 'visa_direct' as const,
    method: 'POST' as const,
    upstreamPath: '/visadirect/fundstransfer/v1/reversefundstransactions',
    proxyPath: '/api/visa/direct/funds-transfer/reverse',
    description: 'Reverse a previously submitted Visa Direct funds transaction',
  },
  {
    id: 'direct_mvisa_mr_status',
    group: 'visa_direct' as const,
    method: 'GET' as const,
    upstreamPath: '/visadirect/mvisa/v1/mr/{statusIdentifier}',
    proxyPath: '/api/visa/direct/mvisa/mr/:statusIdentifier',
    description: 'Query mVisa merchant push payment status',
  },
  {
    id: 'direct_mvisa_cashin_status',
    group: 'visa_direct' as const,
    method: 'GET' as const,
    upstreamPath: '/visadirect/mvisa/v1/cashinpushpayments/{statusIdentifier}',
    proxyPath: '/api/visa/direct/mvisa/cashin/:statusIdentifier',
    description: 'Query mVisa cash-in push payment status',
  },
  {
    id: 'direct_transaction_query',
    group: 'visa_direct' as const,
    method: 'POST' as const,
    upstreamPath: '/visadirect/v1/transactionquery',
    proxyPath: '/api/visa/direct/transaction-query',
    description: 'Query Visa Direct transaction lifecycle and settlement status',
  },
  {
    id: 'direct_reports_transaction_data',
    group: 'visa_direct' as const,
    method: 'GET' as const,
    upstreamPath: '/visadirect/reports/v1/transactiondata',
    proxyPath: '/api/visa/direct/reports/transaction-data',
    description: 'Retrieve Visa Direct reporting API transaction reconciliation data',
  },
  {
    id: 'alias_inquiry',
    group: 'visa_direct' as const,
    method: 'POST' as const,
    upstreamPath: '/visaaliasdirectory/v1/aliasinquiry',
    proxyPath: '/api/visa/alias/inquiry',
    description: 'Resolve Visa Alias Directory recipient alias (phone/email/ID) to credential',
  },
  // Card Validation
  {
    id: 'pav_card_validation',
    group: 'card_validation' as const,
    method: 'POST' as const,
    upstreamPath: '/pav/v1/cardvalidation',
    proxyPath: '/api/visa/pav/card-validation',
    description: 'Payment Account Validation (PAV) card & address verification',
  },
  // B2B VPA & POP
  {
    id: 'vpa_account_status',
    group: 'b2b_vpa_pop' as const,
    method: 'POST' as const,
    upstreamPath: '/vpa/v1/accountStatusManagement',
    proxyPath: '/api/visa/b2b/account-status',
    description: 'Visa Payables Automation (VPA) virtual account lock/unlock management',
  },
  {
    id: 'vpa_buyer_create',
    group: 'b2b_vpa_pop' as const,
    method: 'POST' as const,
    upstreamPath: '/vpa/v1/buyerManagement/buyer/create',
    proxyPath: '/api/visa/b2b/buyer/create',
    description: 'Create a corporate buyer entity in Visa Payables Automation (VPA)',
  },
  {
    id: 'vpa_payment_cancel',
    group: 'b2b_vpa_pop' as const,
    method: 'POST' as const,
    upstreamPath: '/vpa/v1/payment/CancelPayment',
    proxyPath: '/api/visa/b2b/payment/cancel',
    description: 'Cancel a scheduled B2B virtual card payment instruction in VPA',
  },
  {
    id: 'vpa_proxy_create_pool',
    group: 'b2b_vpa_pop' as const,
    method: 'POST' as const,
    upstreamPath: '/vpa/v1/proxy/CreateProxyPool',
    proxyPath: '/api/visa/b2b/proxy/create-pool',
    description: 'Provision a virtual card proxy pool in Visa Payables Automation',
  },
  {
    id: 'vpa_supplier_create',
    group: 'b2b_vpa_pop' as const,
    method: 'POST' as const,
    upstreamPath: '/vpa/v1/supplier/CreateSupplier',
    proxyPath: '/api/visa/b2b/supplier/create',
    description: 'Onboard a B2B supplier into Visa Payables Automation (VPA)',
  },
  {
    id: 'pop_card_eligibility',
    group: 'b2b_vpa_pop' as const,
    method: 'POST' as const,
    upstreamPath: '/pop/v1/eligibility/card',
    proxyPath: '/api/visa/b2b/card-eligibility',
    description: 'Verify commercial card program eligibility via POP Eligibility API',
  },
];

export function createVisaRouter(deps: VisaRouterDeps): express.Router {
  const router = express.Router();
  const {
    apiRateLimiter,
    requireAuthenticatedCaller,
    readStore,
    writeStore,
    withMutation,
    hasVerifiedOrgAdminAccess,
    executeRequest,
    appendSecurityLog,
    sanitizeInput,
    onVisaTxRecorded,
    onVisaRotationUpdated,
  } = deps;

  const runStoreMutation = async <T>(fn: (store: any) => Promise<T> | T): Promise<T> => {
    if (withMutation) {
      return withMutation(fn);
    }
    const store = readStore();
    const res = await fn(store);
    writeStore(store);
    return res;
  };

  const isSuperadminCaller = (auth: any): boolean =>
    Boolean(auth?.isAdmin || auth?.role === 'platform_superadmin');

  function requireTreasuryOperator(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    const auth = (req as any).callerAuth;
    if (!auth) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (isSuperadminCaller(auth)) {
      return next();
    }
    if (auth.role === 'institution_admin' && auth.organizationId) {
      const store = readStore();
      const verified = hasVerifiedOrgAdminAccess
        ? hasVerifiedOrgAdminAccess(store, auth, auth.organizationId)
        : Boolean(store.organizations?.find((o: any) => o.id === auth.organizationId)?.verified);
      if (verified) return next();
    }
    return res.status(403).json({
      error: 'Forbidden',
      message:
        'Verified Institutional Admin or Platform Superadmin privileges are required for Visa treasury operations.',
    });
  }

  async function executeVisaProxy(
    req: express.Request,
    res: express.Response,
    opts: {
      group: 'account_wallet' | 'visa_direct' | 'card_validation' | 'b2b_vpa_pop';
      operationId: string;
      method: 'GET' | 'POST';
      upstreamPath: string;
      queryParams?: Record<string, string>;
      payload?: Record<string, unknown>;
    }
  ) {
    const initialStore = readStore();
    const preferredSlot =
      initialStore?.visaKeyRotation?.activeSlot === 'secondary' ? 'secondary' : 'primary';
    const creds = getVisaCredentials(preferredSlot);
    const auth = (req as any).callerAuth || { email: 'anonymous', role: 'guest' };
    const isSuperadmin = isSuperadminCaller(auth);
    const correlationId = `VTG-VISA-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const parsedBase = new URL(creds.baseUrl);
    const searchParams = new URLSearchParams();
    if (opts.queryParams) {
      for (const [k, v] of Object.entries(opts.queryParams)) {
        const cleanK = sanitizeInput(k, 60);
        const cleanV = sanitizeInput(v, 200);
        if (cleanK && cleanV) searchParams.set(cleanK, cleanV);
      }
    }

    const requestBodyStr =
      opts.method === 'POST' ? JSON.stringify(opts.payload || {}) : '';
    const maskedPayload = opts.payload ? maskSensitiveFields(opts.payload) : undefined;

    if (!creds.configured) {
      const unconfiguredTx = {
        id: `vt_${crypto.randomBytes(4).toString('hex')}`,
        group: opts.group,
        operationId: opts.operationId,
        method: opts.method,
        upstreamPath: opts.upstreamPath,
        userId: auth.userId,
        organizationId: auth.organizationId,
        actorEmail: auth.email || 'unknown',
        actorRole: auth.role || 'guest',
        status: 'UNCONFIGURED',
        httpStatus: 503,
        correlationId,
        keySlot: creds.effectiveSlot,
        maskedSummary: `${opts.method} ${opts.upstreamPath} (Sandbox credentials pending)`,
        createdAt: new Date().toISOString(),
      };
      await runStoreMutation((store) => {
        if (!Array.isArray(store.visaTransactions)) store.visaTransactions = [];
        store.visaTransactions.unshift(unconfiguredTx);
        if (store.visaTransactions.length > 250) {
          store.visaTransactions = store.visaTransactions.slice(0, 250);
        }
        writeStore(store);
      });
      if (onVisaTxRecorded) onVisaTxRecorded(unconfiguredTx);

      return res.status(503).json({
        configured: false,
        code: 'VISA_CREDENTIALS_NOT_CONFIGURED',
        message: 'Visa Developer Sandbox credentials are not configured on the server.',
        ...(isSuperadmin
          ? {
              missingEnvVars: creds.missingEnvVars,
              targetUrl: `${creds.baseUrl}${opts.upstreamPath}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`,
              validatedPayloadPreview: maskedPayload,
            }
          : {}),
        method: opts.method,
        correlationId,
      });
    }

    if (creds.xPayTokenConfigured && creds.apiKey) {
      searchParams.set('apikey', creds.apiKey);
    }
    const queryStr = searchParams.toString();
    const fullPath = `${opts.upstreamPath}${queryStr ? `?${queryStr}` : ''}`;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Correlation-Id': correlationId,
    };

    if (opts.method === 'POST') {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(requestBodyStr, 'utf8').toString();
    }

    if (creds.basicAuthConfigured) {
      const basic = Buffer.from(`${creds.userId}:${creds.password}`, 'utf8').toString('base64');
      headers['Authorization'] = `Basic ${basic}`;
    }

    if (creds.xPayTokenConfigured) {
      const resourcePath = opts.upstreamPath.replace(/^\/+/, '');
      headers['x-pay-token'] = buildXPayToken(
        creds.sharedSecret,
        resourcePath,
        queryStr,
        requestBodyStr
      );
    }

    const agent = creds.mtlsConfigured
      ? new https.Agent({
          cert: creds.clientCert,
          key: creds.clientKey,
          ca: creds.caCert || undefined,
          rejectUnauthorized: true,
        })
      : undefined;

    try {
      const upstream = executeRequest
        ? await executeRequest({
            baseUrl: creds.baseUrl,
            fullPath,
            method: opts.method,
            headers,
            requestBodyStr,
            agent,
          })
        : await new Promise<{ statusCode: number; body: string }>((resolve, reject) => {
            const reqOptions: https.RequestOptions = {
              hostname: parsedBase.hostname,
              port: 443,
              path: fullPath,
              method: opts.method,
              headers,
              agent,
              timeout: 15000,
            };

            const upstreamReq = https.request(reqOptions, (upstreamRes) => {
              const chunks: Buffer[] = [];
              upstreamRes.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
              upstreamRes.on('end', () => {
                resolve({
                  statusCode: upstreamRes.statusCode || 502,
                  body: Buffer.concat(chunks).toString('utf8'),
                });
              });
            });

            upstreamReq.on('timeout', () => {
              upstreamReq.destroy(new Error('Visa Sandbox upstream request timed out after 15s.'));
            });
            upstreamReq.on('error', reject);

            if (opts.method === 'POST' && requestBodyStr) {
              upstreamReq.write(requestBodyStr);
            }
            upstreamReq.end();
          });

      let parsedBody: unknown = null;
      try {
        parsedBody = upstream.body ? JSON.parse(upstream.body) : {};
      } catch {
        parsedBody = { rawResponse: upstream.body.slice(0, 1000) };
      }

      const ok = upstream.statusCode >= 200 && upstream.statusCode < 300;
      const recordedTx = {
        id: `vt_${crypto.randomBytes(4).toString('hex')}`,
        group: opts.group,
        operationId: opts.operationId,
        method: opts.method,
        upstreamPath: opts.upstreamPath,
        userId: auth.userId,
        organizationId: auth.organizationId,
        actorEmail: auth.email || 'unknown',
        actorRole: auth.role || 'guest',
        status: ok ? 'SUCCESS' : 'UPSTREAM_ERROR',
        httpStatus: upstream.statusCode,
        correlationId,
        keySlot: creds.effectiveSlot,
        maskedSummary: `${opts.method} ${opts.upstreamPath} -> HTTP ${upstream.statusCode}`,
        createdAt: new Date().toISOString(),
      };

      await runStoreMutation((store) => {
        if (!Array.isArray(store.visaTransactions)) store.visaTransactions = [];
        store.visaTransactions.unshift(recordedTx);
        if (store.visaTransactions.length > 250) {
          store.visaTransactions = store.visaTransactions.slice(0, 250);
        }

        appendSecurityLog(store, {
          actor: auth.email || 'visa.gateway',
          eventType: `VISA_${opts.operationId.toUpperCase()}`,
          targetEntity: `${opts.upstreamPath} (${correlationId})`,
          statutoryBasis: 'PCI-DSS Masked Gateway Audit',
          status: ok ? 'SUCCESS' : `HTTP_${upstream.statusCode}`,
          userId: auth.userId,
        });
        writeStore(store);
      });
      if (onVisaTxRecorded) onVisaTxRecorded(recordedTx);

      const maskedResponse = maskSensitiveFields(parsedBody);
      return res.status(upstream.statusCode).json({
        configured: true,
        ok,
        correlationId,
        ...(isSuperadmin ? { targetUrl: `${creds.baseUrl}${opts.upstreamPath}` } : {}),
        httpStatus: upstream.statusCode,
        data: filterVisaPayloadForCaller(opts.operationId, maskedResponse, isSuperadmin),
      });
    } catch (err: any) {
      const failedTx = {
        id: `vt_${crypto.randomBytes(4).toString('hex')}`,
        group: opts.group,
        operationId: opts.operationId,
        method: opts.method,
        upstreamPath: opts.upstreamPath,
        userId: auth.userId,
        organizationId: auth.organizationId,
        actorEmail: auth.email || 'unknown',
        actorRole: auth.role || 'guest',
        status: 'UPSTREAM_ERROR',
        httpStatus: 502,
        correlationId,
        keySlot: creds.effectiveSlot,
        maskedSummary: `${opts.method} ${opts.upstreamPath} (${err?.message || 'Network failure'})`,
        createdAt: new Date().toISOString(),
      };
      await runStoreMutation((store) => {
        if (!Array.isArray(store.visaTransactions)) store.visaTransactions = [];
        store.visaTransactions.unshift(failedTx);
        writeStore(store);
      });
      if (onVisaTxRecorded) onVisaTxRecorded(failedTx);

      return res.status(502).json({
        configured: true,
        ok: false,
        code: 'VISA_UPSTREAM_FAILURE',
        correlationId,
        error: isSuperadmin
          ? err?.message || 'Failed to communicate with Visa Sandbox gateway.'
          : 'Failed to communicate with Visa Sandbox gateway.',
      });
    }
  }

  // Gateway capability, key rotation posture & audit trail status
  router.get(
    '/status',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const store = readStore();
      const rotationState = store.visaKeyRotation || {
        activeSlot: 'primary',
        lastRotatedAt: null,
        rotationCount: 0,
        lastFingerprint: null,
      };
      const creds = getVisaCredentials(
        rotationState.activeSlot === 'secondary' ? 'secondary' : 'primary'
      );
      const auth = (req as any).callerAuth || {};
      const allLogs = Array.isArray(store.visaTransactions) ? store.visaTransactions : [];
      const isSuperadmin = isSuperadminCaller(auth);
      const scopedLogs = isSuperadmin
        ? allLogs
        : allLogs.filter(
            (l: any) =>
              (auth.organizationId && l.organizationId === auth.organizationId) ||
              l.actorEmail === auth.email
          );

      const detectedKeyNames = isSuperadmin
        ? Object.keys(process.env)
            .filter(
              (k) =>
                (k.startsWith('VISA_') || k.startsWith('PWPUSH_')) &&
                String(process.env[k] || '').trim().length > 0
            )
            .sort()
        : [];

      const hasUrlInAnyVisaOrPwpushEnv = isSuperadmin
        ? detectedKeyNames.some((k) => /^https?:\/\//i.test(String(process.env[k] || '').trim()))
        : false;

      return res.json({
        configured: creds.configured,
        baseUrl: creds.baseUrl,
        authModes: {
          mtlsConfigured: creds.mtlsConfigured,
          basicAuthConfigured: creds.basicAuthConfigured,
          xPayTokenConfigured: creds.xPayTokenConfigured,
        },
        missingEnvVars: isSuperadmin ? creds.missingEnvVars : [],
        detectedEnvFlags: isSuperadmin
          ? {
              hasUserId: Boolean(creds.userId),
              hasPassword: Boolean(creds.password),
              hasApiKey: Boolean(creds.apiKey),
              hasSharedSecret: Boolean(creds.sharedSecret),
              hasClientCertPem: Boolean(creds.clientCert),
              hasClientKeyPem: Boolean(creds.clientKey),
              detectedKeyNames,
              containsUrlInsteadOfKey: hasUrlInAnyVisaOrPwpushEnv,
            }
          : undefined,
        keyRotation: {
          activeSlot: rotationState.activeSlot === 'secondary' ? 'secondary' : 'primary',
          effectiveSlot: creds.effectiveSlot,
          activeFingerprint: isSuperadmin ? creds.fingerprint : null,
          secondaryConfigured: isSuperadmin ? creds.secondaryConfigured : false,
          secondaryFingerprint: isSuperadmin ? creds.secondaryFingerprint : null,
          lastRotatedAt: rotationState.lastRotatedAt || null,
          rotationCount: rotationState.rotationCount || 0,
        },
        supportedEndpoints: VISA_ENDPOINT_CATALOG,
        recentLogs: scopedLogs.slice(0, 40),
      });
    }
  );

  // Superadmin-only zero-downtime Visa key rotation & credential fingerprint refresh
  router.post(
    '/keys/rotate',
    apiRateLimiter(15, 60000),
    requireAuthenticatedCaller,
    (req, res) => {
      const auth = (req as any).callerAuth || {};
      if (!auth.isAdmin && auth.role !== 'platform_superadmin') {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Platform Superadmin privileges are required to rotate Visa gateway keys.',
        });
      }

      const store = readStore();
      const currentState = store.visaKeyRotation || {
        activeSlot: 'primary',
        lastRotatedAt: null,
        rotationCount: 0,
        lastFingerprint: null,
      };
      const primary = getVisaCredentialSlot('primary');
      const secondary = getVisaCredentialSlot('secondary');

      const requestedSlot =
        req.body?.targetSlot === 'secondary'
          ? 'secondary'
          : req.body?.targetSlot === 'primary'
          ? 'primary'
          : secondary.configured
          ? currentState.activeSlot === 'primary'
            ? 'secondary'
            : 'primary'
          : 'primary';

      if (requestedSlot === 'secondary' && !secondary.configured) {
        return res.status(400).json({
          error: 'SECONDARY_SLOT_NOT_CONFIGURED',
          message:
            'No secondary Visa key slot (*_NEXT environment variables) is configured. Configure VISA_API_KEY_NEXT / VISA_SHARED_SECRET_NEXT or mTLS _NEXT secrets first, or rotate the primary slot.',
        });
      }

      const effective = requestedSlot === 'secondary' ? secondary : primary;
      const rotatedAt = new Date().toISOString();
      const nextCount = (currentState.rotationCount || 0) + 1;

      store.visaKeyRotation = {
        activeSlot: requestedSlot,
        lastRotatedAt: rotatedAt,
        rotationCount: nextCount,
        lastFingerprint: effective.fingerprint,
      };

      appendSecurityLog(store, {
        actor: auth.email || 'admin.command',
        eventType: 'VISA_CREDENTIALS_ROTATED',
        targetEntity: `visa-gateway/${requestedSlot} (${effective.fingerprint || 'unconfigured'})`,
        statutoryBasis: 'PCI-DSS Key Management & Rotation Policy',
        status: effective.configured ? 'ROTATED_ACTIVE' : 'ROTATED_UNCONFIGURED',
        userId: auth.userId,
      });
      writeStore(store);

      const creds = getVisaCredentials(requestedSlot);
      if (onVisaRotationUpdated) {
        onVisaRotationUpdated({
          activeSlot: requestedSlot,
          effectiveSlot: creds.effectiveSlot,
          activeFingerprint: creds.fingerprint,
          secondaryFingerprint: creds.secondaryFingerprint,
          rotationCount: nextCount,
          lastRotatedBy: auth.userId,
          lastRotatedAt: rotatedAt,
        });
      }
      return res.json({
        rotated: true,
        configured: creds.configured,
        authModes: {
          mtlsConfigured: creds.mtlsConfigured,
          basicAuthConfigured: creds.basicAuthConfigured,
          xPayTokenConfigured: creds.xPayTokenConfigured,
        },
        keyRotation: {
          activeSlot: requestedSlot,
          effectiveSlot: creds.effectiveSlot,
          activeFingerprint: creds.fingerprint,
          secondaryConfigured: creds.secondaryConfigured,
          secondaryFingerprint: creds.secondaryFingerprint,
          lastRotatedAt: rotatedAt,
          rotationCount: nextCount,
        },
      });
    }
  );

  // ── 1. VISA DIRECT ACCOUNT & WALLET ─────────────────────────────────────────
  router.post(
    '/payouts/fx-quotes',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'account_wallet',
        operationId: 'payouts_fx_quotes',
        method: 'POST',
        upstreamPath: '/visapayouts/managedLiquidityFX/v1/quotes',
        payload: body,
      });
    }
  );

  router.get(
    '/payouts/v2/:payoutId',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const payoutId = String(req.params.payoutId || '').trim();
      if (!SAFE_ID_REGEX.test(payoutId)) {
        return res.status(400).json({ error: 'Invalid payoutId format.' });
      }
      return executeVisaProxy(req, res, {
        group: 'account_wallet',
        operationId: 'payouts_v2_status',
        method: 'GET',
        upstreamPath: `/visapayouts/v2/payouts/${encodeURIComponent(payoutId)}`,
      });
    }
  );

  const handlePayoutsMetadata = (req: express.Request, res: express.Response) => {
    const src = req.method === 'POST' ? req.body || {} : req.query || {};
    const queryParams: Record<string, string> = {};
    for (const key of ['payoutMethod', 'countryCode', 'currencyCode', 'beneficiaryType']) {
      if (typeof src[key] === 'string' && src[key].trim()) {
        queryParams[key] = src[key].trim();
      }
    }
    return executeVisaProxy(req, res, {
      group: 'account_wallet',
      operationId: 'payouts_v3_metadata',
      method: 'GET',
      upstreamPath: '/visapayouts/v3/payouts/metadata',
      queryParams,
    });
  };

  router.get(
    '/payouts/v3/metadata',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    handlePayoutsMetadata
  );
  router.post(
    '/payouts/v3/metadata',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    handlePayoutsMetadata
  );

  router.post(
    '/payouts/v3',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!body.payoutMethod && !body.transactionDetail && !body.beneficiaryDetail) {
        return res.status(400).json({
          error: 'Payout payload requires payoutMethod, transactionDetail, or beneficiaryDetail.',
        });
      }
      return executeVisaProxy(req, res, {
        group: 'account_wallet',
        operationId: 'payouts_v3_create',
        method: 'POST',
        upstreamPath: '/visapayouts/v3/payouts',
        payload: body,
      });
    }
  );

  // ── 2. VISA DIRECT & ALIAS DIRECTORY ────────────────────────────────────────
  router.post(
    '/direct/adjustment',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'direct_adjustment',
        method: 'POST',
        upstreamPath: '/visadirect/v1/adjustment',
        payload: body,
      });
    }
  );

  router.post(
    '/direct/funds-transfer/cancel',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'direct_cancel',
        method: 'POST',
        upstreamPath: '/visadirect/fundstransfer/cancel',
        payload: body,
      });
    }
  );

  router.post(
    '/direct/funds-transfer/reverse',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'direct_reverse',
        method: 'POST',
        upstreamPath: '/visadirect/fundstransfer/v1/reversefundstransactions',
        payload: body,
      });
    }
  );

  router.get(
    '/direct/mvisa/mr/:statusIdentifier',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const statusIdentifier = String(req.params.statusIdentifier || '').trim();
      if (!SAFE_ID_REGEX.test(statusIdentifier)) {
        return res.status(400).json({ error: 'Invalid statusIdentifier format.' });
      }
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'direct_mvisa_mr_status',
        method: 'GET',
        upstreamPath: `/visadirect/mvisa/v1/mr/${encodeURIComponent(statusIdentifier)}`,
      });
    }
  );

  router.get(
    '/direct/mvisa/cashin/:statusIdentifier',
    apiRateLimiter(60, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const statusIdentifier = String(req.params.statusIdentifier || '').trim();
      if (!SAFE_ID_REGEX.test(statusIdentifier)) {
        return res.status(400).json({ error: 'Invalid statusIdentifier format.' });
      }
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'direct_mvisa_cashin_status',
        method: 'GET',
        upstreamPath: `/visadirect/mvisa/v1/cashinpushpayments/${encodeURIComponent(statusIdentifier)}`,
      });
    }
  );

  router.post(
    '/direct/transaction-query',
    apiRateLimiter(40, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'direct_transaction_query',
        method: 'POST',
        upstreamPath: '/visadirect/v1/transactionquery',
        payload: body,
      });
    }
  );

  const handleTransactionReports = (req: express.Request, res: express.Response) => {
    const src = req.method === 'POST' ? req.body || {} : req.query || {};
    const queryParams: Record<string, string> = {};
    for (const key of ['startDate', 'endDate', 'acquiringBin', 'reportType', 'transactionType']) {
      if (typeof src[key] === 'string' && src[key].trim()) {
        queryParams[key] = src[key].trim();
      }
    }
    return executeVisaProxy(req, res, {
      group: 'visa_direct',
      operationId: 'direct_reports_transaction_data',
      method: 'GET',
      upstreamPath: '/visadirect/reports/v1/transactiondata',
      queryParams,
    });
  };

  router.get(
    '/direct/reports/transaction-data',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    handleTransactionReports
  );
  router.post(
    '/direct/reports/transaction-data',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    handleTransactionReports
  );

  router.post(
    '/alias/inquiry',
    apiRateLimiter(40, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!body.alias && !body.aliasType) {
        return res.status(400).json({ error: 'alias is required for Visa Alias Directory inquiry.' });
      }
      return executeVisaProxy(req, res, {
        group: 'visa_direct',
        operationId: 'alias_inquiry',
        method: 'POST',
        upstreamPath: '/visaaliasdirectory/v1/aliasinquiry',
        payload: body,
      });
    }
  );

  // ── 3. PAYMENT ACCOUNT VALIDATION (PAV) ─────────────────────────────────────
  router.post(
    '/pav/card-validation',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!body.primaryAccountNumber && !body.cardNumber) {
        return res.status(400).json({
          error: 'primaryAccountNumber is required for Visa PAV card validation.',
        });
      }
      return executeVisaProxy(req, res, {
        group: 'card_validation',
        operationId: 'pav_card_validation',
        method: 'POST',
        upstreamPath: '/pav/v1/cardvalidation',
        payload: body,
      });
    }
  );

  // ── 4. B2B VPA & POP ELIGIBILITY ────────────────────────────────────────────
  router.post(
    '/b2b/account-status',
    apiRateLimiter(30, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'b2b_vpa_pop',
        operationId: 'vpa_account_status',
        method: 'POST',
        upstreamPath: '/vpa/v1/accountStatusManagement',
        payload: body,
      });
    }
  );

  router.post(
    '/b2b/buyer/create',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'b2b_vpa_pop',
        operationId: 'vpa_buyer_create',
        method: 'POST',
        upstreamPath: '/vpa/v1/buyerManagement/buyer/create',
        payload: body,
      });
    }
  );

  router.post(
    '/b2b/payment/cancel',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'b2b_vpa_pop',
        operationId: 'vpa_payment_cancel',
        method: 'POST',
        upstreamPath: '/vpa/v1/payment/CancelPayment',
        payload: body,
      });
    }
  );

  router.post(
    '/b2b/proxy/create-pool',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'b2b_vpa_pop',
        operationId: 'vpa_proxy_create_pool',
        method: 'POST',
        upstreamPath: '/vpa/v1/proxy/CreateProxyPool',
        payload: body,
      });
    }
  );

  router.post(
    '/b2b/supplier/create',
    apiRateLimiter(20, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      return executeVisaProxy(req, res, {
        group: 'b2b_vpa_pop',
        operationId: 'vpa_supplier_create',
        method: 'POST',
        upstreamPath: '/vpa/v1/supplier/CreateSupplier',
        payload: body,
      });
    }
  );

  router.post(
    '/b2b/card-eligibility',
    apiRateLimiter(40, 60000),
    requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!body.primaryAccountNumber && !body.cardNumber && !body.bin) {
        return res.status(400).json({
          error: 'primaryAccountNumber or bin is required for POP card eligibility verification.',
        });
      }
      return executeVisaProxy(req, res, {
        group: 'b2b_vpa_pop',
        operationId: 'pop_card_eligibility',
        method: 'POST',
        upstreamPath: '/pop/v1/eligibility/card',
        payload: body,
      });
    }
  );

  return router;
}
