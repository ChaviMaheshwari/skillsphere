import { Router } from 'express';
import {
  getAllJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  getAIRecommendedJobs,
} from '../controllers/jobController';

const router = Router();

router.get('/', getAllJobs);
router.get('/recommendations', getAIRecommendedJobs);
router.get('/:id', getJobById);
router.post('/', createJob);
router.put('/:id', updateJob);
router.patch('/:id', updateJob);
router.delete('/:id', deleteJob);

export default router;
