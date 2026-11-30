/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Institutional Analytics & Enterprise Cohort Benchmarks
 * Initialized empty — populated strictly from verified real cohort completions and active tenant campaigns.
 */

import { InstitutionalCohortAnalytics, EnterpriseCampaignRecord } from '../types';

export const SAMPLE_INSTITUTIONAL_ANALYTICS: InstitutionalCohortAnalytics = {
  organizationName: '',
  organizationType: 'University',
  totalCandidates: 0,
  completionRate: 0,
  averageCognitivePercentile: 0,
  topHollandCodes: [],
  skillsGapAnalysis: [],
  departmentBreakdowns: [],
};

export const SAMPLE_ENTERPRISE_CAMPAIGNS: EnterpriseCampaignRecord[] = [];
