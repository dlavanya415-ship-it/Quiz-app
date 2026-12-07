import { useCallback, useEffect, useRef, useState } from 'react';
import { CATEGORIES } from './data/categories';
import rawQuestions from './data/questions.json';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { QuizScreen } from './components/QuizScreen';
import { RecentScoresDrawer } from './components/RecentScoresDrawer';
import { ResultsScreen } from './components/ResultsScreen';
import { Toast, ToastMessage } from './components/Toast';
import {
  CategoryId,
  DifficultyFilter,
  QuizConfig,
  QuizQuestion,
  QuizSessionResult,
  StoredProgress,
  TopicFilter,
} from './types/quiz';
import {
  buildBlitzQuiz,
  buildCategoryQuiz,
  buildCustomQuiz,
  buildDailyQuiz,
} from './utils/quizBuilder';
import { playClick } from './utils/sound';
import {
  clearRecentHistory,
  loadProgress,
  saveSessionProgress,
  setSoundMuted,
  toggleBookmark,
} from './utils/storage';

type Screen = 'home' | 'quiz' | 'results';

const QUESTIONS = rawQuestions as QuizQuestion[];

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());
  const [activeConfig, setActiveConfig] = useState<QuizConfig | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [lastResult, setLastResult] = useState<QuizSessionResult | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const launchQuiz = useCallback((config: QuizConfig) => {
    setActiveConfig(config);
    setSessionKey((prev) => prev + 1);
    setExitConfirmOpen(false);
    setDrawerOpen(false);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartBlitz = useCallback(() => {
    playClick(progress.soundMuted);
    launchQuiz(buildBlitzQuiz(QUESTIONS));
  }, [launchQuiz, progress.soundMuted]);

  const handleStartDaily = useCallback(() => {
    playClick(progress.soundMuted);
    launchQuiz(buildDailyQuiz(QUESTIONS));
  }, [launchQuiz, progress.soundMuted]);

  const handleStartCustom = useCallback(
    (topic: TopicFilter, difficulty: DifficultyFilter, length: 5 | 10 | 15) => {
      playClick(progress.soundMuted);
      launchQuiz(buildCustomQuiz(QUESTIONS, topic, difficulty, length));
    },
    [launchQuiz, progress.soundMuted]
  );

  const handleStartCategory = useCallback(
    (categoryId: CategoryId) => {
      playClick(progress.soundMuted);
      launchQuiz(buildCategoryQuiz(QUESTIONS, categoryId, 'Mixed'));
    },
    [launchQuiz, progress.soundMuted]
  );

  const handleCompleteQuiz = useCallback((result: QuizSessionResult) => {
    const updated = saveSessionProgress(result);
    setProgress(updated);
    setLastResult(result);
    setExitConfirmOpen(false);
    setScreen('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePlayAgain = useCallback(() => {
    if (!activeConfig) return;
    if (activeConfig.kind === 'blitz') {
      launchQuiz(buildBlitzQuiz(QUESTIONS));
    } else if (activeConfig.kind === 'daily') {
      launchQuiz(buildDailyQuiz(QUESTIONS));
    } else {
      launchQuiz(
        buildCustomQuiz(
          QUESTIONS,
          activeConfig.topicFilter,
          activeConfig.difficulty,
          (activeConfig.questions.length as 5 | 10 | 15) || 10
        )
      );
    }
  }, [activeConfig, launchQuiz]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !progress.soundMuted;
    const updated = setSoundMuted(nextMuted);
    setProgress(updated);
    if (!nextMuted) {
      playClick(false);
    }
    showToast(nextMuted ? 'Sound effects muted' : 'Sound effects enabled', 'info');
  }, [progress.soundMuted, showToast]);

  const handleToggleBookmark = useCallback((questionId: string) => {
    const updated = toggleBookmark(questionId);
    setProgress(updated);
  }, []);

  const handleClearRecent = useCallback(() => {
    const updated = clearRecentHistory();
    setProgress(updated);
    showToast('Recent scores cleared', 'info');
  }, [showToast]);

  const handleCopyResultCard = useCallback(
    async (summaryText: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(summaryText);
          showToast('Result card copied to clipboard');
          return;
        }
      } catch {
        // Fallback below
      }
      try {
        const textarea = document.createElement('textarea');
        textarea.value = summaryText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('Result card copied to clipboard');
      } catch {
        showToast('Clipboard copy unavailable in this browser', 'info');
      }
    },
    [showToast]
  );

  const handleGoHome = useCallback(() => {
    setExitConfirmOpen(false);
    setScreen('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-dot-grid text-[#1C1917]">
      <Header
        currentScreen={screen}
        totalXp={progress.totalXp}
        dailyStreak={progress.dailyStreak}
        soundMuted={progress.soundMuted}
        recentCount={progress.recentScores.length}
        onGoHome={handleGoHome}
        onToggleMute={handleToggleMute}
        onOpenRecentScores={() => {
          playClick(progress.soundMuted);
          setDrawerOpen(true);
        }}
        onExitQuiz={() => setExitConfirmOpen(true)}
      />

      <div className="flex-1">
        {screen === 'home' && (
          <HomeScreen
            categories={CATEGORIES}
            questions={QUESTIONS}
            progress={progress}
            onStartBlitz={handleStartBlitz}
            onStartDaily={handleStartDaily}
            onStartCustom={handleStartCustom}
            onStartCategory={handleStartCategory}
          />
        )}

        {screen === 'quiz' && activeConfig && (
          <QuizScreen
            key={sessionKey}
            config={activeConfig}
            soundMuted={progress.soundMuted}
            bookmarkedIds={progress.bookmarkedQuestionIds}
            onToggleBookmark={handleToggleBookmark}
            onComplete={handleCompleteQuiz}
            onExit={handleGoHome}
            exitConfirmOpen={exitConfirmOpen}
            onCancelExit={() => setExitConfirmOpen(false)}
          />
        )}

        {screen === 'results' && lastResult && (
          <ResultsScreen
            result={lastResult}
            soundMuted={progress.soundMuted}
            bookmarkedIds={progress.bookmarkedQuestionIds}
            onToggleBookmark={handleToggleBookmark}
            onPlayAgain={handlePlayAgain}
            onQuickPlayNext={handleStartBlitz}
            onGoHome={handleGoHome}
            onCopyResultCard={handleCopyResultCard}
          />
        )}
      </div>

      <footer className="border-t border-[#E7E5E4] bg-[#FAF8F5]/80 py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#57534E]">
          <span>QuizPulse · 50 curated engineering questions across 5 tracks</span>
          <span>Shortcuts: A–D / 1–4 select · F 50:50 · T +10s · H Hint · B Save</span>
        </div>
      </footer>

      <RecentScoresDrawer
        isOpen={drawerOpen}
        scores={progress.recentScores}
        onClose={() => setDrawerOpen(false)}
        onClearHistory={handleClearRecent}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
