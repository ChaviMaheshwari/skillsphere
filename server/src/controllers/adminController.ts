import mongoose from 'mongoose';
import { Request, Response } from 'express';
import {
  AdminStatsModel,
  ContractModel,
  DisputeModel,
  FraudAlertModel,
  InvoiceModel,
  JobModel,
  NotificationModel,
  PaymentModel,
  PlatformSettingsModel,
  ReviewModel,
  UserModel,
  VerificationRequestModel,
  WithdrawalRequestModel,
} from '../models/Schemas';

type PlainRecord = Record<string, unknown>;

const verificationStatuses = ['Approved', 'Rejected'] as const;
const disputeOutcomes = [
  'Resolved (Client)',
  'Resolved (Freelancer)',
  'Resolved (Split)',
] as const;
const reviewStatuses = ['Visible', 'Hidden', 'Reported'] as const;
const reportTypes = ['revenue', 'users', 'projects'] as const;
const settingFields = [
  'platformName',
  'logoUrl',
  'commissionPercent',
  'minWithdrawal',
  'contactEmail',
  'maintenanceMode',
  'autoApproveJobs',
] as const;

function isRecord(value: unknown): value is PlainRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function cleanDoc<T extends { _id?: unknown; __v?: unknown }>(doc: T) {
  const { _id, __v, ...data } = doc;
  return data;
}

function cleanUser<T extends { _id?: unknown; __v?: unknown }>(doc: T) {
  const { password, ...user } = cleanDoc(doc) as T & { password?: unknown };
  return user;
}

function cleanDocs<T extends { _id?: unknown; __v?: unknown }>(docs: T[]) {
  return docs.map(cleanDoc);
}

function databaseError(res: Response, action: string, error: unknown) {
  console.error(`${action} error:`, error);
  return res.status(500).json({ success: false, message: `Database error while ${action}.` });
}

function isTransactionUnsupported(error: unknown): boolean {
  if (!isRecord(error)) return false;
  const message = typeof error.message === 'string' ? error.message : '';
  return (
    error.code === 20 ||
    error.code === 303 ||
    message.includes('Transaction numbers are only allowed') ||
    message.includes('transactions are not supported') ||
    message.includes('replica set')
  );
}

function validOptionalText(value: unknown, maxLength: number): value is string | undefined {
  return value === undefined || (typeof value === 'string' && value.length <= maxLength);
}

// 1. Dashboard Overview Stats
export const getAdminDashboardStats = async (_req: Request, res: Response) => {
  try {
    const [
      totalUsers,
      totalClients,
      totalFreelancers,
      totalJobs,
      activeProjects,
      completedProjects,
      paymentTotals,
      pendingWithdrawals,
      pendingVerifications,
      totalDisputes,
      adminStats,
    ] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ role: 'client' }),
      UserModel.countDocuments({ role: 'freelancer' }),
      JobModel.countDocuments(),
      ContractModel.countDocuments({ projectStatus: { $in: ['Active', 'In Progress'] } }),
      ContractModel.countDocuments({ projectStatus: { $in: ['Completed', 'completed'] } }),
      PaymentModel.aggregate([
        { $match: { status: { $in: ['Escrow Held', 'Released'] } } },
        {
          $group: {
            _id: null,
            escrowBalance: {
              $sum: { $cond: [{ $eq: ['$status', 'Escrow Held'] }, '$amount', 0] },
            },
            totalRevenue: { $sum: '$platformFee' },
          },
        },
      ]),
      WithdrawalRequestModel.countDocuments({ status: 'Pending' }),
      VerificationRequestModel.countDocuments({ status: 'Pending' }),
      DisputeModel.countDocuments({ status: 'Open' }),
      AdminStatsModel.findOne({ id: 'default' }).lean(),
    ]);

    return res.json({
      success: true,
      stats: {
        totalUsers,
        totalClients,
        totalFreelancers,
        totalJobs,
        activeProjects,
        completedProjects,
        totalRevenue: paymentTotals[0]?.totalRevenue ?? 0,
        escrowBalance: paymentTotals[0]?.escrowBalance ?? 0,
        pendingWithdrawals,
        pendingVerifications,
        totalDisputes,
        monthlyRevenue: adminStats?.monthlyRevenue ?? null,
        recentActivities: adminStats?.recentActivities ?? null,
      },
    });
  } catch (error) {
    return databaseError(res, 'fetching admin dashboard stats', error);
  }
};

// 2. Manage Users
export const getAdminUsers = async (_req: Request, res: Response) => {
  try {
    const users = await UserModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, count: users.length, users: users.map(cleanUser) });
  } catch (error) {
    return databaseError(res, 'fetching admin users', error);
  }
};

export const updateAdminUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id) || !isRecord(req.body)) {
      return res.status(400).json({ success: false, message: 'Invalid user update.' });
    }

    const updates: PlainRecord = {};
    for (const field of ['name', 'email', 'location'] as const) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        const value = req.body[field];
        if (typeof value !== 'string' || value.trim().length === 0 || value.length > 320) {
          return res.status(400).json({ success: false, message: `Invalid ${field}.` });
        }
        updates[field] = value.trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No editable user fields provided.' });
    }

    const user = await UserModel.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({
      success: true,
      user: cleanUser(user),
      message: 'User updated successfully',
    });
  } catch (error) {
    if (isRecord(error) && error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Email is already in use.' });
    }
    return databaseError(res, 'updating admin user', error);
  }
};

export const toggleUserStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user id.' });
    }

    let user = await UserModel.findOneAndUpdate(
      { id, status: 'Active' },
      { $set: { status: 'Suspended' } },
      { new: true, runValidators: true }
    ).lean();
    if (!user) {
      user = await UserModel.findOneAndUpdate(
        { id, status: 'Suspended' },
        { $set: { status: 'Active' } },
        { new: true, runValidators: true }
      ).lean();
    }
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({
      success: true,
      user: cleanUser(user),
      message: `User status changed to ${user.status}`,
    });
  } catch (error) {
    return databaseError(res, 'changing admin user status', error);
  }
};

export const deleteAdminUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user id.' });
    }
    const user = await UserModel.findOneAndDelete({ id }).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({
      success: true,
      message: 'User account deleted',
      user: cleanUser(user),
    });
  } catch (error) {
    return databaseError(res, 'deleting admin user', error);
  }
};

// 3. Freelancer Verification
export const getAdminVerifications = async (_req: Request, res: Response) => {
  try {
    const requests = await VerificationRequestModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, requests: cleanDocs(requests) });
  } catch (error) {
    return databaseError(res, 'fetching admin verifications', error);
  }
};

async function decideVerification(
  id: string,
  status: (typeof verificationStatuses)[number],
  notes?: string
) {
  const existing = await VerificationRequestModel.findOne({ id }).lean();
  if (!existing) return { kind: 'missing' as const };
  if (existing.status !== 'Pending') return { kind: 'already-decided' as const };

  const user = await UserModel.findOne({ id: existing.userId }).lean();
  if (!user) return { kind: 'missing-user' as const };

  const notificationId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date().toISOString();
  const requestUpdate: PlainRecord = { status };
  if (status === 'Rejected' && notes !== undefined) requestUpdate.notes = notes;
  const notification = {
    id: notificationId,
    userId: existing.userId,
    title: status === 'Approved' ? 'Verification Approved 🎉' : 'Verification Rejected',
    message:
      status === 'Approved'
        ? 'Your identity documents have been approved by Admin! You now have a Verified Badge.'
        : `Your verification request was rejected. Reason: ${notes || 'Document unreadable or invalid.'}`,
    createdAt: now,
  };
  let updatedRequest: Record<string, unknown> | null = null;
  const session = await mongoose.startSession();

  try {
    try {
      await session.withTransaction(async () => {
        const changed = await VerificationRequestModel.findOneAndUpdate(
          { id, status: 'Pending' },
          { $set: requestUpdate },
          { new: true, runValidators: true, session }
        ).lean();
        if (!changed) throw new Error('VERIFICATION_ALREADY_DECIDED');

        const userResult = await UserModel.updateOne(
          { id: existing.userId },
          { $set: { isVerified: status === 'Approved' } },
          { session }
        );
        if (userResult.matchedCount === 0) throw new Error('VERIFICATION_USER_NOT_FOUND');
        await NotificationModel.create([notification], { session });
        updatedRequest = cleanDoc(changed);
      });
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error;

      const changed = await VerificationRequestModel.findOneAndUpdate(
        { id, status: 'Pending' },
        { $set: requestUpdate },
        { new: true, runValidators: true }
      ).lean();
      if (!changed) return { kind: 'already-decided' as const };

      let userUpdated = false;
      try {
        const userResult = await UserModel.updateOne(
          { id: existing.userId },
          { $set: { isVerified: status === 'Approved' } }
        );
        if (userResult.matchedCount === 0) throw new Error('VERIFICATION_USER_NOT_FOUND');
        userUpdated = true;
        await NotificationModel.create(notification);
        updatedRequest = cleanDoc(changed);
      } catch (fallbackError) {
        const rollbackErrors: unknown[] = [];
        try {
          await NotificationModel.deleteOne({ id: notificationId });
        } catch (rollbackError) {
          rollbackErrors.push(rollbackError);
        }
        if (userUpdated) {
          try {
            await UserModel.updateOne(
              { id: existing.userId, isVerified: status === 'Approved' },
              { $set: { isVerified: user.isVerified } }
            );
          } catch (rollbackError) {
            rollbackErrors.push(rollbackError);
          }
        }
        try {
          await VerificationRequestModel.updateOne(
            { id, status },
            { $set: { status: 'Pending', notes: existing.notes } }
          );
        } catch (rollbackError) {
          rollbackErrors.push(rollbackError);
        }
        if (rollbackErrors.length) {
          console.error('Verification rollback was incomplete:', rollbackErrors);
        }
        throw fallbackError;
      }
    }
  } finally {
    await session.endSession();
  }

  return { kind: 'updated' as const, request: updatedRequest };
}

export const approveVerification = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid verification id.' });
    }
    const result = await decideVerification(id, 'Approved');
    if (result.kind === 'missing') {
      return res.status(404).json({ success: false, message: 'Verification request not found' });
    }
    if (result.kind === 'missing-user') {
      return res.status(409).json({ success: false, message: 'Verification user not found' });
    }
    if (result.kind === 'already-decided') {
      return res.status(409).json({ success: false, message: 'Verification request is no longer pending.' });
    }
    return res.json({
      success: true,
      request: result.request,
      message: 'Freelancer verification approved',
    });
  } catch (error) {
    return databaseError(res, 'approving freelancer verification', error);
  }
};

export const rejectVerification = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = isRecord(req.body) ? req.body : {};
    const notes = body.notes;
    if (!isNonEmptyString(id) || !validOptionalText(notes, 2000)) {
      return res.status(400).json({ success: false, message: 'Invalid verification rejection data.' });
    }
    const result = await decideVerification(id, 'Rejected', notes);
    if (result.kind === 'missing') {
      return res.status(404).json({ success: false, message: 'Verification request not found' });
    }
    if (result.kind === 'missing-user') {
      return res.status(409).json({ success: false, message: 'Verification user not found' });
    }
    if (result.kind === 'already-decided') {
      return res.status(409).json({ success: false, message: 'Verification request is no longer pending.' });
    }
    return res.json({
      success: true,
      request: result.request,
      message: 'Verification request rejected',
    });
  } catch (error) {
    return databaseError(res, 'rejecting freelancer verification', error);
  }
};

// 4. Job Approval System
export const getAdminJobs = async (_req: Request, res: Response) => {
  try {
    const jobs = await JobModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, count: jobs.length, jobs: cleanDocs(jobs) });
  } catch (error) {
    return databaseError(res, 'fetching admin jobs', error);
  }
};

export const updateJobApprovalStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const status = isRecord(req.body) ? req.body.status : undefined;
    if (!isNonEmptyString(id) || !['Active', 'Rejected'].includes(String(status))) {
      return res.status(400).json({ success: false, message: 'Status must be Active or Rejected.' });
    }
    const job = await JobModel.findOneAndUpdate(
      { id },
      { $set: { status } },
      { new: true, runValidators: true }
    ).lean();
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    return res.json({
      success: true,
      job: cleanDoc(job),
      message: `Job approval status set to ${status}`,
    });
  } catch (error) {
    return databaseError(res, 'updating job approval status', error);
  }
};

// 5. Payment Monitoring & Withdrawals
export const getAdminPayments = async (_req: Request, res: Response) => {
  try {
    const [payments, invoices, withdrawalRequests] = await Promise.all([
      PaymentModel.find().sort({ _id: -1 }).lean(),
      InvoiceModel.find().sort({ _id: -1 }).lean(),
      WithdrawalRequestModel.find().sort({ _id: -1 }).lean(),
    ]);
    return res.json({
      success: true,
      payments: cleanDocs(payments),
      invoices: cleanDocs(invoices),
      withdrawalRequests: cleanDocs(withdrawalRequests),
    });
  } catch (error) {
    return databaseError(res, 'fetching admin payments', error);
  }
};

export const processRefund = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid payment id.' });
    }
    const payment = await PaymentModel.findOne({ id }).lean();
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }
    if (payment.status !== 'Escrow Held') {
      return res.status(409).json({
        success: false,
        message: 'Only escrow-held payments can be refunded.',
      });
    }
    return res.status(501).json({
      success: false,
      payment: cleanDoc(payment),
      message: 'Refund processing is unavailable; the payment remains held in escrow.',
    });
  } catch (error) {
    return databaseError(res, 'processing payment refund', error);
  }
};

export const processWithdrawal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid withdrawal id.' });
    }
    const withdrawal = await WithdrawalRequestModel.findOne({ id }).lean();
    if (!withdrawal) {
      return res.status(404).json({ success: false, message: 'Withdrawal request not found' });
    }
    if (withdrawal.status !== 'Pending') {
      return res.status(409).json({ success: false, message: 'Withdrawal request is no longer pending.' });
    }
    return res.status(501).json({
      success: false,
      withdrawal: cleanDoc(withdrawal),
      message: 'Payout processing is unavailable; the withdrawal remains pending.',
    });
  } catch (error) {
    return databaseError(res, 'processing withdrawal request', error);
  }
};

// 6. Fraud Detection
export const getAdminFraudAlerts = async (_req: Request, res: Response) => {
  try {
    const alerts = await FraudAlertModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, alerts: cleanDocs(alerts) });
  } catch (error) {
    return databaseError(res, 'fetching admin fraud alerts', error);
  }
};

export const resolveFraudAlert = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid fraud alert id.' });
    }
    const alert = await FraudAlertModel.findOneAndUpdate(
      { id, status: 'Active' },
      { $set: { status: 'Resolved' } },
      { new: true, runValidators: true }
    ).lean();
    if (!alert) {
      const exists = await FraudAlertModel.exists({ id });
      if (!exists) return res.status(404).json({ success: false, message: 'Fraud alert not found' });
      return res.status(409).json({ success: false, message: 'Fraud alert is no longer active.' });
    }
    return res.json({
      success: true,
      alert: cleanDoc(alert),
      message: 'Fraud alert resolved',
    });
  } catch (error) {
    return databaseError(res, 'resolving fraud alert', error);
  }
};

// 7. Analytics Dashboard
export const getAdminAnalytics = async (_req: Request, res: Response) => {
  try {
    const [topCategories, projectCounts, adminStats, userGrowth] = await Promise.all([
      JobModel.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, category: '$_id', count: 1 } },
      ]),
      ContractModel.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            completed: {
              $sum: {
                $cond: [{ $in: ['$projectStatus', ['Completed', 'completed']] }, 1, 0],
              },
            },
          },
        },
      ]),
      AdminStatsModel.findOne({ id: 'default' }).lean(),
      UserModel.aggregate([
        {
          $addFields: {
            registeredDate: {
              $dateFromString: { dateString: '$registeredAt', onError: null, onNull: null },
            },
          },
        },
        { $match: { registeredDate: { $ne: null } } },
        {
          $group: {
            _id: {
              year: { $year: '$registeredDate' },
              month: { $month: '$registeredDate' },
            },
            clients: { $sum: { $cond: [{ $eq: ['$role', 'client'] }, 1, 0] } },
            freelancers: { $sum: { $cond: [{ $eq: ['$role', 'freelancer'] }, 1, 0] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        {
          $project: {
            _id: 0,
            month: {
              $dateToString: {
                format: '%b',
                date: { $dateFromParts: { year: '$_id.year', month: '$_id.month', day: 1 } },
              },
            },
            clients: 1,
            freelancers: 1,
          },
        },
      ]),
    ]);
    const projectTotal = projectCounts[0]?.total ?? 0;
    const completedTotal = projectCounts[0]?.completed ?? 0;
    return res.json({
      success: true,
      analytics: {
        monthlyRevenue: adminStats?.monthlyRevenue ?? null,
        userGrowth: userGrowth.slice(-4),
        topCategories,
        jobSuccessRate: projectTotal === 0 ? 0 : Number(((completedTotal / projectTotal) * 100).toFixed(1)),
        completedProjectsCount: completedTotal,
      },
    });
  } catch (error) {
    return databaseError(res, 'fetching admin analytics', error);
  }
};

// 8. Review Management
export const getAdminReviews = async (_req: Request, res: Response) => {
  try {
    const reviews = await ReviewModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, reviews: cleanDocs(reviews) });
  } catch (error) {
    return databaseError(res, 'fetching admin reviews', error);
  }
};

export const updateReviewStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const status = isRecord(req.body) ? req.body.status : undefined;
    if (!isNonEmptyString(id) || !reviewStatuses.includes(status as (typeof reviewStatuses)[number])) {
      return res.status(400).json({ success: false, message: 'Invalid review status.' });
    }
    const review = await ReviewModel.findOneAndUpdate(
      { id },
      { $set: { status } },
      { new: true, runValidators: true }
    ).lean();
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    return res.json({
      success: true,
      review: cleanDoc(review),
      message: `Review status updated to ${status}`,
    });
  } catch (error) {
    return databaseError(res, 'updating review status', error);
  }
};

export const deleteAdminReview = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isNonEmptyString(id)) {
      return res.status(400).json({ success: false, message: 'Invalid review id.' });
    }
    const review = await ReviewModel.findOneAndDelete({ id }).lean();
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    return res.json({ success: true, message: 'Review removed' });
  } catch (error) {
    return databaseError(res, 'deleting admin review', error);
  }
};

// 9. Dispute Management
export const getAdminDisputes = async (_req: Request, res: Response) => {
  try {
    const disputes = await DisputeModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, disputes: cleanDocs(disputes) });
  } catch (error) {
    return databaseError(res, 'fetching admin disputes', error);
  }
};

export const resolveDispute = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = isRecord(req.body) ? req.body : {};
    const outcome = body.outcome;
    const notes = body.notes;
    if (
      !isNonEmptyString(id) ||
      !disputeOutcomes.includes(outcome as (typeof disputeOutcomes)[number]) ||
      !validOptionalText(notes, 4000)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid dispute resolution data.' });
    }

    const dispute = await DisputeModel.findOneAndUpdate(
      { id, status: 'Open' },
      { $set: { status: outcome, resolutionNotes: notes ?? '' } },
      { new: true, runValidators: true }
    ).lean();
    if (!dispute) {
      const exists = await DisputeModel.exists({ id });
      if (!exists) return res.status(404).json({ success: false, message: 'Dispute not found' });
      return res.status(409).json({ success: false, message: 'Dispute is no longer open.' });
    }

    return res.json({
      success: true,
      dispute: cleanDoc(dispute),
      message: `Dispute resolved with outcome: ${outcome}. Financial settlement remains pending separately.`,
    });
  } catch (error) {
    return databaseError(res, 'resolving dispute', error);
  }
};

// 10. Reports
export const getAdminReports = async (req: Request, res: Response) => {
  try {
    const requestedType = req.query.type;
    const type = requestedType === undefined ? 'revenue' : requestedType;
    if (typeof type !== 'string' || !reportTypes.includes(type as (typeof reportTypes)[number])) {
      return res.status(400).json({
        success: false,
        message: `Unsupported report type. Supported types: ${reportTypes.join(', ')}.`,
      });
    }
    let data: PlainRecord[] = [];

    if (type === 'revenue') {
      const payments = await PaymentModel.find().sort({ _id: -1 }).lean();
      data = payments.map((payment) => ({
        TransactionID: payment.id,
        JobTitle: payment.jobTitle,
        Client: payment.clientName,
        Freelancer: payment.freelancerName,
        Amount: payment.amount,
        PlatformFee: payment.platformFee,
        Status: payment.status,
        Date: payment.createdAt,
      }));
    } else if (type === 'users') {
      const users = await UserModel.find().sort({ _id: -1 }).lean();
      data = users.map((user) => ({
        UserID: user.id,
        Name: user.name,
        Email: user.email,
        Role: user.role,
        Status: user.status || 'Active',
        Verified: user.isVerified ? 'Yes' : 'No',
      }));
    } else if (type === 'projects') {
      const contracts = await ContractModel.find().sort({ _id: -1 }).lean();
      data = contracts.map((contract) => ({
        ContractID: contract.id,
        Title: contract.title,
        Client: contract.clientName,
        Freelancer: contract.freelancerName,
        Budget: contract.budget,
        ProjectStatus: contract.projectStatus,
        PaymentStatus: contract.paymentStatus,
      }));
    }

    return res.json({ success: true, type, count: data.length, data });
  } catch (error) {
    return databaseError(res, 'fetching admin reports', error);
  }
};

// 11. Notifications
export const getAdminNotifications = async (_req: Request, res: Response) => {
  try {
    const notifications = await NotificationModel.find().sort({ _id: -1 }).lean();
    return res.json({ success: true, notifications: cleanDocs(notifications) });
  } catch (error) {
    return databaseError(res, 'fetching admin notifications', error);
  }
};

// 12. Platform Settings
export const getAdminSettings = async (_req: Request, res: Response) => {
  try {
    const settings = await PlatformSettingsModel.findOne({ id: 'default' }).lean();
    return res.json({ success: true, settings: settings ? cleanDoc(settings) : null });
  } catch (error) {
    return databaseError(res, 'fetching admin settings', error);
  }
};

export const updateAdminSettings = async (req: Request, res: Response) => {
  try {
    if (!isRecord(req.body)) {
      return res.status(400).json({ success: false, message: 'Invalid platform settings.' });
    }
    const updates: PlainRecord = {};
    for (const field of settingFields) {
      if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;
      const value = req.body[field];
      if (field === 'platformName' || field === 'logoUrl' || field === 'contactEmail') {
        if (typeof value !== 'string' || value.length > 320) {
          return res.status(400).json({ success: false, message: `Invalid ${field}.` });
        }
        updates[field] = value;
      } else if (field === 'commissionPercent' || field === 'minWithdrawal') {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
          return res.status(400).json({ success: false, message: `Invalid ${field}.` });
        }
        updates[field] = value;
      } else {
        if (typeof value !== 'boolean') {
          return res.status(400).json({ success: false, message: `Invalid ${field}.` });
        }
        updates[field] = value;
      }
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No platform settings provided.' });
    }

    const settings = await PlatformSettingsModel.findOneAndUpdate(
      { id: 'default' },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    if (!settings) {
      return res.status(404).json({ success: false, message: 'Platform settings not found.' });
    }
    return res.json({
      success: true,
      settings: cleanDoc(settings),
      message: 'Platform settings updated successfully',
    });
  } catch (error) {
    return databaseError(res, 'updating admin settings', error);
  }
};
