/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Psychometric Scoring Engine
 * Classical Test Theory, 2PL Item Response Theory (2PL-IRT), DIF quarantine filtering,
 * and regional norm-group calibration routines.
 */

import {
  AssessmentCategory,
  AssessmentResultRecord,
  AssessmentSection,
  AssessmentValidityMetrics,
  BigFiveScores,
  CandidateResponse,
  CareerValueItem,
  CognitiveSubScores,
  EmotionalCompetencyScores,
  RiasecScores,
  WorkplaceSkillScore,
} from '../types';
import { generateHarmonicPredictiveProfile } from './predictiveEngine';

export interface NormGroupCalibrationSpec {
  id: string;
  label: string;
  bigFiveOffsets: Record<keyof BigFiveScores, number>; // Sten shift relative to general tertiary baseline
  cognitiveOffsetPct: number;
}

export const NORM_GROUP_CALIBRATIONS: Record<string, NormGroupCalibrationSpec> = {
  norm_tertiary_all: {
    id: 'norm_tertiary_all',
    label: 'Tertiary Graduate Reference Norm (Default)',
    bigFiveOffsets: {
      openness: 0,
      conscientiousness: 0,
      extraversion: 0,
      agreeableness: 0,
      emotionalStability: 0,
    },
    cognitiveOffsetPct: 0,
  },
  norm_tvet_applied: {
    id: 'norm_tvet_applied',
    label: 'Technical & TVET Applied Vocational Norm',
    bigFiveOffsets: {
      openness: 0.3,
      conscientiousness: 0.2,
      extraversion: 0.1,
      agreeableness: -0.2,
      emotionalStability: 0.1,
    },
    cognitiveOffsetPct: 4,
  },
  norm_stem_honors: {
    id: 'norm_stem_honors',
    label: 'STEM Honors & Advanced Computing Norm',
    bigFiveOffsets: {
      openness: -0.5,
      conscientiousness: -0.4,
      extraversion: 0.4,
      agreeableness: 0.3,
      emotionalStability: -0.2,
    },
    cognitiveOffsetPct: -8,
  },
  norm_executive_leadership: {
    id: 'norm_executive_leadership',
    label: 'Executive & Institutional Leadership Norm',
    bigFiveOffsets: {
      openness: -0.3,
      conscientiousness: -0.6,
      extraversion: -0.7,
      agreeableness: 0.2,
      emotionalStability: -0.6,
    },
    cognitiveOffsetPct: -10,
  },
  norm_secondary: {
    id: 'norm_secondary',
    label: 'Senior Secondary & Pre-University Youth (16–19)',
    bigFiveOffsets: {
      openness: 0.4,
      conscientiousness: 0.6,
      extraversion: -0.2,
      agreeableness: 0.1,
      emotionalStability: 0.5,
    },
    cognitiveOffsetPct: 8,
  },
  norm_public_sector: {
    id: 'norm_public_sector',
    label: 'Public Administration & Policy Professionals',
    bigFiveOffsets: {
      openness: 0.1,
      conscientiousness: -0.4,
      extraversion: 0.1,
      agreeableness: -0.4,
      emotionalStability: -0.3,
    },
    cognitiveOffsetPct: -4,
  },
};

// Legacy ID aliases for backward compatibility with older saved settings
NORM_GROUP_CALIBRATIONS.norm_vocational = {
  ...NORM_GROUP_CALIBRATIONS.norm_tvet_applied,
  id: 'norm_tvet_applied',
};
NORM_GROUP_CALIBRATIONS.norm_stem_tech = {
  ...NORM_GROUP_CALIBRATIONS.norm_stem_honors,
  id: 'norm_stem_honors',
};
NORM_GROUP_CALIBRATIONS.norm_executive = {
  ...NORM_GROUP_CALIBRATIONS.norm_executive_leadership,
  id: 'norm_executive_leadership',
};

/**
 * Standard Sten score conversion (1..10, Mean = 5.5)
 */
function rawToSten(raw: number, minRaw: number, maxRaw: number, offset: number = 0): number {
  if (maxRaw <= minRaw) return 5;
  const normalized = (raw - minRaw) / (maxRaw - minRaw); // 0 to 1
  const sten = Math.round(1 + normalized * 9 + offset);
  return Math.max(1, Math.min(10, sten));
}

/**
 * Convert Sten (1-10) to representative percentile
 */
export function stenToPercentile(sten: number): number {
  const percentileMap: Record<number, number> = {
    1: 4,
    2: 10,
    3: 20,
    4: 38,
    5: 50,
    6: 62,
    7: 80,
    8: 91,
    9: 97,
    10: 99,
  };
  return percentileMap[Math.max(1, Math.min(10, Math.round(sten)))] ?? 50;
}

export function stenToLevel(sten: number): 'Low' | 'Moderate' | 'High' | 'Very High' {
  if (sten <= 3) return 'Low';
  if (sten <= 5) return 'Moderate';
  if (sten <= 8) return 'High';
  return 'Very High';
}

/**
 * Applies norm-group recalibration cleanly to a scored result without re-running raw item responses
 */
export function applyNormGroupCalibration(
  result: AssessmentResultRecord,
  normGroupId: string = 'norm_tertiary_all'
): AssessmentResultRecord {
  const spec = NORM_GROUP_CALIBRATIONS[normGroupId] || NORM_GROUP_CALIBRATIONS.norm_tertiary_all;
  const baseSpec = NORM_GROUP_CALIBRATIONS[result.normGroupId || 'norm_tertiary_all'] || NORM_GROUP_CALIBRATIONS.norm_tertiary_all;

  if (spec.id === baseSpec.id && result.normGroupId === spec.id) {
    return result;
  }

  const adjustTrait = (
    dimKey: keyof BigFiveScores,
    trait: BigFiveScores['openness']
  ): BigFiveScores['openness'] => {
    const netShift = spec.bigFiveOffsets[dimKey] - baseSpec.bigFiveOffsets[dimKey];
    const nextSten = Math.max(1, Math.min(10, Math.round(trait.sten + netShift)));
    return {
      raw: trait.raw,
      sten: nextSten,
      percentile: stenToPercentile(nextSten),
      level: stenToLevel(nextSten),
    };
  };

  const adjustedBigFive: BigFiveScores = {
    openness: adjustTrait('openness', result.bigFive.openness),
    conscientiousness: adjustTrait('conscientiousness', result.bigFive.conscientiousness),
    extraversion: adjustTrait('extraversion', result.bigFive.extraversion),
    agreeableness: adjustTrait('agreeableness', result.bigFive.agreeableness),
    emotionalStability: adjustTrait('emotionalStability', result.bigFive.emotionalStability),
  };

  const netCogShift = spec.cognitiveOffsetPct - baseSpec.cognitiveOffsetPct;
  const nextCogPct = Math.min(99, Math.max(1, Math.round(result.cognitive.overallPercentile + netCogShift)));
  const overallBand =
    nextCogPct >= 85
      ? 'Superior'
      : nextCogPct >= 70
      ? 'Above Average'
      : nextCogPct >= 45
      ? 'Average'
      : 'Developing';

  const recalibrated: AssessmentResultRecord = {
    ...result,
    normGroupId: spec.id,
    bigFive: adjustedBigFive,
    cognitive: {
      ...result.cognitive,
      overallPercentile: nextCogPct,
      overallBand,
    },
  };

  recalibrated.harmonicForecast = generateHarmonicPredictiveProfile(recalibrated);
  return recalibrated;
}

/**
 * Check for straightline response patterns or rushed timing
 */
export function evaluateAssessmentValidity(responses: CandidateResponse[]): AssessmentValidityMetrics {
  if (!responses.length) {
    return {
      consistencyScore: 0,
      straightlineDetected: false,
      extremeResponseStyle: false,
      averageReactionTimeMs: 0,
      status: 'invalid',
      notes: 'No response data recorded.',
    };
  }

  const totalReactionTime = responses.reduce((acc, r) => acc + (r.reactionTimeMs || 3000), 0);
  const averageReactionTimeMs = Math.round(totalReactionTime / responses.length);

  const likertValues = responses
    .filter((r) => r.numericValue !== undefined && r.category !== 'career_values')
    .map((r) => r.numericValue as number);

  let straightlineDetected = false;
  if (likertValues.length >= 6) {
    const counts: Record<number, number> = {};
    likertValues.forEach((v) => {
      counts[v] = (counts[v] || 0) + 1;
    });
    const maxFreq = Math.max(...Object.values(counts));
    if (maxFreq / likertValues.length > 0.8) {
      straightlineDetected = true;
    }
  }

  let extremeResponseStyle = false;
  if (likertValues.length >= 6) {
    const extremeCount = likertValues.filter((v) => v === 1 || v === 5).length;
    if (extremeCount / likertValues.length > 0.85) {
      extremeResponseStyle = true;
    }
  }

  let status: 'valid' | 'caution' | 'invalid' = 'valid';
  const notes: string[] = [];

  if (averageReactionTimeMs < 1200) {
    status = 'caution';
    notes.push('Accelerated completion speed indicates possible rapid guessing.');
  }

  if (straightlineDetected) {
    status = 'caution';
    notes.push('Invariant response style (straightlining) detected across items.');
  }

  if (extremeResponseStyle) {
    notes.push('Extreme-endpoint responding tendency observed across Likert prompts.');
  }

  if (notes.length === 0) {
    notes.push('Standard response latency and item differentiation verified. Normative calibration intact.');
  }

  return {
    consistencyScore: straightlineDetected ? 48 : averageReactionTimeMs < 1200 ? 72 : 94,
    straightlineDetected,
    extremeResponseStyle,
    averageReactionTimeMs,
    status,
    notes: notes.join(' '),
  };
}

/**
 * Main Psychometric Score Calculation with 2PL-IRT weighting, reverse-scoring,
 * DIF quarantine exclusion, partial-battery tracking, and norm calibration.
 */
export function calculatePsychometricScores(
  sections: AssessmentSection[],
  responses: CandidateResponse[],
  userId: string = 'usr_current',
  normGroupId: string = 'norm_tertiary_all'
): AssessmentResultRecord {
  const validity = evaluateAssessmentValidity(responses);
  const responseMap = new Map<string, CandidateResponse>();
  const respondedCategoriesSet = new Set<AssessmentCategory>();
  responses.forEach((r) => {
    responseMap.set(r.questionId, r);
    respondedCategoriesSet.add(r.category);
  });

  const normSpec = NORM_GROUP_CALIBRATIONS[normGroupId] || NORM_GROUP_CALIBRATIONS.norm_tertiary_all;

  // 1. BIG FIVE SCORING (2PL-IRT weighted sum + reverse scoring)
  const rawBigFive: Record<string, { weightedSum: number; weightTotal: number; rawSum: number; count: number }> = {
    openness: { weightedSum: 0, weightTotal: 0, rawSum: 0, count: 0 },
    conscientiousness: { weightedSum: 0, weightTotal: 0, rawSum: 0, count: 0 },
    extraversion: { weightedSum: 0, weightTotal: 0, rawSum: 0, count: 0 },
    agreeableness: { weightedSum: 0, weightTotal: 0, rawSum: 0, count: 0 },
    emotionalStability: { weightedSum: 0, weightTotal: 0, rawSum: 0, count: 0 },
  };

  // 2. HOLLAND RIASEC SCORING
  const rawRiasec: Record<string, { weightedSum: number; weightTotal: number; count: number }> = {
    realistic: { weightedSum: 0, weightTotal: 0, count: 0 },
    investigative: { weightedSum: 0, weightTotal: 0, count: 0 },
    artistic: { weightedSum: 0, weightTotal: 0, count: 0 },
    social: { weightedSum: 0, weightTotal: 0, count: 0 },
    enterprising: { weightedSum: 0, weightTotal: 0, count: 0 },
    conventional: { weightedSum: 0, weightTotal: 0, count: 0 },
  };

  // 3. COGNITIVE APTITUDE SCORING (2PL-IRT calibrated ability credit)
  const rawCognitive: Record<
    string,
    { correct: number; total: number; weightedCorrect: number; weightedTotal: number; totalSpeedMs: number }
  > = {
    numerical: { correct: 0, total: 0, weightedCorrect: 0, weightedTotal: 0, totalSpeedMs: 0 },
    verbal: { correct: 0, total: 0, weightedCorrect: 0, weightedTotal: 0, totalSpeedMs: 0 },
    abstractPattern: { correct: 0, total: 0, weightedCorrect: 0, weightedTotal: 0, totalSpeedMs: 0 },
    logicalDeduction: { correct: 0, total: 0, weightedCorrect: 0, weightedTotal: 0, totalSpeedMs: 0 },
  };

  // 4. WORKPLACE SKILLS, CAREER VALUES & EMOTIONAL COMPETENCIES
  const rawValues: Record<string, { sum: number; count: number }> = {};
  const rawSkills: Record<string, { sum: number; count: number }> = {};
  const rawEmotional: Record<string, { weightedSum: number; weightTotal: number; count: number }> = {
    selfAwareness: { weightedSum: 0, weightTotal: 0, count: 0 },
    emotionRegulation: { weightedSum: 0, weightTotal: 0, count: 0 },
    empathy: { weightedSum: 0, weightTotal: 0, count: 0 },
    socialDeftness: { weightedSum: 0, weightTotal: 0, count: 0 },
  };

  const resolveLikertValue = (q: AssessmentSection['questions'][number], resp: CandidateResponse): number => {
    const scoreValues = q.options
      .map((o) => o.scoreValue)
      .filter((v): v is number => typeof v === 'number');
    const minScore = scoreValues.length ? Math.min(...scoreValues) : 1;
    const maxScore = scoreValues.length ? Math.max(...scoreValues) : 5;
    const baseVal = resp.numericValue ?? q.options.find((o) => o.id === resp.selectedOptionId)?.scoreValue ?? 3;
    return q.isReverseScored ? minScore + maxScore - baseVal : baseVal;
  };

  // Process all non-quarantined questions that have recorded responses (no fabricated defaults for unattempted items)
  sections.forEach((sec) => {
    sec.questions.forEach((q) => {
      if ((q.difStatus || '').toLowerCase().includes('quarantined')) {
        return; // Exclude DIF-quarantined items from scoring
      }

      const resp = responseMap.get(q.id);
      if (!resp) {
        return; // Never fabricate scores for unattempted modules/items
      }

      const discriminationA = Math.max(0.4, Math.min(3.0, q.irtDiscriminationA ?? 1.2));
      const difficultyB = Math.max(-3.0, Math.min(3.0, q.irtDifficultyB ?? 0.0));

      if (sec.category === 'personality_big_five') {
        const val = resolveLikertValue(q, resp);
        if (rawBigFive[q.dimension]) {
          rawBigFive[q.dimension].weightedSum += val * discriminationA;
          rawBigFive[q.dimension].weightTotal += discriminationA;
          rawBigFive[q.dimension].rawSum += val;
          rawBigFive[q.dimension].count += 1;
        }
      } else if (sec.category === 'career_interests_riasec') {
        const val = resolveLikertValue(q, resp);
        if (rawRiasec[q.dimension]) {
          rawRiasec[q.dimension].weightedSum += val * discriminationA;
          rawRiasec[q.dimension].weightTotal += discriminationA;
          rawRiasec[q.dimension].count += 1;
        }
      } else if (sec.category === 'cognitive_aptitude') {
        const dim = q.dimension;
        if (!rawCognitive[dim]) {
          rawCognitive[dim] = { correct: 0, total: 0, weightedCorrect: 0, weightedTotal: 0, totalSpeedMs: 0 };
        }
        const diffMultiplier = 1 + Math.max(-0.4, Math.min(0.8, difficultyB * 0.25));
        const itemWeight = discriminationA * diffMultiplier;
        rawCognitive[dim].total += 1;
        rawCognitive[dim].weightedTotal += itemWeight;
        rawCognitive[dim].totalSpeedMs += resp.reactionTimeMs || 0;
        const chosenOpt = q.options.find((opt) => opt.id === resp.selectedOptionId);
        if (chosenOpt?.isCorrect) {
          rawCognitive[dim].correct += 1;
          rawCognitive[dim].weightedCorrect += itemWeight;
        }
      } else if (sec.category === 'career_values') {
        if (!rawValues[q.dimension]) rawValues[q.dimension] = { sum: 0, count: 0 };
        const val = resolveLikertValue(q, resp);
        rawValues[q.dimension].sum += val;
        rawValues[q.dimension].count += 1;
      } else if (sec.category === 'workplace_skills') {
        if (!rawSkills[q.dimension]) rawSkills[q.dimension] = { sum: 0, count: 0 };
        const val = resolveLikertValue(q, resp);
        rawSkills[q.dimension].sum += val;
        rawSkills[q.dimension].count += 1;
      } else if (sec.category === 'emotional_competencies') {
        const val = resolveLikertValue(q, resp);
        if (!rawEmotional[q.dimension]) {
          rawEmotional[q.dimension] = { weightedSum: 0, weightTotal: 0, count: 0 };
        }
        rawEmotional[q.dimension].weightedSum += val * discriminationA;
        rawEmotional[q.dimension].weightTotal += discriminationA;
        rawEmotional[q.dimension].count += 1;
      }
    });
  });

  // 1. Build Big Five (defaults cleanly to neutral baseline if Big Five battery was not attempted)
  const computeDimensionSten = (dim: keyof BigFiveScores) => {
    const data = rawBigFive[dim];
    if (!data || data.count === 0 || data.weightTotal === 0) {
      return {
        raw: 0,
        sten: 5,
        percentile: 50,
        level: 'Moderate' as const,
      };
    }
    const weightedAvg = data.weightedSum / data.weightTotal;
    const sten = rawToSten(weightedAvg, 1, 5, normSpec.bigFiveOffsets[dim] || 0);
    const percentile = stenToPercentile(sten);
    return {
      raw: Number(data.rawSum.toFixed(1)),
      sten,
      percentile,
      level: stenToLevel(sten),
    };
  };

  const bigFive: BigFiveScores = {
    openness: computeDimensionSten('openness'),
    conscientiousness: computeDimensionSten('conscientiousness'),
    extraversion: computeDimensionSten('extraversion'),
    agreeableness: computeDimensionSten('agreeableness'),
    emotionalStability: computeDimensionSten('emotionalStability'),
  };

  // 2. Build RIASEC
  const riasecAssessed = respondedCategoriesSet.has('career_interests_riasec');
  const riasecScoresNumeric: Record<string, number> = {};
  Object.keys(rawRiasec).forEach((dim) => {
    const data = rawRiasec[dim];
    const pct = data.weightTotal > 0 ? ((data.weightedSum / data.weightTotal) / 5) * 100 : 50;
    riasecScoresNumeric[dim] = Math.round(Math.min(100, Math.max(0, pct)));
  });

  const sortedRiasec = Object.entries(riasecScoresNumeric).sort((a, b) => b[1] - a[1]);
  const primaryCodeLetter = sortedRiasec[0][0][0].toUpperCase();
  const secondaryCodeLetter = sortedRiasec[1][0][0].toUpperCase();
  const tertiaryCodeLetter = sortedRiasec[2][0][0].toUpperCase();
  const hollandCode = `${primaryCodeLetter}${secondaryCodeLetter}${tertiaryCodeLetter}`;

  const riasec: RiasecScores = {
    realistic: riasecScoresNumeric.realistic,
    investigative: riasecScoresNumeric.investigative,
    artistic: riasecScoresNumeric.artistic,
    social: riasecScoresNumeric.social,
    enterprising: riasecScoresNumeric.enterprising,
    conventional: riasecScoresNumeric.conventional,
    primaryCode: primaryCodeLetter,
    secondaryCode: secondaryCodeLetter,
    tertiaryCode: tertiaryCodeLetter,
    hollandCode,
    profileDescription: riasecAssessed
      ? `High vocational affinity for ${sortedRiasec[0][0].toUpperCase()} and ${sortedRiasec[1][0].toUpperCase()} career domains, blending disciplined systematic analysis with targeted execution.`
      : 'RIASEC Vocational Battery was not included in this single-module session; default neutral baseline applied.',
  };

  // 3. Build Cognitive Subscores (tracked strictly over attempted items)
  let totalCorrect = 0;
  let totalQuestions = 0;
  let totalWeightedCorrect = 0;
  let totalWeightedQuestions = 0;

  const buildCogSub = (dim: string) => {
    const item = rawCognitive[dim] || { correct: 0, total: 0, weightedCorrect: 0, weightedTotal: 0, totalSpeedMs: 0 };
    totalCorrect += item.correct;
    totalQuestions += item.total;
    totalWeightedCorrect += item.weightedCorrect;
    totalWeightedQuestions += item.weightedTotal;
    const accuracyPct =
      item.weightedTotal > 0
        ? Math.round((item.weightedCorrect / item.weightedTotal) * 100)
        : 0;
    const speedIndex = item.total > 0 ? Math.round(item.totalSpeedMs / item.total / 1000) : 0;
    return {
      score: item.correct,
      maxScore: item.total,
      accuracyPct,
      speedIndex,
    };
  };

  const numerical = buildCogSub('numerical');
  const verbal = buildCogSub('verbal');
  const abstractPattern = buildCogSub('abstractPattern');
  const logicalDeduction = buildCogSub('logicalDeduction');

  const cognitiveAssessed = respondedCategoriesSet.has('cognitive_aptitude') && totalWeightedQuestions > 0;
  const rawOverallIrtPct = cognitiveAssessed
    ? Math.round((totalWeightedCorrect / totalWeightedQuestions) * 100) + normSpec.cognitiveOffsetPct
    : 50 + normSpec.cognitiveOffsetPct;
  const overallPercentile = Math.min(99, Math.max(1, rawOverallIrtPct));
  const overallBand =
    overallPercentile >= 85
      ? 'Superior'
      : overallPercentile >= 70
      ? 'Above Average'
      : overallPercentile >= 45
      ? 'Average'
      : 'Developing';

  const cognitive: CognitiveSubScores = {
    numerical,
    verbal,
    abstractPattern,
    logicalDeduction,
    overallPercentile,
    overallBand,
  };

  // 4. Career Values (only populated for genuinely responded dimensions)
  const valueMeta: Record<string, { name: string; description: string }> = {
    societal_impact: {
      name: 'Societal Impact & Purpose',
      description: 'Desire to solve critical socio-economic and developmental bottlenecks.',
    },
    autonomy_independence: {
      name: 'Autonomy & Strategic Influence',
      description: 'Valuing discretion over methodology and independent execution.',
    },
    intellectual_challenge: {
      name: 'Intellectual Challenge',
      description: 'Thriving on high-complexity systems and continuous problem solving.',
    },
  };

  const careerValues: CareerValueItem[] = Object.entries(rawValues)
    .map(([dim, agg]) => ({
      id: `cv_${dim}`,
      name: valueMeta[dim]?.name || dim.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      importance: Math.min(100, Math.max(10, Math.round(agg.sum / Math.max(1, agg.count)))),
      description: valueMeta[dim]?.description || `Measured motivational alignment across ${dim.replace(/_/g, ' ')}.`,
    }))
    .sort((a, b) => b.importance - a.importance);

  // 5. Workplace Skills (strictly derived from attempted skills & attempted sub-domains)
  const skillLabelMap: Record<string, string> = {
    critical_thinking: 'Critical Algorithmic & Strategic Verification',
    digital_literacy: 'Digital & Cloud Systems Literacy',
    leadership: 'Strategic Leadership & Vision',
    ai_workflow_fluency: 'AI Workflow Orchestration & Governance',
    industrial_agility: 'Adaptive AI-Industrial & Global Agility',
  };

  const mapReadiness = (level: number): WorkplaceSkillScore['readiness'] => {
    if (level >= 80) return 'Mastery';
    if (level >= 60) return 'Proficient';
    if (level >= 40) return 'Developing';
    return 'Gap Area';
  };

  const respondentSkills: WorkplaceSkillScore[] = Object.entries(rawSkills).map(([dim, agg]) => {
    const pct = Math.min(100, Math.max(10, Math.round(((agg.sum / Math.max(1, agg.count)) / 5) * 100)));
    return {
      name: skillLabelMap[dim] || dim.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      level: pct,
      readiness: mapReadiness(pct),
    };
  });

  const derivedSkills: WorkplaceSkillScore[] = [];
  if (cognitiveAssessed && numerical.maxScore > 0) {
    derivedSkills.push({
      name: 'Analytical & Quantitative Modeling',
      level: numerical.accuracyPct,
      readiness: mapReadiness(numerical.accuracyPct),
    });
  }
  if (respondedCategoriesSet.has('personality_big_five')) {
    derivedSkills.push(
      {
        name: 'Cross-Functional Team Collaboration',
        level: bigFive.agreeableness.percentile,
        readiness: mapReadiness(bigFive.agreeableness.percentile),
      },
      {
        name: 'Regulatory & Standards Compliance',
        level: bigFive.conscientiousness.percentile,
        readiness: mapReadiness(bigFive.conscientiousness.percentile),
      }
    );
  }

  const skills: WorkplaceSkillScore[] = [...respondentSkills, ...derivedSkills];

  // 6. Emotional & Social Competencies (6th module)
  let emotionalCompetencies: EmotionalCompetencyScores | undefined;
  if (respondedCategoriesSet.has('emotional_competencies')) {
    const computeEqPct = (dim: string) => {
      const entry = rawEmotional[dim];
      if (!entry || entry.weightTotal === 0) return 50;
      return Math.min(100, Math.max(10, Math.round(((entry.weightedSum / entry.weightTotal) / 5) * 100)));
    };
    const selfAwareness = computeEqPct('selfAwareness');
    const emotionRegulation = computeEqPct('emotionRegulation');
    const empathy = computeEqPct('empathy');
    const socialDeftness = computeEqPct('socialDeftness');
    const overallPct = Math.round((selfAwareness + emotionRegulation + empathy + socialDeftness) / 4);
    const band: EmotionalCompetencyScores['band'] =
      overallPct >= 82
        ? 'Exemplary EQ'
        : overallPct >= 66
        ? 'Proficient EQ'
        : overallPct >= 48
        ? 'Developing EQ'
        : 'Foundational EQ';

    emotionalCompetencies = {
      selfAwareness,
      emotionRegulation,
      empathy,
      socialDeftness,
      overallPct,
      band,
    };
  }

  const resultRecord: AssessmentResultRecord = {
    id: `res_${Date.now()}`,
    userId,
    completedAt: new Date().toISOString(),
    assessmentVersion: '2026.4 AI-Industrial & Pan-African Calibration (2PL-IRT + ESII)',
    normGroupId: normSpec.id,
    assessedCategories: Array.from(respondedCategoriesSet),
    validity,
    bigFive,
    riasec,
    cognitive,
    careerValues,
    skills,
    emotionalCompetencies,
  };

  resultRecord.harmonicForecast = generateHarmonicPredictiveProfile(resultRecord);
  return resultRecord;
}
