import { Request, Response } from 'express';
import {
  SubmissionModel,
  ContractModel,
  NotificationModel,
  PaymentModel,
  InvoiceModel,
  UserModel,
  JobModel,
} from '../models/Schemas';
import { WorkSubmission, NotificationItem, Invoice, PaymentTransaction } from '../../src/types';
import { updateProgressStage } from '../services/progressHelper';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

export const createSubmission = async (req: Request, res: Response) => {
  try {
    const {
      contractId,
      projectId,
      clientId,
      freelancerId,
      workTitle,
      description,
      githubUrl,
      liveDemoUrl,
      uploadedFiles,
      additionalNotes,
      submittedAt,
    } = req.body;

    if (!contractId || !clientId || !freelancerId) {
      return res.status(400).json({ success: false, message: 'Missing required contract parameters' });
    }

    const contract = await ContractModel.findOne({
      $or: [{ id: contractId }, { jobId: contractId }],
    });
    if (!contract) {
      return res.status(404).json({ success: false, message: 'Associated contract not found' });
    }

    const now =
      submittedAt || new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

    const submissionData: WorkSubmission = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      contractId: contract.id,
      projectId: projectId || contract.jobId,
      clientId: clientId || contract.clientId,
      freelancerId: freelancerId || contract.freelancerId,
      workTitle: workTitle || contract.title,
      description: description || '',
      githubUrl: githubUrl || '',
      liveDemoUrl: liveDemoUrl || '',
      uploadedFiles: Array.isArray(uploadedFiles) ? uploadedFiles : [],
      additionalNotes: additionalNotes || '',
      submittedAt: now,
      status: 'under_review',
    };

    const createdSubmission = await SubmissionModel.create(submissionData);

    // Update contract automatically
    contract.projectStatus = 'under_review';
    contract.paymentStatus = 'waiting_for_approval';
    contract.workSubmitted = true;
    contract.deliverableUrl = liveDemoUrl || githubUrl || contract.deliverableUrl;
    contract.submissionNotes = description || additionalNotes || contract.submissionNotes;
    contract.submittedAt = now;
    await contract.save();

    // Update Progress Tracker automatically
    await updateProgressStage(
      contract,
      'Final Review',
      contract.freelancerName || 'Freelancer',
      description || additionalNotes || 'Work deliverables submitted for final client review.'
    );

    const clientNotification: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: contract.clientId,
      title: 'Work Submitted for Review',
      message: `Your freelancer (${contract.freelancerName || 'Freelancer'}) has submitted work for review on '${contract.title}'.`,
      type: 'submission',
      link: '/client-dashboard',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await NotificationModel.create(clientNotification);

    return res.status(201).json({
      success: true,
      message: 'Work submission recorded permanently.',
      submission: cleanDoc(createdSubmission),
      contract: cleanDoc(contract),
    });
  } catch (error: any) {
    console.error('Error creating submission:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getSubmissions = async (req: Request, res: Response) => {
  try {
    const { contractId, clientId, freelancerId } = req.query;

    const filter: Record<string, any> = {};
    if (contractId) filter.contractId = String(contractId);
    if (clientId) filter.clientId = String(clientId);
    if (freelancerId) filter.freelancerId = String(freelancerId);

    const result = await SubmissionModel.find(filter).sort({ _id: -1 }).lean();
    const cleaned = result.map((s) => cleanDoc(s));

    return res.json({ success: true, count: cleaned.length, submissions: cleaned });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getSubmissionById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const submission = await SubmissionModel.findOne({
      $or: [{ id }, { contractId: id }],
    }).lean();

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }

    return res.json({ success: true, submission: cleanDoc(submission) });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const approveSubmission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // submissionId or contractId
    let contract = await ContractModel.findOne({ $or: [{ id }, { jobId: id }] });

    if (!contract) {
      const subById = await SubmissionModel.findOne({ id }).lean();
      if (subById?.contractId) {
        contract = await ContractModel.findOne({ id: subById.contractId });
      }
    }

    if (!contract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    // Prevent duplicate full-contract escrow release
    if (
      (contract.projectStatus === 'completed' || contract.projectStatus === 'Completed') &&
      (contract.paymentStatus === 'released' || contract.paymentStatus === 'Released')
    ) {
      return res.status(409).json({
        success: false,
        message: 'Work has already been approved and escrow released for this contract.',
      });
    }

    // Update all matching submissions to approved
    const matchingSubmissions = await SubmissionModel.find({
      $or: [{ contractId: contract.id }, { id }, { projectId: contract.jobId }],
    }).lean();

    await SubmissionModel.updateMany(
      { $or: [{ contractId: contract.id }, { id }, { projectId: contract.jobId }] },
      { $set: { status: 'approved' } }
    );

    const submission = matchingSubmissions[0]
      ? { ...cleanDoc(matchingSubmissions[0]), status: 'approved' }
      : null;

    // 1. Update contract status and reset workSubmitted flag
    contract.projectStatus = 'completed';
    contract.paymentStatus = 'released';
    contract.workSubmitted = false;
    contract.completedAt = new Date().toISOString();

    if (contract.milestones) {
      contract.milestones.forEach((m: any) => {
        m.status = 'Approved';
        m.approvedAt = m.approvedAt || new Date().toISOString();
        m.releasedAt = m.releasedAt || m.approvedAt;
        m.progress = 100;
      });
      contract.progress = 100;
      contract.markModified('milestones');
    }

    await contract.save();
    await updateProgressStage(
      contract,
      'Project Completed',
      contract.clientName || 'Client',
      'Client approved all deliverables and released funds from Escrow.'
    );

    // 2. Update job status
    if (contract.jobId) {
      await JobModel.updateOne({ id: contract.jobId }, { $set: { status: 'Completed' } });
    }

    // 3. Increase Freelancer Wallet Balance & Completed Jobs
    const budgetAmount = Number(contract.budget) || 0;
    if (contract.freelancerId) {
      const freelancer = await UserModel.findOne({ id: contract.freelancerId });
      if (freelancer) {
        freelancer.earnings = (freelancer.earnings || 0) + budgetAmount;
        freelancer.completedJobs = (freelancer.completedJobs || 0) + 1;
        if (freelancer.activeJobs && freelancer.activeJobs > 0) {
          freelancer.activeJobs -= 1;
        }
        await freelancer.save();
      }
    }

    // 4. Update Client user statistics
    if (contract.clientId) {
      const clientUser = await UserModel.findOne({ id: contract.clientId });
      if (clientUser) {
        clientUser.completedJobs = (clientUser.completedJobs || 0) + 1;
        if (clientUser.activeJobs && clientUser.activeJobs > 0) {
          clientUser.activeJobs -= 1;
        }
        await clientUser.save();
      }
    }

    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    // 5. Create Transaction Record
    const platformFee = Math.round(budgetAmount * 0.05);
    const totalAmount = budgetAmount + platformFee;

    const transaction: PaymentTransaction = {
      id: `pay-${uniqueSuffix}`,
      jobId: contract.jobId,
      jobTitle: contract.title,
      clientName: contract.clientName || 'Client',
      freelancerName: contract.freelancerName || 'Freelancer',
      amount: budgetAmount,
      platformFee,
      totalAmount,
      status: 'Released',
      method: 'Wallet',
      paymentId: `pay_rel_${uniqueSuffix}`,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    await PaymentModel.create(transaction);

    // 6. Generate Invoice
    const invoice: Invoice = {
      id: `inv-${uniqueSuffix}`,
      contractId: contract.id,
      jobTitle: contract.title,
      clientName: contract.clientName || 'Client',
      freelancerName: contract.freelancerName || 'Freelancer',
      amount: budgetAmount,
      platformFee,
      totalAmount,
      status: 'Paid',
      createdAt: new Date().toISOString(),
    };
    await InvoiceModel.create(invoice);

    // 7. Notify Client and Freelancer
    const notifSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const clientNotif: NotificationItem = {
      id: `notif-${notifSuffix}-c`,
      userId: contract.clientId,
      title: 'Work Approved & Escrow Released',
      message: `You approved work for '${contract.title}'. ₹${budgetAmount.toLocaleString('en-IN')} was released to ${contract.freelancerName}.`,
      type: 'approval',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    const freelancerNotif: NotificationItem = {
      id: `notif-${notifSuffix}-f`,
      userId: contract.freelancerId,
      title: 'Payment Released!',
      message: `Your work for '${contract.title}' was approved! ₹${budgetAmount.toLocaleString('en-IN')} has been credited to your wallet.`,
      type: 'approval',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await NotificationModel.create([clientNotif, freelancerNotif]);

    return res.json({
      success: true,
      message: 'Work approved and escrow released successfully.',
      contract: cleanDoc(contract),
      submission,
      invoice,
      transaction,
    });
  } catch (error: any) {
    console.error('Error approving work:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const requestRevision = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const contract = await ContractModel.findOne({ $or: [{ id }, { jobId: id }] });
    if (!contract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }

    const submission = await SubmissionModel.findOneAndUpdate(
      { $or: [{ contractId: contract.id }, { id }] },
      { $set: { status: 'revision_requested' } },
      { returnDocument: 'after' }
    ).lean();

    contract.projectStatus = 'revision_requested';
    await contract.save();

    await updateProgressStage(
      contract,
      'Milestone 3 In Progress',
      contract.clientName || 'Client',
      notes || 'Client requested revisions on work deliverables.'
    );

    const freelancerNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-r`,
      userId: contract.freelancerId,
      title: 'Revision Requested',
      message: `The client requested revisions for '${contract.title}': ${notes || 'Please check feedback and resubmit deliverables.'}`,
      type: 'revision',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await NotificationModel.create(freelancerNotif);

    return res.json({
      success: true,
      message: 'Revision request sent to freelancer.',
      contract: cleanDoc(contract),
      submission: submission ? cleanDoc(submission) : null,
    });
  } catch (error: any) {
    console.error('Error requesting revision:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
