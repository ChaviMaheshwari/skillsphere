import { Router } from 'express';
import { getContacts, getMessagesByContact, sendMessage } from '../controllers/chatController';
import { authenticateUser } from '../middleware/authMiddleware';

const router = Router();

// All chat routes require a valid JWT token — the authenticated user's ID
// is extracted from the token inside each controller via req.user.id.
router.get('/contacts', authenticateUser, getContacts);
router.get('/messages/:contactId', authenticateUser, getMessagesByContact);
router.post('/messages', authenticateUser, sendMessage);

export default router;
