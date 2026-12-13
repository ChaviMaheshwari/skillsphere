import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { NotificationModel } from '../models/Schemas';

const JWT_SECRET = process.env.JWT_SECRET || 'skillsphere_jwt_super_secret_key_2026';

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

function getOptionalCaller(req: Request): { id: string; role: string } | null {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  if (!token || token === 'null' || token === 'undefined') return null;
  return jwt.verify(token, JWT_SECRET) as { id: string; role: string };
}

export const getNotifications = async (req: Request, res: Response) => {
  try {
    let caller: { id: string; role: string } | null = null;
    try {
      caller = getOptionalCaller(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' });
    }

    const queryUserId = req.query.userId ? String(req.query.userId) : '';

    if (caller && caller.role !== 'admin' && queryUserId && queryUserId !== caller.id) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You can only view your own notifications.',
      });
    }

    const targetUserId = caller ? (caller.role === 'admin' && queryUserId ? queryUserId : caller.id) : queryUserId;

    // Never expose all users' notifications when no userId is specified
    if (!targetUserId) {
      return res.json({ success: true, count: 0, notifications: [] });
    }

    const list = await NotificationModel.find({ userId: targetUserId })
      .sort({ _id: -1 })
      .lean();
    const cleaned = list.map((n) => cleanDoc(n));

    return res.json({ success: true, count: cleaned.length, notifications: cleaned });
  } catch (error: any) {
    console.error('getNotifications error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const markAsRead = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    let caller: { id: string; role: string } | null = null;
    try {
      caller = getOptionalCaller(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' });
    }

    if (caller && caller.role !== 'admin') {
      const existing = await NotificationModel.findOne({ id }).lean();
      if (existing && existing.userId !== caller.id) {
        return res.status(403).json({
          success: false,
          message: 'Access Denied: You can only update your own notifications.',
        });
      }
    }

    const notif = await NotificationModel.findOneAndUpdate(
      { id },
      { $set: { isRead: true } },
      { returnDocument: 'after' }
    ).lean();

    return res.json({ success: true, notification: notif ? cleanDoc(notif) : null });
  } catch (error: any) {
    console.error('markAsRead error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
