import { Router } from 'express';
import {
  getContractById,
  getContracts,
  createContract,
  updateContract,
} from '../controllers/contractController';
import {
  getContractProgress,
  updateContractProgress,
  updateContractStage,
  getContractTimeline,
} from '../controllers/progressController';
import { getContractMilestones } from '../controllers/milestoneController';

const router = Router();

router.get('/', getContracts);
router.get('/:id', getContractById);
router.post('/', createContract);
router.patch('/:id', updateContract);

// Project Progress & Milestone API Routes
router.get('/:id/milestones', getContractMilestones);
router.get('/:id/progress', getContractProgress);
router.patch('/:id/progress', updateContractProgress);
router.patch('/:id/stage', updateContractStage);
router.get('/:id/timeline', getContractTimeline);

export default router;
