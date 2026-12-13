import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import jobRoutes from './routes/jobRoutes';
import proposalRoutes from './routes/proposalRoutes';
import chatRoutes from './routes/chatRoutes';
import paymentRoutes from './routes/paymentRoutes';
import adminRoutes from './routes/adminRoutes';
import contractRoutes from './routes/contractRoutes';
import submissionRoutes from './routes/submissionRoutes';
import notificationRoutes from './routes/notificationRoutes';
import milestoneRoutes from './routes/milestoneRoutes';
import { errorHandler } from './middleware/errorMiddleware';
import { seedAdmin } from './utils/seedAdmin';

export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Run admin seed check on app initialization
  seedAdmin().catch((err) => console.error('Admin seed error:', err));

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/proposals', proposalRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/contracts', contractRoutes);
  app.use('/api/submissions', submissionRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/milestones', milestoneRoutes);

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'SkillSphere Backend API', timestamp: new Date() });
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};

export default createApp;
