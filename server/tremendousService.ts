/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Server-side Tremendous API v2 Proxy & Institutional Treasury Gateway
 * Supports:
 * - Sandbox (https://testflight.tremendous.com/api/v2) & Production (https://api.tremendous.com/api/v2)
 * - Funding Sources (/funding_sources)
 * - Catalog Products (/products) & Campaigns (/campaigns)
 * - Payout & Reward Orders (/orders)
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

async function executeTremendousRequest(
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
    const upstream = await executeTremendousRequest(
      creds.baseUrl,
      creds.apiKey,
      'GET',
      `/invoices/${encodeURIComponent(cleanId)}`
    );
    const inv = upstream.data?.invoice || upstream.data;
    const status = String(inv?.status || '').toLowerCase();
    const amount = Number(inv?.amount);
    const currencyCode = String(inv?.currency_code || 'USD').toUpperCase();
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

  const recordTransaction = (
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
    const store = deps.readStore();
    if (!Array.isArray(store.tremendousTransactions)) {
      store.tremendousTransactions = [];
    }
    const tx = {
      id: `trm_tx_${crypto.randomBytes(5).toString('hex')}`,
      userId: caller.userId || null,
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
      requireAdminOrInstitution?: boolean;
    }
  ) {
    const caller = (req as any).callerAuth || {};
    if (
      opts.requireAdminOrInstitution &&
      !caller.isAdmin &&
      caller.role !== 'platform_superadmin' &&
      caller.role !== 'institution_admin'
    ) {
      return res.status(403).json({
        error: 'Institutional Admin or Platform Superadmin privileges are required for financial disbursement.',
      });
    }

    const creds = getTremendousCredentials();
    const correlationId = `trm_${crypto.randomBytes(6).toString('hex')}`;

    if (!creds.configured) {
      recordTransaction(req, {
        ...opts,
        status: 'UNCONFIGURED',
        httpStatus: 503,
        correlationId,
        summary: 'TREMENDOUS_API_KEY not configured in environment secrets',
      });
      return res.status(503).json({
        error: 'TREMENDOUS_CREDENTIALS_NOT_CONFIGURED',
        message: 'Tremendous API key is not configured in server secrets yet.',
        missingEnvVars: creds.missingEnvVars,
        correlationId,
      });
    }

    try {
      const upstream = await executeTremendousRequest(
        creds.baseUrl,
        creds.apiKey,
        opts.method,
        opts.upstreamPath,
        opts.body
      );
      const ok = upstream.status >= 200 && upstream.status < 300;
      recordTransaction(req, {
        ...opts,
        status: ok ? 'SUCCESS' : 'UPSTREAM_ERROR',
        httpStatus: upstream.status,
        correlationId,
        summary: ok
          ? `Tremendous ${creds.environment} OK (${upstream.status})`
          : `Tremendous upstream error (${upstream.status})`,
      });
      return res.status(upstream.status).json({
        correlationId,
        environment: creds.environment,
        upstreamStatus: upstream.status,
        data: upstream.data,
      });
    } catch (err: any) {
      recordTransaction(req, {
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

  // Gateway configuration & live audit log status
  router.get(
    '/status',
    deps.apiRateLimiter(60, 60000),
    deps.requireAuthenticatedCaller,
    (req, res) => {
      const creds = getTremendousCredentials();
      const store = deps.readStore();
      const recentLogs = Array.isArray(store.tremendousTransactions)
        ? store.tremendousTransactions.slice(0, 25)
        : [];
      return res.json({
        configured: creds.configured,
        environment: creds.environment,
        baseUrl: creds.baseUrl,
        keyPrefix: creds.keyPrefix,
        keySource: creds.keySource,
        fingerprint: creds.fingerprint,
        fundingSourceId: creds.fundingSourceId,
        campaignId: creds.campaignId || null,
        containsUrlPlaceholder: creds.containsUrlPlaceholder,
        missingEnvVars: creds.missingEnvVars,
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
    (req, res) => {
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
        requireAdminOrInstitution: true,
        body: {
          amount,
          ...(poNumber ? { po_number: poNumber } : {}),
          ...(memo ? { memo } : {}),
        },
      });
    }
  );

  // Catalog Products & Campaigns
  router.get(
    '/products',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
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
    (req, res) => {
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
      const denomination = Number(
        body?.reward?.value?.denomination ?? body?.amount
      );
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
      if (deliveryMethod === 'EMAIL' && (!recipientEmail || !recipientEmail.includes('@'))) {
        return res.status(400).json({
          error: 'Valid recipient email is required when delivery method is EMAIL.',
        });
      }

      const orderPayload: Record<string, unknown> = {
        external_id:
          deps.sanitizeInput(body?.external_id, 80) ||
          `vantage_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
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
            ...(recipientEmail ? { email: recipientEmail } : {}),
          },
          ...(campaignId ? { campaign_id: campaignId } : {}),
          ...(!campaignId && products.length > 0 ? { products } : {}),
        },
      };

      return proxyTremendous(req, res, {
        group: 'orders',
        operationId: 'orders_create',
        method: 'POST',
        upstreamPath: '/orders',
        requireAdminOrInstitution: true,
        body: orderPayload,
      });
    }
  );

  // Rewards & Lifecycle
  router.get(
    '/rewards',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    (req, res) =>
      proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'rewards_list',
        method: 'GET',
        upstreamPath: '/rewards',
      })
  );

  router.get(
    '/rewards/:id',
    deps.apiRateLimiter(40, 60000),
    deps.requireAuthenticatedCaller,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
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
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_generate_link',
        method: 'POST',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}/generate_link`,
        requireAdminOrInstitution: true,
      });
    }
  );

  router.post(
    '/rewards/:id/resend',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_resend',
        method: 'POST',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}/resend`,
        requireAdminOrInstitution: true,
      });
    }
  );

  router.post(
    '/rewards/:id/cancel',
    deps.apiRateLimiter(20, 60000),
    deps.requireAuthenticatedCaller,
    (req, res) => {
      const rewardId = deps.sanitizeInput(req.params.id, 80);
      if (!SAFE_ID_REGEX.test(rewardId)) {
        return res.status(400).json({ error: 'Valid Tremendous reward ID is required.' });
      }
      return proxyTremendous(req, res, {
        group: 'rewards',
        operationId: 'reward_cancel',
        method: 'POST',
        upstreamPath: `/rewards/${encodeURIComponent(rewardId)}/cancel`,
        requireAdminOrInstitution: true,
      });
    }
  );

  return router;
}
