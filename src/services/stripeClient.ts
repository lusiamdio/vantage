/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Typed frontend client for the server-side Stripe API v1 proxy (/api/stripe/*).
 */

import { getAuthRequestHeaders } from './supabase';

export type StripeEndpointGroup =
  | 'balance_invoices'
  | 'checkout_payments'
  | 'transfers_payouts'
  | 'catalog';

export interface StripeTransactionAuditRecord {
  id: string;
  group: StripeEndpointGroup;
  operationId: string;
  method: 'GET' | 'POST';
  upstreamPath: string;
  actorEmail: string;
  actorRole: string;
  status: 'SUCCESS' | 'UPSTREAM_ERROR' | 'UNCONFIGURED';
  httpStatus: number;
  correlationId: string;
  maskedSummary: string;
  createdAt: string;
}

export interface StripeGatewayStatus {
  configured: boolean;
  webhookConfigured: boolean;
  publishableKeyConfigured: boolean;
  publishableKey: string | null;
  environment: 'test' | 'live' | 'unconfigured';
  baseUrl: string;
  keyPrefix: string | null;
  keySource: string | null;
  fingerprint: string | null;
  containsUrlPlaceholder: boolean;
  missingEnvVars: string[];
  orgBudget?: {
    hasSettledInvoice: boolean;
    latestSettledInvoiceRef: string | null;
    totalSettledUsd: number;
    totalBudgetUsd: number;
    periodCapUsd: number;
    totalCommittedUsd: number;
    periodCommittedUsd: number;
    remainingBudgetUsd: number;
    remainingPeriodUsd: number;
  };
  supportedEndpoints: Array<{
    id: string;
    group: StripeEndpointGroup;
    method: 'GET' | 'POST';
    upstreamPath: string;
    proxyPath: string;
    description: string;
  }>;
  recentLogs: StripeTransactionAuditRecord[];
}

export interface StripeApiCallResult<T = any> {
  ok: boolean;
  status: number;
  unconfigured?: boolean;
  missingEnvVars?: string[];
  correlationId?: string;
  environment?: 'test' | 'live' | 'unconfigured';
  data?: T;
  error?: string;
  message?: string;
}

async function callStripeEndpoint<T = any>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {}
): Promise<StripeApiCallResult<T>> {
  const method = options.method || 'GET';
  try {
    const res = await fetch(`/api/stripe${path}`, {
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
    return {
      ok: res.ok,
      status: res.status,
      unconfigured: res.status === 503 && json?.error === 'STRIPE_CREDENTIALS_NOT_CONFIGURED',
      missingEnvVars: json?.missingEnvVars,
      correlationId: json?.correlationId,
      environment: json?.environment,
      data: json?.data !== undefined ? json.data : json,
      error: json?.error,
      message: json?.message,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      error: 'NETWORK_ERROR',
      message: err?.message || 'Unable to reach /api/stripe gateway.',
    };
  }
}

export async function fetchStripeStatus(): Promise<StripeApiCallResult<StripeGatewayStatus>> {
  return callStripeEndpoint<StripeGatewayStatus>('/status', { method: 'GET' });
}

export async function fetchStripeBalance() {
  return callStripeEndpoint('/balance', { method: 'GET' });
}

export async function fetchStripeInvoices() {
  return callStripeEndpoint('/invoices', { method: 'GET' });
}

export async function createStripeInvoice(payload: {
  amount: number;
  currency?: string;
  po_number?: string;
  memo?: string;
  customer_email?: string;
}) {
  return callStripeEndpoint('/invoices', { method: 'POST', body: payload });
}

export async function fetchStripeCheckoutSessions() {
  return callStripeEndpoint('/checkout-sessions', { method: 'GET' });
}

export async function createStripeCheckoutSessionClient(payload: {
  amount: number;
  currency?: string;
  description?: string;
}) {
  return callStripeEndpoint('/checkout-sessions', { method: 'POST', body: payload });
}

export async function fetchStripePaymentIntents() {
  return callStripeEndpoint('/payment-intents', { method: 'GET' });
}

export async function fetchStripeProducts() {
  return callStripeEndpoint('/products', { method: 'GET' });
}

export async function fetchStripeTransfers() {
  return callStripeEndpoint('/transfers', { method: 'GET' });
}

export async function createStripeTransfer(payload: {
  recipientName: string;
  recipientEmail: string;
  destination: string;
  amount: number;
  currency?: string;
  description?: string;
}) {
  return callStripeEndpoint('/transfers', { method: 'POST', body: payload });
}

export async function fetchStripePayouts() {
  return callStripeEndpoint('/payouts', { method: 'GET' });
}
