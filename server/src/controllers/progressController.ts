import { Request, Response } from 'express';
import {
  ensureContractProgressInDB,
  updateProgressStage,
  PROJECT_STAGES,
} from '../services/progressHelper';
import { ContractModel } from '../models/Schemas';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

export const getContractProgress = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const contractDoc = await ContractModel.findOne({
      $or: [{ id }, { jobId: id }, { proposalId: id }],
    });

    if (!contractDoc) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const contract = await ensureContractProgressInDB(contractDoc);

    return res.json({
      success: true,
      progress: contract.progress || 20,
      currentStage: contract.currentStage || 'Work Started',
      timeline: contract.timeline || [],
      estimatedCompletion: contract.estimatedCompletion || '14 Days',
      startedAt: contract.startedAt,
      completedAt: contract.completedAt,
      milestones: contract.milestones || [],
      contract,
    });
  } catch (error: any) {
    console.error('getContractProgress error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateContractProgress = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      milestones,
      currentStage,
      progress,
      estimatedCompletion,
      milestoneId,
      action,
      notes,
      deliverableUrl,
      submissionNotes,
    } = req.body;

    const contract = await ContractModel.findOne({
      $or: [{ id }, { jobId: id }, { proposalId: id }],
    });
    if (!contract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    await ensureContractProgressInDB(contract);

    if (Array.isArray(milestones)) {
      contract.milestones = milestones;
      contract.markModified('milestones');
    }

    if (estimatedCompletion) {
      contract.estimatedCompletion = estimatedCompletion;
    }

    // Individual milestone status action
    if (milestoneId && contract.milestones) {
      const targetMilestone = contract.milestones.find(
        (m: any) => m.id === milestoneId || (typeof m.title === 'string' && m.title.includes(milestoneId))
      );
      if (targetMilestone) {
        if (action === 'start') {
          if (targetMilestone.status === 'Approved' || targetMilestone.status === 'Released') {
            return res.status(409).json({
              success: false,
              message: 'Cannot restart an already approved or released milestone.',
            });
          }
          targetMilestone.status = 'In Progress';
          targetMilestone.progress = 50;
          contract.markModified('milestones');
          await updateProgressStage(
            contract,
            `${targetMilestone.title.split(':')[0]} In Progress`,
            req.body.updatedBy || 'Freelancer',
            'Freelancer started work on milestone.'
          );
        } else if (action === 'submit') {
          if (targetMilestone.status === 'Approved' || targetMilestone.status === 'Released') {
            return res.status(409).json({
              success: false,
              message: 'Milestone has already been approved and released.',
            });
          }
          targetMilestone.status = 'Submitted';
          targetMilestone.progress = 90;
          targetMilestone.submittedAt = new Date().toISOString();
          targetMilestone.deliverableUrl = deliverableUrl || targetMilestone.deliverableUrl;
          targetMilestone.submissionNotes = submissionNotes || targetMilestone.submissionNotes;
          contract.markModified('milestones');
          await updateProgressStage(
            contract,
            `${targetMilestone.title.split(':')[0]} Submitted`,
            req.body.updatedBy || 'Freelancer',
            submissionNotes || 'Deliverables submitted for review.'
          );
        } else if (action === 'approve') {
          if (targetMilestone.status === 'Approved' || targetMilestone.status === 'Released') {
            return res.status(409).json({
              success: false,
              message: 'Milestone has already been approved.',
            });
          }
          targetMilestone.status = 'Approved';
          targetMilestone.progress = 100;
          targetMilestone.approvedAt = new Date().toISOString();
          contract.markModified('milestones');
          await updateProgressStage(
            contract,
            `${targetMilestone.title.split(':')[0]} Approved`,
            req.body.updatedBy || 'Client',
            notes || 'Milestone approved by client.'
          );
        } else if (action === 'revision') {
          if (targetMilestone.status === 'Approved' || targetMilestone.status === 'Released') {
            return res.status(409).json({
              success: false,
              message: 'Cannot request revision on an already approved milestone.',
            });
          }
          targetMilestone.status = 'Revision Requested';
          targetMilestone.progress = 60;
          targetMilestone.submissionNotes = notes || 'Revision requested';
          contract.markModified('milestones');
          await updateProgressStage(
            contract,
            `Milestone Revision Requested`,
            req.body.updatedBy || 'Client',
            notes || 'Client requested revisions.'
          );
        }
      }
    } else if (currentStage) {
      await updateProgressStage(contract, currentStage, req.body.updatedBy || 'User', notes);
    } else if (typeof progress === 'number') {
      contract.progress = progress;
    }

    await contract.save();
    const cleaned = cleanDoc(contract);

    return res.json({
      success: true,
      message: 'Contract progress updated successfully.',
      contract: cleaned,
      progress: cleaned.progress,
      currentStage: cleaned.currentStage,
      milestones: cleaned.milestones,
      timeline: cleaned.timeline,
    });
  } catch (error: any) {
    console.error('updateContractProgress error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateContractStage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { stageName, notes, updatedBy } = req.body;

    if (!stageName) {
      return res.status(400).json({ success: false, message: 'stageName is required' });
    }

    const contract = await ContractModel.findOne({
      $or: [{ id }, { jobId: id }, { proposalId: id }],
    });
    if (!contract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const updated = await updateProgressStage(contract, stageName, updatedBy || 'User', notes);
    const cleaned = cleanDoc(updated);

    return res.json({
      success: true,
      message: `Project stage advanced to '${stageName}'`,
      contract: cleaned,
      progress: cleaned.progress,
      currentStage: cleaned.currentStage,
      timeline: cleaned.timeline,
    });
  } catch (error: any) {
    console.error('updateContractStage error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getContractTimeline = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const contractDoc = await ContractModel.findOne({
      $or: [{ id }, { jobId: id }, { proposalId: id }],
    });

    if (!contractDoc) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const contract = await ensureContractProgressInDB(contractDoc);

    return res.json({
      success: true,
      currentStage: contract.currentStage,
      progress: contract.progress,
      timeline: contract.timeline || [],
      stages: PROJECT_STAGES,
    });
  } catch (error: any) {
    console.error('getContractTimeline error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
