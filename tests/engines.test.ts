/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Psychometric Engine Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculatePsychometricScores,
  applyNormGroupCalibration,
} from '../src/services/scoringEngine';
import {
  calculateTriadicResonance,
  derivePsychometricClusterIndex,
  generateHarmonicPredictiveProfile,
} from '../src/services/predictiveEngine';
import { generateCareerRecommendations } from '../src/services/recommendationEngine';
import { FULL_ASSESSMENT_SECTIONS } from '../src/data/assessments';
import {
  AssessmentSection,
  CandidateResponse,
  CareerMatch,
  UserProfile,
} from '../src/types';

function makeLikertOptions() {
  return [
    { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
    { id: '2', text: 'Disagree', scoreValue: 2 },
    { id: '3', text: 'Neutral', scoreValue: 3 },
    { id: '4', text: 'Agree', scoreValue: 4 },
    { id: '5', text: 'Strongly Agree', scoreValue: 5 },
  ];
}

function makeResponse(
  questionId: string,
  category: CandidateResponse['category'],
  dimension: string,
  selectedOptionId: string,
  numericValue?: number
): CandidateResponse {
  return {
    questionId,
    category,
    dimension,
    selectedOptionId,
    numericValue,
    reactionTimeMs: 3200,
    timestamp: '2026-01-01T00:00:00.000Z',
  };
}

describe('Vantage Psychometric, Predictive & Recommendation Engines', () => {
  it('1. accurately applies central reverse-scoring (5 -> 1 and 1 -> 5)', () => {
    const sections: AssessmentSection[] = [
      {
        id: 'sec_rev',
        title: 'Personality',
        category: 'personality_big_five',
        description: 'Reverse test',
        scientificFoundation: 'FFM',
        instructions: 'Answer',
        estimatedMinutes: 2,
        isTimed: false,
        questions: [
          {
            id: 'q_rev_high',
            sectionId: 'sec_rev',
            category: 'personality_big_five',
            dimension: 'emotionalStability',
            prompt: 'Reverse item answered 5',
            format: 'likert_5',
            isReverseScored: true,
            irtDiscriminationA: 1.0,
            options: makeLikertOptions(),
          },
          {
            id: 'q_rev_low',
            sectionId: 'sec_rev',
            category: 'personality_big_five',
            dimension: 'conscientiousness',
            prompt: 'Reverse item answered 1',
            format: 'likert_5',
            isReverseScored: true,
            irtDiscriminationA: 1.0,
            options: makeLikertOptions(),
          },
        ],
      },
    ];

    const res = calculatePsychometricScores(sections, [
      makeResponse('q_rev_high', 'personality_big_five', 'emotionalStability', '5', 5),
      makeResponse('q_rev_low', 'personality_big_five', 'conscientiousness', '1', 1),
    ]);

    expect(res.bigFive.emotionalStability.raw).toBe(1);
    expect(res.bigFive.emotionalStability.sten).toBe(1);
    expect(res.bigFive.conscientiousness.raw).toBe(5);
    expect(res.bigFive.conscientiousness.sten).toBe(10);
  });

  it('2. excludes DIF-quarantined items from scoring', () => {
    const sections: AssessmentSection[] = [
      {
        id: 'sec_dif',
        title: 'DIF Test',
        category: 'personality_big_five',
        description: 'DIF test',
        scientificFoundation: 'FFM',
        instructions: 'Answer',
        estimatedMinutes: 2,
        isTimed: false,
        questions: [
          {
            id: 'q_valid',
            sectionId: 'sec_dif',
            category: 'personality_big_five',
            dimension: 'openness',
            prompt: 'Valid item',
            format: 'likert_5',
            difStatus: 'Invariant',
            options: makeLikertOptions(),
          },
          {
            id: 'q_quarantined',
            sectionId: 'sec_dif',
            category: 'personality_big_five',
            dimension: 'openness',
            prompt: 'Quarantined item',
            format: 'likert_5',
            difStatus: 'Quarantined - Flagged C',
            options: makeLikertOptions(),
          },
        ],
      },
    ];

    const res = calculatePsychometricScores(sections, [
      makeResponse('q_valid', 'personality_big_five', 'openness', '5', 5),
      makeResponse('q_quarantined', 'personality_big_five', 'openness', '1', 1),
    ]);

    // If quarantined item had been scored, raw would be 6 and sten would drop significantly.
    expect(res.bigFive.openness.raw).toBe(5);
    expect(res.bigFive.openness.sten).toBe(10);
  });

  it('3. applies 2PL-IRT discrimination and difficulty weighting on cognitive & trait scores', () => {
    const sections: AssessmentSection[] = [
      {
        id: 'sec_irt_trait',
        title: 'IRT Trait',
        category: 'personality_big_five',
        description: 'IRT weights',
        scientificFoundation: '2PL-IRT',
        instructions: 'Answer',
        estimatedMinutes: 2,
        isTimed: false,
        questions: [
          {
            id: 'q_high_a',
            sectionId: 'sec_irt_trait',
            category: 'personality_big_five',
            dimension: 'openness',
            prompt: 'High discrimination',
            format: 'likert_5',
            irtDiscriminationA: 2.8,
            options: makeLikertOptions(),
          },
          {
            id: 'q_low_a',
            sectionId: 'sec_irt_trait',
            category: 'personality_big_five',
            dimension: 'openness',
            prompt: 'Low discrimination',
            format: 'likert_5',
            irtDiscriminationA: 0.4,
            options: makeLikertOptions(),
          },
        ],
      },
      {
        id: 'sec_irt_cog',
        title: 'IRT Cognitive',
        category: 'cognitive_aptitude',
        description: 'Difficulty weighting',
        scientificFoundation: '2PL-IRT',
        instructions: 'Solve',
        estimatedMinutes: 2,
        isTimed: true,
        questions: [
          {
            id: 'cog_hard',
            sectionId: 'sec_irt_cog',
            category: 'cognitive_aptitude',
            dimension: 'numerical',
            prompt: 'Hard numerical item',
            format: 'numerical_problem',
            irtDiscriminationA: 2.0,
            irtDifficultyB: 2.0,
            options: [
              { id: 'a', text: 'Wrong', isCorrect: false },
              { id: 'b', text: 'Right', isCorrect: true },
            ],
          },
          {
            id: 'cog_easy',
            sectionId: 'sec_irt_cog',
            category: 'cognitive_aptitude',
            dimension: 'numerical',
            prompt: 'Easy numerical item',
            format: 'numerical_problem',
            irtDiscriminationA: 0.6,
            irtDifficultyB: -1.5,
            options: [
              { id: 'a', text: 'Wrong', isCorrect: false },
              { id: 'b', text: 'Right', isCorrect: true },
            ],
          },
        ],
      },
    ];

    const res = calculatePsychometricScores(sections, [
      // High discrimination item answered 5, low answered 1 -> weighted avg pulls strongly toward 5
      makeResponse('q_high_a', 'personality_big_five', 'openness', '5', 5),
      makeResponse('q_low_a', 'personality_big_five', 'openness', '1', 1),
      // Hard high-discrimination item answered right, easy low-discrimination answered wrong -> accuracy > 50%
      makeResponse('cog_hard', 'cognitive_aptitude', 'numerical', 'b'),
      makeResponse('cog_easy', 'cognitive_aptitude', 'numerical', 'a'),
    ]);

    expect(res.bigFive.openness.sten).toBeGreaterThanOrEqual(8);
    expect(res.cognitive.numerical.score).toBe(1);
    expect(res.cognitive.numerical.maxScore).toBe(2);
    expect(res.cognitive.numerical.accuracyPct).toBeGreaterThan(75);
  });

  it('4. tracks partial batteries strictly without fabricating unattempted modules', () => {
    const riasecSection = FULL_ASSESSMENT_SECTIONS.find(
      (s) => s.category === 'career_interests_riasec'
    )!;
    const firstItem = riasecSection.questions[0];

    const res = calculatePsychometricScores(FULL_ASSESSMENT_SECTIONS, [
      makeResponse(firstItem.id, 'career_interests_riasec', firstItem.dimension, '5', 5),
    ]);

    expect(res.assessedCategories).toEqual(['career_interests_riasec']);
    expect(res.careerValues).toEqual([]);
    expect(res.emotionalCompetencies).toBeUndefined();
    expect(res.skills).toEqual([]);
  });

  it('5. scores Module 6 Emotional & Social Competencies (including eq_reg_2_rev) and assigns EQ bands', () => {
    const eqSection = FULL_ASSESSMENT_SECTIONS.find(
      (s) => s.category === 'emotional_competencies'
    )!;
    expect(eqSection).toBeDefined();

    // High EQ responses: non-reverse items = 5, eq_reg_2_rev = 1 (reverses to 5)
    const highEqResponses = eqSection.questions.map((q) =>
      makeResponse(
        q.id,
        'emotional_competencies',
        q.dimension,
        q.isReverseScored ? '1' : '5',
        q.isReverseScored ? 1 : 5
      )
    );

    const highRes = calculatePsychometricScores(FULL_ASSESSMENT_SECTIONS, highEqResponses);
    expect(highRes.assessedCategories).toContain('emotional_competencies');
    expect(highRes.emotionalCompetencies).toBeDefined();
    expect(highRes.emotionalCompetencies!.overallPct).toBe(100);
    expect(highRes.emotionalCompetencies!.emotionRegulation).toBe(100);
    expect(highRes.emotionalCompetencies!.band).toBe('Exemplary EQ');

    // Moderate-high EQ responses (~70%)
    const profResponses = eqSection.questions.map((q) =>
      makeResponse(
        q.id,
        'emotional_competencies',
        q.dimension,
        q.isReverseScored ? '2' : '4',
        q.isReverseScored ? 2 : 4
      )
    );
    const profRes = calculatePsychometricScores(FULL_ASSESSMENT_SECTIONS, profResponses);
    expect(profRes.emotionalCompetencies!.overallPct).toBe(80);
    expect(profRes.emotionalCompetencies!.band).toBe('Proficient EQ');
  });

  it('6. recalibrates Stens & cognitive percentiles cleanly across norms and legacy aliases', () => {
    const sec = FULL_ASSESSMENT_SECTIONS[0];
    const baseResponses = sec.questions.map((q) =>
      makeResponse(q.id, q.category, q.dimension, q.isReverseScored ? '2' : '4', q.isReverseScored ? 2 : 4)
    );

    const baseline = calculatePsychometricScores(
      FULL_ASSESSMENT_SECTIONS,
      baseResponses,
      'usr_test',
      'norm_tertiary_all'
    );

    const stemHonors = applyNormGroupCalibration(baseline, 'norm_stem_honors');
    const execLead = applyNormGroupCalibration(baseline, 'norm_executive_leadership');
    const secondary = applyNormGroupCalibration(baseline, 'norm_secondary');
    const legacyStem = applyNormGroupCalibration(baseline, 'norm_stem_tech');
    const legacyExec = applyNormGroupCalibration(baseline, 'norm_executive');
    const legacyVoc = applyNormGroupCalibration(baseline, 'norm_vocational');

    expect(stemHonors.normGroupId).toBe('norm_stem_honors');
    expect(stemHonors.cognitive.overallPercentile).toBe(baseline.cognitive.overallPercentile - 8);
    expect(execLead.normGroupId).toBe('norm_executive_leadership');
    expect(execLead.cognitive.overallPercentile).toBe(baseline.cognitive.overallPercentile - 10);
    expect(secondary.normGroupId).toBe('norm_secondary');
    expect(secondary.cognitive.overallPercentile).toBe(baseline.cognitive.overallPercentile + 8);

    // Legacy ID aliases map cleanly to canonical calibrations
    expect(legacyStem.normGroupId).toBe('norm_stem_honors');
    expect(legacyStem.cognitive.overallPercentile).toBe(stemHonors.cognitive.overallPercentile);
    expect(legacyExec.normGroupId).toBe('norm_executive_leadership');
    expect(legacyExec.cognitive.overallPercentile).toBe(execLead.cognitive.overallPercentile);
    expect(legacyVoc.normGroupId).toBe('norm_tvet_applied');
  });

  it('7. keeps RIASEC triadic scaling on 0-100 and excludes name-letter numerology completely', () => {
    const baseResponses: CandidateResponse[] = FULL_ASSESSMENT_SECTIONS.flatMap((sec) =>
      sec.questions.map((q) => {
        if (q.category === 'cognitive_aptitude') {
          const correct = q.options.find((o) => o.isCorrect) || q.options[0];
          return makeResponse(q.id, q.category, q.dimension, correct.id);
        }
        if (q.category === 'career_values') {
          const opt = q.options[q.options.length - 1];
          return makeResponse(q.id, q.category, q.dimension, opt.id, opt.scoreValue);
        }
        return makeResponse(
          q.id,
          q.category,
          q.dimension,
          q.isReverseScored ? '1' : '5',
          q.isReverseScored ? 1 : 5
        );
      })
    );

    const scored = calculatePsychometricScores(FULL_ASSESSMENT_SECTIONS, baseResponses, 'usr_p1');
    const triadic = calculateTriadicResonance(scored);

    expect(triadic.inceptionMomentum).toBeGreaterThanOrEqual(80);
    expect(triadic.inceptionMomentum).toBeLessThanOrEqual(99);
    expect(triadic.structuralFortitude).toBeLessThanOrEqual(99);
    expect(triadic.sovereignMastery).toBeLessThanOrEqual(99);

    const profileA: UserProfile = {
      id: 'usr_p1',
      fullName: 'Ada Lovelace',
      email: 'ada@example.org',
      country: 'Kenya',
      city: 'Nairobi',
      ageBand: '25-34 (Early Career)',
      currentStatus: 'Employed Professional',
      educationalBackground: 'BSc Computer Science',
      targetIndustries: ['Technology'],
      preferredLanguages: ['English'],
      consentAccepted: true,
      consentDate: '2026-01-01',
    };

    const profileB: UserProfile = {
      ...profileA,
      fullName: 'Zephaniah Qux-Mackenzie',
    };

    const forecastA = generateHarmonicPredictiveProfile(scored, profileA);
    const forecastB = generateHarmonicPredictiveProfile(scored, profileB);

    expect(derivePsychometricClusterIndex(scored)).toBe(forecastA.harmonicBaseFrequency);
    expect(forecastA.harmonicBaseFrequency).toBe(forecastB.harmonicBaseFrequency);
    expect(forecastA.expressionArchetype).toBe(forecastB.expressionArchetype);
    expect(forecastA.inherentPotentialQuotient).toBe(forecastB.inherentPotentialQuotient);
    expect(forecastA.triadicResonance).toEqual(forecastB.triadicResonance);
  });

  it('8. differentiates tiered cognitive baselines and boosts readiness via extracted CV skills', () => {
    const scored = calculatePsychometricScores(
      FULL_ASSESSMENT_SECTIONS,
      FULL_ASSESSMENT_SECTIONS.flatMap((sec) =>
        sec.questions.map((q) => {
          if (q.category === 'cognitive_aptitude') {
            // Mix ~60% right answers to sit near Stable Professional baseline but below Exponential Growth
            const pickCorrect = q.dimension === 'numerical' || q.dimension === 'verbal';
            const opt = pickCorrect
              ? q.options.find((o) => o.isCorrect) || q.options[0]
              : q.options.find((o) => !o.isCorrect) || q.options[0];
            return makeResponse(q.id, q.category, q.dimension, opt.id);
          }
          if (q.category === 'career_values') {
            return makeResponse(q.id, q.category, q.dimension, q.options[0].id, q.options[0].scoreValue);
          }
          return makeResponse(q.id, q.category, q.dimension, '4', 4);
        })
      )
    );

    const makeOcc = (
      id: string,
      demandTier: CareerMatch['demandTier'],
      essentialSkills: string[]
    ): CareerMatch => ({
      id,
      title: id,
      iscoCode: '2512',
      industry: 'Technology',
      overallMatchScore: 0,
      riasecCode: scored.riasec.hollandCode,
      riasecCongruencePct: 0,
      personalityFitPct: 0,
      cognitiveSuitabilityPct: 0,
      skillsReadinessPct: 0,
      demandTier,
      salaryEstimates: { usd: '$60k', zar: 'R900k', kes: 'KES 4M', ngn: 'NGN 30M' },
      jobDescription: 'Role',
      keyResponsibilities: ['Build systems'],
      essentialSkills,
      recommendedQualifications: ['BSc'],
      africanAcademicHubs: ['University of Nairobi'],
      globalCertifications: ['AWS'],
      psychometricEvidenceExplanation: 'Match',
      growthPathway: 'Senior',
      transitionDifficulty: 'Moderate Bridge Needed',
    });

    const expOcc = makeOcc('occ_exp', 'Exponential Growth', ['Python', 'Kubernetes', 'Machine Learning']);
    const stableOcc = makeOcc('occ_stable', 'Stable Professional', ['Python', 'Kubernetes', 'Machine Learning']);

    const matchesNoCv = generateCareerRecommendations(scored, undefined, [expOcc, stableOcc]);
    const expMatchNoCv = matchesNoCv.find((m) => m.id === 'occ_exp')!;
    const stableMatchNoCv = matchesNoCv.find((m) => m.id === 'occ_stable')!;

    // Tiered cognitive demand: Stable Professional requires lower baseline than Exponential Growth
    expect(stableMatchNoCv.cognitiveSuitabilityPct).toBeGreaterThan(
      expMatchNoCv.cognitiveSuitabilityPct
    );

    const profileWithCv: UserProfile = {
      id: 'usr_cv',
      fullName: 'Candidate',
      email: 'cand@example.org',
      country: 'Nigeria',
      city: 'Lagos',
      ageBand: '25-34 (Early Career)',
      currentStatus: 'Employed Professional',
      educationalBackground: 'BSc',
      targetIndustries: ['Technology'],
      preferredLanguages: ['English'],
      extractedSkills: ['Python', 'Kubernetes', 'Machine Learning'],
      consentAccepted: true,
      consentDate: '2026-01-01',
    };

    const matchesWithCv = generateCareerRecommendations(scored, profileWithCv, [expOcc]);
    expect(matchesWithCv[0].skillsReadinessPct).toBeGreaterThan(expMatchNoCv.skillsReadinessPct);
  });
});
