import { Request, Response } from 'express';
import { Contract } from '../../src/types';
import { ContractModel, JobModel, ProposalModel, UserModel } from '../models/Schemas';
import {
  ensureContractProgress,
  ensureContractProgressInDB,
  getDefaultMilestones,
} from '../services/progressHelper';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

export const getContractById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const contractDoc = await ContractModel.findOne({
      $or: [{ id }, { jobId: id }, { proposalId: id }],
    }).lean();

    if (!contractDoc) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const contract = await ensureContractProgressInDB(cleanDoc(contractDoc));
    return res.json({ success: true, contract });
  } catch (err: any) {
    console.error('getContractById error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching contract.' });
  }
};

export const getContracts = async (req: Request, res: Response) => {
  try {
    const { userId, jobId, proposalId, role } = req.query;

    const filter: Record<string, any> = {};

    if (jobId) {
      filter.jobId = String(jobId);
    }
    if (proposalId) {
      filter.proposalId = String(proposalId);
    }
    if (userId) {
      const uid = String(userId);
      if (role === 'freelancer') {
        filter.freelancerId = uid;
      } else if (role === 'client') {
        filter.clientId = uid;
      } else {
        filter.$or = [{ clientId: uid }, { freelancerId: uid }];
      }
    }

    const results = await ContractModel.find(filter).sort({ _id: -1 }).lean();
    const cleaned = results.map((c) => cleanDoc(c));

    return res.json({ success: true, count: cleaned.length, contracts: cleaned });
  } catch (err: any) {
    console.error('getContracts error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching contracts.' });
  }
};

export const createContract = async (req: Request, res: Response) => {
  try {
    const { jobId, proposalId, clientId, freelancerId, paymentStatus, projectStatus } = req.body;

    const job = await JobModel.findOne({ id: jobId }).lean();
    const proposal = await ProposalModel.findOne({ id: proposalId }).lean();

    if (!job || !proposal) {
      return res.status(404).json({ success: false, message: 'Job or Proposal not found' });
    }

    const existing = await ContractModel.findOne({ jobId, proposalId }).lean();
    if (existing) {
      const contract = await ensureContractProgressInDB(cleanDoc(existing));
      return res.status(201).json({ success: true, contract });
    }

    const effectiveClientId = clientId || job.clientId;
    const effectiveFreelancerId = freelancerId || proposal.freelancerId;

    const client = effectiveClientId
      ? await UserModel.findOne({ id: effectiveClientId }).lean()
      : null;
    const freelancer = effectiveFreelancerId
      ? await UserModel.findOne({ id: effectiveFreelancerId }).lean()
      : null;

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

    const contractData: Contract = {
      id: contractId,
      jobId: job.id,
      proposalId: proposal.id,
      clientId: job.clientId || clientId || client?.id || '',
      clientName: job.clientName || client?.name || 'Client',
      clientAvatar: job.clientAvatar || client?.avatar || '',
      freelancerId: proposal.freelancerId || freelancerId || freelancer?.id || '',
      freelancerName: proposal.freelancerName || freelancer?.name || 'Freelancer',
      freelancerAvatar: proposal.freelancerAvatar || freelancer?.avatar || '',
      title: job.title,
      description: job.description,
      budget,
      skills: job.skills || [],
      location: job.location || 'Noida',
      paymentStatus: paymentStatus || 'Held in Escrow',
      projectStatus: projectStatus || 'Active',
      milestones: initialMilestones,
      createdAt: new Date().toISOString(),
    };

    ensureContractProgress(contractData, {
      category: job.category,
      title: job.title,
      description: job.description,
      skills: job.skills || [],
    });

    const created = await ContractModel.create(contractData);
    return res.status(201).json({ success: true, contract: cleanDoc(created) });
  } catch (err: any) {
    console.error('createContract error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while creating contract.' });
  }
};

export const updateContract = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { paymentStatus, projectStatus, deliverableUrl, submissionNotes, submittedAt } = req.body;

    const contract = await ContractModel.findOne({ $or: [{ id }, { jobId: id }] });
    if (!contract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const wasAlreadyReleasedOrCompleted =
      contract.paymentStatus === 'Released' ||
      contract.paymentStatus === 'released' ||
      contract.projectStatus === 'Completed' ||
      contract.projectStatus === 'completed';

    if (paymentStatus) contract.paymentStatus = paymentStatus;
    if (projectStatus) contract.projectStatus = projectStatus;
    if (deliverableUrl !== undefined) contract.deliverableUrl = deliverableUrl;
    if (submissionNotes !== undefined) contract.submissionNotes = submissionNotes;
    if (submittedAt !== undefined) contract.submittedAt = submittedAt;

    const becomingReleasedOrCompleted =
      paymentStatus === 'Released' ||
      paymentStatus === 'released' ||
      projectStatus === 'Completed' ||
      projectStatus === 'completed';

    if (becomingReleasedOrCompleted) {
      contract.paymentStatus = 'released';
      contract.projectStatus = 'completed';
      contract.workSubmitted = false;
      contract.completedAt = contract.completedAt || new Date().toISOString();

      // Guard against duplicate earnings credits on repeated completion/release calls
      if (!wasAlreadyReleasedOrCompleted) {
        if (contract.freelancerId) {
          await UserModel.updateOne(
            { id: contract.freelancerId },
            {
              $inc: {
                earnings: Number(contract.budget) || 0,
                completedJobs: 1,
              },
            }
          );
        }
        if (contract.jobId) {
          await JobModel.updateOne(
            { id: contract.jobId },
            { $set: { status: 'Completed' } }
          );
        }
      }
    }

    await contract.save();
    return res.json({ success: true, contract: cleanDoc(contract) });
  } catch (err: any) {
    console.error('updateContract error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while updating contract.' });
  }
};
