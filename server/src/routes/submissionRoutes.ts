import { Router } from 'express';
import {
  createSubmission,
  getSubmissions,
  getSubmissionById,
  approveSubmission,
  requestRevision,
} from '../controllers/submissionController';

const router = Router();

router.post('/', createSubmission);
router.get('/', getSubmissions);
router.get('/:id', getSubmissionById);
router.post('/:id/approve', approveSubmission);
router.post('/:id/revision', requestRevision);

export default router;
