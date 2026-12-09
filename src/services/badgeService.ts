/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Client service for issuing and verifying Vantage Success Badges.
 */

import { AssessmentResultRecord, UserProfile } from '../types';
import { SupportedLanguage } from './i18n';
import { generateHarmonicPredictiveProfile } from './predictiveEngine';
import { getAuthRequestHeaders } from './supabase';

export interface VantageSuccessBadge {
  verificationId: string;
  verificationUrl: string;
  digest: string;
  issuedAt: string;
  language: SupportedLanguage;
  candidateName: string;
  country: string;
  hollandCode: string;
  expressionArchetype: string;
  dominantTrait: string;
  dominantSten: number;
  cognitivePercentile: number;
  ipqScore: number;
  emotionalPct: number;
  topCareerTitle?: string;
  completedModulesCount: number;
  successTitle: string;
  successDescription: string;
  socialPostCopy: string;
  competencyHighlights: string[];
}

const BADGE_STORAGE_PREFIX = 'vantage_success_badge_';

export function loadCachedBadge(resultId: string): VantageSuccessBadge | null {
  try {
    const raw = localStorage.getItem(`${BADGE_STORAGE_PREFIX}${resultId}`);
    if (!raw) return null;
    return JSON.parse(raw) as VantageSuccessBadge;
  } catch {
    return null;
  }
}

export function saveCachedBadge(resultId: string, badge: VantageSuccessBadge): void {
  try {
    localStorage.setItem(`${BADGE_STORAGE_PREFIX}${resultId}`, JSON.stringify(badge));
  } catch {
    // Ignore storage quota exceptions
  }
}

export async function generateVantageSuccessBadge(params: {
  results: AssessmentResultRecord;
  userProfile?: UserProfile | null;
  language: SupportedLanguage;
  topCareerTitle?: string;
}): Promise<VantageSuccessBadge> {
  const { results, userProfile, language, topCareerTitle } = params;
  const forecast =
    results.harmonicForecast || generateHarmonicPredictiveProfile(results, userProfile || undefined);

  const traits = [
    { label: 'Openness', sten: results.bigFive.openness.sten },
    { label: 'Conscientiousness', sten: results.bigFive.conscientiousness.sten },
    { label: 'Extraversion', sten: results.bigFive.extraversion.sten },
    { label: 'Agreeableness', sten: results.bigFive.agreeableness.sten },
    { label: 'Emotional Stability', sten: results.bigFive.emotionalStability.sten },
  ];
  const dominant = traits.reduce((a, b) => (b.sten >= a.sten ? b : a), traits[0]);

  const response = await fetch('/api/badges/generate', {
    method: 'POST',
    headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify({
      assessedCategories: results.assessedCategories || [],
      candidateName: userProfile?.fullName || 'Verified Candidate',
      country: userProfile?.country || '',
      hollandCode: results.riasec.hollandCode,
      expressionArchetype: forecast.expressionArchetype,
      dominantTrait: dominant.label,
      dominantSten: dominant.sten,
      cognitivePercentile: results.cognitive.overallPercentile,
      ipqScore: forecast.inherentPotentialQuotient,
      emotionalPct: results.emotionalCompetencies?.overallPct || 75,
      topCareerTitle: topCareerTitle || '',
      language: language === 'fr' || language === 'pt' ? language : 'en',
      origin: typeof window !== 'undefined' ? window.location.origin : '',
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.badge) {
    throw new Error(data?.error || 'Unable to generate Vantage Success Badge.');
  }

  saveCachedBadge(results.id, data.badge as VantageSuccessBadge);
  return data.badge as VantageSuccessBadge;
}

export async function verifyVantageSuccessBadge(verificationId: string): Promise<{
  verified: boolean;
  badge?: VantageSuccessBadge;
  error?: string;
}> {
  const response = await fetch(`/api/badges/verify/${encodeURIComponent(verificationId)}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.verified || !data?.badge) {
    return {
      verified: false,
      error: data?.error || 'Verification record not found.',
    };
  }
  return {
    verified: true,
    badge: data.badge as VantageSuccessBadge,
  };
}
