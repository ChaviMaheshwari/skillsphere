import React, { useState, useEffect } from 'react';
import { RazorpayModal } from '../components/RazorpayModal';
import {
  ShieldCheck,
  CreditCard,
  ArrowLeft,
  Lock,
  CheckCircle2,
  MessageSquare,
  Phone,
  Video,
  Briefcase,
  Clock,
  AlertCircle,
  FileText,
  Upload,
  X,
  MapPin,
  Tag,
  Loader2,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Check,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Job, Proposal, Contract } from '../types';
import { fetchContractByIdApi, fetchContractsApi, updateContractApi, submitWorkApi, approveWorkApi, requestRevisionApi } from '../services/api';

interface PaymentPageProps {
  onNavigate: (page: string, extraData?: any) => void;
  targetData?: {
    job?: Job | null;
    proposal?: Proposal | null;
    contract?: Contract | null;
    contractId?: string;
  } | null;
}

export const PaymentPage: React.FC<PaymentPageProps> = ({ onNavigate, targetData }) => {
  const { user } = useAuth();
  const { startCall } = useSocket();

  const [contract, setContract] = useState<Contract | null>(targetData?.contract || null);
  const [loading, setLoading] = useState<boolean>(!targetData?.contract);

  const [showRazorpay, setShowRazorpay] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'wallet'>('razorpay');
  const [isEscrowSecured, setIsEscrowSecured] = useState(false);

  // Freelancer Work Submission State
  const [showSubmitWorkModal, setShowSubmitWorkModal] = useState(false);
  const [workTitle, setWorkTitle] = useState(contract?.title ? `${contract.title} Deliverables` : '');
  const [deliverableUrl, setDeliverableUrl] = useState(contract?.deliverableUrl || '');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveDemoUrl, setLiveDemoUrl] = useState('');
  const [submissionNotes, setSubmissionNotes] = useState(contract?.submissionNotes || '');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<string>(contract?.paymentStatus || 'Held in Escrow');
  const [submittingWork, setSubmittingWork] = useState(false);
  const [releasingPayment, setReleasingPayment] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadContractData() {
      setLoading(true);
      try {
        if (targetData?.contractId) {
          const c = await fetchContractByIdApi(targetData.contractId);
          if (c && isMounted) {
            setContract(c);
            setPaymentStatus(c.paymentStatus || 'Held in Escrow');
            if (c.deliverableUrl) setDeliverableUrl(c.deliverableUrl);
            if (c.submissionNotes) setSubmissionNotes(c.submissionNotes);
            setLoading(false);
            return;
          }
        }

        if (targetData?.contract && isMounted) {
          setContract(targetData.contract);
          setPaymentStatus(targetData.contract.paymentStatus || 'Held in Escrow');
          if (targetData.contract.deliverableUrl) setDeliverableUrl(targetData.contract.deliverableUrl);
          if (targetData.contract.submissionNotes) setSubmissionNotes(targetData.contract.submissionNotes);
          setLoading(false);
          return;
        }

        const targetJobId = targetData?.job?.id;
        const targetPropId = targetData?.proposal?.id;

        if (targetJobId || targetPropId) {
          const list = await fetchContractsApi({ jobId: targetJobId, proposalId: targetPropId });
          if (list.length > 0 && isMounted) {
            setContract(list[0]);
            setPaymentStatus(list[0].paymentStatus || 'Held in Escrow');
            if (list[0].deliverableUrl) setDeliverableUrl(list[0].deliverableUrl);
            if (list[0].submissionNotes) setSubmissionNotes(list[0].submissionNotes);
            setLoading(false);
            return;
          }
        }

        if (user?.id) {
          const userContracts = await fetchContractsApi({ userId: user.id, role: user.role });
          if (userContracts.length > 0 && isMounted) {
            setContract(userContracts[0]);
            setPaymentStatus(userContracts[0].paymentStatus || 'Held in Escrow');
            if (userContracts[0].deliverableUrl) setDeliverableUrl(userContracts[0].deliverableUrl);
            if (userContracts[0].submissionNotes) setSubmissionNotes(userContracts[0].submissionNotes);
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.error('Error fetching contract in PaymentPage:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadContractData();
    return () => {
      isMounted = false;
    };
  }, [targetData, user]);

  const job = targetData?.job || null;
  const proposal = targetData?.proposal || null;

  // Extract real dynamic fields from contract or target job/proposal
  const jobTitle = contract?.title || job?.title || '';
  const clientName = contract?.clientName || job?.clientName || 'Client';
  const clientUserId = contract?.clientId || job?.clientId || '';
  const clientAvatar = contract?.clientAvatar || job?.clientAvatar || '';
  
  const freelancerName = contract?.freelancerName || proposal?.freelancerName || 'Freelance Specialist';
  const freelancerUserId = contract?.freelancerId || proposal?.freelancerId || '';
  const freelancerAvatar = contract?.freelancerAvatar || proposal?.freelancerAvatar || '';

  const projectStatus = contract?.projectStatus || job?.status || 'Active';
  const description = contract?.description || job?.description || '';
  const skills = contract?.skills?.length
    ? contract.skills
    : job?.skills || job?.requiredSkills || [];
  const location = contract?.location || job?.location || 'Noida';

  const jobAmount =
    Number(contract?.budget) ||
    Number(proposal?.proposedAmount) ||
    Number(job?.budgetMax) ||
    Number(job?.budgetMin) ||
    0;
  const platformFee = Math.round(jobAmount * 0.05); // 5% fee
  const totalAmount = jobAmount + platformFee;

  // Authorization checks
  const isFreelancer = user?.role === 'freelancer';
  const isClient = user?.role === 'client';

  const handlePaymentSuccess = (tx: any) => {
    setIsEscrowSecured(true);
    setShowRazorpay(false);
  };

  // Freelancer Submits Deliverables via API
  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;

    setSubmittingWork(true);
    try {
      const now = new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      const res = await submitWorkApi({
        contractId: contract.id,
        projectId: contract.jobId,
        clientId: contract.clientId,
        freelancerId: contract.freelancerId,
        workTitle: workTitle || `${contract.title} Deliverables`,
        description: submissionNotes || 'Work deliverables submitted for review.',
        githubUrl: githubUrl || deliverableUrl,
        liveDemoUrl: liveDemoUrl || deliverableUrl,
        uploadedFiles: deliverableUrl ? [deliverableUrl] : [],
        additionalNotes: additionalNotes || '',
        submittedAt: now,
        status: 'under_review',
      });

      if (res.contract) {
        setContract(res.contract);
        setPaymentStatus(res.contract.paymentStatus || 'waiting_for_approval');
      }

      setActionSuccessMsg('Deliverables successfully submitted permanently to client for review!');
      setShowSubmitWorkModal(false);
    } catch (err: any) {
      console.error('Error submitting work:', err);
      alert(err.message || 'Error submitting work deliverables');
    } finally {
      setSubmittingWork(false);
    }
  };

  // Client Approves Work & Releases Escrow
  const handleApproveWork = async () => {
    if (!contract) return;
    setReleasingPayment(true);
    try {
      const res = await approveWorkApi(contract.id);
      if (res.contract) {
        setContract(res.contract);
        setPaymentStatus('released');
        setActionSuccessMsg(`₹${jobAmount.toLocaleString('en-IN')} successfully released to ${freelancerName}! Invoice generated.`);
      }
    } catch (err: any) {
      console.error('Error approving work:', err);
      alert(err.message || 'Error approving work');
    } finally {
      setReleasingPayment(false);
    }
  };

  // Client Requests Revisions
  const handleRequestRevision = async () => {
    if (!contract) return;
    try {
      const res = await requestRevisionApi(contract.id, 'Please review feedback and resubmit deliverables.');
      if (res.contract) {
        setContract(res.contract);
        setPaymentStatus(res.contract.paymentStatus || 'waiting_for_approval');
        setActionSuccessMsg('Revision request sent to freelancer.');
      }
    } catch (err: any) {
      console.error('Error requesting revision:', err);
      alert(err.message || 'Error requesting revision');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0a22] text-white flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3 text-purple-300">
          <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          <span className="text-xs font-semibold">Loading contract details...</span>
        </div>
      </div>
    );
  }

  const hasActiveContract = Boolean(contract || job || proposal);

  if (!hasActiveContract) {
    return (
      <div className="min-h-screen bg-[#0c0a22] text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto space-y-6">
          <button
            onClick={() => onNavigate(isFreelancer ? 'freelancer-dashboard' : 'client-dashboard')}
            className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>

          <div className="bg-[#130f37] border border-purple-500/30 rounded-3xl p-8 shadow-2xl text-center space-y-4">
            <Briefcase className="w-12 h-12 text-purple-400 mx-auto opacity-70" />
            <h2 className="text-lg font-bold text-white">No Active Contract Found</h2>
            <p className="text-xs text-gray-300 leading-relaxed">
              You do not have an active hired contract associated with your account yet.
            </p>
            <button
              onClick={() => onNavigate(isFreelancer ? 'freelancer-dashboard' : 'client-dashboard')}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Current deliverable fields
  const activeDeliverableUrl = contract?.deliverableUrl || deliverableUrl;
  const activeSubmissionNotes = contract?.submissionNotes || submissionNotes;
  const activeSubmittedAt = contract?.submittedAt;
  const activePaymentStatus = contract?.paymentStatus || paymentStatus;
  const isPaymentReleased = activePaymentStatus === 'Released' || activePaymentStatus === 'released';
  const isWaitingForApproval =
    activePaymentStatus === 'Waiting for Approval' || activePaymentStatus === 'waiting_for_approval';

  // FREELANCER VIEW: PROJECT & DELIVERABLES PAGE
  if (isFreelancer) {
    return (
      <div className="min-h-screen bg-[#0c0a22] text-white py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Back navigation */}
          <button
            onClick={() => onNavigate('freelancer-dashboard')}
            className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Freelancer Dashboard
          </button>

          {/* PROJECT DETAILS MAIN CARD */}
          <div className="bg-[#130f37] border border-purple-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            
            {/* Title & Badge Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-purple-900/40 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-purple-300 font-bold mb-1">
                  <Briefcase className="w-4 h-4 text-purple-400" /> Active Contract Details
                </div>
                <h1 className="text-2xl font-black text-white">{jobTitle}</h1>
                <p className="text-xs text-gray-400 mt-1">Client: <span className="font-semibold text-white">{clientName}</span></p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Project Status */}
                <span className="px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/60 text-xs font-bold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" /> Status: {contract?.projectStatus || projectStatus}
                </span>

                {/* Payment Status */}
                <span
                  className={`px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
                    activePaymentStatus === 'Held in Escrow'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800/60'
                      : isWaitingForApproval
                      ? 'bg-amber-950 text-amber-300 border-amber-800/60'
                      : 'bg-blue-950 text-blue-300 border-blue-800/60'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Escrow: {activePaymentStatus}
                </span>
              </div>
            </div>

            {/* Project Overview Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs bg-purple-950/40 p-4 rounded-2xl border border-purple-900/30">
              <div>
                <span className="text-gray-400 block mb-0.5">Project Amount</span>
                <span className="text-xl font-black text-emerald-300">₹{jobAmount.toLocaleString('en-IN')}</span>
              </div>

              <div>
                <span className="text-gray-400 block mb-0.5">Client</span>
                <span className="text-sm font-bold text-white block truncate">{clientName}</span>
              </div>

              <div>
                <span className="text-gray-400 block mb-0.5">Location</span>
                <span className="text-xs font-semibold text-purple-200 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-purple-400" /> {location}
                </span>
              </div>

              <div>
                <span className="text-gray-400 block mb-0.5">Escrow Protection</span>
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> 100% Guaranteed
                </span>
              </div>
            </div>

            {/* Description Box */}
            {description && (
              <div className="space-y-2 bg-purple-950/30 p-4 rounded-2xl border border-purple-900/30">
                <h3 className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-purple-400" /> Job Description & Requirements
                </h3>
                <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-line">{description}</p>
              </div>
            )}

            {/* Required Skills */}
            {skills.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-purple-400" /> Required Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-xl bg-purple-950/60 border border-purple-800/50 text-xs font-medium text-purple-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons Row: Chat, Voice Call, Video Call, Submit Work */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-gray-300">Project Communication & Deliverables</h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Chat Button */}
                <button
                  onClick={() =>
                    onNavigate('chat', {
                      id: clientUserId,
                      name: clientName,
                      avatar: clientAvatar,
                      status: 'Online',
                      jobId: contract?.jobId || job?.id,
                      jobTitle: jobTitle,
                      role: 'client',
                    })
                  }
                  className="py-3 px-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" /> Chat
                </button>

                {/* Voice Call Button */}
                <button
                  onClick={() =>
                    startCall({
                      targetUserId: clientUserId,
                      targetUserName: clientName,
                      targetUserAvatar: clientAvatar,
                      callType: 'audio',
                      isIncoming: false,
                    })
                  }
                  className="py-3 px-3 rounded-2xl bg-indigo-900/60 border border-indigo-700/50 hover:bg-indigo-800 text-indigo-200 text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4 text-indigo-400" /> Voice Call
                </button>

                {/* Video Call Button */}
                <button
                  onClick={() =>
                    startCall({
                      targetUserId: clientUserId,
                      targetUserName: clientName,
                      targetUserAvatar: clientAvatar,
                      callType: 'video',
                      isIncoming: false,
                    })
                  }
                  className="py-3 px-3 rounded-2xl bg-indigo-900/60 border border-indigo-700/50 hover:bg-indigo-800 text-indigo-200 text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Video className="w-4 h-4 text-indigo-400" /> Video Call
                </button>

                {/* Submit Work Button */}
                <button
                  onClick={() => setShowSubmitWorkModal(true)}
                  className="py-3 px-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white text-xs font-bold shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" /> Submit Work
                </button>
              </div>
            </div>

            {/* Submission Status Confirmation */}
            {isWaitingForApproval && (
              <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-800/50 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-amber-300">
                  <CheckCircle2 className="w-5 h-5 text-amber-400" />
                  Deliverables Submitted for Client Review
                </div>
                <p className="text-gray-300 leading-relaxed">
                  Your work deliverables have been sent to <span className="text-white font-semibold">{clientName}</span>. Payment status is now <span className="text-amber-300 font-bold">Waiting for Approval</span>. Funds will be released to your wallet upon client approval.
                </p>

                {activeDeliverableUrl && (
                  <div className="p-3 bg-purple-950/60 rounded-xl border border-purple-900/40 space-y-1">
                    <span className="text-[11px] text-gray-400 block font-semibold">Submitted Link:</span>
                    <a
                      href={activeDeliverableUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-300 hover:underline font-bold flex items-center gap-1.5 truncate"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" /> {activeDeliverableUrl}
                    </a>
                  </div>
                )}
              </div>
            )}

            {isPaymentReleased && (
              <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-800/60 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  Work Approved & Funds Released!
                </div>
                <p className="text-gray-200 leading-relaxed">
                  <span className="text-white font-bold">{clientName}</span> approved your work submission! ₹{jobAmount.toLocaleString('en-IN')} has been added to your SkillSphere wallet balance.
                </p>
              </div>
            )}

            {/* Escrow Information Banner */}
            <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-900/30 flex items-center gap-3 text-xs text-gray-300">
              <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">Escrow Protected Milestone</span>
                Client funds of ₹{jobAmount.toLocaleString('en-IN')} are safely deposited in SkillSphere Escrow. Complete and submit your work to request milestone approval.
              </div>
            </div>

          </div>
        </div>

        {/* SUBMIT WORK MODAL */}
        {showSubmitWorkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="w-full max-w-md bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
              <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Upload className="w-4 h-4 text-emerald-400" /> Submit Project Deliverables
                </h3>
                <button onClick={() => setShowSubmitWorkModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitWork} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">
                    Deliverable URL (GitHub / Figma / Drive Link)
                  </label>
                  <input
                    type="url"
                    required
                    value={deliverableUrl}
                    onChange={(e) => setDeliverableUrl(e.target.value)}
                    placeholder="https://github.com/my-repo or https://drive.google.com/..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-300 mb-1">
                    Work Submission Notes & Comments
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={submissionNotes}
                    onChange={(e) => setSubmissionNotes(e.target.value)}
                    placeholder="Describe the completed features and milestones for client verification..."
                    className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingWork}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg hover:opacity-90 transition-all flex items-center justify-center gap-2 text-xs disabled:opacity-50"
                >
                  {submittingWork ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  {submittingWork ? 'Submitting Deliverables...' : 'Complete & Submit Work'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // CLIENT VIEW: FULL CONTRACT MANAGEMENT, REVIEW DELIVERABLES & RELEASE ESCROW
  return (
    <div className="min-h-screen bg-[#0c0a22] text-white py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Back navigation */}
        <button
          onClick={() => onNavigate('client-dashboard')}
          className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Client Dashboard
        </button>

        {actionSuccessMsg && (
          <div className="p-4 rounded-2xl bg-emerald-950 border border-emerald-700/60 flex items-center justify-between text-xs text-emerald-200">
            <span className="font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {actionSuccessMsg}
            </span>
            <button onClick={() => setActionSuccessMsg(null)} className="text-gray-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* CLIENT CONTRACT & WORK REVIEW CARD */}
        <div className="bg-[#130f37] border border-purple-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-purple-900/40 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-purple-300 font-bold mb-1">
                <Briefcase className="w-4 h-4 text-purple-400" /> Active Hired Contract
              </div>
              <h1 className="text-2xl font-black text-white">{jobTitle}</h1>
              <p className="text-xs text-gray-400 mt-1">
                Hired Freelancer: <span className="font-semibold text-purple-300">{freelancerName}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/60 text-xs font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-400" /> Project Status: {contract?.projectStatus || projectStatus}
              </span>

              <span
                className={`px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
                  isWaitingForApproval
                    ? 'bg-amber-950 text-amber-300 border-amber-800/60'
                    : isPaymentReleased
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800/60'
                    : 'bg-indigo-950 text-indigo-300 border-indigo-800/60'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Escrow: {activePaymentStatus}
              </span>
            </div>
          </div>

          {/* Key Milestone Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs bg-purple-950/40 p-4 rounded-2xl border border-purple-900/30">
            <div>
              <span className="text-gray-400 block mb-0.5">Contract Budget</span>
              <span className="text-xl font-black text-emerald-300">₹{jobAmount.toLocaleString('en-IN')}</span>
            </div>

            <div>
              <span className="text-gray-400 block mb-0.5">Freelancer</span>
              <span className="text-sm font-bold text-white block truncate">{freelancerName}</span>
            </div>

            <div>
              <span className="text-gray-400 block mb-0.5">Location</span>
              <span className="text-xs font-semibold text-purple-200 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-purple-400" /> {location}
              </span>
            </div>

            <div>
              <span className="text-gray-400 block mb-0.5">Escrow Deposit</span>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Secured in Escrow
              </span>
            </div>
          </div>

          {/* DELIVERABLES REVIEW PANEL (When freelancer has submitted work and awaiting approval) */}
          {activePaymentStatus !== 'Released' && activePaymentStatus !== 'released' && projectStatus !== 'completed' && projectStatus !== 'Completed' && (activePaymentStatus === 'Waiting for Approval' || activePaymentStatus === 'waiting_for_approval' || Boolean(activeDeliverableUrl)) && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-950/60 via-[#181140] to-purple-950/80 border-2 border-amber-500/50 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-amber-300">Work Deliverables Submitted for Review</h3>
                    <p className="text-xs text-gray-300">
                      Submitted by <span className="text-white font-bold">{freelancerName}</span> {activeSubmittedAt ? `on ${activeSubmittedAt}` : ''}
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold animate-pulse">
                  Action Required
                </span>
              </div>

              {/* Submitted Deliverable Link */}
              {activeDeliverableUrl && (
                <div className="space-y-1.5 bg-purple-950/80 p-4 rounded-xl border border-purple-800/60">
                  <span className="text-xs font-bold text-gray-300 block">Deliverable Project Link / Source Code:</span>
                  <a
                    href={activeDeliverableUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-all"
                  >
                    <ExternalLink className="w-4 h-4" /> Open Deliverable Link
                  </a>
                  <p className="text-[11px] text-gray-400 truncate mt-1">{activeDeliverableUrl}</p>
                </div>
              )}

              {/* Submission Notes */}
              {activeSubmissionNotes && (
                <div className="space-y-1 bg-purple-950/60 p-4 rounded-xl border border-purple-800/40 text-xs">
                  <span className="text-xs font-bold text-gray-300 block">Freelancer Submission Notes:</span>
                  <p className="text-gray-200 leading-relaxed whitespace-pre-line">{activeSubmissionNotes}</p>
                </div>
              )}

              {/* Client Decision Action Buttons */}
              {isWaitingForApproval && (
                <div className="pt-2 border-t border-amber-500/30 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={handleApproveWork}
                    disabled={releasingPayment}
                    className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white font-black text-xs shadow-xl shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {releasingPayment ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    {releasingPayment ? 'Releasing Escrow...' : `Approve Work & Release Escrow (₹${jobAmount.toLocaleString('en-IN')})`}
                  </button>

                  <button
                    onClick={handleRequestRevision}
                    className="w-full sm:w-auto py-3 px-4 rounded-2xl bg-amber-900/60 border border-amber-700/50 hover:bg-amber-800 text-amber-200 font-bold text-xs transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-400" /> Request Revisions
                  </button>
                </div>
              )}
            </div>
          )}

          {/* RELEASED PAYMENT CONFIRMATION BANNER */}
          {isPaymentReleased && (
            <div className="p-5 rounded-2xl bg-emerald-950/80 border border-emerald-700/60 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-black text-base text-emerald-300">
                <Sparkles className="w-6 h-6 text-emerald-400" />
                Escrow Funds Released & Project Completed!
              </div>
              <p className="text-gray-200 leading-relaxed">
                You have approved the work submitted by <span className="text-white font-bold">{freelancerName}</span>. Escrow payment of <span className="text-emerald-300 font-extrabold">₹{jobAmount.toLocaleString('en-IN')}</span> has been released to their SkillSphere wallet.
              </p>
            </div>
          )}

          {/* Communication Controls Row */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-gray-300">Project Communication</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() =>
                  onNavigate('chat', {
                    id: freelancerUserId,
                    name: freelancerName,
                    avatar: freelancerAvatar,
                    status: 'Online',
                    jobId: contract?.jobId || job?.id,
                    jobTitle: jobTitle,
                    role: 'freelancer',
                  })
                }
                className="py-3 px-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" /> Chat with {freelancerName.split(' ')[0]}
              </button>

              <button
                onClick={() =>
                  startCall({
                    targetUserId: freelancerUserId,
                    targetUserName: freelancerName,
                    targetUserAvatar: freelancerAvatar,
                    callType: 'audio',
                    isIncoming: false,
                  })
                }
                className="py-3 px-3 rounded-2xl bg-indigo-900/60 border border-indigo-700/50 hover:bg-indigo-800 text-indigo-200 text-xs font-bold transition-all flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-indigo-400" /> Voice Call
              </button>

              <button
                onClick={() =>
                  startCall({
                    targetUserId: freelancerUserId,
                    targetUserName: freelancerName,
                    targetUserAvatar: freelancerAvatar,
                    callType: 'video',
                    isIncoming: false,
                  })
                }
                className="py-3 px-3 rounded-2xl bg-indigo-900/60 border border-indigo-700/50 hover:bg-indigo-800 text-indigo-200 text-xs font-bold transition-all flex items-center justify-center gap-2"
              >
                <Video className="w-4 h-4 text-indigo-400" /> Video Call
              </button>
            </div>
          </div>

          {/* Escrow Status / Payment Lock Controls if not yet locked */}
          {!isPaymentReleased && !isWaitingForApproval && (
            <div className="space-y-4 pt-4 border-t border-purple-900/40">
              {isEscrowSecured ? (
                <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-800/50 flex items-center gap-3 text-xs text-emerald-200">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-bold block">₹{totalAmount.toLocaleString('en-IN')} Escrow Deposited</span>
                    Funds are locked safely in SkillSphere Escrow. They will be released only when you approve the freelancer's work.
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-purple-950/60 border border-purple-800/40 space-y-4 text-xs">
                  <div className="flex justify-between text-gray-300">
                    <span>Job Amount</span>
                    <span className="font-semibold text-white">₹{jobAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-gray-300">
                    <span>Platform Fee (5%)</span>
                    <span className="font-semibold text-white">₹{platformFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-purple-900/50 text-sm font-black text-purple-300">
                    <span>Total Escrow Amount</span>
                    <span className="text-white">₹{totalAmount.toLocaleString('en-IN')}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRazorpay(true)}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-xs font-bold text-white shadow-xl shadow-purple-600/30 hover:opacity-90 transition-all flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" /> Deposit Escrow Funds ₹{totalAmount.toLocaleString('en-IN')}
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

      </div>

      {/* Razorpay Modal */}
      {showRazorpay && (
        <RazorpayModal
          jobId={contract?.jobId || job?.id}
          jobTitle={jobTitle}
          amount={jobAmount}
          platformFee={platformFee}
          totalAmount={totalAmount}
          clientName={user?.name || clientName}
          freelancerName={freelancerName}
          onSuccess={handlePaymentSuccess}
          onClose={() => setShowRazorpay(false)}
        />
      )}

    </div>
  );
};
