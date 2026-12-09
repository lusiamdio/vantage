/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Predictive Intelligence Engine
 * Empirical psychometric trajectory, triadic structural endurance, and longitudinal
 * educational & career success forecasting based strictly on measured psychometric evidence.
 */

import {
  AssessmentResultRecord,
  UserProfile,
  CareerMatch,
  HarmonicPredictiveProfile,
  EducationalSuccessForecast,
  CareerSuccessForecast,
  AiIndustrialAlignmentProfile,
} from '../types';
import { GLOBAL_AFRICA_MACRO_BENCHMARKS, AFRICAN_YOUTH_LABOR_BENCHMARKS } from '../data/laborMarketKnowledge';

/**
 * Empirically derived professional archetype mappings indexed by dominant trait + Holland cluster
 */
const PSYCHOMETRIC_ARCHETYPES: Record<number, { title: string; focus: string; learningStyle: string }> = {
  1: {
    title: 'Autonomous Pioneer & Strategic Initiator',
    focus: 'Direct leadership, high-ownership initiatives, and technological breakthroughs',
    learningStyle: 'Self-Directed Accelerator',
  },
  2: {
    title: 'Systemic Harmonizer & Diplomatic Coordinator',
    focus: 'Cross-functional alignment, regulatory diplomacy, and ecosystem synthesis',
    learningStyle: 'Collaborative-Iterative',
  },
  3: {
    title: 'Dynamic Innovation Catalyst & Communicator',
    focus: 'Creative execution, interdisciplinary evangelism, and agile product translation',
    learningStyle: 'Experiential-Modular',
  },
  4: {
    title: 'High-Precision Systems Builder & Infrastructure Architect',
    focus: 'Structural resilience, mission-critical stability, and robust scaling',
    learningStyle: 'Deep Systemic-Hardening',
  },
  5: {
    title: 'Agile Transformation Agent & Solution Navigator',
    focus: 'Rapid adaptation, crisis resolution, and market volatility navigation',
    learningStyle: 'Multi-Stream Applied Labs',
  },
  6: {
    title: 'Institutional Steward & Human Capital Architect',
    focus: 'Organizational health, ethics, long-term talent development, and governance',
    learningStyle: 'Mentorship-Integrated',
  },
  7: {
    title: 'Analytical Research Specialist & Deep Synthesizer',
    focus: 'Algorithmic rigor, data science, root-cause investigations, and foundational R&D',
    learningStyle: 'Deep Abstract-Investigative',
  },
  8: {
    title: 'Executive Manifestor & Enterprise Director',
    focus: 'High-stakes capital allocation, operational dominance, and institutional impact',
    learningStyle: 'Strategic Executive Synthesis',
  },
  9: {
    title: 'Global Impact Architect & Transformational Leader',
    focus: 'Continental-scale policy, systemic equity, and macro-economic transformation',
    learningStyle: 'Holistic Macro-Systems',
  },
  11: {
    title: 'Visionary Intuitive Architect & Tech Innovator',
    focus: 'Emergent paradigm shifts, next-generation infrastructure, and breakthrough research',
    learningStyle: 'Fast-Track Triadic Synthesis',
  },
  22: {
    title: 'Master Infrastructure Architect & Continental Builder',
    focus: 'Enduring continental institutions, energy grids, and digital infrastructure',
    learningStyle: 'Comprehensive Systems Engineering',
  },
  33: {
    title: 'Master Educational Director & Human Potential Synthesizer',
    focus: 'Pedagogical reform, nationwide talent incubation, and ethical algorithmic stewardship',
    learningStyle: 'Pinnacle Mastery & Pedagogy',
  },
};

/**
 * Classifies an empirical psychometric cluster index (1..9, 11, 22, 33) strictly
 * from measured Holland RIASEC primary/secondary codes, Big Five traits, and Cognitive percentile.
 */
export function derivePsychometricClusterIndex(results: AssessmentResultRecord): number {
  const code = results.riasec.primaryCode || 'I';
  const sec = results.riasec.secondaryCode || 'E';
  const cog = results.cognitive.overallPercentile;
  const o = results.bigFive.openness.percentile;
  const c = results.bigFive.conscientiousness.percentile;
  const e = results.bigFive.extraversion.percentile;
  const a = results.bigFive.agreeableness.percentile;

  if (cog >= 88 && o >= 78 && code === 'I') return 11;
  if (cog >= 85 && c >= 78 && (code === 'R' || code === 'C')) return 22;
  if (a >= 78 && (results.emotionalCompetencies?.overallPct ?? 65) >= 75 && code === 'S') return 33;

  switch (code) {
    case 'I':
      return sec === 'R' || sec === 'C' ? 7 : 1;
    case 'R':
      return c >= 65 ? 4 : 5;
    case 'A':
      return o >= 70 ? 3 : 5;
    case 'S':
      return a >= 65 ? 6 : 2;
    case 'E':
      return e >= 70 ? 8 : 1;
    case 'C':
      return sec === 'E' ? 9 : 4;
    default:
      return 7;
  }
}

/**
 * Computes Triadic Structural Vector (Inception, Fortitude, Sovereignty)
 * All RIASEC dimensions operate cleanly on a 0–100 scale.
 */
export function calculateTriadicResonance(results: AssessmentResultRecord) {
  const o = results.bigFive.openness.percentile;
  const c = results.bigFive.conscientiousness.percentile;
  const e = results.bigFive.extraversion.percentile;
  const a = results.bigFive.agreeableness.percentile;
  const es = results.bigFive.emotionalStability.percentile;
  const cogPercentile = results.cognitive.overallPercentile;
  const eqOverall = results.emotionalCompetencies?.overallPct;

  const riasec = results.riasec;
  const enterprisingArtistic = ((riasec.enterprising ?? 50) + (riasec.artistic ?? 50)) / 2;
  const realisticInvestigative = ((riasec.realistic ?? 50) + (riasec.investigative ?? 50)) / 2;
  const conventionalSocial = ((riasec.conventional ?? 50) + (riasec.social ?? 50)) / 2;

  // Triad 1: Inception Momentum (Initiative, creative thrust, entrepreneurial drive)
  const inceptionMomentum = Math.min(
    99,
    Math.max(25, Math.round(o * 0.4 + e * 0.35 + enterprisingArtistic * 0.25))
  );

  // Triad 2: Structural Fortitude (Endurance, conscientious grit, emotional regulation under load)
  const stabilityWeight = eqOverall !== undefined ? (es * 0.65 + eqOverall * 0.35) : es;
  const structuralFortitude = Math.min(
    99,
    Math.max(25, Math.round(c * 0.45 + stabilityWeight * 0.35 + cogPercentile * 0.2))
  );

  // Triad 3: Sovereign Mastery (Analytical synthesis, ethical cooperation, technical depth)
  const sovereignMastery = Math.min(
    99,
    Math.max(
      25,
      Math.round(
        cogPercentile * 0.45 +
          a * 0.25 +
          realisticInvestigative * 0.15 +
          conventionalSocial * 0.15
      )
    )
  );

  return {
    inceptionMomentum,
    structuralFortitude,
    sovereignMastery,
  };
}

/**
 * Generates the full Predictive Profile strictly from psychometric assessment results and user context.
 */
export function generateHarmonicPredictiveProfile(
  results: AssessmentResultRecord,
  profile?: UserProfile
): HarmonicPredictiveProfile {
  const baseCluster = derivePsychometricClusterIndex(results);
  const triadic = calculateTriadicResonance(results);
  const archetype = PSYCHOMETRIC_ARCHETYPES[baseCluster] || PSYCHOMETRIC_ARCHETYPES[4];

  // Composite Psychometric Potential Quotient (0-100)
  const inherentPotentialQuotient = Math.min(
    99,
    Math.max(
      30,
      Math.round(
        triadic.inceptionMomentum * 0.3 +
          triadic.structuralFortitude * 0.4 +
          triadic.sovereignMastery * 0.3
      )
    )
  );

  // Developmental Horizon Stage based on career status and readiness indices
  let cadenceStage = 'Phase II: Accelerated Momentum & High-Stakes Application';
  if (profile?.ageBand?.includes('16-18') || profile?.currentStatus?.includes('Student')) {
    cadenceStage = 'Phase I: Foundational Skill Seeding & Academic Calibration';
  } else if (inherentPotentialQuotient >= 85 && triadic.sovereignMastery >= 80) {
    cadenceStage = 'Phase III: Senior Synthesis & Industry Leadership';
  }

  // Educational Success Prediction (grounded in cognitive ability + conscientiousness grit)
  const cogScore = results.cognitive.overallPercentile;
  const gritScore = Math.round(
    triadic.structuralFortitude * 0.65 + results.bigFive.conscientiousness.percentile * 0.35
  );
  const eduProb = Math.min(
    99,
    Math.max(38, Math.round(gritScore * 0.45 + cogScore * 0.35 + inherentPotentialQuotient * 0.2))
  );

  const projectedMasteryMonths = Math.max(
    8,
    Math.min(36, Math.round(28 - (cogScore / 100) * 12 - (gritScore / 100) * 5))
  );

  const educationalForecast: EducationalSuccessForecast = {
    successProbability: eduProb,
    optimalLearningCadence: archetype.learningStyle,
    academicGritIndex: gritScore,
    projectedMasteryMonths,
    curriculumResonance: archetype.focus,
    academicRetentionIndex: Math.min(99, Math.max(40, Math.round(gritScore * 0.85 + cogScore * 0.15))),
  };

  // Career Trajectory Prediction
  const careerProb = Math.min(
    98,
    Math.max(
      38,
      Math.round(inherentPotentialQuotient * 0.5 + cogScore * 0.3 + triadic.sovereignMastery * 0.2)
    )
  );

  const coreGrowthCatalysts = [
    archetype.focus,
    results.skills[0]
      ? `Leverage ${results.skills[0].name} (${results.skills[0].level}%) across cross-regional deliverables`
      : 'Pair structured quantitative execution with applied technical mentorship',
    results.emotionalCompetencies
      ? `Emotional intelligence band: ${results.emotionalCompetencies.band} (${results.emotionalCompetencies.overallPct}%)`
      : 'Strengthen stakeholder negotiation and iterative peer review cadences',
  ];

  const strategicRiskMitigations = [
    results.bigFive.emotionalStability.sten <= 4
      ? 'Build structured stress-recovery buffers during high-pressure project sprints'
      : 'Maintain periodic cross-functional feedback loops to prevent blind spots',
    results.bigFive.conscientiousness.sten <= 4
      ? 'Adopt milestone tracking and automated QA checklists for complex deliverables'
      : 'Balance autonomous execution speed with formal documentation standards',
  ];

  const careerForecast: CareerSuccessForecast = {
    fiveYearAscentProbability: careerProb,
    longitudinalVelocity:
      inherentPotentialQuotient >= 85
        ? 'High-Slope Executive & Principal Track'
        : inherentPotentialQuotient >= 68
        ? 'Steady Upward & Senior Specialist Track'
        : 'Foundational Consolidation & Bridge Track',
    cyclicalTimingPhase: cadenceStage,
    harmonicAlignmentScore: Math.min(98, Math.max(40, Math.round((eduProb + careerProb) / 2))),
    expressionArchetype: archetype.title,
    pinnacleEarningResonance:
      inherentPotentialQuotient >= 82
        ? 'Upper Quartile Regional Benchmark'
        : 'Competitive Mid-to-Upper Tier Benchmark',
    coreGrowthCatalysts,
    strategicRiskMitigations,
  };

  const aiIndustrialAlignment = computeAiIndustrialAlignment(results, triadic, profile);

  const enhancedCatalysts = [
    ...coreGrowthCatalysts,
    `AI-Industrial Alignment (${aiIndustrialAlignment.overallReadinessPct}% — ${aiIndustrialAlignment.alignmentBand}): ${aiIndustrialAlignment.humanInTheLoopAdvantage}`,
  ];

  const enhancedMitigations = [
    ...strategicRiskMitigations,
    aiIndustrialAlignment.strategicShiftAdvice[0],
  ];

  return {
    inherentPotentialQuotient,
    harmonicBaseFrequency: baseCluster,
    triadicResonance: triadic,
    cyclicalCadenceStage: cadenceStage,
    expressionArchetype: archetype.title,
    educationalForecast,
    careerForecast: {
      ...careerForecast,
      coreGrowthCatalysts: enhancedCatalysts,
      strategicRiskMitigations: enhancedMitigations,
    },
    aiIndustrialAlignment,
  };
}

/**
 * Evaluates candidate readiness against the 2026 AI-driven industrial transformation
 * and Africa/Global youth employment dynamics strictly from measured psychometric scores.
 */
export function computeAiIndustrialAlignment(
  results: AssessmentResultRecord,
  triadic: { inceptionMomentum: number; structuralFortitude: number; sovereignMastery: number },
  profile?: UserProfile
): AiIndustrialAlignmentProfile {
  const o = results.bigFive.openness.percentile;
  const c = results.bigFive.conscientiousness.percentile;
  const e = results.bigFive.extraversion.percentile;
  const a = results.bigFive.agreeableness.percentile;
  const es = results.bigFive.emotionalStability.percentile;
  const cog = results.cognitive.overallPercentile;
  const eq = results.emotionalCompetencies?.overallPct ?? Math.round((a * 0.55 + es * 0.45));

  const digitalSkill =
    results.skills.find((s) => /digital|cloud|ai|workflow/i.test(s.name))?.level ??
    Math.round((cog * 0.5 + o * 0.5));
  const aiSkill =
    results.skills.find((s) => /ai workflow|algorithmic|agility/i.test(s.name))?.level ??
    digitalSkill;
  const criticalSkill =
    results.skills.find((s) => /critical|analytical/i.test(s.name))?.level ?? cog;

  const adaptiveLearningAgilityPct = Math.min(
    99,
    Math.max(25, Math.round(cog * 0.52 + o * 0.33 + aiSkill * 0.15))
  );

  const augmentationLeveragePct = Math.min(
    99,
    Math.max(25, Math.round(aiSkill * 0.3 + digitalSkill * 0.25 + criticalSkill * 0.25 + cog * 0.2))
  );

  const humanCentricMoatPct = Math.min(
    99,
    Math.max(
      28,
      Math.round(
        eq * 0.45 +
          e * 0.15 +
          a * 0.15 +
          ((results.riasec.social + results.riasec.enterprising) / 2) * 0.25
      )
    )
  );

  const overallReadinessPct = Math.min(
    99,
    Math.max(
      30,
      Math.round(
        augmentationLeveragePct * 0.35 +
          humanCentricMoatPct * 0.28 +
          adaptiveLearningAgilityPct * 0.25 +
          triadic.sovereignMastery * 0.12
      )
    )
  );

  const automationExposureRisk: AiIndustrialAlignmentProfile['automationExposureRisk'] =
    overallReadinessPct >= 72
      ? 'Low (Human-AI Multiplier)'
      : overallReadinessPct >= 52
      ? 'Moderate (Co-Pilot Upskilling Advisable)'
      : 'Elevated (Urgent AI Fluency Bridge)';

  let alignmentBand: AiIndustrialAlignmentProfile['alignmentBand'] = 'Adaptive Transitioner';
  if (augmentationLeveragePct >= 75 && adaptiveLearningAgilityPct >= 74) {
    alignmentBand = 'AI-Native Strategist';
  } else if (humanCentricMoatPct >= 74 && augmentationLeveragePct >= 58) {
    alignmentBand = 'Human-Centric Anchor';
  } else if (overallReadinessPct >= 62) {
    alignmentBand = 'AI-Augmented Specialist';
  }

  const countryMatch = profile?.country
    ? AFRICAN_YOUTH_LABOR_BENCHMARKS.find(
        (b) => b.countryName.toLowerCase() === profile.country.toLowerCase()
      )
    : undefined;

  const globalAfricaPositioning = countryMatch
    ? `In ${countryMatch.countryName} (headline youth unemployment ${countryMatch.headlineYouthUnemploymentPct}%, expanded underemployment ${countryMatch.expandedYouthUnderemploymentPct}%), candidates scoring ${overallReadinessPct}% in AI-industrial readiness outpace routine-task competition across ${countryMatch.highDemandCorridors.slice(0, 2).join(' and ')} as well as global remote markets.`
    : `Across Africa (~${GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualYouthLaborEntrantsMillions}M annual youth labor entrants vs ~${GLOBAL_AFRICA_MACRO_BENCHMARKS.africa.annualFormalJobsCreatedMillions}M formal jobs; ${GLOBAL_AFRICA_MACRO_BENCHMARKS.global.youthUnemploymentPct}% global youth unemployment), a ${overallReadinessPct}% AI-industrial readiness index positions you toward high-leverage formal and cross-border remote pathways.`;

  const humanInTheLoopAdvantage =
    humanCentricMoatPct >= augmentationLeveragePct
      ? `Strong human-centric moat (${humanCentricMoatPct}% EQ & stakeholder influence) protects against automation while directing AI tools.`
      : `High algorithmic & cognitive leverage (${augmentationLeveragePct}% AI augmentation vs ${c}% execution discipline) multiplies productivity in complex technical workflows.`;

  const strategicShiftAdvice: string[] = [
    augmentationLeveragePct < 68
      ? 'Pair domain fundamentals with daily AI-copilot auditing and automated workflow scripting to eliminate routine clerical exposure.'
      : 'Focus on system architecture, AI output verification, and cross-border portfolio proof rather than routine syntax.',
    humanCentricMoatPct < 65
      ? 'Invest in cross-cultural stakeholder negotiation and team mediation—skills AI cannot commoditize.'
      : 'Anchor leadership around ethical AI governance, client advisory, and multidisciplinary coordination.',
    'Target high-growth Pan-African deficits (fintech rails, climate-smart agri-logistics, clean energy grids, health data) or global remote product delivery.',
  ];

  return {
    overallReadinessPct,
    augmentationLeveragePct,
    humanCentricMoatPct,
    adaptiveLearningAgilityPct,
    automationExposureRisk,
    alignmentBand,
    globalAfricaPositioning,
    humanInTheLoopAdvantage,
    strategicShiftAdvice,
  };
}

/**
 * Computes career-specific predictive forecast strictly from empirical match & trait fit
 */
export function calculateCareerPredictiveForecast(
  career: CareerMatch,
  profileHarmonics: HarmonicPredictiveProfile,
  results: AssessmentResultRecord
) {
  const empiricalAlignment = Math.round(
    career.riasecCongruencePct * 0.45 +
      career.personalityFitPct * 0.3 +
      career.cognitiveSuitabilityPct * 0.25
  );

  const eduProb = Math.min(
    99,
    Math.max(
      35,
      Math.round(
        profileHarmonics.educationalForecast.successProbability * 0.55 +
          career.cognitiveSuitabilityPct * 0.3 +
          empiricalAlignment * 0.15
      )
    )
  );

  const careerAscent = Math.min(
    99,
    Math.max(
      35,
      Math.round(
        profileHarmonics.careerForecast.fiveYearAscentProbability * 0.5 +
          career.personalityFitPct * 0.25 +
          career.riasecCongruencePct * 0.25
      )
    )
  );

  const resonance = Math.min(
    99,
    Math.max(
      35,
      Math.round(
        career.riasecCongruencePct * 0.45 +
          career.personalityFitPct * 0.3 +
          career.skillsReadinessPct * 0.25
      )
    )
  );

  const aiAlignment =
    profileHarmonics.aiIndustrialAlignment ||
    computeAiIndustrialAlignment(results, profileHarmonics.triadicResonance);

  const isRoutineConventional = career.riasecCode.startsWith('C') && !career.riasecCode.includes('I');
  const isHighTechOrHuman =
    career.riasecCode.includes('I') ||
    career.riasecCode.includes('S') ||
    career.riasecCode.includes('E') ||
    /cloud|data|ai|software|energy|solar|health|fintech|engineer/i.test(
      `${career.title} ${career.industry}`
    );

  const baseRoleResilience = isHighTechOrHuman ? 82 : isRoutineConventional ? 58 : 72;
  const automationResiliencePct = Math.min(
    99,
    Math.max(
      38,
      Math.round(baseRoleResilience * 0.55 + aiAlignment.humanCentricMoatPct * 0.25 + aiAlignment.adaptiveLearningAgilityPct * 0.2)
    )
  );
  const aiAugmentationFitPct = Math.min(
    99,
    Math.max(
      40,
      Math.round(aiAlignment.augmentationLeveragePct * 0.5 + career.cognitiveSuitabilityPct * 0.3 + career.skillsReadinessPct * 0.2)
    )
  );
  const aiShiftOutlook =
    aiAugmentationFitPct >= 75
      ? `High AI-Augmented Multiplier (${aiAugmentationFitPct}% fit) · Resilient across global remote & African formal hubs`
      : `Co-Pilot Transition Path (${aiAugmentationFitPct}% fit) · Combine domain execution with AI verification fluency`;

  const eqBonusFactor =
    results.emotionalCompetencies && results.emotionalCompetencies.overallPct >= 75 ? 0.28 : 0.22;

  return {
    educationalSuccessProbability: eduProb,
    careerAscentProbability: careerAscent,
    harmonicResonanceScore: resonance,
    cyclicalTimingPhase: profileHarmonics.cyclicalCadenceStage,
    optimalLearningCadence: profileHarmonics.educationalForecast.optimalLearningCadence,
    projectedMasteryMonths: profileHarmonics.educationalForecast.projectedMasteryMonths,
    expressionArchetype: profileHarmonics.expressionArchetype,
    aiAugmentationFitPct,
    automationResiliencePct,
    aiShiftOutlook,
    growthCatalyst: `Empirical RIASEC & AI-era alignment (${resonance}% fit · ${automationResiliencePct}% automation resilience) reduces ramp-up horizon in ${career.industry} by ~${Math.max(
      2,
      Math.round(profileHarmonics.educationalForecast.projectedMasteryMonths * eqBonusFactor)
    )} months.`,
  };
}
