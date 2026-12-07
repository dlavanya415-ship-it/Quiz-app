import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Trash2, Trophy, X, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { RecentScoreEntry } from '../types/quiz';

interface RecentScoresDrawerProps {
  isOpen: boolean;
  scores: RecentScoreEntry[];
  onClose: () => void;
  onClearHistory: () => void;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const RecentScoresDrawer: React.FC<RecentScoresDrawerProps> = ({
  isOpen,
  scores,
  onClose,
  onClearHistory,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Recent quiz scores">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1C1917]/30 backdrop-blur-[2px]"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-[#FAF8F5] border-l border-[#E7E5E4] shadow-2xl flex flex-col h-full z-10"
          >
            <div className="px-6 py-5 bg-white border-b border-[#E7E5E4] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#1C1917]">Recent Scores</h2>
                <p className="text-xs text-[#57534E]">
                  Last {scores.length} completed {scores.length === 1 ? 'session' : 'sessions'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close recent scores drawer"
                className="w-8 h-8 rounded-lg border border-[#E7E5E4] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-[#FAF8F5] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {scores.length === 0 ? (
                <div className="bg-white border border-[#E7E5E4] rounded-xl p-8 text-center space-y-2">
                  <Trophy className="w-8 h-8 text-[#D6D3D1] mx-auto" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#1C1917]">No sessions recorded yet</p>
                  <p className="text-xs text-[#57534E]">
                    Complete a Quick Play Blitz, Daily 5, or Category quiz to log your XP and accuracy.
                  </p>
                </div>
              ) : (
                scores.map((entry) => {
                  const isHigh = entry.accuracyPercent >= 80;
                  return (
                    <div
                      key={entry.id}
                      className="bg-white border border-[#E7E5E4] rounded-xl p-4 shadow-[0_1px_2px_rgba(28,25,23,0.03)] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534E]">
                            {entry.kind === 'blitz' && (
                              <Zap className="w-3 h-3 text-[#F59E0B]" aria-hidden="true" />
                            )}
                            {entry.kind === 'daily' && (
                              <Calendar className="w-3 h-3 text-[#0F766E]" aria-hidden="true" />
                            )}
                            <span>{formatRelativeTime(entry.completedAt)}</span>
                          </div>
                          <h3 className="text-sm font-bold text-[#1C1917] truncate mt-0.5">
                            {entry.title}
                          </h3>
                        </div>

                        <span
                          className={`text-sm font-mono font-bold tabular-nums shrink-0 ${
                            isHigh ? 'text-[#10B981]' : 'text-[#0F766E]'
                          }`}
                        >
                          {entry.accuracyPercent}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#E7E5E4] text-xs text-[#57534E] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {entry.correctCount}/{entry.totalQuestions} correct
                        </span>
                        <span className="font-mono font-semibold text-[#D97706]">
                          +{entry.totalXpEarned} XP
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {scores.length > 0 && (
              <div className="p-4 bg-white border-t border-[#E7E5E4] flex items-center justify-between gap-3">
                {confirmClear ? (
                  <>
                    <span className="text-xs font-medium text-[#EF4444]">
                      Clear recent list?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-3 py-1.5 text-xs font-medium text-[#57534E] bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClearHistory();
                          setConfirmClear(false);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#EF4444] rounded-lg"
                      >
                        Clear
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#57534E] bg-[#FAF8F5] border border-[#E7E5E4] rounded-lg hover:text-[#EF4444] hover:border-[#EF4444]/40 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear Recent Scores</span>
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
