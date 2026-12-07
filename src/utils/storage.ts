import { QuizSessionResult, RecentScoreEntry, StoredProgress } from '../types/quiz';

const STORAGE_KEY = 'quizpulse_progress_v1';

const DEFAULT_PROGRESS: StoredProgress = {
  totalXp: 0,
  bestStreak: 0,
  dailyStreak: 0,
  lastDailyCompletedDate: null,
  quizzesCompleted: 0,
  totalQuestionsAnswered: 0,
  totalCorrectAnswers: 0,
  masteredQuestionIds: [],
  bookmarkedQuestionIds: [],
  recentScores: [],
  soundMuted: false,
};

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface RankInfo {
  title: 'Novice' | 'Scholar' | 'Master';
  nextTitle: string | null;
  progressPercent: number;
  xpToNext: number;
}

export function getRankInfo(totalXp: number): RankInfo {
  if (totalXp >= 1500) {
    return {
      title: 'Master',
      nextTitle: null,
      progressPercent: 100,
      xpToNext: 0,
    };
  }
  if (totalXp >= 500) {
    return {
      title: 'Scholar',
      nextTitle: 'Master',
      progressPercent: Math.round(((totalXp - 500) / 1000) * 100),
      xpToNext: 1500 - totalXp,
    };
  }
  return {
    title: 'Novice',
    nextTitle: 'Scholar',
    progressPercent: Math.round((totalXp / 500) * 100),
    xpToNext: 500 - totalXp,
  };
}

export function loadProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;

    // Validate daily streak freshness (reset to 0 if user missed yesterday and today isn't completed)
    const today = getTodayDateString();
    const yesterday = getYesterdayDateString();
    let dailyStreak = parsed.dailyStreak ?? 0;
    const lastDate = parsed.lastDailyCompletedDate ?? null;
    if (lastDate && lastDate !== today && lastDate !== yesterday) {
      dailyStreak = 0;
    }

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      dailyStreak,
      masteredQuestionIds: Array.isArray(parsed.masteredQuestionIds)
        ? parsed.masteredQuestionIds
        : [],
      bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
        ? parsed.bookmarkedQuestionIds
        : [],
      recentScores: Array.isArray(parsed.recentScores) ? parsed.recentScores : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function persist(progress: StoredProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function saveSessionProgress(result: QuizSessionResult): StoredProgress {
  const prev = loadProgress();
  const totalAnsweredInRun = result.answers.length;
  const accuracyPercent =
    totalAnsweredInRun > 0
      ? Math.round((result.correctCount / totalAnsweredInRun) * 100)
      : 0;

  // Merge newly mastered question IDs (any question answered correctly)
  const masteredSet = new Set(prev.masteredQuestionIds);
  result.answers.forEach((ans) => {
    if (ans.isCorrect) {
      masteredSet.add(ans.questionId);
    }
  });

  // Update daily streak if this was the Daily 5 Challenge
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  let nextDailyStreak = prev.dailyStreak;
  let nextLastDailyDate = prev.lastDailyCompletedDate;

  if (result.kind === 'daily') {
    if (prev.lastDailyCompletedDate !== today) {
      nextDailyStreak =
        prev.lastDailyCompletedDate === yesterday ? prev.dailyStreak + 1 : 1;
      nextLastDailyDate = today;
    }
  }

  const newRecentEntry: RecentScoreEntry = {
    id: result.id,
    title: result.title,
    kind: result.kind,
    accuracyPercent,
    correctCount: result.correctCount,
    totalQuestions: totalAnsweredInRun,
    totalXpEarned: result.totalXpEarned,
    completedAt: result.completedAt,
  };

  const next: StoredProgress = {
    ...prev,
    totalXp: prev.totalXp + result.totalXpEarned,
    bestStreak: Math.max(prev.bestStreak, result.maxStreakInRun),
    dailyStreak: nextDailyStreak,
    lastDailyCompletedDate: nextLastDailyDate,
    quizzesCompleted: prev.quizzesCompleted + 1,
    totalQuestionsAnswered: prev.totalQuestionsAnswered + totalAnsweredInRun,
    totalCorrectAnswers: prev.totalCorrectAnswers + result.correctCount,
    masteredQuestionIds: Array.from(masteredSet),
    recentScores: [newRecentEntry, ...prev.recentScores].slice(0, 20),
  };

  persist(next);
  return next;
}

export function toggleBookmark(questionId: string): StoredProgress {
  const prev = loadProgress();
  const exists = prev.bookmarkedQuestionIds.includes(questionId);
  const nextBookmarks = exists
    ? prev.bookmarkedQuestionIds.filter((id) => id !== questionId)
    : [questionId, ...prev.bookmarkedQuestionIds];

  const next: StoredProgress = {
    ...prev,
    bookmarkedQuestionIds: nextBookmarks,
  };
  persist(next);
  return next;
}

export function setSoundMuted(muted: boolean): StoredProgress {
  const prev = loadProgress();
  const next: StoredProgress = { ...prev, soundMuted: muted };
  persist(next);
  return next;
}

export function clearRecentHistory(): StoredProgress {
  const prev = loadProgress();
  const next: StoredProgress = { ...prev, recentScores: [] };
  persist(next);
  return next;
}
