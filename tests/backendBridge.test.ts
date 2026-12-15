import { describe, it, expect } from 'vitest';
import {
  isValidUuid,
  toDeterministicUuid,
  getSupabaseServerConfig,
  getSupabaseServerDiagnostics,
  syncOrganizationToSupabase,
} from '../server/supabaseAdmin';
import { VISA_ENDPOINT_CATALOG, getVisaCredentials } from '../server/visaService';
import {
  STRIPE_ENDPOINT_CATALOG,
  getStripeCredentials,
  verifyStripeWebhookSignature,
} from '../server/stripeService';

describe('Server Backend Bridge & Security Contracts', () => {
  it('deterministically maps legacy string IDs to valid RFC 4122 UUIDs', () => {
    const uuidA = toDeterministicUuid('org_wits_01');
    const uuidB = toDeterministicUuid('org_wits_01');
    const uuidC = toDeterministicUuid('org_uct_02');

    expect(isValidUuid(uuidA)).toBe(true);
    expect(uuidA).toBe(uuidB);
    expect(uuidA).not.toBe(uuidC);

    const passthrough = '550e8400-e29b-41d4-a716-446655440000';
    expect(toDeterministicUuid(passthrough)).toBe(passthrough);
  });

  it('gracefully skips Supabase sync when SUPABASE_SERVICE_ROLE_KEY is absent and accepts quoted valid keys', async () => {
    const origKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      const cfg = getSupabaseServerConfig();
      if (!cfg.configured) {
        const synced = await syncOrganizationToSupabase({
          id: 'org_test',
          name: 'Test Institution',
          slug: 'test-institution',
        });
        expect(synced).toBe(false);
        expect(getSupabaseServerDiagnostics().missingReason).toBe('missing_service_role_key');
      }

      process.env.SUPABASE_SERVICE_ROLE_KEY = '"sb_secret_test_1234567890abcdef"';
      const activeCfg = getSupabaseServerConfig();
      expect(activeCfg.configured).toBe(true);
      expect(activeCfg.serviceRoleKey).toBe('sb_secret_test_1234567890abcdef');
      expect(getSupabaseServerDiagnostics().keyFormat).toBe('sb_secret');
    } finally {
      if (origKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = origKey;
    }
  });

  it('detects Stripe Test (sk_test_) vs Live (sk_live_) credentials and verifies Stripe-Signature HMAC', () => {
    const origKey = process.env.STRIPE_SECRET_KEY;
    try {
      process.env.STRIPE_SECRET_KEY = '"sk_test_1234567890abcdef"';
      const testCreds = getStripeCredentials();
      expect(testCreds.configured).toBe(true);
      expect(testCreds.environment).toBe('test');
      expect(testCreds.baseUrl).toBe('https://api.stripe.com/v1');

      process.env.STRIPE_SECRET_KEY = 'sk_live_1234567890abcdef';
      const liveCreds = getStripeCredentials();
      expect(liveCreds.configured).toBe(true);
      expect(liveCreds.environment).toBe('live');
      expect(liveCreds.baseUrl).toBe('https://api.stripe.com/v1');

      expect(STRIPE_ENDPOINT_CATALOG.length).toBeGreaterThanOrEqual(9);

      const rawBody = Buffer.from('{"id":"evt_1","type":"checkout.session.completed"}', 'utf8');
      const secret = 'whsec_test_signing_secret_123';
      const ts = Math.floor(Date.now() / 1000);
      const crypto = require('crypto');
      const sig = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody.toString('utf8')}`).digest('hex');
      expect(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${sig}`, secret).valid).toBe(true);
      expect(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${'0'.repeat(64)}`, secret).valid).toBe(false);
    } finally {
      if (origKey === undefined) delete process.env.STRIPE_SECRET_KEY;
      else process.env.STRIPE_SECRET_KEY = origKey;
    }
  });

  it('exposes all 19 Visa Developer Sandbox operations with allowed HTTPS host enforcement', () => {
    expect(VISA_ENDPOINT_CATALOG.length).toBe(19);
    const creds = getVisaCredentials('primary');
    expect(['https://sandbox.api.visa.com', 'https://api.visa.com']).toContain(creds.baseUrl);
  });
});
