import React, { useState, useEffect } from 'react';
import { Proposal, Job, User } from '../types';
import { AIPromptAssistant } from '../components/AIPromptAssistant';
import {
  fetchJobs,
  fetchProposalsByJob,
  submitProposalApi,
  updateProposalStatusApi,
  updateProposalDetailsApi,
  withdrawProposalApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Star,
  MapPin,
  Clock,
  DollarSign,
  MessageSquare,
  CheckCircle,
  ArrowLeft,
  Send,
  Briefcase,
  Inbox,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  FileText,
  AlertCircle,
  UserCheck,
} from 'lucide-react';

interface JobProposalsPageProps {
  onNavigate: (page: string, extraData?: any) => void;
  targetJob?: Job | null;
}

export const JobProposalsPage: React.FC<JobProposalsPageProps> = ({ onNavigate, targetJob }) => {
  const { user } = useAuth();
  const { sendHireNotification } = useSocket();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(targetJob || null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  // Submit Proposal modal state
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [proposedAmount, setProposedAmount] = useState<number | string>(20000);
  const [estimatedDays, setEstimatedDays] = useState<number | string>(5);

  // Edit Proposal modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editCoverLetter, setEditCoverLetter] = useState('');
  const [editProposedAmount, setEditProposedAmount] = useState<number | string>(20000);
  const [editEstimatedDays, setEditEstimatedDays] = useState<number | string>(5);

  useEffect(() => {
    async function loadJobsAndProposals() {
      setLoading(true);
      try {
        let fetchedJobs = await fetchJobs();
        if (!fetchedJobs) fetchedJobs = [];

        if (targetJob && !fetchedJobs.some((j) => j.id === targetJob.id)) {
          fetchedJobs = [targetJob, ...fetchedJobs];
        }
        setJobs(fetchedJobs);

        let currentJob = targetJob;
        if (!currentJob && fetchedJobs.length > 0) {
          currentJob = fetchedJobs[0];
        }

        setSelectedJob(currentJob || null);

        if (currentJob) {
          const jobProps = await fetchProposalsByJob(currentJob.id);
          setProposals(jobProps || []);
        } else {
          setProposals([]);
        }
      } catch (err) {
        console.error('Failed to load proposals page data:', err);
      }
      setLoading(false);
    }
    loadJobsAndProposals();
  }, [targetJob]);

  const handleSelectJob = async (job: Job) => {
    setSelectedJob(job);
    const jobProps = await fetchProposalsByJob(job.id);
    setProposals(jobProps || []);
  };

  // Determine user role and access view
  const isClientOwner =
    user?.role === 'client' || (selectedJob?.clientId && selectedJob?.clientId === user?.id);
  const isFreelancer = user?.role === 'freelancer' && selectedJob?.clientId !== user?.id;

  // Find freelancer's proposal for the selected job
  const myProposal = isFreelancer
    ? proposals.find((p) => p.freelancerId === user?.id)
    : null;
  const hasApplied = Boolean(myProposal);

  // Accept / Hire Handler
  const handleAcceptProposal = async (proposal: Proposal) => {
    try {
      const res = await updateProposalStatusApi(proposal.id, 'Accepted');

      if (selectedJob) {
        setSelectedJob({
          ...selectedJob,
          status: 'Active',
        });
      }

      setProposals((prev) =>
        prev.map((p) => (p.id === proposal.id ? { ...p, status: 'Accepted' } : p))
      );

      sendHireNotification({
        clientName: user?.name || selectedJob?.clientName || 'Client',
        freelancerName: proposal.freelancerName,
        jobTitle: selectedJob?.title || 'Job',
        amount: proposal.proposedAmount,
      });

      onNavigate('payment', { job: selectedJob, proposal, contract: res.contract });
    } catch (err) {
      console.error('handleAcceptProposal error:', err);
    }
  };

  // Reject Handler
  const handleRejectProposal = async (proposal: Proposal) => {
    try {
      await updateProposalStatusApi(proposal.id, 'Rejected');
      setProposals((prev) =>
        prev.map((p) => (p.id === proposal.id ? { ...p, status: 'Rejected' } : p))
      );
    } catch (err) {
      console.error('handleRejectProposal error:', err);
    }
  };

  // Submit Proposal Handler
  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    try {
      const newProp = await submitProposalApi({
        jobId: selectedJob.id,
        freelancerId: user?.id || 'u-user',
        coverLetter,
        proposedAmount: Number(proposedAmount) || 0,
        estimatedDays: Number(estimatedDays) || 0,
      });
      setProposals([newProp, ...proposals]);
      if (selectedJob) {
        setSelectedJob({
          ...selectedJob,
          proposalsCount: (selectedJob.proposalsCount || 0) + 1,
        });
      }
      setShowApplyModal(false);
      setCoverLetter('');
    } catch (err) {
      console.error('handleSubmitProposal error:', err);
      setShowApplyModal(false);
    }
  };

  // Edit Proposal Handler
  const openEditModal = () => {
    if (!myProposal) return;
    setEditCoverLetter(myProposal.coverLetter);
    setEditProposedAmount(myProposal.proposedAmount);
    setEditEstimatedDays(myProposal.estimatedDays || 5);
    setShowEditModal(true);
  };

  const handleSaveEditProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProposal) return;
    try {
      const updated = await updateProposalDetailsApi(myProposal.id, {
        coverLetter: editCoverLetter,
        proposedAmount: Number(editProposedAmount) || 0,
        estimatedDays: Number(editEstimatedDays) || 0,
      });
      setProposals((prev) =>
        prev.map((p) => (p.id === myProposal.id ? { ...p, ...updated } : p))
      );
      setShowEditModal(false);
    } catch (err) {
      console.error('handleSaveEditProposal error:', err);
      setShowEditModal(false);
    }
  };

  // Withdraw Proposal Handler
  const handleWithdrawProposal = async () => {
    if (!myProposal) return;
    if (!window.confirm('Are you sure you want to withdraw your proposal?')) return;
    try {
      await withdrawProposalApi(myProposal.id);
      setProposals((prev) => prev.filter((p) => p.id !== myProposal.id));
      if (selectedJob) {
        setSelectedJob({
          ...selectedJob,
          proposalsCount: Math.max(0, (selectedJob.proposalsCount || 1) - 1),
        });
      }
    } catch (err) {
      console.error('handleWithdrawProposal error:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0a22] text-white py-12 text-center text-xs text-gray-400">
        Loading job details & proposals...
      </div>
    );
  }

  if (!selectedJob) {
    return (
      <div className="min-h-screen bg-[#0c0a22] text-white py-12 px-4 max-w-4xl mx-auto space-y-6">
        <button
          onClick={() =>
            onNavigate(
              user?.role === 'client' ? 'client-dashboard' : 'freelancer-dashboard'
            )
          }
          className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="p-12 rounded-3xl bg-[#14103f] border border-purple-900/40 text-center space-y-4">
          <Briefcase className="w-12 h-12 text-purple-400 mx-auto opacity-70" />
          <h2 className="text-xl font-bold text-white">No job selected</h2>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            Please choose a job from your dashboard to view its details and proposals.
          </p>
          {user?.role === 'client' && (
            <button
              onClick={() => onNavigate('post-job')}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
            >
              Post a New Job
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Top Navigation */}
        <button
          onClick={() =>
            onNavigate(
              user?.role === 'client' ? 'client-dashboard' : 'freelancer-dashboard'
            )
          }
          className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        {/* JOB SELECTOR (IF MULTIPLE JOBS AVAILABLE) */}
        {jobs.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <span className="text-xs text-gray-400 font-bold whitespace-nowrap">Select Job:</span>
            {jobs.map((j) => (
              <button
                key={j.id}
                onClick={() => handleSelectJob(j)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all ${
                  selectedJob.id === j.id
                    ? 'bg-purple-600 border-purple-400 text-white'
                    : 'bg-purple-950/40 border-purple-800/40 text-gray-400 hover:text-gray-200'
                }`}
              >
                {j.title}
              </button>
            ))}
          </div>
        )}

        {/* MAIN JOB DETAILS CARD (Visible to both Client & Freelancer) */}
        <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-500/30 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-purple-900/40 pb-4">
            <div>
              <div className="text-xs text-purple-300 font-semibold mb-1">Job Details</div>
              <h1 className="text-2xl font-black text-white">{selectedJob.title}</h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 mt-1">
                <span className="font-semibold text-purple-300">{selectedJob.category}</span>
                <span>•</span>
                <span>{selectedJob.createdAt}</span>
                <span>•</span>
                <span className="text-purple-300 font-semibold">
                  {selectedJob.proposalsCount || proposals.length} Proposals
                </span>
                <span>•</span>
                {/* JOB STATUS BADGE */}
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    selectedJob.status === 'Active' || selectedJob.status === 'Open'
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
                      : selectedJob.status === 'In Progress'
                      ? 'bg-indigo-950/80 text-indigo-300 border-indigo-800/60'
                      : selectedJob.status === 'Completed'
                      ? 'bg-blue-950/80 text-blue-300 border-blue-800/60'
                      : 'bg-gray-950/80 text-gray-400 border-gray-800/60'
                  }`}
                >
                  Status: {selectedJob.status || 'Active'}
                </span>
              </div>
            </div>

            {/* FREELANCER ACTIONS (ONLY FREELANCER - CLIENT CAN NEVER SEE SUBMIT PROPOSAL) */}
            {isFreelancer && (
              <div>
                {!hasApplied ? (
                  <button
                    onClick={() => setShowApplyModal(true)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:opacity-90 transition-all flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Submit Proposal
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-950/80 text-emerald-300 border border-emerald-800/50 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Proposal Submitted
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Job Overview Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs pt-2">
            <div>
              <span className="text-gray-400 block">Budget Range</span>
              <span className="font-bold text-white text-sm">
                ₹{selectedJob.budgetMin.toLocaleString('en-IN')} - ₹
                {selectedJob.budgetMax.toLocaleString('en-IN')}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block">Location</span>
              <span className="font-bold text-white text-sm flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-purple-400" /> {selectedJob.location}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block">Client</span>
              <span className="font-bold text-white text-sm">{selectedJob.clientName}</span>
            </div>
          </div>

          {/* Job Description */}
          <div className="pt-2 space-y-1">
            <h4 className="text-xs font-bold text-gray-300">Job Description</h4>
            <p className="text-xs text-gray-300 leading-relaxed bg-purple-950/30 p-3.5 rounded-xl border border-purple-900/30">
              {selectedJob.description}
            </p>
          </div>

          {/* Required Skills */}
          {selectedJob.skills && selectedJob.skills.length > 0 && (
            <div className="pt-1 space-y-1.5">
              <h4 className="text-xs font-bold text-gray-300">Required Skills</h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedJob.skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-purple-950/60 border border-purple-800/40 text-[11px] text-purple-300 font-medium"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ROLE-BASED ACCESS VIEW SECTION */}

        {/* 1. CLIENT VIEW: SHOW ALL PROPOSALS RECEIVED */}
        {isClientOwner && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-purple-400" /> Proposals Received ({proposals.length})
            </h3>

            {proposals.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#14103f] border border-purple-900/40 text-center space-y-3">
                <Inbox className="w-10 h-10 text-purple-400 mx-auto opacity-70" />
                <h4 className="text-sm font-bold text-white">No proposals received yet</h4>
                <p className="text-xs text-gray-400 max-w-sm mx-auto">
                  When freelancers apply to your job posting, their proposals will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {proposals.map((p) => {
                  const freelancerUser: Partial<User> = {
                    id: p.freelancerId,
                    name: p.freelancerName,
                    role: 'freelancer',
                    avatar: p.freelancerAvatar,
                  };

                  return (
                    <div
                      key={p.id}
                      className="p-6 rounded-2xl bg-[#14103f] border border-purple-900/40 hover:border-purple-500/40 transition-all shadow-xl space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        {/* Freelancer Info */}
                        <div
                          onClick={() => onNavigate('profile', freelancerUser)}
                          className="flex items-center gap-4 cursor-pointer hover:opacity-90 transition-opacity"
                        >
                          <img
                            src={p.freelancerAvatar}
                            alt={p.freelancerName}
                            className="w-12 h-12 rounded-2xl object-cover ring-2 ring-purple-500/40"
                          />
                          <div>
                            <h4 className="text-sm font-bold text-white hover:text-purple-300 transition-colors">
                              {p.freelancerName}
                            </h4>
                            <p className="text-xs text-gray-400">{p.freelancerTitle || 'Specialist'}</p>
                            <div className="flex items-center gap-2 text-xs text-yellow-400 font-bold mt-0.5">
                              <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                              <span>
                                {p.freelancerReviewsCount && p.freelancerReviewsCount > 0
                                  ? `${p.freelancerRating || 5.0} (${p.freelancerReviewsCount} reviews)`
                                  : 'New Freelancer'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Amount & Proposal Actions */}
                        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                          <div className="text-right">
                            <span className="text-[10px] text-gray-400 block">Proposed Amount</span>
                            <span className="text-base font-black text-white">
                              ₹{p.proposedAmount.toLocaleString('en-IN')}
                            </span>
                            {p.estimatedDays && (
                              <span className="text-[10px] text-purple-300 block">
                                Est. {p.estimatedDays} days
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onNavigate('profile', freelancerUser)}
                              className="px-3.5 py-2 rounded-xl bg-purple-900/60 border border-purple-800/40 text-xs font-semibold text-purple-200 hover:text-white transition-all hover:bg-purple-800/80"
                            >
                              View Profile
                            </button>

                            <button
                              onClick={() =>
                                onNavigate('chat', {
                                  id: p.freelancerId,
                                  name: p.freelancerName,
                                  avatar: p.freelancerAvatar,
                                  status: 'Online',
                                  lastMessage: `Regarding proposal for ${selectedJob.title}`,
                                  lastMessageTime: 'Just now',
                                  unreadCount: 0,
                                })
                              }
                              className="p-2 rounded-xl bg-purple-950 border border-purple-800/40 text-purple-300 hover:text-white transition-all flex items-center gap-1.5 text-xs px-3"
                              title="Send Message"
                            >
                              <MessageSquare className="w-4 h-4 text-purple-400" />
                              <span>Message</span>
                            </button>

                            {/* Status or Accept/Reject Buttons */}
                            {p.status === 'Accepted' ? (
                              <span className="px-3 py-2 rounded-xl bg-emerald-950 text-emerald-300 border border-emerald-800/60 text-xs font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Accepted
                              </span>
                            ) : p.status === 'Rejected' ? (
                              <span className="px-3 py-2 rounded-xl bg-rose-950 text-rose-300 border border-rose-800/60 text-xs font-bold flex items-center gap-1">
                                <XCircle className="w-4 h-4 text-rose-400" /> Rejected
                              </span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleAcceptProposal(p)}
                                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-xs font-bold text-white shadow-md hover:opacity-90 transition-all flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                                </button>
                                <button
                                  onClick={() => handleRejectProposal(p)}
                                  className="px-3 py-2 rounded-xl bg-rose-950 border border-rose-800/60 text-xs font-bold text-rose-300 hover:bg-rose-900/60 hover:text-white transition-all flex items-center gap-1"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Cover Letter */}
                      <div className="text-xs text-gray-300 bg-purple-950/20 p-3 rounded-xl border border-purple-900/30 leading-relaxed">
                        "{p.coverLetter}"
                      </div>

                      {/* Freelancer Skills */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] text-gray-400 font-semibold">Skills:</span>
                        {(selectedJob.skills || ['React', 'Node.js']).map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-purple-950/80 border border-purple-800/30 text-[10px] text-purple-200"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2. FREELANCER VIEW: SHOW ONLY MY PROPOSAL OR APPLY PROPOSAL OPTION */}
        {isFreelancer && (
          <div className="space-y-4">
            {!hasApplied ? (
              <div className="p-8 rounded-2xl bg-[#14103f] border border-purple-900/40 text-center space-y-4 shadow-xl">
                <Send className="w-10 h-10 text-purple-400 mx-auto opacity-80" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Interested in this project?</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    Submit your custom proposal with your expected rate and cover letter to stand out to the client.
                  </p>
                </div>
                <button
                  onClick={() => setShowApplyModal(true)}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:opacity-90 transition-all inline-flex items-center gap-2"
                >
                  <Send className="w-4 h-4" /> Submit Proposal Now
                </button>
              </div>
            ) : (
              <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-500/40 shadow-2xl space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-purple-900/40 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <FileText className="w-5 h-5 text-purple-400" /> My Proposal
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Submitted: {myProposal?.createdAt || 'Recently'}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Proposal Status Badge */}
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                        myProposal?.status === 'Accepted'
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
                          : myProposal?.status === 'Rejected'
                          ? 'bg-rose-950/80 text-rose-300 border-rose-800/60'
                          : 'bg-amber-950/80 text-amber-300 border-amber-800/60'
                      }`}
                    >
                      {myProposal?.status === 'Accepted' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {myProposal?.status === 'Rejected' && <XCircle className="w-4 h-4 text-rose-400" />}
                      {myProposal?.status === 'Pending' && <Clock className="w-4 h-4 text-amber-400" />}
                      Status: {myProposal?.status}
                    </span>

                    {/* View Project Details Button when Accepted */}
                    {myProposal?.status === 'Accepted' && (
                      <button
                        onClick={() => onNavigate('payment', { job: selectedJob, proposal: myProposal })}
                        className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-bold text-white shadow-lg hover:opacity-90 transition-all flex items-center gap-1"
                      >
                        <Briefcase className="w-3.5 h-3.5" /> View Project Details
                      </button>
                    )}

                    {/* Edit & Withdraw Options (If job is Active/Open) */}
                    {(selectedJob.status === 'Active' || selectedJob.status === 'Open' || !selectedJob.status) && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={openEditModal}
                          className="px-3 py-1.5 rounded-xl bg-purple-950 border border-purple-800/50 text-xs font-semibold text-purple-300 hover:text-white hover:bg-purple-900/60 transition-all flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>

                        <button
                          onClick={handleWithdrawProposal}
                          className="px-3 py-1.5 rounded-xl bg-rose-950/60 border border-rose-800/40 text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-900/80 transition-all flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Withdraw
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Proposal Content Grid */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-purple-950/40 p-4 rounded-2xl border border-purple-900/30">
                  <div>
                    <span className="text-gray-400 block mb-0.5">Your Proposed Amount</span>
                    <span className="text-lg font-black text-white">
                      ₹{myProposal?.proposedAmount.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 block mb-0.5">Estimated Delivery</span>
                    <span className="text-lg font-black text-purple-300">
                      {myProposal?.estimatedDays || 5} Days
                    </span>
                  </div>
                </div>

                {/* Cover Letter */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-gray-300">Submitted Cover Letter</span>
                  <p className="text-xs text-gray-300 leading-relaxed bg-purple-950/20 p-3.5 rounded-xl border border-purple-900/30">
                    "{myProposal?.coverLetter}"
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUBMIT PROPOSAL MODAL */}
        {showApplyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="w-full max-w-lg bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
              <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
                <h3 className="text-sm font-bold">Submit Freelance Proposal</h3>
                <button onClick={() => setShowApplyModal(false)} className="text-gray-400 hover:text-white">
                  ✕
                </button>
              </div>

              <AIPromptAssistant type="proposal" onApply={(txt) => setCoverLetter(txt)} />

              <form onSubmit={handleSubmitProposal} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Cover Letter</label>
                  <textarea
                    required
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Write why you are the best fit..."
                    className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Proposed Amount (₹)</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 20000"
                      value={proposedAmount}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProposedAmount(val === '' ? '' : Number(val));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Estimated Days</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 5"
                      value={estimatedDays}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEstimatedDays(val === '' ? '' : Number(val));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg hover:opacity-90 transition-all"
                >
                  Submit Proposal
                </button>
              </form>
            </div>
          </div>
        )}

        {/* EDIT PROPOSAL MODAL */}
        {showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="w-full max-w-lg bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
              <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-purple-400" /> Edit My Proposal
                </h3>
                <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-white">
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveEditProposal} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Cover Letter</label>
                  <textarea
                    required
                    rows={4}
                    value={editCoverLetter}
                    onChange={(e) => setEditCoverLetter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Proposed Amount (₹)</label>
                    <input
                      type="number"
                      required
                      value={editProposedAmount}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditProposedAmount(val === '' ? '' : Number(val));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Estimated Days</label>
                    <input
                      type="number"
                      required
                      value={editEstimatedDays}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditEstimatedDays(val === '' ? '' : Number(val));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-purple-950 border border-purple-800/50 font-bold text-gray-300 hover:text-white transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg hover:opacity-90 transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
