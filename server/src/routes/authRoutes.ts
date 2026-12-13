import { Router } from 'express';
import {
  loginUser,
  registerUser,
  getCurrentUser,
  updateProfile,
  getPublicFreelancers,
  getUserById,
  googleAuthUser,
  changePassword,
  updateUserSettings,
  deactivateAccount,
} from '../controllers/authController';
import { authenticateUser } from '../middleware/authMiddleware';

const router = Router();

router.post('/login', loginUser);
router.post('/register', registerUser);
router.post('/google', googleAuthUser);
router.get('/me', getCurrentUser);
router.put('/profile', authenticateUser, updateProfile);
router.put('/password', authenticateUser, changePassword);
router.put('/settings', authenticateUser, updateUserSettings);
router.delete('/account', authenticateUser, deactivateAccount);
router.get('/freelancers', getPublicFreelancers);
router.get('/users/:id', getUserById);

export default router;
