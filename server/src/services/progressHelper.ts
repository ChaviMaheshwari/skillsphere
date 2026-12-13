import { Contract, Milestone, TimelineItemData, NotificationItem } from '../../src/types';
import { NotificationModel, ContractModel, JobModel } from '../models/Schemas';
import { getCategoryMilestones } from './geminiService';

export const PROJECT_STAGES = [
  { id: 1, name: 'Project Accepted', progress: 5 },
  { id: 2, name: 'Escrow Created', progress: 10 },
  { id: 3, name: 'Work Started', progress: 20 },
  { id: 4, name: 'Milestone 1 In Progress', progress: 30 },
  { id: 5, name: 'Milestone 1 Submitted', progress: 35 },
  { id: 6, name: 'Milestone 1 Approved', progress: 40 },
  { id: 7, name: 'Milestone 2 In Progress', progress: 50 },
  { id: 8, name: 'Milestone 2 Submitted', progress: 55 },
  { id: 9, name: 'Milestone 2 Approved', progress: 60 },
  { id: 10, name: 'Milestone 3 In Progress', progress: 70 },
  { id: 11, name: 'Milestone 3 Submitted', progress: 75 },
  { id: 12, name: 'Milestone 3 Approved', progress: 80 },
  { id: 13, name: 'Final Review', progress: 90 },
  { id: 14, name: 'Payment Released', progress: 95 },
  { id: 15, name: 'Project Completed', progress: 100 },
] as const;

export function getStageProgress(stageName: string): number {
  const match = PROJECT_STAGES.find((s) => s.name.toLowerCase() === stageName.toLowerCase());
  return match ? match.progress : 20;
}

export function getDefaultMilestones(
  contractBudget: number | string = 25000,
  category?: string,
  title?: string,
  description?: string,
  skills: string[] = [],
  contractId?: string
): Milestone[] {
  return getCategoryMilestones(category, title, description, skills, contractBudget, contractId);
}

export function generateTimeline(currentStageName: string, notes?: string, updatedBy?: string): TimelineItemData[] {
  const currentStageIndex = PROJECT_STAGES.findIndex(
    (s) => s.name.toLowerCase() === currentStageName.toLowerCase()
  );

  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const formattedTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  return PROJECT_STAGES.map((stage, idx) => {
    let status: 'completed' | 'current' | 'future' = 'future';
    if (idx < currentStageIndex) {
      status = 'completed';
    } else if (idx === currentStageIndex) {
      status = 'current';
    }

    return {
      id: `stage-${stage.id}`,
      stageName: stage.name,
      title: stage.name,
      status,
      date: status !== 'future' ? formattedDate : 'Pending',
      time: status !== 'future' ? formattedTime : '—',
      timestamp: status !== 'future' ? now.toISOString() : '',
      updatedBy: idx === currentStageIndex ? updatedBy || 'System' : undefined,
      notes: idx === currentStageIndex ? notes || `${stage.name} stage reached.` : undefined,
    };
  });
}

/**
 * Ensures contract object has progress, milestones, and timeline populated.
 */
export function ensureContractProgress(
  contract: Contract,
  jobContext?: { category?: string; title?: string; description?: string; skills?: string[] }
): Contract {
  if (!contract.milestones || contract.milestones.length === 0) {
    contract.milestones = getDefaultMilestones(
      contract.budget,
      jobContext?.category,
      jobContext?.title || contract.title,
      jobContext?.description || contract.description,
      jobContext?.skills || contract.skills || [],
      contract.id
    );
  } else {
    contract.milestones.forEach((m) => {
      if (!m.contractId) m.contractId = contract.id;
    });
  }

  if (!contract.startedAt) {
    contract.startedAt = contract.createdAt || new Date().toISOString();
  }

  if (!contract.estimatedCompletion) {
    const start = new Date(contract.startedAt);
    const est = new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000);
    contract.estimatedCompletion = est.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  if (!contract.currentStage) {
    if (contract.projectStatus === 'completed' || contract.projectStatus === 'Completed') {
      contract.currentStage = 'Project Completed';
    } else if (contract.paymentStatus === 'Released' || contract.paymentStatus === 'released') {
      contract.currentStage = 'Payment Released';
    } else if (contract.workSubmitted || contract.projectStatus === 'under_review') {
      contract.currentStage = 'Final Review';
    } else if (contract.paymentStatus === 'Held in Escrow') {
      contract.currentStage = 'Work Started';
    } else {
      contract.currentStage = 'Project Accepted';
    }
  }

  contract.progress = getStageProgress(contract.currentStage);

  if (!contract.timeline || contract.timeline.length === 0) {
    contract.timeline = generateTimeline(contract.currentStage);
  }

  return contract;
}

/**
 * MongoDB-backed version of ensureContractProgress: resolves job context from
 * JobModel if milestones are missing and persists any initialized defaults to ContractModel.
 */
export async function ensureContractProgressInDB(contract: any): Promise<Contract> {
  const plain: Contract = typeof contract.toObject === 'function' ? contract.toObject() : contract;
  const hadMilestones = Array.isArray(plain.milestones) && plain.milestones.length > 0;
  const hadTimeline = Array.isArray(plain.timeline) && plain.timeline.length > 0;
  const hadStage = Boolean(plain.currentStage);

  let jobContext: { category?: string; title?: string; description?: string; skills?: string[] } | undefined;
  if (!hadMilestones && plain.jobId) {
    const associatedJob = await JobModel.findOne({ id: plain.jobId }).lean();
    if (associatedJob) {
      jobContext = {
        category: associatedJob.category,
        title: associatedJob.title,
        description: associatedJob.description,
        skills: associatedJob.skills || [],
      };
    }
  }

  ensureContractProgress(plain, jobContext);

  if (!hadMilestones || !hadTimeline || !hadStage) {
    await ContractModel.updateOne(
      { id: plain.id },
      {
        $set: {
          milestones: plain.milestones,
          startedAt: plain.startedAt,
          estimatedCompletion: plain.estimatedCompletion,
          currentStage: plain.currentStage,
          progress: plain.progress,
          timeline: plain.timeline,
        },
      }
    );
  }

  if (typeof contract.set === 'function') {
    contract.milestones = plain.milestones;
    contract.startedAt = plain.startedAt;
    contract.estimatedCompletion = plain.estimatedCompletion;
    contract.currentStage = plain.currentStage;
    contract.progress = plain.progress;
    contract.timeline = plain.timeline;
  }

  return plain;
}

/**
 * Updates contract to a specific stage and syncs timeline & notifications in MongoDB.
 */
export async function updateProgressStage(
  contract: any,
  newStageName: string,
  updatedBy: string = 'System',
  notes?: string
): Promise<Contract> {
  await ensureContractProgressInDB(contract);

  contract.currentStage = newStageName;
  contract.progress = getStageProgress(newStageName);
  contract.timeline = generateTimeline(newStageName, notes, updatedBy);

  if (newStageName === 'Project Completed') {
    if (contract.projectStatus !== 'completed') {
      contract.projectStatus = 'Completed';
    }
    contract.completedAt = contract.completedAt || new Date().toISOString();
  }

  // Auto-sync milestone statuses based on stage name
  if (contract.milestones && contract.milestones.length >= 3) {
    if (newStageName.includes('Milestone 1 In Progress')) {
      contract.milestones[0].status = 'In Progress';
      contract.milestones[0].progress = 50;
    } else if (newStageName.includes('Milestone 1 Submitted')) {
      contract.milestones[0].status = 'Submitted';
      contract.milestones[0].progress = 90;
    } else if (newStageName.includes('Milestone 1 Approved')) {
      contract.milestones[0].status = 'Approved';
      contract.milestones[0].progress = 100;
      contract.milestones[1].status = 'In Progress';
      contract.milestones[1].progress = 10;
    } else if (newStageName.includes('Milestone 2 In Progress')) {
      contract.milestones[0].status = 'Approved';
      contract.milestones[0].progress = 100;
      contract.milestones[1].status = 'In Progress';
      contract.milestones[1].progress = 50;
    } else if (newStageName.includes('Milestone 2 Submitted')) {
      contract.milestones[1].status = 'Submitted';
      contract.milestones[1].progress = 90;
    } else if (newStageName.includes('Milestone 2 Approved')) {
      contract.milestones[1].status = 'Approved';
      contract.milestones[1].progress = 100;
      contract.milestones[2].status = 'In Progress';
      contract.milestones[2].progress = 10;
    } else if (newStageName.includes('Milestone 3 In Progress')) {
      contract.milestones[2].status = 'In Progress';
      contract.milestones[2].progress = 50;
    } else if (newStageName.includes('Milestone 3 Submitted') || newStageName === 'Final Review') {
      contract.milestones[2].status = 'Submitted';
      contract.milestones[2].progress = 90;
    } else if (newStageName.includes('Milestone 3 Approved') || newStageName === 'Payment Released' || newStageName === 'Project Completed') {
      contract.milestones[0].status = 'Released';
      contract.milestones[1].status = 'Released';
      contract.milestones[2].status = 'Released';
      contract.milestones[0].progress = 100;
      contract.milestones[1].progress = 100;
      contract.milestones[2].progress = 100;
    }
  }

  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const clientNotif: NotificationItem = {
    id: `notif-${uniqueSuffix}-c`,
    userId: contract.clientId,
    title: `Project Stage: ${newStageName}`,
    message: `Project '${contract.title}' progress updated to ${contract.progress}% (${newStageName}).`,
    type: 'progress',
    link: '/client-dashboard',
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  const freelancerNotif: NotificationItem = {
    id: `notif-${uniqueSuffix}-f`,
    userId: contract.freelancerId,
    title: `Project Stage: ${newStageName}`,
    message: `Project '${contract.title}' progress updated to ${contract.progress}% (${newStageName}).`,
    type: 'progress',
    link: '/freelancer-dashboard',
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  await NotificationModel.create([clientNotif, freelancerNotif]);

  await ContractModel.updateOne(
    { id: contract.id },
    {
      $set: {
        progress: contract.progress,
        currentStage: contract.currentStage,
        timeline: contract.timeline,
        milestones: contract.milestones,
        projectStatus: contract.projectStatus,
        completedAt: contract.completedAt,
      },
    }
  );

  return typeof contract.toObject === 'function' ? contract.toObject() : contract;
}
