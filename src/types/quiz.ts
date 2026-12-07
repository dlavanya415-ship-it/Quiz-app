export type CategoryId =
  | 'web-development'
  | 'python-dsa'
  | 'artificial-intelligence'
  | 'java-fullstack'
  | 'general-tech';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type DifficultyFilter = 'Mixed' | Difficulty;
export type TopicFilter = 'all' | CategoryId;

export type QuizModeKind = 'blitz' | 'daily' | 'custom' | 'category';

export interface QuizQuestion {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  question: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctAnswerIndex: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
}

export interface CategoryMeta {
  id: CategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  topics: string[];
  icon: 'Globe' | 'Code2' | 'BrainCircuit' | 'Layers' | 'Cpu';
}

export interface AnswerRecord {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
  timedOut: boolean;
  timeSpentSeconds: number;
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  totalPoints: number;
}

export interface QuizConfig {
  kind: QuizModeKind;
  title: string;
  topicFilter: TopicFilter;
  difficulty: DifficultyFilter;
  questions: QuizQuestion[];
  isGlobalBlitz: boolean;
  timed: boolean;
}

export interface QuizSessionResult {
  id: string;
  kind: QuizModeKind;
  title: string;
  topicFilter: TopicFilter;
  difficulty: DifficultyFilter;
  questions: QuizQuestion[];
  answers: AnswerRecord[];
  baseXp: number;
  speedBonusXp: number;
  streakBonusXp: number;
  totalXpEarned: number;
  correctCount: number;
  maxStreakInRun: number;
  averageTimeSeconds: number;
  completedAt: string;
}

export interface RecentScoreEntry {
  id: string;
  title: string;
  kind: QuizModeKind;
  accuracyPercent: number;
  correctCount: number;
  totalQuestions: number;
  totalXpEarned: number;
  completedAt: string;
}

export interface StoredProgress {
  totalXp: number;
  bestStreak: number;
  dailyStreak: number;
  lastDailyCompletedDate: string | null; // YYYY-MM-DD
  quizzesCompleted: number;
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  masteredQuestionIds: string[];
  bookmarkedQuestionIds: string[];
  recentScores: RecentScoreEntry[];
  soundMuted: boolean;
}
