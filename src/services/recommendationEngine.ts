/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Career Intelligence & Matching Engine
 * Multi-factor psychometric occupational congruence modeling.
 */

import { AssessmentResultRecord, CareerMatch, UserProfile } from '../types';
import { OCCUPATIONAL_DATABASE } from '../data/occupations';
import {
  generateHarmonicPredictiveProfile,
  calculateCareerPredictiveForecast,
} from './predictiveEngine';
import { getAuthRequestHeaders } from './supabase';

/**
 * Calculates Holland Hexagonal Congruence (0-100%)
 * Measures adjacency/distance on the RIASEC hexagon:
 * Same letter = 100%, Adjacent (e.g. R-I, I-A) = 80%, Alternate (e.g. R-A) = 55%, Opposite (e.g. R-S) = 35%
 */
function calculateHexagonalLetterDistance(c1: string, c2: string): number {
  if (c1 === c2) return 100;
  const order = ['R', 'I', 'A', 'S', 'E', 'C'];
  const i1 = order.indexOf(c1);
  const i2 = order.indexOf(c2);
  if (i1 === -1 || i2 === -1) return 60;
  const rawDist = Math.abs(i1 - i2);
  const circularDist = Math.min(rawDist, 6 - rawDist);
  if (circularDist === 1) return 80;
  if (circularDist === 2) return 55;
  return 35; // opposite
}

function calculateRiasecCongruence(userCode: string, occupationCode: string): number {
  const u1 = userCode[0] || 'I';
  const u2 = userCode[1] || 'R';
  const u3 = userCode[2] || 'E';

  const o1 = occupationCode[0] || 'I';
  const o2 = occupationCode[1] || 'R';
  const o3 = occupationCode[2] || 'C';

  const d1 = calculateHexagonalLetterDistance(u1, o1) * 0.55;
  const d2 = calculateHexagonalLetterDistance(u2, o2) * 0.3;
  const d3 = calculateHexagonalLetterDistance(u3, o3) * 0.15;

  return Math.min(99, Math.max(30, Math.round(d1 + d2 + d3)));
}

/**
 * Computes full 5-factor Big Five trait weights dynamically aligned with an occupation's Holland RIASEC profile
 */
function calculateOccupationPersonalityFit(
  results: AssessmentResultRecord,
  occupationCode: string
): number {
  const o = results.bigFive.openness.percentile;
  const c = results.bigFive.conscientiousness.percentile;
  const e = results.bigFive.extraversion.percentile;
  const a = results.bigFive.agreeableness.percentile;
  const es = results.bigFive.emotionalStability.percentile;

  const primary = occupationCode[0] || 'I';
  const secondary = occupationCode[1] || 'R';
  const codePair = `${primary}${secondary}`;

  let weights = { o: 0.25, c: 0.3, e: 0.15, a: 0.15, es: 0.15 };

  if (codePair.includes('I') || codePair.includes('A')) {
    weights = { o: 0.35, c: 0.25, e: 0.1, a: 0.12, es: 0.18 };
  } else if (codePair.includes('E') || codePair.includes('S')) {
    weights = { o: 0.15, c: 0.22, e: 0.25, a: 0.2, es: 0.18 };
  } else if (codePair.includes('C') || codePair.includes('R')) {
    weights = { o: 0.15, c: 0.38, e: 0.1, a: 0.15, es: 0.22 };
  }

  const baseFit =
    o * weights.o + c * weights.c + e * weights.e + a * weights.a + es * weights.es;

  // Modulate slightly by Emotional Intelligence if module 6 was completed
  const eqMod = results.emotionalCompetencies
    ? (results.emotionalCompetencies.overallPct - 50) * 0.08
    : 0;

  return Math.min(98, Math.max(35, Math.round(baseFit + eqMod)));
}

/**
 * Computes cognitive suitability using tiered occupation cognitive demand baselines
 * rather than a single hardcoded 85th-percentile threshold.
 */
function calculateCognitiveSuitability(
  userCognitivePercentile: number,
  occ: CareerMatch
): number {
  let baselineDemand = 65;
  if (occ.demandTier === 'Exponential Growth' || occ.demandTier === 'Transformational') {
    baselineDemand = 76;
  } else if (occ.demandTier === 'High National Demand') {
    baselineDemand = 68;
  } else {
    baselineDemand = 58;
  }

  if (occ.transitionDifficulty === 'Specialized Degree Required') {
    baselineDemand += 6;
  } else if (occ.transitionDifficulty === 'Entry / Direct') {
    baselineDemand -= 6;
  }

  const delta = userCognitivePercentile - baselineDemand;
  // Exceeding the cognitive baseline boosts/maintains suitability without over-penalizing;
  // falling below reduces suitability proportionally.
  if (delta >= 0) {
    return Math.min(99, Math.round(84 + Math.min(15, delta * 0.5)));
  }
  return Math.max(32, Math.round(84 + delta * 0.95));
}

/**
 * Computes readiness from measured workplace skills + verified extracted CV/transcript skills + target industry match
 */
function calculateSkillsReadiness(
  results: AssessmentResultRecord,
  occ: CareerMatch,
  userProfile?: UserProfile
): { skillsReadinessPct: number; hasIndustryMatch: boolean } {
  const avgSkill =
    results.skills.length > 0
      ? results.skills.reduce((sum, s) => sum + s.level, 0) / results.skills.length
      : 55;

  const extracted = (userProfile?.extractedSkills || []).map((s) => s.toLowerCase().trim());
  const essential = (occ.essentialSkills || []).map((s) => s.toLowerCase());

  let cvSkillOverlapBonus = 0;
  if (extracted.length > 0 && essential.length > 0) {
    let matchedCount = 0;
    for (const reqSkill of essential) {
      const tokens = reqSkill.split(/[\s,/()-]+/).filter((t) => t.length > 2);
      if (
        extracted.some(
          (cvSkill) =>
            cvSkill.includes(reqSkill) ||
            reqSkill.includes(cvSkill) ||
            tokens.some((tok) => cvSkill.includes(tok))
        )
      ) {
        matchedCount += 1;
      }
    }
    const overlapRatio = matchedCount / essential.length;
    cvSkillOverlapBonus = Math.round(overlapRatio * 18);
  }

  const hasIndustryMatch =
    Boolean(userProfile?.targetIndustries?.length) &&
    Boolean(
      userProfile?.targetIndustries.some(
        (ind) =>
          occ.industry.toLowerCase().includes(ind.toLowerCase().split(' ')[0]) ||
          ind.toLowerCase().includes(occ.industry.toLowerCase().split(' ')[0])
      )
    );

  const rawReadiness = Math.round(avgSkill * 0.65 + 22 + cvSkillOverlapBonus + (hasIndustryMatch ? 5 : 0));
  return {
    skillsReadinessPct: Math.min(99, Math.max(35, rawReadiness)),
    hasIndustryMatch,
  };
}

/**
 * Match results with Occupational Database, enriched with predictive success forecasting
 */
export function generateCareerRecommendations(
  results: AssessmentResultRecord,
  userProfile?: UserProfile,
  occupationsDatabase: CareerMatch[] = OCCUPATIONAL_DATABASE
): CareerMatch[] {
  if (!occupationsDatabase || occupationsDatabase.length === 0) {
    return [];
  }

  const userHolland = results.riasec.hollandCode;
  const userCognitivePercentile = results.cognitive.overallPercentile;

  const harmonicProfile =
    results.harmonicForecast || generateHarmonicPredictiveProfile(results, userProfile);

  return occupationsDatabase
    .map((occ) => {
      const riasecCongruence = calculateRiasecCongruence(userHolland, occ.riasecCode);
      const personalityFitPct = calculateOccupationPersonalityFit(results, occ.riasecCode);
      const cognitiveSuitabilityPct = calculateCognitiveSuitability(userCognitivePercentile, occ);
      const { skillsReadinessPct: rawSkillsPct, hasIndustryMatch } = calculateSkillsReadiness(
        results,
        occ,
        userProfile
      );

      const aiReadinessBonus =
        harmonicProfile.aiIndustrialAlignment &&
        (occ.demandTier === 'Exponential Growth' || occ.demandTier === 'Transformational')
          ? Math.round((harmonicProfile.aiIndustrialAlignment.overallReadinessPct - 55) * 0.12)
          : 0;
      const skillsReadinessPct = Math.min(99, Math.max(35, rawSkillsPct + aiReadinessBonus));

      const industryBonus = hasIndustryMatch ? 3 : 0;
      const overallMatchScore = Math.min(
        99,
        Math.round(
          riasecCongruence * 0.4 +
            personalityFitPct * 0.25 +
            cognitiveSuitabilityPct * 0.2 +
            skillsReadinessPct * 0.15 +
            industryBonus
        )
      );

      const baseCareerMatch: CareerMatch = {
        ...occ,
        overallMatchScore,
        riasecCongruencePct: riasecCongruence,
        personalityFitPct,
        cognitiveSuitabilityPct,
        skillsReadinessPct,
      };

      const predictiveForecast = calculateCareerPredictiveForecast(
        baseCareerMatch,
        harmonicProfile,
        results
      );

      return {
        ...baseCareerMatch,
        predictiveForecast,
      };
    })
    .sort((a, b) => b.overallMatchScore - a.overallMatchScore);
}

/**
 * Fetch Deep AI Career Intelligence from server backend (fails cleanly if AI service is unavailable)
 */
export async function fetchAiCareerIntelligence(
  targetCareer: string,
  results: AssessmentResultRecord,
  profile?: UserProfile,
  language: 'en' | 'fr' | 'pt' = 'en'
) {
  const harmonic =
    results.harmonicForecast || generateHarmonicPredictiveProfile(results, profile);
  const res = await fetch('/api/ai/career-analysis', {
    method: 'POST',
    headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify({
      targetCareer,
      language,
      profile,
      assessmentScores: {
        riasec: results.riasec,
        primaryHollandCode: results.riasec.hollandCode,
        bigFive: results.bigFive,
        cognitivePercentile: results.cognitive.overallPercentile,
        careerValues: results.careerValues,
        skills: results.skills,
        emotionalCompetencies: results.emotionalCompetencies,
        aiIndustrialAlignment: harmonic.aiIndustrialAlignment,
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new Error('Please sign in to access live AI career intelligence analysis.');
  }
  if (!res.ok) {
    throw new Error(payload?.error || `AI analysis service returned HTTP ${res.status}`);
  }

  return payload;
}

/**
 * Extract structured skills & qualification insights from candidate CV/transcript text via Gemini AI
 */
export async function extractSkillsFromDocumentText(
  documentText: string
): Promise<{
  extractedSkills: string[];
  qualificationSummary: string;
  suggestedIndustries: string[];
}> {
  const res = await fetch('/api/ai/extract-skills', {
    method: 'POST',
    headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify({ documentText }),
  });

  const payload = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new Error('Please sign in to extract CV skills.');
  }
  if (!res.ok) {
    throw new Error(payload?.error || `Skill extraction returned HTTP ${res.status}`);
  }

  return payload;
}
