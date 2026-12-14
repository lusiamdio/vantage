/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Psychometric Career Intelligence Platform - Type Definitions
 */

export type UserRole = 'individual' | 'institution_admin' | 'government_analyst' | 'platform_superadmin';

export type AssessmentCategory = 
  | 'personality_big_five'
  | 'career_interests_riasec'
  | 'cognitive_aptitude'
  | 'workplace_skills'
  | 'career_values'
  | 'emotional_competencies';

export type QuestionFormat = 
  | 'likert_5'
  | 'likert_7'
  | 'multiple_choice'
  | 'scenario_judgement'
  | 'numerical_problem'
  | 'abstract_pattern'
  | 'ranking';

export interface QuestionOption {
  id: string;
  text: string;
  scoreValue?: number; // for Likert or weighted scoring
  dimensionKey?: string; // sub-dimension mapped
  isCorrect?: boolean; // for aptitude test items
  explanation?: string;
}

export interface AssessmentQuestion {
  id: string;
  sectionId: string;
  category: AssessmentCategory;
  dimension: string; // e.g., 'openness', 'investigative', 'numerical_reasoning'
  facet?: string; // e.g., 'intellectual_curiosity', 'deductive_logic'
  prompt: string;
  format: QuestionFormat;
  options: QuestionOption[];
  isReverseScored?: boolean;
  timeLimitSeconds?: number; // for timed cognitive tasks
  difficultyLevel?: 'easy' | 'moderate' | 'advanced';
  scenarioContext?: string;
  patternSvgData?: string; // for abstract/spatial reasoning tasks
  irtDiscriminationA?: number;
  irtDifficultyB?: number;
  difStatus?: string;
}

export interface AssessmentSection {
  id: string;
  title: string;
  category: AssessmentCategory;
  description: string;
  scientificFoundation: string; // e.g. "Costa & McCrae Five-Factor Model", "Holland Theory of Vocational Personalities"
  instructions: string;
  estimatedMinutes: number;
  isTimed: boolean;
  totalTimeSeconds?: number;
  questions: AssessmentQuestion[];
}

export interface AssessmentMetadata {
  id: string;
  version: string;
  title: string;
  category: AssessmentCategory;
  tagline: string;
  targetMinutes: number;
  totalQuestions: number;
  scientificModel: string;
  normReference: string;
  reliabilityAlpha: number; // Cronbach's alpha
  validityEvidence: string;
}

export interface CandidateResponse {
  questionId: string;
  category: AssessmentCategory;
  dimension: string;
  selectedOptionId: string;
  numericValue?: number;
  reactionTimeMs: number;
  timestamp: string;
}

export interface BigFiveScores {
  openness: { raw: number; sten: number; percentile: number; level: 'Low' | 'Moderate' | 'High' | 'Very High' };
  conscientiousness: { raw: number; sten: number; percentile: number; level: 'Low' | 'Moderate' | 'High' | 'Very High' };
  extraversion: { raw: number; sten: number; percentile: number; level: 'Low' | 'Moderate' | 'High' | 'Very High' };
  agreeableness: { raw: number; sten: number; percentile: number; level: 'Low' | 'Moderate' | 'High' | 'Very High' };
  emotionalStability: { raw: number; sten: number; percentile: number; level: 'Low' | 'Moderate' | 'High' | 'Very High' };
}

export interface RiasecScores {
  realistic: number;
  investigative: number;
  artistic: number;
  social: number;
  enterprising: number;
  conventional: number;
  primaryCode: string; // e.g. "I"
  secondaryCode: string; // e.g. "E"
  tertiaryCode: string; // e.g. "C"
  hollandCode: string; // e.g. "IEC"
  profileDescription: string;
}

export interface CognitiveSubScores {
  numerical: { score: number; maxScore: number; accuracyPct: number; speedIndex: number };
  verbal: { score: number; maxScore: number; accuracyPct: number; speedIndex: number };
  abstractPattern: { score: number; maxScore: number; accuracyPct: number; speedIndex: number };
  logicalDeduction: { score: number; maxScore: number; accuracyPct: number; speedIndex: number };
  overallPercentile: number;
  overallBand: 'Superior' | 'Above Average' | 'Average' | 'Developing';
}

export interface CareerValueItem {
  id: string;
  name: string;
  importance: number; // 0 to 100
  description: string;
}

export interface WorkplaceSkillScore {
  name: string;
  level: number; // 0 to 100
  readiness: 'Mastery' | 'Proficient' | 'Developing' | 'Gap Area';
}

export interface AssessmentValidityMetrics {
  consistencyScore: number; // 0-100%
  straightlineDetected: boolean;
  extremeResponseStyle: boolean;
  averageReactionTimeMs: number;
  status: 'valid' | 'caution' | 'invalid';
  notes: string;
}

export interface EducationalSuccessForecast {
  successProbability: number;
  optimalLearningCadence: string;
  academicGritIndex: number;
  projectedMasteryMonths: number;
  curriculumResonance: string;
  academicRetentionIndex: number;
}

export interface CareerSuccessForecast {
  fiveYearAscentProbability: number;
  longitudinalVelocity: string;
  cyclicalTimingPhase: string;
  harmonicAlignmentScore: number;
  expressionArchetype: string;
  pinnacleEarningResonance: string;
  coreGrowthCatalysts: string[];
  strategicRiskMitigations: string[];
}

export interface AiIndustrialAlignmentProfile {
  overallReadinessPct: number;
  augmentationLeveragePct: number;
  humanCentricMoatPct: number;
  adaptiveLearningAgilityPct: number;
  automationExposureRisk:
    | 'Low (Human-AI Multiplier)'
    | 'Moderate (Co-Pilot Upskilling Advisable)'
    | 'Elevated (Urgent AI Fluency Bridge)';
  alignmentBand:
    | 'AI-Native Strategist'
    | 'AI-Augmented Specialist'
    | 'Human-Centric Anchor'
    | 'Adaptive Transitioner';
  globalAfricaPositioning: string;
  humanInTheLoopAdvantage: string;
  strategicShiftAdvice: string[];
}

export interface HarmonicPredictiveProfile {
  inherentPotentialQuotient: number;
  harmonicBaseFrequency: number;
  triadicResonance: {
    inceptionMomentum: number;
    structuralFortitude: number;
    sovereignMastery: number;
  };
  cyclicalCadenceStage: string;
  expressionArchetype: string;
  educationalForecast: EducationalSuccessForecast;
  careerForecast: CareerSuccessForecast;
  aiIndustrialAlignment?: AiIndustrialAlignmentProfile;
}

export interface CareerMatchPredictiveForecast {
  educationalSuccessProbability: number;
  careerAscentProbability: number;
  harmonicResonanceScore: number;
  cyclicalTimingPhase: string;
  optimalLearningCadence: string;
  projectedMasteryMonths: number;
  expressionArchetype: string;
  growthCatalyst: string;
  aiAugmentationFitPct?: number;
  automationResiliencePct?: number;
  aiShiftOutlook?: string;
}

export interface EmotionalCompetencyScores {
  selfAwareness: number; // 0-100
  emotionRegulation: number; // 0-100
  empathy: number; // 0-100
  socialDeftness: number; // 0-100
  overallPct: number;
  band: 'Exemplary EQ' | 'Proficient EQ' | 'Developing EQ' | 'Foundational EQ';
}

export interface AssessmentResultRecord {
  id: string;
  userId: string;
  completedAt: string;
  assessmentVersion: string;
  normGroupId?: string;
  assessedCategories?: AssessmentCategory[];
  validity: AssessmentValidityMetrics;
  bigFive: BigFiveScores;
  riasec: RiasecScores;
  cognitive: CognitiveSubScores;
  careerValues: CareerValueItem[];
  skills: WorkplaceSkillScore[];
  emotionalCompetencies?: EmotionalCompetencyScores;
  harmonicForecast?: HarmonicPredictiveProfile;
  sha256Checksum?: string;
  integrityVerified?: boolean;
}

export interface CareerMatch {
  id: string;
  title: string;
  iscoCode: string;
  industry: string;
  overallMatchScore: number; // 0-100%
  riasecCode: string;
  riasecCongruencePct: number;
  personalityFitPct: number;
  cognitiveSuitabilityPct: number;
  skillsReadinessPct: number;
  demandTier: 'Exponential Growth' | 'High National Demand' | 'Stable Professional' | 'Transformational';
  salaryEstimates: {
    usd: string;
    zar: string;
    kes: string;
    ngn: string;
  };
  jobDescription: string;
  keyResponsibilities: string[];
  essentialSkills: string[];
  recommendedQualifications: string[];
  africanAcademicHubs: string[];
  globalCertifications: string[];
  psychometricEvidenceExplanation: string;
  growthPathway: string;
  transitionDifficulty: 'Entry / Direct' | 'Moderate Bridge Needed' | 'Specialized Degree Required';
  predictiveForecast?: CareerMatchPredictiveForecast;
}

export type PreferredCurrency = 'USD' | 'ZAR' | 'KES' | 'NGN';

export interface UserPlatformSettings {
  language: 'en' | 'fr' | 'sw' | 'pt' | 'ar';
  preferredCurrency: PreferredCurrency;
  defaultNormGroupId: string;
  emailAlerts: boolean;
  careerTelemetrics: boolean;
  researchAnonymization: boolean;
  showPredictiveForecasts: boolean;
  compactTables: boolean;
  erasureRequestedAt?: string | null;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  country: string;
  city: string;
  ageBand: '16-18 (Secondary)' | '19-24 (University/Grad)' | '25-34 (Early Career)' | '35+ (Experienced)';
  currentStatus: 'Secondary Student' | 'University Student' | 'Graduate' | 'Employed Professional' | 'Career Changer' | 'Entrepreneur';
  educationalBackground: string;
  targetIndustries: string[];
  preferredLanguages: string[];
  extractedSkills?: string[];
  organizationId?: string;
  consentAccepted: boolean;
  consentDate: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: '0-3 Months (Immediate Skills)' | '3-12 Months (Accreditation)' | '1-2 Years (Practical Mastery)' | '2-5 Years (Leadership & Impact)';
  title: string;
  description: string;
  category: 'Skill Acquisition' | 'Academic / Degree' | 'Certification' | 'Project / Internship' | 'Mentorship';
  completed: boolean;
  resourceLink?: string;
}

export interface InstitutionalCohortAnalytics {
  organizationName: string;
  organizationType: 'University' | 'Enterprise HR' | 'Vocational Academy' | 'Government Agency';
  totalCandidates: number;
  completionRate: number;
  averageCognitivePercentile: number;
  topHollandCodes: { code: string; count: number; label: string }[];
  skillsGapAnalysis: { skillName: string; marketDemand: number; cohortAverage: number; deficitPct: number }[];
  departmentBreakdowns: {
    department: string;
    candidateCount: number;
    dominantTrait: string;
    employabilityReadinessPct: number;
  }[];
}

export interface GovernmentWorkforceMetrics {
  countryName: string;
  activeLaborSurveys: number;
  totalYouthAssessed: number;
  regions: {
    regionName: string;
    assessedYouth: number;
    youthUnemploymentPct: number;
    stemInterestPct: number;
    topEmergingNeed: string;
    priorityIntervention: string;
  }[];
  criticalShortageOccupations: {
    title: string;
    sector: string;
    nationalDeficitPct: number;
    recommendedCurriculumReform: string;
  }[];
  youthCareerAspirationVsMarketDemand: {
    sector: string;
    youthInterestPct: number;
    marketOpeningsPct: number;
  }[];
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN GOVERNANCE & PLATFORM MANAGEMENT TYPES (1:1 with supabase/schema.sql)
// ─────────────────────────────────────────────────────────────────────────────

export type AdminWorkspaceTab =
  | 'overview'
  | 'users'
  | 'organizations'
  | 'psychometrics'
  | 'occupations'
  | 'campaigns'
  | 'government'
  | 'visa_treasury'
  | 'intake'
  | 'governance';

export type VisaEndpointGroup =
  | 'account_wallet'
  | 'visa_direct'
  | 'card_validation'
  | 'b2b_vpa_pop';

export interface VisaGatewayStatus {
  configured: boolean;
  baseUrl: string;
  authModes: {
    mtlsConfigured: boolean;
    basicAuthConfigured: boolean;
    xPayTokenConfigured: boolean;
  };
  missingEnvVars: string[];
  detectedEnvFlags?: {
    hasUserId: boolean;
    hasPassword: boolean;
    hasApiKey: boolean;
    hasSharedSecret: boolean;
    hasClientCertPem: boolean;
    hasClientKeyPem: boolean;
    detectedKeyNames: string[];
    containsUrlInsteadOfKey?: boolean;
  };
  keyRotation?: {
    activeSlot: 'primary' | 'secondary';
    effectiveSlot: 'primary' | 'secondary';
    activeFingerprint: string | null;
    secondaryConfigured: boolean;
    secondaryFingerprint: string | null;
    lastRotatedAt: string | null;
    rotationCount: number;
  };
  supportedEndpoints: Array<{
    id: string;
    group: VisaEndpointGroup;
    method: 'GET' | 'POST';
    upstreamPath: string;
    proxyPath: string;
    description: string;
  }>;
  recentLogs: VisaTransactionAuditRecord[];
}

export interface VisaTransactionAuditRecord {
  id: string;
  group: VisaEndpointGroup;
  operationId: string;
  method: string;
  upstreamPath: string;
  actorEmail: string;
  actorRole: string;
  status: 'SUCCESS' | 'UPSTREAM_ERROR' | 'UNCONFIGURED';
  httpStatus: number;
  correlationId: string;
  maskedSummary: string;
  createdAt: string;
}

export type OrganizationType = 'University' | 'Enterprise HR' | 'Vocational Academy' | 'Government Agency';
export type CampaignStatus = 'Draft' | 'Active' | 'Paused' | 'Completed' | 'Archived';

export interface AdminUserRecord {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  country: string;
  city: string;
  ageBand: string;
  currentStatus: string;
  educationalBackground: string;
  organizationId?: string | null;
  organizationName?: string;
  consentAccepted: boolean;
  consentDate: string;
  createdAt: string;
  accountStatus: 'active' | 'suspended' | 'erased';
}

export interface OrganizationRecord {
  id: string;
  name: string;
  type: OrganizationType;
  slug: string;
  domain: string;
  country: string;
  city: string;
  verified: boolean;
  licenseTier: string;
  maxCohortSeats: number;
  activeCohortSeats: number;
  createdAt: string;
}

export interface OrgMemberRecord {
  id: string;
  organizationId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  roleInOrg: 'owner' | 'admin' | 'evaluator' | 'member';
  createdAt: string;
}

export interface EnterpriseCampaignRecord {
  id: string;
  organizationId?: string;
  organizationName?: string;
  createdBy?: string;
  name: string;
  targetRole: string;
  candidatesInvited: number;
  completed: number;
  completionRate: number;
  deadline: string;
  status: CampaignStatus | string;
  cutOffSten: number;
}

export interface CampaignInvitationRecord {
  id: string;
  campaignId: string;
  organizationId?: string;
  candidateEmail: string;
  candidateName?: string;
  token: string;
  status: 'pending' | 'started' | 'completed' | 'expired';
  invitedAt: string;
  completedAt?: string;
}

export interface CommercialIntakeRecord {
  id: string;
  type: 'b2b_rfp' | 'b2g_consultation' | 'b2b_invoice' | 'erasure_request';
  referenceId: string;
  title: string;
  contactName: string;
  contactEmail: string;
  organizationName: string;
  country?: string;
  volumeOrTier?: string;
  amount?: number;
  currency?: string;
  paymentMethod?: string;
  paymentStatus?: 'pending' | 'settled' | 'verified';
  status: 'new' | 'in_review' | 'resolved';
  userId?: string;
  notes?: string;
  createdAt: string;
}

export interface DifCalibrationAuditRecord {
  id: string;
  itemId: string;
  focalGroup: string;
  referenceGroup: string;
  mantelHaenszelChiSq: number;
  deltaDifMetric: number;
  classification: string;
  invarianceConfirmed: boolean;
  auditorName?: string;
  auditTimestamp: string;
  notes: string;
}

export interface SecurityAuditLogRecord {
  id: string;
  userId?: string | null;
  actor: string;
  eventType: string;
  targetEntity: string;
  recordDigest?: string;
  statutoryBasis: string;
  status: string;
  createdAt: string;
}

export interface AssessmentSessionSummary {
  id: string;
  userId: string;
  candidateName: string;
  organizationId?: string;
  campaignId?: string;
  hollandCode: string;
  cognitivePercentile: number;
  consistencyScore: number;
  validityStatus: 'valid' | 'caution' | 'invalid';
  sha256Checksum: string;
  completedAt: string;
}

export type InterviewFocusMode = 'balanced' | 'technical_ai' | 'behavioral_leadership';
export type InterviewDifficultyTier = 'entry_graduate' | 'mid_specialist' | 'senior_lead';
export type InterviewCompetencyCategory =
  | 'Behavioral (STAR)'
  | 'Technical & Domain'
  | 'AI-Augmented Workflow'
  | 'Situational & EQ'
  | 'Role Motivation';

export interface InterviewQuestion {
  id: string;
  order: number;
  competencyCategory: InterviewCompetencyCategory;
  prompt: string;
  interviewerIntent: string;
  targetPsychometricTrait: string;
  recommendedFramework: 'STAR' | 'CARL' | 'System Breakdown' | 'Metric-First';
  suggestedDurationSec: number;
  keyRubricSignals: string[];
}

export interface InterviewAnswerEvaluation {
  questionId: string;
  answerText: string;
  responseDurationSec?: number;
  overallScore: number;
  readinessBand: 'Executive Ready' | 'Strong Contender' | 'Developing' | 'Needs Restructuring';
  starAlignment: {
    situation: number;
    task: number;
    action: number;
    result: number;
  };
  psychometricAlignmentNote: string;
  strengths: string[];
  refinements: string[];
  calibratedSampleAnswer: string;
  followUpProbe: string;
  evaluatedAt: string;
}

export interface InterviewPanelDebrief {
  overallReadinessScore: number;
  hiringVerdict: 'Strong Hire Signal' | 'Conditional Hire Signal' | 'Coaching Required';
  executiveSummary: string;
  topPsychometricEdges: string[];
  criticalGapRisks: string[];
  sevenDayDrillPlan: Array<{
    dayRange: string;
    focusArea: string;
    drillAction: string;
  }>;
  generatedAt: string;
}

export interface MockInterviewSession {
  id: string;
  userId: string;
  careerId: string;
  careerTitle: string;
  iscoCode?: string;
  industry?: string;
  focusMode: InterviewFocusMode;
  difficulty: InterviewDifficultyTier;
  language: 'en' | 'fr' | 'pt';
  calibratedFromAssessment: boolean;
  assessmentResultId?: string | null;
  psychometricSnapshot: {
    hollandCode: string;
    cognitivePercentile: number;
    dominantTrait: string;
    emotionalPct?: number;
    aiReadinessPct?: number;
  };
  sessionBrief: string;
  traitCoachingFocus: string[];
  questions: InterviewQuestion[];
  answers: Record<string, InterviewAnswerEvaluation>;
  debrief?: InterviewPanelDebrief | null;
  averageScore?: number | null;
  createdAt: string;
  updatedAt: string;
}

