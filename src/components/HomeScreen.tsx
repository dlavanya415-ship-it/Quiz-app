import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BrainCircuit,
  CalendarCheck,
  CheckCircle2,
  Code2,
  Cpu,
  Flame,
  Globe,
  Layers,
  Play,
  SlidersHorizontal,
  Timer,
  Zap,
} from 'lucide-react';
import {
  CategoryId,
  CategoryMeta,
  DifficultyFilter,
  QuizQuestion,
  StoredProgress,
  TopicFilter,
} from '../types/quiz';
import { getMatchingQuestionPool } from '../utils/quizBuilder';
import { getRankInfo, getTodayDateString } from '../utils/storage';

interface HomeScreenProps {
  categories: CategoryMeta[];
  questions: QuizQuestion[];
  progress: StoredProgress;
  onStartBlitz: () => void;
  onStartDaily: () => void;
  onStartCustom: (
    topic: TopicFilter,
    difficulty: DifficultyFilter,
    length: 5 | 10 | 15
  ) => void;
  onStartCategory: (categoryId: CategoryId) => void;
}

const DIFFICULTIES: DifficultyFilter[] = ['Mixed', 'Easy', 'Medium', 'Hard'];
const LENGTH_OPTIONS: Array<5 | 10 | 15> = [5, 10, 15];

function getCategoryIcon(icon: CategoryMeta['icon']) {
  switch (icon) {
    case 'Globe':
      return Globe;
    case 'Code2':
      return Code2;
    case 'BrainCircuit':
      return BrainCircuit;
    case 'Layers':
      return Layers;
    case 'Cpu':
      return Cpu;
  }
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  categories,
  questions,
  progress,
  onStartBlitz,
  onStartDaily,
  onStartCustom,
  onStartCategory,
}) => {
  const [customTopic, setCustomTopic] = useState<TopicFilter>('all');
  const [customDifficulty, setCustomDifficulty] = useState<DifficultyFilter>('Mixed');
  const [customLength, setCustomLength] = useState<5 | 10 | 15>(10);

  const today = getTodayDateString();
  const dailyCompletedToday = progress.lastDailyCompletedDate === today;

  const overallAccuracy =
    progress.totalQuestionsAnswered > 0
      ? Math.round((progress.totalCorrectAnswers / progress.totalQuestionsAnswered) * 100)
      : 0;

  const rank = getRankInfo(progress.totalXp);

  const availableCustomCount = useMemo(() => {
    const pool = getMatchingQuestionPool(questions, customTopic, customDifficulty);
    return Math.min(customLength, pool.length);
  }, [customDifficulty, customLength, customTopic, questions]);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Bento Hero Row: Quick-Launch Card + Personal Stats Mini-Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hero Quick-Launch Card */}
        <div className="lg:col-span-8 bg-white border border-[#E7E5E4] rounded-2xl p-6 sm:p-8 shadow-[0_2px_10px_rgba(28,25,23,0.04)] flex flex-col justify-between gap-7">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
              <span>Active Engineering Recall</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{questions.length} curated questions</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917] leading-[1.12] [text-wrap:balance]">
              Sharpen your engineering edge at speed.
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed max-w-2xl">
              Jump straight into a 60-second global blitz, tackle today&apos;s curated 5-question
              sprint, or build a targeted drill across core CS domains.
            </p>
          </div>

          {/* Instant Quick-Start Action Pair */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Quick Play 60s Blitz */}
            <button
              type="button"
              onClick={onStartBlitz}
              className="group text-left p-5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white shadow-sm hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              <div className="flex items-center justify-between w-full">
                <span className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-[#FCD34D] fill-[#FCD34D]" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-semibold text-white/90 inline-flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                  60s Global Clock
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-lg font-bold leading-snug">Quick Play</div>
                  <div className="text-xs text-white/80 mt-0.5">
                    60s Blitz across all 5 topics
                  </div>
                </div>
                <ArrowRight
                  className="w-5 h-5 shrink-0 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>

            {/* Daily 5-Question Challenge */}
            <button
              type="button"
              onClick={onStartDaily}
              className="group text-left p-5 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/25 hover:border-[#0F766E] text-[#1C1917] shadow-xs hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              <div className="flex items-center justify-between w-full">
                <span className="w-10 h-10 rounded-lg bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
                  <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                </span>
                {dailyCompletedToday ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Done Today
                  </span>
                ) : (
                  <span className="font-mono text-xs font-semibold text-[#0F766E]">
                    5 Questions
                  </span>
                )}
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-lg font-bold leading-snug text-[#1C1917]">
                    Daily 5 Challenge
                  </div>
                  <div className="text-xs text-[#57534E] mt-0.5">
                    {dailyCompletedToday
                      ? 'Replay today’s curated sprint'
                      : 'Extend your daily streak'}
                  </div>
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#0F766E] shrink-0 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>
          </div>
        </div>

        {/* Personal Stats Mini-Card */}
        <aside className="lg:col-span-4 bg-white border border-[#E7E5E4] rounded-2xl p-6 shadow-[0_2px_10px_rgba(28,25,23,0.04)] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                <span className="text-sm font-bold text-[#1C1917]">Your Standing</span>
              </div>
              <span className="text-xs font-mono font-semibold text-[#0F766E]">
                {rank.title}
              </span>
            </div>

            {/* 3 Core Stat Figures */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
                <div className="text-[11px] font-medium text-[#57534E]">Accuracy</div>
                <div className="text-xl font-extrabold font-mono text-[#1C1917] tabular-nums mt-1">
                  {overallAccuracy}%
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
                <div className="text-[11px] font-medium text-[#57534E]">Best Streak</div>
                <div className="flex items-center gap-1 text-xl font-extrabold font-mono text-[#1C1917] tabular-nums mt-1">
                  <Flame className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>{progress.bestStreak}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4]">
                <div className="text-[11px] font-medium text-[#57534E]">Total XP</div>
                <div className="text-xl font-extrabold font-mono text-[#0F766E] tabular-nums mt-1">
                  {progress.totalXp}
                </div>
              </div>
            </div>
          </div>

          {/* Rank Progress Bar */}
          <div className="space-y-2 pt-3 border-t border-[#E7E5E4]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#57534E]">
                {rank.nextTitle ? `Progress to ${rank.nextTitle}` : 'Top Rank Reached'}
              </span>
              <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                {rank.nextTitle ? `${rank.xpToNext} XP left` : '100%'}
              </span>
            </div>
            <div className="h-2 w-full bg-[#EFECE6] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F766E] origin-left transition-transform duration-300"
                style={{ transform: `scaleX(${Math.max(0.04, rank.progressPercent / 100)})` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#57534E] tabular-nums">
              <span>{progress.masteredQuestionIds.length}/{questions.length} mastered</span>
              <span>{progress.quizzesCompleted} quizzes completed</span>
            </div>
          </div>
        </aside>
      </section>

      {/* Custom Quiz Builder Strip */}
      <section
        aria-label="Custom quiz builder"
        className="bg-white border border-[#E7E5E4] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(28,25,23,0.04)] space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#F0FDFA] border border-[#0F766E]/20 text-[#0F766E] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#1C1917]">Custom Quiz Builder</h2>
              <p className="text-xs text-[#57534E]">
                Configure topic, difficulty, and sprint length for a focused session.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-[#57534E] tabular-nums">
            Ready: {availableCustomCount} questions
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Topic Selector */}
          <div className="lg:col-span-5 space-y-1.5">
            <label
              htmlFor="custom-topic"
              className="block text-xs font-semibold text-[#57534E]"
            >
              Topic
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCustomTopic('all')}
                aria-pressed={customTopic === 'all'}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all whitespace-nowrap ${
                  customTopic === 'all'
                    ? 'bg-[#0F766E] border-[#0F766E] text-white shadow-xs'
                    : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                All Topics
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCustomTopic(c.id)}
                  aria-pressed={customTopic === c.id}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all whitespace-nowrap ${
                    customTopic === c.id
                      ? 'bg-[#0F766E] border-[#0F766E] text-white shadow-xs'
                      : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {c.shortTitle}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="lg:col-span-3 space-y-1.5">
            <span className="block text-xs font-semibold text-[#57534E]">Difficulty</span>
            <div
              role="group"
              aria-label="Custom quiz difficulty"
              className="inline-flex p-1 bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg w-full justify-between"
            >
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setCustomDifficulty(diff)}
                  aria-pressed={customDifficulty === diff}
                  className={`flex-1 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    customDifficulty === diff
                      ? 'bg-white text-[#1C1917] shadow-xs border border-[#E7E5E4]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {/* Length Selector */}
          <div className="lg:col-span-2 space-y-1.5">
            <span className="block text-xs font-semibold text-[#57534E]">Length</span>
            <div
              role="group"
              aria-label="Custom quiz length"
              className="inline-flex p-1 bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg w-full justify-between"
            >
              {LENGTH_OPTIONS.map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setCustomLength(len)}
                  aria-pressed={customLength === len}
                  className={`flex-1 px-2 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    customLength === len
                      ? 'bg-white text-[#1C1917] shadow-xs border border-[#E7E5E4]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {len}Q
                </button>
              ))}
            </div>
          </div>

          {/* Launch Custom Quiz CTA */}
          <div className="lg:col-span-2">
            <button
              type="button"
              disabled={availableCustomCount === 0}
              onClick={() => onStartCustom(customTopic, customDifficulty, customLength)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1C1917] hover:bg-[#292524] active:scale-[0.98] disabled:opacity-40 rounded-lg transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Start ({availableCustomCount})</span>
            </button>
          </div>
        </div>
      </section>

      {/* 5-Category Bento Grid */}
      <section aria-label="Category tracks" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
              Subject Tracks
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              10 realistic questions per track with conceptual hints, lifelines, and mastery tracking.
            </p>
          </div>
          <span className="text-xs font-mono text-[#57534E] tabular-nums">
            5 Tracks · {questions.length} Total Questions
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat, idx) => {
            const Icon = getCategoryIcon(cat.icon);
            const catQuestions = questions.filter((q) => q.category === cat.id);
            const masteredCount = catQuestions.filter((q) =>
              progress.masteredQuestionIds.includes(q.id)
            ).length;
            const masteryPercent =
              catQuestions.length > 0
                ? Math.round((masteredCount / catQuestions.length) * 100)
                : 0;

            // Make the first card span 2 columns on lg for a true Bento Grid rhythm (2+1, then 1+1+1)
            const spanClass = idx === 0 ? 'lg:col-span-2' : '';

            return (
              <article
                key={cat.id}
                className={`bg-white border border-[#E7E5E4] rounded-2xl p-6 shadow-[0_2px_8px_rgba(28,25,23,0.03)] hover:border-[#0F766E]/45 hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between gap-5 ${spanClass}`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/20 text-[#0F766E] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#1C1917] leading-snug">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-[#57534E]">{cat.subtitle}</p>
                      </div>
                    </div>

                    <span className="font-mono text-xs font-semibold text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
                      {catQuestions.length} Qs
                    </span>
                  </div>

                  <p className="text-sm text-[#57534E] leading-relaxed">{cat.description}</p>

                  <div className="text-xs text-[#57534E]">
                    {cat.topics.join(' · ')}
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E7E5E4]">
                  {/* Mastery Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#57534E] font-medium">Mastery</span>
                      <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                        {masteredCount}/{catQuestions.length} ({masteryPercent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#EFECE6] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F766E] origin-left transition-transform duration-300"
                        style={{
                          transform: `scaleX(${masteryPercent > 0 ? Math.max(0.05, masteryPercent / 100) : 0})`,
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartCategory(cat.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#0F766E]/25 rounded-xl hover:bg-[#0F766E] hover:text-white active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                  >
                    <span>Launch Track</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
