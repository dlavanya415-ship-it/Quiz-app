import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Flame,
  Lightbulb,
  Snowflake,
  Split,
  XCircle,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CATEGORIES } from '../data/categories';
import {
  AnswerRecord,
  QuizConfig,
  QuizQuestion,
  QuizSessionResult,
} from '../types/quiz';
import { playClick, playCorrect, playTick, playWrong } from '../utils/sound';

interface QuizScreenProps {
  config: QuizConfig;
  soundMuted: boolean;
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  onComplete: (result: QuizSessionResult) => void;
  onExit: () => void;
  exitConfirmOpen: boolean;
  onCancelExit: () => void;
}

const PER_QUESTION_SECONDS = 20;
const BLITZ_TOTAL_SECONDS = 60;
const BASE_XP = 100;
const SPEED_BONUS_XP = 50;
const SPEED_THRESHOLD_SECONDS = 5;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function renderInlineCode(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.88em] px-1.5 py-0.5 mx-0.5 rounded bg-[#FAF8F5] border border-[#E7E5E4] text-[#0F766E]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface FloatingPopup {
  id: number;
  label: string;
  hasSpeedBonus: boolean;
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
  config,
  soundMuted,
  bookmarkedIds,
  onToggleBookmark,
  onComplete,
  onExit,
  exitConfirmOpen,
  onCancelExit,
}) => {
  const { questions, isGlobalBlitz } = config;
  const totalQuestions = questions.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [xpScore, setXpScore] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [maxStreakInRun, setMaxStreakInRun] = useState(0);

  // Timers
  const initialTimer = isGlobalBlitz ? BLITZ_TOTAL_SECONDS : PER_QUESTION_SECONDS;
  const [timeLeft, setTimeLeft] = useState(initialTimer);
  const [maxTimerCapacity, setMaxTimerCapacity] = useState(initialTimer);

  // Lifelines (1 use each per quiz)
  const [used5050, setUsed5050] = useState(false);
  const [usedFreeze, setUsedFreeze] = useState(false);
  const [usedHint, setUsedHint] = useState(false);

  // Per-question lifeline state
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [hintVisibleForCurrent, setHintVisibleForCurrent] = useState(false);
  const [shakeWrong, setShakeWrong] = useState(false);
  const [floatingPopup, setFloatingPopup] = useState<FloatingPopup | null>(null);

  const questionStartRef = useRef<number>(Date.now());
  const lockedRef = useRef<boolean>(false);
  const finishedRef = useRef<boolean>(false);

  const currentQuestion: QuizQuestion | undefined = questions[currentIndex];
  const isAnswered = selectedOption !== null;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  const currentStreakMultiplier =
    currentStreak >= 5 ? 2.0 : currentStreak >= 3 ? 1.5 : 1.0;

  // Reset per-question transient state on question change
  useEffect(() => {
    questionStartRef.current = Date.now();
    lockedRef.current = false;
    setSelectedOption(null);
    setEliminatedIndices([]);
    setHintVisibleForCurrent(false);
    setShakeWrong(false);

    if (!isGlobalBlitz) {
      setTimeLeft(PER_QUESTION_SECONDS);
      setMaxTimerCapacity(PER_QUESTION_SECONDS);
    }
  }, [currentIndex, isGlobalBlitz]);

  const finalizeSession = useCallback(
    (finalAnswers: AnswerRecord[], finalMaxStreak: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const answeredQuestions = questions.slice(0, finalAnswers.length);
      const baseXp = finalAnswers.reduce((sum, a) => sum + a.basePoints, 0);
      const speedBonusXp = finalAnswers.reduce((sum, a) => sum + a.speedBonus, 0);
      const streakBonusXp = finalAnswers.reduce((sum, a) => sum + a.streakBonus, 0);
      const totalXpEarned = baseXp + speedBonusXp + streakBonusXp;
      const correctCount = finalAnswers.filter((a) => a.isCorrect).length;
      const totalTime = finalAnswers.reduce((sum, a) => sum + a.timeSpentSeconds, 0);
      const averageTimeSeconds =
        finalAnswers.length > 0
          ? Number((totalTime / finalAnswers.length).toFixed(1))
          : 0;

      onComplete({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        kind: config.kind,
        title: config.title,
        topicFilter: config.topicFilter,
        difficulty: config.difficulty,
        questions: answeredQuestions,
        answers: finalAnswers,
        baseXp,
        speedBonusXp,
        streakBonusXp,
        totalXpEarned,
        correctCount,
        maxStreakInRun: finalMaxStreak,
        averageTimeSeconds,
        completedAt: new Date().toISOString(),
      });
    },
    [config.difficulty, config.kind, config.title, config.topicFilter, onComplete, questions]
  );

  // Countdown Timer (Per-question or Global 60s Blitz)
  useEffect(() => {
    if (!currentQuestion || finishedRef.current) return;
    // In per-question mode, pause countdown once answered; in Blitz mode, keep ticking unless exit confirmation is open
    if (!isGlobalBlitz && isAnswered) return;
    if (exitConfirmOpen) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentQuestion, exitConfirmOpen, isAnswered, isGlobalBlitz]);

  // Tick-tock sound on final 3 seconds
  useEffect(() => {
    if (timeLeft > 0 && timeLeft <= 3 && (!isAnswered || isGlobalBlitz)) {
      playTick(soundMuted, timeLeft === 1);
    }
  }, [isAnswered, isGlobalBlitz, soundMuted, timeLeft]);

  // Handle Timer Expiry (timeLeft === 0)
  useEffect(() => {
    if (timeLeft > 0 || !currentQuestion || finishedRef.current) return;

    if (isGlobalBlitz) {
      // Global 60s Blitz ended! Finalize with answers completed so far
      finalizeSession(answers, maxStreakInRun);
      return;
    }

    // Standard per-question timeout
    if (isAnswered || lockedRef.current) return;
    lockedRef.current = true;
    playWrong(soundMuted);

    const timeoutRecord: AnswerRecord = {
      questionId: currentQuestion.id,
      selectedIndex: null,
      isCorrect: false,
      timedOut: true,
      timeSpentSeconds: maxTimerCapacity,
      basePoints: 0,
      speedBonus: 0,
      streakBonus: 0,
      totalPoints: 0,
    };

    const nextAnswers = [...answers, timeoutRecord];
    setCurrentStreak(0);

    if (isLastQuestion) {
      finalizeSession(nextAnswers, maxStreakInRun);
    } else {
      setAnswers(nextAnswers);
      setCurrentIndex((prev) => prev + 1);
    }
  }, [
    answers,
    currentQuestion,
    finalizeSession,
    isAnswered,
    isGlobalBlitz,
    isLastQuestion,
    maxStreakInRun,
    maxTimerCapacity,
    soundMuted,
    timeLeft,
  ]);

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (lockedRef.current || !currentQuestion) return;
      if (eliminatedIndices.includes(optionIndex)) return;

      lockedRef.current = true;
      const elapsedSeconds = Math.max(
        0.3,
        Number(((Date.now() - questionStartRef.current) / 1000).toFixed(1))
      );
      const isCorrect = optionIndex === currentQuestion.correctAnswerIndex;

      let basePoints = 0;
      let speedBonus = 0;
      let streakBonus = 0;
      let nextStreak = 0;

      if (isCorrect) {
        playCorrect(soundMuted);
        nextStreak = currentStreak + 1;
        const multiplier = nextStreak >= 5 ? 2.0 : nextStreak >= 3 ? 1.5 : 1.0;

        basePoints = BASE_XP;
        speedBonus = elapsedSeconds <= SPEED_THRESHOLD_SECONDS ? SPEED_BONUS_XP : 0;
        streakBonus = Math.round(BASE_XP * (multiplier - 1));

        const earned = basePoints + speedBonus + streakBonus;
        setXpScore((prev) => prev + earned);
        setCurrentStreak(nextStreak);
        setMaxStreakInRun((prev) => Math.max(prev, nextStreak));

        setFloatingPopup({
          id: Date.now(),
          label: `+${earned} XP`,
          hasSpeedBonus: speedBonus > 0,
        });
      } else {
        playWrong(soundMuted);
        setShakeWrong(true);
        setCurrentStreak(0);
      }

      const record: AnswerRecord = {
        questionId: currentQuestion.id,
        selectedIndex: optionIndex,
        isCorrect,
        timedOut: false,
        timeSpentSeconds: elapsedSeconds,
        basePoints,
        speedBonus,
        streakBonus,
        totalPoints: basePoints + speedBonus + streakBonus,
      };

      setSelectedOption(optionIndex);
      setAnswers((prev) => [...prev, record]);
    },
    [currentQuestion, currentStreak, eliminatedIndices, soundMuted]
  );

  const handleNext = useCallback(() => {
    if (!isAnswered) return;
    playClick(soundMuted);
    if (isLastQuestion) {
      finalizeSession(answers, maxStreakInRun);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [answers, finalizeSession, isAnswered, isLastQuestion, maxStreakInRun, soundMuted]);

  // Lifelines
  const handleUse5050 = useCallback(() => {
    if (used5050 || isAnswered || !currentQuestion) return;
    playClick(soundMuted);
    const wrongIndices = [0, 1, 2, 3].filter(
      (i) => i !== currentQuestion.correctAnswerIndex
    );
    // Deterministically or randomly pick 2 wrong options to eliminate
    const shuffledWrong = [...wrongIndices].sort(() => Math.random() - 0.5);
    setEliminatedIndices(shuffledWrong.slice(0, 2));
    setUsed5050(true);
  }, [currentQuestion, isAnswered, soundMuted, used5050]);

  const handleUseFreeze = useCallback(() => {
    if (usedFreeze || (!isGlobalBlitz && isAnswered)) return;
    playClick(soundMuted);
    setTimeLeft((prev) => prev + 10);
    setMaxTimerCapacity((prev) => Math.max(prev, timeLeft + 10));
    setUsedFreeze(true);
  }, [isAnswered, isGlobalBlitz, soundMuted, timeLeft, usedFreeze]);

  const handleUseHint = useCallback(() => {
    if (usedHint || isAnswered || !currentQuestion) return;
    playClick(soundMuted);
    setHintVisibleForCurrent(true);
    setUsedHint(true);
  }, [currentQuestion, isAnswered, soundMuted, usedHint]);

  // Keyboard shortcuts: 1-4 / A-D, H (Hint), F (50:50), T (+10s Freeze), B (Bookmark), Enter / Space (Next)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toUpperCase();

      if (key === 'B' && currentQuestion) {
        e.preventDefault();
        playClick(soundMuted);
        onToggleBookmark(currentQuestion.id);
        return;
      }

      if (!isAnswered) {
        const optionMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          A: 0,
          B: 1,
          C: 2,
          D: 3,
        };
        if (key in optionMap) {
          e.preventDefault();
          handleSelectOption(optionMap[key]);
          return;
        }
        if (key === 'H') {
          e.preventDefault();
          handleUseHint();
          return;
        }
        if (key === 'F') {
          e.preventDefault();
          handleUse5050();
          return;
        }
        if (key === 'T') {
          e.preventDefault();
          handleUseFreeze();
          return;
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentQuestion,
    handleNext,
    handleSelectOption,
    handleUse5050,
    handleUseFreeze,
    handleUseHint,
    isAnswered,
    onToggleBookmark,
    soundMuted,
  ]);

  if (!currentQuestion) return null;

  const isBookmarked = bookmarkedIds.includes(currentQuestion.id);
  const categoryLabel =
    CATEGORIES.find((c) => c.id === currentQuestion.category)?.shortTitle ?? 'Quiz';

  // Timer color states: Teal -> Amber -> Coral Rose
  const warningThreshold = isGlobalBlitz ? 15 : 6;
  const criticalThreshold = isGlobalBlitz ? 8 : 3;
  const timerState =
    timeLeft <= criticalThreshold
      ? 'critical'
      : timeLeft <= warningThreshold
        ? 'warning'
        : 'nominal';

  const timerStrokeColor =
    timerState === 'critical'
      ? '#EF4444'
      : timerState === 'warning'
        ? '#F59E0B'
        : '#0F766E';

  const timerTextClass =
    timerState === 'critical'
      ? 'text-[#EF4444]'
      : timerState === 'warning'
        ? 'text-[#D97706]'
        : 'text-[#0F766E]';

  const ringRadius = 20;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringRatio = Math.min(1, Math.max(0, timeLeft / maxTimerCapacity));
  const ringOffset = ringCircumference * (1 - ringRatio);

  const lastAnswer = answers[answers.length - 1];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-28 sm:py-10 space-y-5">
      {/* Inline Exit Confirmation */}
      {exitConfirmOpen && (
        <div
          role="alert"
          className="bg-white border border-[#E7E5E4] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
        >
          <p className="text-sm font-medium text-[#1C1917]">
            Exit current quiz? Progress from this run will not be recorded.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCancelExit}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#57534E] bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg hover:text-[#1C1917]"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#EF4444] rounded-lg hover:bg-[#DC2626]"
            >
              Exit Quiz
            </button>
          </div>
        </div>
      )}

      {/* Unified HUD Header */}
      <section
        aria-label="Quiz HUD"
        className="bg-white border border-[#E7E5E4] rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(28,25,23,0.04)] space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          {/* Left: Mode/Category & Question Counter */}
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-[#57534E] truncate">
              {isGlobalBlitz && (
                <Zap className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
              )}
              <span className="font-semibold text-[#0F766E] truncate">{config.title}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{categoryLabel}</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-[#1C1917] tabular-nums">
              {isGlobalBlitz
                ? `Question ${currentIndex + 1}`
                : `Question ${currentIndex + 1} of ${totalQuestions}`}
            </p>
          </div>

          {/* Right: Fire Streak, Live XP with Floating Popups, and SVG Timer Ring */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {/* Animated Streak Flame */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums transition-colors ${
                currentStreak >= 3
                  ? 'bg-[#FEF3C7] border-[#F59E0B]/40 text-[#B45309]'
                  : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E]'
              }`}
              title="Consecutive correct answers multiplier"
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  currentStreak > 0 ? 'text-[#F59E0B] fill-[#F59E0B]' : 'text-[#A8A29E]'
                }`}
                aria-hidden="true"
              />
              <span>{currentStreak}</span>
              {currentStreakMultiplier > 1 && (
                <span className="text-[11px] font-extrabold text-[#D97706]">
                  ×{currentStreakMultiplier.toFixed(1)}
                </span>
              )}
            </div>

            {/* Live XP Score + Floating "+XP" & Speed Bonus */}
            <div className="relative text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#57534E]">
                XP
              </div>
              <div className="text-base sm:text-lg font-extrabold font-mono text-[#1C1917] tabular-nums">
                {xpScore}
              </div>

              <AnimatePresence>
                {floatingPopup && (
                  <motion.div
                    key={floatingPopup.id}
                    initial={{ opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: -18, scale: 1 }}
                    exit={{ opacity: 0, y: -32 }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    onAnimationComplete={() => setFloatingPopup(null)}
                    className="pointer-events-none absolute -top-2 right-0 whitespace-nowrap flex flex-col items-end gap-0.5 z-20"
                  >
                    <span className="px-2 py-0.5 rounded-md bg-[#10B981] text-white font-mono text-[11px] font-bold shadow-sm">
                      {floatingPopup.label}
                    </span>
                    {floatingPopup.hasSpeedBonus && (
                      <span className="px-2 py-0.5 rounded-md bg-[#F59E0B] text-white font-mono text-[10px] font-bold shadow-sm">
                        +50 Speed Bonus
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Circular SVG Countdown Ring */}
            <div
              aria-live="polite"
              className="relative w-12 h-12 flex items-center justify-center shrink-0 pl-2 border-l border-[#E7E5E4]"
            >
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  fill="none"
                  stroke="#EFECE6"
                  strokeWidth="4"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={ringRadius}
                  fill="none"
                  stroke={timerStrokeColor}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset,stroke] duration-300 ease-linear"
                />
              </svg>
              <span
                className={`absolute text-xs font-mono font-bold tabular-nums ${timerTextClass}`}
              >
                {timeLeft}s
              </span>
            </div>
          </div>
        </div>

        {/* Segmented Step Progress Bar (or continuous Blitz bar) */}
        {isGlobalBlitz ? (
          <div className="h-1.5 w-full bg-[#EFECE6] rounded-full overflow-hidden">
            <div
              className="h-full origin-left transition-transform duration-300 ease-linear"
              style={{
                backgroundColor: timerStrokeColor,
                transform: `scaleX(${Math.max(0.02, ringRatio)})`,
              }}
            />
          </div>
        ) : (
          <div className="flex items-center gap-1.5" aria-label="Question step progress">
            {questions.map((q, idx) => {
              const ans = answers[idx];
              let segmentColor = 'bg-[#EFECE6]';
              if (ans) {
                segmentColor = ans.isCorrect ? 'bg-[#10B981]' : 'bg-[#EF4444]';
              } else if (idx === currentIndex) {
                segmentColor = 'bg-[#0F766E]';
              }
              return (
                <div
                  key={q.id}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${segmentColor}`}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Main Question Card */}
      <AnimatePresence mode="wait">
        <motion.section
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`bg-white border border-[#E7E5E4] rounded-2xl p-5 sm:p-7 shadow-[0_2px_10px_rgba(28,25,23,0.04)] space-y-5 ${
            shakeWrong ? 'animate-shake' : ''
          }`}
        >
          {/* Card Metadata & Bookmark */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#57534E]">
              <span className="font-semibold text-[#1C1917]">
                {currentQuestion.difficulty}
              </span>
              <span aria-hidden="true">·</span>
              <span>{categoryLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick(soundMuted);
                onToggleBookmark(currentQuestion.id);
              }}
              aria-pressed={isBookmarked}
              title="Bookmark for review (B)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                isBookmarked
                  ? 'bg-[#FEF3C7] border-[#F59E0B]/40 text-[#B45309]'
                  : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
                aria-hidden="true"
              />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              <kbd className="hidden md:inline-block font-mono text-[10px] px-1 rounded bg-white border border-[#E7E5E4] text-[#57534E]">
                B
              </kbd>
            </button>
          </div>

          {/* Question Stem */}
          <h2 className="text-lg sm:text-[1.35rem] font-bold text-[#1C1917] leading-snug">
            {renderInlineCode(currentQuestion.question)}
          </h2>

          {/* Optional Monospace Dark Code Snippet Block */}
          {currentQuestion.codeSnippet && (
            <pre className="bg-[#1C1917] text-[#FAF8F5] font-mono text-xs sm:text-sm leading-relaxed p-4 rounded-xl border border-[#292524] overflow-x-auto">
              <code>{currentQuestion.codeSnippet}</code>
            </pre>
          )}

          {/* Conceptual Hint Banner (when Hint Peek activated) */}
          <AnimatePresence>
            {hintVisibleForCurrent && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3.5 rounded-xl bg-[#FEF3C7]/60 border border-[#F59E0B]/35 flex items-start gap-2.5 text-xs sm:text-sm text-[#78350F]"
              >
                <Lightbulb className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-semibold">Hint: </span>
                  <span>{currentQuestion.hint}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 4 Interactive Option Cards */}
          <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
            {currentQuestion.options.map((optionText, idx) => {
              const letter = OPTION_LETTERS[idx];
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === currentQuestion.correctAnswerIndex;
              const isEliminated = eliminatedIndices.includes(idx);

              let cardClasses =
                'bg-white border-[#E7E5E4] text-[#1C1917] hover:border-[#0F766E] hover:bg-[#F0FDFA]/50 hover:-translate-y-0.5 active:scale-[0.98]';
              let badgeClasses =
                'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E]';

              if (isEliminated && !isAnswered) {
                cardClasses =
                  'bg-[#FAF8F5] border-[#E7E5E4] text-[#A8A29E] opacity-35 line-through cursor-not-allowed';
                badgeClasses = 'bg-[#FAF8F5] border-[#E7E5E4] text-[#A8A29E]';
              } else if (isAnswered) {
                if (isCorrectOption) {
                  cardClasses =
                    'bg-[#10B981]/10 border-[#10B981] text-[#065F46]';
                  badgeClasses =
                    'bg-[#10B981] border-[#10B981] text-white';
                } else if (isSelected && !isCorrectOption) {
                  cardClasses =
                    'bg-[#EF4444]/10 border-[#EF4444] text-[#991B1B]';
                  badgeClasses =
                    'bg-[#EF4444] border-[#EF4444] text-white';
                } else {
                  cardClasses =
                    'bg-white border-[#E7E5E4] text-[#57534E] opacity-55';
                  badgeClasses =
                    'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E]';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered || isEliminated}
                  onClick={() => handleSelectOption(idx)}
                  aria-pressed={isSelected}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all duration-150 flex items-center justify-between gap-3 min-h-[54px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 disabled:hover:translate-y-0 ${cardClasses}`}
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg border text-xs font-mono font-bold flex items-center justify-center shrink-0 transition-colors ${badgeClasses}`}
                    >
                      {letter}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-snug">
                      {renderInlineCode(optionText)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isAnswered && !isEliminated && (
                      <kbd className="hidden md:inline-flex items-center justify-center w-6 h-6 text-[11px] font-mono text-[#78716C] bg-[#FAF8F5] border border-[#E7E5E4] rounded">
                        {idx + 1}
                      </kbd>
                    )}

                    {isAnswered && isCorrectOption && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Correct</span>
                      </span>
                    )}

                    {isAnswered && isSelected && !isCorrectOption && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EF4444]">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Incorrect</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Lifeline Power-Up Bar (when unanswered) */}
          {!isAnswered && (
            <div className="pt-3 border-t border-[#E7E5E4] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={used5050}
                  onClick={handleUse5050}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7E5E4] bg-[#FAF8F5] text-[#1C1917] hover:border-[#0F766E] hover:text-[#0F766E] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Split className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                  <span>50:50 Split</span>
                  <kbd className="hidden md:inline-block font-mono text-[10px] px-1 rounded bg-white border border-[#E7E5E4] text-[#57534E]">
                    F
                  </kbd>
                </button>

                <button
                  type="button"
                  disabled={usedFreeze}
                  onClick={handleUseFreeze}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7E5E4] bg-[#FAF8F5] text-[#1C1917] hover:border-[#0F766E] hover:text-[#0F766E] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Snowflake className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                  <span>+10s Freeze</span>
                  <kbd className="hidden md:inline-block font-mono text-[10px] px-1 rounded bg-white border border-[#E7E5E4] text-[#57534E]">
                    T
                  </kbd>
                </button>

                <button
                  type="button"
                  disabled={usedHint}
                  onClick={handleUseHint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E7E5E4] bg-[#FAF8F5] text-[#1C1917] hover:border-[#F59E0B] hover:text-[#B45309] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                  <span>Hint Peek</span>
                  <kbd className="hidden md:inline-block font-mono text-[10px] px-1 rounded bg-white border border-[#E7E5E4] text-[#57534E]">
                    H
                  </kbd>
                </button>
              </div>

              <span className="hidden sm:inline text-[11px] text-[#57534E]">
                1 use per lifeline
              </span>
            </div>
          )}

          {/* Instant Slide-Up Explanation Drawer */}
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2 space-y-4"
            >
              <div
                className={`rounded-xl p-4 border ${
                  lastAnswer?.isCorrect
                    ? 'bg-[#10B981]/6 border-[#10B981]/30'
                    : 'bg-[#FAF8F5] border-[#E7E5E4]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`text-xs font-bold ${
                      lastAnswer?.isCorrect ? 'text-[#059669]' : 'text-[#1C1917]'
                    }`}
                  >
                    {lastAnswer?.isCorrect ? 'Correct Answer' : 'Concept Breakdown'}
                  </span>

                  {lastAnswer?.isCorrect && (
                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tabular-nums">
                      <span className="text-[#059669]">+{lastAnswer.basePoints} Base</span>
                      {lastAnswer.speedBonus > 0 && (
                        <span className="text-[#D97706]">+{lastAnswer.speedBonus} Speed</span>
                      )}
                      {lastAnswer.streakBonus > 0 && (
                        <span className="text-[#0F766E]">+{lastAnswer.streakBonus} Streak</span>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  {renderInlineCode(currentQuestion.explanation)}
                </p>
              </div>

              {/* Desktop Action Row */}
              <div className="hidden sm:flex items-center justify-between gap-4">
                <span className="text-xs text-[#57534E]">
                  Press{' '}
                  <kbd className="font-mono px-1.5 py-0.5 bg-[#FAF8F5] border border-[#E7E5E4] rounded">
                    Enter
                  </kbd>{' '}
                  or{' '}
                  <kbd className="font-mono px-1.5 py-0.5 bg-[#FAF8F5] border border-[#E7E5E4] rounded">
                    Space
                  </kbd>{' '}
                  to continue
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
                >
                  <span>{isLastQuestion ? 'Finish & View Analytics' : 'Next Question'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </motion.section>
      </AnimatePresence>

      {/* Mobile Bottom-Thumb-Friendly Docked Next Button */}
      {isAnswered && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-20 p-3 bg-[#FAF8F5]/95 backdrop-blur-md border-t border-[#E7E5E4]">
          <button
            type="button"
            onClick={handleNext}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold text-white bg-[#0F766E] active:scale-[0.98] rounded-xl shadow-md transition-all"
          >
            <span>{isLastQuestion ? 'View Analytics' : 'Next Question'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </main>
  );
};
