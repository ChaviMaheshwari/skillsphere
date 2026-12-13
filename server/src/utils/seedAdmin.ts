import bcrypt from 'bcryptjs';
import { UserModel } from '../models/Schemas';

/**
 * Seed Script for SkillSphere Admin Account
 * Requirements:
 * Name: SkillSphere Admin
 * Email: admin@skillsphere.com
 * Password: Admin@123
 * Role: admin
 * Hash password using bcrypt.
 * If admin already exists, do not create another one.
 */
export async function seedAdmin(): Promise<void> {
  const adminEmail = 'admin@skillsphere.com';
  const plainPassword = 'Admin@123';

  try {
    const mongoAdmin = await UserModel.findOne({ email: adminEmail });
    if (!mongoAdmin) {
      const hashedPassword = bcrypt.hashSync(plainPassword, 10);
      await UserModel.create({
        id: 'admin-001',
        name: 'SkillSphere Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
        location: 'New Delhi, India',
        rating: 5.0,
        reviewsCount: 0,
        title: 'Platform Administrator',
        bio: 'Official SkillSphere Platform Super Admin.',
        skills: ['Platform Management', 'Security', 'User Verification', 'Escrow Management'],
        earnings: 0,
        completedJobs: 0,
        activeJobs: 0,
        proposalsSent: 0,
        isVerified: true,
        registeredAt: new Date().toISOString(),
      });
      console.log('✅ Admin seed complete: Seeded admin into MongoDB.');
    } else {
      let updated = false;
      if (!mongoAdmin.id) {
        mongoAdmin.id = 'admin-001';
        updated = true;
      }
      if (mongoAdmin.password && !mongoAdmin.password.startsWith('$2')) {
        mongoAdmin.password = bcrypt.hashSync(mongoAdmin.password || plainPassword, 10);
        updated = true;
      }
      if (mongoAdmin.role !== 'admin') {
        mongoAdmin.role = 'admin';
        updated = true;
      }
      if (updated) {
        await mongoAdmin.save();
      }
    }
  } catch (err: any) {
    console.error('Admin seed error:', err?.message || err);
  }
}

// Run if called directly
if (process.argv[1]?.endsWith('seedAdmin.ts')) {
  import('../config/db')
    .then(({ connectDB }) => connectDB())
    .then(() => seedAdmin())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
