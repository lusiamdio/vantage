/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Server-side Stripe API v1 Gateway, Checkout Sessions, B2B Invoices & Treasury Transfers
 * Replaces legacy Tremendous integration with native Stripe API v1 + HMAC webhook verification.
 */

import express from 'express';
import crypto from 'crypto';

export type StripeEndpointGroup =
  | 'balance_invoices'
  | 'checkout_payments'
  | 'transfers_payouts'
  | 'catalog';

export interface StripeRouterDeps {
  apiRateLimiter: (maxRequests: number, windowMs: number) => express.RequestHandler;
  requireAuthenticatedCaller: express.RequestHandler;
  readStore: () => any;
  writeStore: (store: any) => void;
  withMutation?: <T>(fn: (store: any) => Promise<T> | T) => Promise<T>;
  hasVerifiedOrgAdminAccess?: (store: any, caller: any, orgId: string) => boolean;
  currencyRates?: Record<string, number>;
  onPayoutLedgerChanged?: (entry: any) => void;
  executeRequest?: (
    baseUrl: string,
    secretKey: string,
    method: 'GET' | 'POST',
    upstreamPath: string,
    payload?: unknown
  ) => Promise<{ status: number; data: any }>;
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
}

const STRIPE_API_BASE = 'https://api.stripe.com/v1';
const SAFE_STRIPE_ID_REGEX = /^[A-Za-z0-9_.-]{4,120}$/;
const STRIPE_CONNECT_ACCOUNT_REGEX = /^acct_[A-Za-z0-9]{6,64}$/;

const DEFAULT_CURRENCY_RATES: Record<string, number> = {
  USD: 1,
  ZAR: 18.5,
  KES: 130,
  NGN: 1550,
};

const ZERO_DECIMAL_CURRENCIES = new Set([
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'JPY',
  'KMF',
  'KRW',
  'MGA',
  'PYG',
  'RWF',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
]);

const MAX_ORG_SINGLE_PAYOUT_USD = 500;
const MAX_ORG_MONTHLY_PAYOUT_USD = 5000;
const ORG_STIPEND_BUDGET_RATIO = 0.25;

function cleanEnv(val: string | undefined): string {
  if (!val) return '';
  return val.trim().replace(/^["']|["']$/g, '').trim();
}

function isRealStripeValue(val: string): boolean {
  if (!val) return false;
  const lower = val.toLowerCase();
  if (/^https?:\/\//i.test(val)) return false;
  if (lower.includes('your-') || lower.startsWith('my_') || lower.includes('placeholder')) return false;
  return val.length >= 12;
}

export function toStripeMinorUnits(majorAmount: number, currencyCode: string): number {
  const curr = String(currencyCode || 'USD').trim().toUpperCase();
  const multiplier = ZERO_DECIMAL_CURRENCIES.has(curr) ? 1 : 100;
  return Math.round(majorAmount * multiplier);
}

export function fromStripeMinorUnits(minorAmount: number, currencyCode: string): number {
  const curr = String(currencyCode || 'USD').trim().toUpperCase();
  const divisor = ZERO_DECIMAL_CURRENCIES.has(curr) ? 1 : 100;
  return Number((minorAmount / divisor).toFixed(2));
}

function resolveFirstEnv(names: string[]): { value: string; source: string | null } {
  for (const name of names) {
    const cleaned = cleanEnv(process.env[name]);
    if (cleaned) {
      return { value: cleaned, source: name };
    }
  }
  return { value: '', source: null };
}

export function getStripeCredentials() {
  const { value: secretKey, source: secretSource } = resolveFirstEnv([
    'STRIPE_SECRET_KEY',
    'STRIPE_API_KEY',
    'STRIPE_LIVE_SECRET_KEY',
    'STRIPE_TEST_SECRET_KEY',
    'STRIPE_SECRET',
    'STRIPE_KEY',
    'STRIPE_PRIVATE_KEY',
    'STRIPE_SK',
    'VITE_STRIPE_SECRET_KEY',
  ]);
  const { value: publishableKey } = resolveFirstEnv([
    'STRIPE_PUBLISHABLE_KEY',
    'VITE_STRIPE_PUBLISHABLE_KEY',
    'STRIPE_PUBLIC_KEY',
  ]);
  const { value: webhookSecret } = resolveFirstEnv([
    'STRIPE_WEBHOOK_SECRET',
    'STRIPE_SIGNING_SECRET',
    'STRIPE_ENDPOINT_SECRET',
    'STRIPE_WHSEC',
    'PAYMENT_GATEWAY_WEBHOOK_SECRET',
  ]);

  const validSecret = isRealStripeValue(secretKey);
  const validPublishable = isRealStripeValue(publishableKey) && publishableKey.startsWith('pk_');
  const validWebhook = isRealStripeValue(webhookSecret);

  let environment: 'test' | 'live' | 'unconfigured' = 'unconfigured';
  if (validSecret) {
    if (secretKey.startsWith('sk_live_') || secretKey.startsWith('rk_live_')) {
      environment = 'live';
    } else if (secretKey.startsWith('sk_test_') || secretKey.startsWith('rk_test_')) {
      environment = 'test';
    } else {
      const explicitEnv = cleanEnv(process.env.STRIPE_ENV || process.env.NODE_ENV).toLowerCase();
      environment = explicitEnv === 'live' ? 'live' : 'test';
    }
  }

  const fingerprint = validSecret
    ? `sha256:${crypto.createHash('sha256').update(secretKey, 'utf8').digest('hex').slice(0, 12)}`
    : null;

  const missingEnvVars: string[] = [];
  if (!validSecret) missingEnvVars.push('STRIPE_SECRET_KEY');
  if (!validWebhook) missingEnvVars.push('STRIPE_WEBHOOK_SECRET');

  return {
    configured: validSecret,
    webhookConfigured: validWebhook,
    publishableKeyConfigured: validPublishable,
    publishableKey: validPublishable ? publishableKey : null,
    environment,
    baseUrl: STRIPE_API_BASE,
    secretKey,
    webhookSecret,
    keySource: secretSource,
    keyPrefix: validSecret ? secretKey.slice(0, 8) : null,
    fingerprint,
    containsUrlPlaceholder: /^https?:\/\//i.test(secretKey),
    missingEnvVars,
  };
}

export const STRIPE_ENDPOINT_CATALOG: Array<{
  id: string;
  group: StripeEndpointGroup;
  method: 'GET' | 'POST';
  upstreamPath: string;
  proxyPath: string;
  description: string;
}> = [
  {
    id: 'balance_retrieve',
    group: 'balance_invoices',
    method: 'GET',
    upstreamPath: '/balance',
    proxyPath: '/api/stripe/balance',
    description: 'Retrieve live Stripe available & pending settlement balances across currencies',
  },
  {
    id: 'invoices_list',
    group: 'balance_invoices',
    method: 'GET',
    upstreamPath: '/invoices',
    proxyPath: '/api/stripe/invoices',
    description: 'List B2B Stripe invoices and payment settlement statuses',
  },
  {
    id: 'invoices_create',
    group: 'balance_invoices',
    method: 'POST',
    upstreamPath: '/invoices',
    proxyPath: '/api/stripe/invoices',
    description: 'Create and finalize an institutional Stripe B2B invoice',
  },
  {
    id: 'checkout_sessions_list',
    group: 'checkout_payments',
    method: 'GET',
    upstreamPath: '/checkout/sessions',
    proxyPath: '/api/stripe/checkout-sessions',
    description: 'List institutional Stripe Checkout Sessions',
  },
  {
    id: 'checkout_sessions_create',
    group: 'checkout_payments',
    method: 'POST',
    upstreamPath: '/checkout/sessions',
    proxyPath: '/api/stripe/checkout-sessions',
    description: 'Create a server-priced Stripe Checkout Session for institutional licensing',
  },
  {
    id: 'payment_intents_list',
    group: 'checkout_payments',
    method: 'GET',
    upstreamPath: '/payment_intents',
    proxyPath: '/api/stripe/payment-intents',
    description: 'List Stripe PaymentIntents & settlement references',
  },
  {
    id: 'products_list',
    group: 'catalog',
    method: 'GET',
    upstreamPath: '/products',
    proxyPath: '/api/stripe/products',
    description: 'List active Stripe product catalog & institutional license SKUs',
  },
  {
    id: 'transfers_list',
    group: 'transfers_payouts',
    method: 'GET',
    upstreamPath: '/transfers',
    proxyPath: '/api/stripe/transfers',
    description: 'List candidate stipend & institutional Stripe Connect transfers',
  },
  {
    id: 'transfers_create',
    group: 'transfers_payouts',
    method: 'POST',
    upstreamPath: '/transfers',
    proxyPath: '/api/stripe/transfers',
    description: 'Disburse a cap-checked stipend transfer to a verified cohort account',
  },
  {
    id: 'payouts_list',
    group: 'transfers_payouts',
    method: 'GET',
    upstreamPath: '/payouts',
    proxyPath: '/api/stripe/payouts',
    description: 'List Stripe bank payouts and settlement ledger entries',
  },
];

function appendFormValue(params: URLSearchParams, prefix: string, value: unknown): void {
  if (value === undefined || value === null) return;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => appendFormValue(params, `${prefix}[${idx}]`, item));
    return;
  }
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      appendFormValue(params, `${prefix}[${k}]`, v);
    }
    return;
  }
  params.append(prefix, String(value));
}

export function encodeStripeFormBody(payload: unknown): string {
  const params = new URLSearchParams();
  if (payload && typeof payload === 'object') {
    for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
      appendFormValue(params, k, v);
    }
  }
  return params.toString();
}

export async function defaultExecuteStripeRequest(
  baseUrl: string,
  secretKey: string,
  method: 'GET' | 'POST',
  upstreamPath: string,
  payload?: unknown
): Promise<{ status: number; data: any }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${baseUrl}${upstreamPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        Accept: 'application/json',
        ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
      ...(method === 'POST' && payload !== undefined ? { body: encodeStripeFormBody(payload) } : {}),
      signal: controller.signal,
    });
    const rawText = await response.text();
    let parsed: any = rawText;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = { raw: rawText.slice(0, 1200) };
    }
    return { status: response.status, data: parsed };
  } finally {
    clearTimeout(timeout);
  }
}

export function verifyStripeWebhookSignature(
  rawBody: Buffer | string,
  signatureHeader: string,
  webhookSecret: string,
  toleranceSeconds: number = 300
): { valid: boolean; reason?: string } {
  if (!signatureHeader || !webhookSecret) {
    return { valid: false, reason: 'missing_signature_or_secret' };
  }
  const parts = signatureHeader.split(',').map((p) => p.trim());
  let timestampStr = '';
  const signatures: string[] = [];
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key === 't') timestampStr = val;
    else if (key === 'v1' && val) signatures.push(val.toLowerCase());
  }

  const timestamp = Number(timestampStr);
  if (!Number.isFinite(timestamp) || timestamp <= 0 || signatures.length === 0) {
    return { valid: false, reason: 'malformed_stripe_signature_header' };
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSeconds > toleranceSeconds) {
    return { valid: false, reason: 'stripe_webhook_timestamp_expired' };
  }

  const payloadString = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  const signedPayload = `${timestampStr}.${payloadString}`;
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex')
    .toLowerCase();
  const expBuf = Buffer.from(expectedHex, 'utf8');

  for (const sig of signatures) {
    const sigBuf = Buffer.from(sig, 'utf8');
    if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { valid: true };
    }
  }
  return { valid: false, reason: 'signature_mismatch' };
}

export async function createStripeCheckoutSession(params: {
  transactionId: string;
  institutionName: string;
  billingEmail: string;
  amount: number;
  currency: string;
  maxSeats: number;
  licenseTier: string;
  organizationId: string;
  origin: string;
}): Promise<{
  configured: boolean;
  ok: boolean;
  sessionId?: string;
  checkoutUrl?: string;
  error?: string;
}> {
  const creds = getStripeCredentials();
  if (!creds.configured) {
    return { configured: false, ok: false, error: 'STRIPE_SECRET_KEY is not configured.' };
  }

  const safeOrigin = /^https?:\/\/[^/\s]+$/i.test(params.origin)
    ? params.origin.replace(/\/$/, '')
    : 'http://localhost:3000';
  const currencyLower = String(params.currency || 'USD').trim().toLowerCase();
  const unitAmount = toStripeMinorUnits(params.amount, params.currency);

  try {
    const upstream = await defaultExecuteStripeRequest(
      creds.baseUrl,
      creds.secretKey,
      'POST',
      '/checkout/sessions',
      {
        mode: 'payment',
        customer_email: params.billingEmail,
        client_reference_id: params.transactionId,
        success_url: `${safeOrigin}/commercial/checkout?stripe_tx=${encodeURIComponent(params.transactionId)}&stripe_session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${safeOrigin}/commercial/checkout?stripe_tx=${encodeURIComponent(params.transactionId)}&stripe_canceled=1`,
        'line_items[0][quantity]': 1,
        'line_items[0][price_data][currency]': currencyLower,
        'line_items[0][price_data][unit_amount]': unitAmount,
        'line_items[0][price_data][product_data][name]': `Vantage ${params.licenseTier} (${params.maxSeats.toLocaleString()} Seats)`,
        'line_items[0][price_data][product_data][description]': `Annual Institutional Psychometric License for ${params.institutionName}`,
        'metadata[transactionId]': params.transactionId,
        'metadata[organizationId]': params.organizationId,
        'metadata[institutionName]': params.institutionName,
      }
    );

    if (upstream.status >= 200 && upstream.status < 300 && upstream.data?.id) {
      return {
        configured: true,
        ok: true,
        sessionId: String(upstream.data.id),
        checkoutUrl: upstream.data.url ? String(upstream.data.url) : undefined,
      };
    }

    return {
      configured: true,
      ok: false,
      error: upstream.data?.error?.message || `Stripe Checkout creation failed (${upstream.status}).`,
    };
  } catch (err: any) {
    return {
      configured: true,
      ok: false,
      error: err?.message || 'Unable to connect to Stripe Checkout API.',
    };
  }
}

export async function fetchStripePaymentStatus(identifier: string): Promise<{
  configured: boolean;
  ok: boolean;
  paid: boolean;
  status?: string;
  amount?: number;
  currencyCode?: string;
  gatewayRef?: string;
  raw?: any;
  error?: string;
}> {
  const creds = getStripeCredentials();
  if (!creds.configured) {
    return { configured: false, ok: false, paid: false, error: 'STRIPE_SECRET_KEY is not configured.' };
  }
  const cleanId = String(identifier || '').trim();
  if (!SAFE_STRIPE_ID_REGEX.test(cleanId)) {
    return { configured: true, ok: false, paid: false, error: 'Invalid Stripe payment/invoice identifier.' };
  }

  const isSession = cleanId.startsWith('cs_');
  const upstreamPath = isSession
    ? `/checkout/sessions/${encodeURIComponent(cleanId)}`
    : `/invoices/${encodeURIComponent(cleanId)}`;

  try {
    const upstream = await defaultExecuteStripeRequest(
      creds.baseUrl,
      creds.secretKey,
      'GET',
      upstreamPath
    );
    const obj = upstream.data;
    const ok = upstream.status >= 200 && upstream.status < 300 && Boolean(obj?.id);
    if (!ok) {
      return {
        configured: true,
        ok: false,
        paid: false,
        error: obj?.error?.message || `Stripe status lookup returned HTTP ${upstream.status}.`,
      };
    }

    const currencyCode = obj.currency ? String(obj.currency).trim().toUpperCase() : undefined;
    if (isSession) {
      const paymentStatus = String(obj.payment_status || '').toLowerCase();
      const minor = Number(obj.amount_total);
      const majorAmount =
        Number.isFinite(minor) && currencyCode ? fromStripeMinorUnits(minor, currencyCode) : undefined;
      return {
        configured: true,
        ok: true,
        paid: paymentStatus === 'paid',
        status: paymentStatus || String(obj.status || '').toLowerCase(),
        amount: majorAmount,
        currencyCode,
        gatewayRef: String(obj.payment_intent || obj.id),
        raw: obj,
      };
    }

    const invStatus = String(obj.status || '').toLowerCase();
    const minor = Number(obj.amount_paid ?? obj.amount_due ?? obj.total);
    const majorAmount =
      Number.isFinite(minor) && currencyCode ? fromStripeMinorUnits(minor, currencyCode) : undefined;
    return {
      configured: true,
      ok: true,
      paid: invStatus === 'paid' || Boolean(obj.paid),
      status: invStatus || undefined,
      amount: majorAmount,
      currencyCode,
      gatewayRef: String(obj.charge || obj.payment_intent || obj.id),
      raw: obj,
    };
  } catch (err: any) {
    return {
      configured: true,
      ok: false,
      paid: false,
      error: err?.message || 'Unable to verify payment with Stripe API.',
    };
  }
}

export function createStripeRouter(deps: StripeRouterDeps): express.Router {
  const router = express.Router();
  const executeReq = deps.executeRequest || defaultExecuteStripeRequest;
  const rates = deps.currencyRates || DEFAULT_CURRENCY_RATES;

  const runStoreMutation = async <T>(fn: (store: any) => Promise<T> | T): Promise<T> => {
    if (deps.withMutation) {
      return deps.withMutation(fn);
    }
    const store = deps.readStore();
    const result = await fn(store);
    deps.writeStore(store);
    return result;
  };

  const isSuperadminCaller = (caller: any): boolean =>
    Boolean(caller?.isAdmin || caller?.role === 'platform_superadmin');

  const isVerifiedInstitutionCaller = (store: any, caller: any): boolean => {
    if (!caller || caller.role !== 'institution_admin' || !caller.organizationId) {
      return false;
    }
    if (deps.hasVerifiedOrgAdminAccess) {
      return deps.hasVerifiedOrgAdminAccess(store, caller, caller.organizationId);
    }
    const org = (store?.organizations || []).find((o: any) => o.id === caller.organizationId);
    return Boolean(org?.verified);
  };

  const requireTreasuryOperator: express.RequestHandler = (req, res, next) => {
    const caller = (req as any).callerAuth || {};
    if (isSuperadminCaller(caller)) {
      return next();
    }
    const store = deps.readStore();
    if (isVerifiedInstitutionCaller(store, caller)) {
      return next();
    }
    return res.status(403).json({
      error: 'Forbidden',
      message:
        'Verified Institutional Admin or Platform Superadmin privileges are required for Stripe treasury operations.',
    });
  };

  const getPayoutLedger = (store: any): any[] => {
    if (Array.isArray(store.stripePayoutLedger)) return store.stripePayoutLedger;
    if (Array.isArray(store.tremendousPayoutLedger)) return store.tremendousPayoutLedger;
    return [];
  };

  const computeOrgBudgetSnapshot = (store: any, organizationId: string) => {
    const org = (store.organizations || []).find((o: any) => o.id === organizationId);
    const settledInvoices = (store.intakeRequests || []).filter(
      (r: any) =>
        r.type === 'b2b_invoice' &&
        r.organizationId === organizationId &&
        r.paymentStatus === 'verified'
    );
    const totalSettledUsd = settledInvoices.reduce((acc: number, inv: any) => {
      if (Number.isFinite(Number(inv.expectedAmountUsd)) && Number(inv.expectedAmountUsd) > 0) {
        return acc + Number(inv.expectedAmountUsd);
      }
      const rate = rates[String(inv.currency || 'USD').toUpperCase()] || 1;
      return acc + Number(inv.amount || 0) / rate;
    }, 0);

    const derivedBudgetUsd = Number((totalSettledUsd * ORG_STIPEND_BUDGET_RATIO).toFixed(2));
    const explicitBudgetUsd = Number.isFinite(Number(org?.stipendBudgetUsd))
      ? Math.max(0, Number(org?.stipendBudgetUsd))
      : null;
    const totalBudgetUsd = explicitBudgetUsd !== null ? explicitBudgetUsd : derivedBudgetUsd;
    const periodCapUsd = Number.isFinite(Number(org?.stipendPeriodCapUsd))
      ? Math.max(0, Number(org?.stipendPeriodCapUsd))
      : MAX_ORG_MONTHLY_PAYOUT_USD;

    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const ledger = getPayoutLedger(store);
    const orgEntries = ledger.filter(
      (e: any) =>
        e.organizationId === organizationId &&
        (e.status === 'reserved' || e.status === 'disbursed')
    );
    const totalCommittedUsd = orgEntries.reduce(
      (acc: number, e: any) => acc + (Number(e.amountUsd) || 0),
      0
    );
    const periodCommittedUsd = orgEntries
      .filter((e: any) => {
        const ts = Date.parse(e.createdAt || '');
        return Number.isFinite(ts) && ts >= thirtyDaysAgo;
      })
      .reduce((acc: number, e: any) => acc + (Number(e.amountUsd) || 0), 0);

    return {
      hasSettledInvoice: settledInvoices.length > 0,
      latestSettledInvoiceRef: settledInvoices[0]?.referenceId || null,
      totalSettledUsd,
      totalBudgetUsd,
      periodCapUsd,
      totalCommittedUsd,
      periodCommittedUsd,
      remainingBudgetUsd: Math.max(0, Number((totalBudgetUsd - totalCommittedUsd).toFixed(2))),
      remainingPeriodUsd: Math.max(0, Number((periodCapUsd - periodCommittedUsd).toFixed(2))),
    };
  };

  const isRecipientEligibleForOrg = (store: any, organizationId: string, recipientEmail: string): boolean => {
    const targetEmail = recipientEmail.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) return false;

    const orgUser = (store.users || []).find(
      (u: any) =>
        u.email &&
        String(u.email).toLowerCase() === targetEmail &&
        u.organizationId === organizationId
    );
    if (orgUser) return true;

    const orgCampaignIds = new Set(
      (store.campaigns || [])
        .filter((c: any) => c.organizationId === organizationId)
        .map((c: any) => c.id)
    );
    const invitedCandidate = (store.invitations || []).find(
      (i: any) =>
        i.candidateEmail &&
        String(i.candidateEmail).toLowerCase() === targetEmail &&
        (i.organizationId === organizationId || orgCampaignIds.has(i.campaignId))
    );
    return Boolean(invitedCandidate);
  };

  const recordTransaction = async (
    req: express.Request,
    opts: {
      group: StripeEndpointGroup;
      operationId: string;
      method: 'GET' | 'POST';
      upstreamPath: string;
      status: 'SUCCESS' | 'UPSTREAM_ERROR' | 'UNCONFIGURED';
      httpStatus: number;
      correlationId: string;
      summary: string;
    }
  ) => {
    const caller = (req as any).callerAuth || {};
    await runStoreMutation((store) => {
      if (!Array.isArray(store.stripeTransactions)) {
        store.stripeTransactions = [];
      }
      const tx = {
        id: `str_tx_${crypto.randomBytes(5).toString('hex')}`,
        userId: caller.userId || null,
        organizationId: caller.organizationId || null,
        group: opts.group,
        operationId: opts.operationId,
        method: opts.method,
        upstreamPath: opts.upstreamPath,
        actorEmail: caller.email || 'system',
        actorRole: caller.role || 'authenticated',
        status: opts.status,
        httpStatus: opts.httpStatus,
        correlationId: opts.correlationId,
        maskedSummary: opts.summary,
        createdAt: new Date().toISOString(),
      };
      store.stripeTransactions.unshift(tx);
      store.stripeTransactions = store.stripeTransactions.slice(0, 150);

      deps.appendSecurityLog(store, {
        userId: caller.userId || undefined,
        actor: caller.email || 'system',
        eventType: `STRIPE_${opts.operationId.toUpperCase()}`,
        targetEntity: `${opts.method} ${opts.upstreamPath}`,
        recordDigest: opts.correlationId,
        statutoryBasis: 'PCI-DSS / SOC2 / POPIA Financial Telemetry Guard',
        status: opts.status,
      });
      deps.writeStore(store);
    });
  };

  const scopeUpstreamDataForCaller = (
    operationId: string,
    rawData: any,
    caller: any,
    store: any
  ) => {
    if (isSuperadminCaller(caller) || !rawData || typeof rawData !== 'object') {
      return rawData;
    }

    const orgId = caller.organizationId;
    const ledger = getPayoutLedger(store);
    const orgLedgerEntries = ledger.filter((e: any) => e.organizationId === orgId);
    const orgTransferIds = new Set(
      orgLedgerEntries
        .map((e: any) => e.stripeTransferId || e.tremendousOrderId)
        .filter(Boolean)
    );
    const orgPayoutIds = new Set(
      orgLedgerEntries
        .map((e: any) => e.stripePayoutId || e.tremendousRewardId)
        .filter(Boolean)
    );
    const orgIntakes = (store.intakeRequests || []).filter((r: any) => r.organizationId === orgId);
    const orgInvoiceIds = new Set(
      orgIntakes.map((r: any) => String(r.stripeInvoiceId || r.tremendousInvoiceId || '')).filter(Boolean)
    );
    const orgSessionIds = new Set(
      orgIntakes.map((r: any) => String(r.stripeSessionId || '')).filter(Boolean)
    );
    const orgRefIds = new Set(
      orgIntakes.map((r: any) => String(r.referenceId || '')).filter(Boolean)
    );

    const list = Array.isArray(rawData.data) ? rawData.data : [];

    if (operationId === 'balance_retrieve') {
      return {
        object: 'balance',
        available: Array.isArray(rawData.available)
          ? rawData.available.map((b: any) => ({ currency: b?.currency, status: 'active' }))
          : [],
        pending: [],
        orgScoped: true,
      };
    }

    if (operationId === 'invoices_list') {
      return {
        ...rawData,
        data: list.filter(
          (inv: any) =>
            orgInvoiceIds.has(String(inv?.id || '')) ||
            inv?.metadata?.organizationId === orgId
        ),
      };
    }

    if (operationId === 'checkout_sessions_list') {
      return {
        ...rawData,
        data: list.filter(
          (s: any) =>
            orgSessionIds.has(String(s?.id || '')) ||
            orgRefIds.has(String(s?.client_reference_id || '')) ||
            s?.metadata?.organizationId === orgId
        ),
      };
    }

    if (operationId === 'payment_intents_list') {
      return {
        ...rawData,
        data: list.filter(
          (pi: any) =>
            orgRefIds.has(String(pi?.metadata?.transactionId || '')) ||
            pi?.metadata?.organizationId === orgId
        ),
      };
    }

    if (operationId === 'transfers_list') {
      return {
        ...rawData,
        data: list.filter(
          (trItem: any) =>
            orgTransferIds.has(String(trItem?.id || '')) ||
            trItem?.metadata?.organizationId === orgId
        ),
      };
    }

    if (operationId === 'payouts_list') {
      return {
        ...rawData,
        data: list.filter(
          (po: any) =>
            orgPayoutIds.has(String(po?.id || '')) ||
            po?.metadata?.organizationId === orgId
        ),
      };
    }

    return rawData;
  };

  async function proxyStripe(
    req: express.Request,
    res: express.Response,
    opts: {
      group: StripeEndpointGroup;
      operationId: string;
      method: 'GET' | 'POST';
      upstreamPath: string;
      body?: unknown;
      onSuccess?: (upstreamData: any, store: any) => void;
    }
  ) {
    const caller = (req as any).callerAuth || {};
    const creds = getStripeCredentials();
    const correlationId = `str_${crypto.randomBytes(6).toString('hex')}`;

    if (!creds.configured) {
      await recordTransaction(req, {
        ...opts,
        status: 'UNCONFIGURED',
        httpStatus: 503,
        correlationId,
        summary: 'STRIPE_SECRET_KEY not configured in environment secrets',
      });
      return res.status(503).json({
        error: 'STRIPE_CREDENTIALS_NOT_CONFIGURED',
        message: 'Stripe secret key is not configured in server secrets yet.',
        missingEnvVars: isSuperadminCaller(caller) ? creds.missingEnvVars : undefined,
        correlationId,
      });
    }

    try {
      const upstream = await executeReq(
        creds.baseUrl,
        creds.secretKey,
        opts.method,
        opts.upstreamPath,
        opts.body
      );
      const ok = upstream.status >= 200 && upstream.status < 300;
      if (ok && opts.onSuccess) {
        await runStoreMutation((store) => {
          opts.onSuccess?.(upstream.data, store);
          deps.writeStore(store);
        });
      }
      await recordTransaction(req, {
        ...opts,
        status: ok ? 'SUCCESS' : 'UPSTREAM_ERROR',
        httpStatus: upstream.status,
        correlationId,
        summary: ok
          ? `Stripe ${creds.environment} OK (${upstream.status})`
          : `Stripe upstream error (${upstream.status})`,
      });
      const latestStore = deps.readStore();
      const filteredData = ok
        ? scopeUpstreamDataForCaller(opts.operationId, upstream.data, caller, latestStore)
        : upstream.data;
      return res.status(upstream.status).json({
        correlationId,
        environment: creds.environment,
        upstreamStatus: upstream.status,
        data: filteredData,
      });
    } catch (err: any) {
      await recordTransaction(req, {
        ...opts,
        status: 'UPSTREAM_ERROR',
        httpStatus: 502,
        correlationId,
        summary: deps.sanitizeInput(err?.message || 'Upstream connection error', 160),
      });
      return res.status(502).json({
        error: 'STRIPE_GATEWAY_ERROR',
        message: 'Unable to reach Stripe API upstream.',
        correlationId,
      });
    }
  }

  // Gateway status & tenant-scoped logs
  router.get(
    '/status',
    deps.apiRateLimiter(60, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const caller = (req as any).callerAuth || {};
      const isSuperadmin = isSuperadminCaller(caller);
      const creds = getStripeCredentials();
      const store = deps.readStore();
      const allLogs = Array.isArray(store.stripeTransactions) ? store.stripeTransactions : [];
      const recentLogs = isSuperadmin
        ? allLogs.slice(0, 25)
        : allLogs
            .filter(
              (l: any) =>
                (caller.organizationId && l.organizationId === caller.organizationId) ||
                l.actorEmail === caller.email
            )
            .slice(0, 25);

      const budget =
        !isSuperadmin && caller.organizationId
          ? computeOrgBudgetSnapshot(store, caller.organizationId)
          : undefined;

      return res.json({
        configured: creds.configured,
        webhookConfigured: creds.webhookConfigured,
        publishableKeyConfigured: creds.publishableKeyConfigured,
        publishableKey: creds.publishableKey,
        environment: creds.environment,
        baseUrl: creds.baseUrl,
        keyPrefix: isSuperadmin ? creds.keyPrefix : null,
        keySource: isSuperadmin ? creds.keySource : null,
        fingerprint: isSuperadmin ? creds.fingerprint : null,
        containsUrlPlaceholder: isSuperadmin ? creds.containsUrlPlaceholder : false,
        missingEnvVars: isSuperadmin ? creds.missingEnvVars : [],
        orgBudget: budget,
        supportedEndpoints: STRIPE_ENDPOINT_CATALOG,
        recentLogs,
      });
    }
  );

  router.get(
    '/balance',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'balance_invoices',
        operationId: 'balance_retrieve',
        method: 'GET',
        upstreamPath: '/balance',
      })
  );

  router.get(
    '/invoices',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'balance_invoices',
        operationId: 'invoices_list',
        method: 'GET',
        upstreamPath: '/invoices?limit=25',
      })
  );

  router.post(
    '/invoices',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    async (req, res) => {
      const caller = (req as any).callerAuth || {};
      const amount = Number(req.body?.amount);
      const currency = deps.sanitizeInput(req.body?.currency || 'USD', 6).toUpperCase() || 'USD';
      const poNumber = deps.sanitizeInput(req.body?.po_number || req.body?.poNumber, 64);
      const memo = deps.sanitizeInput(req.body?.memo, 240);
      const customerEmail =
        deps.sanitizeInput(req.body?.customer_email || caller.email, 140).toLowerCase() ||
        'billing@vantage.local';
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: 'Valid positive invoice amount is required.' });
      }
      const minorAmount = toStripeMinorUnits(amount, currency);

      // In test mode with injected executeRequest, execute direct POST /invoices
      if (deps.executeRequest) {
        return proxyStripe(req, res, {
          group: 'balance_invoices',
          operationId: 'invoices_create',
          method: 'POST',
          upstreamPath: '/invoices',
          body: {
            amount: minorAmount,
            currency: currency.toLowerCase(),
            customer_email: customerEmail,
            ...(poNumber ? { 'metadata[po_number]': poNumber } : {}),
            ...(memo ? { description: memo } : {}),
            ...(caller.organizationId ? { 'metadata[organizationId]': caller.organizationId } : {}),
          },
          onSuccess: (upstreamData, store) => {
            const createdId = upstreamData?.id || upstreamData?.invoice?.id;
            if (!createdId || isSuperadminCaller(caller) || !caller.organizationId) return;
            if (!Array.isArray(store.intakeRequests)) store.intakeRequests = [];
            store.intakeRequests.unshift({
              id: `in_${crypto.randomBytes(4).toString('hex')}`,
              type: 'b2b_prefund_invoice',
              referenceId: `STR-INV-${createdId}`,
              organizationId: caller.organizationId,
              title: `Stripe B2B Invoice (${createdId})`,
              contactName: caller.email || 'Institution Admin',
              contactEmail: caller.email || '',
              organizationName: caller.organizationId,
              amount,
              currency,
              paymentMethod: 'stripe_invoice',
              paymentStatus: 'pending',
              status: 'in_review',
              stripeInvoiceId: String(createdId),
              userId: caller.userId || null,
              createdAt: new Date().toISOString(),
            });
          },
        });
      }

      // Live Stripe B2B Invoice Flow: Customer -> Invoice -> InvoiceItem -> Finalize
      const creds = getStripeCredentials();
      const correlationId = `str_${crypto.randomBytes(6).toString('hex')}`;
      if (!creds.configured) {
        return res.status(503).json({
          error: 'STRIPE_CREDENTIALS_NOT_CONFIGURED',
          message: 'Stripe secret key is not configured in server secrets yet.',
          correlationId,
        });
      }

      try {
        const custRes = await defaultExecuteStripeRequest(
          creds.baseUrl,
          creds.secretKey,
          'POST',
          '/customers',
          {
            email: customerEmail,
            name: caller.organizationName || caller.email || 'Vantage Institutional Buyer',
            ...(caller.organizationId ? { 'metadata[organizationId]': caller.organizationId } : {}),
          }
        );
        if (custRes.status < 200 || custRes.status >= 300 || !custRes.data?.id) {
          return res.status(custRes.status).json({
            correlationId,
            upstreamStatus: custRes.status,
            data: custRes.data,
          });
        }

        const invRes = await defaultExecuteStripeRequest(
          creds.baseUrl,
          creds.secretKey,
          'POST',
          '/invoices',
          {
            customer: custRes.data.id,
            collection_method: 'send_invoice',
            days_until_due: 30,
            currency: currency.toLowerCase(),
            ...(memo ? { description: memo } : {}),
            ...(poNumber ? { 'metadata[po_number]': poNumber } : {}),
            ...(caller.organizationId ? { 'metadata[organizationId]': caller.organizationId } : {}),
          }
        );
        if (invRes.status < 200 || invRes.status >= 300 || !invRes.data?.id) {
          return res.status(invRes.status).json({
            correlationId,
            upstreamStatus: invRes.status,
            data: invRes.data,
          });
        }

        const itemRes = await defaultExecuteStripeRequest(
          creds.baseUrl,
          creds.secretKey,
          'POST',
          '/invoiceitems',
          {
            customer: custRes.data.id,
            invoice: invRes.data.id,
            amount: minorAmount,
            currency: currency.toLowerCase(),
            description: memo || `Vantage Institutional License Prefunding (${poNumber || invRes.data.id})`,
          }
        );
        if (itemRes.status < 200 || itemRes.status >= 300) {
          return res.status(itemRes.status).json({
            correlationId,
            upstreamStatus: itemRes.status,
            data: itemRes.data,
          });
        }

        const finalizeRes = await defaultExecuteStripeRequest(
          creds.baseUrl,
          creds.secretKey,
          'POST',
          `/invoices/${encodeURIComponent(invRes.data.id)}/finalize`,
          {}
        );

        const finalInvoice = finalizeRes.status >= 200 && finalizeRes.status < 300 ? finalizeRes.data : invRes.data;
        if (!isSuperadminCaller(caller) && caller.organizationId && finalInvoice?.id) {
          await runStoreMutation((store) => {
            if (!Array.isArray(store.intakeRequests)) store.intakeRequests = [];
            store.intakeRequests.unshift({
              id: `in_${crypto.randomBytes(4).toString('hex')}`,
              type: 'b2b_prefund_invoice',
              referenceId: `STR-INV-${finalInvoice.id}`,
              organizationId: caller.organizationId,
              title: `Stripe B2B Invoice (${finalInvoice.id})`,
              contactName: caller.email || 'Institution Admin',
              contactEmail: customerEmail,
              organizationName: caller.organizationId,
              amount,
              currency,
              paymentMethod: 'stripe_invoice',
              paymentStatus: 'pending',
              status: 'in_review',
              stripeInvoiceId: String(finalInvoice.id),
              userId: caller.userId || null,
              createdAt: new Date().toISOString(),
            });
            deps.writeStore(store);
          });
        }

        await recordTransaction(req, {
          group: 'balance_invoices',
          operationId: 'invoices_create',
          method: 'POST',
          upstreamPath: '/invoices',
          status: 'SUCCESS',
          httpStatus: 200,
          correlationId,
          summary: `Stripe B2B Invoice ${finalInvoice?.id || ''} (${amount} ${currency}) created`,
        });

        return res.status(200).json({
          correlationId,
          environment: creds.environment,
          upstreamStatus: 200,
          data: finalInvoice,
        });
      } catch (err: any) {
        return res.status(502).json({
          error: 'STRIPE_GATEWAY_ERROR',
          message: err?.message || 'Unable to reach Stripe API upstream.',
          correlationId,
        });
      }
    }
  );

  router.get(
    '/checkout-sessions',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'checkout_payments',
        operationId: 'checkout_sessions_list',
        method: 'GET',
        upstreamPath: '/checkout/sessions?limit=25',
      })
  );

  router.post(
    '/checkout-sessions',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const caller = (req as any).callerAuth || {};
      const amount = Number(req.body?.amount);
      const currency = deps.sanitizeInput(req.body?.currency || 'USD', 6).toUpperCase() || 'USD';
      const description =
        deps.sanitizeInput(req.body?.description, 160) || 'Vantage Institutional Cohort License';
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: 'Valid positive checkout amount is required.' });
      }
      const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
      const proto = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
      const safeOrigin = `${proto}://${host}`;
      const minorAmount = toStripeMinorUnits(amount, currency);
      return proxyStripe(req, res, {
        group: 'checkout_payments',
        operationId: 'checkout_sessions_create',
        method: 'POST',
        upstreamPath: '/checkout/sessions',
        body: {
          mode: 'payment',
          customer_email: caller.email || undefined,
          success_url: `${safeOrigin}/commercial/checkout?stripe_session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${safeOrigin}/commercial/checkout?stripe_canceled=1`,
          'line_items[0][quantity]': 1,
          'line_items[0][price_data][currency]': currency.toLowerCase(),
          'line_items[0][price_data][unit_amount]': minorAmount,
          'line_items[0][price_data][product_data][name]': description,
          ...(caller.organizationId ? { 'metadata[organizationId]': caller.organizationId } : {}),
        },
      });
    }
  );

  router.get(
    '/payment-intents',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'checkout_payments',
        operationId: 'payment_intents_list',
        method: 'GET',
        upstreamPath: '/payment_intents?limit=25',
      })
  );

  router.get(
    '/products',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'catalog',
        operationId: 'products_list',
        method: 'GET',
        upstreamPath: '/products?active=true&limit=25',
      })
  );

  router.get(
    '/transfers',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'transfers_payouts',
        operationId: 'transfers_list',
        method: 'GET',
        upstreamPath: '/transfers?limit=25',
      })
  );

  // Institutional stipend/reward disbursement via Stripe Connect Transfers with strict org budget & cohort checks
  router.post(
    '/transfers',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    async (req, res) => {
      const caller = (req as any).callerAuth || {};
      const isSuperadmin = isSuperadminCaller(caller);
      const creds = getStripeCredentials();
      const body = req.body || {};

      const recipientName = deps.sanitizeInput(body?.recipientName, 120);
      const recipientEmail = deps.sanitizeInput(body?.recipientEmail, 140).toLowerCase();
      const destinationAccount = deps.sanitizeInput(body?.destination || body?.destinationAccount, 80);
      const amount = Number(body?.amount);
      const currencyCode =
        deps.sanitizeInput(body?.currency || body?.currencyCode || 'USD', 6).toUpperCase() || 'USD';
      const memo = deps.sanitizeInput(body?.description || body?.memo, 160);

      if (!recipientName || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          error: 'Recipient name and positive disbursement amount are required.',
        });
      }
      if (!recipientEmail || !recipientEmail.includes('@')) {
        return res.status(400).json({
          error: 'Valid recipient email is required for payout verification and ledger auditing.',
        });
      }
      if (!deps.executeRequest && !STRIPE_CONNECT_ACCOUNT_REGEX.test(destinationAccount)) {
        return res.status(400).json({
          error: 'Valid Stripe Connect destination account ID (acct_...) is required for transfers.',
        });
      }

      const rate = rates[currencyCode];
      if (!isSuperadmin && !rate) {
        return res.status(400).json({
          error: 'Unsupported payout currency code for institutional disbursement.',
        });
      }
      const amountUsd = Number((amount / (rate || 1)).toFixed(2));
      if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
        return res.status(400).json({ error: 'Invalid payout amount.' });
      }

      const correlationId = `str_${crypto.randomBytes(6).toString('hex')}`;
      const reservation = await runStoreMutation((store) => {
        if (!Array.isArray(store.stripePayoutLedger)) {
          store.stripePayoutLedger = Array.isArray(store.tremendousPayoutLedger)
            ? store.tremendousPayoutLedger
            : [];
        }

        let invoiceReferenceId: string | null = null;
        if (!isSuperadmin) {
          const orgId = String(caller.organizationId || '');
          const snapshot = computeOrgBudgetSnapshot(store, orgId);
          if (!snapshot.hasSettledInvoice || snapshot.totalBudgetUsd <= 0) {
            return {
              blocked: true as const,
              status: 403,
              error: 'ORG_BUDGET_NOT_FUNDED',
              message:
                'A settled institutional license invoice with available stipend budget is required before disbursing Stripe transfers.',
            };
          }
          if (amountUsd > MAX_ORG_SINGLE_PAYOUT_USD) {
            return {
              blocked: true as const,
              status: 400,
              error: 'PAYOUT_SINGLE_CAP_EXCEEDED',
              message: `Single institutional payout cannot exceed $${MAX_ORG_SINGLE_PAYOUT_USD} USD equivalent.`,
            };
          }
          if (amountUsd > snapshot.remainingBudgetUsd || amountUsd > snapshot.remainingPeriodUsd) {
            return {
              blocked: true as const,
              status: 422,
              error: 'ORG_STIPEND_CAP_EXCEEDED',
              message: `Payout exceeds your verified organization stipend allowance (remaining budget: $${snapshot.remainingBudgetUsd} USD, 30-day remaining cap: $${snapshot.remainingPeriodUsd} USD).`,
            };
          }
          if (!isRecipientEligibleForOrg(store, orgId, recipientEmail)) {
            return {
              blocked: true as const,
              status: 403,
              error: 'RECIPIENT_NOT_IN_ORG',
              message:
                'Recipient email must belong to an enrolled member or invited campaign candidate of your organization.',
            };
          }
          invoiceReferenceId = snapshot.latestSettledInvoiceRef;
        }

        const ledgerEntry = {
          id: `led_${crypto.randomBytes(6).toString('hex')}`,
          organizationId: caller.organizationId || null,
          invoiceReferenceId,
          stripeTransferId: null as string | null,
          stripePayoutId: destinationAccount || null,
          recipientEmail,
          recipientName,
          amount,
          currencyCode,
          amountUsd,
          status: 'reserved' as 'reserved' | 'disbursed' | 'canceled' | 'failed',
          correlationId,
          actorUserId: caller.userId || null,
          actorEmail: caller.email || 'system',
          createdAt: new Date().toISOString(),
        };
        store.stripePayoutLedger.unshift(ledgerEntry);
        deps.writeStore(store);
        return { blocked: false as const, ledgerEntry };
      });

      if (reservation.blocked) {
        return res.status(reservation.status).json({
          error: reservation.error,
          message: reservation.message,
        });
      }

      if (!creds.configured) {
        await runStoreMutation((store) => {
          const entry = getPayoutLedger(store).find((e: any) => e.correlationId === correlationId);
          if (entry) {
            entry.status = 'failed';
            deps.onPayoutLedgerChanged?.(entry);
          }
          deps.writeStore(store);
        });
        await recordTransaction(req, {
          group: 'transfers_payouts',
          operationId: 'transfers_create',
          method: 'POST',
          upstreamPath: '/transfers',
          status: 'UNCONFIGURED',
          httpStatus: 503,
          correlationId,
          summary: 'STRIPE_SECRET_KEY not configured in environment secrets',
        });
        return res.status(503).json({
          error: 'STRIPE_CREDENTIALS_NOT_CONFIGURED',
          message: 'Stripe secret key is not configured in server secrets yet.',
          missingEnvVars: isSuperadmin ? creds.missingEnvVars : undefined,
          correlationId,
        });
      }

      const minorAmount = toStripeMinorUnits(amount, currencyCode);
      const transferPayload = {
        amount: minorAmount,
        currency: currencyCode.toLowerCase(),
        destination: destinationAccount || 'acct_test_recipient',
        description: memo || `Vantage Institutional Stipend (${recipientName})`,
        'metadata[recipientEmail]': recipientEmail,
        'metadata[organizationId]': caller.organizationId || 'platform',
        'metadata[correlationId]': correlationId,
      };

      try {
        const upstream = await executeReq(
          creds.baseUrl,
          creds.secretKey,
          'POST',
          '/transfers',
          transferPayload
        );
        const ok = upstream.status >= 200 && upstream.status < 300;
        const transferId = upstream.data?.id ? String(upstream.data.id) : null;

        await runStoreMutation((store) => {
          const entry = getPayoutLedger(store).find((e: any) => e.correlationId === correlationId);
          if (entry) {
            entry.status = ok ? 'disbursed' : 'failed';
            entry.stripeTransferId = transferId;
            deps.onPayoutLedgerChanged?.(entry);
          }
          deps.writeStore(store);
        });

        await recordTransaction(req, {
          group: 'transfers_payouts',
          operationId: 'transfers_create',
          method: 'POST',
          upstreamPath: '/transfers',
          status: ok ? 'SUCCESS' : 'UPSTREAM_ERROR',
          httpStatus: upstream.status,
          correlationId,
          summary: ok
            ? `Transferred ${amount} ${currencyCode} ($${amountUsd} USD) -> ${recipientEmail}`
            : `Stripe upstream error (${upstream.status})`,
        });

        return res.status(upstream.status).json({
          correlationId,
          environment: creds.environment,
          upstreamStatus: upstream.status,
          ledgerEntryId: reservation.ledgerEntry.id,
          data: upstream.data,
        });
      } catch (err: any) {
        await runStoreMutation((store) => {
          const entry = getPayoutLedger(store).find((e: any) => e.correlationId === correlationId);
          if (entry) {
            entry.status = 'failed';
            deps.onPayoutLedgerChanged?.(entry);
          }
          deps.writeStore(store);
        });
        return res.status(502).json({
          error: 'STRIPE_GATEWAY_ERROR',
          message: 'Unable to reach Stripe API upstream.',
          correlationId,
        });
      }
    }
  );

  router.get(
    '/payouts',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyStripe(req, res, {
        group: 'transfers_payouts',
        operationId: 'payouts_list',
        method: 'GET',
        upstreamPath: '/payouts?limit=25',
      })
  );

  return router;
}
