import React from 'react';
import { Award, Flame, History, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { getRankInfo } from '../utils/storage';

interface HeaderProps {
  currentScreen: 'home' | 'quiz' | 'results';
  totalXp: number;
  dailyStreak: number;
  soundMuted: boolean;
  recentCount: number;
  onGoHome: () => void;
  onToggleMute: () => void;
  onOpenRecentScores: () => void;
  onExitQuiz: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentScreen,
  totalXp,
  dailyStreak,
  soundMuted,
  recentCount,
  onGoHome,
  onToggleMute,
  onOpenRecentScores,
  onExitQuiz,
}) => {
  const rank = getRankInfo(totalXp);

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E7E5E4]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={currentScreen === 'quiz' ? onExitQuiz : onGoHome}
          className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-extrabold tracking-tight text-[#1C1917] hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 rounded-lg"
        >
          <span className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shadow-xs shrink-0">
            <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
          </span>
          <span>QuizPulse</span>
        </button>

        {/* Live XP, Rank, Daily Streak, Sound & Drawer Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Live XP & Rank */}
          <div
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E7E5E4] rounded-lg shadow-[0_1px_2px_rgba(28,25,23,0.03)] whitespace-nowrap shrink-0"
            title={`Rank: ${rank.title} (${totalXp} XP)`}
          >
            <Award className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#1C1917]">{rank.title}</span>
            <span className="text-[#D6D3D1]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-mono font-semibold text-[#0F766E] tabular-nums">
              {totalXp.toLocaleString()} XP
            </span>
          </div>

          {/* Daily Streak */}
          <div
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-white border border-[#E7E5E4] rounded-lg shadow-[0_1px_2px_rgba(28,25,23,0.03)] whitespace-nowrap shrink-0"
            title={`Daily Streak: ${dailyStreak} day${dailyStreak === 1 ? '' : 's'}`}
          >
            <Flame
              className={`w-4 h-4 shrink-0 ${
                dailyStreak > 0 ? 'text-[#F59E0B] fill-[#F59E0B]/20' : 'text-[#A8A29E]'
              }`}
              aria-hidden="true"
            />
            <span className="text-xs font-mono font-bold text-[#1C1917] tabular-nums">
              {dailyStreak}d
            </span>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
            className="w-9 h-9 inline-flex items-center justify-center bg-white border border-[#E7E5E4] rounded-lg text-[#57534E] hover:text-[#1C1917] hover:border-[#D6D3D1] active:scale-[0.98] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-[#A8A29E]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            )}
          </button>

          {/* Recent Scores Drawer or Exit Quiz */}
          {currentScreen === 'quiz' ? (
            <button
              type="button"
              onClick={onExitQuiz}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#57534E] bg-white border border-[#E7E5E4] rounded-lg hover:text-[#1C1917] hover:border-[#D6D3D1] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Exit</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRecentScores}
              className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1C1917] bg-white border border-[#E7E5E4] rounded-lg hover:border-[#0F766E]/50 hover:text-[#0F766E] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <History className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">Recent Scores</span>
              {recentCount > 0 && (
                <span className="font-mono text-[11px] font-semibold text-[#57534E] tabular-nums">
                  ({recentCount})
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
