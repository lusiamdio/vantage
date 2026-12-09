/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Typed frontend client for the server-side Visa Developer Sandbox proxy (/api/visa/*).
 */

import { getAuthRequestHeaders } from './supabase';
import { VisaGatewayStatus } from '../types';

export interface VisaApiCallResult<T = any> {
  ok: boolean;
  status: number;
  data?: T;
  unconfigured?: boolean;
  missingEnvVars?: string[];
  targetUrl?: string;
  correlationId?: string;
  error?: string;
  message?: string;
}

async function callVisaEndpoint<T = any>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {}
): Promise<VisaApiCallResult<T>> {
  const method = options.method || 'POST';
  try {
    const res = await fetch(`/api/visa${path}`, {
      method,
      credentials: 'include',
      headers: getAuthRequestHeaders(
        method === 'POST' ? { 'Content-Type': 'application/json' } : {}
      ),
      body: method === 'POST' ? JSON.stringify(options.body ?? {}) : undefined,
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        unconfigured: res.status === 503 && json?.error === 'VISA_CREDENTIALS_NOT_CONFIGURED',
        missingEnvVars: Array.isArray(json?.missingEnvVars) ? json.missingEnvVars : undefined,
        targetUrl: json?.targetUrl,
        correlationId: json?.correlationId,
        error: json?.error || `HTTP ${res.status}`,
        message: json?.message || json?.error || 'Request failed.',
        data: json?.upstream,
      };
    }

    return {
      ok: true,
      status: res.status,
      targetUrl: json?.targetUrl,
      correlationId: json?.correlationId,
      data: (json?.data !== undefined ? json.data : json) as T,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      error: 'NETWORK_ERROR',
      message: err?.message || 'Unable to reach /api/visa gateway.',
    };
  }
}

export async function fetchVisaGatewayStatus(): Promise<VisaApiCallResult<VisaGatewayStatus>> {
  return callVisaEndpoint<VisaGatewayStatus>('/status', { method: 'GET' });
}

export async function rotateVisaGatewayKeys(targetSlot?: 'primary' | 'secondary') {
  return callVisaEndpoint('/keys/rotate', {
    method: 'POST',
    body: targetSlot ? { targetSlot } : {},
  });
}

// ── 1. Visa Direct Account & Wallet ──────────────────────────────────────────

export async function requestVisaFxQuote(payload: Record<string, unknown>) {
  return callVisaEndpoint('/payouts/fx-quotes', { method: 'POST', body: payload });
}

export async function getVisaPayoutStatusV2(payoutId: string) {
  return callVisaEndpoint(`/payouts/v2/${encodeURIComponent(payoutId.trim())}`, {
    method: 'GET',
  });
}

export async function getVisaPayoutMetadataV3(params: {
  payoutMethod?: string;
  countryCode?: string;
  currencyCode?: string;
  beneficiaryType?: string;
}) {
  return callVisaEndpoint('/payouts/v3/metadata', { method: 'POST', body: params });
}

export async function createVisaPayoutV3(payload: Record<string, unknown>) {
  return callVisaEndpoint('/payouts/v3', { method: 'POST', body: payload });
}

// ── 2. Visa Direct & Alias Directory ─────────────────────────────────────────

export async function submitVisaAdjustment(payload: Record<string, unknown>) {
  return callVisaEndpoint('/direct/adjustment', { method: 'POST', body: payload });
}

export async function cancelVisaFundsTransfer(payload: Record<string, unknown>) {
  return callVisaEndpoint('/direct/funds-transfer/cancel', { method: 'POST', body: payload });
}

export async function reverseVisaFundsTransfer(payload: Record<string, unknown>) {
  return callVisaEndpoint('/direct/funds-transfer/reverse', { method: 'POST', body: payload });
}

export async function getMvisaMerchantStatus(statusIdentifier: string) {
  return callVisaEndpoint(
    `/direct/mvisa/mr/${encodeURIComponent(statusIdentifier.trim())}`,
    { method: 'GET' }
  );
}

export async function getMvisaCashInStatus(statusIdentifier: string) {
  return callVisaEndpoint(
    `/direct/mvisa/cashin/${encodeURIComponent(statusIdentifier.trim())}`,
    { method: 'GET' }
  );
}

export async function queryVisaTransaction(payload: Record<string, unknown>) {
  return callVisaEndpoint('/direct/transaction-query', { method: 'POST', body: payload });
}

export async function getVisaTransactionReport(params: {
  startDate?: string;
  endDate?: string;
  acquiringBin?: string;
  reportType?: string;
  transactionType?: string;
}) {
  return callVisaEndpoint('/direct/reports/transaction-data', { method: 'POST', body: params });
}

export async function inquireVisaAlias(payload: Record<string, unknown>) {
  return callVisaEndpoint('/alias/inquiry', { method: 'POST', body: payload });
}

// ── 3. Card Validation (PAV) ─────────────────────────────────────────────────

export async function validateVisaCardPav(payload: Record<string, unknown>) {
  return callVisaEndpoint('/pav/card-validation', { method: 'POST', body: payload });
}

// ── 4. B2B VPA & POP Eligibility ─────────────────────────────────────────────

export async function manageVpaAccountStatus(payload: Record<string, unknown>) {
  return callVisaEndpoint('/b2b/account-status', { method: 'POST', body: payload });
}

export async function createVpaBuyer(payload: Record<string, unknown>) {
  return callVisaEndpoint('/b2b/buyer/create', { method: 'POST', body: payload });
}

export async function cancelVpaPayment(payload: Record<string, unknown>) {
  return callVisaEndpoint('/b2b/payment/cancel', { method: 'POST', body: payload });
}

export async function createVpaProxyPool(payload: Record<string, unknown>) {
  return callVisaEndpoint('/b2b/proxy/create-pool', { method: 'POST', body: payload });
}

export async function createVpaSupplier(payload: Record<string, unknown>) {
  return callVisaEndpoint('/b2b/supplier/create', { method: 'POST', body: payload });
}

export async function checkPopCardEligibility(payload: Record<string, unknown>) {
  return callVisaEndpoint('/b2b/card-eligibility', { method: 'POST', body: payload });
}
