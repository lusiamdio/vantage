/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Server-side Tremendous API v2 Proxy & Institutional Treasury Gateway
 * Supports:
 * - Sandbox (https://testflight.tremendous.com/api/v2) & Production (https://api.tremendous.com/api/v2)
 * - Funding Sources (/funding_sources)
 * - Catalog Products (/products) & Campaigns (/campaigns)
 * - Payout & Reward Orders (/orders) with per-org budgets, recipient verification, and payout ledger
 * - Reward Lifecycle & Redemption Links (/rewards, /rewards/{id}/generate_link, /resend, /cancel)
 * - Commercial B2B Invoices (/invoices)
 */

import express from 'express';
import crypto from 'crypto';

export type TremendousEndpointGroup =
  | 'funding_invoices'
  | 'orders'
  | 'catalog_campaigns'
  | 'rewards';

export interface TremendousRouterDeps {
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
    apiKey: string,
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

const ALLOWED_TREMENDOUS_HOSTS = new Set([
  'testflight.tremendous.com',
  'api.tremendous.com',
  'www.tremendous.com',
]);

const SAFE_ID_REGEX = /^[A-Za-z0-9_.-]{1,100}$/;
const DEFAULT_CURRENCY_RATES: Record<string, number> = {
  USD: 1,
  ZAR: 18.5,
  KES: 130,
  NGN: 1550,
};
const MAX_ORG_SINGLE_PAYOUT_USD = 500;
const MAX_ORG_MONTHLY_PAYOUT_USD = 5000;
const ORG_STIPEND_BUDGET_RATIO = 0.25;

function cleanEnv(val: string | undefined): string {
  if (!val) return '';
  return val.trim().replace(/^["']|["']$/g, '').trim();
}

function resolveTremendousApiKey(): { apiKey: string; source: string | null } {
  const candidates: Array<[string, string | undefined]> = [
    ['TREMENDOUS_API_KEY', process.env.TREMENDOUS_API_KEY],
    ['TREMENDOUS_SANDBOX_API_KEY', process.env.TREMENDOUS_SANDBOX_API_KEY],
    ['TREMENDOUS_PRODUCTION_API_KEY', process.env.TREMENDOUS_PRODUCTION_API_KEY],
    ['TREMENDOUS_ACCESS_TOKEN', process.env.TREMENDOUS_ACCESS_TOKEN],
    ['TREMENDOUS_TOKEN', process.env.TREMENDOUS_TOKEN],
    ['TREMENDOUS_KEY', process.env.TREMENDOUS_KEY],
  ];
  for (const [name, raw] of candidates) {
    const cleaned = cleanEnv(raw);
    if (cleaned) return { apiKey: cleaned, source: name };
  }
  return { apiKey: '', source: null };
}

function resolveTremendousBaseUrl(apiKey: string): {
  baseUrl: string;
  environment: 'sandbox' | 'production';
} {
  const explicitUrl = cleanEnv(process.env.TREMENDOUS_BASE_URL);
  const explicitEnv = cleanEnv(process.env.TREMENDOUS_ENV || process.env.TREMENDOUS_ENVIRONMENT).toLowerCase();

  if (explicitUrl) {
    try {
      const parsed = new URL(explicitUrl);
      if (parsed.protocol === 'https:' && ALLOWED_TREMENDOUS_HOSTS.has(parsed.hostname)) {
        const isSandbox = parsed.hostname === 'testflight.tremendous.com';
        return {
          baseUrl: `https://${parsed.hostname}/api/v2`,
          environment: isSandbox ? 'sandbox' : 'production',
        };
      }
    } catch {
      // fall through to environment detection
    }
  }

  if (explicitEnv === 'production' || explicitEnv === 'prod') {
    return { baseUrl: 'https://api.tremendous.com/api/v2', environment: 'production' };
  }
  if (explicitEnv === 'sandbox' || explicitEnv === 'testflight' || explicitEnv === 'test') {
    return { baseUrl: 'https://testflight.tremendous.com/api/v2', environment: 'sandbox' };
  }

  if (apiKey.startsWith('PROD_')) {
    return { baseUrl: 'https://api.tremendous.com/api/v2', environment: 'production' };
  }
  return { baseUrl: 'https://testflight.tremendous.com/api/v2', environment: 'sandbox' };
}

export function getTremendousCredentials() {
  const { apiKey, source } = resolveTremendousApiKey();
  const looksLikeUrl = /^https?:\/\//i.test(apiKey);
  const lower = apiKey.toLowerCase();
  const validKey = Boolean(
    apiKey &&
      !looksLikeUrl &&
      !lower.includes('your-') &&
      !lower.startsWith('my_') &&
      !lower.includes('placeholder') &&
      apiKey.length >= 12
  );
  const { baseUrl, environment } = resolveTremendousBaseUrl(apiKey);
  const fundingSourceId = cleanEnv(process.env.TREMENDOUS_FUNDING_SOURCE_ID) || 'balance';
  const campaignId = cleanEnv(process.env.TREMENDOUS_CAMPAIGN_ID) || '';
  const fingerprint = validKey
    ? `sha256:${crypto.createHash('sha256').update(apiKey, 'utf8').digest('hex').slice(0, 12)}`
    : null;

  const missingEnvVars: string[] = [];
  if (!validKey) {
    missingEnvVars.push('TREMENDOUS_API_KEY');
  }

  return {
    configured: validKey,
    environment: validKey ? environment : ('unconfigured' as const),
    baseUrl,
    apiKey,
    keySource: source,
    keyPrefix: validKey ? apiKey.slice(0, 5) : null,
    containsUrlPlaceholder: looksLikeUrl,
    fingerprint,
    fundingSourceId,
    campaignId,
    missingEnvVars,
  };
}

export const TREMENDOUS_ENDPOINT_CATALOG: Array<{
  id: string;
  group: TremendousEndpointGroup;
  method: 'GET' | 'POST';
  upstreamPath: string;
  proxyPath: string;
  description: string;
}> = [
  {
    id: 'funding_sources_list',
    group: 'funding_invoices',
    method: 'GET',
    upstreamPath: '/funding_sources',
    proxyPath: '/api/tremendous/funding-sources',
    description: 'List active Tremendous wallet & invoice funding sources and balances',
  },
  {
    id: 'invoices_list',
    group: 'funding_invoices',
    method: 'GET',
    upstreamPath: '/invoices',
    proxyPath: '/api/tremendous/invoices',
    description: 'List B2B funding invoices & settlement records',
  },
  {
    id: 'invoices_create',
    group: 'funding_invoices',
    method: 'POST',
    upstreamPath: '/invoices',
    proxyPath: '/api/tremendous/invoices',
    description: 'Create an institutional pre-funding invoice on Tremendous',
  },
  {
    id: 'orders_list',
    group: 'orders',
    method: 'GET',
    upstreamPath: '/orders',
    proxyPath: '/api/tremendous/orders',
    description: 'List recent reward & payout orders',
  },
  {
    id: 'orders_create',
    group: 'orders',
    method: 'POST',
    upstreamPath: '/orders',
    proxyPath: '/api/tremendous/orders',
    description: 'Create and disburse a reward / stipend payout order',
  },
  {
    id: 'products_list',
    group: 'catalog_campaigns',
    method: 'GET',
    upstreamPath: '/products',
    proxyPath: '/api/tremendous/products',
    description: 'Browse 2,000+ global payout products (prepaid cards, bank, mobile, gift cards)',
  },
  {
    id: 'campaigns_list',
    group: 'catalog_campaigns',
    method: 'GET',
    upstreamPath: '/campaigns',
    proxyPath: '/api/tremendous/campaigns',
    description: 'List configured Tremendous reward campaigns',
  },
  {
    id: 'rewards_list',
    group: 'rewards',
    method: 'GET',
    upstreamPath: '/rewards',
    proxyPath: '/api/tremendous/rewards',
    description: 'List issued individual candidate/recipient rewards',
  },
  {
    id: 'reward_generate_link',
    group: 'rewards',
    method: 'POST',
    upstreamPath: '/rewards/{id}/generate_link',
    proxyPath: '/api/tremendous/rewards/:id/generate-link',
    description: 'Generate a direct claim/redemption URL for an issued reward',
  },
  {
    id: 'reward_resend',
    group: 'rewards',
    method: 'POST',
    upstreamPath: '/rewards/{id}/resend',
    proxyPath: '/api/tremendous/rewards/:id/resend',
    description: 'Resend a reward delivery email/notification to recipient',
  },
  {
    id: 'reward_cancel',
    group: 'rewards',
    method: 'POST',
    upstreamPath: '/rewards/{id}/cancel',
    proxyPath: '/api/tremendous/rewards/:id/cancel',
    description: 'Cancel an unclaimed reward and return funds to funding source',
  },
];

async function defaultExecuteTremendousRequest(
  baseUrl: string,
  apiKey: string,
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
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(method === 'POST' && payload !== undefined ? { body: JSON.stringify(payload) } : {}),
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

export async function fetchTremendousInvoiceStatus(invoiceId: string): Promise<{
  configured: boolean;
  ok: boolean;
  paid: boolean;
  status?: string;
  amount?: number;
  currencyCode?: string;
  raw?: any;
  error?: string;
}> {
  const creds = getTremendousCredentials();
  if (!creds.configured) {
    return { configured: false, ok: false, paid: false, error: 'TREMENDOUS_API_KEY is not configured.' };
  }
  const cleanId = String(invoiceId || '').trim();
  if (!SAFE_ID_REGEX.test(cleanId)) {
    return { configured: true, ok: false, paid: false, error: 'Invalid Tremendous invoice identifier.' };
  }
  try {
    const upstream = await defaultExecuteTremendousRequest(
      creds.baseUrl,
      creds.apiKey,
      'GET',
      `/invoices/${encodeURIComponent(cleanId)}`
    );
    const inv = upstream.data?.invoice || upstream.data;
    const status = String(inv?.status || '').toLowerCase();
    const amount = Number(inv?.amount);
    const currencyCode = inv?.currency_code ? String(inv.currency_code).trim().toUpperCase() : undefined;
    const ok = upstream.status >= 200 && upstream.status < 300 && Boolean(inv);
    return {
      configured: true,
      ok,
      paid: ok && (status === 'paid' || status === 'settled'),
      status: status || undefined,
      amount: Number.isFinite(amount) ? amount : undefined,
      currencyCode,
      raw: inv,
    };
  } catch (err: any) {
    return {
      configured: true,
      ok: false,
      paid: false,
      error: err?.message || 'Unable to verify invoice with Tremendous API.',
    };
  }
}

export function createTremendousRouter(deps: TremendousRouterDeps): express.Router {
  const router = express.Router();
  const executeReq = deps.executeRequest || defaultExecuteTremendousRequest;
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
        'Verified Institutional Admin or Platform Superadmin privileges are required for financial treasury operations.',
    });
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
      ? Math.max(0, Number(org.stipendBudgetUsd))
      : null;
    const totalBudgetUsd = explicitBudgetUsd !== null ? Math.min(explicitBudgetUsd, Math.max(derivedBudgetUsd, explicitBudgetUsd)) : derivedBudgetUsd;
    const periodCapUsd = Number.isFinite(Number(org?.stipendPeriodCapUsd))
      ? Math.max(0, Number(org.stipendPeriodCapUsd))
      : MAX_ORG_MONTHLY_PAYOUT_USD;

    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const ledger = Array.isArray(store.tremendousPayoutLedger) ? store.tremendousPayoutLedger : [];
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
      group: TremendousEndpointGroup;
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
      if (!Array.isArray(store.tremendousTransactions)) {
        store.tremendousTransactions = [];
      }
      const tx = {
        id: `trm_tx_${crypto.randomBytes(5).toString('hex')}`,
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
      store.tremendousTransactions.unshift(tx);
      store.tremendousTransactions = store.tremendousTransactions.slice(0, 150);

      deps.appendSecurityLog(store, {
        userId: caller.userId || undefined,
        actor: caller.email || 'system',
        eventType: `TREMENDOUS_${opts.operationId.toUpperCase()}`,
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
    const ledger = Array.isArray(store.tremendousPayoutLedger) ? store.tremendousPayoutLedger : [];
    const orgLedgerEntries = ledger.filter((e: any) => e.organizationId === orgId);
    const orgOrderIds = new Set(orgLedgerEntries.map((e: any) => e.tremendousOrderId).filter(Boolean));
    const orgRewardIds = new Set(orgLedgerEntries.map((e: any) => e.tremendousRewardId).filter(Boolean));
    const orgExternalIds = new Set(orgLedgerEntries.map((e: any) => e.externalId).filter(Boolean));
    const orgInvoiceIds = new Set(
      (store.intakeRequests || [])
        .filter((r: any) => r.organizationId === orgId && r.tremendousInvoiceId)
        .map((r: any) => String(r.tremendousInvoiceId))
    );

    if (operationId === 'funding_sources_list') {
      const list = Array.isArray(rawData.funding_sources) ? rawData.funding_sources : [];
      return {
        funding_sources: list.map((fsItem: any) => ({
          id: fsItem?.id,
          method: fsItem?.method,
          type: fsItem?.type,
          status: fsItem?.status || 'active',
        })),
      };
    }

    if (operationId === 'invoices_list') {
      const list = Array.isArray(rawData.invoices) ? rawData.invoices : [];
      return {
        invoices: list.filter((inv: any) => orgInvoiceIds.has(String(inv?.id || ''))),
      };
    }

    if (operationId === 'orders_list') {
      const list = Array.isArray(rawData.orders) ? rawData.orders : [];
      return {
        orders: list.filter(
          (ord: any) =>
            orgOrderIds.has(String(ord?.id || '')) ||
            orgExternalIds.has(String(ord?.external_id || ''))
        ),
      };
    }

    if (operationId === 'rewards_list') {
      const list = Array.isArray(rawData.rewards) ? rawData.rewards : [];
      return {
        rewards: list.filter(
          (rw: any) =>
            orgRewardIds.has(String(rw?.id || '')) ||
            orgOrderIds.has(String(rw?.order_id || ''))
        ),
      };
    }

    return rawData;
  };

  async function proxyTremendous(
    req: express.Request,
    res: express.Response,
    opts: {
      group: TremendousEndpointGroup;
      operationId: string;
      method: 'GET' | 'POST';
      upstreamPath: string;
      body?: unknown;
      onSuccess?: (upstreamData: any, store: any) => void;
    }
  ) {
    const caller = (req as any).callerAuth || {};
    const creds = getTremendousCredentials();
    const correlationId = `trm_${crypto.randomBytes(6).toString('hex')}`;

    if (!creds.configured) {
      await recordTransaction(req, {
        ...opts,
        status: 'UNCONFIGURED',
        httpStatus: 503,
        correlationId,
        summary: 'TREMENDOUS_API_KEY not configured in environment secrets',
      });
      return res.status(503).json({
        error: 'TREMENDOUS_CREDENTIALS_NOT_CONFIGURED',
        message: 'Tremendous API key is not configured in server secrets yet.',
        missingEnvVars: isSuperadminCaller(caller) ? creds.missingEnvVars : undefined,
        correlationId,
      });
    }

    try {
      const upstream = await executeReq(
        creds.baseUrl,
        creds.apiKey,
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
          ? `Tremendous ${creds.environment} OK (${upstream.status})`
          : `Tremendous upstream error (${upstream.status})`,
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
        error: 'TREMENDOUS_GATEWAY_ERROR',
        message: 'Unable to reach Tremendous API upstream.',
        correlationId,
      });
    }
  }

  // Gateway configuration & live audit log status (admin / verified org admin only)
  router.get(
    '/status',
    deps.apiRateLimiter(60, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const caller = (req as any).callerAuth || {};
      const isSuperadmin = isSuperadminCaller(caller);
      const creds = getTremendousCredentials();
      const store = deps.readStore();
      const allLogs = Array.isArray(store.tremendousTransactions) ? store.tremendousTransactions : [];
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
        environment: creds.environment,
        baseUrl: creds.baseUrl,
        keyPrefix: isSuperadmin ? creds.keyPrefix : null,
        keySource: isSuperadmin ? creds.keySource : null,
        fingerprint: isSuperadmin ? creds.fingerprint : null,
        fundingSourceId: isSuperadmin ? creds.fundingSourceId : 'org_scoped',
        campaignId: creds.campaignId || null,
        containsUrlPlaceholder: isSuperadmin ? creds.containsUrlPlaceholder : false,
        missingEnvVars: isSuperadmin ? creds.missingEnvVars : [],
        orgBudget: budget,
        supportedEndpoints: TREMENDOUS_ENDPOINT_CATALOG,
        recentLogs,
      });
    }
  );

  // Funding Sources
  router.get(
    '/funding-sources',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyTremendous(req, res, {
        group: 'funding_invoices',
        operationId: 'funding_sources_list',
        method: 'GET',
        upstreamPath: '/funding_sources',
      })
  );

  // Invoices
  router.get(
    '/invoices',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyTremendous(req, res, {
        group: 'funding_invoices',
        operationId: 'invoices_list',
        method: 'GET',
        upstreamPath: '/invoices',
      })
  );

  router.post(
    '/invoices',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const caller = (req as any).callerAuth || {};
      const amount = Number(req.body?.amount);
      const poNumber = deps.sanitizeInput(req.body?.po_number, 64);
      const memo = deps.sanitizeInput(req.body?.memo, 240);
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: 'Valid positive invoice amount is required.' });
      }
      return proxyTremendous(req, res, {
        group: 'funding_invoices',
        operationId: 'invoices_create',
        method: 'POST',
        upstreamPath: '/invoices',
        body: {
          amount,
          ...(poNumber ? { po_number: poNumber } : {}),
          ...(memo ? { memo } : {}),
        },
        onSuccess: (upstreamData, store) => {
          const createdId = upstreamData?.invoice?.id;
          if (!createdId || isSuperadminCaller(caller) || !caller.organizationId) return;
          if (!Array.isArray(store.intakeRequests)) store.intakeRequests = [];
          store.intakeRequests.unshift({
            id: `in_${crypto.randomBytes(4).toString('hex')}`,
            type: 'b2b_prefund_invoice',
            referenceId: `TRM-INV-${createdId}`,
            organizationId: caller.organizationId,
            title: `Tremendous Funding Invoice (${createdId})`,
            contactName: caller.email || 'Institution Admin',
            contactEmail: caller.email || '',
            organizationName: caller.organizationId,
            amount,
            currency: 'USD',
            paymentMethod: 'tremendous_invoice',
            paymentStatus: 'pending',
            status: 'in_review',
            tremendousInvoiceId: String(createdId),
            userId: caller.userId || null,
            createdAt: new Date().toISOString(),
          });
        },
      });
    }
  );

  // Catalog Products & Campaigns
  router.get(
    '/products',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const country = deps.sanitizeInput(req.query.country, 8).toUpperCase();
      const currency = deps.sanitizeInput(req.query.currency, 8).toUpperCase();
      const params = new URLSearchParams();
      if (country) params.set('country', country);
      if (currency) params.set('currency', currency);
      const qs = params.toString();
      return proxyTremendous(req, res, {
        group: 'catalog_campaigns',
        operationId: 'products_list',
        method: 'GET',
        upstreamPath: qs ? `/products?${qs}` : '/products',
      });
    }
  );

  router.get(
    '/campaigns',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyTremendous(req, res, {
        group: 'catalog_campaigns',
        operationId: 'campaigns_list',
        method: 'GET',
        upstreamPath: '/campaigns',
      })
  );

  // Orders
  router.get(
    '/orders',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyTremendous(req, res, {
        group: 'orders',
        operationId: 'orders_list',
        method: 'GET',
        upstreamPath: '/orders',
      })
  );

  router.post(
    '/orders',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    async (req, res) => {
      const caller = (req as any).callerAuth || {};
      const isSuperadmin = isSuperadminCaller(caller);
      const creds = getTremendousCredentials();
      const body = req.body || {};

      const fundingSourceId =
        deps.sanitizeInput(body?.payment?.funding_source_id || body?.fundingSourceId, 80) ||
        creds.fundingSourceId ||
        'balance';

      const recipientName = deps.sanitizeInput(
        body?.reward?.recipient?.name || body?.recipientName,
        120
      );
      const recipientEmail = deps.sanitizeInput(
        body?.reward?.recipient?.email || body?.recipientEmail,
        140
      ).toLowerCase();
      const denomination = Number(body?.reward?.value?.denomination ?? body?.amount);
      const currencyCode =
        deps.sanitizeInput(
          body?.reward?.value?.currency_code || body?.currencyCode || 'USD',
          6
        ).toUpperCase() || 'USD';
      const deliveryMethod =
        deps.sanitizeInput(
          body?.reward?.delivery?.method || body?.deliveryMethod || 'LINK',
          20
        ).toUpperCase() === 'EMAIL'
          ? 'EMAIL'
          : 'LINK';
      const campaignId =
        deps.sanitizeInput(body?.reward?.campaign_id || body?.campaignId, 80) ||
        creds.campaignId;
      const products = Array.isArray(body?.reward?.products)
        ? body.reward.products.map((p: unknown) => deps.sanitizeInput(p, 60)).filter(Boolean)
        : Array.isArray(body?.products)
          ? body.products.map((p: unknown) => deps.sanitizeInput(p, 60)).filter(Boolean)
          : [];

      if (!recipientName || !Number.isFinite(denomination) || denomination <= 0) {
        return res.status(400).json({
          error: 'Recipient name and positive payout denomination are required.',
        });
      }
      if (!recipientEmail || !recipientEmail.includes('@')) {
        return res.status(400).json({
          error: 'Valid recipient email is required for payout verification and ledger auditing.',
        });
      }

      const rate = rates[currencyCode];
      if (!isSuperadmin && !rate) {
        return res.status(400).json({
          error: 'Unsupported payout currency code for institutional disbursement.',
        });
      }
      const amountUsd = Number((denomination / (rate || 1)).toFixed(2));
      if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
        return res.status(400).json({ error: 'Invalid payout denomination.' });
      }

      const externalId =
        deps.sanitizeInput(body?.external_id, 80) ||
        `vantage_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const correlationId = `trm_${crypto.randomBytes(6).toString('hex')}`;

      // Reserve org budget & enforce caps atomically inside withMutation before upstream HTTP
      const reservation = await runStoreMutation((store) => {
        if (!Array.isArray(store.tremendousPayoutLedger)) {
          store.tremendousPayoutLedger = [];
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
                'A settled institutional license invoice with available stipend budget is required before disbursing rewards.',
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
          externalId,
          tremendousOrderId: null as string | null,
          tremendousRewardId: null as string | null,
          recipientEmail,
          recipientName,
          amount: denomination,
          currencyCode,
          amountUsd,
          status: 'reserved' as 'reserved' | 'disbursed' | 'canceled' | 'failed',
          correlationId,
          actorUserId: caller.userId || null,
          actorEmail: caller.email || 'system',
          createdAt: new Date().toISOString(),
        };
        store.tremendousPayoutLedger.unshift(ledgerEntry);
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
          const entry = (store.tremendousPayoutLedger || []).find(
            (e: any) => e.correlationId === correlationId
          );
          if (entry) {
            entry.status = 'failed';
            deps.onPayoutLedgerChanged?.(entry);
          }
          deps.writeStore(store);
        });
        await recordTransaction(req, {
          group: 'orders',
          operationId: 'orders_create',
          method: 'POST',
          upstreamPath: '/orders',
          status: 'UNCONFIGURED',
          httpStatus: 503,
          correlationId,
          summary: 'TREMENDOUS_API_KEY not configured in environment secrets',
        });
        return res.status(503).json({
          error: 'TREMENDOUS_CREDENTIALS_NOT_CONFIGURED',
          message: 'Tremendous API key is not configured in server secrets yet.',
          missingEnvVars: isSuperadmin ? creds.missingEnvVars : undefined,
          correlationId,
        });
      }

      const orderPayload: Record<string, unknown> = {
        external_id: externalId,
        payment: {
          funding_source_id: fundingSourceId,
        },
        reward: {
          value: {
            denomination,
            currency_code: currencyCode,
          },
          delivery: {
            method: deliveryMethod,
          },
          recipient: {
            name: recipientName,
            email: recipientEmail,
          },
          ...(campaignId ? { campaign_id: campaignId } : {}),
          ...(!campaignId && products.length > 0 ? { products } : {}),
        },
      };

      try {
        const upstream = await executeReq(
          creds.baseUrl,
          creds.apiKey,
          'POST',
          '/orders',
          orderPayload
        );
        const ok = upstream.status >= 200 && upstream.status < 300;
        const orderId = upstream.data?.order?.id ? String(upstream.data.order.id) : null;
        const firstRewardId = upstream.data?.order?.rewards?.[0]?.id
          ? String(upstream.data.order.rewards[0].id)
          : upstream.data?.order?.reward?.id
            ? String(upstream.data.order.reward.id)
            : null;

        await runStoreMutation((store) => {
          const entry = (store.tremendousPayoutLedger || []).find(
            (e: any) => e.correlationId === correlationId
          );
          if (entry) {
            entry.status = ok ? 'disbursed' : 'failed';
            entry.tremendousOrderId = orderId;
            entry.tremendousRewardId = firstRewardId;
            deps.onPayoutLedgerChanged?.(entry);
          }
          deps.writeStore(store);
        });

        await recordTransaction(req, {
          group: 'orders',
          operationId: 'orders_create',
          method: 'POST',
          upstreamPath: '/orders',
          status: ok ? 'SUCCESS' : 'UPSTREAM_ERROR',
          httpStatus: upstream.status,
          correlationId,
          summary: ok
            ? `Disbursed ${denomination} ${currencyCode} ($${amountUsd} USD) -> ${recipientEmail}`
            : `Tremendous upstream error (${upstream.status})`,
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
          const entry = (store.tremendousPayoutLedger || []).find(
            (e: any) => e.correlationId === correlationId
          );
          if (entry) {
            entry.status = 'failed';
            deps.onPayoutLedgerChanged?.(entry);
          }
          deps.writeStore(store);
        });
        await recordTransaction(req, {
          group: 'orders',
          operationId: 'orders_create',
          method: 'POST',
          upstreamPath: '/orders',
          status: 'UPSTREAM_ERROR',
          httpStatus: 502,
          correlationId,
          summary: deps.sanitizeInput(err?.message || 'Upstream connection error', 160),
        });
        return res.status(502).json({
          error: 'TREMENDOUS_GATEWAY_ERROR',
          message: 'Unable to reach Tremendous API upstream.',
          correlationId,
        });
      }
    }
  );

  // Rewards & Lifecycle
  router.get(
    '/rewards',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) =>
      proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'rewards_list',
        method: 'GET',
        upstreamPath: '/rewards',
      })
  );

  const ensureRewardBelongsToCallerOrg = (
    req: express.Request,
    res: express.Response,
    rewardId: string
  ): boolean => {
    const caller = (req as any).callerAuth || {};
    if (isSuperadminCaller(caller)) return true;
    const store = deps.readStore();
    const ledger = Array.isArray(store.tremendousPayoutLedger) ? store.tremendousPayoutLedger : [];
    const owned = ledger.some(
      (e: any) =>
        e.organizationId === caller.organizationId &&
        (e.tremendousRewardId === rewardId || e.tremendousOrderId === rewardId)
    );
    if (!owned) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'Reward identifier does not belong to your organization payout ledger.',
      });
      return false;
    }
    return true;
  };

  router.get(
    '/rewards/:id',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      if (!ensureRewardBelongsToCallerOrg(req, res, rewardId)) return;
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_get',
        method: 'GET',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}`,
      });
    }
  );

  router.post(
    '/rewards/:id/generate-link',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      if (!ensureRewardBelongsToCallerOrg(req, res, rewardId)) return;
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_generate_link',
        method: 'POST',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}/generate_link`,
      });
    }
  );

  router.post(
    '/rewards/:id/resend',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      if (!ensureRewardBelongsToCallerOrg(req, res, rewardId)) return;
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_resend',
        method: 'POST',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}/resend`,
      });
    }
  );

  router.post(
    '/rewards/:id/cancel',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    requireTreasuryOperator,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      if (!ensureRewardBelongsToCallerOrg(req, res, rewardId)) return;
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_cancel',
        method: 'POST',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}/cancel`,
        onSuccess: (_data, store) => {
          const entry = (store.tremendousPayoutLedger || []).find(
            (e: any) => e.tremendousRewardId === rewardId
          );
          if (entry) {
            entry.status = 'canceled';
            deps.onPayoutLedgerChanged?.(entry);
          }
        },
      });
    }
  );

  return router;
}
