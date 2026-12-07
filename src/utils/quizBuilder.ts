import { CATEGORIES } from '../data/categories';
import {
  CategoryId,
  DifficultyFilter,
  QuizConfig,
  QuizQuestion,
  TopicFilter,
} from '../types/quiz';
import { getTodayDateString } from './storage';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Deterministic hash for Daily 5 selection
function seededShuffle<T>(items: T[], seedStr: string): T[] {
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const rand = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    const j = Math.floor(rand * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildBlitzQuiz(allQuestions: QuizQuestion[]): QuizConfig {
  return {
    kind: 'blitz',
    title: 'Quick Play (60s Blitz)',
    topicFilter: 'all',
    difficulty: 'Mixed',
    questions: shuffleArray(allQuestions),
    isGlobalBlitz: true,
    timed: true,
  };
}

export function buildDailyQuiz(allQuestions: QuizQuestion[]): QuizConfig {
  const today = getTodayDateString();
  // Pick 1 curated question from each of the 5 categories using today's date seed
  const dailyFive: QuizQuestion[] = CATEGORIES.map((cat, idx) => {
    const pool = allQuestions.filter((q) => q.category === cat.id);
    const shuffled = seededShuffle(pool, `${today}-${cat.id}-${idx}`);
    return shuffled[0];
  }).filter(Boolean);

  return {
    kind: 'daily',
    title: 'Daily 5-Question Challenge',
    topicFilter: 'all',
    difficulty: 'Mixed',
    questions: dailyFive,
    isGlobalBlitz: false,
    timed: true,
  };
}

export function getMatchingQuestionPool(
  allQuestions: QuizQuestion[],
  topic: TopicFilter,
  difficulty: DifficultyFilter
): QuizQuestion[] {
  return allQuestions.filter((q) => {
    const matchTopic = topic === 'all' || q.category === topic;
    const matchDiff = difficulty === 'Mixed' || q.difficulty === difficulty;
    return matchTopic && matchDiff;
  });
}

export function buildCustomQuiz(
  allQuestions: QuizQuestion[],
  topic: TopicFilter,
  difficulty: DifficultyFilter,
  length: 5 | 10 | 15
): QuizConfig {
  const pool = getMatchingQuestionPool(allQuestions, topic, difficulty);
  const shuffled = shuffleArray(pool);
  const selected = shuffled.slice(0, Math.min(length, shuffled.length));

  const topicLabel =
    topic === 'all'
      ? 'All Topics'
      : CATEGORIES.find((c) => c.id === topic)?.title ?? 'Custom Quiz';

  return {
    kind: topic === 'all' ? 'custom' : 'category',
    title: topic === 'all' ? `Custom Sprint · ${difficulty}` : topicLabel,
    topicFilter: topic,
    difficulty,
    questions: selected,
    isGlobalBlitz: false,
    timed: true,
  };
}

export function buildCategoryQuiz(
  allQuestions: QuizQuestion[],
  categoryId: CategoryId,
  difficulty: DifficultyFilter = 'Mixed'
): QuizConfig {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  const pool = getMatchingQuestionPool(allQuestions, categoryId, difficulty);
  return {
    kind: 'category',
    title: cat?.title ?? 'Category Quiz',
    topicFilter: categoryId,
    difficulty,
    questions: shuffleArray(pool),
    isGlobalBlitz: false,
    timed: true,
  };
}
