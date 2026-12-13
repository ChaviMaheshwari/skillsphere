import React, { useState } from 'react';
import { Milestone } from '../../types';
import { MilestoneCard } from './MilestoneCard';
import { Layers, CheckCircle2, ShieldCheck, DollarSign, Edit3, X, Save, AlertCircle } from 'lucide-react';
import { updateContractMilestonesApi } from '../../services/api';

interface MilestoneTrackerProps {
  milestones: Milestone[];
  role: 'client' | 'freelancer' | 'admin' | string;
  contractId?: string;
  onAction?: (action: 'start' | 'submit' | 'approve' | 'revision', milestoneId: string, data?: any) => void;
  onMilestonesUpdated?: () => void;
}

export const MilestoneTracker: React.FC<MilestoneTrackerProps> = ({
  milestones = [],
  role,
  contractId,
  onAction,
  onMilestonesUpdated,
}) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [editableMilestones, setEditableMilestones] = useState<Milestone[]>([]);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const totalAmount = milestones.reduce((sum, m) => sum + (Number(m.amount) || 0), 0);
  const releasedAmount = milestones
    .filter((m) => m.status === 'Approved' || m.status === 'Released')
    .reduce((sum, m) => sum + (Number(m.amount) || 0), 0);
  const pendingAmount = totalAmount - releasedAmount;

  const handleOpenEdit = () => {
    setEditableMilestones(JSON.parse(JSON.stringify(milestones)));
    setEditError(null);
    setShowEditModal(true);
  };

  const handleSaveMilestones = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractId) {
      setEditError('Contract ID missing');
      return;
    }

    try {
      setSaving(true);
      setEditError(null);
      await updateContractMilestonesApi(contractId, editableMilestones);
      setShowEditModal(false);
      if (onMilestonesUpdated) {
        onMilestonesUpdated();
      }
    } catch (err: any) {
      setEditError(err.message || 'Failed to update milestones');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#181245]/90 border border-purple-900/40 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
          <div className="p-2.5 rounded-xl bg-purple-600/20 text-purple-300 border border-purple-500/30">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-semibold uppercase block">Total Contract Budget</span>
            <div className="text-lg font-black text-white">₹{totalAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div className="bg-[#181245]/90 border border-emerald-900/40 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
          <div className="p-2.5 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-semibold uppercase block">Released Earnings</span>
            <div className="text-lg font-black text-emerald-400">₹{releasedAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div className="bg-[#181245]/90 border border-amber-900/40 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
          <div className="p-2.5 rounded-xl bg-amber-600/20 text-amber-400 border border-amber-500/30">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-semibold uppercase block">In Escrow / Remaining</span>
            <div className="text-lg font-black text-amber-300">₹{pendingAmount.toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      {/* List of Milestone Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" /> Contract Milestones ({milestones.length})
          </h3>

          {role === 'client' && contractId && milestones.length > 0 && (
            <button
              onClick={handleOpenEdit}
              className="px-3.5 py-1.5 rounded-xl bg-purple-900/50 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/40 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
            >
              <Edit3 className="w-3.5 h-3.5 text-purple-400" /> Edit Milestones
            </button>
          )}
        </div>

        {milestones.length === 0 ? (
          <div className="p-8 text-center text-gray-400 bg-[#181245]/60 border border-purple-900/30 rounded-2xl">
            No active milestones configured for this contract yet.
          </div>
        ) : (
          milestones.map((m) => (
            <MilestoneCard key={m.id} milestone={m} role={role} onAction={onAction} />
          ))
        )}
      </div>

      {/* Client Edit Milestones Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#181345] border border-purple-500/40 rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-purple-400" /> Edit Contract Milestones
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-purple-900/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveMilestones} className="space-y-4">
              {editableMilestones.map((m, idx) => (
                <div key={m.id || idx} className="bg-[#100c2e]/80 border border-purple-900/40 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                      Phase {idx + 1}
                    </span>
                    <span className="text-[10px] text-gray-400 font-mono">ID: {m.id}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-gray-300">Milestone Title</label>
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) => {
                          const updated = [...editableMilestones];
                          updated[idx].title = e.target.value;
                          setEditableMilestones(updated);
                        }}
                        required
                        className="w-full bg-[#181245] border border-purple-800/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-300">Amount (₹)</label>
                      <input
                        type="number"
                        value={m.amount}
                        onChange={(e) => {
                          const updated = [...editableMilestones];
                          updated[idx].amount = Number(e.target.value) || 0;
                          setEditableMilestones(updated);
                        }}
                        required
                        className="w-full bg-[#181245] border border-purple-800/60 rounded-xl px-3 py-2 text-xs text-emerald-400 font-bold focus:outline-none focus:border-purple-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-gray-300">Deliverables Description</label>
                    <textarea
                      rows={2}
                      value={m.description}
                      onChange={(e) => {
                        const updated = [...editableMilestones];
                        updated[idx].description = e.target.value;
                        setEditableMilestones(updated);
                      }}
                      required
                      className="w-full bg-[#181245] border border-purple-800/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400 resize-none leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-300">Due Date</label>
                      <input
                        type="date"
                        value={m.dueDate}
                        onChange={(e) => {
                          const updated = [...editableMilestones];
                          updated[idx].dueDate = e.target.value;
                          setEditableMilestones(updated);
                        }}
                        className="w-full bg-[#181245] border border-purple-800/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-300">Tasks (Comma separated)</label>
                      <input
                        type="text"
                        value={m.tasks ? m.tasks.join(', ') : ''}
                        onChange={(e) => {
                          const updated = [...editableMilestones];
                          updated[idx].tasks = e.target.value.split(',').map((t) => t.trim()).filter(Boolean);
                          setEditableMilestones(updated);
                        }}
                        placeholder="Task 1, Task 2, Task 3"
                        className="w-full bg-[#181245] border border-purple-800/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-purple-900/40">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 text-gray-300 text-xs font-bold hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> {saving ? 'Saving Changes...' : 'Save Milestones'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
