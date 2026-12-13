import React from 'react';
import { CheckCircle2, Clock, AlertCircle, PlayCircle, Send, ShieldCheck, Sparkles } from 'lucide-react';

interface ProgressBadgeProps {
  status: 'Pending' | 'In Progress' | 'Submitted' | 'Approved' | 'Released' | 'Revision Requested' | 'Completed' | string;
  size?: 'sm' | 'md' | 'lg';
}

export const ProgressBadge: React.FC<ProgressBadgeProps> = ({ status, size = 'md' }) => {
  const normStatus = (status || '').toLowerCase();

  let colorClasses = 'bg-slate-800/80 text-slate-300 border-slate-700/60';
  let Icon = Clock;

  if (normStatus.includes('completed') || normStatus.includes('approved') || normStatus.includes('released')) {
    colorClasses = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-emerald-950/20';
    Icon = normStatus.includes('released') ? ShieldCheck : CheckCircle2;
  } else if (normStatus.includes('in progress') || normStatus.includes('work started') || normStatus.includes('current')) {
    colorClasses = 'bg-blue-500/10 text-blue-400 border-blue-500/30 shadow-blue-950/20';
    Icon = PlayCircle;
  } else if (normStatus.includes('submitted') || normStatus.includes('review') || normStatus.includes('waiting')) {
    colorClasses = 'bg-amber-500/10 text-amber-400 border-amber-500/30 shadow-amber-950/20';
    Icon = Send;
  } else if (normStatus.includes('revision')) {
    colorClasses = 'bg-rose-500/10 text-rose-400 border-rose-500/30 shadow-rose-950/20';
    Icon = AlertCircle;
  } else if (normStatus.includes('escrow') || normStatus.includes('accepted')) {
    colorClasses = 'bg-purple-500/10 text-purple-300 border-purple-500/30 shadow-purple-950/20';
    Icon = Sparkles;
  }

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px] gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3 py-1.5 text-sm gap-2 font-semibold',
  }[size];

  return (
    <span className={`inline-flex items-center rounded-full border shadow-sm font-medium transition-all ${colorClasses} ${sizeClasses}`}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span className="capitalize">{status}</span>
    </span>
  );
};
