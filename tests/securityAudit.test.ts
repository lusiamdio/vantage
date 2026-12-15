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
        generateContent: async (args: any) => {
          const promptText = String(args?.contents || '');
          if (promptText.includes('mock interview simulation')) {
            return {
              text: JSON.stringify({
                sessionBrief: 'Calibrated 5-question panel tailored to your psychometric profile.',
                traitCoachingFocus: [
                  'Anchor technical trade-offs with measurable delivery outcomes.',
                  'Highlight collaborative leadership under ambiguity.',
                ],
                questions: [
                  {
                    order: 1,
                    competencyCategory: 'Behavioral (STAR)',
                    prompt: 'Tell me about a complex system outage or blocker you resolved.',
                    interviewerIntent: 'Evaluates structured ownership and accountability.',
                    targetPsychometricTrait: 'Conscientiousness · IRC',
                    recommendedFramework: 'STAR',
                    suggestedDurationSec: 120,
                    keyRubricSignals: ['Clear root cause', 'Cross-team coordination', 'Measurable fix'],
                  },
                  {
                    order: 2,
                    competencyCategory: 'Technical & Domain',
                    prompt: 'How do you design fault-tolerant data pipelines at scale?',
                    interviewerIntent: 'Tests architectural trade-off clarity.',
                    targetPsychometricTrait: 'Investigative Reasoning',
                    recommendedFramework: 'System Breakdown',
                    suggestedDurationSec: 150,
                    keyRubricSignals: ['Idempotency', 'Backpressure handling', 'Observability'],
                  },
                  {
                    order: 3,
                    competencyCategory: 'AI-Augmented Workflow',
                    prompt: 'How do you verify and guard AI-assisted engineering outputs in production?',
                    interviewerIntent: 'Measures AI verification discipline.',
                    targetPsychometricTrait: 'AI-Industrial Alignment',
                    recommendedFramework: 'Metric-First',
                    suggestedDurationSec: 120,
                    keyRubricSignals: ['Evaluation benchmarks', 'Human-in-the-loop review', 'Latency/cost bounds'],
                  },
                  {
                    order: 4,
                    competencyCategory: 'Situational & EQ',
                    prompt: 'How would you mediate a disagreement between product and security leads?',
                    interviewerIntent: 'Assesses emotional regulation and stakeholder alignment.',
                    targetPsychometricTrait: 'Emotional Competency',
                    recommendedFramework: 'CARL',
                    suggestedDurationSec: 120,
                    keyRubricSignals: ['Empathy', 'Risk quantification', 'Shared milestone plan'],
                  },
                  {
                    order: 5,
                    competencyCategory: 'Role Motivation',
                    prompt: 'Why is this occupational track aligned with your long-term trajectory?',
                    interviewerIntent: 'Validates authentic motivation and domain commitment.',
                    targetPsychometricTrait: 'Career Values Alignment',
                    recommendedFramework: 'STAR',
                    suggestedDurationSec: 90,
                    keyRubricSignals: ['Value congruence', 'Evidence of craft', 'Clear growth horizon'],
                  },
                ],
              }),
            };
          }

          if (promptText.includes('mock interview response')) {
            return {
              text: JSON.stringify({
                overallScore: 84,
                readinessBand: 'Strong Contender',
                starAlignment: {
                  situation: 86,
                  task: 82,
                  action: 85,
                  result: 83,
                },
                psychometricAlignmentNote: 'Effectively leverages analytical rigor and structured execution.',
                strengths: ['Clear ownership of technical steps', 'Quantified outcome improvement'],
                refinements: ['State baseline SLA latency before intervention'],
                calibratedSampleAnswer: 'In my previous role, latency spiked 40% during peak traffic...',
                followUpProbe: 'How would that mitigation behave under multi-region failover?',
              }),
            };
          }

          if (promptText.includes('Executive Hiring Panel Debrief')) {
            return {
              text: JSON.stringify({
                overallReadinessScore: 84,
                hiringVerdict: 'Strong Hire Signal',
                executiveSummary: 'Demonstrates structured problem-solving aligned with measured cognitive strengths.',
                topPsychometricEdges: [
                  'High Investigative discipline strengthens root-cause explanations.',
                  'Strong Conscientiousness sustains follow-through on metrics.',
                  'Consistent composure under cross-functional conflict probes.',
                ],
                criticalGapRisks: ['Quantify baseline KPIs earlier in behavioral answers.'],
                sevenDayDrillPlan: [
                  {
                    dayRange: 'Days 1–2',
                    focusArea: 'Metric-First Openings',
                    drillAction: 'Lead every STAR response with the baseline and target KPI.',
                  },
                  {
                    dayRange: 'Days 3–5',
                    focusArea: 'AI Evaluation Depth',
                    drillAction: 'Rehearse 2 regression-testing scenarios for AI workflows.',
                  },
                  {
                    dayRange: 'Days 6–7',
                    focusArea: 'Full Timed Simulation',
                    drillAction: 'Complete a 5-question uninterrupted mock interview at 120s per prompt.',
                  },
                ],
              }),
            };
          }

          return {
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
          };
        },
      },
    } as any;

    const created = createApp({
      sessionSecret: SESSION_SECRET,
      storePath: null,
      adminEmail: ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD,
      paymentWebhookSecret: WEBHOOK_SECRET,
      supabaseTokenVerifier: async (accessToken: string) => {
        if (typeof accessToken === 'string' && accessToken.startsWith('sb_tok_')) {
          const email = accessToken.slice('sb_tok_'.length).trim().toLowerCase();
          if (email.includes('@')) {
            return {
              userId: `sb_${crypto.createHash('sha1').update(email).digest('hex').slice(0, 16)}`,
              email,
            };
          }
        }
        return null;
      },
      stripePaymentFetcher: async (identifier: string) => {
        if (identifier === 'cs_KES_MISMATCH') {
          return { configured: true, ok: true, paid: true, status: 'paid', amount: 3500, currencyCode: 'KES' };
        }
        if (identifier === 'cs_PARTIAL_ZAR') {
          return { configured: true, ok: true, paid: true, status: 'paid', amount: 3500, currencyCode: 'ZAR' };
        }
        if (identifier === 'cs_EXACT_ZAR') {
          return { configured: true, ok: true, paid: true, status: 'paid', amount: 64750, currencyCode: 'ZAR' };
        }
        return { configured: true, ok: true, paid: false, status: 'unpaid', amount: 3500, currencyCode: 'USD' };
      },
      stripeExecuteRequest: async (_baseUrl, _apiKey, method, upstreamPath, payload: any) => {
        if (method === 'GET' && upstreamPath === '/balance') {
          return {
            status: 200,
            data: {
              object: 'balance',
              available: [{ amount: 2500000, currency: 'usd' }],
              pending: [{ amount: 0, currency: 'usd' }],
            },
          };
        }
        if (method === 'GET' && upstreamPath.startsWith('/transfers')) {
          return {
            status: 200,
            data: {
              object: 'list',
              data: [
                {
                  id: 'tr_tenant_a',
                  amount: 5000,
                  currency: 'usd',
                  metadata: {
                    recipientEmail: 'cohort-a@alpha.edu',
                    organizationId: 'org_seed_alpha',
                  },
                },
                {
                  id: 'tr_tenant_b',
                  amount: 20000,
                  currency: 'usd',
                  metadata: {
                    recipientEmail: 'secret@beta.edu',
                    organizationId: 'org_seed_beta',
                  },
                },
              ],
            },
          };
        }
        if (method === 'POST' && upstreamPath === '/transfers') {
          return {
            status: 200,
            data: {
              id: `tr_${crypto.randomBytes(4).toString('hex')}`,
              object: 'transfer',
              amount: Number(payload?.amount || 5000),
              currency: String(payload?.currency || 'usd'),
              destination: String(payload?.destination || 'acct_test_recipient'),
              metadata: {
                recipientEmail: payload?.['metadata[recipientEmail]'] || 'student@alpha.edu',
                organizationId: payload?.['metadata[organizationId]'] || 'platform',
              },
            },
          };
        }
        return { status: 200, data: { object: 'list', data: [] } };
      },
      visaExecuteRequest: async () => ({
        statusCode: 200,
        body: JSON.stringify({
          transactionIdentifier: 'visa_tx_999',
          actionCode: '00',
          approvalCode: 'OK1234',
          responseCode: '00',
          statusDescription: 'Approved',
          rawPan: '411111XXXXXX1111',
          internalSettlementLedger: 'SENSITIVE-POOL-ACCT-9988',
          secretRoutingKey: 'DO_NOT_LEAK',
        }),
      }),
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
    const supabaseAccessToken =
      extra.supabaseAccessToken === null
        ? undefined
        : extra.supabaseAccessToken || `sb_tok_${email}`;
    const res = await fetch(`${baseUrl}/api/platform/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName, ...extra, supabaseAccessToken }),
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

  it('11. authenticates and enforces session ownership on AI mock interview endpoints', async () => {
    // All mock interview endpoints require authentication
    expect((await fetch(`${baseUrl}/api/ai/mock-interview/sessions`)).status).toBe(401);
    expect(
      (
        await fetch(`${baseUrl}/api/ai/mock-interview/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ careerId: 'occ_ai_engineer' }),
        })
      ).status
    ).toBe(401);
    expect(
      (
        await fetch(`${baseUrl}/api/ai/mock-interview/evaluate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: 'iv_x', questionId: 'q_1', answerText: 'My response text here is long enough.' }),
        })
      ).status
    ).toBe(401);
    expect(
      (
        await fetch(`${baseUrl}/api/ai/mock-interview/debrief`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: 'iv_x' }),
        })
      ).status
    ).toBe(401);

    const alice = await registerUser('interview-alice@example.org', 'Alice Interviewee');
    const bob = await registerUser('interview-bob@example.org', 'Bob Competitor');

    // Submit server-scored psychometric assessment for Alice
    const assessRes = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': alice.token,
      },
      body: JSON.stringify({ responses: buildCompleteResponses() }),
    });
    expect(assessRes.status).toBe(200);
    const assessJson = await assessRes.json();

    // Start mock interview session calibrated from Alice's stored assessment
    const startRes = await fetch(`${baseUrl}/api/ai/mock-interview/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': alice.token,
      },
      body: JSON.stringify({
        careerId: 'occ_ai_engineer',
        focusMode: 'balanced',
        difficulty: 'mid_specialist',
        resultId: assessJson.assessment.id,
        language: 'en',
      }),
    });
    expect(startRes.status).toBe(201);
    const startJson = await startRes.json();
    const session = startJson.session;
    expect(session.calibratedFromAssessment).toBe(true);
    expect(session.questions.length).toBe(5);

    const firstQuestionId = session.questions[0].id;

    // Cross-user IDOR attempt by Bob on Alice's session must be blocked (403)
    const bobEvaluate = await fetch(`${baseUrl}/api/ai/mock-interview/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': bob.token,
      },
      body: JSON.stringify({
        sessionId: session.id,
        questionId: firstQuestionId,
        answerText: 'Attempting to evaluate inside another candidate session.',
      }),
    });
    expect(bobEvaluate.status).toBe(403);

    // Short invalid answer rejected (400)
    const shortRes = await fetch(`${baseUrl}/api/ai/mock-interview/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': alice.token,
      },
      body: JSON.stringify({
        sessionId: session.id,
        questionId: firstQuestionId,
        answerText: 'Too short',
      }),
    });
    expect(shortRes.status).toBe(400);

    // Alice evaluates Q1
    const evalRes = await fetch(`${baseUrl}/api/ai/mock-interview/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': alice.token,
      },
      body: JSON.stringify({
        sessionId: session.id,
        questionId: firstQuestionId,
        answerText:
          'Situation: Peak API latency doubled to 900ms. Task: Stabilize checkout within 4 hours. Action: Profiled N+1 queries, added Redis read-through caching, and rolled out circuit breakers. Result: P95 dropped to 140ms with zero errors.',
        responseDurationSec: 112,
      }),
    });
    expect(evalRes.status).toBe(200);
    const evalJson = await evalRes.json();
    expect(evalJson.evaluation.overallScore).toBe(84);
    expect(evalJson.evaluation.starAlignment.result).toBe(83);

    // Bob cannot request debrief for Alice's session
    const bobDebrief = await fetch(`${baseUrl}/api/ai/mock-interview/debrief`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': bob.token,
      },
      body: JSON.stringify({ sessionId: session.id }),
    });
    expect(bobDebrief.status).toBe(403);

    // Bob sees zero sessions in his own history
    const bobSessionsRes = await fetch(`${baseUrl}/api/ai/mock-interview/sessions`, {
      headers: { 'x-vantage-session': bob.token },
    });
    expect(bobSessionsRes.status).toBe(200);
    expect((await bobSessionsRes.json()).sessions).toEqual([]);

    // Alice generates executive hiring panel debrief
    const debriefRes = await fetch(`${baseUrl}/api/ai/mock-interview/debrief`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': alice.token,
      },
      body: JSON.stringify({ sessionId: session.id }),
    });
    expect(debriefRes.status).toBe(200);
    const debriefJson = await debriefRes.json();
    expect(debriefJson.debrief.hiringVerdict).toBe('Strong Hire Signal');
    expect(debriefJson.debrief.sevenDayDrillPlan.length).toBe(3);

    // Alice sees persisted session with debrief
    const aliceSessionsRes = await fetch(`${baseUrl}/api/ai/mock-interview/sessions`, {
      headers: { 'x-vantage-session': alice.token },
    });
    expect(aliceSessionsRes.status).toBe(200);
    const aliceSessions = (await aliceSessionsRes.json()).sessions;
    expect(aliceSessions.length).toBe(1);
    expect(aliceSessions[0].id).toBe(session.id);
    expect(aliceSessions[0].debrief?.hiringVerdict).toBe('Strong Hire Signal');
  });

  it('12. requires verified Supabase email token on registration and overrides client consentDate', async () => {
    // Missing Supabase access token rejected with 401
    const unverifiedRes = await fetch(`${baseUrl}/api/platform/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'unclaimed@example.org',
        fullName: 'Stranger',
        consentDate: '1999-01-01T00:00:00.000Z',
      }),
    });
    expect(unverifiedRes.status).toBe(401);

    // Mismatched email token rejected with 403
    const mismatchRes = await fetch(`${baseUrl}/api/platform/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'victim@example.org',
        fullName: 'Attacker',
        supabaseAccessToken: 'sb_tok_attacker@example.org',
      }),
    });
    expect(mismatchRes.status).toBe(401);

    // Mismatched email token for an ALREADY registered account rejected with 403
    const existingMismatch = await fetch(`${baseUrl}/api/platform/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'escalate@example.org',
        fullName: 'Attacker',
        supabaseAccessToken: 'sb_tok_attacker@example.org',
      }),
    });
    expect(existingMismatch.status).toBe(403);

    // Verified token succeeds and ignores forged consentDate
    const verified = await registerUser('verified-reg@example.org', 'Verified Reg User', {
      consentDate: '1999-01-01T00:00:00.000Z',
    });
    expect(verified.status).toBe(200);
    expect(verified.user.consentAccepted).toBe(true);
    expect(verified.user.consentDate).not.toBe('1999-01-01T00:00:00.000Z');
  });

  it('13. preserves pan-African/French/Portuguese diacritics while stripping dangerous markup', async () => {
    const diacriticRes = await registerUser('francois@example.org', 'François-Xavier Ọlọ́runfẹ́mi', {
      city: 'São Tomé <script>alert(1)</script>',
      country: "Côte d'Ivoire",
    });
    expect(diacriticRes.status).toBe(200);
    expect(diacriticRes.user.fullName).toBe('François-Xavier Ọlọ́runfẹ́mi');
    expect(diacriticRes.user.country).toBe("Côte d'Ivoire");
    expect(diacriticRes.user.city).toContain('São Tomé');
    expect(diacriticRes.user.city).not.toContain('<script>');
  });

  it('14. emits per-request CSP script nonces without unsafe-inline/eval and denies framing', async () => {
    const res1 = await fetch(`${baseUrl}/api/health`);
    const res2 = await fetch(`${baseUrl}/api/health`);
    const csp1 = res1.headers.get('content-security-policy') || '';
    const csp2 = res2.headers.get('content-security-policy') || '';

    expect(res1.headers.get('x-frame-options')).toBe('DENY');
    expect(csp1).toContain("frame-ancestors 'none'");
    expect(csp1).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
    expect(csp1).not.toContain("'unsafe-eval'");
    const scriptDirective = csp1.split(';').find((d) => d.trim().startsWith('script-src')) || '';
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    expect(csp1).not.toBe(csp2);

    // AI Studio preview host allows only explicit AI Studio ancestor origins (no X-Frame-Options DENY, no wildcard *)
    const studioRes = await fetch(`${baseUrl}/api/security/posture`, {
      headers: { 'x-forwarded-host': 'ais-dev-preview123.europe-west2.run.app' },
    });
    const studioCsp = studioRes.headers.get('content-security-policy') || '';
    expect(studioRes.headers.get('x-frame-options')).toBeNull();
    expect(studioCsp).toContain("frame-ancestors 'self' https://aistudio.google.com");
    expect(studioCsp).not.toContain('frame-ancestors *');
    const studioPosture = await studioRes.json();
    expect(studioPosture.runtimeChecks.frameAncestorsPolicy).toBe('allowlisted_studio_ancestors');

    // Arbitrary host still gets strict deny_all
    const otherRes = await fetch(`${baseUrl}/api/health`, {
      headers: { 'x-forwarded-host': 'app.example.com' },
    });
    expect(otherRes.headers.get('x-frame-options')).toBe('DENY');
    expect(otherRes.headers.get('content-security-policy') || '').toContain("frame-ancestors 'none'");
  });

  it('15. rejects fabricated questionIds, invalid optionIds, duplicates, and incomplete (<6 module) batteries', async () => {
    const candidate = await registerUser('catcheck@example.org', 'Catalogue Checker');

    // Unknown questionId rejected
    const fakeIdRes = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': candidate.token,
      },
      body: JSON.stringify({
        responses: [
          {
            questionId: 'invented_q_999',
            category: 'cognitive_aptitude',
            dimension: 'numerical',
            selectedOptionId: 'a',
            numericValue: 5,
            reactionTimeMs: 1000,
            timestamp: '2026-01-15T10:00:00.000Z',
          },
        ],
      }),
    });
    expect(fakeIdRes.status).toBe(400);

    // Incomplete battery (< 6 modules) rejected even with real questionIds
    const allReal = buildCompleteResponses();
    const onlyOneModule = allReal.filter((r) => r.category === 'personality_big_five');
    const partialRes = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': candidate.token,
      },
      body: JSON.stringify({ responses: onlyOneModule }),
    });
    expect(partialRes.status).toBe(400);

    // Invalid optionId rejected
    const badOption = [...allReal];
    badOption[0] = { ...badOption[0], selectedOptionId: 'forged_option_99' };
    const badOptRes = await fetch(`${baseUrl}/api/platform/assessments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': candidate.token,
      },
      body: JSON.stringify({ responses: badOption }),
    });
    expect(badOptRes.status).toBe(400);
  });

  it('16. requires exact currencyCode, exact minor-unit amount, and valid Stripe-Signature on webhook & payment-verify', async () => {
    const zarBuyer = await registerUser('bursar@uct-test.ac.za', 'UCT Bursar');
    const checkoutRes = await fetch(`${baseUrl}/api/commercial/institutional-checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': zarBuyer.token,
      },
      body: JSON.stringify({
        institutionName: 'Cape Precision University',
        billingEmail: 'bursar@uct-test.ac.za',
        method: 'stripe',
        currency: 'ZAR',
        candidateScale: 1000,
        stripeSessionId: 'cs_PARTIAL_ZAR',
      }),
    });
    expect(checkoutRes.status).toBe(200);
    const checkout = await checkoutRes.json();
    expect(checkout.amount).toBe(64750); // 3500 USD * 18.5 ZAR

    // Payment-verify with ZAR 3500 (numeric USD figure, not ZAR 64750!) must reject with 422
    const partialZarVerify = await fetch(`${baseUrl}/api/commercial/payment-verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vantage-session': zarBuyer.token,
      },
      body: JSON.stringify({ transactionId: checkout.transactionId }),
    });
    expect(partialZarVerify.status).toBe(422);

    // Webhook omitting currencyCode must reject with 422
    const noCurrPayload = JSON.stringify({
      transactionId: checkout.transactionId,
      status: 'paid',
      paidAmount: 64750,
    });
    const noCurrSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(noCurrPayload).digest('hex');
    const noCurrRes = await fetch(`${baseUrl}/api/commercial/gateway-webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gateway-signature': `sha256=${noCurrSig}`,
      },
      body: noCurrPayload,
    });
    expect(noCurrRes.status).toBe(422);

    // Invalid Stripe-Signature rejected with 401
    const stripeEventPayload = JSON.stringify({
      id: 'evt_zar_exact_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_PARTIAL_ZAR',
          payment_status: 'paid',
          currency: 'zar',
          amount_total: 6475000, // 64750 ZAR in cents
          payment_intent: 'pi_zar_exact_1',
          metadata: { transactionId: checkout.transactionId },
        },
      },
    });
    const badStripeRes = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${Math.floor(Date.now() / 1000)},v1=${'a'.repeat(64)}`,
      },
      body: stripeEventPayload,
    });
    expect(badStripeRes.status).toBe(401);

    // Valid Stripe-Signature checkout.session.completed settles exact minor-unit ZAR invoice
    const ts = Math.floor(Date.now() / 1000);
    const v1 = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(`${ts}.${stripeEventPayload}`)
      .digest('hex');
    const exactRes = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${ts},v1=${v1}`,
      },
      body: stripeEventPayload,
    });
    expect(exactRes.status).toBe(200);
    const settledJson = await exactRes.json();
    expect(settledJson.settled).toBe(true);
    expect(settledJson.organizationVerified).toBe(true);
  });

  it('17. locks down Stripe GET ledger, scopes transfers to verified org cohort/budget, and caps disbursements', async () => {
    const prevKey = process.env.STRIPE_SECRET_KEY;
    process.env.STRIPE_SECRET_KEY = 'sk_test_unit_test_stripe_key';
    try {
      const regularUser = await registerUser('regular-str@example.org', 'Regular Learner');
      // Regular user blocked from ALL Stripe treasury GET endpoints (403)
      expect(
        (
          await fetch(`${baseUrl}/api/stripe/balance`, {
            headers: { 'x-vantage-session': regularUser.token },
          })
        ).status
      ).toBe(403);
      expect(
        (
          await fetch(`${baseUrl}/api/stripe/transfers`, {
            headers: { 'x-vantage-session': regularUser.token },
          })
        ).status
      ).toBe(403);

      // Provision a verified org + owner ($3,500 settled invoice => $875 org stipend budget) + cohort student
      const orgBuyer = await registerUser('treasury@alpha.edu', 'Alpha Treasury');
      const cohortStudent = await registerUser('cohort-a@alpha.edu', 'Alpha Cohort Student');
      const checkout = await (
        await fetch(`${baseUrl}/api/commercial/institutional-checkout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-vantage-session': orgBuyer.token },
          body: JSON.stringify({
            institutionName: 'Alpha Partner University',
            billingEmail: 'treasury@alpha.edu',
            method: 'stripe',
            currency: 'USD',
            candidateScale: 1000,
          }),
        })
      ).json();

      const settleBody = JSON.stringify({
        transactionId: checkout.transactionId,
        status: 'paid',
        paidAmount: 3500,
        currency: 'USD',
        gatewayReference: 'STR-ALPHA-1',
      });
      const settleSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(settleBody).digest('hex');
      expect(
        (
          await fetch(`${baseUrl}/api/commercial/gateway-webhook`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-gateway-signature': `sha256=${settleSig}` },
            body: settleBody,
          })
        ).status
      ).toBe(200);

      // Attach cohort student to verified Alpha org via admin
      const adminCookie = await loginAdmin();
      await fetch(`${baseUrl}/api/admin/org-members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          organizationId: checkout.organization.id,
          userId: cohortStudent.user.id,
          roleInOrg: 'member',
        }),
      });

      // Org admin only sees own org's ledger transfers on GET /api/stripe/transfers
      const orgTransfersRes = await fetch(`${baseUrl}/api/stripe/transfers`, {
        headers: { 'x-vantage-session': orgBuyer.token },
      });
      expect(orgTransfersRes.status).toBe(200);
      const orgTransfersJson = await orgTransfersRes.json();
      expect(JSON.stringify(orgTransfersJson)).not.toContain('secret@beta.edu');

      // Org admin blocked from sending transfer to non-cohort stranger email (403)
      const strangerTransfer = await fetch(`${baseUrl}/api/stripe/transfers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-vantage-session': orgBuyer.token },
        body: JSON.stringify({
          recipientEmail: 'stranger@outside.org',
          recipientName: 'Outside Stranger',
          destination: 'acct_1Stranger001',
          amount: 50,
          currency: 'USD',
        }),
      });
      expect(strangerTransfer.status).toBe(403);

      // Org admin blocked from sending above single-payout cap ($500) -> 400
      const oversizedTransfer = await fetch(`${baseUrl}/api/stripe/transfers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-vantage-session': orgBuyer.token },
        body: JSON.stringify({
          recipientEmail: 'cohort-a@alpha.edu',
          recipientName: 'Alpha Cohort Student',
          destination: 'acct_1AlphaStudent01',
          amount: 600,
          currency: 'USD',
        }),
      });
      expect(oversizedTransfer.status).toBe(400);

      // Valid payout to verified cohort student ($400) succeeds & deducts org budget ($875 -> $475)
      const okTransfer = await fetch(`${baseUrl}/api/stripe/transfers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-vantage-session': orgBuyer.token },
        body: JSON.stringify({
          recipientEmail: 'cohort-a@alpha.edu',
          recipientName: 'Alpha Cohort Student',
          destination: 'acct_1AlphaStudent01',
          amount: 400,
          currency: 'USD',
        }),
      });
      expect(okTransfer.status).toBe(200);

      // Concurrent 2x $400 payouts against $475 remaining budget: one succeeds (200), one blocked (422)
      const [c1, c2] = await Promise.all([
        fetch(`${baseUrl}/api/stripe/transfers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-vantage-session': orgBuyer.token },
          body: JSON.stringify({
            recipientEmail: 'cohort-a@alpha.edu',
            recipientName: 'Alpha Cohort Student',
            destination: 'acct_1AlphaStudent01',
            amount: 400,
            currency: 'USD',
          }),
        }),
        fetch(`${baseUrl}/api/stripe/transfers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-vantage-session': orgBuyer.token },
          body: JSON.stringify({
            recipientEmail: 'cohort-a@alpha.edu',
            recipientName: 'Alpha Cohort Student',
            destination: 'acct_1AlphaStudent01',
            amount: 400,
            currency: 'USD',
          }),
        }),
      ]);
      const statuses = [c1.status, c2.status].sort();
      expect(statuses).toEqual([200, 422]);
    } finally {
      if (prevKey === undefined) delete process.env.STRIPE_SECRET_KEY;
      else process.env.STRIPE_SECRET_KEY = prevKey;
    }
  });

  it('18. filters Visa upstream payloads for non-superadmin callers', async () => {
    const prevApiKey = process.env.VISA_API_KEY;
    const prevShared = process.env.VISA_SHARED_SECRET;
    process.env.VISA_API_KEY = 'visa_test_key';
    process.env.VISA_SHARED_SECRET = 'visa_test_shared_secret';
    try {
      const individual = await registerUser('visa-indiv@example.org', 'Visa Indiv');
      expect(
        (
          await fetch(`${baseUrl}/api/visa/status`, {
            headers: { 'x-vantage-session': individual.token },
          })
        ).status
      ).toBe(403);

      // Reuse treasury@alpha.edu who is now verified org admin
      const orgAdmin = await registerUser('treasury@alpha.edu', 'Alpha Treasury');
      const orgVisaRes = await fetch(`${baseUrl}/api/visa/payouts/v3/metadata`, {
        headers: { 'x-vantage-session': orgAdmin.token },
      });
      expect(orgVisaRes.status).toBe(200);
      const orgVisaJson = await orgVisaRes.json();
      expect(orgVisaJson).not.toHaveProperty('targetUrl');
      expect(orgVisaJson.data.transactionIdentifier).toBe('visa_tx_999');
      expect(orgVisaJson.data).not.toHaveProperty('rawPan');
      expect(orgVisaJson.data).not.toHaveProperty('internalSettlementLedger');
      expect(orgVisaJson.data).not.toHaveProperty('secretRoutingKey');

      // Superadmin sees unfiltered data
      const adminCookie = await loginAdmin();
      const adminVisaRes = await fetch(`${baseUrl}/api/visa/payouts/v3/metadata`, {
        headers: { Cookie: adminCookie },
      });
      expect(adminVisaRes.status).toBe(200);
      const adminVisaJson = await adminVisaRes.json();
      expect(adminVisaJson.targetUrl).toBeTruthy();
      expect(adminVisaJson.data.rawPan).toBe('411111XXXXXX1111');
    } finally {
      if (prevApiKey === undefined) delete process.env.VISA_API_KEY;
      else process.env.VISA_API_KEY = prevApiKey;
      if (prevShared === undefined) delete process.env.VISA_SHARED_SECRET;
      else process.env.VISA_SHARED_SECRET = prevShared;
    }
  });

  it('19. exposes runtime-derived descriptive /api/security/posture without static compliance claims', async () => {
    const postureRes = await fetch(`${baseUrl}/api/security/posture`);
    expect(postureRes.status).toBe(200);
    const posture = await postureRes.json();
    expect(posture.postureType).toBe('descriptive_runtime_summary');
    expect(posture.advisoryNotice).toBeTruthy();
    expect(posture).not.toHaveProperty('owaspTop10Postured');
    expect(posture).not.toHaveProperty('encryptionAtRest');
    expect(posture.runtimeChecks.cspNonceMode).toBe('per_request_nonce');
    expect(posture.runtimeChecks.frameAncestorsPolicy).toBe('deny_all');
    expect(posture.runtimeChecks.trustedProxyConfigured).toBe(true);
    expect(typeof posture.runtimeChecks.verifiedAssessmentCount).toBe('number');
  });

  it('20. shares rate-limit quotas across app instances via RateLimitStore and pins trustedProxies', async () => {
    const buckets = new Map<string, { count: number; resetTime: number }>();
    const sharedRateStore = {
      async consume(key: string, maxRequests: number, windowMs: number) {
        const now = Date.now();
        const cur = buckets.get(key);
        if (!cur || now > cur.resetTime) {
          buckets.set(key, { count: 1, resetTime: now + windowMs });
          return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 60, count: 1 };
        }
        if (cur.count >= maxRequests) {
          return { allowed: false, remaining: 0, retryAfterSeconds: 60, count: cur.count };
        }
        cur.count += 1;
        return { allowed: true, remaining: Math.max(0, maxRequests - cur.count), retryAfterSeconds: 60, count: cur.count };
      },
    };

    const instanceA = createApp({
      sessionSecret: SESSION_SECRET,
      storePath: null,
      adminEmail: ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD,
      rateLimitStore: sharedRateStore,
      trustedProxies: ['10.10.10.10'],
    });
    const instanceB = createApp({
      sessionSecret: SESSION_SECRET,
      storePath: null,
      adminEmail: ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD,
      rateLimitStore: sharedRateStore,
      trustedProxies: ['10.10.10.10'],
    });
    await instanceA.storeManager.init();
    await instanceB.storeManager.init();

    const srvA = http.createServer(instanceA.app);
    const srvB = http.createServer(instanceB.app);
    await Promise.all([
      new Promise<void>((r) => srvA.listen(0, '127.0.0.1', () => r())),
      new Promise<void>((r) => srvB.listen(0, '127.0.0.1', () => r())),
    ]);
    try {
      const urlA = `http://127.0.0.1:${(srvA.address() as any).port}`;
      const urlB = `http://127.0.0.1:${(srvB.address() as any).port}`;

      // /api/commercial/rfp has limit=15 per 60s; split requests across both instances with spoofed X-Forwarded-For from 127.0.0.1
      // Since 127.0.0.1 is NOT in ['10.10.10.10'], both instances pin req.ip to 127.0.0.1 and hit the shared 429 limit at request #16!
      let hit429 = false;
      for (let i = 0; i < 18; i++) {
        const target = i % 2 === 0 ? urlA : urlB;
        const r = await fetch(`${target}/api/commercial/rfp`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-forwarded-for': `203.0.113.${i + 1}`,
          },
          body: JSON.stringify({
            contactName: 'Proxy Tester',
            organizationName: 'Test Org',
            workEmail: 'proxy@test.org',
          }),
        });
        if (r.status === 429) {
          hit429 = true;
          break;
        }
      }
      expect(hit429).toBe(true);
    } finally {
      await Promise.all([
        new Promise<void>((r) => srvA.close(() => r())),
        new Promise<void>((r) => srvB.close(() => r())),
      ]);
    }
  });
});
