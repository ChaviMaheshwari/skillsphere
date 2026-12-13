import React, { useEffect, useState } from 'react';
import { Contract, Milestone, TimelineItemData } from '../../types';
import { ProgressBar } from './ProgressBar';
import { ProjectTimeline } from './ProjectTimeline';
import { MilestoneTracker } from './MilestoneTracker';
import { ProgressBadge } from './ProgressBadge';
import {
  fetchContractProgressApi,
  updateContractProgressApi,
  updateContractStageApi,
  submitMilestoneApi,
  approveMilestoneApi,
  requestMilestoneRevisionApi,
} from '../../services/api';
import {
  Sparkles,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  RotateCcw,
  UserCheck,
  Briefcase,
  Layers,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Award,
} from 'lucide-react';

interface ProjectProgressTrackerProps {
  contractId: string;
  role: 'client' | 'freelancer' | 'admin' | string;
  onUpdate?: () => void;
}

export const ProjectProgressTracker: React.FC<ProjectProgressTrackerProps> = ({
  contractId,
  role,
  onUpdate,
}) => {
  const [contract, setContract] = useState<Contract | null>(null);
  const [progress, setProgress] = useState<number>(20);
  const [currentStage, setCurrentStage] = useState<string>('Work Started');
  const [timeline, setTimeline] = useState<TimelineItemData[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [estimatedCompletion, setEstimatedCompletion] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [updating, setUpdating] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'milestones' | 'timeline'>('overview');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadProgressData = async () => {
    try {
      setLoading(true);
      const res = await fetchContractProgressApi(contractId);
      if (res.success) {
        setProgress(res.progress || 20);
        setCurrentStage(res.currentStage || 'Work Started');
        setTimeline(res.timeline || []);
        setMilestones(res.milestones || []);
        setEstimatedCompletion(res.estimatedCompletion || '14 Days');
        if (res.contract) setContract(res.contract);
      }
    } catch (err) {
      console.error('Error loading contract progress:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (contractId) {
      loadProgressData();
    }
  }, [contractId]);

  const handleMilestoneAction = async (
    action: 'start' | 'submit' | 'approve' | 'revision',
    milestoneId: string,
    data?: any
  ) => {
    try {
      setUpdating(true);
      let res: any;

      if (action === 'submit') {
        res = await submitMilestoneApi(milestoneId, {
          contractId,
          title: data?.title,
          description: data?.description,
          githubUrl: data?.githubUrl,
          demoUrl: data?.demoUrl,
          uploadedFiles: data?.uploadedFiles,
          additionalNotes: data?.additionalNotes,
          notes: data?.notes,
        });
      } else if (action === 'approve') {
        res = await approveMilestoneApi(milestoneId, contractId);
      } else if (action === 'revision') {
        res = await requestMilestoneRevisionApi(
          milestoneId,
          contractId,
          data?.revisionReason || data?.notes || 'Revision requested by client'
        );
      } else {
        res = await updateContractProgressApi(contractId, {
          milestoneId,
          action,
          updatedBy: role === 'client' ? 'Client' : 'Freelancer',
          ...data,
        });
      }

      if (res && res.success) {
        setFeedback({
          type: 'success',
          msg: res.message || `Milestone action '${action}' completed successfully!`,
        });
        await loadProgressData();
        if (onUpdate) onUpdate();
      } else {
        setFeedback({ type: 'error', msg: res?.message || 'Action failed' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.message || 'Failed to update progress' });
    } finally {
      setUpdating(false);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleAdvanceStage = async (nextStage: string) => {
    try {
      setUpdating(true);
      const res = await updateContractStageApi(
        contractId,
        nextStage,
        'Manual stage advancement by user.',
        role === 'client' ? 'Client' : 'Freelancer'
      );
      if (res.success) {
        setFeedback({ type: 'success', msg: `Project stage advanced to '${nextStage}'!` });
        await loadProgressData();
        if (onUpdate) onUpdate();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.message || 'Failed to advance stage' });
    } finally {
      setUpdating(false);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center bg-[#181245]/90 border border-purple-900/40 rounded-3xl space-y-3">
        <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
        <p className="text-xs text-gray-300 font-medium">Loading real-time project progress tracking...</p>
      </div>
    );
  }

  // Calculated helper statistics
  const currentMilestone = milestones.find((m) => m.status === 'In Progress' || m.status === 'Submitted') || milestones[0];
  const pendingMilestone = milestones.find((m) => m.status === 'Submitted');
  const completedMilestonesCount = milestones.filter((m) => m.status === 'Approved' || m.status === 'Released').length;
  const remainingWorkPct = Math.max(0, 100 - progress);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between border shadow-xl ${
            feedback.type === 'success'
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
              : 'bg-rose-950/80 text-rose-300 border-rose-500/40'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            {feedback.msg}
          </div>
          <button onClick={() => setFeedback(null)} className="text-gray-400 hover:text-white">
            ✕
          </button>
        </div>
      )}

      {/* Main Animated Progress Bar Header */}
      <ProgressBar percentage={progress} currentStage={currentStage} />

      {/* View Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
        <div className="flex items-center gap-2 bg-[#120d36] p-1 rounded-xl border border-purple-900/30">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'overview'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Overview & Metrics
          </button>
          <button
            onClick={() => setActiveTab('milestones')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'milestones'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Milestones ({milestones.length})
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'timeline'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Full Timeline (15 Stages)
          </button>
        </div>

        <button
          onClick={loadProgressData}
          disabled={updating}
          className="p-2 rounded-xl bg-purple-950/60 border border-purple-800/40 hover:bg-purple-900 text-purple-300 transition-all flex items-center gap-1.5 text-xs font-semibold"
          title="Refresh real-time progress"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${updating ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & ROLE SPECIFIC DASHBOARD VIEWS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* CLIENT SPECIFIC TRACKER CARDS */}
          {role === 'client' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-[#181245]/80 border border-purple-900/40 rounded-2xl p-5 shadow-xl space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Current Stage</span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{currentStage}</h4>
                  <ProgressBadge status={currentStage} size="sm" />
                </div>
                <p className="text-xs text-gray-400">Track real-time workflow status across 15 project milestones.</p>
              </div>

              <div className="bg-[#181245]/80 border border-purple-900/40 rounded-2xl p-5 shadow-xl space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Active Milestone</span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-purple-300 truncate max-w-[180px]">
                    {currentMilestone?.title || 'Milestone 1'}
                  </h4>
                  <span className="text-xs font-black text-emerald-400">₹{currentMilestone?.amount?.toLocaleString('en-IN')}</span>
                </div>
                <p className="text-xs text-gray-400">Due by {currentMilestone?.dueDate || 'Upcoming'}</p>
              </div>

              <div className="bg-[#181245]/80 border border-amber-900/40 rounded-2xl p-5 shadow-xl space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Pending Approval</span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-amber-300">
                    {pendingMilestone ? '1 Deliverable Awaiting Review' : 'None Pending'}
                  </h4>
                  {pendingMilestone && (
                    <button
                      onClick={() => setActiveTab('milestones')}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold"
                    >
                      Review Now
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-400">Est. Completion: {estimatedCompletion || '14 Days'}</p>
              </div>
            </div>
          )}

          {/* FREELANCER SPECIFIC TRACKER CARDS */}
          {role === 'freelancer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-[#181245]/80 border border-purple-900/40 rounded-2xl p-5 shadow-xl space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Next Task</span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white truncate max-w-[180px]">
                    {currentMilestone?.title || 'Complete Milestone Deliverables'}
                  </h4>
                  <ProgressBadge status={currentMilestone?.status || 'In Progress'} size="sm" />
                </div>
                <p className="text-xs text-gray-400">Due Date: {currentMilestone?.dueDate}</p>
              </div>

              <div className="bg-[#181245]/80 border border-purple-900/40 rounded-2xl p-5 shadow-xl space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Remaining Work</span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-indigo-300">{remainingWorkPct}% Remaining</h4>
                  <span className="text-xs font-semibold text-gray-400">{completedMilestonesCount} of {milestones.length} Completed</span>
                </div>
                <p className="text-xs text-gray-400">Est. Completion: {estimatedCompletion || '14 Days'}</p>
              </div>

              <div className="bg-[#181245]/80 border border-emerald-900/40 rounded-2xl p-5 shadow-xl space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Next Payout</span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-emerald-400">₹{currentMilestone?.amount?.toLocaleString('en-IN')}</h4>
                  <span className="text-[10px] text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    Escrow Protected
                  </span>
                </div>
                <p className="text-xs text-gray-400">Funds locked safely in platform Escrow</p>
              </div>
            </div>
          )}

          {/* Quick Action Stage Selector */}
          <div className="bg-[#181245]/80 border border-purple-900/40 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" /> Advance Project Stage
              </h4>
              <span className="text-[11px] text-gray-400">Auto-synced with milestones & notifications</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleAdvanceStage('Work Started')}
                className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-800 border border-purple-800/40 text-xs font-semibold text-purple-200"
              >
                1. Work Started
              </button>
              <button
                onClick={() => handleAdvanceStage('Milestone 1 Submitted')}
                className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-800 border border-purple-800/40 text-xs font-semibold text-purple-200"
              >
                2. Submit M1
              </button>
              <button
                onClick={() => handleAdvanceStage('Milestone 1 Approved')}
                className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-800 border border-purple-800/40 text-xs font-semibold text-purple-200"
              >
                3. Approve M1
              </button>
              <button
                onClick={() => handleAdvanceStage('Milestone 2 Submitted')}
                className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-800 border border-purple-800/40 text-xs font-semibold text-purple-200"
              >
                4. Submit M2
              </button>
              <button
                onClick={() => handleAdvanceStage('Milestone 2 Approved')}
                className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-800 border border-purple-800/40 text-xs font-semibold text-purple-200"
              >
                5. Approve M2
              </button>
              <button
                onClick={() => handleAdvanceStage('Final Review')}
                className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-800 border border-purple-800/40 text-xs font-semibold text-purple-200"
              >
                6. Final Review
              </button>
              <button
                onClick={() => handleAdvanceStage('Project Completed')}
                className="px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-800 border border-emerald-500/40 text-xs font-bold text-emerald-300"
              >
                7. Complete Project
              </button>
            </div>
          </div>

          {/* Embedded Recent Timeline Preview */}
          <ProjectTimeline timeline={timeline.slice(0, 6)} currentStage={currentStage} />
        </div>
      )}

      {/* TAB 2: MILESTONES TRACKER */}
      {activeTab === 'milestones' && (
        <MilestoneTracker
          milestones={milestones}
          role={role}
          contractId={contractId}
          onAction={handleMilestoneAction}
          onMilestonesUpdated={loadProgressData}
        />
      )}

      {/* TAB 3: FULL TIMELINE */}
      {activeTab === 'timeline' && (
        <ProjectTimeline timeline={timeline} currentStage={currentStage} />
      )}
    </div>
  );
};
