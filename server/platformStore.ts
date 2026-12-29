/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Non-blocking Platform Persistence Manager
 * - Keeps an in-memory cache hydrated asynchronously from disk / Supabase PostgreSQL
 * - Serializes disk flushes via fs.promises + atomic temp-file rename (no synchronous event-loop I/O per request)
 * - Syncs domain mutations directly to Supabase PostgreSQL via service role when configured
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  hydrateStoreFromSupabase,
  isSupabaseAdminConfigured,
  syncFullStoreToSupabase,
} from './supabaseAdmin';

export interface PlatformStore {
  users: any[];
  organizations: any[];
  orgMembers: any[];
  occupations: any[];
  campaigns: any[];
  invitations: any[];
  roadmaps: Record<string, Record<string, any[]>>;
  intakeRequests: any[];
  govIndicators: Record<string, any>;
  assessmentResults: any[];
  sessionSummaries: any[];
  difAudits: any[];
  securityLogs: any[];
  verifiedBadges: any[];
  stripeTransactions?: any[];
  stripePayoutLedger?: any[];
  tremendousTransactions?: any[];
  tremendousPayoutLedger?: any[];
  visaTransactions?: any[];
  visaKeyRotation?: {
    activeSlot: 'primary' | 'secondary';
    lastRotatedAt: string | null;
    rotationCount: number;
    lastFingerprint?: string | null;
  } | null;
  customSections: any[] | null;
  mockInterviewSessions?: any[];
  adminProfileOverride?: Record<string, any> | null;
  adminSettings?: Record<string, any> | null;
}

export function createEmptyStore(): PlatformStore {
  return {
    users: [],
    organizations: [],
    orgMembers: [],
    occupations: [],
    campaigns: [],
    invitations: [],
    roadmaps: {},
    intakeRequests: [],
    govIndicators: {},
    assessmentResults: [],
    sessionSummaries: [],
    difAudits: [],
    securityLogs: [],
    verifiedBadges: [],
    stripeTransactions: [],
    stripePayoutLedger: [],
    tremendousTransactions: [],
    tremendousPayoutLedger: [],
    visaTransactions: [],
    visaKeyRotation: {
      activeSlot: 'primary',
      lastRotatedAt: null,
      rotationCount: 0,
      lastFingerprint: null,
    },
    customSections: null,
    mockInterviewSessions: [],
    adminProfileOverride: null,
    adminSettings: null,
  };
}

function normalizeParsedStore(parsed: any): PlatformStore {
  const empty = createEmptyStore();
  return {
    users: Array.isArray(parsed?.users) ? parsed.users : empty.users,
    organizations: Array.isArray(parsed?.organizations) ? parsed.organizations : empty.organizations,
    orgMembers: Array.isArray(parsed?.orgMembers) ? parsed.orgMembers : empty.orgMembers,
    occupations: Array.isArray(parsed?.occupations) ? parsed.occupations : empty.occupations,
    campaigns: Array.isArray(parsed?.campaigns) ? parsed.campaigns : empty.campaigns,
    invitations: Array.isArray(parsed?.invitations) ? parsed.invitations : empty.invitations,
    roadmaps:
      parsed?.roadmaps && typeof parsed.roadmaps === 'object' && !Array.isArray(parsed.roadmaps)
        ? parsed.roadmaps
        : empty.roadmaps,
    intakeRequests: Array.isArray(parsed?.intakeRequests)
      ? parsed.intakeRequests
      : empty.intakeRequests,
    govIndicators:
      parsed?.govIndicators &&
      typeof parsed.govIndicators === 'object' &&
      !Array.isArray(parsed.govIndicators)
        ? parsed.govIndicators
        : empty.govIndicators,
    assessmentResults: Array.isArray(parsed?.assessmentResults)
      ? parsed.assessmentResults
      : empty.assessmentResults,
    sessionSummaries: Array.isArray(parsed?.sessionSummaries)
      ? parsed.sessionSummaries
      : empty.sessionSummaries,
    difAudits: Array.isArray(parsed?.difAudits) ? parsed.difAudits : empty.difAudits,
    securityLogs: Array.isArray(parsed?.securityLogs) ? parsed.securityLogs : empty.securityLogs,
    verifiedBadges: Array.isArray(parsed?.verifiedBadges)
      ? parsed.verifiedBadges
      : empty.verifiedBadges,
    stripeTransactions: Array.isArray(parsed?.stripeTransactions)
      ? parsed.stripeTransactions
      : empty.stripeTransactions,
    stripePayoutLedger: Array.isArray(parsed?.stripePayoutLedger)
      ? parsed.stripePayoutLedger
      : Array.isArray(parsed?.tremendousPayoutLedger)
        ? parsed.tremendousPayoutLedger
        : empty.stripePayoutLedger,
    tremendousTransactions: Array.isArray(parsed?.tremendousTransactions)
      ? parsed.tremendousTransactions
      : empty.tremendousTransactions,
    tremendousPayoutLedger: Array.isArray(parsed?.tremendousPayoutLedger)
      ? parsed.tremendousPayoutLedger
      : empty.tremendousPayoutLedger,
    visaTransactions: Array.isArray(parsed?.visaTransactions)
      ? parsed.visaTransactions
      : empty.visaTransactions,
    visaKeyRotation:
      parsed?.visaKeyRotation && typeof parsed.visaKeyRotation === 'object'
        ? {
            activeSlot:
              parsed.visaKeyRotation.activeSlot === 'secondary' ? 'secondary' : 'primary',
            lastRotatedAt:
              typeof parsed.visaKeyRotation.lastRotatedAt === 'string'
                ? parsed.visaKeyRotation.lastRotatedAt
                : null,
            rotationCount:
              typeof parsed.visaKeyRotation.rotationCount === 'number'
                ? parsed.visaKeyRotation.rotationCount
                : 0,
            lastFingerprint:
              typeof parsed.visaKeyRotation.lastFingerprint === 'string'
                ? parsed.visaKeyRotation.lastFingerprint
                : null,
          }
        : empty.visaKeyRotation,
    customSections: Array.isArray(parsed?.customSections) ? parsed.customSections : null,
    mockInterviewSessions: Array.isArray(parsed?.mockInterviewSessions)
      ? parsed.mockInterviewSessions
      : empty.mockInterviewSessions,
    adminProfileOverride:
      parsed?.adminProfileOverride && typeof parsed.adminProfileOverride === 'object'
        ? parsed.adminProfileOverride
        : null,
    adminSettings:
      parsed?.adminSettings && typeof parsed.adminSettings === 'object'
        ? parsed.adminSettings
        : null,
  };
}

export class PlatformStoreManager {
  private readonly storePath: string | null;
  private readonly dataDir: string | null;
  private cache: PlatformStore = createEmptyStore();
  private initialized = false;
  private writeQueue: Promise<void> = Promise.resolve();
  private mutationQueue: Promise<unknown> = Promise.resolve();

  constructor(storePath?: string | null) {
    if (storePath === null) {
      this.storePath = null;
      this.dataDir = null;
    } else {
      const baseDir = process.env.VERCEL ? '/tmp' : process.cwd();
      const resolved = storePath || path.resolve(baseDir, '.data', 'platform-store.json');
      this.storePath = resolved;
      this.dataDir = path.dirname(resolved);
    }
  }

  async init(): Promise<PlatformStore> {
    if (this.initialized) return this.cache;

    if (this.storePath && this.dataDir) {
      try {
        await fs.promises.mkdir(this.dataDir, { recursive: true });
        try {
          const raw = await fs.promises.readFile(this.storePath, 'utf8');
          this.cache = normalizeParsedStore(JSON.parse(raw));
        } catch (readErr: any) {
          if (readErr?.code !== 'ENOENT') {
            console.warn('[PlatformStore] Recovering from unreadable store snapshot:', readErr?.message);
          }
          this.cache = createEmptyStore();
          await this.flushSnapshotToDisk(this.cache);
        }
      } catch (err: any) {
        console.warn('[PlatformStore] Async init warning:', err?.message || err);
        this.cache = createEmptyStore();
      }
    }

    if (isSupabaseAdminConfigured()) {
      try {
        const hydrated = await hydrateStoreFromSupabase(this.cache);
        if (hydrated) {
          await this.flushSnapshotToDisk(this.cache);
        }
      } catch (err: any) {
        console.warn('[PlatformStore] Supabase hydration warning:', err?.message || err);
      }
    }

    this.initialized = true;
    return this.cache;
  }

  readStore(): PlatformStore {
    return this.cache;
  }

  writeStore(store: PlatformStore): void {
    this.cache = store;
    this.initialized = true;
    if (!this.storePath) return;
    const snapshot = JSON.stringify(store, null, 2);
    this.writeQueue = this.writeQueue
      .then(() => this.flushSerializedToDisk(snapshot))
      .catch((err) => {
        console.warn('[PlatformStore] Async disk write warning:', err?.message || err);
      });
  }

  async flush(): Promise<void> {
    await this.writeQueue;
  }

  async withMutation<T>(fn: (store: PlatformStore) => Promise<T> | T): Promise<T> {
    const run = this.mutationQueue.then(async () => {
      if (!this.initialized) {
        await this.init();
      }
      const result = await fn(this.cache);
      return result;
    });
    this.mutationQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  async resetStore(): Promise<PlatformStore> {
    return this.withMutation(async () => {
      this.cache = createEmptyStore();
      this.initialized = true;
      this.writeStore(this.cache);
      await this.flush();
      return this.cache;
    });
  }

  async syncToSupabase(): Promise<{ configured: boolean; syncedCounts: Record<string, number> }> {
    return await syncFullStoreToSupabase(this.cache);
  }

  private async flushSnapshotToDisk(store: PlatformStore): Promise<void> {
    if (!this.storePath) return;
    await this.flushSerializedToDisk(JSON.stringify(store, null, 2));
  }

  private async flushSerializedToDisk(serializedJson: string): Promise<void> {
    if (!this.storePath || !this.dataDir) return;
    await fs.promises.mkdir(this.dataDir, { recursive: true });
    const tmpPath = `${this.storePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.promises.writeFile(tmpPath, serializedJson, 'utf8');
    await fs.promises.rename(tmpPath, this.storePath);
  }
}
