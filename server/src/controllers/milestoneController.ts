import { Request, Response } from 'express';
import {
  ensureContractProgressInDB,
  updateProgressStage,
} from '../services/progressHelper';
import { PaymentTransaction, Invoice, NotificationItem } from '../../src/types';
import {
  ContractModel,
  PaymentModel,
  InvoiceModel,
  NotificationModel,
  UserModel,
  JobModel,
} from '../models/Schemas';
import { generateMilestonesForContract } from '../services/geminiService';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

/**
 * GET /contracts/:id/milestones
 * Fetch all milestones for a contract (scoped to participant)
 */
export const getContractMilestones = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const contractDoc = await ContractModel.findOne({ $or: [{ id }, { jobId: id }] });

    if (!contractDoc) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    // Security check: only contract participants (or admin) can access
    const requestingUserId = (req as any).user?.id || (req.query.userId as string);
    const requestingUserRole = (req as any).user?.role || (req.query.role as string);

    if (requestingUserId && requestingUserRole !== 'admin') {
      if (
        contractDoc.clientId !== requestingUserId &&
        contractDoc.freelancerId !== requestingUserId
      ) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You are not authorized to view milestones for this contract',
        });
      }
    }

    const contract = await ensureContractProgressInDB(contractDoc);
    return res.json({
      success: true,
      contractId: contract.id,
      milestones: contract.milestones || [],
      progress: contract.progress || 0,
      currentStage: contract.currentStage || 'Work Started',
    });
  } catch (err: any) {
    console.error('getContractMilestones error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching milestones.' });
  }
};

/**
 * GET /milestones/:id
 * Fetch specific milestone by ID
 */
export const getMilestoneById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { contractId } = req.query;

    let targetContract = contractId
      ? await ContractModel.findOne({ id: String(contractId) })
      : null;

    if (!targetContract) {
      targetContract = await ContractModel.findOne({ 'milestones.id': id });
    }

    if (!targetContract) {
      return res.status(404).json({ success: false, message: 'Milestone or Contract not found' });
    }

    const contract = await ensureContractProgressInDB(targetContract);
    const milestone = contract.milestones?.find((m) => m.id === id);

    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Milestone not found in contract' });
    }

    return res.json({ success: true, milestone, contractId: contract.id });
  } catch (err: any) {
    console.error('getMilestoneById error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching milestone.' });
  }
};

/**
 * POST /milestones/:id/submit
 * Freelancer submits work deliverable for a specific milestone
 */
export const submitMilestone = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      contractId,
      description,
      githubUrl,
      demoUrl,
      uploadedFiles,
      additionalNotes,
      notes,
    } = req.body;

    const targetContract = await ContractModel.findOne({
      $or: [{ id: contractId || id }, { 'milestones.id': id }],
    });

    if (!targetContract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    await ensureContractProgressInDB(targetContract);

    const exact = targetContract.milestones?.find((m: any) => m.id === id);
    if (exact && (exact.status === 'Approved' || exact.status === 'Released')) {
      return res.status(409).json({
        success: false,
        message: 'Milestone has already been approved and cannot be resubmitted.',
      });
    }

    const milestone =
      exact ||
      targetContract.milestones?.find(
        (m: any) => m.status === 'In Progress' || m.status === 'Revision Requested'
      );

    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Active milestone not found' });
    }

    if (milestone.status === 'Approved' || milestone.status === 'Released') {
      return res.status(409).json({
        success: false,
        message: 'Milestone has already been approved and cannot be resubmitted.',
      });
    }

    const subNotes = notes || additionalNotes || description || '';
    const subDemo = demoUrl || githubUrl || '';

    // Update milestone fields
    milestone.status = 'Submitted';
    milestone.submittedAt = new Date().toISOString();
    milestone.githubUrl = githubUrl || milestone.githubUrl || '';
    milestone.demoUrl = subDemo || milestone.demoUrl || '';
    milestone.deliverableUrl = subDemo || githubUrl || '';
    milestone.submissionNotes = subNotes;
    milestone.notes = subNotes;
    milestone.attachments = uploadedFiles || milestone.attachments || [];
    milestone.progress = 90;

    // Update contract status
    targetContract.projectStatus = 'Milestone Under Review';
    targetContract.workSubmitted = true;
    targetContract.deliverableUrl = subDemo;
    targetContract.submissionNotes = subNotes;
    targetContract.submittedAt = milestone.submittedAt;
    targetContract.markModified('milestones');

    const stagePrefix = milestone.title.includes('Milestone 1')
      ? 'Milestone 1 Submitted'
      : milestone.title.includes('Milestone 2')
      ? 'Milestone 2 Submitted'
      : 'Milestone 3 Submitted';

    await updateProgressStage(targetContract, stagePrefix, 'Freelancer', subNotes);
    await targetContract.save();

    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const clientNotif: NotificationItem = {
      id: `notif-${uniqueSuffix}-c`,
      userId: targetContract.clientId,
      title: `Milestone Submitted: ${milestone.title}`,
      message: `${targetContract.freelancerName || 'Freelancer'} submitted work for '${milestone.title}'. Please review the submission.`,
      type: 'submission',
      link: '/client-dashboard',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    const freelancerNotif: NotificationItem = {
      id: `notif-${uniqueSuffix}-f`,
      userId: targetContract.freelancerId,
      title: `Milestone Submitted`,
      message: `Your work for '${milestone.title}' was submitted successfully and is under review by the client.`,
      type: 'submission',
      link: '/freelancer-dashboard',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await NotificationModel.create([clientNotif, freelancerNotif]);

    return res.json({
      success: true,
      milestone,
      contract: cleanDoc(targetContract),
      message: `Milestone '${milestone.title}' submitted successfully for client review!`,
    });
  } catch (err: any) {
    console.error('submitMilestone error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while submitting milestone.' });
  }
};

/**
 * PATCH /milestones/:id/approve
 * Client approves milestone work & releases funds ONLY for this milestone
 */
export const approveMilestone = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { contractId } = req.body;

    const targetContract = await ContractModel.findOne({
      $or: [{ id: contractId || id }, { 'milestones.id': id }],
    });

    if (!targetContract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    await ensureContractProgressInDB(targetContract);

    const exact = targetContract.milestones?.find((m: any) => m.id === id);
    if (exact && (exact.status === 'Approved' || exact.status === 'Released' || exact.releasedAt)) {
      return res.status(409).json({
        success: false,
        message: `Milestone '${exact.title}' has already been approved and payment released.`,
      });
    }

    const milestone =
      exact || targetContract.milestones?.find((m: any) => m.status === 'Submitted');

    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Submitted milestone not found for approval' });
    }

    if (milestone.status === 'Approved' || milestone.status === 'Released' || milestone.releasedAt) {
      return res.status(409).json({
        success: false,
        message: `Milestone '${milestone.title}' has already been approved and payment released.`,
      });
    }

    const milestoneJobTitle = `${targetContract.title} - ${milestone.title}`;
    const existingReleasePayment = await PaymentModel.findOne({
      jobId: targetContract.jobId,
      jobTitle: milestoneJobTitle,
      status: 'Released',
    }).lean();

    if (existingReleasePayment) {
      return res.status(409).json({
        success: false,
        message: `Payment for '${milestone.title}' has already been released.`,
      });
    }

    const releaseAmount = Number(milestone.amount) || 0;

    // Mark milestone approved & released
    milestone.status = 'Approved';
    milestone.approvedAt = new Date().toISOString();
    milestone.releasedAt = milestone.approvedAt;
    milestone.progress = 100;

    // Unlock next milestone if present
    const currentIndex = targetContract.milestones?.findIndex((m: any) => m.id === milestone.id);
    const nextMilestone =
      currentIndex !== undefined && currentIndex >= 0 && targetContract.milestones
        ? targetContract.milestones[currentIndex + 1]
        : null;

    if (nextMilestone && nextMilestone.status === 'Pending') {
      nextMilestone.status = 'In Progress';
      nextMilestone.progress = 0;
    }

    // Calculate overall progress based on approved milestones
    const approvedCount =
      targetContract.milestones?.filter(
        (m: any) => m.status === 'Approved' || m.status === 'Released'
      ).length || 0;
    const totalMilestones = targetContract.milestones?.length || 3;
    targetContract.progress = Math.round((approvedCount / totalMilestones) * 100);

    const isFinalMilestone = approvedCount >= totalMilestones;

    if (isFinalMilestone) {
      targetContract.projectStatus = 'Completed';
      targetContract.paymentStatus = 'Released';
      targetContract.completedAt = new Date().toISOString();
    } else {
      targetContract.projectStatus = 'Active';
    }

    targetContract.markModified('milestones');

    // Release payment ONLY for this milestone to freelancer wallet
    const freelancerFilter = targetContract.freelancerId
      ? { id: targetContract.freelancerId }
      : { name: targetContract.freelancerName };
    const freelancerInc: Record<string, number> = { earnings: releaseAmount };
    if (isFinalMilestone) {
      freelancerInc.completedJobs = 1;
    }
    await UserModel.updateOne(freelancerFilter, { $inc: freelancerInc });

    if (isFinalMilestone && targetContract.jobId) {
      await JobModel.updateOne({ id: targetContract.jobId }, { $set: { status: 'Completed' } });
    }

    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    // Record Transaction
    const newTx: PaymentTransaction = {
      id: `pay-m-${uniqueSuffix}`,
      jobId: targetContract.jobId,
      jobTitle: milestoneJobTitle,
      clientName: targetContract.clientName || 'Client',
      freelancerName: targetContract.freelancerName || 'Freelancer',
      amount: releaseAmount,
      platformFee: Math.round(releaseAmount * 0.05),
      totalAmount: releaseAmount,
      status: 'Released',
      method: 'Milestone Escrow Release',
      paymentId: `pay_milestone_${uniqueSuffix}`,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    await PaymentModel.create(newTx);

    // Generate Invoice
    const newInvoice: Invoice = {
      id: `inv-${uniqueSuffix}`,
      contractId: targetContract.id,
      jobTitle: milestoneJobTitle,
      clientName: targetContract.clientName || 'Client',
      freelancerName: targetContract.freelancerName || 'Freelancer',
      amount: releaseAmount,
      platformFee: Math.round(releaseAmount * 0.05),
      totalAmount: releaseAmount,
      status: 'Paid',
      createdAt: new Date().toISOString(),
    };
    await InvoiceModel.create(newInvoice);

    if (isFinalMilestone) {
      await updateProgressStage(
        targetContract,
        'Project Completed',
        'Client',
        'All milestones completed and released.'
      );
    } else {
      const nextStageName = nextMilestone
        ? `${nextMilestone.title.split(':')[0]} In Progress`
        : 'Milestone Approved';
      await updateProgressStage(
        targetContract,
        nextStageName,
        'Client',
        `${milestone.title} approved and payment released.`
      );
    }

    await targetContract.save();

    const notifSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const freelancerNotif: NotificationItem = {
      id: `notif-${notifSuffix}-f`,
      userId: targetContract.freelancerId,
      title: `Payment Released: ₹${releaseAmount.toLocaleString('en-IN')}`,
      message: `Milestone '${milestone.title}' approved! ₹${releaseAmount.toLocaleString('en-IN')} added to your wallet.${
        nextMilestone ? ` '${nextMilestone.title}' is now unlocked!` : ' Project fully completed!'
      }`,
      type: 'payment',
      link: '/freelancer-dashboard',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    const clientNotif: NotificationItem = {
      id: `notif-${notifSuffix}-c`,
      userId: targetContract.clientId,
      title: `Milestone Payment Released`,
      message: `You approved '${milestone.title}' and released ₹${releaseAmount.toLocaleString('en-IN')} from Escrow.`,
      type: 'payment',
      link: '/client-dashboard',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await NotificationModel.create([freelancerNotif, clientNotif]);

    return res.json({
      success: true,
      milestone,
      contract: cleanDoc(targetContract),
      transaction: newTx,
      invoice: newInvoice,
      message: `Milestone '${milestone.title}' approved and ₹${releaseAmount.toLocaleString('en-IN')} released to freelancer wallet!`,
    });
  } catch (err: any) {
    console.error('approveMilestone error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while approving milestone.' });
  }
};

/**
 * PATCH /milestones/:id/request-revision
 * Client requests revision on a submitted milestone
 */
export const requestMilestoneRevision = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { contractId, revisionReason, notes } = req.body;

    const targetContract = await ContractModel.findOne({
      $or: [{ id: contractId || id }, { 'milestones.id': id }],
    });

    if (!targetContract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    await ensureContractProgressInDB(targetContract);

    const exact = targetContract.milestones?.find((m: any) => m.id === id);
    if (exact && (exact.status === 'Approved' || exact.status === 'Released')) {
      return res.status(409).json({
        success: false,
        message: 'Cannot request revision on an already approved milestone.',
      });
    }

    const milestone =
      exact || targetContract.milestones?.find((m: any) => m.status === 'Submitted');

    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Submitted milestone not found' });
    }

    const reason = revisionReason || notes || 'Client requested adjustments prior to approval.';

    milestone.status = 'Revision Requested';
    milestone.revisionReason = reason;
    targetContract.projectStatus = 'Revision Requested';
    targetContract.markModified('milestones');

    await targetContract.save();

    const freelancerNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-f`,
      userId: targetContract.freelancerId,
      title: `Revision Requested: ${milestone.title}`,
      message: `Client requested revisions for '${milestone.title}': "${reason}". Please address feedback and resubmit.`,
      type: 'revision',
      link: '/freelancer-dashboard',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await NotificationModel.create(freelancerNotif);

    return res.json({
      success: true,
      milestone,
      contract: cleanDoc(targetContract),
      message: 'Revision request successfully sent to freelancer.',
    });
  } catch (err: any) {
    console.error('requestMilestoneRevision error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while requesting revision.' });
  }
};

/**
 * PATCH /milestones/:id/release-payment
 * Alias route for milestone payment release
 */
export const releaseMilestonePayment = async (req: Request, res: Response) => {
  return approveMilestone(req, res);
};

/**
 * PUT /contracts/:id/milestones or PUT /contracts/:id
 * Client edits milestones for a contract
 */
export const updateContractMilestones = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { milestones } = req.body;

    const targetContract = await ContractModel.findOne({ $or: [{ id }, { jobId: id }] });
    if (!targetContract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const requestingUserId = (req as any).user?.id || req.body.userId;
    const requestingUserRole = (req as any).user?.role || req.body.role;

    // Only the client (or admin) can edit contract milestones
    if (
      requestingUserId &&
      requestingUserRole !== 'admin' &&
      targetContract.clientId !== requestingUserId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only the client can edit contract milestones',
      });
    }

    if (!Array.isArray(milestones)) {
      return res.status(400).json({ success: false, message: 'Milestones must be an array' });
    }

    targetContract.milestones = milestones.map((m: any, idx: number) => ({
      ...m,
      id: m.id || `${targetContract.id}-m${idx + 1}`,
      contractId: targetContract.id,
      status: m.status || (idx === 0 ? 'In Progress' : 'Pending'),
      progress: typeof m.progress === 'number' ? m.progress : 0,
      amount: Number(m.amount) || 0,
      dueDate: m.dueDate || new Date().toISOString().split('T')[0],
      tasks: Array.isArray(m.tasks) ? m.tasks : [],
    }));
    targetContract.markModified('milestones');

    await targetContract.save();

    return res.json({
      success: true,
      message: 'Contract milestones updated successfully',
      milestones: targetContract.milestones,
      contract: cleanDoc(targetContract),
    });
  } catch (err: any) {
    console.error('updateContractMilestones error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while updating milestones.' });
  }
};

/**
 * POST /milestones/generate
 * Dynamically generate tailored milestones for a contract (via Gemini AI or category templates)
 */
export const generateContractMilestones = async (req: Request, res: Response) => {
  try {
    const { contractId, jobTitle, jobDescription, jobCategory, skills, budget } = req.body;

    let targetContract = contractId
      ? await ContractModel.findOne({ $or: [{ id: contractId }, { jobId: contractId }] })
      : null;

    const job = targetContract?.jobId
      ? await JobModel.findOne({ id: targetContract.jobId }).lean()
      : null;

    const title = jobTitle || targetContract?.title || job?.title || 'Freelance Project';
    const desc = jobDescription || targetContract?.description || job?.description || '';
    const category = jobCategory || job?.category || 'General';
    const b = budget || targetContract?.budget || job?.budgetMax || 25000;
    const s = skills || targetContract?.skills || job?.skills || [];
    const cId = targetContract?.id || contractId;

    const generated = await generateMilestonesForContract(title, desc, category, b, s, cId);

    if (targetContract) {
      targetContract.milestones = generated;
      targetContract.markModified('milestones');
      await targetContract.save();
    }

    return res.json({
      success: true,
      message: 'Milestones dynamically generated',
      milestones: generated,
      contract: targetContract ? cleanDoc(targetContract) : null,
    });
  } catch (err: any) {
    console.error('generateContractMilestones error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while generating milestones.' });
  }
};
