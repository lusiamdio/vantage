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
  TREMENDOUS_ENDPOINT_CATALOG,
  getTremendousCredentials,
} from '../server/tremendousService';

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

  it('detects Tremendous Sandbox (TEST_) vs Production (PROD_) credentials with safe HTTPS host enforcement', () => {
    const origTrm = process.env.TREMENDOUS_API_KEY;
    try {
      process.env.TREMENDOUS_API_KEY = '"TEST_1234567890abcdef"';
      const sandbox = getTremendousCredentials();
      expect(sandbox.configured).toBe(true);
      expect(sandbox.environment).toBe('sandbox');
      expect(sandbox.baseUrl).toBe('https://testflight.tremendous.com/api/v2');

      process.env.TREMENDOUS_API_KEY = 'PROD_1234567890abcdef';
      const prod = getTremendousCredentials();
      expect(prod.configured).toBe(true);
      expect(prod.environment).toBe('production');
      expect(prod.baseUrl).toBe('https://api.tremendous.com/api/v2');

      expect(TREMENDOUS_ENDPOINT_CATALOG.length).toBeGreaterThanOrEqual(10);
    } finally {
      if (origTrm === undefined) delete process.env.TREMENDOUS_API_KEY;
      else process.env.TREMENDOUS_API_KEY = origTrm;
    }
  });

  it('exposes all 19 Visa Developer Sandbox operations with allowed HTTPS host enforcement', () => {
    expect(VISA_ENDPOINT_CATALOG.length).toBe(19);
    const creds = getVisaCredentials('primary');
    expect(['https://sandbox.api.visa.com', 'https://api.visa.com']).toContain(creds.baseUrl);
  });
});
