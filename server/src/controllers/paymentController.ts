import crypto from 'crypto';
import { Request, Response } from 'express';
import { PaymentTransaction } from '../../src/types';
import { config } from '../config';
import { PaymentModel, JobModel, UserModel, AdminStatsModel } from '../models/Schemas';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

export const createRazorpayOrder = async (req: Request, res: Response) => {
  try {
    const { jobId, amount, userId, userRole } = req.body;

    if (userRole === 'freelancer') {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Freelancers are not authorized to initiate payments.',
      });
    }

    const job = jobId ? await JobModel.findOne({ id: jobId }).lean() : null;
    if (job && userId && job.clientId && job.clientId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only the client who posted this job can process payments.',
      });
    }

    const numAmount = Number(amount) || 20000;
    const platformFee = Math.round(numAmount * 0.05); // 5% fee
    const totalAmount = numAmount + platformFee;

    const orderId = `rzp_order_${Date.now()}`;

    return res.json({
      success: true,
      orderId,
      amount: numAmount,
      platformFee,
      totalAmount,
      currency: 'INR',
      jobTitle: job ? job.title : 'SkillSphere Service',
      key: config.razorpay.keyId || process.env.RAZORPAY_KEY_ID || 'rzp_test_SkillSphere123',
    });
  } catch (err: any) {
    console.error('createRazorpayOrder error:', err);
    return res.status(500).json({ success: false, message: 'Database error while creating payment order.' });
  }
};

export const verifyAndHoldEscrow = async (req: Request, res: Response) => {
  try {
    const {
      jobId,
      amount,
      platformFee,
      totalAmount,
      clientName,
      freelancerName,
      paymentId,
      userId,
      userRole,
      gatewayStatus,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (userRole === 'freelancer') {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Freelancers are not authorized to execute escrow deposits.',
      });
    }

    const job = jobId ? await JobModel.findOne({ id: jobId }).lean() : null;
    if (job && userId && job.clientId && job.clientId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only the client who posted this job can execute escrow deposits.',
      });
    }

    // Reject failed or unconfirmed payment attempts without fabricated payment IDs
    if (gatewayStatus && String(gatewayStatus).toLowerCase() !== 'success' && String(gatewayStatus).toLowerCase() !== 'captured') {
      return res.status(400).json({
        success: false,
        message: 'Payment confirmation failed: gateway did not confirm a successful charge.',
      });
    }

    const effectivePaymentId = String(razorpay_payment_id || paymentId || '').trim();
    if (!effectivePaymentId) {
      return res.status(400).json({
        success: false,
        message: 'Payment confirmation required: paymentId is missing.',
      });
    }

    // If Razorpay signature parameters are supplied, verify HMAC-SHA256 signature
    if (razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const secret = config.razorpay.keySecret || process.env.RAZORPAY_KEY_SECRET;
      if (!secret) {
        return res.status(503).json({
          success: false,
          message: 'Razorpay signature verification is not configured on the server.',
        });
      }
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      if (expectedSig !== razorpay_signature) {
        return res.status(400).json({
          success: false,
          message: 'Payment verification failed: invalid Razorpay signature.',
        });
      }
    }

    // Prevent duplicate payment processing for the same gateway paymentId
    const existingTx = await PaymentModel.findOne({ paymentId: effectivePaymentId }).lean();
    if (existingTx) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate payment detected: this payment has already been processed.',
        transaction: cleanDoc(existingTx),
      });
    }

    const numAmount = Number(amount) || 20000;
    const computedFee = platformFee !== undefined ? Number(platformFee) : Math.round(numAmount * 0.05);
    const computedTotal = totalAmount !== undefined ? Number(totalAmount) : numAmount + computedFee;

    const newTransaction: PaymentTransaction = {
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      jobId: job ? job.id : jobId || `job-${Date.now()}`,
      jobTitle: job ? job.title : 'Project Service',
      clientName: clientName || 'Client',
      freelancerName: freelancerName || 'Freelancer',
      amount: numAmount,
      platformFee: computedFee,
      totalAmount: computedTotal,
      status: 'Escrow Held',
      method: 'Razorpay (Cards, UPI, Netbanking)',
      paymentId: effectivePaymentId,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };

    const createdTx = await PaymentModel.create(newTransaction);

    await AdminStatsModel.updateOne(
      { id: 'default' },
      { $inc: { totalRevenue: newTransaction.platformFee } }
    );

    return res.json({
      success: true,
      transaction: cleanDoc(createdTx),
      message:
        'Payment of ₹' +
        newTransaction.totalAmount.toLocaleString('en-IN') +
        ' securely held in SkillSphere Escrow',
    });
  } catch (err: any) {
    console.error('verifyAndHoldEscrow error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while verifying escrow payment.' });
  }
};

export const releaseEscrow = async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.params;

    const tx = await PaymentModel.findOne({ id: transactionId });
    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // Prevent duplicate escrow release
    if (tx.status === 'Released' || tx.status === 'Refunded') {
      return res.status(409).json({
        success: false,
        message: `Escrow funds cannot be released: transaction is already ${tx.status}.`,
        transaction: cleanDoc(tx),
      });
    }

    tx.status = 'Released';
    await tx.save();

    await UserModel.updateOne(
      { name: tx.freelancerName },
      { $inc: { earnings: tx.amount, completedJobs: 1 } }
    );

    return res.json({
      success: true,
      transaction: cleanDoc(tx),
      message: `Escrow funds of ₹${tx.amount.toLocaleString('en-IN')} released to ${tx.freelancerName}`,
    });
  } catch (err: any) {
    console.error('releaseEscrow error:', err);
    return res.status(500).json({ success: false, message: 'Database error while releasing escrow.' });
  }
};

export const getPaymentHistory = async (req: Request, res: Response) => {
  try {
    const payments = await PaymentModel.find().sort({ _id: -1 }).lean();
    const cleaned = payments.map((p) => cleanDoc(p));
    return res.json({ success: true, count: cleaned.length, payments: cleaned });
  } catch (err: any) {
    console.error('getPaymentHistory error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching payment history.' });
  }
};
