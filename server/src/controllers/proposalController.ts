import { Request, Response } from 'express';
import { Proposal, Contract } from '../../src/types';
import { generateAIProposal } from '../services/geminiService';
import { ensureContractProgress, getDefaultMilestones } from '../services/progressHelper';
import { ProposalModel, JobModel, UserModel, ContractModel } from '../models/Schemas';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

export const getProposalsByJob = async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const jobProposals = await ProposalModel.find({ jobId }).sort({ _id: -1 }).lean();
    const cleaned = jobProposals.map((p) => cleanDoc(p));
    return res.json({ success: true, count: cleaned.length, proposals: cleaned });
  } catch (err: any) {
    console.error('getProposalsByJob error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching proposals.' });
  }
};

export const submitProposal = async (req: Request, res: Response) => {
  try {
    const { jobId, freelancerId, coverLetter, proposedAmount, estimatedDays, useAI } = req.body;

    const job = await JobModel.findOne({ id: jobId }).lean();
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const freelancer = freelancerId
      ? await UserModel.findOne({ id: freelancerId }).lean()
      : null;

    let finalCoverLetter = coverLetter;
    if (useAI && freelancer) {
      finalCoverLetter = await generateAIProposal(
        job.title,
        job.description,
        freelancer.name,
        freelancer.skills || ['React']
      );
    }

    const newProposalData: Proposal = {
      id: `prop-${Date.now()}`,
      jobId,
      freelancerId: freelancer?.id || freelancerId || `u-${Date.now()}`,
      freelancerName: freelancer?.name || 'Freelancer',
      freelancerAvatar:
        freelancer?.avatar ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      freelancerTitle: freelancer?.title || 'Freelance Specialist',
      freelancerRating: freelancer?.rating || 5.0,
      freelancerReviewsCount: freelancer?.reviewsCount || 0,
      coverLetter: finalCoverLetter || '',
      proposedAmount: Number(proposedAmount) || job.budgetMin,
      estimatedDays: Number(estimatedDays) || 7,
      status: 'Pending',
      createdAt: 'Just now',
    };

    const createdProposal = await ProposalModel.create(newProposalData);

    await JobModel.updateOne({ id: jobId }, { $inc: { proposalsCount: 1 } });

    if (freelancer) {
      await UserModel.updateOne({ id: freelancer.id }, { $inc: { proposalsSent: 1 } });
    }

    return res.status(201).json({ success: true, proposal: cleanDoc(createdProposal) });
  } catch (err: any) {
    console.error('submitProposal error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while submitting proposal.' });
  }
};

export const updateProposalStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const proposal = await ProposalModel.findOne({ id });
    if (!proposal) {
      return res.status(404).json({ success: false, message: 'Proposal not found' });
    }

    proposal.status = status;
    await proposal.save();

    let contract: Contract | null = null;

    if (status === 'Accepted') {
      const job = await JobModel.findOne({ id: proposal.jobId });
      if (job) {
        job.status = 'Active';
        await job.save();

        const client = await UserModel.findOne({ id: job.clientId }).lean();
        const freelancer = await UserModel.findOne({ id: proposal.freelancerId }).lean();

        const existingContract = await ContractModel.findOne({
          $or: [{ proposalId: proposal.id }, { jobId: job.id }],
        }).lean();

        if (!existingContract) {
          const contractId = `contract-${Date.now()}`;
          const budget = proposal.proposedAmount || job.budgetMax || job.budgetMin || 0;
          const initialMilestones = getDefaultMilestones(
            budget,
            job.category,
            job.title,
            job.description,
            job.skills || [],
            contractId
          );

          const newContractData: Contract = {
            id: contractId,
            jobId: job.id,
            proposalId: proposal.id,
            clientId: job.clientId || client?.id || '',
            clientName: job.clientName || client?.name || 'Client',
            clientAvatar: job.clientAvatar || client?.avatar || '',
            freelancerId: proposal.freelancerId,
            freelancerName: proposal.freelancerName || freelancer?.name || 'Freelancer',
            freelancerAvatar: proposal.freelancerAvatar || freelancer?.avatar || '',
            title: job.title,
            description: job.description,
            budget,
            skills: job.skills || [],
            location: job.location || 'Noida',
            paymentStatus: 'Held in Escrow',
            projectStatus: 'Active',
            milestones: initialMilestones,
            createdAt: new Date().toISOString(),
          };

          ensureContractProgress(newContractData);
          const createdContract = await ContractModel.create(newContractData);
          contract = cleanDoc(createdContract) as Contract;
        } else {
          const cleaned = cleanDoc(existingContract) as Contract;
          if (!cleaned.milestones || cleaned.milestones.length === 0) {
            cleaned.milestones = getDefaultMilestones(
              cleaned.budget,
              job.category,
              job.title,
              job.description,
              job.skills || [],
              cleaned.id
            );
          }
          ensureContractProgress(cleaned);
          await ContractModel.updateOne(
            { id: cleaned.id },
            {
              $set: {
                milestones: cleaned.milestones,
                startedAt: cleaned.startedAt,
                estimatedCompletion: cleaned.estimatedCompletion,
                currentStage: cleaned.currentStage,
                progress: cleaned.progress,
                timeline: cleaned.timeline,
              },
            }
          );
          contract = cleaned;
        }
      }
    }

    return res.json({ success: true, proposal: cleanDoc(proposal), contract });
  } catch (err: any) {
    console.error('updateProposalStatus error:', err);
    return res.status(400).json({ success: false, message: err?.message || 'Failed to update proposal status.' });
  }
};

export const updateProposal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { coverLetter, proposedAmount, estimatedDays } = req.body;

    const updates: Record<string, any> = {};
    if (coverLetter !== undefined) updates.coverLetter = coverLetter;
    if (proposedAmount !== undefined) updates.proposedAmount = Number(proposedAmount);
    if (estimatedDays !== undefined) updates.estimatedDays = Number(estimatedDays);

    const updated = await ProposalModel.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Proposal not found' });
    }

    return res.json({ success: true, proposal: cleanDoc(updated) });
  } catch (err: any) {
    console.error('updateProposal error:', err);
    return res.status(400).json({ success: false, message: err?.message || 'Failed to update proposal.' });
  }
};

export const deleteProposal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const removed = await ProposalModel.findOneAndDelete({ id }).lean();
    if (!removed) {
      return res.status(404).json({ success: false, message: 'Proposal not found' });
    }

    await JobModel.updateOne(
      { id: removed.jobId, proposalsCount: { $gt: 0 } },
      { $inc: { proposalsCount: -1 } }
    );

    return res.json({ success: true, message: 'Proposal withdrawn', id });
  } catch (err: any) {
    console.error('deleteProposal error:', err);
    return res.status(500).json({ success: false, message: 'Database error while deleting proposal.' });
  }
};
