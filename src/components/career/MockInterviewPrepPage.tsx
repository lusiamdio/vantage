/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage AI-Powered Psychometric Mock Interview Preparation Studio
 * Tailors structured behavioral, technical, and AI-workflow interview simulations
 * directly to the candidate's matched top careers and measured psychometric profile.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AssessmentResultRecord,
  CareerMatch,
  InterviewDifficultyTier,
  InterviewFocusMode,
  MockInterviewSession,
  UserPlatformSettings,
  UserProfile,
} from '../../types';
import { OCCUPATIONAL_DATABASE } from '../../data/occupations';
import { useI18n } from '../../services/i18nContext';
import {
  evaluateMockInterviewAnswer,
  fetchMockInterviewSessions,
  generateMockInterviewDebrief,
  startMockInterviewSession,
} from '../../services/mockInterview';

interface MockInterviewPrepPageProps {
  careers: CareerMatch[];
  initialCareer?: CareerMatch | null;
  results: AssessmentResultRecord | null;
  userProfile: UserProfile | null;
  settings: UserPlatformSettings;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onStartAssessment: () => void;
  onBrowseCareers: () => void;
}

function formatTimer(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const MockInterviewPrepPage: React.FC<MockInterviewPrepPageProps> = ({
  careers,
  initialCareer,
  results,
  userProfile,
  settings,
  onOpenAuth,
  onStartAssessment,
  onBrowseCareers,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const effectiveLang: 'en' | 'fr' | 'pt' =
    settings.language === 'fr' || ctxLanguage === 'fr'
      ? 'fr'
      : settings.language === 'pt' || ctxLanguage === 'pt'
        ? 'pt'
        : 'en';

  const careerOptions = useMemo(() => {
    if (careers.length > 0) return careers;
    return OCCUPATIONAL_DATABASE.slice(0, 12).map((o) => ({
      ...o,
      overallMatchScore: 0,
      riasecCongruencePct: 0,
      personalityFitPct: 0,
      cognitiveSuitabilityPct: 0,
      skillsReadinessPct: 0,
    })) as CareerMatch[];
  }, [careers]);

  const [selectedCareerId, setSelectedCareerId] = useState<string>(
    initialCareer?.id || careerOptions[0]?.id || ''
  );
  const [focusMode, setFocusMode] = useState<InterviewFocusMode>('balanced');
  const [difficulty, setDifficulty] = useState<InterviewDifficultyTier>(() => {
    const status = userProfile?.currentStatus || '';
    if (status === 'Employed Professional' || status === 'Entrepreneur') return 'mid_specialist';
    return 'entry_graduate';
  });

  const [sessions, setSessions] = useState<MockInterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<MockInterviewSession | null>(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);
  const [viewStage, setViewStage] = useState<'questions' | 'debrief'>('questions');

  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [showIntentRubric, setShowIntentRubric] = useState<boolean>(false);
  const [showSampleUpgrade, setShowSampleUpgrade] = useState<boolean>(false);

  const [timerSec, setTimerSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [startingSession, setStartingSession] = useState<boolean>(false);
  const [evaluatingAnswer, setEvaluatingAnswer] = useState<boolean>(false);
  const [generatingDebrief, setGeneratingDebrief] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialCareer?.id) {
      setSelectedCareerId(initialCareer.id);
    } else if (!selectedCareerId && careerOptions[0]?.id) {
      setSelectedCareerId(careerOptions[0].id);
    }
  }, [initialCareer?.id, careerOptions, selectedCareerId]);

  useEffect(() => {
    if (!userProfile) {
      setSessions([]);
      setActiveSession(null);
      return;
    }
    let cancelled = false;
    setLoadingHistory(true);
    fetchMockInterviewSessions()
      .then((list) => {
        if (cancelled) return;
        setSessions(list);
        if (list.length > 0 && !activeSession) {
          const matching =
            (initialCareer?.id && list.find((s) => s.careerId === initialCareer.id)) || list[0];
          setActiveSession(matching);
          const seededDrafts: Record<string, string> = {};
          for (const [qId, ev] of Object.entries(matching.answers || {})) {
            if (ev?.answerText) seededDrafts[qId] = ev.answerText;
          }
          setDraftAnswers(seededDrafts);
        }
      })
      .catch(() => {
        // Ignore history load noise
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile?.id]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const selectedCareer = useMemo(
    () => careerOptions.find((c) => c.id === selectedCareerId) || careerOptions[0] || null,
    [careerOptions, selectedCareerId]
  );

  const activeQuestion = activeSession?.questions?.[activeQuestionIdx] || null;
  const activeEvaluation =
    activeSession && activeQuestion ? activeSession.answers?.[activeQuestion.id] || null : null;
  const currentDraft = activeQuestion ? draftAnswers[activeQuestion.id] || '' : '';
  const answeredCount = activeSession
    ? activeSession.questions.filter((q) => Boolean(activeSession.answers?.[q.id])).length
    : 0;

  const dominantBigFive = useMemo(() => {
    if (!results?.bigFive) return null;
    const entries = [
      { label: tr('Openness', 'Ouverture', 'Abertura'), sten: results.bigFive.openness.sten },
      { label: tr('Conscientiousness', 'Conscience', 'Conscienciosidade'), sten: results.bigFive.conscientiousness.sten },
      { label: tr('Extraversion', 'Extraversion', 'Extroversão'), sten: results.bigFive.extraversion.sten },
      { label: tr('Agreeableness', 'Agréabilité', 'Amabilidade'), sten: results.bigFive.agreeableness.sten },
      { label: tr('Emotional Stability', 'Stabilité émotionnelle', 'Estabilidade Emocional'), sten: results.bigFive.emotionalStability.sten },
    ].sort((a, b) => b.sten - a.sten);
    return entries[0];
  }, [results, tr]);

  const handleSelectQuestion = (idx: number) => {
    setActiveQuestionIdx(idx);
    setViewStage('questions');
    setShowIntentRubric(false);
    setShowSampleUpgrade(false);
    setTimerRunning(false);
    setTimerSec(0);
    setErrorMessage(null);
  };

  const handleStartSession = async () => {
    if (!selectedCareer) return;
    setStartingSession(true);
    setErrorMessage(null);
    setTimerRunning(false);
    setTimerSec(0);
    try {
      const created = await startMockInterviewSession({
        careerId: selectedCareer.id,
        careerTitle: selectedCareer.title,
        focusMode,
        difficulty,
        language: effectiveLang,
        resultId: results?.id,
      });
      setActiveSession(created);
      setSessions((prev) => [created, ...prev.filter((s) => s.id !== created.id)].slice(0, 20));
      setActiveQuestionIdx(0);
      setViewStage('questions');
      setDraftAnswers({});
      setShowIntentRubric(false);
      setShowSampleUpgrade(false);
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          tr(
            'Unable to start AI mock interview session right now.',
            'Impossible de démarrer la session d’entretien simulé pour le moment.',
            'Não foi possível iniciar a sessão de entrevista simulada neste momento.'
          )
      );
    } finally {
      setStartingSession(false);
    }
  };

  const handleEvaluateResponse = async () => {
    if (!activeSession || !activeQuestion) return;
    const trimmed = currentDraft.trim();
    if (trimmed.length < 20) {
      setErrorMessage(
        tr(
          'Write at least 20 characters so the interview panelist can evaluate specific actions and outcomes.',
          'Rédigez au moins 20 caractères pour permettre au jury d’évaluer vos actions et résultats.',
          'Escreva pelo menos 20 caracteres para que o painel avalie ações e resultados concretos.'
        )
      );
      return;
    }

    setEvaluatingAnswer(true);
    setTimerRunning(false);
    setErrorMessage(null);
    try {
      const { session: updatedSession } = await evaluateMockInterviewAnswer({
        sessionId: activeSession.id,
        questionId: activeQuestion.id,
        answerText: trimmed,
        responseDurationSec: timerSec > 0 ? timerSec : undefined,
        language: effectiveLang,
      });
      setActiveSession(updatedSession);
      setSessions((prev) =>
        [updatedSession, ...prev.filter((s) => s.id !== updatedSession.id)].slice(0, 20)
      );
      setShowSampleUpgrade(false);
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          tr(
            'Failed to evaluate your response. Please try again.',
            'Échec de l’évaluation de votre réponse. Veuillez réessayer.',
            'Falha ao avaliar a sua resposta. Tente novamente.'
          )
      );
    } finally {
      setEvaluatingAnswer(false);
    }
  };

  const handleGenerateDebrief = async () => {
    if (!activeSession) return;
    setGeneratingDebrief(true);
    setErrorMessage(null);
    try {
      const { session: updatedSession } = await generateMockInterviewDebrief({
        sessionId: activeSession.id,
        language: effectiveLang,
      });
      setActiveSession(updatedSession);
      setSessions((prev) =>
        [updatedSession, ...prev.filter((s) => s.id !== updatedSession.id)].slice(0, 20)
      );
      setViewStage('debrief');
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          tr(
            'Failed to synthesize the panel debrief.',
            'Échec de la synthèse du jury d’entretien.',
            'Falha ao gerar o relatório final do painel.'
          )
      );
    } finally {
      setGeneratingDebrief(false);
    }
  };

  const handleInsertStarTemplate = () => {
    if (!activeQuestion) return;
    const template =
      activeQuestion.recommendedFramework === 'System Breakdown'
        ? 'Problem & Constraints:\nArchitecture / Trade-offs:\nExecution & Verification:\nMeasurable Outcome:'
        : 'Situation:\nTask:\nAction:\nResult:';
    setDraftAnswers((prev) => ({
      ...prev,
      [activeQuestion.id]: prev[activeQuestion.id]?.trim()
        ? `${prev[activeQuestion.id].trim()}\n\n${template}`
        : template,
    }));
  };

  const handleLoadPastSession = (past: MockInterviewSession) => {
    setActiveSession(past);
    setSelectedCareerId(past.careerId);
    setActiveQuestionIdx(0);
    setViewStage(past.debrief ? 'debrief' : 'questions');
    setShowIntentRubric(false);
    setShowSampleUpgrade(false);
    setTimerRunning(false);
    setTimerSec(0);
    setErrorMessage(null);
    const loadedDrafts: Record<string, string> = {};
    for (const [qId, ev] of Object.entries(past.answers || {})) {
      if (ev?.answerText) loadedDrafts[qId] = ev.answerText;
    }
    setDraftAnswers(loadedDrafts);
  };

  if (!userProfile) {
    return (
      <div className="w-full px-6 sm:px-10 lg:px-16 py-16 flex items-center justify-center">
        <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono text-[#2DD4BF]">
              <span>{tr('Career Preparation Studio', 'Studio de Préparation', 'Estúdio de Preparação')}</span>
              <span aria-hidden="true">·</span>
              <span>{tr('Psychometric Calibration', 'Calibrage Psychométrique', 'Calibração Psicométrica')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              {tr(
                'AI Mock Interview Studio Tailored to Your Profile',
                'Studio d’Entretien Simulé IA Adapté à Votre Profil',
                'Estúdio de Entrevista Simulada com IA Adaptado ao Seu Perfil'
              )}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {tr(
                'Sign in to practice realistic behavioral, technical, and AI-workflow interviews calibrated directly to your matched ISCO-08 careers, Holland RIASEC code, and Big Five strengths.',
                'Connectez-vous pour pratiquer des entretiens comportementaux, techniques et IA calibrés sur vos métiers CITP-08 recommandés, votre code RIASEC et vos forces Big Five.',
                'Inicie sessão para praticar entrevistas comportamentais, técnicas e de fluxo IA calibradas para as suas carreiras CIUO-08, código RIASEC e pontos fortes Big Five.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="px-5 py-2.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('Sign In to Start Practicing', 'Se connecter pour pratiquer', 'Entrar para Praticar')}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-5 py-2.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('Create Free Account', 'Créer un compte gratuit', 'Criar Conta Gratuita')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-10 space-y-8 bg-[#0B1026] text-left">
      {/* Studio Header & Configuration Deck */}
      <section className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono text-[#2DD4BF]">
                {tr('Interview Readiness Workbench', 'Atelier de Préparation aux Entretiens', 'Oficina de Preparação de Entrevistas')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {results
                  ? tr(
                      `Calibrated to Holland ${results.riasec.hollandCode}`,
                      `Calibré sur Holland ${results.riasec.hollandCode}`,
                      `Calibrado para Holland ${results.riasec.hollandCode}`
                    )
                  : tr('Career-Targeted Mode', 'Mode ciblé métier', 'Modo Direcionado à Carreira')}
              </span>
              {dominantBigFive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {dominantBigFive.label} ({dominantBigFive.sten}/10)
                  </span>
                </>
              )}
              {results?.cognitive?.overallPercentile !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {results.cognitive.overallPercentile}th {tr('Cognitive %ile', 'centile cognitif', 'percentil cognitivo')}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              {tr(
                'AI-Powered Psychometric Mock Interview Studio',
                'Studio d’Entretien Simulé IA Psychométrique',
                'Estúdio de Entrevista Simulada Psicométrica com IA'
              )}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {tr(
                'Generate structured hiring-panel simulations calibrated to your top matched occupations, answer under realistic timing, and receive rubric-graded coaching tied to your psychometric profile.',
                'Générez des simulations d’entretien calibrées sur vos métiers recommandés, répondez en conditions réelles chronométrées et recevez un coaching fondé sur votre profil psychométrique.',
                'Gere simulações de painel de seleção calibradas para as suas melhores carreiras, responda com temporização real e receba avaliação baseada no seu perfil psicométrico.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!results && (
              <button
                type="button"
                onClick={onStartAssessment}
                className="px-4 py-2 text-xs font-semibold text-[#F5B544] bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl transition-colors whitespace-nowrap"
              >
                {tr('Complete Psychometric Battery', 'Compléter la batterie psychométrique', 'Concluir Bateria Psicométrica')}
              </button>
            )}
            <button
              type="button"
              onClick={onBrowseCareers}
              className="px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {tr('View Career Matches', 'Voir les métiers compatibles', 'Ver Carreiras Compatíveis')}
            </button>
          </div>
        </div>

        {/* Simulation Setup Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4 border-t border-slate-800/80 items-end">
          <div className="lg:col-span-5 space-y-1.5">
            <label htmlFor="interview-career-select" className="block text-xs font-medium text-slate-300">
              {tr('Target Matched Career', 'Métier cible recommandé', 'Carreira-Alvo Recomendada')}
            </label>
            <select
              id="interview-career-select"
              value={selectedCareerId}
              onChange={(e) => setSelectedCareerId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#0B1026] border border-slate-800 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            >
              {careerOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.overallMatchScore > 0
                    ? `${c.title} — ${c.overallMatchScore}% ${tr('Match', 'Compatibilité', 'Ajuste')} · ISCO ${c.iscoCode}`
                    : `${c.title} · ISCO ${c.iscoCode} (${c.industry})`}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <span className="block text-xs font-medium text-slate-300">
              {tr('Interview Focus', 'Axe d’entretien', 'Foco da Entrevista')}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B1026] border border-slate-800 rounded-xl text-[11px]">
              {(
                [
                  { id: 'balanced', label: tr('Balanced', 'Équilibré', 'Equilibrado') },
                  { id: 'technical_ai', label: tr('Tech & AI', 'Tech & IA', 'Técnica & IA') },
                  { id: 'behavioral_leadership', label: tr('Behavioral', 'Comport.', 'Comportam.') },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setFocusMode(mode.id)}
                  className={`py-2 px-2 rounded-lg font-medium transition-colors whitespace-nowrap truncate ${
                    focusMode === mode.id
                      ? 'bg-slate-800 text-[#2DD4BF] font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-1.5">
            <span className="block text-xs font-medium text-slate-300">
              {tr('Seniority Level', 'Niveau visé', 'Senioridade')}
            </span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as InterviewDifficultyTier)}
              aria-label={tr('Seniority Level', 'Niveau visé', 'Senioridade')}
              className="w-full px-3 py-2.5 bg-[#0B1026] border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
            >
              <option value="entry_graduate">{tr('Graduate / Entry', 'Junior / Diplômé', 'Júnior / Recém-formado')}</option>
              <option value="mid_specialist">{tr('Mid-Level', 'Confirmé', 'Intermédio')}</option>
              <option value="senior_lead">{tr('Senior / Lead', 'Senior / Lead', 'Sénior / Líder')}</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={handleStartSession}
              disabled={startingSession || !selectedCareer}
              className="w-full px-4 py-2.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
            >
              {startingSession
                ? tr('Generating Panel...', 'Préparation...', 'A gerar painel...')
                : activeSession
                  ? tr('New Simulation', 'Nouvelle simulation', 'Nova Simulação')
                  : tr('Generate Session', 'Générer la session', 'Gerar Sessão')}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/30 text-xs text-rose-200 flex items-center justify-between gap-3"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-300 hover:text-white font-semibold shrink-0"
            >
              {tr('Dismiss', 'Fermer', 'Fechar')}
            </button>
          </div>
        )}
      </section>

      {/* Main Two-Zone Simulation Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone (Primary Interactive Stage - 8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {!activeSession ? (
            <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-8 sm:p-10 space-y-5">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-white">
                  {tr(
                    'Ready for Tailored Interview Coaching',
                    'Prêt pour un coaching d’entretien personnalisé',
                    'Pronto para Treino de Entrevista Personalizado'
                  )}
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  {selectedCareer
                    ? tr(
                        `Click "Generate Session" above to build a 5-question interview tailored to ${selectedCareer.title} (${selectedCareer.industry}). Every question and rubric adapts to your psychometric strengths.`,
                        `Cliquez sur « Générer la session » ci-dessus pour créer un entretien en 5 questions adapté au métier de ${selectedCareer.title} (${selectedCareer.industry}).`,
                        `Clique em "Gerar Sessão" acima para criar uma entrevista de 5 perguntas adaptada a ${selectedCareer.title} (${selectedCareer.industry}).`
                      )
                    : tr(
                        'Select a target career above to generate your tailored mock interview simulation.',
                        'Sélectionnez un métier cible ci-dessus pour générer votre simulation d’entretien.',
                        'Selecione uma carreira-alvo acima para gerar a sua simulação de entrevista.'
                      )}
                </p>
              </div>

              {selectedCareer && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800/80 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-400 block">
                      {tr('Selected Occupation', 'Métier sélectionné', 'Ocupação Selecionada')}
                    </span>
                    <span className="font-semibold text-white block">{selectedCareer.title}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 block">
                      {tr('Core Assessed Dimensions', 'Dimensions évaluées', 'Dimensões Avaliadas')}
                    </span>
                    <span className="text-slate-200 block">
                      {tr('STAR · Domain · AI Workflow · EQ', 'STAR · Métier · Flux IA · QE', 'STAR · Domínio · Fluxo IA · QE')}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-400 block">
                      {tr('Core Skills in Focus', 'Compétences clés', 'Competências em Foco')}
                    </span>
                    <span className="text-[#2DD4BF] block">
                      {(selectedCareer.essentialSkills || []).slice(0, 2).join(', ') || selectedCareer.industry}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Session Progress Bar & Stage Switcher */}
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-[#2DD4BF] font-semibold">{activeSession.careerTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {answeredCount}/{activeSession.questions.length} {tr('Evaluated', 'Évaluées', 'Avaliadas')}
                      </span>
                      {activeSession.averageScore !== null && activeSession.averageScore !== undefined && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-bold text-white tabular-nums">
                            {tr('Avg Score:', 'Score moyen :', 'Média:')} {activeSession.averageScore}/100
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{activeSession.sessionBrief}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {activeSession.debrief && (
                      <button
                        type="button"
                        onClick={() => setViewStage(viewStage === 'debrief' ? 'questions' : 'debrief')}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                          viewStage === 'debrief'
                            ? 'bg-slate-800 text-white'
                            : 'bg-[#F5B544] text-[#0B1026]'
                        }`}
                      >
                        {viewStage === 'debrief'
                          ? tr('Back to Questions', 'Retour aux questions', 'Voltar às Perguntas')
                          : tr('View Panel Debrief', 'Voir le bilan du jury', 'Ver Relatório do Painel')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleGenerateDebrief}
                      disabled={generatingDebrief || answeredCount === 0}
                      className="px-4 py-2 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap"
                    >
                      {generatingDebrief
                        ? tr('Synthesizing...', 'Synthèse...', 'A sintetizar...')
                        : tr('Generate Panel Debrief', 'Générer le bilan jury', 'Gerar Relatório Final')}
                    </button>
                  </div>
                </div>

                {/* Question Stepper */}
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {activeSession.questions.map((q, idx) => {
                    const ev = activeSession.answers?.[q.id];
                    const isSelected = viewStage === 'questions' && idx === activeQuestionIdx;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => handleSelectQuestion(idx)}
                        className={`px-3 py-2.5 rounded-xl text-left transition-colors border ${
                          isSelected
                            ? 'bg-slate-800 border-[#2DD4BF] text-white'
                            : ev
                              ? 'bg-[#0B1026]/80 border-emerald-500/30 text-slate-200 hover:bg-slate-800/70'
                              : 'bg-[#0B1026]/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                          <span>0{idx + 1}</span>
                          <span>{ev ? `✓ ${ev.overallScore}` : `${q.suggestedDurationSec}s`}</span>
                        </div>
                        <span className="block text-[11px] font-medium truncate mt-0.5">
                          {q.competencyCategory}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active View Stage: Panel Debrief OR Question Practice */}
              {viewStage === 'debrief' && activeSession.debrief ? (
                <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
                    <div>
                      <span className="text-xs font-mono text-[#2DD4BF] block">
                        {tr('Executive Hiring Committee Verdict', 'Verdict du Comité de Recrutement', 'Veredicto do Comité de Contratação')}
                      </span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
                        {activeSession.debrief.hiringVerdict}
                      </h2>
                    </div>
                    <div className="bg-[#0B1026] border border-slate-800 px-5 py-3 rounded-xl text-right shrink-0">
                      <span className="text-2xl font-bold text-[#2DD4BF] font-mono tabular-nums">
                        {activeSession.debrief.overallReadinessScore}/100
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {tr('Panel Readiness Index', 'Indice de Préparation Jury', 'Índice de Prontidão')}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeSession.debrief.executiveSummary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                        {tr('Psychometric Competitive Edges', 'Atouts Compétitifs Psychométriques', 'Vantagens Psicométricas')}
                      </h3>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                        {activeSession.debrief.topPsychometricEdges.map((edge, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="font-mono text-[#2DD4BF] font-bold">0{i + 1}.</span>
                            <span>{edge}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold text-[#F5B544] uppercase tracking-wider">
                        {tr('Priority Calibration Risks', 'Risques de Calibrage Prioritaires', 'Riscos Prioritários')}
                      </h3>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                        {activeSession.debrief.criticalGapRisks.map((risk, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="font-mono text-[#F5B544] font-bold">0{i + 1}.</span>
                            <span>{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-slate-800/80 space-y-3">
                    <h3 className="text-sm font-bold text-white">
                      {tr('7-Day Targeted Interview Drill Plan', 'Plan d’Entraînement Ciblé sur 7 Jours', 'Plano de Treino Direcionado de 7 Dias')}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {activeSession.debrief.sevenDayDrillPlan.map((step, i) => (
                        <div key={i} className="p-4 bg-[#0B1026] border border-slate-800/80 rounded-xl space-y-1.5">
                          <span className="text-[11px] font-mono text-[#2DD4BF] block">
                            {step.dayRange}
                          </span>
                          <h4 className="text-xs font-bold text-white">{step.focusArea}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed">{step.drillAction}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : activeQuestion ? (
                <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 sm:p-8 space-y-6">
                  {/* Question Header Metadata (Zero-Pill) */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-[#2DD4BF] font-semibold tabular-nums">
                        {tr('Question', 'Question', 'Pergunta')} 0{activeQuestion.order} / 0{activeSession.questions.length}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeQuestion.competencyCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {tr('Framework:', 'Méthode :', 'Estrutura:')} {activeQuestion.recommendedFramework}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeQuestion.targetPsychometricTrait}</span>
                    </div>

                    {/* Practice Timer */}
                    <div className="flex items-center gap-2 bg-[#0B1026] border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          timerSec > activeQuestion.suggestedDurationSec ? 'text-[#F5B544]' : 'text-white'
                        }`}
                      >
                        {formatTimer(timerSec)} / {formatTimer(activeQuestion.suggestedDurationSec)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="px-2 py-1 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
                      >
                        {timerRunning ? tr('Pause', 'Pause', 'Pausa') : tr('Start Timer', 'Chrono', 'Iniciar')}
                      </button>
                      {timerSec > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTimerRunning(false);
                            setTimerSec(0);
                          }}
                          className="px-2 py-1 text-[11px] text-slate-400 hover:text-white rounded-lg transition-colors"
                        >
                          {tr('Reset', 'RAZ', 'Repor')}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Interviewer Prompt */}
                  <div className="space-y-3">
                    <h2 className="text-lg sm:text-xl font-bold text-white leading-snug text-balance">
                      {activeQuestion.prompt}
                    </h2>

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowIntentRubric((prev) => !prev)}
                        className="text-[#2DD4BF] hover:text-teal-300 font-medium transition-colors"
                      >
                        {showIntentRubric
                          ? tr('Hide Panelist Intent & Rubric ↑', 'Masquer la grille d’évaluation ↑', 'Ocultar Critérios do Painel ↑')
                          : tr('Inspect Panelist Intent & Rubric ↓', 'Voir les attentes du jury ↓', 'Ver Critérios do Painel ↓')}
                      </button>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <button
                        type="button"
                        onClick={handleInsertStarTemplate}
                        className="text-slate-400 hover:text-white font-medium transition-colors"
                      >
                        {tr(
                          `Insert ${activeQuestion.recommendedFramework} Outline`,
                          `Insérer le plan ${activeQuestion.recommendedFramework}`,
                          `Inserir Estrutura ${activeQuestion.recommendedFramework}`
                        )}
                      </button>
                    </div>

                    {showIntentRubric && (
                      <div className="p-4 bg-[#0B1026] border border-slate-800/80 rounded-xl space-y-2.5 text-xs">
                        <div>
                          <span className="text-slate-400 font-semibold block mb-0.5">
                            {tr('What the Hiring Panel Evaluates:', 'Ce que le jury évalue :', 'O que o Painel Avalia:')}
                          </span>
                          <p className="text-slate-200 leading-relaxed">{activeQuestion.interviewerIntent}</p>
                        </div>
                        {activeQuestion.keyRubricSignals.length > 0 && (
                          <div>
                            <span className="text-slate-400 font-semibold block mb-1">
                              {tr('High-Scoring Evidence Signals:', 'Signaux d’une réponse excellente :', 'Sinais de Resposta Forte:')}
                            </span>
                            <ul className="space-y-1 text-slate-300">
                              {activeQuestion.keyRubricSignals.map((sig, sIdx) => (
                                <li key={sIdx} className="flex items-start gap-2">
                                  <span className="font-mono text-[#2DD4BF]">·</span>
                                  <span>{sig}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Response Composer */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <label htmlFor="interview-answer-box" className="font-medium text-slate-300">
                        {tr('Your Interview Response', 'Votre réponse d’entretien', 'A Sua Resposta de Entrevista')}
                      </label>
                      <span className="font-mono tabular-nums">
                        {currentDraft.trim() ? currentDraft.trim().split(/\s+/).length : 0}{' '}
                        {tr('words', 'mots', 'palavras')} · {currentDraft.length}/5000
                      </span>
                    </div>

                    <textarea
                      id="interview-answer-box"
                      rows={6}
                      maxLength={5000}
                      value={currentDraft}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [activeQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder={tr(
                        'Structure your response with a concrete Situation, your specific Action, tools/AI workflows applied, and measurable Results...',
                        'Structurez votre réponse avec une Situation concrète, votre Action précise, les outils/IA utilisés et des Résultats mesurables...',
                        'Estruture a sua resposta com uma Situação concreta, a sua Ação específica, ferramentas/IA usadas e Resultados mensuráveis...'
                      )}
                      className="w-full p-4 bg-[#0B1026] border border-slate-800 rounded-xl text-sm text-white placeholder:text-slate-500 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={activeQuestionIdx === 0}
                          onClick={() => handleSelectQuestion(activeQuestionIdx - 1)}
                          className="px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-xl transition-colors"
                        >
                          {tr('← Previous', '← Précédente', '← Anterior')}
                        </button>
                        <button
                          type="button"
                          disabled={activeQuestionIdx >= activeSession.questions.length - 1}
                          onClick={() => handleSelectQuestion(activeQuestionIdx + 1)}
                          className="px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-xl transition-colors"
                        >
                          {tr('Next Question →', 'Question suivante →', 'Próxima Pergunta →')}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleEvaluateResponse}
                        disabled={evaluatingAnswer || currentDraft.trim().length < 20}
                        className="px-5 py-2.5 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap"
                      >
                        {evaluatingAnswer
                          ? tr('Evaluating Response...', 'Évaluation en cours...', 'A avaliar resposta...')
                          : activeEvaluation
                            ? tr('Re-evaluate Revised Answer', 'Réévaluer la réponse', 'Reavaliar Resposta')
                            : tr('Submit Response for Coaching', 'Soumettre pour coaching', 'Submeter para Avaliação')}
                      </button>
                    </div>
                  </div>

                  {/* Evaluated Coaching Feedback */}
                  {activeEvaluation && (
                    <div className="pt-6 border-t border-slate-800/80 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <span className="text-xs font-mono text-[#2DD4BF] block">
                            {tr('Panel Rubric Evaluation', 'Évaluation du Jury', 'Avaliação do Painel')}
                          </span>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            {activeEvaluation.readinessBand}
                          </h3>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <span className="text-2xl font-bold text-[#2DD4BF]">
                            {activeEvaluation.overallScore}
                          </span>
                          <span className="text-xs text-slate-400"> / 100</span>
                        </div>
                      </div>

                      {/* 4-Axis STAR Alignment */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        {(
                          [
                            { key: 'situation', label: tr('Situation', 'Situation', 'Situação') },
                            { key: 'task', label: tr('Task', 'Tâche', 'Tarefa') },
                            { key: 'action', label: tr('Action', 'Action', 'Ação') },
                            { key: 'result', label: tr('Result', 'Résultat', 'Resultado') },
                          ] as const
                        ).map((axis) => {
                          const score = activeEvaluation.starAlignment[axis.key];
                          return (
                            <div
                              key={axis.key}
                              className="p-3 bg-[#0B1026] border border-slate-800/80 rounded-xl space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">{axis.label}</span>
                                <span className="font-mono font-bold text-white tabular-nums">
                                  {score}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#2DD4BF] rounded-full"
                                  style={{ width: `${score}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Psychometric Note */}
                      <div className="p-4 bg-[#0B1026] border border-slate-800/80 rounded-xl text-xs space-y-1">
                        <span className="font-semibold text-[#F5B544] block">
                          {tr(
                            'Psychometric Profile Alignment',
                            'Alignement au Profil Psychométrique',
                            'Alinhamento com o Perfil Psicométrico'
                          )}
                        </span>
                        <p className="text-slate-300 leading-relaxed">
                          {activeEvaluation.psychometricAlignmentNote}
                        </p>
                      </div>

                      {/* Strengths & Refinements */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                        <div className="space-y-2">
                          <h4 className="font-semibold text-emerald-400">
                            {tr('Observed Strengths', 'Points forts observés', 'Pontos Fortes Observados')}
                          </h4>
                          <ul className="space-y-1.5 text-slate-300">
                            {activeEvaluation.strengths.map((s, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="font-mono text-emerald-400">+</span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2">
                          <h4 className="font-semibold text-[#F5B544]">
                            {tr('High-Leverage Refinements', 'Axes d’amélioration prioritaires', 'Melhorias Prioritárias')}
                          </h4>
                          <ul className="space-y-1.5 text-slate-300">
                            {activeEvaluation.refinements.map((r, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="font-mono text-[#F5B544]">→</span>
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Follow-Up Probe + Optional Model Answer */}
                      <div className="p-4 bg-[#0B1026] border border-slate-800/80 rounded-xl space-y-2 text-xs">
                        <span className="font-semibold text-white block">
                          {tr('Likely Interviewer Follow-Up Question:', 'Question de relance probable :', 'Provável Pergunta de Seguimento:')}
                        </span>
                        <p className="text-slate-300 italic">{activeEvaluation.followUpProbe}</p>
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => setShowSampleUpgrade((v) => !v)}
                          className="text-xs font-semibold text-[#2DD4BF] hover:text-teal-300 transition-colors"
                        >
                          {showSampleUpgrade
                            ? tr('Hide Upgraded Model Response ↑', 'Masquer la réponse modèle améliorée ↑', 'Ocultar Resposta Modelo ↑')
                            : tr('View Calibrated Model Answer Upgrade ↓', 'Voir la version modèle calibrée ↓', 'Ver Resposta Modelo Calibrada ↓')}
                        </button>
                        {showSampleUpgrade && (
                          <div className="p-4 bg-[#0B1026] border border-slate-800/80 rounded-xl text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                            {activeEvaluation.calibratedSampleAnswer}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Right Zone (Psychometric Strategy & Practice History - 4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Psychometric Snapshot & Trait Strategy */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white">
              {tr('Psychometric Interview Calibration', 'Calibrage Psychométrique d’Entretien', 'Calibração Psicométrica')}
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#0B1026] border border-slate-800/80 rounded-xl">
                <span className="text-slate-400 block">
                  {tr('Holland Code', 'Code Holland', 'Código Holland')}
                </span>
                <strong className="font-mono text-[#2DD4BF] text-sm">
                  {activeSession?.psychometricSnapshot?.hollandCode || results?.riasec?.hollandCode || 'IRC'}
                </strong>
              </div>
              <div className="p-3 bg-[#0B1026] border border-slate-800/80 rounded-xl">
                <span className="text-slate-400 block">
                  {tr('Cognitive Band', 'Indice cognitif', 'Faixa Cognitiva')}
                </span>
                <strong className="font-mono text-white text-sm tabular-nums">
                  {activeSession?.psychometricSnapshot?.cognitivePercentile ??
                    results?.cognitive?.overallPercentile ??
                    70}
                  %
                </strong>
              </div>
              <div className="p-3 bg-[#0B1026] border border-slate-800/80 rounded-xl col-span-2">
                <span className="text-slate-400 block">
                  {tr('Primary Behavioral Anchor', 'Ancre comportementale dominante', 'Âncora Comportamental Principal')}
                </span>
                <strong className="text-slate-100 text-xs">
                  {activeSession?.psychometricSnapshot?.dominantTrait ||
                    dominantBigFive?.label ||
                    tr('Complete assessment for trait anchor', 'Complétez le bilan pour calibrer', 'Conclua a avaliação para calibrar')}
                </strong>
              </div>
            </div>

            {activeSession?.traitCoachingFocus && activeSession.traitCoachingFocus.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 space-y-2.5 text-xs">
                <h3 className="font-semibold text-[#F5B544]">
                  {tr('Panel Strategy Notes', 'Notes stratégiques du jury', 'Notas Estratégicas')}
                </h3>
                <ul className="space-y-2 text-slate-300 leading-relaxed">
                  {activeSession.traitCoachingFocus.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-[#2DD4BF] font-bold">0{i + 1}.</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Saved Practice Sessions History */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                {tr('Practice Session History', 'Historique des sessions', 'Histórico de Sessões')}
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {sessions.length}
              </span>
            </div>

            {loadingHistory ? (
              <p className="text-xs text-slate-400">
                {tr('Loading saved sessions...', 'Chargement des sessions...', 'A carregar sessões...')}
              </p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  'Your generated mock interview sessions and graded STAR evaluations will be saved here for review.',
                  'Vos sessions générées et évaluations STAR seront enregistrées ici pour révision.',
                  'As suas sessões geradas e avaliações STAR serão guardadas aqui para revisão.'
                )}
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {sessions.map((s) => {
                  const isCurrent = activeSession?.id === s.id;
                  const countDone = Object.keys(s.answers || {}).length;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleLoadPastSession(s)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                        isCurrent
                          ? 'bg-slate-800 border-[#2DD4BF] text-white'
                          : 'bg-[#0B1026]/80 border-slate-800 text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{s.careerTitle}</span>
                        {s.averageScore !== null && s.averageScore !== undefined && (
                          <span className="text-xs font-mono font-bold text-[#2DD4BF] tabular-nums shrink-0">
                            {s.averageScore}%
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                        <span>{countDone}/{s.questions.length} Qs</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(s.updatedAt || s.createdAt).toLocaleDateString()}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
