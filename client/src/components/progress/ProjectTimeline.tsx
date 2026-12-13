import React from 'react';
import { TimelineItem } from './TimelineItem';
import { TimelineItemData } from '../../types';
import { GitCommit, Layers } from 'lucide-react';

interface ProjectTimelineProps {
  timeline: TimelineItemData[];
  currentStage?: string;
}

export const ProjectTimeline: React.FC<ProjectTimelineProps> = ({ timeline = [] }) => {
  return (
    <div className="bg-[#181245]/90 border border-purple-900/40 rounded-2xl p-6 shadow-xl backdrop-blur-xl space-y-6">
      <div className="flex items-center justify-between border-b border-purple-900/40 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300">
            <GitCommit className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Project Activity Timeline</h3>
            <p className="text-xs text-gray-400">Sequential roadmap from acceptance to final escrow release</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Completed
          </span>
          <span className="flex items-center gap-1.5 text-blue-400">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" /> Current
          </span>
          <span className="flex items-center gap-1.5 text-gray-500">
            <span className="w-2 h-2 rounded-full bg-gray-600" /> Upcoming
          </span>
        </div>
      </div>

      <div className="space-y-4 pt-2">
        {timeline.map((item, idx) => (
          <TimelineItem key={item.id || idx} item={item} isLast={idx === timeline.length - 1} />
        ))}
      </div>
    </div>
  );
};
