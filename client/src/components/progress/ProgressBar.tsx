import React from 'react';
import { Sparkles, Trophy, CheckCircle2 } from 'lucide-react';

interface ProgressBarProps {
  percentage: number;
  currentStage?: string;
  showLabels?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  currentStage = 'Work Started',
  showLabels = true,
}) => {
  const clampedProgress = Math.min(100, Math.max(0, percentage));

  const milestones = [
    { label: 'Accepted', pct: 5 },
    { label: 'Escrow', pct: 10 },
    { label: 'Started', pct: 20 },
    { label: 'M1 Done', pct: 40 },
    { label: 'M2 Done', pct: 60 },
    { label: 'M3 Done', pct: 80 },
    { label: 'Released', pct: 95 },
    { label: 'Completed', pct: 100 },
  ];

  return (
    <div className="w-full bg-[#181245]/90 border border-purple-900/40 rounded-2xl p-5 shadow-xl backdrop-blur-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Project Progress</span>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              {currentStage}
              {clampedProgress === 100 && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  <Trophy className="w-3 h-3" /> Fully Delivered
                </span>
              )}
            </h4>
          </div>
        </div>

        <div className="text-right">
          <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-emerald-400">
            {clampedProgress}%
          </div>
          <span className="text-[10px] text-gray-400 font-medium">Overall Completion</span>
        </div>
      </div>

      {/* Progress Track */}
      <div className="relative pt-2 pb-1">
        <div className="w-full h-3.5 bg-purple-950/80 rounded-full overflow-hidden p-0.5 border border-purple-800/40 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-500 to-emerald-400 transition-all duration-700 ease-out shadow-lg relative"
            style={{ width: `${clampedProgress}%` }}
          >
            {/* Shimmer Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
          </div>
        </div>

        {/* Milestone Tick Markers */}
        {showLabels && (
          <div className="relative mt-3 hidden sm:flex justify-between text-[10px] font-semibold text-gray-400">
            {milestones.map((m) => {
              const isReached = clampedProgress >= m.pct;
              return (
                <div key={m.pct} className="flex flex-col items-center">
                  <div
                    className={`w-2 h-2 rounded-full mb-1 transition-all ${
                      isReached ? 'bg-emerald-400 ring-2 ring-emerald-500/30 scale-125' : 'bg-gray-700'
                    }`}
                  />
                  <span className={isReached ? 'text-purple-300 font-bold' : 'text-gray-500'}>
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
