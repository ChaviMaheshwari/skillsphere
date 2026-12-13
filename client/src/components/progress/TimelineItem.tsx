import React from 'react';
import { CheckCircle2, Clock, CircleDot, UserCheck, Calendar } from 'lucide-react';
import { TimelineItemData } from '../../types';

interface TimelineItemProps {
  item: TimelineItemData;
  isLast?: boolean;
}

export const TimelineItem: React.FC<TimelineItemProps> = ({ item, isLast = false }) => {
  const isCompleted = item.status === 'completed';
  const isCurrent = item.status === 'current';

  return (
    <div className="relative flex gap-4">
      {/* Connector line */}
      {!isLast && (
        <div
          className={`absolute left-[17px] top-8 bottom-0 w-0.5 ${
            isCompleted ? 'bg-emerald-500/60' : isCurrent ? 'bg-gradient-to-b from-blue-500 to-purple-900/40' : 'bg-gray-800'
          }`}
        />
      )}

      {/* Stage Node Icon */}
      <div className="relative z-10 flex-shrink-0 mt-1">
        {isCompleted ? (
          <div className="w-9 h-9 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-950/40">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        ) : isCurrent ? (
          <div className="w-9 h-9 rounded-full bg-blue-500/20 border-2 border-blue-400 text-blue-400 flex items-center justify-center shadow-lg shadow-blue-950/50 animate-pulse">
            <CircleDot className="w-5 h-5 animate-spin" />
          </div>
        ) : (
          <div className="w-9 h-9 rounded-full bg-[#181342] border-2 border-gray-700 text-gray-500 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Content Box */}
      <div
        className={`flex-1 rounded-2xl p-4 border transition-all ${
          isCompleted
            ? 'bg-[#181342]/90 border-emerald-500/30 text-white'
            : isCurrent
            ? 'bg-[#1e1756] border-blue-500/50 shadow-xl shadow-blue-950/30 text-white ring-1 ring-blue-400/30'
            : 'bg-[#120f2e]/60 border-gray-800/60 text-gray-400 opacity-60'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className={`text-sm font-bold flex items-center gap-2 ${isCompleted ? 'text-emerald-300' : isCurrent ? 'text-blue-300' : 'text-gray-300'}`}>
              {item.stageName || item.title}
            </h5>
            {item.notes && <p className="text-xs text-gray-300 mt-1 leading-relaxed">{item.notes}</p>}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-gray-400">
            {item.date && item.date !== 'Pending' && (
              <span className="flex items-center gap-1 bg-purple-950/60 px-2.5 py-1 rounded-lg border border-purple-800/40">
                <Calendar className="w-3 h-3 text-purple-400" />
                {item.date} {item.time ? `• ${item.time}` : ''}
              </span>
            )}
            {item.updatedBy && (
              <span className="flex items-center gap-1 bg-purple-950/60 px-2.5 py-1 rounded-lg border border-purple-800/40 text-purple-300">
                <UserCheck className="w-3 h-3" />
                {item.updatedBy}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
