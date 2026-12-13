import { Router } from 'express';
import { getProposalsByJob, submitProposal, updateProposalStatus, updateProposal, deleteProposal } from '../controllers/proposalController';

const router = Router();

router.get('/job/:jobId', getProposalsByJob);
router.post('/', submitProposal);
router.put('/:id', updateProposal);
router.patch('/:id/status', updateProposalStatus);
router.delete('/:id', deleteProposal);

export default router;
