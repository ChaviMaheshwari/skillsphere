import { Router } from 'express';
import {
  getContractMilestones,
  getMilestoneById,
  submitMilestone,
  approveMilestone,
  requestMilestoneRevision,
  releaseMilestonePayment,
  updateContractMilestones,
  generateContractMilestones,
} from '../controllers/milestoneController';

const router = Router();

// GET all milestones for a contract
router.get('/contracts/:id/milestones', getContractMilestones);

// PUT update milestones for a contract (client edit)
router.put('/contracts/:id/milestones', updateContractMilestones);
router.put('/contracts/:id', updateContractMilestones);

// POST dynamically generate milestones (AI / category templates)
router.post('/generate', generateContractMilestones);

// GET milestone by ID
router.get('/:id', getMilestoneById);

// POST submit milestone deliverable
router.post('/:id/submit', submitMilestone);

// PATCH approve milestone
router.patch('/:id/approve', approveMilestone);

// PATCH request milestone revision
router.patch('/:id/request-revision', requestMilestoneRevision);

// PATCH release milestone payment
router.patch('/:id/release-payment', releaseMilestonePayment);

export default router;
