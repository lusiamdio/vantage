/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Client API Bridge for the AI-Powered Psychometric Mock Interview Studio
 */

import {
  InterviewAnswerEvaluation,
  InterviewDifficultyTier,
  InterviewFocusMode,
  InterviewPanelDebrief,
  MockInterviewSession,
} from '../types';
import { getAuthRequestHeaders } from './supabase';

export async function fetchMockInterviewSessions(): Promise<MockInterviewSession[]> {
  const res = await fetch('/api/ai/mock-interview/sessions', {
    method: 'GET',
    headers: getAuthRequestHeaders(),
    credentials: 'include',
  });
  if (res.status === 401) {
    return [];
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || `Failed to load interview history (HTTP ${res.status}).`);
  }
  return Array.isArray(payload?.sessions) ? payload.sessions : [];
}

export async function startMockInterviewSession(params: {
  careerId?: string;
  careerTitle: string;
  focusMode: InterviewFocusMode;
  difficulty: InterviewDifficultyTier;
  language: 'en' | 'fr' | 'pt';
  resultId?: string;
}): Promise<MockInterviewSession> {
  const res = await fetch('/api/ai/mock-interview/start', {
    method: 'POST',
    headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const payload = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new Error('Please sign in to launch an AI mock interview session.');
  }
  if (!res.ok) {
    throw new Error(payload?.error || `Failed to start mock interview session (HTTP ${res.status}).`);
  }
  return payload.session;
}

export async function evaluateMockInterviewAnswer(params: {
  sessionId: string;
  questionId: string;
  answerText: string;
  responseDurationSec?: number;
  language?: 'en' | 'fr' | 'pt';
}): Promise<{ evaluation: InterviewAnswerEvaluation; session: MockInterviewSession }> {
  const res = await fetch('/api/ai/mock-interview/evaluate', {
    method: 'POST',
    headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const payload = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new Error('Please sign in to evaluate your interview response.');
  }
  if (!res.ok) {
    throw new Error(payload?.error || `Failed to evaluate interview response (HTTP ${res.status}).`);
  }
  return {
    evaluation: payload.evaluation,
    session: payload.session,
  };
}

export async function generateMockInterviewDebrief(params: {
  sessionId: string;
  language?: 'en' | 'fr' | 'pt';
}): Promise<{ debrief: InterviewPanelDebrief; session: MockInterviewSession }> {
  const res = await fetch('/api/ai/mock-interview/debrief', {
    method: 'POST',
    headers: getAuthRequestHeaders({ 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const payload = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new Error('Please sign in to generate a hiring panel debrief.');
  }
  if (!res.ok) {
    throw new Error(payload?.error || `Failed to generate panel debrief (HTTP ${res.status}).`);
  }
  return {
    debrief: payload.debrief,
    session: payload.session,
  };
}
