import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CATEGORIES } from '../data/categories';
import { CategoryId, QuizSessionResult } from '../types/quiz';
import { playCelebration, playClick } from '../utils/sound';
import { renderInlineCode } from './QuizScreen';

interface ResultsScreenProps {
  result: QuizSessionResult;
  soundMuted: boolean;
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  onPlayAgain: () => void;
  onQuickPlayNext: () => void;
  onGoHome: () => void;
  onCopyResultCard: (text: string) => void;
}

type ReviewFilter = 'all' | 'incorrect' | 'bookmarked';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  result,
  soundMuted,
  bookmarkedIds,
  onToggleBookmark,
  onPlayAgain,
  onQuickPlayNext,
  onGoHome,
  onCopyResultCard,
}) => {
  const totalAnswered = result.answers.length;
  const accuracyPercent =
    totalAnswered > 0 ? Math.round((result.correctCount / totalAnswered) * 100) : 0;

  const confettiFiredRef = useRef(false);

  // Trigger confetti celebration & chime on >= 80% accuracy
  useEffect(() => {
    if (confettiFiredRef.current) return;
    if (accuracyPercent >= 80 && totalAnswered > 0) {
      confettiFiredRef.current = true;
      playCelebration(soundMuted);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion) {
        confetti({
          particleCount: 75,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#0F766E', '#10B981', '#F59E0B', '#FCD34D'],
        });
      }
    }
  }, [accuracyPercent, soundMuted, totalAnswered]);

  const performance = useMemo(() => {
    if (accuracyPercent >= 85) {
      return {
        label: 'Quiz Master',
        summary: 'Sharp technical instincts and fast execution under pressure.',
        color: '#10B981',
        Icon: Award,
      };
    }
    if (accuracyPercent >= 60) {
      return {
        label: 'Strong Effort',
        summary: 'Solid command of fundamentals—review missed items below to lock them in.',
        color: '#0F766E',
        Icon: Target,
      };
    }
    return {
      label: 'Keep Practicing',
      summary: 'Good diagnostic run. Inspect the explanations below and run it back.',
      color: '#F59E0B',
      Icon: Sparkles,
    };
  }, [accuracyPercent]);

  // Per-category accuracy breakdown for categories touched in this session
  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      CategoryId,
      { categoryId: CategoryId; title: string; correct: number; total: number }
    >();

    result.questions.forEach((q, idx) => {
      const ans = result.answers[idx];
      if (!ans) return;
      const catMeta = CATEGORIES.find((c) => c.id === q.category);
      const existing = map.get(q.category) ?? {
        categoryId: q.category,
        title: catMeta?.shortTitle ?? q.category,
        correct: 0,
        total: 0,
      };
      existing.total += 1;
      if (ans.isCorrect) existing.correct += 1;
      map.set(q.category, existing);
    });

    return Array.from(map.values());
  }, [result.answers, result.questions]);

  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    result.questions.forEach((q, idx) => {
      if (!result.answers[idx]?.isCorrect) {
        initial[q.id] = true;
      }
    });
    return initial;
  });

  const filteredItems = useMemo(() => {
    return result.questions
      .map((question, index) => ({
        question,
        index,
        answer: result.answers[index],
      }))
      .filter(({ question, answer }) => {
        if (reviewFilter === 'incorrect') return !answer?.isCorrect;
        if (reviewFilter === 'bookmarked') return bookmarkedIds.includes(question.id);
        return true;
      });
  }, [bookmarkedIds, result.answers, result.questions, reviewFilter]);

  const incorrectCount = totalAnswered - result.correctCount;
  const bookmarkedInSessionCount = result.questions.filter((q) =>
    bookmarkedIds.includes(q.id)
  ).length;

  const handleCopyScorecard = () => {
    playClick(soundMuted);
    const barBlocks = result.answers
      .map((a) => (a.isCorrect ? '🟩' : a.timedOut ? '🟨' : '🟥'))
      .join('');

    const scorecard = [
      `⚡ QuizPulse — ${result.title}`,
      `🏆 ${performance.label} · ${accuracyPercent}% (${result.correctCount}/${totalAnswered})`,
      `✨ +${result.totalXpEarned} XP (Base ${result.baseXp} + Speed ${result.speedBonusXp} + Streak ${result.streakBonusXp})`,
      `🔥 Best Run Streak: ${result.maxStreakInRun} · ⏱️ Avg: ${result.averageTimeSeconds}s`,
      barBlocks,
    ]
      .filter(Boolean)
      .join('\n');

    onCopyResultCard(scorecard);
  };

  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - accuracyPercent / 100);
  const TierIcon = performance.Icon;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-24 sm:py-12 space-y-8">
      {/* Analytics Summary Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-[#E7E5E4] rounded-2xl p-6 sm:p-8 shadow-[0_2px_10px_rgba(28,25,23,0.04)] space-y-7"
      >
        <div className="flex flex-col md:flex-row md:items-center gap-7">
          {/* Animated Circular Score Gauge */}
          <div className="relative w-32 h-32 mx-auto md:mx-0 shrink-0 flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
              <circle
                cx="62"
                cy="62"
                r={ringRadius}
                fill="none"
                stroke="#EFECE6"
                strokeWidth="10"
              />
              <motion.circle
                cx="62"
                cy="62"
                r={ringRadius}
                fill="none"
                stroke={performance.color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={{ strokeDashoffset: ringCircumference }}
                animate={{ strokeDashoffset: ringOffset }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold font-mono text-[#1C1917] tabular-nums">
                {accuracyPercent}%
              </span>
              <span className="text-[11px] font-medium text-[#57534E]">
                {result.correctCount}/{totalAnswered}
              </span>
            </div>
          </div>

          {/* Performance Badge & XP Breakdown */}
          <div className="flex-1 text-center md:text-left space-y-2.5">
            <div className="text-xs font-semibold text-[#0F766E]">
              {result.title} · {result.difficulty}
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2.5">
              <TierIcon
                className="w-6 h-6 shrink-0"
                style={{ color: performance.color }}
                aria-hidden="true"
              />
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917]">
                {performance.label}
              </h1>
            </div>
            <p className="text-sm text-[#57534E] max-w-xl">{performance.summary}</p>
          </div>
        </div>

        {/* XP Earned Breakdown Bento Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-[#E7E5E4]">
          <div className="p-3.5 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/20">
            <div className="text-[11px] font-semibold text-[#0F766E]">Total XP Earned</div>
            <div className="text-xl font-extrabold font-mono text-[#0F766E] tabular-nums mt-1">
              +{result.totalXpEarned}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
            <div className="text-[11px] font-medium text-[#57534E]">Base XP</div>
            <div className="text-xl font-bold font-mono text-[#1C1917] tabular-nums mt-1">
              +{result.baseXp}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
            <div className="text-[11px] font-medium text-[#57534E]">Speed Bonus</div>
            <div className="text-xl font-bold font-mono text-[#D97706] tabular-nums mt-1">
              +{result.speedBonusXp}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
            <div className="text-[11px] font-medium text-[#57534E]">Streak Bonus</div>
            <div className="flex items-center gap-1 text-xl font-bold font-mono text-[#1C1917] tabular-nums mt-1">
              <Flame className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <span>+{result.streakBonusXp}</span>
            </div>
          </div>
        </div>

        {/* Category Accuracy Bars */}
        {categoryBreakdown.length > 0 && (
          <div className="space-y-3 pt-5 border-t border-[#E7E5E4]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
              <span>Category Accuracy Breakdown</span>
              <span className="font-mono tabular-nums">
                Avg Time: {result.averageTimeSeconds}s · Max Streak: {result.maxStreakInRun}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categoryBreakdown.map((item) => {
                const pct = Math.round((item.correct / item.total) * 100);
                return (
                  <div
                    key={item.categoryId}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1C1917]">{item.title}</span>
                      <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                        {item.correct}/{item.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#E7E5E4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F766E] origin-left transition-transform duration-300"
                        style={{
                          transform: `scaleX(${pct > 0 ? Math.max(0.05, pct / 100) : 0})`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              playClick(soundMuted);
              onPlayAgain();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(soundMuted);
              onQuickPlayNext();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#0F766E]/25 hover:border-[#0F766E] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap"
          >
            <Zap className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" aria-hidden="true" />
            <span>Quick Play Next</span>
          </button>

          <button
            type="button"
            onClick={handleCopyScorecard}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#1C1917] bg-white border border-[#E7E5E4] hover:border-[#0F766E] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap"
          >
            <Copy className="w-4 h-4 text-[#57534E]" aria-hidden="true" />
            <span>Copy Result Card</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(soundMuted);
              onGoHome();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917] rounded-xl transition-colors whitespace-nowrap sm:ml-auto"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
        </div>
      </motion.section>

      {/* Filterable Question Review */}
      <section aria-label="Question review" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1C1917]">Question Review</h2>
            <p className="text-sm text-[#57534E]">
              Inspect explanations and bookmark questions to revisit later.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter question review"
            className="inline-flex p-1 bg-[#EFECE6] border border-[#E7E5E4] rounded-xl self-start sm:self-auto"
          >
            {(
              [
                { id: 'all', label: `All (${totalAnswered})` },
                { id: 'incorrect', label: `Incorrect Only (${incorrectCount})` },
                { id: 'bookmarked', label: `Bookmarked (${bookmarkedInSessionCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id)}
                aria-pressed={reviewFilter === tab.id}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  reviewFilter === tab.id
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="bg-white border border-[#E7E5E4] rounded-2xl p-8 text-center text-sm text-[#57534E]">
            {reviewFilter === 'incorrect'
              ? 'Zero mistakes in this run—clean sweep!'
              : reviewFilter === 'bookmarked'
                ? 'No bookmarked questions in this run yet.'
                : 'No questions answered in this session.'}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map(({ question, index, answer }) => {
              const isExpanded = Boolean(expandedIds[question.id]);
              const isCorrect = Boolean(answer?.isCorrect);
              const isTimedOut = Boolean(answer?.timedOut);
              const selectedIdx = answer?.selectedIndex ?? null;
              const isBookmarked = bookmarkedIds.includes(question.id);

              return (
                <div
                  key={question.id}
                  className="bg-white border border-[#E7E5E4] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(28,25,23,0.03)]"
                >
                  <div className="flex items-start sm:items-center justify-between gap-2 px-5 py-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [question.id]: !prev[question.id],
                        }))
                      }
                      aria-expanded={isExpanded}
                      className="flex-1 text-left flex items-start gap-3.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-lg"
                    >
                      {isCorrect ? (
                        <CheckCircle2
                          className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : isTimedOut ? (
                        <Clock
                          className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] tabular-nums">
                          <span className="font-bold text-[#1C1917]">Q{index + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span>{question.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              isCorrect
                                ? 'text-[#059669]'
                                : isTimedOut
                                  ? 'text-[#D97706]'
                                  : 'text-[#DC2626]'
                            }`}
                          >
                            {isCorrect ? 'Correct' : isTimedOut ? 'Timed Out' : 'Incorrect'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{answer?.timeSpentSeconds ?? 0}s</span>
                        </div>
                        <p className="text-sm sm:text-base font-semibold text-[#1C1917] leading-snug">
                          {renderInlineCode(question.question)}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playClick(soundMuted);
                          onToggleBookmark(question.id);
                        }}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                        aria-pressed={isBookmarked}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#FAF8F5] transition-colors"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            isBookmarked ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#A8A29E]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIds((prev) => ({
                            ...prev,
                            [question.id]: !prev[question.id],
                          }))
                        }
                        aria-label={isExpanded ? 'Collapse explanation' : 'Expand explanation'}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#57534E] hover:bg-[#FAF8F5] transition-colors"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-5 pt-3 border-t border-[#E7E5E4] space-y-3.5 bg-[#FAF8F5]/55">
                      {question.codeSnippet && (
                        <pre className="bg-[#1C1917] text-[#FAF8F5] font-mono text-xs leading-relaxed p-3.5 rounded-xl overflow-x-auto">
                          <code>{question.codeSnippet}</code>
                        </pre>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-white border border-[#E7E5E4]">
                          <div className="text-xs font-medium text-[#57534E] mb-1">
                            Your Choice
                          </div>
                          <p
                            className={`text-sm font-medium ${
                              isCorrect
                                ? 'text-[#059669]'
                                : isTimedOut
                                  ? 'text-[#D97706]'
                                  : 'text-[#DC2626]'
                            }`}
                          >
                            {selectedIdx !== null
                              ? `${OPTION_LETTERS[selectedIdx]}. ${question.options[selectedIdx]}`
                              : 'No option selected (Timed out)'}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#10B981]/8 border border-[#10B981]/30">
                          <div className="text-xs font-medium text-[#059669] mb-1">
                            Correct Answer
                          </div>
                          <p className="text-sm font-medium text-[#065F46]">
                            {OPTION_LETTERS[question.correctAnswerIndex]}.{' '}
                            {question.options[question.correctAnswerIndex]}
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-[#E7E5E4]">
                        <div className="text-xs font-bold text-[#1C1917] mb-1">Explanation</div>
                        <p className="text-sm text-[#57534E] leading-relaxed">
                          {renderInlineCode(question.explanation)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};
