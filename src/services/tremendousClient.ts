/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Typed frontend client for the server-side Tremendous API v2 proxy (/api/tremendous/*).
 */

import { getAuthRequestHeaders } from './supabase';

export type TremendousEndpointGroup =
  | 'funding_invoices'
  | 'orders'
  | 'catalog_campaigns'
  | 'rewards';

export interface TremendousTransactionAuditRecord {
  id: string;
  group: TremendousEndpointGroup;
  operationId: string;
  method: string;
  upstreamPath: string;
  actorEmail: string;
  actorRole: string;
  status: 'SUCCESS' | 'UPSTREAM_ERROR' | 'UNCONFIGURED';
  httpStatus: number;
  correlationId: string;
  maskedSummary: string;
  createdAt: string;
}

export interface TremendousGatewayStatus {
  configured: boolean;
  environment: 'sandbox' | 'production' | 'unconfigured';
  baseUrl: string;
  keyPrefix: string | null;
  keySource: string | null;
  fingerprint: string | null;
  fundingSourceId: string;
  campaignId: string | null;
  containsUrlPlaceholder: boolean;
  missingEnvVars: string[];
  supportedEndpoints: Array<{
    id: string;
    group: TremendousEndpointGroup;
    method: 'GET' | 'POST';
    upstreamPath: string;
    proxyPath: string;
    description: string;
  }>;
  recentLogs: TremendousTransactionAuditRecord[];
}

export interface TremendousApiCallResult<T = any> {
  ok: boolean;
  status: number;
  unconfigured?: boolean;
  environment?: 'sandbox' | 'production' | 'unconfigured';
  correlationId?: string;
  missingEnvVars?: string[];
  error?: string;
  message?: string;
  data?: T;
}

async function callTremendousEndpoint<T = any>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {}
): Promise<TremendousApiCallResult<T>> {
  const method = options.method || 'GET';
  try {
    const res = await fetch(`/api/tremendous${path}`, {
      method,
      headers: getAuthRequestHeaders(
        method === 'POST' ? { 'Content-Type': 'application/json' } : {}
      ),
      credentials: 'include',
      ...(method === 'POST' && options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        unconfigured:
          res.status === 503 && json?.error === 'TREMENDOUS_CREDENTIALS_NOT_CONFIGURED',
        environment: json?.environment,
        correlationId: json?.correlationId,
        missingEnvVars: json?.missingEnvVars,
        error: json?.error || 'Request failed',
        message: json?.message || json?.error || `HTTP ${res.status}`,
        data: json?.data ?? json,
      };
    }
    return {
      ok: true,
      status: res.status,
      environment: json?.environment,
      correlationId: json?.correlationId,
      data: (json?.data ?? json) as T,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      error: 'NETWORK_ERROR',
      message: err?.message || 'Unable to reach /api/tremendous gateway.',
    };
  }
}

export async function fetchTremendousStatus(): Promise<
  TremendousApiCallResult<TremendousGatewayStatus>
> {
  return callTremendousEndpoint<TremendousGatewayStatus>('/status', { method: 'GET' });
}

export async function fetchTremendousFundingSources() {
  return callTremendousEndpoint('/funding-sources', { method: 'GET' });
}

export async function fetchTremendousInvoices() {
  return callTremendousEndpoint('/invoices', { method: 'GET' });
}

export async function createTremendousInvoice(payload: {
  amount: number;
  po_number?: string;
  memo?: string;
}) {
  return callTremendousEndpoint('/invoices', { method: 'POST', body: payload });
}

export async function fetchTremendousProducts(params?: {
  country?: string;
  currency?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.country) qs.set('country', params.country);
  if (params?.currency) qs.set('currency', params.currency);
  const query = qs.toString();
  return callTremendousEndpoint(query ? `/products?${query}` : '/products', { method: 'GET' });
}

export async function fetchTremendousCampaigns() {
  return callTremendousEndpoint('/campaigns', { method: 'GET' });
}

export async function fetchTremendousOrders() {
  return callTremendousEndpoint('/orders', { method: 'GET' });
}

export async function createTremendousOrder(payload: {
  recipientName: string;
  recipientEmail?: string;
  amount: number;
  currencyCode?: string;
  deliveryMethod?: 'LINK' | 'EMAIL';
  fundingSourceId?: string;
  campaignId?: string;
  products?: string[];
  external_id?: string;
}) {
  return callTremendousEndpoint('/orders', { method: 'POST', body: payload });
}

export async function fetchTremendousRewards() {
  return callTremendousEndpoint('/rewards', { method: 'GET' });
}

export async function generateTremendousRewardLink(rewardId: string) {
  return callTremendousEndpoint(
    `/rewards/${encodeURIComponent(rewardId.trim())}/generate-link`,
    { method: 'POST' }
  );
}

export async function resendTremendousReward(rewardId: string) {
  return callTremendousEndpoint(
    `/rewards/${encodeURIComponent(rewardId.trim())}/resend`,
    { method: 'POST' }
  );
}

export async function cancelTremendousReward(rewardId: string) {
  return callTremendousEndpoint(
    `/rewards/${encodeURIComponent(rewardId.trim())}/cancel`,
    { method: 'POST' }
  );
}
