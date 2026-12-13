import React, { useState } from 'react';
import { Milestone } from '../../types';
import { ProgressBadge } from './ProgressBadge';
import {
  Calendar,
  DollarSign,
  CheckCircle,
  Send,
  RotateCcw,
  Play,
  ExternalLink,
  Paperclip,
  Lock,
  Github,
  Globe,
  FileText,
  CheckCircle2,
  ListTodo,
} from 'lucide-react';

interface MilestoneCardProps {
  milestone: Milestone;
  role: 'client' | 'freelancer' | 'admin' | string;
  onAction?: (action: 'start' | 'submit' | 'approve' | 'revision', milestoneId: string, data?: any) => void;
}

export const MilestoneCard: React.FC<MilestoneCardProps> = ({ milestone, role, onAction }) => {
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [githubUrl, setGithubUrl] = useState(milestone.githubUrl || '');
  const [demoUrl, setDemoUrl] = useState(milestone.demoUrl || milestone.deliverableUrl || '');
  const [uploadedFiles, setUploadedFiles] = useState<string[]>(milestone.attachments || []);
  const [newFileUrl, setNewFileUrl] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState(milestone.submissionNotes || milestone.notes || '');
  const [revisionNotes, setRevisionNotes] = useState('');

  const isLocked = milestone.status === 'Pending';
  const isApproved = milestone.status === 'Approved' || milestone.status === 'Released';

  const handleStart = () => {
    if (onAction) onAction('start', milestone.id);
  };

  const handleAddFile = () => {
    if (newFileUrl.trim()) {
      setUploadedFiles([...uploadedFiles, newFileUrl.trim()]);
      setNewFileUrl('');
    }
  };

  const handleSubmitDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (onAction) {
      onAction('submit', milestone.id, {
        title: milestone.title,
        description: milestone.description,
        githubUrl,
        demoUrl,
        uploadedFiles,
        additionalNotes,
        notes: additionalNotes,
      });
    }
    setShowSubmitModal(false);
  };

  const handleApprove = () => {
    if (onAction) onAction('approve', milestone.id);
  };

  const handleRequestRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (onAction) {
      onAction('revision', milestone.id, { revisionReason: revisionNotes, notes: revisionNotes });
    }
    setShowRevisionModal(false);
  };

  return (
    <div
      className={`border rounded-2xl p-5 shadow-xl transition-all space-y-4 ${
        isLocked
          ? 'bg-[#120d36]/60 border-purple-900/20 opacity-75'
          : isApproved
          ? 'bg-[#121c38]/90 border-emerald-900/40'
          : 'bg-[#181345]/80 border-purple-900/40 hover:border-purple-600/50'
      }`}
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2 flex-wrap">
            {isLocked && <Lock className="w-4 h-4 text-gray-500" />}
            <h4 className="text-base font-bold text-white">{milestone.title}</h4>
            <ProgressBadge status={milestone.status} size="sm" />
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">{milestone.description}</p>
        </div>

        <div className="text-right">
          <div className="text-lg font-black text-emerald-400 flex items-center justify-end gap-0.5">
            ₹{Number(milestone.amount).toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] text-gray-400 font-medium flex items-center justify-end gap-1 mt-0.5">
            <Calendar className="w-3 h-3 text-purple-400" /> Due: {milestone.dueDate}
          </div>
        </div>
      </div>

      {/* Tasks Checklist */}
      {milestone.tasks && milestone.tasks.length > 0 && (
        <div className="bg-[#100c2e]/70 border border-purple-900/30 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
            <ListTodo className="w-3.5 h-3.5 text-purple-400" /> Milestone Tasks ({milestone.tasks.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {milestone.tasks.map((task, idx) => (
              <div key={idx} className="flex items-center gap-2 text-gray-300 text-[11px]">
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isApproved ? 'text-emerald-400' : 'text-purple-400/60'
                  }`}
                />
                <span>{task}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progress Bar inside card */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-400 font-medium">Milestone Progress</span>
          <span className="text-purple-300 font-bold">{milestone.progress}%</span>
        </div>
        <div className="w-full h-2 bg-purple-950/80 rounded-full overflow-hidden border border-purple-800/40">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isApproved
                ? 'bg-emerald-400'
                : 'bg-gradient-to-r from-purple-500 to-indigo-400'
            }`}
            style={{ width: `${milestone.progress}%` }}
          />
        </div>
      </div>

      {/* Submitted deliverables info if exists */}
      {(milestone.githubUrl || milestone.demoUrl || milestone.deliverableUrl || milestone.submissionNotes) && (
        <div className="p-3.5 rounded-xl bg-purple-950/50 border border-purple-800/40 text-xs space-y-2">
          <div className="text-purple-300 font-bold flex items-center gap-1.5 text-xs">
            <Paperclip className="w-3.5 h-3.5" /> Submitted Work Deliverable
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {milestone.githubUrl && (
              <a
                href={milestone.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-[#0d0928] border border-purple-800/40 text-blue-400 hover:underline flex items-center gap-2 truncate font-mono text-[11px]"
              >
                <Github className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                <span className="truncate">{milestone.githubUrl}</span>
              </a>
            )}

            {(milestone.demoUrl || milestone.deliverableUrl) && (
              <a
                href={milestone.demoUrl || milestone.deliverableUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-[#0d0928] border border-purple-800/40 text-emerald-400 hover:underline flex items-center gap-2 truncate font-mono text-[11px]"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{milestone.demoUrl || milestone.deliverableUrl}</span>
              </a>
            )}
          </div>

          {milestone.attachments && milestone.attachments.length > 0 && (
            <div className="text-[11px] text-gray-300 space-y-1">
              <span className="font-semibold text-gray-400 block">Uploaded Files:</span>
              <div className="flex flex-wrap gap-1.5">
                {milestone.attachments.map((file, idx) => (
                  <a
                    key={idx}
                    href={file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-purple-900/40 border border-purple-700/40 text-indigo-300 text-[10px] flex items-center gap-1 hover:underline"
                  >
                    <Paperclip className="w-3 h-3" /> File #{idx + 1}
                  </a>
                ))}
              </div>
            </div>
          )}

          {milestone.submissionNotes && (
            <p className="text-gray-300 text-[11px] italic bg-[#0d0928]/60 p-2 rounded-lg border border-purple-900/20">
              "{milestone.submissionNotes}"
            </p>
          )}

          {milestone.revisionReason && milestone.status === 'Revision Requested' && (
            <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-amber-300 text-[11px] space-y-0.5">
              <span className="font-bold flex items-center gap-1">
                <RotateCcw className="w-3 h-3" /> Client Revision Feedback:
              </span>
              <p>"{milestone.revisionReason}"</p>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons based on role and status */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-purple-900/30">
        <div>
          {isLocked && (
            <span className="text-[11px] text-gray-400 italic flex items-center gap-1">
              <Lock className="w-3 h-3 text-amber-400" /> Locked — Complete previous milestone to unlock
            </span>
          )}
          {isApproved && (
            <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Milestone Approved & ₹{Number(milestone.amount).toLocaleString('en-IN')} Released
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {role === 'freelancer' && (
            <>
              {(milestone.status === 'In Progress' || milestone.status === 'Revision Requested') && (
                <button
                  onClick={() => setShowSubmitModal(true)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {milestone.status === 'Revision Requested' ? 'Resubmit Milestone' : 'Submit Milestone'}
                </button>
              )}
            </>
          )}

          {role === 'client' && (
            <>
              {milestone.status === 'Submitted' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowRevisionModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-amber-950/60 border border-amber-500/40 hover:bg-amber-900 text-amber-300 text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Request Revision
                  </button>
                  <button
                    onClick={handleApprove}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Approve & Release ₹{Number(milestone.amount).toLocaleString('en-IN')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Submit Work Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#181345] border border-purple-500/40 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-purple-400" /> Submit Milestone Deliverables
              </h3>
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="bg-[#100c2e] p-3 rounded-xl border border-purple-900/30 text-xs space-y-1">
              <div className="font-bold text-purple-300">{milestone.title}</div>
              <div className="text-gray-400">Escrow Value: ₹{Number(milestone.amount).toLocaleString('en-IN')}</div>
            </div>

            <form onSubmit={handleSubmitDeliverable} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-gray-300 block mb-1">Milestone Title</label>
                <input
                  type="text"
                  readOnly
                  value={milestone.title}
                  className="w-full bg-[#100c2e]/60 border border-purple-900/40 rounded-xl px-3.5 py-2 text-gray-300 font-semibold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-300 block mb-1 flex items-center gap-1">
                  <Github className="w-3.5 h-3.5 text-purple-400" /> GitHub Repository URL
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://github.com/username/project-repo"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full bg-[#100c2e] border border-purple-800/60 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-300 block mb-1 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" /> Live Demo URL
                </label>
                <input
                  type="url"
                  placeholder="https://demo-app.vercel.app"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  className="w-full bg-[#100c2e] border border-purple-800/60 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-300 block mb-1 flex items-center gap-1">
                  <Paperclip className="w-3.5 h-3.5 text-indigo-400" /> Uploaded Files / Document URLs
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/..."
                    value={newFileUrl}
                    onChange={(e) => setNewFileUrl(e.target.value)}
                    className="flex-1 bg-[#100c2e] border border-purple-800/60 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-purple-400 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddFile}
                    className="px-3 py-2 rounded-xl bg-purple-800 hover:bg-purple-700 text-white font-bold text-xs"
                  >
                    Add File
                  </button>
                </div>
                {uploadedFiles.length > 0 && (
                  <div className="space-y-1">
                    {uploadedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-1.5 rounded bg-purple-950/40 text-[11px] text-gray-300 font-mono truncate">
                        <span className="truncate">{file}</span>
                        <button
                          type="button"
                          onClick={() => setUploadedFiles(uploadedFiles.filter((_, i) => i !== idx))}
                          className="text-rose-400 hover:text-rose-300 ml-2"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="font-semibold text-gray-300 block mb-1">Additional Notes & Technical Remarks</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Summarize key completed tasks, test instructions, or setup details..."
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  className="w-full bg-[#100c2e] border border-purple-800/60 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-purple-400 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-purple-900/30">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 text-gray-300 font-bold hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold shadow-lg"
                >
                  Submit Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revision Modal */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#181345] border border-amber-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-amber-400" /> Request Revision
            </h3>
            <p className="text-xs text-gray-300">
              Detail required fixes or enhancements for <span className="text-white font-bold">{milestone.title}</span> before approving payment.
            </p>
            <form onSubmit={handleRequestRevision} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-gray-300 block mb-1">Revision Reason & Feedback</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Please fix the responsive layout on mobile views and update JWT auth error handling..."
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  className="w-full bg-[#100c2e] border border-amber-800/60 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRevisionModal(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 text-gray-300 font-bold hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-lg"
                >
                  Send Revision Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

