import { Router } from 'express';
import { createRazorpayOrder, verifyAndHoldEscrow, releaseEscrow, getPaymentHistory } from '../controllers/paymentController';

const router = Router();

router.post('/create-order', createRazorpayOrder);
router.post('/verify-escrow', verifyAndHoldEscrow);
router.post('/release/:transactionId', releaseEscrow);
router.get('/history', getPaymentHistory);

export default router;
