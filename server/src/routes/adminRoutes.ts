import { Router } from 'express';
import { authenticateUser, authorizeRoles } from '../middleware/authMiddleware';
import {
  getAdminDashboardStats,
  getAdminUsers,
  updateAdminUser,
  toggleUserStatus,
  deleteAdminUser,
  getAdminVerifications,
  approveVerification,
  rejectVerification,
  getAdminJobs,
  updateJobApprovalStatus,
  getAdminPayments,
  processRefund,
  processWithdrawal,
  getAdminFraudAlerts,
  resolveFraudAlert,
  getAdminAnalytics,
  getAdminReviews,
  updateReviewStatus,
  deleteAdminReview,
  getAdminDisputes,
  resolveDispute,
  getAdminReports,
  getAdminNotifications,
  getAdminSettings,
  updateAdminSettings,
} from '../controllers/adminController';

const router = Router();

// Require authentication and 'admin' role for all routes in this router
router.use(authenticateUser);
router.use(authorizeRoles('admin'));

// Module 1: Dashboard Overview
router.get('/stats', getAdminDashboardStats);

// Module 2: Manage Users
router.get('/users', getAdminUsers);
router.patch('/users/:id', updateAdminUser);
router.post('/users/:id/toggle-status', toggleUserStatus);
router.delete('/users/:id', deleteAdminUser);

// Module 3: Verification
router.get('/verifications', getAdminVerifications);
router.post('/verifications/:id/approve', approveVerification);
router.post('/verifications/:id/reject', rejectVerification);

// Module 4: Job Approvals
router.get('/jobs', getAdminJobs);
router.patch('/jobs/:id/status', updateJobApprovalStatus);

// Module 5: Payments & Withdrawals
router.get('/payments', getAdminPayments);
router.post('/payments/:id/refund', processRefund);
router.post('/withdrawals/:id/approve', processWithdrawal);

// Module 6: Fraud Alerts
router.get('/fraud-alerts', getAdminFraudAlerts);
router.post('/fraud-alerts/:id/resolve', resolveFraudAlert);

// Module 7: Analytics
router.get('/analytics', getAdminAnalytics);

// Module 8: Reviews
router.get('/reviews', getAdminReviews);
router.patch('/reviews/:id/status', updateReviewStatus);
router.delete('/reviews/:id', deleteAdminReview);

// Module 9: Disputes
router.get('/disputes', getAdminDisputes);
router.post('/disputes/:id/resolve', resolveDispute);

// Module 10: Reports
router.get('/reports', getAdminReports);

// Module 11: Notifications
router.get('/notifications', getAdminNotifications);

// Module 12: Platform Settings
router.get('/settings', getAdminSettings);
router.post('/settings', updateAdminSettings);

export default router;
