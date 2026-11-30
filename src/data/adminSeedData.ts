/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Admin Governance & Multi-Role Registry
 * Initialized completely empty — populated strictly by real registered users, institutions, and live assessments.
 */

import {
  AdminUserRecord,
  OrganizationRecord,
  OrgMemberRecord,
  DifCalibrationAuditRecord,
  SecurityAuditLogRecord,
  AssessmentSessionSummary,
} from '../types';

export const SEED_ORGANIZATIONS: OrganizationRecord[] = [];

export const SEED_ADMIN_USERS: AdminUserRecord[] = [];

export const SEED_ORG_MEMBERS: OrgMemberRecord[] = [];

export const SEED_ASSESSMENT_SESSIONS: AssessmentSessionSummary[] = [];

export const SEED_DIF_AUDITS: DifCalibrationAuditRecord[] = [];

export const SEED_SECURITY_LOGS: SecurityAuditLogRecord[] = [];
