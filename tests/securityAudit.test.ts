/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Security & Trust-Boundary Verification Suite
 * Exercises startup secret fail-closed checks, auth/admin isolation, IDOR protection,
 * server-authoritative scoring & HMAC-SHA256 digests, badge signing, commercial checkout
 * & webhook settlement, role-scoped bootstrap, AI route gating, and status minimization.
 */

import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp, validateStartupSecrets } from '../server';
import { FULL_ASSESSMENT_SECTIONS } from '../src/data/assessments';
import { CandidateResponse } from '../src/types';

function buildCompleteResponses(): CandidateResponse[] {
  return FULL_ASSESSMENT_SECTIONS.flatMap((sec) =>
    sec.questions.map((q) => {
      if (q.category === 'cognitive_aptitude') {
        const correct = q.options.find((o) => o.isCorrect) || q.options[0];
        return {
          questionId: q.id,
          category: q.category,
          dimension: q.dimension,
          selectedOptionId: correct.id,
          reactionTimeMs: 3100,
          timestamp: '2026-01-15T10:00:00.000Z',
        };
      }
      if (q.category === 'career_values') {
        const opt = q.options[q.options.length - 1];
        return {
          questionId: q.id,
          category: q.category,
          dimension: q.dimension,
          selectedOptionId: opt.id,
          numericValue: opt.scoreValue,
          reactionTimeMs: 2800,
          timestamp: '2026-01-15T10:00:00.000Z',
        };
      }
      return {
        questionId: q.id,
        category: q.category,
        dimension: q.dimension,
        selectedOptionId: q.isReverseScored ? '1' : '5',
        numericValue: q.isReverseScored ? 1 : 5,
        reactionTimeMs: 2500,
        timestamp: '2026-01-15T10:00:00.000Z',
      };
    })
  );
}

describe('Vantage Server & Database Security Trust Boundaries', () => {
  let server: http.Server;
  let baseUrl = '';
  let storeRef: ReturnType<typeof createApp>['storeManager'];

  const SESSION_SECRET = 'unit-test-session-secret-0123456789abcdef';
  const WEBHOOK_SECRET = 'whsec_test_secret_value_0123456789abcdef';
  const ADMIN_EMAIL = 'admin@test.local';
  const ADMIN_PASSWORD = 'StrongAdmin!Password123';

  beforeAll(async () => {
    const mockAiClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            extractedSkills: ['Systems Architecture', 'TypeScript'],
            qualificationSummary: 'BSc Computer Science',
            suggestedIndustries: ['Technology'],
            traceableFitExplanation: 'Strong analytical match.',
            psychometricCongruency: {
              riasecAlignment: 'High Investigative fit',
              traitCompatibility: 'High Conscientiousness',
              cognitiveSuitability: 'Upper quartile cognitive reasoning',
            },
            skillGaps: [],
            bridgingMilestones: [],
            aiTransformationImpact: {
              augmentationRoleSummary: 'AI-augmented engineering',
              automatedTasks: [],
              resilientHumanAdvantages: ['Architectural judgment'],
              aiSkillMultipliers: ['Model evaluation'],
            },
            youthLaborMarketPositioning: {
              entryBarrierMitigation: 'Verified technical portfolio',
              nonFormalPathways: [],
              geographicArbitrageOpportunities: [],
              entrepreneurshipViability: 'High',
            },
            executiveSummary: 'Aligned profile.',
          }),
        }),
      },
    } as any;

    const created = createApp({
      sessionSecret: SESSION_SECRET,
      storePath: null,
      adminEmail: ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD,
      paymentWebhookSecret: WEBHOOK_SECRET,
      aiClient: mockAiClient,
      badgeCopyGenerator: async ({ hollandCode }) => ({
        successTitle: `Verified ${hollandCode} Credential`,
        successDescription: 'Completed full 6-module psychometric battery.',
        socialPostCopy: 'Verified Vantage Psychometric Credential.',
        competencyHighlights: ['Analytical Reasoning', 'Emotional Regulation', 'Adaptive Leadership'],
      }),
    });

    storeRef = created.storeManager;
    await storeRef.init();
    server = http.createServer(created.app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function registerUser(email: string, fullName: string, extra: Record<string, any> = {}) {
    const res = await fetch(`${baseUrl}/api/platform/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName, ...extra }),
    });
    const data = await res.json();
    return { status: res.status, data, token: data.sessionToken as string, user: data.user };
  }

  async function loginAdmin(): Promise<string> {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') || '';
    return setCookie.split(';')[0];
  }

  it('1. enforces fail-closed SESSION_SECRET validation on startup', () => {
    expect(() => validateStartupSecrets({})).toThrow(/SESSION_SECRET/);
    expect(() => validateStartupSecrets({ SESSION_SECRET: 'short' })).toThrow(/SESSION_SECRET/);
    expect(() =>
      validateStartupSecrets({ SESSION_SECRET: 'your-placeholder-secret-value-1234' })
    ).toThrow(/SESSION_SECRET/);
    expect(validateStartupSecrets({ SESSION_SECRET }).sessionSecret).toBe(SESSION_SECRET);
  });

  it('2. hides adminEmail, removes /api/auth/admin-claim, and authenticates out-of-band admin', async () => {
    const statusRes = await fetch(`${baseUrl}/api/auth/admin-setup-status`);
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson.adminConfigured).toBe(true);
    expect(statusJson.needsAdminSetup).toBe(false);
    expect(statusJson).not.toHaveProperty('adminEmail');

    const claimRes = await fetch(`${baseUrl}/api/auth/admin-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: 'hacked' }),
    });
    expect(claimRes.status).toBe(404);

    const cookie = await loginAdmin();
    expect(cookie).toContain('vantage_admin_session=');
  });

  it('3. forces least-privilege individual role and strips org attachment on signup', async () => {
    const signup = await registerUser('escalate@example.org', 'Escalation Tester', {
      role: 'institution_admin',
      organizationName: 'University of Cape Town',
      organizationId: 'org_existing_tenant',
    });
    expect(signup.status).toBe(200);
    expect(signup.user.role).toBe('individual');
    expect(signup.user.organizationId).toBeNull();
    expect(signup.token).toBeTruthy();

    const govAttempt = await registerUser('gov-escalate@example.org', 'Gov Tester', {
      role: 'government_analyst',
    });
    expect(govAttempt.user.role).toBe('individual');
  });

  it('4. blocks cross-user IDOR on profile/settings reads & writes and moves status changes to admin route', async () => {
    const alice = await registerUser('alice@example.org', 'Alice Learner', { city: 'Nairobi' });
    const bob = await registerUser('bob@example.org', 'Bob Learner', { city: 'Lagos' });

    // Unauthenticated rejected
    const unauthProf = await fetch(`${baseUrl}/api/platform/users/profile?email=alice@example.org`);
    expect(unauthProf.status).toBe(401);

    // Bob reading Alice by email -> 403
    const crossRead = await fetch(`${baseUrl}/api/platform/users/profile?email=alice@example.org`, {
      headers: { 'x-vantage-session': bob.token },
    });
    expect(crossRead.status).toBe(403);

    const crossSettingsRead = await fetch(
      `${baseUrl}/api/platform/users/settings?email=alice@example.org`,
      { headers: { 'x-vantage-session': bob.token } }
    );
    expect(crossSettingsRead.status).toBe(403);

    // Bob trying to overwrite Alice's settings & suspend her via erasureRequestedAt -> 403 (and self cannot suspend)
    const crossWrite = await fetch(`${baseUrl}/api/platform/users/settings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': bob.token,
      },
      body: JSON.stringify({
        email: 'alice@example.org',
        settings: { erasureRequestedAt: '2026-01-01T00:00:00.000Z', language: 'fr' },
      }),
    });
    expect(crossWrite.status).toBe(403);

    // Alice writing her own erasureRequestedAt updates allowed setting but NEVER suspends accountStatus
    const selfSettings = await fetch(`${baseUrl}/api/platform/users/settings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': alice.token,
      },
      body: JSON.stringify({
        settings: {
          language: 'fr',
          erasureRequestedAt: '2026-01-02T00:00:00.000Z',
          accountStatus: 'suspended',
        },
      }),
    });
    expect(selfSettings.status).toBe(200);
    const aliceStore = storeRef.readStore().users.find((u: any) => u.id === alice.user.id);
    expect(aliceStore.accountStatus).toBe('active');
    expect(aliceStore.consentAccepted).toBe(true);
    expect(aliceStore.settings.language).toBe('fr');

    // Non-admin cannot hit admin status endpoint
    const bobAdminAttempt = await fetch(`${baseUrl}/api/admin/users/${alice.user.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-vantage-session': bob.token },
      body: JSON.stringify({ accountStatus: 'suspended' }),
    });
    expect(bobAdminAttempt.status).toBe(401);

    // Admin can update accountStatus
    const adminCookie = await loginAdmin();
    const adminStatus = await fetch(`${baseUrl}/api/admin/users/${alice.user.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ accountStatus: 'suspended', consentAccepted: false }),
    });
    expect(adminStatus.status).toBe(200);
    const updatedAlice = await adminStatus.json();
    expect(updatedAlice.user.accountStatus).toBe('suspended');
    expect(updatedAlice.user.consentAccepted).toBe(false);
  });

  it('5. scores assessments strictly on the server with keyed HMAC-SHA256 tamper detection', async () => {
    const candidate = await registerUser('candidate@example.org', 'Verified Candidate');

    // Unauthenticated blocked
    const unauth = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responses: buildCompleteResponses() }),
    });
    expect(unauth.status).toBe(401);

    // Client-computed result payload rejected (must submit raw responses)
    const clientComputedAttempt = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': candidate.token,
      },
      body: JSON.stringify({
        result: { cognitive: { overallPercentile: 99 }, riasec: { hollandCode: 'IRA' } },
      }),
    });
    expect(clientComputedAttempt.status).toBe(400);

    // Valid raw responses scored on server
    const responses = buildCompleteResponses();
    const submitRes = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': candidate.token,
      },
      body: JSON.stringify({ responses, normGroupId: 'norm_tertiary_all' }),
    });
    expect(submitRes.status).toBe(200);
    const submitData = await submitRes.json();
    expect(submitData.saved).toBe(true);
    expect(submitData.sha256Checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(submitData.assessment.integrityVerified).toBe(true);
    expect(submitData.assessment.assessedCategories.length).toBe(6);

    // Verify reads check integrity and detect tampering
    const getRes = await fetch(`${baseUrl}/api/platform/assessments/${submitData.assessment.id}`, {
      headers: { 'x-vantage-session': candidate.token },
    });
    expect(getRes.status).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.integrityVerified).toBe(true);

    // Simulate tampering in store -> server detects digest mismatch
    const stored = storeRef
      .readStore()
      .assessmentResults.find((r: any) => r.id === submitData.assessment.id);
    stored.cognitive.overallPercentile = 12;
    const tamperedRes = await fetch(
      `${baseUrl}/api/platform/assessments/${submitData.assessment.id}`,
      { headers: { 'x-vantage-session': candidate.token } }
    );
    const tamperedJson = await tamperedRes.json();
    expect(tamperedJson.integrityVerified).toBe(false);
    // Restore
    stored.cognitive.overallPercentile = submitData.assessment.cognitive.overallPercentile;
  });

  it('6. mints verified badges strictly from stored server scores and checks HMAC signatures on verify', async () => {
    const badgeUser = await registerUser('badge-holder@example.org', 'Genuine Candidate');

    // Unauthenticated rejected
    const unauthBadge = await fetch(`${baseUrl}/api/badges/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateName: 'Forged Name', cognitivePercentile: 99 }),
    });
    expect(unauthBadge.status).toBe(401);

    // User with no server assessment cannot mint badge
    const noAssessment = await fetch(`${baseUrl}/api/badges/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': badgeUser.token,
      },
      body: JSON.stringify({
        candidateName: 'Forged Name',
        hollandCode: 'ZZZ',
        cognitivePercentile: 99,
        ipqScore: 99,
      }),
    });
    expect(noAssessment.status).toBe(400);

    // Submit real assessment first
    const assessRes = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': badgeUser.token,
      },
      body: JSON.stringify({ responses: buildCompleteResponses() }),
    });
    const assessJson = await assessRes.json();

    // Attempt to forge candidateName / cognitivePercentile / hollandCode in badge POST
    const badgeRes = await fetch(`${baseUrl}/api/badges/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': badgeUser.token,
      },
      body: JSON.stringify({
        resultId: assessJson.assessment.id,
        candidateName: 'Hacker Spoofed Name',
        hollandCode: 'XXX',
        cognitivePercentile: 99,
        ipqScore: 99,
        emotionalScore: 99,
        topCareerTitle: 'Principal Systems Architect',
      }),
    });
    expect(badgeRes.status).toBe(200);
    const badgeJson = await badgeRes.json();
    expect(badgeJson.badge.candidateName).toBe('Genuine Candidate');
    expect(badgeJson.badge.hollandCode).toBe(assessJson.assessment.riasec.hollandCode);
    expect(badgeJson.badge.cognitivePercentile).toBe(assessJson.assessment.cognitive.overallPercentile);
    expect(badgeJson.badge.digest).toMatch(/^[A-F0-9]{64}$/);

    // Public verify confirms valid signature
    const verifyRes = await fetch(`${baseUrl}/api/badges/verify/${badgeJson.badge.verificationId}`);
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.verified).toBe(true);

    // Tampering with stored badge percentile invalidates verification signature
    const storedBadge = storeRef
      .readStore()
      .verifiedBadges.find((b: any) => b.verificationId === badgeJson.badge.verificationId);
    storedBadge.cognitivePercentile = 100;
    const tamperedVerify = await fetch(
      `${baseUrl}/api/badges/verify/${badgeJson.badge.verificationId}`
    );
    expect(tamperedVerify.status).toBe(404);
  });

  it('7. enforces login, server pricing, pending checkout, and HMAC gateway settlement before org activation', async () => {
    const buyer = await registerUser('dean@uni.example.org', 'Dean Buyer');

    // Unauthenticated checkout blocked
    const unauth = await fetch(`${baseUrl}/api/commercial/institutional-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        institutionName: 'Spoof University',
        billingEmail: 'dean@uni.example.org',
        method: 'gpay',
        currency: 'USD',
        amount: 0.01,
        candidateScale: 5000,
      }),
    });
    expect(unauth.status).toBe(401);

    // Authenticated checkout ignores client amount=0.01 and keeps org unverified & pending even for gpay
    const checkoutRes = await fetch(`${baseUrl}/api/commercial/institutional-checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': buyer.token,
      },
      body: JSON.stringify({
        institutionName: 'Pan-African Institute of Tech',
        billingEmail: 'dean@uni.example.org',
        method: 'gpay',
        currency: 'USD',
        amount: 0.01,
        candidateScale: 1000,
      }),
    });
    expect(checkoutRes.status).toBe(200);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutJson.amount).toBe(3500); // authoritative server price for 1000 seats
    expect(checkoutJson.paymentStatus).toBe('pending');
    expect(checkoutJson.organization.verified).toBe(false);
    expect(checkoutJson.organization.maxCohortSeats).toBe(0);

    // Client self-settlement via /api/commercial/payment-verify with free-text reference CANNOT settle
    const selfVerifyRes = await fetch(`${baseUrl}/api/commercial/payment-verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': buyer.token,
      },
      body: JSON.stringify({
        transactionId: checkoutJson.transactionId,
        settlementReference: 'FAKE-WIRE-REF-999',
        checkoutProofToken: checkoutJson.checkoutProofToken,
      }),
    });
    expect(selfVerifyRes.status).toBe(200);
    const selfVerifyJson = await selfVerifyRes.json();
    expect(selfVerifyJson.verified).toBe(false);
    expect(selfVerifyJson.paymentStatus).toBe('pending');
    expect(selfVerifyJson.organizationVerified).toBe(false);

    // Bad webhook signature rejected
    const badWebhookPayload = JSON.stringify({
      transactionId: checkoutJson.transactionId,
      status: 'paid',
      paidAmount: 3500,
      currency: 'USD',
    });
    const badWebhook = await fetch(`${baseUrl}/api/commercial/gateway-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gateway-signature': 'deadbeef',
      },
      body: badWebhookPayload,
    });
    expect(badWebhook.status).toBe(401);

    // Underpaid webhook rejected with 422
    const underpaidBody = JSON.stringify({
      transactionId: checkoutJson.transactionId,
      status: 'paid',
      paidAmount: 0.01,
      currency: 'USD',
    });
    const underpaidSig = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(underpaidBody)
      .digest('hex');
    const underpaidWebhook = await fetch(`${baseUrl}/api/commercial/gateway-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gateway-signature': `sha256=${underpaidSig}`,
      },
      body: underpaidBody,
    });
    expect(underpaidWebhook.status).toBe(422);

    // Valid full-amount signed gateway webhook activates organization, seats, and owner role
    const validBody = JSON.stringify({
      transactionId: checkoutJson.transactionId,
      status: 'paid',
      paidAmount: 3500,
      currency: 'USD',
      gatewayReference: 'GW-LIVE-1001',
    });
    const validSig = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(validBody)
      .digest('hex');
    const validWebhook = await fetch(`${baseUrl}/api/commercial/gateway-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gateway-signature': `sha256=${validSig}`,
      },
      body: validBody,
    });
    expect(validWebhook.status).toBe(200);
    const validJson = await validWebhook.json();
    expect(validJson.settled).toBe(true);
    expect(validJson.organizationVerified).toBe(true);
    expect(validJson.maxCohortSeats).toBe(1000);

    // Payment verify now confirms settled
    const confirmRes = await fetch(`${baseUrl}/api/commercial/payment-verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': buyer.token,
      },
      body: JSON.stringify({ transactionId: checkoutJson.transactionId }),
    });
    const confirmJson = await confirmRes.json();
    expect(confirmJson.verified).toBe(true);
    expect(confirmJson.organizationVerified).toBe(true);
  });

  it('8. authenticates and role-filters /api/platform/bootstrap and /api/government/live-rollup', async () => {
    const unauthBoot = await fetch(`${baseUrl}/api/platform/bootstrap`);
    expect(unauthBoot.status).toBe(401);

    const publicSummary = await fetch(`${baseUrl}/api/platform/public-summary`);
    expect(publicSummary.status).toBe(200);
    const publicJson = await publicSummary.json();
    expect(publicJson).not.toHaveProperty('difAudits');
    expect(publicJson).not.toHaveProperty('govIndicators');
    expect(publicJson).not.toHaveProperty('campaigns');

    const learner = await registerUser('learner-boot@example.org', 'Learner Boot');
    const learnerBoot = await fetch(`${baseUrl}/api/platform/bootstrap`, {
      headers: { 'x-vantage-session': learner.token },
    });
    expect(learnerBoot.status).toBe(200);
    const learnerBootJson = await learnerBoot.json();
    expect(learnerBootJson.difAudits).toEqual([]);
    expect(learnerBootJson.govIndicators).toEqual({});
    expect(learnerBootJson.campaigns).toEqual([]);

    const learnerGov = await fetch(`${baseUrl}/api/government/live-rollup`, {
      headers: { 'x-vantage-session': learner.token },
    });
    expect(learnerGov.status).toBe(403);

    const adminCookie = await loginAdmin();
    const adminBoot = await fetch(`${baseUrl}/api/platform/bootstrap`, {
      headers: { Cookie: adminCookie },
    });
    expect(adminBoot.status).toBe(200);

    const adminGov = await fetch(`${baseUrl}/api/government/live-rollup`, {
      headers: { Cookie: adminCookie },
    });
    expect(adminGov.status).toBe(200);
  });

  it('9. gates AI endpoints behind authentication and per-user quotas', async () => {
    const unauthExtract = await fetch(`${baseUrl}/api/ai/extract-skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentText: 'Experienced software engineer building distributed APIs.' }),
    });
    expect(unauthExtract.status).toBe(401);

    const unauthCareer = await fetch(`${baseUrl}/api/ai/career-analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetCareer: 'Data Scientist' }),
    });
    expect(unauthCareer.status).toBe(401);

    const quotaUser = await registerUser('ai-quota@example.org', 'AI Quota User');
    for (let i = 0; i < 10; i++) {
      const okRes = await fetch(`${baseUrl}/api/ai/extract-skills`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-vantage-session': quotaUser.token,
        },
        body: JSON.stringify({ documentText: 'Experienced software engineer building distributed APIs.' }),
      });
      expect(okRes.status).toBe(200);
    }

    const throttledRes = await fetch(`${baseUrl}/api/ai/extract-skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': quotaUser.token,
      },
      body: JSON.stringify({ documentText: 'Experienced software engineer building distributed APIs.' }),
    });
    expect(throttledRes.status).toBe(429);
  });

  it('10. minimizes /api/supabase/status and enforces database schema RLS hardening', async () => {
    const statusRes = await fetch(`${baseUrl}/api/supabase/status`);
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson).toEqual({ ok: true });
    expect(statusJson).not.toHaveProperty('projectId');
    expect(statusJson).not.toHaveProperty('url');
    expect(statusJson).not.toHaveProperty('serviceRoleConfigured');

    const schemaSql = fs.readFileSync(path.resolve(__dirname, '../supabase/schema.sql'), 'utf-8');
    expect(schemaSql).toContain('DROP POLICY IF EXISTS "Users can insert own verified badges" ON public.verified_badges');
    expect(schemaSql).toContain('DROP POLICY IF EXISTS "Public can verify issued badges" ON public.verified_badges');
    expect(schemaSql).toContain('DROP POLICY IF EXISTS "Users can insert own results" ON public.assessment_results');
    expect(schemaSql).toContain('protect_profile_privileges');
    expect(schemaSql).toContain('is_verified_org_admin');
    expect(schemaSql).toContain('REVOKE ALL ON FUNCTION public.verify_success_badge(TEXT) FROM PUBLIC');
  });
});
