import { Response } from 'express';
import { Message, ChatContact } from '../../src/types';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import {
  MessageModel,
  ChatContactModel,
  JobModel,
  ProposalModel,
  UserModel,
} from '../models/Schemas';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

// GET /api/chat/contacts
// Returns only the conversations that involve the authenticated user.
// Never falls back to returning all users.
export const getContacts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const userContactsMap = new Map<string, ChatContact>();

    // 1. Gather messages involving the authenticated user
    const userMessages = await MessageModel.find({
      $or: [{ senderId: userId }, { recipientId: userId }],
    })
      .sort({ _id: 1 })
      .lean();

    const contactUserIds = new Set<string>();
    userMessages.forEach((m) => {
      const otherId = m.senderId === userId ? m.recipientId : m.senderId;
      if (otherId && otherId !== userId) contactUserIds.add(otherId);
    });

    // Fetch role-specific job/proposal relationships in parallel
    let myJobs: any[] = [];
    let clientProposals: any[] = [];
    let freelancerProposals: any[] = [];
    let freelancerJobs: any[] = [];

    if (userRole === 'client') {
      myJobs = await JobModel.find({ clientId: userId }).lean();
      const myJobIds = myJobs.map((j) => j.id);
      if (myJobIds.length > 0) {
        clientProposals = await ProposalModel.find({ jobId: { $in: myJobIds } }).lean();
        clientProposals.forEach((p) => {
          if (p.freelancerId && p.freelancerId !== userId) contactUserIds.add(p.freelancerId);
        });
      }
    }

    if (userRole === 'freelancer') {
      freelancerProposals = await ProposalModel.find({ freelancerId: userId }).lean();
      const propJobIds = freelancerProposals.map((p) => p.jobId);
      if (propJobIds.length > 0) {
        freelancerJobs = await JobModel.find({ id: { $in: propJobIds } }).lean();
        freelancerJobs.forEach((j) => {
          if (j.clientId && j.clientId !== userId) contactUserIds.add(j.clientId);
        });
      }
    }

    const otherUsers =
      contactUserIds.size > 0
        ? await UserModel.find({ id: { $in: Array.from(contactUserIds) } }).lean()
        : [];
    const usersById = new Map(otherUsers.map((u) => [u.id, u]));

    // Populate contacts from exchanged messages (latest message wins)
    userMessages.forEach((m) => {
      const contactId = m.senderId === userId ? m.recipientId : m.senderId;
      const contactName = m.senderId === userId ? m.recipientName : m.senderName;
      const contactAvatar = m.senderId === userId ? '' : m.senderAvatar;

      if (contactId && contactId !== userId) {
        const otherUserObj = usersById.get(contactId);
        const existing = userContactsMap.get(contactId);
        const unreadIncrement = m.recipientId === userId && !m.isRead ? 1 : 0;

        userContactsMap.set(contactId, {
          id: contactId,
          name: otherUserObj?.name || contactName || existing?.name || 'User',
          avatar:
            otherUserObj?.avatar ||
            contactAvatar ||
            existing?.avatar ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
          status: 'Online',
          lastMessage: m.text || (m.attachmentUrl ? '📎 File attachment' : 'New message'),
          lastMessageTime: m.timestamp || 'Recent',
          unreadCount: (existing?.unreadCount || 0) + unreadIncrement,
          jobId: m.jobId || existing?.jobId || '',
          role: otherUserObj?.role || existing?.role || 'user',
        });
      }
    });

    // 2. If client: surface freelancers who submitted proposals to this client's jobs
    if (userRole === 'client') {
      clientProposals.forEach((p) => {
        const job = myJobs.find((j) => j.id === p.jobId);
        const contactId = p.freelancerId;
        const lastMsgObj = userMessages
          .filter(
            (m) =>
              (m.senderId === userId && m.recipientId === contactId) ||
              (m.senderId === contactId && m.recipientId === userId)
          )
          .slice(-1)[0];

        if (!userContactsMap.has(contactId)) {
          userContactsMap.set(contactId, {
            id: contactId,
            name: p.freelancerName,
            avatar:
              p.freelancerAvatar ||
              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
            status: 'Online',
            lastMessage: lastMsgObj
              ? lastMsgObj.text || (lastMsgObj.attachmentUrl ? '📎 File attachment' : 'Attachment')
              : `Proposal: ${(p.coverLetter || '').slice(0, 40)}...`,
            lastMessageTime: lastMsgObj ? lastMsgObj.timestamp : p.createdAt || 'Recent',
            unreadCount: 0,
            jobId: p.jobId,
            jobTitle: job?.title || 'Project',
            role: 'freelancer',
            clientId: userId,
            freelancerId: p.freelancerId,
          });
        } else {
          const existing = userContactsMap.get(contactId)!;
          if (!existing.jobTitle && job?.title) {
            existing.jobTitle = job.title;
            existing.jobId = p.jobId;
          }
        }
      });
    }

    // 3. If freelancer: surface clients of jobs this freelancer applied to
    if (userRole === 'freelancer') {
      freelancerProposals.forEach((p) => {
        const job = freelancerJobs.find((j) => j.id === p.jobId);
        if (job) {
          const contactId = job.clientId;
          const lastMsgObj = userMessages
            .filter(
              (m) =>
                (m.senderId === userId && m.recipientId === contactId) ||
                (m.senderId === contactId && m.recipientId === userId)
            )
            .slice(-1)[0];

          if (!userContactsMap.has(contactId)) {
            userContactsMap.set(contactId, {
              id: contactId,
              name: job.clientName || 'Client',
              avatar:
                job.clientAvatar ||
                'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80',
              status: 'Online',
              lastMessage: lastMsgObj
                ? lastMsgObj.text || (lastMsgObj.attachmentUrl ? '📎 File attachment' : 'Attachment')
                : `Job: ${job.title}`,
              lastMessageTime: lastMsgObj ? lastMsgObj.timestamp : job.createdAt || 'Recent',
              unreadCount: 0,
              jobId: job.id,
              jobTitle: job.title,
              role: 'client',
              clientId: job.clientId,
              freelancerId: userId,
            });
          } else {
            const existing = userContactsMap.get(contactId)!;
            if (!existing.jobTitle && job.title) {
              existing.jobTitle = job.title;
              existing.jobId = job.id;
            }
          }
        }
      });
    }

    const contactList = Array.from(userContactsMap.values());
    return res.json({ success: true, contacts: contactList });
  } catch (err: any) {
    console.error('getContacts error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching contacts.' });
  }
};

// GET /api/chat/messages/:contactId
// Returns only messages between the authenticated user and contactId.
export const getMessagesByContact = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { contactId } = req.params;
    const { jobId } = req.query;

    const filter: Record<string, any> = {
      $or: [
        { senderId: userId, recipientId: contactId },
        { senderId: contactId, recipientId: userId },
      ],
    };

    if (jobId) {
      filter.$and = [
        {
          $or: [
            { jobId: '' },
            { jobId: { $exists: false } },
            { jobId: String(jobId) },
          ],
        },
      ];
    }

    const messages = await MessageModel.find(filter).sort({ _id: 1 }).lean();

    // Mark incoming messages as read in MongoDB
    await MessageModel.updateMany(
      { senderId: contactId, recipientId: userId, isRead: false },
      { $set: { isRead: true } }
    );

    const cleaned = messages.map((m) => {
      const doc = cleanDoc(m);
      if (doc.recipientId === userId) {
        doc.isRead = true;
      }
      return doc;
    });

    return res.json({ success: true, count: cleaned.length, messages: cleaned });
  } catch (err: any) {
    console.error('getMessagesByContact error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching messages.' });
  }
};

// POST /api/chat/messages
// Saves a new message in MongoDB with senderId always enforced from JWT token.
export const sendMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authenticatedUserId = req.user!.id;
    const {
      senderName,
      senderAvatar,
      recipientId,
      recipientName,
      text,
      jobId,
      attachmentUrl,
      attachmentName,
      attachmentType,
    } = req.body;

    if (!recipientId) {
      return res.status(400).json({ success: false, message: 'recipientId is required' });
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMessage: Message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderId: authenticatedUserId,
      senderName: senderName || 'User',
      senderAvatar:
        senderAvatar ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      recipientId,
      recipientName: recipientName || 'Member',
      text: text || '',
      timestamp: timeStr,
      isRead: false,
      jobId: jobId || '',
      attachmentUrl: attachmentUrl || '',
      attachmentName: attachmentName || '',
      attachmentType: attachmentType || (attachmentUrl ? 'file' : undefined),
    };

    const created = await MessageModel.create(newMessage);

    // Update any cached ChatContact records for these participants
    await ChatContactModel.updateMany(
      {
        $or: [
          { id: recipientId, userId: authenticatedUserId },
          { clientId: authenticatedUserId, freelancerId: recipientId },
          { freelancerId: authenticatedUserId, clientId: recipientId },
        ],
      },
      {
        $set: {
          lastMessage: text || (attachmentUrl ? '📎 Attachment' : 'New message'),
          lastMessageTime: timeStr,
        },
      }
    );

    return res.status(201).json({ success: true, message: cleanDoc(created) });
  } catch (err: any) {
    console.error('sendMessage error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while sending message.' });
  }
};
