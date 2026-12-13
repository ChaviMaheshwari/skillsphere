import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Briefcase,
  MessageSquare,
  CreditCard,
  Bookmark,
  Bell,
  Settings,
  Eye,
  CheckCircle2,
  Clock,
  Inbox,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  FileText,
  Github,
  Globe,
  X,
  RotateCcw,
  Check,
  Download,
  FileCode,
} from 'lucide-react';
import { fetchJobs, fetchContractsApi, fetchSubmissionsApi, approveWorkApi, requestRevisionApi } from '../services/api';
import { Job, Contract, WorkSubmission } from '../types';
import { useAuth } from '../context/AuthContext';
import { ProjectProgressTracker } from '../components/progress/ProjectProgressTracker';
import { Activity } from 'lucide-react';

interface ClientDashboardProps {
  onNavigate: (page: string, extraData?: any) => void;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [clientJobs, setClientJobs] = useState<Job[]>([]);
  const [clientContracts, setClientContracts] = useState<Contract[]>([]);
  const [submissionsList, setSubmissionsList] = useState<WorkSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal & action states
  const [selectedSubmission, setSelectedSubmission] = useState<{ submission: WorkSubmission; contract: Contract } | null>(null);
  const [trackingContract, setTrackingContract] = useState<Contract | null>(null);
  const [revisionContract, setRevisionContract] = useState<Contract | null>(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadClientData() {
      setLoading(true);
      try {
        const [allJobs, contractsList] = await Promise.all([
          fetchJobs(),
          fetchContractsApi({ userId: user?.id, role: 'client' }),
        ]);

        if (user) {
          const myJobs = (allJobs || []).filter((j: Job) => j.clientId === user.id);
          setClientJobs(myJobs);

          const subs = await fetchSubmissionsApi({ clientId: user.id });
          setSubmissionsList(subs || []);
        } else {
          setClientJobs([]);
        }

        setClientContracts(contractsList || []);
      } catch (err) {
        console.error('Error fetching client dashboard data:', err);
      }
      setLoading(false);
    }
    loadClientData();
  }, [user]);

  // Contracts awaiting review (Must NOT include completed/released/approved contracts)
  const submittedWorkContracts = clientContracts.filter((c) => {
    const isCompleted =
      c.projectStatus === 'completed' ||
      c.projectStatus === 'Completed' ||
      c.paymentStatus === 'released' ||
      c.paymentStatus === 'Released';
    if (isCompleted) return false;

    const sub = submissionsList.find((s) => s.contractId === c.id || s.contractId === c.jobId || s.projectId === c.jobId);
    if (sub && (sub.status === 'approved' || sub.status === 'Approved')) return false;

    return (
      c.workSubmitted ||
      c.projectStatus === 'under_review' ||
      c.paymentStatus === 'Waiting for Approval' ||
      c.paymentStatus === 'waiting_for_approval'
    );
  });

  const handleApproveWork = async (contractId: string) => {
    setActionLoadingId(contractId);
    setFeedbackMessage(null);
    try {
      const res = await approveWorkApi(contractId);
      setFeedbackMessage('Work approved! Escrow payment has been released to the freelancer and invoice generated.');

      const targetContract = clientContracts.find((c) => c.id === contractId || c.jobId === contractId);
      const targetJobId = targetContract?.jobId || contractId;

      // 1. Update local clientContracts state immediately
      setClientContracts((prev) =>
        prev.map((c) =>
          c.id === contractId || c.jobId === contractId
            ? {
                ...c,
                projectStatus: 'completed',
                paymentStatus: 'released',
                workSubmitted: false,
              }
            : c
        )
      );

      // 2. Update local submissionsList state immediately
      setSubmissionsList((prev) =>
        prev.map((s) =>
          s.contractId === contractId || s.contractId === targetJobId || s.projectId === targetJobId || s.id === contractId
            ? { ...s, status: 'approved' }
            : s
        )
      );

      // 3. Update local clientJobs state immediately
      setClientJobs((prev) =>
        prev.map((j) =>
          j.id === targetJobId || j.id === contractId
            ? { ...j, status: 'Completed' }
            : j
        )
      );

      // 4. Refetch latest data from backend to ensure absolute synchronization
      if (user) {
        const [updatedContracts, updatedJobs, updatedSubmissions] = await Promise.all([
          fetchContractsApi({ userId: user.id, role: 'client' }),
          fetchJobs(),
          fetchSubmissionsApi({ clientId: user.id }),
        ]);

        if (updatedContracts) setClientContracts(updatedContracts);
        if (updatedJobs && user) {
          const filteredJobs = updatedJobs.filter((j: any) => j.clientId === user.id || j.clientName === user.name);
          setClientJobs(filteredJobs);
        }
        if (updatedSubmissions) setSubmissionsList(updatedSubmissions);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to approve work');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRequestRevisionSubmit = async () => {
    if (!revisionContract) return;
    setActionLoadingId(revisionContract.id);
    try {
      await requestRevisionApi(revisionContract.id, revisionNotes);
      setFeedbackMessage('Revision request sent to the freelancer.');
      
      // Update local state
      setClientContracts((prev) =>
        prev.map((c) =>
          c.id === revisionContract.id || c.jobId === revisionContract.id
            ? { ...c, projectStatus: 'revision_requested' }
            : c
        )
      );
      setRevisionContract(null);
      setRevisionNotes('');
    } catch (err: any) {
      alert(err.message || 'Failed to request revision');
    } finally {
      setActionLoadingId(null);
    }
  };

  const activeJobsCount = clientJobs.filter((j) => j.status === 'Open' || j.status === 'Active' || j.status === 'In Progress').length;
  
  const completedContractsCount = clientContracts.filter(
    (c) => c.projectStatus === 'completed' || c.projectStatus === 'Completed' || c.paymentStatus === 'released' || c.paymentStatus === 'Released'
  ).length;

  const completedJobsCount = Math.max(
    clientJobs.filter((j) => j.status === 'Completed' || j.status === 'completed').length,
    completedContractsCount
  );

  const totalProposalsCount = clientJobs.reduce((sum, j) => sum + (j.proposalsCount || 0), 0);

  const pendingReviewContracts = clientContracts.filter((c) => {
    const isCompleted =
      c.projectStatus === 'completed' ||
      c.projectStatus === 'Completed' ||
      c.paymentStatus === 'released' ||
      c.paymentStatus === 'Released';
    if (isCompleted) return false;

    const sub = submissionsList.find((s) => s.contractId === c.id || s.contractId === c.jobId || s.projectId === c.jobId);
    if (sub && (sub.status === 'approved' || sub.status === 'Approved')) return false;

    return (
      c.projectStatus === 'under_review' ||
      c.paymentStatus === 'Waiting for Approval' ||
      c.paymentStatus === 'waiting_for_approval' ||
      c.workSubmitted
    );
  });

  const sidebarItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Post a Job', icon: PlusCircle, action: () => onNavigate('post-job') },
    { name: 'My Jobs', icon: Briefcase },
    { name: 'Messages', icon: MessageSquare, action: () => onNavigate('chat') },
    { name: 'Payments', icon: CreditCard, action: () => onNavigate('payment') },
    { name: 'Saved Freelancers', icon: Bookmark },
    { name: 'Notifications', icon: Bell },
    { name: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white flex">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#120e38] border-r border-purple-900/30 p-6 hidden md:block space-y-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-black text-white text-xs">
            SS
          </div>
          <span className="text-sm font-extrabold tracking-wider text-white">SKILLSPHERE</span>
        </div>

        <nav className="space-y-1.5 text-xs font-semibold">
          {sidebarItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = activeTab === item.name;
            return (
              <button
                key={idx}
                onClick={() => {
                  setActiveTab(item.name);
                  if (item.action) item.action();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all ${isActive ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'text-gray-400 hover:text-white hover:bg-purple-950/40'}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Dashboard Content */}
      <main className="flex-1 p-6 md:p-10 space-y-8 overflow-x-hidden">
        
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white">Welcome back, {user?.name || 'Client'}</h1>
            <p className="text-xs text-gray-400">Manage your posted jobs, active contracts, and work submissions.</p>
          </div>

          <button
            onClick={() => onNavigate('post-job')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:opacity-90 transition-all flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" /> Post a Job
          </button>
        </div>

        {/* Feedback Message Alert */}
        {feedbackMessage && (
          <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{feedbackMessage}</span>
            </div>
            <button onClick={() => setFeedbackMessage(null)} className="text-gray-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* SUBMITTED WORK CARDS (Upwork Style Review Workflow) */}
        {submittedWorkContracts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-400 animate-pulse" />
                Submitted Work Awaiting Review ({submittedWorkContracts.length})
              </h2>
              <span className="text-xs text-amber-300 font-semibold bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30">
                Action Required
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {submittedWorkContracts.map((c) => {
                const sub = submissionsList.find((s) => s.contractId === c.id || s.contractId === c.jobId) || {
                  id: `sub-${c.id}`,
                  contractId: c.id,
                  projectId: c.jobId,
                  clientId: c.clientId,
                  freelancerId: c.freelancerId,
                  workTitle: `${c.title} Deliverables`,
                  description: c.submissionNotes || 'Deliverables submitted for review.',
                  githubUrl: c.deliverableUrl || '',
                  liveDemoUrl: c.deliverableUrl || '',
                  uploadedFiles: c.deliverableUrl ? [c.deliverableUrl] : [],
                  additionalNotes: c.submissionNotes || '',
                  submittedAt: c.submittedAt || 'Recently',
                  status: 'under_review',
                };

                const isApproving = actionLoadingId === c.id;

                return (
                  <div
                    key={c.id}
                    className="p-6 rounded-3xl bg-gradient-to-r from-amber-950/40 via-[#191342] to-purple-950/60 border-2 border-amber-500/50 shadow-2xl space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-purple-900/40 pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                            Under Review
                          </span>
                          <span className="text-xs text-gray-300 font-semibold">
                            Submitted by <strong className="text-white">{c.freelancerName || 'Freelancer'}</strong>
                          </span>
                          <span className="text-xs text-gray-500">•</span>
                          <span className="text-xs text-gray-400">
                            Submission Date: <strong className="text-gray-200">{sub.submittedAt || c.submittedAt || 'Recently'}</strong>
                          </span>
                        </div>
                        <h3 className="text-lg font-black text-white">{c.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-300">
                          <span>
                            Payment Status: <strong className="text-amber-300">{c.paymentStatus || 'Waiting for Approval'}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Project Status: <strong className="text-purple-300">{c.projectStatus || 'under_review'}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Budget: <strong className="text-emerald-400">₹{Number(c.budget).toLocaleString('en-IN')}</strong>
                          </span>
                        </div>
                      </div>

                      {/* ACTION BUTTONS: View Submission, Approve Work, Request Revision */}
                      <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
                        <button
                          onClick={() => setSelectedSubmission({ submission: sub, contract: c })}
                          className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-800/80 text-white text-xs font-bold border border-purple-700/50 shadow-md transition-all flex items-center justify-center gap-2"
                        >
                          <Eye className="w-4 h-4 text-purple-300" />
                          View Submission
                        </button>

                        <button
                          onClick={() => handleApproveWork(c.id)}
                          disabled={isApproving}
                          className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {isApproving ? 'Approving...' : 'Approve Work'}
                        </button>

                        <button
                          onClick={() => setRevisionContract(c)}
                          className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all flex items-center justify-center gap-2"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Request Revision
                        </button>
                      </div>
                    </div>

                    {/* Quick Link Banner */}
                    {(sub.liveDemoUrl || sub.githubUrl || c.deliverableUrl) && (
                      <div className="flex flex-wrap items-center gap-4 text-xs bg-purple-950/60 p-3.5 rounded-xl border border-purple-800/40">
                        {sub.githubUrl && (
                          <a
                            href={sub.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-purple-300 hover:text-white font-bold"
                          >
                            <Github className="w-4 h-4" /> GitHub Repo
                          </a>
                        )}
                        {sub.liveDemoUrl && (
                          <a
                            href={sub.liveDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-bold"
                          >
                            <Globe className="w-4 h-4" /> Live Demo
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4 STAT CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          
          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-white">{clientJobs.length}</div>
            <div className="text-xs text-gray-400">Jobs Posted</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-purple-300">{activeJobsCount}</div>
            <div className="text-xs text-gray-400">Active Jobs</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-amber-300">{pendingReviewContracts.length}</div>
            <div className="text-xs text-gray-400">Under Review</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-emerald-400">{completedJobsCount}</div>
            <div className="text-xs text-gray-400">Completed</div>
          </div>

        </div>

        {/* ACTIVE HIRED CONTRACTS SECTION */}
        {clientContracts.length > 0 && (
          <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-purple-400" /> Active Hired Contracts & Escrow Status
              </h3>
              <span className="text-xs text-purple-300 font-semibold">{clientContracts.length} active</span>
            </div>

            <div className="space-y-4">
              {clientContracts.map((c) => (
                <div
                  key={c.id}
                  className="p-5 rounded-2xl bg-[#0f0c2f] border border-purple-900/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40 text-[10px] font-semibold">
                        Contract
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          c.paymentStatus === 'Waiting for Approval'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800/60'
                            : c.paymentStatus === 'Released'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                            : 'bg-indigo-950 text-indigo-300 border border-indigo-800/60'
                        }`}
                      >
                        Escrow: {c.paymentStatus}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white">{c.title}</h4>
                    <p className="text-xs text-gray-400">
                      Freelancer: <span className="text-white font-semibold">{c.freelancerName}</span> • ₹{Number(c.budget).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setTrackingContract(c)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5"
                    >
                      <Activity className="w-3.5 h-3.5" /> Track Progress
                    </button>
                    <button
                      onClick={() => onNavigate('payment', { contract: c, contractId: c.id })}
                      className="px-4 py-2 rounded-xl bg-purple-950/80 border border-purple-800/40 hover:bg-purple-900 text-purple-200 text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" /> View Escrow
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* POSTED JOBS TABLE / LIST */}
        <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-purple-900/40 pb-4">
            <h3 className="text-base font-bold text-white">Your Posted Jobs</h3>
            <span className="text-xs text-purple-300 font-semibold">{clientJobs.length} total</span>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-gray-400">Loading your jobs...</div>
          ) : clientJobs.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Inbox className="w-12 h-12 text-purple-400 mx-auto opacity-70" />
              <h4 className="text-sm font-bold text-white">No jobs posted yet</h4>
              <p className="text-xs text-gray-400 max-w-xs mx-auto">
                You haven't posted any jobs yet. Post a new job to start receiving proposals from top freelancers.
              </p>
              <button
                onClick={() => onNavigate('post-job')}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                Post a Job Now
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {clientJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-5 rounded-2xl bg-[#0f0c2f] border border-purple-900/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40 text-[10px] font-semibold">
                        {job.category}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${job.status === 'In Progress' ? 'bg-indigo-950 text-indigo-300 border border-indigo-800/40' : job.status === 'Completed' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/40' : 'bg-purple-950 text-purple-300 border border-purple-800/40'}`}>
                        {job.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{job.title}</h4>
                    <p className="text-xs text-gray-400">₹{job.budgetMin.toLocaleString('en-IN')} - ₹{job.budgetMax.toLocaleString('en-IN')} • {job.proposalsCount} Proposals</p>
                  </div>

                  <button
                    onClick={() => onNavigate('job-proposals', job)}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Proposals ({job.proposalsCount})
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      {/* VIEW SUBMISSION MODAL (Requirement 6) */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#130f38] border border-purple-800/60 rounded-3xl w-full max-w-2xl p-6 md:p-8 space-y-6 shadow-2xl relative my-8">
            
            <div className="flex items-center justify-between border-b border-purple-900/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-purple-600/20 text-purple-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">Submitted Work Review</h3>
                  <p className="text-xs text-gray-400">
                    Freelancer: <strong className="text-purple-300">{selectedSubmission.contract.freelancerName}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-2 rounded-xl bg-purple-950 text-gray-400 hover:text-white hover:bg-purple-900 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5 text-sm">
              
              {/* Work Title */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Work Title</label>
                <div className="p-3.5 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-white font-bold">
                  {selectedSubmission.submission.workTitle || `${selectedSubmission.contract.title} Deliverables`}
                </div>
              </div>

              {/* Submission Date */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Submission Date</label>
                <div className="p-3 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-gray-300 font-semibold text-xs flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-400" />
                  {selectedSubmission.submission.submittedAt || selectedSubmission.contract.submittedAt || 'Recently'}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Description</label>
                <div className="p-4 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-gray-200 text-xs leading-relaxed whitespace-pre-wrap">
                  {selectedSubmission.submission.description || selectedSubmission.contract.submissionNotes || 'No description provided.'}
                </div>
              </div>

              {/* GitHub Repository */}
              {selectedSubmission.submission.githubUrl && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Github className="w-3.5 h-3.5 text-purple-400" /> GitHub Repository
                  </label>
                  <a
                    href={selectedSubmission.submission.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-purple-300 hover:text-purple-200 font-bold text-xs flex items-center justify-between group transition-all"
                  >
                    <span className="truncate">{selectedSubmission.submission.githubUrl}</span>
                    <ExternalLink className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
                  </a>
                </div>
              )}

              {/* Live Demo */}
              {selectedSubmission.submission.liveDemoUrl && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-400" /> Live Demo URL
                  </label>
                  <a
                    href={selectedSubmission.submission.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-emerald-400 hover:text-emerald-300 font-bold text-xs flex items-center justify-between group transition-all"
                  >
                    <span className="truncate">{selectedSubmission.submission.liveDemoUrl}</span>
                    <ExternalLink className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
                  </a>
                </div>
              )}

              {/* Uploaded Files */}
              {selectedSubmission.submission.uploadedFiles && selectedSubmission.submission.uploadedFiles.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-purple-400" /> Uploaded Files
                  </label>
                  <div className="space-y-2">
                    {selectedSubmission.submission.uploadedFiles.map((file, idx) => (
                      <a
                        key={idx}
                        href={file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-purple-300 hover:underline text-xs flex items-center justify-between"
                      >
                        <span className="truncate">{file}</span>
                        <Download className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Notes */}
              {selectedSubmission.submission.additionalNotes && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Additional Notes</label>
                  <div className="p-3.5 rounded-2xl bg-[#0d0a29] border border-purple-900/40 text-gray-300 text-xs">
                    {selectedSubmission.submission.additionalNotes}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-purple-900/50 pt-5">
              <button
                onClick={() => {
                  const c = selectedSubmission.contract;
                  setSelectedSubmission(null);
                  setRevisionContract(c);
                }}
                className="px-5 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Request Revision
              </button>

              <button
                onClick={() => {
                  const cId = selectedSubmission.contract.id;
                  setSelectedSubmission(null);
                  handleApproveWork(cId);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve Work
              </button>
            </div>

          </div>
        </div>
      )}

      {/* REQUEST REVISION MODAL (Requirement 8) */}
      {revisionContract && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#130f38] border border-amber-500/50 rounded-3xl w-full max-w-lg p-6 md:p-8 space-y-6 shadow-2xl relative">
            
            <div className="flex items-center justify-between border-b border-purple-900/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Request Revision</h3>
                  <p className="text-xs text-gray-400">{revisionContract.title}</p>
                </div>
              </div>
              <button
                onClick={() => setRevisionContract(null)}
                className="p-2 rounded-xl bg-purple-950 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              Escrow funds will remain safely locked in escrow while the freelancer makes your requested changes. Please detail what needs to be revised:
            </p>

            <textarea
              value={revisionNotes}
              onChange={(e) => setRevisionNotes(e.target.value)}
              placeholder="e.g. Please update the user interface styling and fix the button alignment issue on mobile screens..."
              rows={4}
              className="w-full p-4 rounded-2xl bg-[#0d0a29] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-amber-400 transition-all placeholder:text-gray-600"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setRevisionContract(null)}
                className="px-4 py-2.5 rounded-xl bg-purple-950 hover:bg-purple-900 text-gray-300 text-xs font-bold"
              >
                Cancel
              </button>

              <button
                onClick={handleRequestRevisionSubmit}
                disabled={actionLoadingId === revisionContract.id}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg shadow-amber-600/30 transition-all flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                {actionLoadingId === revisionContract.id ? 'Sending Request...' : 'Send Revision Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROJECT PROGRESS TRACKER MODAL */}
      {trackingContract && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#120e38] border border-purple-800/60 rounded-3xl w-full max-w-4xl p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setTrackingContract(null)}
              className="absolute top-6 right-6 p-2 rounded-xl bg-purple-950/80 hover:bg-purple-900 text-gray-400 hover:text-white transition-all border border-purple-800/40"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40 text-xs font-semibold">
                Contract Progress & Milestones Tracker
              </span>
              <h2 className="text-xl font-bold text-white">{trackingContract.title}</h2>
              <p className="text-xs text-gray-400">
                Freelancer: <span className="text-white font-semibold">{trackingContract.freelancerName}</span> • Total Budget: ₹{Number(trackingContract.budget).toLocaleString('en-IN')}
              </p>
            </div>

            <ProjectProgressTracker contractId={trackingContract.id} role="client" />
          </div>
        </div>
      )}

    </div>
  );
};
