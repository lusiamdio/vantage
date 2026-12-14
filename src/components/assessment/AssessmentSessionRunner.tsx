/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vantage Assessment Session Runner
 * Calm, distraction-free psychometric flow:
 * - 400ms ease-out horizontal question transitions
 * - Smooth GPU progress line with 25% / 50% / 75% milestone ripples
 * - Soft circular Likert/choice nodes (108% hover halo, teal fill + 40% dim on unselected, 600ms auto-advance)
 * - 2-second breathing interlude between assessment sections
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AssessmentSection, CandidateResponse, AssessmentResultRecord } from '../../types';
import { calculatePsychometricScores } from '../../services/scoringEngine';
import { localizeAssessmentSections } from '../../data/assessments';
import { getTranslator, SupportedLanguage } from '../../services/i18n';
import { useI18n } from '../../services/i18nContext';
import confetti from 'canvas-confetti';

interface AssessmentSessionRunnerProps {
  sections: AssessmentSection[];
  userId?: string;
  normGroupId?: string;
  language?: SupportedLanguage;
  onComplete: (results: AssessmentResultRecord, responses: CandidateResponse[]) => void;
  onExit: () => void;
}

interface SessionDraftPayload {
  currentSectionIndex: number;
  currentQuestionIndex: number;
  timeRemainingSeconds: number;
  responses: CandidateResponse[];
  savedAt: string;
}

const MILESTONES = [25, 50, 75] as const;

export const AssessmentSessionRunner: React.FC<AssessmentSessionRunnerProps> = ({
  sections: rawSections,
  userId = 'usr_current',
  normGroupId = 'norm_tertiary_all',
  language: languageProp,
  onComplete,
  onExit,
}) => {
  const { language: ctxLanguage, tr } = useI18n();
  const language = languageProp || ctxLanguage;
  const t = getTranslator(language);
  const sections = useMemo(() => localizeAssessmentSections(rawSections, language), [rawSections, language]);
  const prefersReduced = useReducedMotion();
  const draftStorageKey = `vantage_session_draft_${userId}_${sections.map((s) => s.id).join('_')}`;

  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [responses, setResponses] = useState<CandidateResponse[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [isBreathingInterlude, setIsBreathingInterlude] = useState(false);
  const [pendingNextSectionIdx, setPendingNextSectionIdx] = useState<number | null>(null);
  const [activeRippleMilestone, setActiveRippleMilestone] = useState<number | null>(null);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(
    sections[0]?.totalTimeSeconds || 360
  );
  const [pendingDraft, setPendingDraft] = useState<SessionDraftPayload | null>(null);

  const questionStartTimeRef = useRef<number>(Date.now());
  const timerExpireHandlerRef = useRef<() => void>(() => {});
  const skipTimerResetRef = useRef<boolean>(false);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const breathingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const crossedMilestonesRef = useRef<Set<number>>(new Set());

  // Inspect existing local draft once per battery key
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionDraftPayload;
        if (parsed && Array.isArray(parsed.responses) && parsed.responses.length > 0) {
          setPendingDraft(parsed);
        }
      }
    } catch {
      // ignore invalid draft storage
    }
  }, [draftStorageKey]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      if (breathingTimerRef.current) clearTimeout(breathingTimerRef.current);
    };
  }, []);

  // Autosave session state whenever responses or cursor change
  useEffect(() => {
    if (responses.length === 0) return;
    try {
      const payload: SessionDraftPayload = {
        currentSectionIndex,
        currentQuestionIndex,
        timeRemainingSeconds,
        responses,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(draftStorageKey, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [draftStorageKey, currentSectionIndex, currentQuestionIndex, timeRemainingSeconds, responses]);

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const handleResumeDraft = () => {
    if (!pendingDraft) return;
    const safeSec = Math.min(Math.max(0, pendingDraft.currentSectionIndex), Math.max(0, sections.length - 1));
    const secQuestions = sections[safeSec]?.questions || [];
    const safeQ = Math.min(
      Math.max(0, pendingDraft.currentQuestionIndex),
      Math.max(0, secQuestions.length - 1)
    );
    skipTimerResetRef.current = true;
    setCurrentSectionIndex(safeSec);
    setCurrentQuestionIndex(safeQ);
    setResponses(pendingDraft.responses);
    if (pendingDraft.timeRemainingSeconds > 0) {
      setTimeRemainingSeconds(pendingDraft.timeRemainingSeconds);
    }
    setPendingDraft(null);
    questionStartTimeRef.current = Date.now();
  };

  const handleStartFresh = () => {
    clearAutoAdvance();
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore
    }
    crossedMilestonesRef.current.clear();
    setPendingDraft(null);
    setCurrentSectionIndex(0);
    setCurrentQuestionIndex(0);
    setResponses([]);
    setTimeRemainingSeconds(sections[0]?.totalTimeSeconds || 360);
    questionStartTimeRef.current = Date.now();
  };

  const currentSection = sections[currentSectionIndex];
  const questions = currentSection?.questions || [];
  const currentQuestion = questions[currentQuestionIndex];

  // Flattened total progress
  const totalQuestionsAllSections = sections.reduce((acc, s) => acc + s.questions.length, 0);
  const currentGlobalQuestionNum =
    sections.slice(0, currentSectionIndex).reduce((acc, s) => acc + s.questions.length, 0) +
    currentQuestionIndex +
    1;
  const progressPct =
    totalQuestionsAllSections > 0
      ? Math.round((currentGlobalQuestionNum / totalQuestionsAllSections) * 100)
      : 0;

  // Trigger subtle milestone ripple when crossing 25%, 50%, 75%
  useEffect(() => {
    if (prefersReduced) return;
    for (const m of MILESTONES) {
      if (progressPct >= m && !crossedMilestonesRef.current.has(m)) {
        crossedMilestonesRef.current.add(m);
        setActiveRippleMilestone(m);
        const tId = setTimeout(() => setActiveRippleMilestone(null), 900);
        return () => clearTimeout(tId);
      }
    }
  }, [progressPct, prefersReduced]);

  const existingResponse = responses.find((r) => r.questionId === currentQuestion?.id);
  const isFinalQuestionOverall = currentGlobalQuestionNum >= totalQuestionsAllSections;

  const enterNextSectionCalmly = (nextSecIdx: number) => {
    if (prefersReduced) {
      setDirection(1);
      setCurrentSectionIndex(nextSecIdx);
      setCurrentQuestionIndex(0);
      return;
    }
    setPendingNextSectionIdx(nextSecIdx);
    setIsBreathingInterlude(true);
    if (breathingTimerRef.current) clearTimeout(breathingTimerRef.current);
    breathingTimerRef.current = setTimeout(() => {
      setIsBreathingInterlude(false);
      setDirection(1);
      setCurrentSectionIndex(nextSecIdx);
      setCurrentQuestionIndex(0);
      setPendingNextSectionIdx(null);
    }, 2000);
  };

  const finishAssessment = (finalResponses: CandidateResponse[]) => {
    clearAutoAdvance();
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore
    }
    try {
      if (!prefersReduced) {
        confetti({
          particleCount: 50,
          spread: 65,
          colors: ['#2DD4BF', '#F5B544', '#38BDF8'],
          origin: { y: 0.6 },
        });
      }
    } catch {
      // ignore in non-browser env
    }
    const calculatedResults = calculatePsychometricScores(
      sections,
      finalResponses,
      userId,
      normGroupId
    );
    onComplete(calculatedResults, finalResponses);
  };

  const advanceCursor = (forcedByTimer: boolean = false) => {
    clearAutoAdvance();
    if (forcedByTimer) {
      if (currentSectionIndex < sections.length - 1) {
        enterNextSectionCalmly(currentSectionIndex + 1);
      } else {
        finishAssessment(responses);
      }
      return;
    }

    if (currentQuestionIndex < questions.length - 1) {
      setDirection(1);
      setCurrentQuestionIndex((prev) => prev + 1);
    } else if (currentSectionIndex < sections.length - 1) {
      enterNextSectionCalmly(currentSectionIndex + 1);
    } else {
      finishAssessment(responses);
    }
  };

  const handleSelectOption = (optionId: string, scoreValue?: number) => {
    if (!currentQuestion || !currentSection || isBreathingInterlude) return;
    clearAutoAdvance();

    const elapsed = Math.max(200, Date.now() - questionStartTimeRef.current);
    const newResponse: CandidateResponse = {
      questionId: currentQuestion.id,
      category: currentSection.category,
      dimension: currentQuestion.dimension,
      selectedOptionId: optionId,
      numericValue: scoreValue,
      reactionTimeMs: elapsed,
      timestamp: new Date().toISOString(),
    };

    const updatedResponses = [...responses.filter((r) => r.questionId !== currentQuestion.id), newResponse];
    setResponses(updatedResponses);

    // Gentle 600ms auto-advance (leave final battery submit explicit so user isn't surprised)
    if (!isFinalQuestionOverall) {
      const delayMs = prefersReduced ? 150 : 600;
      autoAdvanceTimerRef.current = setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) {
          setDirection(1);
          setCurrentQuestionIndex((prev) => prev + 1);
        } else if (currentSectionIndex < sections.length - 1) {
          enterNextSectionCalmly(currentSectionIndex + 1);
        }
      }, delayMs);
    }
  };

  const handleNextQuestion = (forcedByTimer: boolean = false) => {
    if (!forcedByTimer && !existingResponse) return;
    advanceCursor(forcedByTimer);
  };

  useEffect(() => {
    timerExpireHandlerRef.current = () => handleNextQuestion(true);
  });

  // Reset section timer when entering a new section (unless restoring saved draft)
  useEffect(() => {
    if (skipTimerResetRef.current) {
      skipTimerResetRef.current = false;
      return;
    }
    if (currentSection?.isTimed) {
      setTimeRemainingSeconds(currentSection.totalTimeSeconds || 360);
    }
  }, [currentSectionIndex, currentSection?.isTimed, currentSection?.totalTimeSeconds]);

  // Countdown tick logic for timed sections (paused cleanly during breathing interlude)
  useEffect(() => {
    if (!currentSection?.isTimed || isPaused || pendingDraft || isBreathingInterlude) return;

    const interval = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => timerExpireHandlerRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentSectionIndex, currentSection?.isTimed, isPaused, pendingDraft, isBreathingInterlude]);

  // Reset reaction time on question change AND whenever returning from pause/interlude
  useEffect(() => {
    if (!isPaused && !isBreathingInterlude) {
      questionStartTimeRef.current = Date.now();
    }
  }, [currentSectionIndex, currentQuestionIndex, isPaused, isBreathingInterlude]);

  const handlePreviousQuestion = () => {
    clearAutoAdvance();
    setDirection(-1);
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
    } else if (currentSectionIndex > 0) {
      const prevSec = sections[currentSectionIndex - 1];
      setCurrentSectionIndex((prev) => prev - 1);
      setCurrentQuestionIndex(prevSec.questions.length - 1);
    }
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPaused || pendingDraft || isBreathingInterlude) return;

      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= questions[currentQuestionIndex]?.options.length) {
        const opt = questions[currentQuestionIndex].options[num - 1];
        if (opt) {
          handleSelectOption(opt.id, opt.scoreValue);
        }
      } else if (e.key === 'Enter') {
        const hasAnswer = responses.some((r) => r.questionId === currentQuestion?.id);
        if (hasAnswer) {
          handleNextQuestion(false);
        }
      } else if (e.key === 'ArrowLeft') {
        handlePreviousQuestion();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSectionIndex, currentQuestionIndex, questions, responses, isPaused, pendingDraft, isBreathingInterlude]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!currentQuestion) {
    return (
      <div className="p-8 text-center text-slate-400">
        {tr(
          'Assessment configuration is loading...',
          'Chargement de la configuration du bilan...',
          'A carregar configuração da avaliação...'
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] bg-[#0B1026] w-full px-6 sm:px-10 lg:px-16 py-10 flex flex-col items-center">
      <div className="w-full max-w-3xl space-y-6">
        {/* Saved Draft Resume Banner */}
        {pendingDraft && (
          <div className="vantage-glass rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="text-xs space-y-1">
              <strong className="text-[#2DD4BF] block">
                {tr(
                  `Saved Assessment Progress Found (${pendingDraft.responses.length} answered items)`,
                  `Progression sauvegardée détectée (${pendingDraft.responses.length} réponses enregistrées)`,
                  `Progresso guardado encontrado (${pendingDraft.responses.length} itens respondidos)`
                )}
              </strong>
              <span className="text-slate-300">
                {tr(
                  `Last autosaved ${new Date(pendingDraft.savedAt).toLocaleString()}. Would you like to resume where you left off?`,
                  `Dernière sauvegarde automatique : ${new Date(pendingDraft.savedAt).toLocaleString()}. Souhaitez-vous reprendre où vous vous êtes arrêté(e) ?`,
                  `Última gravação automática em ${new Date(pendingDraft.savedAt).toLocaleString()}. Deseja retomar de onde parou?`
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleStartFresh}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-[#0B1026] rounded-xl transition-colors"
              >
                {t.startFresh}
              </button>
              <button
                type="button"
                onClick={handleResumeDraft}
                className="px-4 py-2 text-xs font-bold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors"
              >
                {t.resumeSession}
              </button>
            </div>
          </div>
        )}

        {/* Top Calm Progress Bar + 25% / 50% / 75% Milestone Ripples */}
        <div className="vantage-glass rounded-2xl p-6 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>{currentSection.title}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {tr(
                    `Section ${currentSectionIndex + 1} of ${sections.length}`,
                    `Section ${currentSectionIndex + 1} sur ${sections.length}`,
                    `Secção ${currentSectionIndex + 1} de ${sections.length}`
                  )}
                </span>
              </div>
              <h2 className="text-base font-semibold text-white">
                {tr('Item', 'Item', 'Item')} <span className="font-mono tabular-nums">{currentGlobalQuestionNum}</span>{' '}
                {tr('of', 'sur', 'de')}{' '}
                <span className="font-mono tabular-nums">{totalQuestionsAllSections}</span>
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              {currentSection.isTimed && (
                <div className="px-3 py-1.5 bg-[#0B1026]/80 rounded-lg text-xs font-mono tabular-nums text-slate-300">
                  <span>{formatTimer(timeRemainingSeconds)}</span>
                </div>
              )}
              <button
                onClick={() => {
                  clearAutoAdvance();
                  setIsPaused(!isPaused);
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#0B1026]/80 rounded-lg transition-colors"
              >
                {isPaused ? tr('Resume', 'Reprendre', 'Retomar') : tr('Pause', 'Pause', 'Pausar')}
              </button>
              <button
                onClick={() => {
                  clearAutoAdvance();
                  onExit();
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-[#F5B544] bg-[#0B1026]/80 rounded-lg transition-colors"
              >
                {tr('Exit', 'Quitter', 'Sair')}
              </button>
            </div>
          </div>

          {/* Thin Progress Line with Glowing Tip & Milestone Ripples */}
          <div className="relative h-2 w-full bg-[#0B1026] rounded-full overflow-visible">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF]/80 to-[#2DD4BF] relative"
              initial={false}
              animate={{ scaleX: Math.max(0.02, progressPct / 100) }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.4, ease: 'easeOut' }}
              style={{ transformOrigin: 'left center' }}
            >
              {/* Glowing tip */}
              <span
                aria-hidden="true"
                className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#2DD4BF] shadow-[0_0_12px_rgba(45,212,191,0.9)]"
              />
            </motion.div>

            {/* 25%, 50%, 75% Milestone Markers */}
            {MILESTONES.map((m) => {
              const reached = progressPct >= m;
              const isRippling = activeRippleMilestone === m;
              return (
                <div
                  key={m}
                  style={{ left: `${m}%` }}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none"
                >
                  <span
                    className={`block w-2 h-2 rounded-full transition-colors duration-300 ${
                      reached ? 'bg-[#F5B544]' : 'bg-slate-700'
                    }`}
                  />
                  {isRippling && !prefersReduced && (
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0.85 }}
                      animate={{ scale: 3.4, opacity: 0 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full bg-[#F5B544]/35"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Center Interactive Area: Paused OR 2s Breathing Interlude OR Active Question Card */}
        {isPaused ? (
          <div className="vantage-glass rounded-3xl p-12 text-center w-full">
            <h3 className="text-lg font-bold text-white mb-2">
              {tr('Assessment Paused', 'Évaluation en pause', 'Avaliação em Pausa')}
            </h3>
            <p className="text-sm text-slate-400 mb-6">
              {tr(
                'Your progress is autosaved locally and your reaction clock is paused. Resume whenever you are ready.',
                'Votre progression est enregistrée localement et votre chronomètre est en pause. Reprenez dès que vous êtes prêt(e).',
                'O seu progresso está guardado localmente e o cronómetro está em pausa. Retome quando estiver pronto.'
              )}
            </p>
            <button
              onClick={() => setIsPaused(false)}
              className="px-6 py-3 text-xs font-semibold text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300 rounded-xl transition-colors"
            >
              {tr('Resume Assessment', 'Reprendre l’évaluation', 'Retomar Avaliação')}
            </button>
          </div>
        ) : isBreathingInterlude ? (
          <motion.div
            key="breathing-interlude"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="vantage-glass rounded-3xl p-14 text-center w-full flex flex-col items-center justify-center space-y-8 min-h-[420px]"
          >
            {/* Expanding & Contracting Calm Breathing Circle */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              <motion.div
                aria-hidden="true"
                animate={{ scale: [0.85, 1.25, 0.9], opacity: [0.25, 0.65, 0.3] }}
                transition={{ duration: 2.0, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-[#2DD4BF]/20 blur-md"
              />
              <motion.div
                aria-hidden="true"
                animate={{ scale: [0.78, 1.15, 0.85] }}
                transition={{ duration: 2.0, ease: 'easeInOut' }}
                className="w-24 h-24 rounded-full bg-[#0B1026]/80 flex items-center justify-center shadow-[0_0_32px_rgba(45,212,191,0.35)]"
              >
                <span className="w-3 h-3 rounded-full bg-[#F5B544]" />
              </motion.div>
            </div>

            <div className="space-y-2 max-w-md">
              <p className="font-serif italic text-2xl sm:text-3xl text-[#F5B544]">
                {tr(
                  'Take a breath. Answer honestly.',
                  'Respirez un instant. Répondez avec sincérité.',
                  'Respire fundo. Responda com honestidade.'
                )}
              </p>
              <p className="text-xs text-slate-400">
                {tr('Transitioning to', 'Transition vers', 'A avançar para')}{' '}
                <strong className="text-slate-200">
                  {sections[pendingNextSectionIdx ?? currentSectionIndex]?.title}
                </strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (breathingTimerRef.current) clearTimeout(breathingTimerRef.current);
                if (pendingNextSectionIdx !== null) {
                  setIsBreathingInterlude(false);
                  setDirection(1);
                  setCurrentSectionIndex(pendingNextSectionIdx);
                  setCurrentQuestionIndex(0);
                  setPendingNextSectionIdx(null);
                }
              }}
              className="text-xs text-slate-400 hover:text-white transition-colors"
            >
              {tr('Continue →', 'Continuer →', 'Continuar →')}
            </button>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentQuestion.id}
              custom={direction}
              initial={
                prefersReduced
                  ? { opacity: 1, x: 0 }
                  : { opacity: 0, x: direction > 0 ? 40 : -40 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? -40 : 40 }
              }
              transition={prefersReduced ? { duration: 0 } : { duration: 0.4, ease: 'easeOut' }}
              className="vantage-glass rounded-3xl p-8 sm:p-12 shadow-2xl w-full"
            >
              <div className="text-xs text-slate-400 mb-6 bg-[#0B1026]/55 p-4 rounded-xl">
                <span>{currentSection.instructions}</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-medium text-white mb-8 leading-relaxed">
                {currentQuestion.prompt}
              </h3>

              {/* Soft Circular Likert / Choice Nodes */}
              <div className="space-y-3 mb-10">
                {currentQuestion.options.map((opt, oIdx) => {
                  const isSelected = existingResponse?.selectedOptionId === opt.id;
                  const dimUnselected = Boolean(existingResponse && !isSelected);

                  return (
                    <motion.button
                      type="button"
                      key={opt.id}
                      onClick={() => handleSelectOption(opt.id, opt.scoreValue)}
                      animate={{ opacity: dimUnselected ? 0.4 : 1 }}
                      transition={prefersReduced ? { duration: 0 } : { duration: 0.2 }}
                      className={`group w-full text-left p-4 sm:p-5 rounded-2xl transition-colors flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'bg-[#2DD4BF]/15 text-white ring-1 ring-[#2DD4BF]/50'
                          : 'bg-[#0B1026]/70 text-slate-200 hover:bg-[#0B1026]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="w-6 h-6 rounded-lg bg-slate-900 text-slate-400 font-mono text-[11px] flex items-center justify-center shrink-0">
                          {oIdx + 1}
                        </span>
                        <span className="text-sm sm:text-base">{opt.text}</span>
                      </div>

                      {/* Soft circular Likert node: scales 108% with faint halo on hover, fills teal on select */}
                      <motion.div
                        whileHover={prefersReduced ? undefined : { scale: 1.08 }}
                        transition={{ duration: 0.15 }}
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isSelected
                            ? 'bg-[#2DD4BF] shadow-[0_0_16px_rgba(45,212,191,0.6)]'
                            : 'bg-slate-800/90 ring-1 ring-slate-700 group-hover:ring-[#2DD4BF]/55 group-hover:shadow-[0_0_12px_rgba(45,212,191,0.25)]'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            initial={prefersReduced ? { scale: 1 } : { scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.18 }}
                            className="block w-2.5 h-2.5 rounded-full bg-[#0B1026]"
                          />
                        )}
                      </motion.div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  onClick={handlePreviousQuestion}
                  disabled={currentSectionIndex === 0 && currentQuestionIndex === 0}
                  className={`px-5 py-2.5 text-xs font-medium rounded-xl transition-colors ${
                    currentSectionIndex === 0 && currentQuestionIndex === 0
                      ? 'text-slate-600 bg-[#0B1026]/40 cursor-not-allowed'
                      : 'text-slate-300 hover:text-white bg-[#0B1026]/80 hover:bg-slate-800'
                  }`}
                >
                  {tr('Previous', 'Précédent', 'Anterior')}
                </button>

                <button
                  onClick={() => handleNextQuestion(false)}
                  disabled={!existingResponse}
                  className={`px-7 py-3 text-xs font-semibold rounded-xl transition-all shadow-sm ${
                    !existingResponse
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-[#2DD4BF] text-[#0B1026] hover:bg-teal-300'
                  }`}
                >
                  {isFinalQuestionOverall
                    ? `${t.submitAssessment} & ${tr('Generate Career Intelligence', 'Générer l’intelligence carrière', 'Gerar Inteligência de Carreira')}`
                    : tr('Next Question', 'Question suivante', 'Próxima Questão')}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};
