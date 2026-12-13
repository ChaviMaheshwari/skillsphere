import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../config';
import { UserRole } from '../../src/types';
import { UserModel } from '../models/Schemas';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

const JWT_SECRET = process.env.JWT_SECRET || 'skillsphere_jwt_super_secret_key_2026';
const googleOAuthClient = new OAuth2Client();

// Map to track failed login attempts per user email for security
interface LoginAttempt {
  count: number;
  lockUntil?: number;
}
const loginAttempts = new Map<string, LoginAttempt>();

function sanitizeUser<T extends Record<string, any>>(userDoc: T): Omit<T, 'password' | '_id' | '__v'> {
  const plain = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  const { password, _id, __v, ...safeUser } = plain;
  return safeUser;
}

function getAuthenticatedUserId(req: Request): string | null {
  const authReq = req as AuthenticatedRequest;
  if (authReq.user?.id) {
    return authReq.user.id;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.split(' ')[1];
  if (!token || token === 'null' || token === 'undefined') {
    return null;
  }

  const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
  return decoded.id || null;
}

function formatNameFromEmail(email: string, rawName?: string): string {
  if (rawName && rawName.trim() && !rawName.includes('@')) {
    return rawName.trim();
  }
  const handle = (email || '').split('@')[0] || 'Member';
  const alphaPart = handle.replace(/[0-9]+$/g, '');
  if (!alphaPart) return 'SkillSphere Member';

  const formatted = alphaPart
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[._-]/g, ' ')
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  return formatted || 'SkillSphere Member';
}

export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Security: Check temporary account lockout from 5 failed login attempts
    const attempt = loginAttempts.get(normalizedEmail);
    if (attempt && attempt.lockUntil && Date.now() < attempt.lockUntil) {
      const remainingMinutes = Math.ceil((attempt.lockUntil - Date.now()) / (60 * 1000));
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to 5 consecutive failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
      });
    }

    const user = await UserModel.findOne({ email: normalizedEmail }).lean();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No user account found with this email address.',
      });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'This account uses Google sign-in. Please log in with Google.',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.',
      });
    }

    // Validate password using bcrypt (or legacy fallback)
    let isMatch = false;
    try {
      isMatch = bcrypt.compareSync(password, user.password) || user.password === password;
    } catch {
      isMatch = user.password === password;
    }

    if (!isMatch) {
      const newCount = (attempt?.count || 0) + 1;
      if (newCount >= 5) {
        const lockTime = Date.now() + 15 * 60 * 1000; // 15 minute lock
        loginAttempts.set(normalizedEmail, { count: newCount, lockUntil: lockTime });
        return res.status(429).json({
          success: false,
          message: '5 failed login attempts reached. Account temporarily locked for 15 minutes.',
        });
      } else {
        loginAttempts.set(normalizedEmail, { count: newCount });
        return res.status(401).json({
          success: false,
          message: `Incorrect password. ${5 - newCount} attempt(s) remaining before account lockout.`,
        });
      }
    }

    // Successful login: reset failed attempt counter
    loginAttempts.delete(normalizedEmail);

    // Sign JWT with user id, role, and email
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, {
      expiresIn: '7d',
    });

    return res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err: any) {
    console.error('loginUser error:', err);
    return res.status(500).json({ success: false, message: 'Database error during login.' });
  }
};

export const registerUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, location, skills } = req.body;

    // Strict Security Rule: Admin role cannot be registered publicly via website signup
    if (role === 'admin') {
      return res.status(403).json({
        success: false,
        message: '403 Forbidden: Admin accounts cannot be created via public registration. Admins must be created manually.',
      });
    }

    const targetRole: UserRole = role === 'client' ? 'client' : 'freelancer';

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    if (!password || !password.trim()) {
      return res.status(400).json({ success: false, message: 'Password is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Account already exists with this email address. Please log in.',
      });
    }

    const id = `u-${Date.now()}`;
    const displayName = name && name.trim() ? name.trim() : formatNameFromEmail(normalizedEmail);

    // Hash password using bcrypt
    const hashedPassword = bcrypt.hashSync(password.trim(), 10);

    const createdUser = await UserModel.create({
      id,
      name: displayName,
      email: normalizedEmail,
      password: hashedPassword,
      role: targetRole,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      location: location || 'Jaipur, Rajasthan',
      rating: 5.0,
      reviewsCount: 0,
      title: targetRole === 'client' ? 'Client / Hiring Manager' : 'Freelance Developer',
      bio: 'Registered SkillSphere user.',
      skills: skills || (targetRole === 'client' ? ['Hiring', 'Project Management'] : ['React', 'JavaScript', 'Node.js']),
      earnings: 0,
      completedJobs: 0,
      activeJobs: 0,
      proposalsSent: 0,
      isVerified: true,
      registeredAt: new Date().toISOString(),
    });

    const token = jwt.sign(
      { id: createdUser.id, role: createdUser.role, email: createdUser.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(createdUser),
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Account already exists with this email address. Please log in.',
      });
    }
    console.error('registerUser error:', err);
    return res.status(500).json({ success: false, message: 'Database error during registration.' });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader === 'Bearer null' || authHeader === 'Bearer ' || authHeader === 'Bearer undefined') {
    return res.json({ success: true, user: null });
  }

  try {
    const token = authHeader.split(' ')[1];
    if (!token || token === 'null' || token === 'undefined') {
      return res.json({ success: true, user: null });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email?: string; role?: UserRole };
    const queryConditions: Record<string, any>[] = [{ id: decoded.id }];
    if (decoded.email) {
      queryConditions.push({ email: decoded.email.toLowerCase() });
    }

    const user = await UserModel.findOne({ $or: queryConditions }).lean();

    return res.json({ success: true, user: user ? sanitizeUser(user) : null });
  } catch {
    return res.json({ success: true, user: null });
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    let userId: string | null = null;
    try {
      userId = getAuthenticatedUserId(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await UserModel.findOne({ id: userId });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const {
      name,
      email,
      title,
      location,
      hourlyRate,
      bio,
      skills,
      avatar,
      portfolio,
      companyName,
      companyRole,
      industry,
      companySize,
      website,
      phone,
      about,
      savedFreelancersCount,
      jobsPosted,
      activeProjects,
      completedProjects,
    } = req.body;

    if (name !== undefined) user.name = name;
    if (email !== undefined && email.trim()) {
      const emailLower = email.trim().toLowerCase();
      const existing = await UserModel.findOne({ email: emailLower, id: { $ne: user.id } }).lean();
      if (!existing) {
        user.email = emailLower;
      }
    }
    if (title !== undefined) user.title = title;
    if (location !== undefined) user.location = location;
    if (hourlyRate !== undefined) user.hourlyRate = Number(hourlyRate) || 0;
    if (bio !== undefined) user.bio = bio;
    if (skills && Array.isArray(skills)) user.skills = skills;
    if (avatar !== undefined) user.avatar = avatar;
    if (portfolio && Array.isArray(portfolio)) user.portfolio = portfolio;
    if (companyName !== undefined) user.companyName = companyName;
    if (companyRole !== undefined) user.companyRole = companyRole;
    if (industry !== undefined) user.industry = industry;
    if (companySize !== undefined) user.companySize = companySize;
    if (website !== undefined) user.website = website;
    if (phone !== undefined) user.phone = phone;
    if (about !== undefined) user.about = about;
    if (savedFreelancersCount !== undefined) user.savedFreelancersCount = savedFreelancersCount;
    if (jobsPosted !== undefined) user.jobsPosted = jobsPosted;
    if (activeProjects !== undefined) user.activeProjects = activeProjects;
    if (completedProjects !== undefined) user.completedProjects = completedProjects;

    await user.save();

    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (err: any) {
    console.error('updateProfile error:', err);
    return res.status(400).json({ success: false, message: err?.message || 'Invalid request' });
  }
};

export const changePassword = async (req: Request, res: Response) => {
  try {
    let userId: string | null = null;
    try {
      userId = getAuthenticatedUserId(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await UserModel.findOne({ id: userId });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
    }

    if (newPassword.trim().length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long',
      });
    }

    let isMatch = false;
    if (user.password) {
      try {
        isMatch = bcrypt.compareSync(currentPassword, user.password) || user.password === currentPassword;
      } catch {
        isMatch = user.password === currentPassword;
      }
    }

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password does not match' });
    }

    const hashedPassword = bcrypt.hashSync(newPassword.trim(), 10);
    user.password = hashedPassword;
    await user.save();

    return res.json({ success: true, message: 'Password changed successfully' });
  } catch (err: any) {
    console.error('changePassword error:', err);
    return res.status(500).json({ success: false, message: 'Database error while changing password.' });
  }
};

export const updateUserSettings = async (req: Request, res: Response) => {
  try {
    let userId: string | null = null;
    try {
      userId = getAuthenticatedUserId(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await UserModel.findOne({ id: userId });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { notifications, payment, privacy, language, timezone, currency } = req.body;
    const currentSettings = (user.settings && typeof user.settings === 'object' ? { ...user.settings } : {}) as Record<string, any>;

    if (notifications) {
      currentSettings.notifications = {
        ...(currentSettings.notifications || {}),
        ...notifications,
      };
    }

    if (payment) {
      currentSettings.payment = {
        ...(currentSettings.payment || {}),
        ...payment,
      };
    }

    if (privacy) {
      currentSettings.privacy = {
        ...(currentSettings.privacy || {}),
        ...privacy,
      };
    }

    if (language !== undefined) currentSettings.language = language;
    if (timezone !== undefined) currentSettings.timezone = timezone;
    if (currency !== undefined) currentSettings.currency = currency;

    user.settings = currentSettings;
    user.markModified('settings');
    await user.save();

    return res.json({
      success: true,
      message: 'Settings saved successfully',
      user: sanitizeUser(user),
    });
  } catch (err: any) {
    console.error('updateUserSettings error:', err);
    return res.status(500).json({ success: false, message: 'Database error while updating settings.' });
  }
};

export const deactivateAccount = async (req: Request, res: Response) => {
  try {
    let userId: string | null = null;
    try {
      userId = getAuthenticatedUserId(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const updated = await UserModel.findOneAndUpdate(
      { id: userId },
      { $set: { status: 'Suspended' } },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({ success: true, message: 'Account deactivated successfully' });
  } catch (err: any) {
    console.error('deactivateAccount error:', err);
    return res.status(500).json({ success: false, message: 'Database error while deactivating account.' });
  }
};

export const getPublicFreelancers = async (req: Request, res: Response) => {
  try {
    const freelancers = await UserModel.find({ role: 'freelancer' }).lean();
    return res.json({
      success: true,
      freelancers: freelancers.map((u) => sanitizeUser(u)),
    });
  } catch (err: any) {
    console.error('getPublicFreelancers error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching freelancers.' });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = await UserModel.findOne({ id }).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (err: any) {
    console.error('getUserById error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching user.' });
  }
};

export const googleAuthUser = async (req: Request, res: Response) => {
  try {
    const { credential, role } = req.body;

    if (typeof credential !== 'string' || !credential.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Google authentication failed: ID token is required.',
      });
    }

    if (!config.googleClientId) {
      return res.status(503).json({
        success: false,
        message: 'Google authentication is not configured.',
      });
    }

    let googlePayload;
    try {
      const ticket = await googleOAuthClient.verifyIdToken({
        idToken: credential,
        audience: config.googleClientId,
      });
      googlePayload = ticket.getPayload();
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Google authentication failed: ID token is invalid or expired.',
      });
    }

    const acceptedIssuers = ['accounts.google.com', 'https://accounts.google.com'];
    if (
      !googlePayload ||
      !googlePayload.email ||
      googlePayload.email_verified !== true ||
      !acceptedIssuers.includes(googlePayload.iss || '')
    ) {
      return res.status(401).json({
        success: false,
        message: 'Google authentication failed: ID token claims are not valid.',
      });
    }

    const normalizedEmail = googlePayload.email.trim().toLowerCase();
    const googleName = googlePayload.name;
    const googleAvatar = googlePayload.picture;

    let user = await UserModel.findOne({ email: normalizedEmail });

    if (!user) {
      const targetRole: UserRole = role === 'client' ? 'client' : 'freelancer';
      const id = `u-g-${Date.now()}`;
      const displayName = googleName && googleName.trim() ? googleName.trim() : formatNameFromEmail(normalizedEmail);
      const userAvatar = googleAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80';

      user = await UserModel.create({
        id,
        name: displayName,
        email: normalizedEmail,
        role: targetRole,
        avatar: userAvatar,
        location: 'Jaipur, Rajasthan',
        rating: 5.0,
        reviewsCount: 0,
        title: targetRole === 'client' ? 'Client / Hiring Manager' : 'Freelance Specialist',
        bio: 'Verified SkillSphere user via Google Auth.',
        skills: targetRole === 'client' ? ['Hiring', 'Project Management'] : ['React', 'TypeScript', 'Node.js'],
        earnings: 0,
        completedJobs: 0,
        activeJobs: 0,
        proposalsSent: 0,
        isVerified: true,
        registeredAt: new Date().toISOString(),
      });
    } else {
      let modified = false;
      if (googleAvatar && (!user.avatar || user.avatar.includes('unsplash'))) {
        user.avatar = googleAvatar;
        modified = true;
      }
      if (googleName && (!user.name || user.name.startsWith('SkillSphere Member'))) {
        user.name = googleName;
        modified = true;
      }
      if (modified) {
        await user.save();
      }
    }

    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, {
      expiresIn: '7d',
    });

    return res.json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err: any) {
    console.error('googleAuthUser error:', err);
    return res.status(500).json({ success: false, message: 'Database error during Google authentication.' });
  }
};
