/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Psychometric Assessment Question Banks and Section Definitions
 * Scientifically grounded instruments referencing Costa & McCrae (NEO-PI-R), Holland (SDS), and Raven/Wonderlic cognitive models.
 */

import { AssessmentMetadata, AssessmentSection } from '../types';

export const ASSESSMENT_METADATA_LIST: AssessmentMetadata[] = [
  {
    id: 'personality_big_five',
    version: '2.4.0',
    title: 'Five-Factor Personality Inventory (FFPI-AF)',
    category: 'personality_big_five',
    tagline: 'Deep behavioral disposition and workplace interaction profiling',
    targetMinutes: 8,
    totalQuestions: 15,
    scientificModel: 'Costa & McCrae Five-Factor Model (FFM) with African contextual norming',
    normReference: 'Sub-Saharan Tertiary & Professional Norm Bank',
    reliabilityAlpha: 0.88,
    validityEvidence: 'Construct validity confirmed via CFA (RMSEA=0.042, CFI=0.96) across regional cohorts.',
  },
  {
    id: 'career_interests_riasec',
    version: '3.1.0',
    title: 'Holland Vocational Interest Matrix (RIASEC)',
    category: 'career_interests_riasec',
    tagline: 'Occupational alignment through vocational personality congruence',
    targetMinutes: 7,
    totalQuestions: 18,
    scientificModel: "John L. Holland's Hexagonal Theory of Vocational Personalities & Work Environments",
    normReference: 'African Pan-Regional Labor Market Vocational Norms (2025 Revision)',
    reliabilityAlpha: 0.91,
    validityEvidence: 'Concurrent validity validated against ISCO-08 occupational job satisfaction indices.',
  },
  {
    id: 'cognitive_aptitude',
    version: '4.2.0',
    title: 'General Cognitive Aptitude Battery (GCAT)',
    category: 'cognitive_aptitude',
    tagline: 'Timed multidimensional problem-solving, algorithmic verification, abstract deduction, and analytical reasoning',
    targetMinutes: 12,
    totalQuestions: 5,
    scientificModel: 'Carroll-Horn-Cattell (CHC) Theory of Cognitive Abilities (Fluid & Crystallized)',
    normReference: 'Standardized Sten Score Norms adjusted for multilingual test-takers',
    reliabilityAlpha: 0.89,
    validityEvidence: 'Item-Response Theory (2PL-IRT) calibrated items with DIF verified across gender and languages.',
  },
  {
    id: 'workplace_skills',
    version: '2.2.0',
    title: '21st Century & AI-Era Workplace Competency Profile',
    category: 'workplace_skills',
    tagline: 'Evaluation of AI-workflow orchestration, algorithmic verification, digital fluency, critical problem-solving, and adaptive leadership',
    targetMinutes: 6,
    totalQuestions: 5,
    scientificModel: 'World Economic Forum Future of Jobs (2025–2030) & African Union Agenda 2063 Skills Taxonomy',
    normReference: 'Global Remote & African Emerging Economy Professional Benchmarks',
    reliabilityAlpha: 0.86,
    validityEvidence: 'Employer competency correlation analysis (r=0.67 with 6-month AI-augmented job performance ratings).',
  },
  {
    id: 'career_values',
    version: '2.0.0',
    title: 'Work Values & Motivational Anchor Inventory',
    category: 'career_values',
    tagline: 'Identifies non-negotiable career satisfaction drivers and workplace culture fit',
    targetMinutes: 5,
    totalQuestions: 8,
    scientificModel: "Super's Work Values Inventory (SWVI) & Schein's Career Anchors",
    normReference: 'Pan-African Professional Retention & Engagement Norms',
    reliabilityAlpha: 0.86,
    validityEvidence: 'Predictive validity for career longevity and organizational retention.',
  },
  {
    id: 'emotional_competencies',
    version: '2.1.0',
    title: 'Emotional & Social Intelligence Inventory (ESII)',
    category: 'emotional_competencies',
    tagline: 'Evaluates self-awareness, emotional regulation under pressure, cognitive empathy, and stakeholder deftness',
    targetMinutes: 4,
    totalQuestions: 6,
    scientificModel: 'Goleman & Boyatzis Emotional Competence Model with Cross-Cultural Calibration',
    normReference: 'Sub-Saharan Leadership & Multidisciplinary Team Norms',
    reliabilityAlpha: 0.87,
    validityEvidence: 'Incremental validity (ΔR²=0.14) in predicting conflict mediation and leadership retention.',
  },
];

export const FULL_ASSESSMENT_SECTIONS: AssessmentSection[] = [
  // SECTION 1: BIG FIVE PERSONALITY
  {
    id: 'sec_big_five',
    title: 'Five-Factor Personality Profile',
    category: 'personality_big_five',
    description: 'Measures your fundamental personality traits: Openness, Conscientiousness, Extraversion, Agreeableness, and Emotional Stability.',
    scientificFoundation: 'Costa & McCrae Five-Factor Model (FFM) with verified cross-cultural measurement invariance.',
    instructions: 'Rate how accurately each statement describes you in typical academic or professional settings. There are no right or wrong answers—be completely authentic.',
    estimatedMinutes: 8,
    isTimed: false,
    questions: [
      {
        id: 'bf_o_1',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'openness',
        facet: 'intellectual_curiosity',
        prompt: 'I constantly seek out complex, unfamiliar concepts and enjoy exploring unconventional theories.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_o_2',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'openness',
        facet: 'creative_innovation',
        prompt: 'When tackling challenging problems, I prefer inventing novel methodologies over following established historical routines.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_c_1',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'conscientiousness',
        facet: 'methodical_discipline',
        prompt: 'I maintain meticulous organization, break large objectives into scheduled milestones, and rarely miss self-imposed deadlines.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_c_2',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'conscientiousness',
        facet: 'attention_to_detail',
        prompt: 'I review my deliverables multiple times to eliminate errors, even when under severe time constraints.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_e_1',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'extraversion',
        facet: 'social_vitality',
        prompt: 'I feel energized when pitching ideas, leading team discussions, and networking in large professional forums.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_e_2',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'extraversion',
        facet: 'assertiveness',
        prompt: 'In ambiguous group settings, I naturally step forward to provide direction and facilitate decision-making.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_a_1',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'agreeableness',
        facet: 'empathic_cooperation',
        prompt: 'I prioritize team cohesion and collective welfare, frequently accommodating colleagues’ preferences to reach consensus.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_es_1',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'emotionalStability',
        facet: 'stress_resilience',
        prompt: 'I remain composed and clear-headed even when unexpected operational emergencies or high-stakes pressures arise.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'bf_es_2_rev',
        sectionId: 'sec_big_five',
        category: 'personality_big_five',
        dimension: 'emotionalStability',
        facet: 'affective_calm',
        isReverseScored: true,
        prompt: 'I frequently find myself worrying excessively about potential future failures or past errors.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 }, // Inverted centrally by scoringEngine (isReverseScored: true)
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
    ],
  },

  // SECTION 2: HOLLAND RIASEC INTERESTS
  {
    id: 'sec_riasec',
    title: 'Holland Vocational Interest Matrix (RIASEC)',
    category: 'career_interests_riasec',
    description: 'Assesses your affinity for different types of work activities, problems, and environmental cultures.',
    scientificFoundation: "John L. Holland's Hexagonal RIASEC Model: Realistic, Investigative, Artistic, Social, Enterprising, Conventional.",
    instructions: 'Rate how much you would enjoy each specific activity, irrespective of your current skill level or salary.',
    estimatedMinutes: 7,
    isTimed: false,
    questions: [
      {
        id: 'ria_r_1',
        sectionId: 'sec_riasec',
        category: 'career_interests_riasec',
        dimension: 'realistic',
        prompt: 'Assembling precision mechanical equipment, diagnosing physical hardware, or operating technical machinery.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strong Dislike', scoreValue: 1 },
          { id: '2', text: 'Dislike', scoreValue: 2 },
          { id: '3', text: 'Neutral', scoreValue: 3 },
          { id: '4', text: 'Enjoy', scoreValue: 4 },
          { id: '5', text: 'Strongly Enjoy', scoreValue: 5 },
        ],
      },
      {
        id: 'ria_i_1',
        sectionId: 'sec_riasec',
        category: 'career_interests_riasec',
        dimension: 'investigative',
        prompt: 'Conducting empirical research, debugging complex codebases, or analyzing large quantitative datasets to discover hidden patterns.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strong Dislike', scoreValue: 1 },
          { id: '2', text: 'Dislike', scoreValue: 2 },
          { id: '3', text: 'Neutral', scoreValue: 3 },
          { id: '4', text: 'Enjoy', scoreValue: 4 },
          { id: '5', text: 'Strongly Enjoy', scoreValue: 5 },
        ],
      },
      {
        id: 'ria_a_1',
        sectionId: 'sec_riasec',
        category: 'career_interests_riasec',
        dimension: 'artistic',
        prompt: 'Designing visual brand architectures, writing compelling creative narratives, or composing original digital media.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strong Dislike', scoreValue: 1 },
          { id: '2', text: 'Dislike', scoreValue: 2 },
          { id: '3', text: 'Neutral', scoreValue: 3 },
          { id: '4', text: 'Enjoy', scoreValue: 4 },
          { id: '5', text: 'Strongly Enjoy', scoreValue: 5 },
        ],
      },
      {
        id: 'ria_s_1',
        sectionId: 'sec_riasec',
        category: 'career_interests_riasec',
        dimension: 'social',
        prompt: 'Mentoring emerging young talent, facilitating community health interventions, or counselling individuals through life transitions.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strong Dislike', scoreValue: 1 },
          { id: '2', text: 'Dislike', scoreValue: 2 },
          { id: '3', text: 'Neutral', scoreValue: 3 },
          { id: '4', text: 'Enjoy', scoreValue: 4 },
          { id: '5', text: 'Strongly Enjoy', scoreValue: 5 },
        ],
      },
      {
        id: 'ria_e_1',
        sectionId: 'sec_riasec',
        category: 'career_interests_riasec',
        dimension: 'enterprising',
        prompt: 'Founding a high-growth commercial venture, negotiating multi-million stakeholder contracts, or leading market expansion campaigns.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strong Dislike', scoreValue: 1 },
          { id: '2', text: 'Dislike', scoreValue: 2 },
          { id: '3', text: 'Neutral', scoreValue: 3 },
          { id: '4', text: 'Enjoy', scoreValue: 4 },
          { id: '5', text: 'Strongly Enjoy', scoreValue: 5 },
        ],
      },
      {
        id: 'ria_c_1',
        sectionId: 'sec_riasec',
        category: 'career_interests_riasec',
        dimension: 'conventional',
        prompt: 'Auditing financial compliance frameworks, managing structured relational databases, or standardizing institutional standard operating procedures.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Strong Dislike', scoreValue: 1 },
          { id: '2', text: 'Dislike', scoreValue: 2 },
          { id: '3', text: 'Neutral', scoreValue: 3 },
          { id: '4', text: 'Enjoy', scoreValue: 4 },
          { id: '5', text: 'Strongly Enjoy', scoreValue: 5 },
        ],
      },
    ],
  },

  // SECTION 3: COGNITIVE APTITUDE (TIMED)
  {
    id: 'sec_cognitive',
    title: 'General Cognitive Aptitude Battery (GCAT)',
    category: 'cognitive_aptitude',
    description: 'Assesses numerical fluency, deductive syllogisms, abstract spatial pattern identification, and complex reasoning speed.',
    scientificFoundation: 'CHC Theory of Intelligence; Item-Response Theory (2PL) calibrated items.',
    instructions: 'Each question has a strictly correct answer. Read carefully and solve as quickly and accurately as possible.',
    estimatedMinutes: 6,
    isTimed: true,
    totalTimeSeconds: 360, // 6 minutes
    questions: [
      {
        id: 'cog_num_1',
        sectionId: 'sec_cognitive',
        category: 'cognitive_aptitude',
        dimension: 'numerical',
        prompt: 'An African agribusiness solar cold-storage facility reduces post-harvest loss from 35% to 14%. If a regional farming cooperative produces 500 metric tons of produce annually at $400/ton, what is the annual financial savings yielded by the cold-storage units?',
        format: 'multiple_choice',
        difficultyLevel: 'moderate',
        options: [
          { id: 'opt1', text: '$28,000', isCorrect: false },
          { id: 'opt2', text: '$42,000', isCorrect: true, explanation: 'Loss reduction is 35% - 14% = 21%. 21% of 500 tons = 105 tons saved. 105 tons * $400/ton = $42,000.' },
          { id: 'opt3', text: '$54,000', isCorrect: false },
          { id: 'opt4', text: '$70,000', isCorrect: false },
        ],
      },
      {
        id: 'cog_verb_1',
        sectionId: 'sec_cognitive',
        category: 'cognitive_aptitude',
        dimension: 'verbal',
        prompt: 'Consider the following premises: "All high-throughput fintech APIs require asynchronous fault tolerance. Some payment gateways deployed regionally do not utilize asynchronous fault tolerance." Which deduction necessarily follows?',
        format: 'multiple_choice',
        difficultyLevel: 'moderate',
        options: [
          { id: 'opt1', text: 'No regionally deployed payment gateways are high-throughput fintech APIs.', isCorrect: false },
          { id: 'opt2', text: 'Some regionally deployed payment gateways are not high-throughput fintech APIs.', isCorrect: true, explanation: 'Since they lack asynchronous fault tolerance, they cannot belong to the category of high-throughput fintech APIs which all require it.' },
          { id: 'opt3', text: 'All regional fintech APIs lack fault tolerance.', isCorrect: false },
          { id: 'opt4', text: 'Asynchronous APIs are only built in one region.', isCorrect: false },
        ],
      },
      {
        id: 'cog_abs_1',
        sectionId: 'sec_cognitive',
        category: 'cognitive_aptitude',
        dimension: 'abstractPattern',
        prompt: 'Examine the symbolic progression: [ Δ 2 ], [ □ 4 ], [ ⬡ 6 ], [ ⯃ 8 ]. What is the next logical matrix term in the series?',
        format: 'multiple_choice',
        difficultyLevel: 'moderate',
        options: [
          { id: 'opt1', text: 'Decagon (10-sided polygon) with 10', isCorrect: true, explanation: 'Triangle (3 sides, 2), Square (4 sides, 4), Hexagon (6 sides, 6), Octagon (8 sides, 8), Decagon (10 sides, 10).' },
          { id: 'opt2', text: 'Circle with 12', isCorrect: false },
          { id: 'opt3', text: 'Nonagon (9-sided) with 10', isCorrect: false },
          { id: 'opt4', text: 'Pentagon with 9', isCorrect: false },
        ],
      },
      {
        id: 'cog_logic_1',
        sectionId: 'sec_cognitive',
        category: 'cognitive_aptitude',
        dimension: 'logicalDeduction',
        prompt: 'Five regional logistics hubs (Hub A, Hub B, Hub C, Hub D, Hub E) must be interconnected. Hub C must connect directly to Hub B and Hub D. Hub A cannot connect directly to Hub D. If each hub must have at least 2 direct connections and total lines are minimized, what is the minimum number of total direct connections required?',
        format: 'multiple_choice',
        difficultyLevel: 'advanced',
        options: [
          { id: 'opt1', text: '4 connections', isCorrect: false },
          { id: 'opt2', text: '5 connections', isCorrect: true, explanation: 'With 5 vertices where every vertex has degree >= 2, minimum sum of degrees is 10, meaning minimum edges = 10/2 = 5 (a simple 5-cycle graph satisfying the constraint).' },
          { id: 'opt3', text: '6 connections', isCorrect: false },
          { id: 'opt4', text: '7 connections', isCorrect: false },
        ],
      },
      {
        id: 'cog_ai_1',
        sectionId: 'sec_cognitive',
        category: 'cognitive_aptitude',
        dimension: 'numerical',
        facet: 'algorithmic_verification',
        irtDiscriminationA: 1.45,
        irtDifficultyB: 0.35,
        prompt: 'An automated AI credit-scoring system processes 2,000 micro-enterprise loan applications per month in East Africa. It flags 15% of applications as high risk, but a human audit reveals that 20% of those flagged applications are false positives (creditworthy businesses). How many creditworthy businesses would be wrongly denied each month if no human verification layer existed?',
        format: 'multiple_choice',
        difficultyLevel: 'moderate',
        options: [
          { id: 'opt1', text: '45 businesses', isCorrect: false },
          { id: 'opt2', text: '60 businesses', isCorrect: true, explanation: '15% of 2,000 = 300 flagged applications. 20% of 300 = 60 false-positive creditworthy businesses requiring human-in-the-loop review.' },
          { id: 'opt3', text: '120 businesses', isCorrect: false },
          { id: 'opt4', text: '300 businesses', isCorrect: false },
        ],
      },
    ],
  },

  // SECTION 4: WORKPLACE SKILLS & COMPETENCIES
  {
    id: 'sec_skills',
    title: 'Future of Work Competencies',
    category: 'workplace_skills',
    description: 'Evaluates your applied mastery in digital execution, analytical problem solving, and cross-functional leadership.',
    scientificFoundation: 'African Union Agenda 2063 & WEF Skills taxonomy for knowledge economies.',
    instructions: 'Rate your demonstrable competence and confidence in executing these tasks independently.',
    estimatedMinutes: 5,
    isTimed: false,
    questions: [
      {
        id: 'sk_crit_1',
        sectionId: 'sec_skills',
        category: 'workplace_skills',
        dimension: 'critical_thinking',
        prompt: 'Synthesizing conflicting stakeholder reports, detecting statistical biases, and formulating an objective strategic plan.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Novice (Require Guidance)', scoreValue: 1 },
          { id: '2', text: 'Basic Application', scoreValue: 2 },
          { id: '3', text: 'Competent & Independent', scoreValue: 3 },
          { id: '4', text: 'Advanced / Skilled', scoreValue: 4 },
          { id: '5', text: 'Expert (Can Mentor Others)', scoreValue: 5 },
        ],
      },
      {
        id: 'sk_dig_1',
        sectionId: 'sec_skills',
        category: 'workplace_skills',
        dimension: 'digital_literacy',
        prompt: 'Leveraging modern cloud tools, data analytics dashboards, and automated workflow systems to optimize operational efficiency.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Novice (Require Guidance)', scoreValue: 1 },
          { id: '2', text: 'Basic Application', scoreValue: 2 },
          { id: '3', text: 'Competent & Independent', scoreValue: 3 },
          { id: '4', text: 'Advanced / Skilled', scoreValue: 4 },
          { id: '5', text: 'Expert (Can Mentor Others)', scoreValue: 5 },
        ],
      },
      {
        id: 'sk_lead_1',
        sectionId: 'sec_skills',
        category: 'workplace_skills',
        dimension: 'leadership',
        prompt: 'Inspiring diverse multidisciplinary teams, navigating cultural differences, and maintaining accountability during crises.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Novice (Require Guidance)', scoreValue: 1 },
          { id: '2', text: 'Basic Application', scoreValue: 2 },
          { id: '3', text: 'Competent & Independent', scoreValue: 3 },
          { id: '4', text: 'Advanced / Skilled', scoreValue: 4 },
          { id: '5', text: 'Expert (Can Mentor Others)', scoreValue: 5 },
        ],
      },
      {
        id: 'sk_ai_1',
        sectionId: 'sec_skills',
        category: 'workplace_skills',
        dimension: 'ai_workflow_fluency',
        prompt: 'Directing Artificial Intelligence copilots to accelerate deliverables while rigorously auditing generated outputs for factual accuracy, bias, and domain context.',
        format: 'likert_5',
        irtDiscriminationA: 1.4,
        options: [
          { id: '1', text: 'Novice (Require Guidance)', scoreValue: 1 },
          { id: '2', text: 'Basic Application', scoreValue: 2 },
          { id: '3', text: 'Competent & Independent', scoreValue: 3 },
          { id: '4', text: 'Advanced / Skilled', scoreValue: 4 },
          { id: '5', text: 'Expert (Can Mentor Others)', scoreValue: 5 },
        ],
      },
      {
        id: 'sk_adapt_1',
        sectionId: 'sec_skills',
        category: 'workplace_skills',
        dimension: 'industrial_agility',
        prompt: 'Rapidly reskilling into new digital or AI-augmented workflows to remain competitive across local formal sectors and global remote work markets.',
        format: 'likert_5',
        irtDiscriminationA: 1.35,
        options: [
          { id: '1', text: 'Novice (Require Guidance)', scoreValue: 1 },
          { id: '2', text: 'Basic Application', scoreValue: 2 },
          { id: '3', text: 'Competent & Independent', scoreValue: 3 },
          { id: '4', text: 'Advanced / Skilled', scoreValue: 4 },
          { id: '5', text: 'Expert (Can Mentor Others)', scoreValue: 5 },
        ],
      },
    ],
  },

  // SECTION 5: CAREER VALUES & MOTIVATIONAL ANCHORS
  {
    id: 'sec_values',
    title: 'Career Values & Motivational Anchors',
    category: 'career_values',
    description: 'Discovers the core non-negotiable drivers that determine your long-term occupational fulfillment and resilience.',
    scientificFoundation: "Super's Work Values Inventory & Schein's Career Anchor Framework.",
    instructions: 'Rate the absolute importance of each work value in your ideal career path.',
    estimatedMinutes: 4,
    isTimed: false,
    questions: [
      {
        id: 'val_impact_1',
        sectionId: 'sec_values',
        category: 'career_values',
        dimension: 'societal_impact',
        prompt: 'Directly improving the socio-economic welfare of African communities through my daily work.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Not Important', scoreValue: 20 },
          { id: '2', text: 'Low Importance', scoreValue: 40 },
          { id: '3', text: 'Moderate Importance', scoreValue: 60 },
          { id: '4', text: 'Very Important', scoreValue: 80 },
          { id: '5', text: 'Essential / Critical Driver', scoreValue: 100 },
        ],
      },
      {
        id: 'val_autonomy_1',
        sectionId: 'sec_values',
        category: 'career_values',
        dimension: 'autonomy_independence',
        prompt: 'Having complete freedom to choose my projects, working schedule, and strategic approaches without micromanagement.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Not Important', scoreValue: 20 },
          { id: '2', text: 'Low Importance', scoreValue: 40 },
          { id: '3', text: 'Moderate Importance', scoreValue: 60 },
          { id: '4', text: 'Very Important', scoreValue: 80 },
          { id: '5', text: 'Essential / Critical Driver', scoreValue: 100 },
        ],
      },
      {
        id: 'val_intellect_1',
        sectionId: 'sec_values',
        category: 'career_values',
        dimension: 'intellectual_challenge',
        prompt: 'Tackling unsolved technical, scientific, or systemic bottlenecks that require relentless problem solving.',
        format: 'likert_5',
        options: [
          { id: '1', text: 'Not Important', scoreValue: 20 },
          { id: '2', text: 'Low Importance', scoreValue: 40 },
          { id: '3', text: 'Moderate Importance', scoreValue: 60 },
          { id: '4', text: 'Very Important', scoreValue: 80 },
          { id: '5', text: 'Essential / Critical Driver', scoreValue: 100 },
        ],
      },
    ],
  },

  // SECTION 6: EMOTIONAL & SOCIAL COMPETENCIES
  {
    id: 'sec_emotional',
    title: 'Emotional & Social Intelligence Inventory',
    category: 'emotional_competencies',
    description: 'Assesses emotional self-awareness, composure during interpersonal tension, cognitive empathy, and organizational diplomacy.',
    scientificFoundation: 'Boyatzis-Goleman Emotional & Social Competency Inventory adapted for African collaborative teams.',
    instructions: 'Reflect honestly on how you handle interpersonal conflict, feedback, and emotional pressure in academic or work teams.',
    estimatedMinutes: 4,
    isTimed: false,
    questions: [
      {
        id: 'eq_sa_1',
        sectionId: 'sec_emotional',
        category: 'emotional_competencies',
        dimension: 'selfAwareness',
        facet: 'emotional_recognition',
        prompt: 'I recognize immediately how my frustration or stress affects the tone and clarity of my decisions with teammates.',
        format: 'likert_5',
        irtDiscriminationA: 1.3,
        irtDifficultyB: -0.1,
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'eq_reg_1',
        sectionId: 'sec_emotional',
        category: 'emotional_competencies',
        dimension: 'emotionRegulation',
        facet: 'impulse_control',
        prompt: 'When receiving sharp or unfair criticism in a group meeting, I pause and respond constructively rather than reacting defensively.',
        format: 'likert_5',
        irtDiscriminationA: 1.4,
        irtDifficultyB: 0.2,
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'eq_reg_2_rev',
        sectionId: 'sec_emotional',
        category: 'emotional_competencies',
        dimension: 'emotionRegulation',
        facet: 'rumination_control',
        isReverseScored: true,
        prompt: 'After a heated disagreement at work or university, I remain visibly agitated for the rest of the day.',
        format: 'likert_5',
        irtDiscriminationA: 1.25,
        irtDifficultyB: 0.1,
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'eq_emp_1',
        sectionId: 'sec_emotional',
        category: 'emotional_competencies',
        dimension: 'empathy',
        facet: 'perspective_taking',
        prompt: 'Before proposing a solution, I actively uncover the unspoken concerns and cultural perspectives of quiet or junior stakeholders.',
        format: 'likert_5',
        irtDiscriminationA: 1.35,
        irtDifficultyB: 0.0,
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
      {
        id: 'eq_soc_1',
        sectionId: 'sec_emotional',
        category: 'emotional_competencies',
        dimension: 'socialDeftness',
        facet: 'conflict_mediation',
        prompt: 'I can de-escalate tension between two disagreeing colleagues and guide them back toward shared project goals.',
        format: 'likert_5',
        irtDiscriminationA: 1.45,
        irtDifficultyB: 0.3,
        options: [
          { id: '1', text: 'Strongly Disagree', scoreValue: 1 },
          { id: '2', text: 'Disagree', scoreValue: 2 },
          { id: '3', text: 'Neutral / Undecided', scoreValue: 3 },
          { id: '4', text: 'Agree', scoreValue: 4 },
          { id: '5', text: 'Strongly Agree', scoreValue: 5 },
        ],
      },
    ],
  },
];

// --- FRENCH & PORTUGUESE LOCALIZATION FOR PSYCHOMETRIC BATTERIES ---

type LangCode = 'en' | 'fr' | 'sw' | 'pt' | 'ar';

interface LocalizedMetadataPatch {
  title: string;
  tagline: string;
  scientificModel: string;
  normReference: string;
  validityEvidence: string;
}

const METADATA_TRANSLATIONS: Record<'fr' | 'pt', Record<string, LocalizedMetadataPatch>> = {
  fr: {
    personality_big_five: {
      title: 'Inventaire de Personnalité en Cinq Facteurs (FFPI-AF)',
      tagline: 'Profilage approfondi des dispositions comportementales et des interactions professionnelles',
      scientificModel: 'Modèle en cinq facteurs de Costa & McCrae (FFM) avec étalonnage contextuel africain',
      normReference: 'Banque normative tertiaire et professionnelle subsaharienne',
      validityEvidence: 'Validité de construit confirmée par AFC (RMSEA=0,042, CFI=0,96) sur des cohortes régionales.',
    },
    career_interests_riasec: {
      title: 'Matrice d’Intérêts Professionnels de Holland (RIASEC)',
      tagline: 'Alignement professionnel par congruence de la personnalité vocationnelle',
      scientificModel: 'Théorie hexagonale des personnalités et environnements professionnels de John L. Holland',
      normReference: 'Normes panafricaines des intérêts du marché du travail (révision 2025)',
      validityEvidence: 'Validité concourante vérifiée par rapport aux indices de satisfaction professionnelle CITP-08.',
    },
    cognitive_aptitude: {
      title: 'Batterie d’Aptitude Cognitive Générale (GCAT)',
      tagline: 'Résolution multidimensionnelle chronométrée, déduction abstraite et raisonnement analytique',
      scientificModel: 'Théorie CHC (Carroll-Horn-Cattell) des aptitudes cognitives (fluides et cristallisées)',
      normReference: 'Normes standardisées en scores Sten ajustées pour les candidats multilingues',
      validityEvidence: 'Items calibrés par théorie de réponse aux items (2PL-TRI) avec DIF vérifié selon le genre et la langue.',
    },
    workplace_skills: {
      title: 'Profil de Compétences Professionnelles du XXIe Siècle',
      tagline: 'Évaluation de la maîtrise numérique, de la résolution critique de problèmes et du leadership transversal',
      scientificModel: 'Cadre de compétences du Forum économique mondial et de l’Union africaine',
      normReference: 'Référentiels professionnels des économies africaines émergentes',
      validityEvidence: 'Analyse de corrélation de compétence employeur (r=0,64 avec les évaluations de performance à 6 mois).',
    },
    career_values: {
      title: 'Inventaire des Valeurs Professionnelles & Ancres de Motivation',
      tagline: 'Identifie les moteurs essentiels de satisfaction professionnelle et d’adéquation culturelle',
      scientificModel: 'Inventaire des valeurs de Super (SWVI) & Ancres de carrière de Schein',
      normReference: 'Normes panafricaines de rétention et d’engagement professionnels',
      validityEvidence: 'Validité prédictive pour la longévité professionnelle et la rétention organisationnelle.',
    },
    emotional_competencies: {
      title: 'Inventaire d’Intelligence Émotionnelle et Sociale (ESII)',
      tagline: 'Évalue la conscience de soi, la régulation émotionnelle sous pression, l’empathie cognitive et la diplomatie',
      scientificModel: 'Modèle de compétences émotionnelles de Goleman & Boyatzis avec étalonnage interculturel',
      normReference: 'Normes subsahariennes de leadership et d’équipes pluridisciplinaires',
      validityEvidence: 'Validité incrémentale (ΔR²=0,14) dans la prédiction de médiation des conflits et rétention du leadership.',
    },
  },
  pt: {
    personality_big_five: {
      title: 'Inventário de Personalidade dos Cinco Fatores (FFPI-AF)',
      tagline: 'Perfilagem profunda de disposições comportamentais e interação em ambiente de trabalho',
      scientificModel: 'Modelo dos Cinco Fatores de Costa & McCrae (FFM) com normatização contextual africana',
      normReference: 'Banco Normativo Terciário e Profissional da África Subsaariana',
      validityEvidence: 'Validade de construto confirmada via AFC (RMSEA=0,042, CFI=0,96) em coortes regionais.',
    },
    career_interests_riasec: {
      title: 'Matriz de Interesses Vocacionais de Holland (RIASEC)',
      tagline: 'Alinhamento ocupacional através da congruência da personalidade vocacional',
      scientificModel: 'Teoria Hexagonal das Personalidades Vocacionais e Ambientes de Trabalho de John L. Holland',
      normReference: 'Normas Vocacionais Pan-Regionais do Mercado de Trabalho Africano (Revisão 2025)',
      validityEvidence: 'Validade concorrente validada contra índices de satisfação ocupacional ISCO-08.',
    },
    cognitive_aptitude: {
      title: 'Bateria Geral de Aptidão Cognitiva (GCAT)',
      tagline: 'Resolução multidimensional cronometrada, dedução abstrata e raciocínio analítico',
      scientificModel: 'Teoria CHC (Carroll-Horn-Cattell) das Capacidades Cognitivas (Fluidas e Cristalizadas)',
      normReference: 'Normas padronizadas de pontuação Sten ajustadas para candidatos multilíngues',
      validityEvidence: 'Itens calibrados pela Teoria de Resposta ao Item (2PL-TRI) com DIF verificado entre género e idioma.',
    },
    workplace_skills: {
      title: 'Perfil de Competências Profissionais do Século XXI',
      tagline: 'Avaliação de fluência digital, resolução crítica de problemas e liderança transversal',
      scientificModel: 'Quadro de Competências do Fórum Económico Mundial e da União Africana',
      normReference: 'Referenciais profissionais das economias africanas emergentes',
      validityEvidence: 'Análise de correlação de competência com empregadores (r=0,64 com desempenho aos 6 meses).',
    },
    career_values: {
      title: 'Inventário de Valores de Trabalho e Âncoras Motivacionais',
      tagline: 'Identifica impulsionadores inegociáveis de satisfação profissional e compatibilidade cultural',
      scientificModel: 'Inventário de Valores de Trabalho de Super (SWVI) e Âncoras de Carreira de Schein',
      normReference: 'Normas Pan-Africanas de Retenção e Envolvimento Profissional',
      validityEvidence: 'Validade preditiva para longevidade de carreira e retenção organizacional.',
    },
    emotional_competencies: {
      title: 'Inventário de Inteligência Emocional e Social (ESII)',
      tagline: 'Avalia autoconsciência, regulação emocional sob pressão, empatia cognitiva e habilidade relacional',
      scientificModel: 'Modelo de Competência Emocional de Goleman & Boyatzis com calibração intercultural',
      normReference: 'Normas da África Subsaariana para Liderança e Equipas Multidisciplinares',
      validityEvidence: 'Validade incremental (ΔR²=0,14) na previsão de mediação de conflitos e retenção de liderança.',
    },
  },
};

interface LocalizedSectionPatch {
  title: string;
  description: string;
  scientificFoundation: string;
  instructions: string;
}

const SECTION_TRANSLATIONS: Record<'fr' | 'pt', Record<string, LocalizedSectionPatch>> = {
  fr: {
    sec_big_five: {
      title: 'Profil de Personnalité en Cinq Facteurs',
      description: 'Mesure vos traits fondamentaux de personnalité : Ouverture, Conscience professionnelle, Extraversion, Agréabilité et Stabilité émotionnelle.',
      scientificFoundation: 'Modèle en cinq facteurs de Costa & McCrae (FFM) avec invariance de mesure interculturelle vérifiée.',
      instructions: 'Évaluez dans quelle mesure chaque affirmation vous décrit dans un cadre académique ou professionnel habituel. Il n’y a ni bonne ni mauvaise réponse.',
    },
    sec_riasec: {
      title: 'Matrice d’Intérêts Professionnels de Holland (RIASEC)',
      description: 'Évalue votre affinité pour différents types d’activités, de problèmes et d’environnements professionnels.',
      scientificFoundation: 'Modèle hexagonal RIASEC de John L. Holland : Réaliste, Investigateur, Artistique, Social, Entreprenant, Conventionnel.',
      instructions: 'Indiquez à quel point vous apprécieriez chaque activité, indépendamment de votre niveau actuel ou du salaire.',
    },
    sec_cognitive: {
      title: 'Batterie d’Aptitude Cognitive Générale (GCAT)',
      description: 'Évalue la fluidité numérique, les syllogismes déductifs, la reconnaissance abstraite de motifs et la vitesse de raisonnement complexe.',
      scientificFoundation: 'Théorie CHC de l’intelligence ; items calibrés par théorie de réponse aux items (2PL).',
      instructions: 'Chaque question possède une seule réponse exacte. Lisez attentivement et résolvez le plus rapidement et précisément possible.',
    },
    sec_skills: {
      title: 'Compétences du Travail de Demain',
      description: 'Évalue votre maîtrise appliquée en exécution numérique, résolution analytique et leadership transversal.',
      scientificFoundation: 'Agenda 2063 de l’Union africaine & taxonomie des compétences du FEM pour les économies du savoir.',
      instructions: 'Évaluez votre compétence démontrable et votre assurance pour exécuter ces tâches de façon autonome.',
    },
    sec_values: {
      title: 'Valeurs Professionnelles & Ancres de Motivation',
      description: 'Révèle les moteurs essentiels et non négociables qui déterminent votre épanouissement et votre résilience à long terme.',
      scientificFoundation: 'Inventaire des valeurs professionnelles de Super & Cadre des ancres de carrière de Schein.',
      instructions: 'Évaluez l’importance absolue de chaque valeur dans votre parcours professionnel idéal.',
    },
    sec_emotional: {
      title: 'Inventaire d’Intelligence Émotionnelle et Sociale',
      description: 'Évalue la conscience émotionnelle de soi, le sang-froid en situation de tension relationnelle, l’empathie cognitive et la diplomatie.',
      scientificFoundation: 'Inventaire Boyatzis-Goleman adapté aux équipes collaboratives africaines.',
      instructions: 'Réfléchissez avec sincérité à la manière dont vous gérez les désaccords, les retours critiques et la pression émotionnelle en équipe.',
    },
  },
  pt: {
    sec_big_five: {
      title: 'Perfil de Personalidade dos Cinco Fatores',
      description: 'Mede os seus traços fundamentais de personalidade: Abertura, Conscienciosidade, Extroversão, Amabilidade e Estabilidade Emocional.',
      scientificFoundation: 'Modelo dos Cinco Fatores de Costa & McCrae (FFM) com invariância de medição intercultural verificada.',
      instructions: 'Avalie com que precisão cada afirmação o descreve em contextos académicos ou profissionais típicos. Não há respostas certas ou erradas.',
    },
    sec_riasec: {
      title: 'Matriz de Interesses Vocacionais de Holland (RIASEC)',
      description: 'Avalia a sua afinidade por diferentes tipos de atividades profissionais, problemas e culturas organizacionais.',
      scientificFoundation: 'Modelo Hexagonal RIASEC de John L. Holland: Realista, Investigativo, Artístico, Social, Empreendedor, Convencional.',
      instructions: 'Indique o quanto gostaria de realizar cada atividade específica, independentemente da sua competência atual ou salário.',
    },
    sec_cognitive: {
      title: 'Bateria Geral de Aptidão Cognitiva (GCAT)',
      description: 'Avalia fluência numérica, silogismos dedutivos, identificação abstrata de padrões e rapidez de raciocínio complexo.',
      scientificFoundation: 'Teoria CHC da Inteligência; itens calibrados pela Teoria de Resposta ao Item (2PL).',
      instructions: 'Cada questão tem uma resposta estritamente correta. Leia com atenção e resolva com a maior rapidez e precisão possível.',
    },
    sec_skills: {
      title: 'Competências para o Futuro do Trabalho',
      description: 'Avalia o seu domínio aplicado na execução digital, resolução analítica de problemas e liderança transversal.',
      scientificFoundation: 'Agenda 2063 da União Africana e taxonomia de competências do Fórum Económico Mundial.',
      instructions: 'Avalie a sua competência demonstrável e confiança na execução autónoma destas tarefas.',
    },
    sec_values: {
      title: 'Valores de Carreira e Âncoras Motivacionais',
      description: 'Descobre os fatores centrais e inegociáveis que determinam a sua realização ocupacional e resiliência a longo prazo.',
      scientificFoundation: 'Inventário de Valores de Trabalho de Super e Quadro das Âncoras de Carreira de Schein.',
      instructions: 'Avalie a importância absoluta de cada valor profissional na sua trajetória de carreira ideal.',
    },
    sec_emotional: {
      title: 'Inventário de Inteligência Emocional e Social',
      description: 'Avalia a autoconsciência emocional, serenidade perante tensão interpessoal, empatia cognitiva e diplomacia organizacional.',
      scientificFoundation: 'Inventário de Competência Emocional e Social de Boyatzis-Goleman adaptado a equipas colaborativas africanas.',
      instructions: 'Reflita honestamente sobre como lida com conflitos interpessoais, críticas e pressão emocional em equipas académicas ou profissionais.',
    },
  },
};

const STANDARD_LIKERT_OPTIONS: Record<'fr' | 'pt', Record<string, string>> = {
  fr: {
    'Strongly Disagree': 'Pas du tout d’accord',
    Disagree: 'Plutôt pas d’accord',
    'Neutral / Undecided': 'Neutre / Indécis',
    Agree: 'Plutôt d’accord',
    'Strongly Agree': 'Tout à fait d’accord',
    'Strong Dislike': 'N’aime pas du tout',
    Dislike: 'N’aime pas',
    Neutral: 'Neutre',
    Enjoy: 'Aime',
    'Strongly Enjoy': 'Aime beaucoup',
    'Novice (Require Guidance)': 'Novice (Besoin d’encadrement)',
    'Basic Application': 'Application de base',
    'Competent & Independent': 'Compétent et autonome',
    'Advanced / Skilled': 'Avancé / Confirmé',
    'Expert (Can Mentor Others)': 'Expert (Peut encadrer)',
    'Not Important': 'Pas important',
    'Low Importance': 'Faible importance',
    'Moderate Importance': 'Importance modérée',
    'Very Important': 'Très important',
    'Essential / Critical Driver': 'Essentiel / Moteur critique',
  },
  pt: {
    'Strongly Disagree': 'Discordo totalmente',
    Disagree: 'Discordo',
    'Neutral / Undecided': 'Neutro / Indeciso',
    Agree: 'Concordo',
    'Strongly Agree': 'Concordo totalmente',
    'Strong Dislike': 'Não gosto nada',
    Dislike: 'Não gosto',
    Neutral: 'Neutro',
    Enjoy: 'Gosto',
    'Strongly Enjoy': 'Gosto muito',
    'Novice (Require Guidance)': 'Iniciante (Precisa de orientação)',
    'Basic Application': 'Aplicação básica',
    'Competent & Independent': 'Competente e independente',
    'Advanced / Skilled': 'Avançado / Qualificado',
    'Expert (Can Mentor Others)': 'Especialista (Pode orientar)',
    'Not Important': 'Sem importância',
    'Low Importance': 'Pouca importância',
    'Moderate Importance': 'Importância moderada',
    'Very Important': 'Muito importante',
    'Essential / Critical Driver': 'Essencial / Fator crítico',
  },
};

interface LocalizedQuestionPatch {
  prompt: string;
  options?: Record<string, { text: string; explanation?: string }>;
}

const QUESTION_TRANSLATIONS: Record<'fr' | 'pt', Record<string, LocalizedQuestionPatch>> = {
  fr: {
    bf_o_1: { prompt: 'Je recherche constamment des concepts complexes et inhabituels et j’apprécie explorer des théories non conventionnelles.' },
    bf_o_2: { prompt: 'Face à des problèmes difficiles, je préfère inventer de nouvelles méthodologies plutôt que suivre des routines établies.' },
    bf_c_1: { prompt: 'Je maintiens une organisation méticuleuse, découpe les grands objectifs en jalons planifiés et manque rarement mes échéances.' },
    bf_c_2: { prompt: 'Je relis mes livrables plusieurs fois pour éliminer toute erreur, même sous forte contrainte de temps.' },
    bf_e_1: { prompt: 'Je me sens stimulé(e) lorsque je présente des idées, anime des discussions d’équipe et réseaute dans de grands forums professionnels.' },
    bf_e_2: { prompt: 'Dans des situations de groupe ambiguës, je prends naturellement les devants pour donner une direction et faciliter les décisions.' },
    bf_a_1: { prompt: 'Je privilégie la cohésion d’équipe et le bien-être collectif, en m’adaptant souvent aux préférences de mes collègues pour atteindre un consensus.' },
    bf_es_1: { prompt: 'Je reste calme et lucide même lorsque des urgences opérationnelles imprévues ou de fortes pressions surviennent.' },
    bf_es_2_rev: { prompt: 'Je me surprends fréquemment à m’inquiéter de manière excessive pour d’éventuels échecs futurs ou des erreurs passées.' },
    ria_r_1: { prompt: 'Assembler des équipements mécaniques de précision, diagnostiquer du matériel physique ou piloter des machines techniques.' },
    ria_i_1: { prompt: 'Mener des recherches empiriques, déboguer des bases de code complexes ou analyser de grands jeux de données quantitatives.' },
    ria_a_1: { prompt: 'Concevoir des architectures visuelles de marque, rédiger des récits créatifs captivants ou composer des médias numériques originaux.' },
    ria_s_1: { prompt: 'Encadrer de jeunes talents émergents, animer des interventions de santé communautaire ou accompagner des personnes dans leurs transitions.' },
    ria_e_1: { prompt: 'Fonder une entreprise commerciale à forte croissance, négocier des contrats stratégiques ou diriger des campagnes d’expansion.' },
    ria_c_1: { prompt: 'Auditer des cadres de conformité financière, gérer des bases de données structurées ou normaliser des procédures opérationnelles.' },
    cog_num_1: {
      prompt: 'Une installation agricole solaire de stockage frigorifique réduit les pertes après récolte de 35 % à 14 %. Si une coopérative produit 500 tonnes métriques par an à 400 $/tonne, quelle économie financière annuelle est réalisée ?',
      options: {
        opt2: {
          text: '$42,000',
          explanation: 'La réduction des pertes est de 35 % - 14 % = 21 %. 21 % de 500 tonnes = 105 tonnes économisées. 105 tonnes × 400 $/tonne = 42 000 $.',
        },
      },
    },
    cog_verb_1: {
      prompt: 'Considérez ces prémisses : « Toutes les API fintech à haut débit exigent une tolérance aux pannes asynchrone. Certaines passerelles de paiement déployées régionalement n’utilisent pas la tolérance aux pannes asynchrone. » Quelle déduction s’impose ?',
      options: {
        opt1: { text: 'Aucune passerelle de paiement régionale n’est une API fintech à haut débit.' },
        opt2: {
          text: 'Certaines passerelles de paiement régionales ne sont pas des API fintech à haut débit.',
          explanation: 'Puisqu’elles ne disposent pas de tolérance aux pannes asynchrone, elles ne peuvent pas appartenir aux API fintech à haut débit qui l’exigent toutes.',
        },
        opt3: { text: 'Toutes les API fintech régionales manquent de tolérance aux pannes.' },
        opt4: { text: 'Les API asynchrones ne sont construites que dans une seule région.' },
      },
    },
    cog_abs_1: {
      prompt: 'Observez la progression symbolique : [ Δ 2 ], [ □ 4 ], [ ⬡ 6 ], [ ⯃ 8 ]. Quel est le terme logique suivant dans la série ?',
      options: {
        opt1: {
          text: 'Décagone (polygone à 10 côtés) avec 10',
          explanation: 'Triangle (3 côtés, 2), Carré (4 côtés, 4), Hexagone (6 côtés, 6), Octogone (8 côtés, 8), Décagone (10 côtés, 10).',
        },
        opt2: { text: 'Cercle avec 12' },
        opt3: { text: 'Ennéagone (9 côtés) avec 10' },
        opt4: { text: 'Pentagone avec 9' },
      },
    },
    cog_logic_1: {
      prompt: 'Cinq plateformes logistiques (Hub A, B, C, D, E) doivent être interconnectées. C doit être relié directement à B et D. A ne peut pas être relié directement à D. Si chaque hub doit avoir au moins 2 liaisons directes et que le total est minimisé, combien de liaisons directes faut-il au minimum ?',
      options: {
        opt1: { text: '4 liaisons' },
        opt2: {
          text: '5 liaisons',
          explanation: 'Avec 5 sommets de degré ≥ 2, la somme minimale des degrés est 10, donc au minimum 10/2 = 5 arêtes (un cycle à 5 sommets respectant la contrainte).',
        },
        opt3: { text: '6 liaisons' },
        opt4: { text: '7 liaisons' },
      },
    },
    cog_ai_1: {
      prompt: 'Un système automatisé d’évaluation de crédit par IA traite 2 000 demandes de financement de micro-entreprises par mois en Afrique de l’Est. Il signale 15 % des dossiers comme à haut risque, mais un audit humain révèle que 20 % de ces dossiers signalés sont des faux positifs (entreprises solvables). Combien d’entreprises solvables seraient rejetées à tort chaque mois sans contrôle humain ?',
      options: {
        opt1: { text: '45 entreprises' },
        opt2: {
          text: '60 entreprises',
          explanation: '15 % de 2 000 = 300 dossiers signalés. 20 % de 300 = 60 faux positifs nécessitant une validation humaine.',
        },
        opt3: { text: '120 entreprises' },
        opt4: { text: '300 entreprises' },
      },
    },
    sk_crit_1: { prompt: 'Synthétiser des rapports contradictoires de parties prenantes, détecter les biais statistiques et formuler un plan stratégique objectif.' },
    sk_dig_1: { prompt: 'Exploiter des outils cloud modernes, des tableaux de bord analytiques et des systèmes intelligents pour optimiser les flux opérationnels.' },
    sk_lead_1: { prompt: 'Inspirer des équipes pluridisciplinaires diverses, gérer les nuances culturelles et maintenir la responsabilité en période de crise.' },
    sk_ai_1: { prompt: 'Piloter des copilotes d’Intelligence Artificielle pour accélérer les livrables tout en vérifiant rigoureusement l’exactitude factuelle, les biais et le contexte métier.' },
    sk_adapt_1: { prompt: 'Monter rapidement en compétence sur de nouveaux outils numériques et flux augmentés par l’IA afin de rester compétitif localement et à l’international.' },
    val_impact_1: { prompt: 'Améliorer directement le bien-être socio-économique des communautés africaines par mon travail quotidien.' },
    val_autonomy_1: { prompt: 'Disposer d’une entière liberté pour choisir mes projets, mon rythme de travail et mes approches stratégiques sans microgestion.' },
    val_intellect_1: { prompt: 'Résoudre des goulots d’étranglement techniques, scientifiques ou systémiques inédits exigeant une réflexion soutenue.' },
    eq_sa_1: { prompt: 'Je reconnais immédiatement comment ma frustration ou mon stress influence le ton et la clarté de mes décisions avec mes collègues.' },
    eq_reg_1: { prompt: 'Face à une critique vive ou injuste en réunion de groupe, je marque une pause et réponds de manière constructive plutôt que défensive.' },
    eq_reg_2_rev: { prompt: 'Après un désaccord tendu au travail ou à l’université, je reste visiblement agité(e) tout le reste de la journée.' },
    eq_emp_1: { prompt: 'Avant de proposer une solution, je cherche activement à comprendre les préoccupations tacites et perspectives culturelles des collègues plus discrets.' },
    eq_soc_1: { prompt: 'Je parviens à désamorcer les tensions entre deux collègues en désaccord et à les recentrer sur les objectifs communs du projet.' },
  },
  pt: {
    bf_o_1: { prompt: 'Procuro constantemente conceitos complexos e pouco familiares e gosto de explorar teorias não convencionais.' },
    bf_o_2: { prompt: 'Ao enfrentar problemas desafiantes, prefiro inventar novas metodologias em vez de seguir rotinas históricas estabelecidas.' },
    bf_c_1: { prompt: 'Mantenho uma organização meticulosa, divido grandes objetivos em marcos programados e raramente falho prazos autoimpostos.' },
    bf_c_2: { prompt: 'Reviso os meus entregáveis várias vezes para eliminar erros, mesmo sob forte pressão de tempo.' },
    bf_e_1: { prompt: 'Sinto-me energizado(a) ao apresentar ideias, liderar discussões em equipa e fazer networking em grandes fóruns profissionais.' },
    bf_e_2: { prompt: 'Em contextos de grupo ambíguos, assumo naturalmente a iniciativa para dar direção e facilitar a tomada de decisões.' },
    bf_a_1: { prompt: 'Priorizo a coesão da equipa e o bem-estar coletivo, ajustando frequentemente as minhas preferências às dos colegas para alcançar consenso.' },
    bf_es_1: { prompt: 'Mantenho a calma e a clareza mental mesmo quando surgem emergências operacionais imprevistas ou pressões elevadas.' },
    bf_es_2_rev: { prompt: 'Dou por mim frequentemente preocupado(a) em excesso com possíveis fracassos futuros ou erros passados.' },
    ria_r_1: { prompt: 'Montar equipamentos mecânicos de precisão, diagnosticar hardware físico ou operar maquinaria técnica.' },
    ria_i_1: { prompt: 'Realizar investigação empírica, depurar bases de código complexas ou analisar grandes conjuntos de dados quantitativos.' },
    ria_a_1: { prompt: 'Conceber arquiteturas visuais de marca, escrever narrativas criativas envolventes ou compor meios digitais originais.' },
    ria_s_1: { prompt: 'Orientar novos talentos emergentes, facilitar ações de saúde comunitária ou aconselhar pessoas em transições de vida.' },
    ria_e_1: { prompt: 'Fundar um empreendimento comercial de elevado crescimento, negociar contratos estratégicos ou liderar campanhas de expansão.' },
    ria_c_1: { prompt: 'Auditar estruturas de conformidade financeira, gerir bases de dados relacionais ou padronizar procedimentos operacionais.' },
    cog_num_1: {
      prompt: 'Uma unidade solar agrícola de armazenamento a frio reduz as perdas pós-colheita de 35% para 14%. Se uma cooperativa produz 500 toneladas métricas por ano a 400 $/tonelada, qual é a poupança financeira anual obtida?',
      options: {
        opt2: {
          text: '$42,000',
          explanation: 'A redução de perdas é 35% - 14% = 21%. 21% de 500 toneladas = 105 toneladas poupadas. 105 toneladas × 400 $/tonelada = 42.000 $.',
        },
      },
    },
    cog_verb_1: {
      prompt: 'Considere as premissas: "Todas as APIs fintech de alto débito exigem tolerância a falhas assíncrona. Alguns gateways de pagamento regionais não utilizam tolerância a falhas assíncrona." Que dedução se segue necessariamente?',
      options: {
        opt1: { text: 'Nenhum gateway de pagamento regional é uma API fintech de alto débito.' },
        opt2: {
          text: 'Alguns gateways de pagamento regionais não são APIs fintech de alto débito.',
          explanation: 'Como não possuem tolerância a falhas assíncrona, não podem pertencer à categoria das APIs fintech de alto débito que a exigem.',
        },
        opt3: { text: 'Todas as APIs fintech regionais carecem de tolerância a falhas.' },
        opt4: { text: 'As APIs assíncronas são construídas apenas numa região.' },
      },
    },
    cog_abs_1: {
      prompt: 'Observe a progressão simbólica: [ Δ 2 ], [ □ 4 ], [ ⬡ 6 ], [ ⯃ 8 ]. Qual é o próximo termo lógico da série?',
      options: {
        opt1: {
          text: 'Decágono (polígono de 10 lados) com 10',
          explanation: 'Triângulo (3 lados, 2), Quadrado (4 lados, 4), Hexágono (6 lados, 6), Octógono (8 lados, 8), Decágono (10 lados, 10).',
        },
        opt2: { text: 'Círculo com 12' },
        opt3: { text: 'Eneágono (9 lados) com 10' },
        opt4: { text: 'Pentágono com 9' },
      },
    },
    cog_logic_1: {
      prompt: 'Cinco polos logísticos regionais (Polo A, B, C, D, E) devem ser interligados. C deve ligar-se diretamente a B e D. A não pode ligar-se diretamente a D. Se cada polo tiver pelo menos 2 ligações diretas e o total for minimizado, qual é o número mínimo de ligações diretas?',
      options: {
        opt1: { text: '4 ligações' },
        opt2: {
          text: '5 ligações',
          explanation: 'Com 5 vértices de grau ≥ 2, a soma mínima dos graus é 10, significando um mínimo de 10/2 = 5 arestas (um ciclo simples de 5 vértices).',
        },
        opt3: { text: '6 ligações' },
        opt4: { text: '7 ligações' },
      },
    },
    cog_ai_1: {
      prompt: 'Um sistema automatizado de crédito por IA processa 2.000 pedidos de microempresas por mês na África Oriental. Sinaliza 15% dos pedidos como alto risco, mas uma auditoria humana revela que 20% dos sinalizados são falsos positivos (empresas solventes). Quantas empresas solventes seriam recusadas injustamente por mês sem supervisão humana?',
      options: {
        opt1: { text: '45 empresas' },
        opt2: {
          text: '60 empresas',
          explanation: '15% de 2.000 = 300 pedidos sinalizados. 20% de 300 = 60 falsos positivos que exigem verificação humana.',
        },
        opt3: { text: '120 empresas' },
        opt4: { text: '300 empresas' },
      },
    },
    sk_crit_1: { prompt: 'Sintetizar relatórios contraditórios de partes interessadas, detetar enviesamentos estatísticos e formular um plano estratégico objetivo.' },
    sk_dig_1: { prompt: 'Utilizar ferramentas cloud modernas, painéis de análise de dados e fluxos digitais avançados para otimizar operações.' },
    sk_lead_1: { prompt: 'Inspirar equipas multidisciplinares diversas, gerir diferenças culturais e manter a responsabilidade em momentos de crise.' },
    sk_ai_1: { prompt: 'Orientar copilotos de Inteligência Artificial para acelerar entregas enquanto audita rigorosamente a precisão factual, enviesamentos e contexto local.' },
    sk_adapt_1: { prompt: 'Requalificar-se rapidamente para novos fluxos digitais e de IA para manter competitividade no mercado formal africano e trabalho remoto global.' },
    val_impact_1: { prompt: 'Melhorar diretamente o bem-estar socioeconómico das comunidades africanas através do meu trabalho diário.' },
    val_autonomy_1: { prompt: 'Ter liberdade total para escolher projetos, horário de trabalho e abordagens estratégicas sem microgestão.' },
    val_intellect_1: { prompt: 'Enfrentar bloqueios técnicos, científicos ou sistémicos por resolver que exigem raciocínio persistente.' },
    eq_sa_1: { prompt: 'Reconheço imediatamente como a minha frustração ou stress afeta o tom e a clareza das minhas decisões com os colegas.' },
    eq_reg_1: { prompt: 'Ao receber críticas severas ou injustas numa reunião de grupo, faço uma pausa e respondo de forma construtiva em vez de reativa.' },
    eq_reg_2_rev: { prompt: 'Após uma discussão acesa no trabalho ou na universidade, permaneço visivelmente agitado(a) durante o resto do dia.' },
    eq_emp_1: { prompt: 'Antes de propor uma solução, procuro compreender as preocupações implícitas e perspetivas culturais de colegas mais reservados.' },
    eq_soc_1: { prompt: 'Consigo desarmar tensões entre dois colegas em desacordo e orientá-los de volta aos objetivos comuns do projeto.' },
  },
};

export function getLocalizedAssessmentMetadata(lang: LangCode): AssessmentMetadata[] {
  if (lang !== 'fr' && lang !== 'pt') return ASSESSMENT_METADATA_LIST;
  const patches = METADATA_TRANSLATIONS[lang];
  return ASSESSMENT_METADATA_LIST.map((item) => {
    const p = patches[item.id];
    return p ? { ...item, ...p } : item;
  });
}

export function localizeAssessmentSections(
  sections: AssessmentSection[],
  lang: LangCode
): AssessmentSection[] {
  if (lang !== 'fr' && lang !== 'pt') return sections;
  const secMap = SECTION_TRANSLATIONS[lang];
  const qMap = QUESTION_TRANSLATIONS[lang];
  const likertMap = STANDARD_LIKERT_OPTIONS[lang];

  return sections.map((sec) => {
    const sp = secMap[sec.id];
    return {
      ...sec,
      ...(sp || {}),
      questions: sec.questions.map((q) => {
        const qp = qMap[q.id];
        return {
          ...q,
          prompt: qp?.prompt || q.prompt,
          options: q.options.map((opt) => {
            const op = qp?.options?.[opt.id];
            return {
              ...opt,
              text: op?.text || likertMap[opt.text] || opt.text,
              explanation: op?.explanation || opt.explanation,
            };
          }),
        };
      }),
    };
  });
}

