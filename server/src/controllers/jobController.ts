import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { calculateLocalMatchScore, enhanceJobDescription } from '../services/geminiService';
import { JobModel, UserModel } from '../models/Schemas';

const JWT_SECRET = process.env.JWT_SECRET || 'skillsphere_jwt_super_secret_key_2026';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanDoc<T extends Record<string, any>>(doc: T): Omit<T, '_id' | '__v'> {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { _id, __v, ...rest } = plain;
  return rest;
}

function getOptionalCaller(req: Request): { id: string; role: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  if (!token || token === 'null' || token === 'undefined') return null;
  const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
  return decoded;
}

export const getAllJobs = async (req: Request, res: Response) => {
  try {
    const { category, search, location, status } = req.query;

    const filter: Record<string, any> = {};

    if (category && category !== 'All' && category !== 'Select Category') {
      filter.category = { $regex: `^${escapeRegex(String(category))}$`, $options: 'i' };
    }

    if (status) {
      filter.status = { $regex: `^${escapeRegex(String(status))}$`, $options: 'i' };
    }

    if (location) {
      filter.location = { $regex: escapeRegex(String(location)), $options: 'i' };
    }

    if (search) {
      const regex = { $regex: escapeRegex(String(search)), $options: 'i' };
      filter.$or = [
        { title: regex },
        { description: regex },
        { skills: regex },
      ];
    }

    const jobs = await JobModel.find(filter).sort({ _id: -1 }).lean();
    const cleaned = jobs.map((j) => cleanDoc(j));

    return res.json({ success: true, count: cleaned.length, jobs: cleaned });
  } catch (err: any) {
    console.error('getAllJobs error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching jobs.' });
  }
};

export const getJobById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const job = await JobModel.findOne({ id }).lean();
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    return res.json({ success: true, job: cleanDoc(job) });
  } catch (err: any) {
    console.error('getJobById error:', err);
    return res.status(500).json({ success: false, message: 'Database error while fetching job.' });
  }
};

export const createJob = async (req: Request, res: Response) => {
  try {
    const { title, category, description, budgetMin, budgetMax, location, skills, clientId } = req.body;

    let caller: { id: string; role: string } | null = null;
    try {
      caller = getOptionalCaller(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' });
    }

    if (caller && caller.role === 'freelancer') {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only clients or admins can post jobs.',
      });
    }

    const effectiveClientId = caller?.id || clientId || 'c-unknown';
    const clientUser = effectiveClientId !== 'c-unknown'
      ? await UserModel.findOne({ id: effectiveClientId })
      : null;

    let finalDescription = description;
    if (req.body.useAI && description) {
      finalDescription = await enhanceJobDescription(title, description, skills || []);
    }

    const parsedSkills = Array.isArray(skills)
      ? skills
      : (skills || 'React,Node.js')
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean);

    const newJobData = {
      id: `job-${Date.now()}`,
      title: title || 'Untitled Project',
      clientName: clientUser?.name || 'Client',
      clientId: clientUser?.id || effectiveClientId,
      clientAvatar:
        clientUser?.avatar ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      category: category || 'Web Development',
      description: finalDescription || '',
      budgetMin: Number(budgetMin) || 10000,
      budgetMax: Number(budgetMax) || 20000,
      location: location || 'Jaipur, Rajasthan',
      coordinates: { lat: 26.9124, lng: 75.7873 },
      skills: parsedSkills,
      proposalsCount: 0,
      status: 'Open' as const,
      createdAt: 'Posted just now',
      aiMatchScore: 92,
    };

    const createdJob = await JobModel.create(newJobData);

    if (clientUser) {
      await UserModel.updateOne(
        { id: clientUser.id },
        { $inc: { activeJobs: 1 } }
      );
    }

    return res.status(201).json({ success: true, job: cleanDoc(createdJob) });
  } catch (err: any) {
    console.error('createJob error:', err);
    return res.status(500).json({ success: false, message: err?.message || 'Database error while creating job.' });
  }
};

export const updateJob = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existingJob = await JobModel.findOne({ id }).lean();
    if (!existingJob) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    let caller: { id: string; role: string } | null = null;
    try {
      caller = getOptionalCaller(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' });
    }

    if (caller && caller.role !== 'admin' && existingJob.clientId !== caller.id) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only the job owner or an admin can update this job.',
      });
    }
    if (!caller && req.body.clientId && req.body.clientId !== existingJob.clientId) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only the job owner can update this job.',
      });
    }

    const { title, category, description, budgetMin, budgetMax, location, skills, status, coordinates } = req.body;
    const updates: Record<string, any> = {};

    if (title !== undefined) updates.title = title;
    if (category !== undefined) updates.category = category;
    if (description !== undefined) updates.description = description;
    if (budgetMin !== undefined) updates.budgetMin = Number(budgetMin);
    if (budgetMax !== undefined) updates.budgetMax = Number(budgetMax);
    if (location !== undefined) updates.location = location;
    if (status !== undefined) updates.status = status;
    if (coordinates !== undefined) updates.coordinates = coordinates;
    if (skills !== undefined) {
      updates.skills = Array.isArray(skills)
        ? skills
        : String(skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    const updatedJob = await JobModel.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    return res.json({ success: true, job: updatedJob ? cleanDoc(updatedJob) : null });
  } catch (err: any) {
    console.error('updateJob error:', err);
    return res.status(400).json({ success: false, message: err?.message || 'Failed to update job.' });
  }
};

export const deleteJob = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existingJob = await JobModel.findOne({ id }).lean();
    if (!existingJob) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    let caller: { id: string; role: string } | null = null;
    try {
      caller = getOptionalCaller(req);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired authorization token' });
    }

    if (caller && caller.role !== 'admin' && existingJob.clientId !== caller.id) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only the job owner or an admin can delete this job.',
      });
    }
    const providedClientId = req.body?.clientId || req.query?.clientId;
    if (!caller && providedClientId && String(providedClientId) !== existingJob.clientId) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: Only the job owner can delete this job.',
      });
    }

    await JobModel.findOneAndDelete({ id });

    if (existingJob.clientId) {
      await UserModel.updateOne(
        { id: existingJob.clientId, activeJobs: { $gt: 0 } },
        { $inc: { activeJobs: -1 } }
      );
    }

    return res.json({ success: true, message: 'Job deleted', id });
  } catch (err: any) {
    console.error('deleteJob error:', err);
    return res.status(500).json({ success: false, message: 'Database error while deleting job.' });
  }
};

export const getAIRecommendedJobs = async (req: Request, res: Response) => {
  try {
    const { freelancerId } = req.query;
    const freelancer = freelancerId
      ? await UserModel.findOne({ id: String(freelancerId) }).lean()
      : null;

    const allJobs = await JobModel.find().lean();

    const recommendations = allJobs.map((job) => {
      const cleaned = cleanDoc(job);
      const matchScore = calculateLocalMatchScore(
        cleaned.description,
        cleaned.skills,
        freelancer?.skills || ['React', 'JavaScript', 'Node.js']
      );
      return {
        ...cleaned,
        aiMatchScore: matchScore,
      };
    });

    recommendations.sort((a, b) => (b.aiMatchScore || 0) - (a.aiMatchScore || 0));

    return res.json({ success: true, jobs: recommendations });
  } catch (err: any) {
    console.error('getAIRecommendedJobs error:', err);
    return res.status(500).json({ success: false, message: 'Database error while generating recommendations.' });
  }
};
