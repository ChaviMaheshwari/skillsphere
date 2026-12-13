import fs from 'fs';
import path from 'path';
import { User, Job, Proposal, Message, PaymentTransaction, AdminOverviewStats, ChatContact, PortfolioItem, Contract, WorkSubmission, NotificationItem, Invoice, VerificationRequest, DisputeItem, ReviewItem, FraudAlertItem, PlatformSettings } from '../../src/types';

export interface DBUser extends User {
  password?: string;
}

const serverDir = process.cwd().replace(/\\/g, '/').endsWith('/server')
  ? process.cwd()
  : path.join(process.cwd(), 'server');
const DATA_DIR = path.join(serverDir, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

export let users: DBUser[] = [];
export let jobs: Job[] = [];
export let proposals: Proposal[] = [];
export let chatMessages: Message[] = [];
export let chatContacts: ChatContact[] = [];
export let payments: PaymentTransaction[] = [];
export let contracts: Contract[] = [];
export let submissions: WorkSubmission[] = [];
export let notifications: NotificationItem[] = [];
export let invoices: Invoice[] = [];
export let verificationRequests: VerificationRequest[] = [
  {
    id: 'ver-101',
    userId: 'u-101',
    userName: 'Aarav Sharma',
    userEmail: 'aarav@skillsphere.com',
    userRole: 'freelancer',
    docType: 'Government ID',
    docNumber: 'AADHAAR-8839-2091',
    docUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&auto=format&fit=crop',
    status: 'Pending',
    notes: 'Aadhaar card scan provided for identity verification.',
    submittedAt: '2026-07-20T10:15:00Z',
  },
  {
    id: 'ver-102',
    userId: 'u-102',
    userName: 'Priya Verma',
    userEmail: 'priya@skillsphere.com',
    userRole: 'freelancer',
    docType: 'Degree Certificate',
    docNumber: 'IITD-CS-2023-991',
    docUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=500&auto=format&fit=crop',
    status: 'Approved',
    notes: 'Verified B.Tech Computer Science Degree from IIT Delhi.',
    submittedAt: '2026-07-18T14:30:00Z',
  },
  {
    id: 'ver-103',
    userId: 'u-103',
    userName: 'Vikram Malhotra',
    userEmail: 'vikram@skillsphere.com',
    userRole: 'freelancer',
    docType: 'Tax Certificate',
    docNumber: 'PAN-BPLPM8820K',
    docUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=500&auto=format&fit=crop',
    status: 'Pending',
    notes: 'PAN card upload for tax compliance.',
    submittedAt: '2026-07-22T09:00:00Z',
  }
];

export let disputes: DisputeItem[] = [
  {
    id: 'disp-201',
    contractId: 'contract-job-1',
    jobTitle: 'E-commerce React Web App',
    clientName: 'TechCorp Pvt Ltd',
    clientId: 'u-client-1',
    freelancerName: 'Aarav Sharma',
    freelancerId: 'u-101',
    reason: 'Deliverable incomplete and delayed',
    clientClaim: 'Freelancer missed 2 milestone features (Payment Gateway integration and Search filters). Requesting 50% refund.',
    freelancerResponse: 'Client changed requirements twice mid-project without extending budget or timeline. Work completed as originally scoped.',
    escrowAmount: 45000,
    status: 'Open',
    createdAt: '2026-07-21T16:00:00Z',
  },
  {
    id: 'disp-202',
    contractId: 'contract-job-2',
    jobTitle: 'Mobile App UI/UX Redesign',
    clientName: 'Global Softwares',
    clientId: 'u-client-2',
    freelancerName: 'Chavi Maheshwari',
    freelancerId: 'u-1784871711120',
    reason: 'Communication breakdown',
    clientClaim: 'Client wants full refund due to 3-day non-responsiveness during milestone 1.',
    freelancerResponse: 'I was hospitalized for 2 days and notified the team. All Figma designs have been uploaded now.',
    escrowAmount: 25000,
    status: 'Resolved (Freelancer)',
    resolutionNotes: 'Admin verified Figma deliverables provided in full. Released funds to freelancer.',
    createdAt: '2026-07-15T11:20:00Z',
  }
];

export let reviews: ReviewItem[] = [
  {
    id: 'rev-301',
    jobId: 'job-1',
    jobTitle: 'Full Stack MERN Developer for SaaS Platform',
    reviewerName: 'TechCorp Pvt Ltd',
    revieweeName: 'Aarav Sharma',
    rating: 5,
    comment: 'Exceptional quality code! Delivered the project ahead of deadline with top-notch responsiveness.',
    status: 'Visible',
    createdAt: '2026-07-19T18:00:00Z',
  },
  {
    id: 'rev-302',
    jobId: 'job-2',
    jobTitle: 'Flutter Developer for Delivery App',
    reviewerName: 'Rohan Gupta',
    revieweeName: 'Priya Verma',
    rating: 2,
    comment: 'Work was okay but communication was slow and buggy code on iOS build.',
    status: 'Reported',
    createdAt: '2026-07-20T12:45:00Z',
  }
];

export let fraudAlerts: FraudAlertItem[] = [
  {
    id: 'fraud-401',
    type: 'Spam Job',
    targetName: 'Earn $500/day copy typing telegram job',
    targetId: 'job-spam-99',
    riskScore: 'High',
    reason: 'Detected external communication keywords (Telegram / WhatsApp payment off-platform).',
    status: 'Active',
    createdAt: '2026-07-23T08:10:00Z',
  },
  {
    id: 'fraud-402',
    type: 'Suspicious User',
    targetName: 'CryptoBot_Reg_88',
    targetId: 'u-suspicious-88',
    riskScore: 'High',
    reason: 'Created 5 duplicate accounts from same IP in 10 minutes.',
    status: 'Active',
    createdAt: '2026-07-23T14:30:00Z',
  }
];

export let withdrawalRequests = [
  {
    id: 'wd-501',
    userId: 'u-1784871711120',
    userName: 'Chavi Maheshwari',
    userEmail: 'maheshwarichavi1234@gmail.com',
    amount: 18500,
    payoutMethod: 'UPI (chavi@upi)',
    status: 'Pending',
    requestedAt: '2026-07-23T19:00:00Z',
  },
  {
    id: 'wd-502',
    userId: 'u-101',
    userName: 'Aarav Sharma',
    userEmail: 'aarav@skillsphere.com',
    amount: 32000,
    payoutMethod: 'Bank Transfer (HDFC Bank ****4921)',
    status: 'Completed',
    requestedAt: '2026-07-18T11:00:00Z',
  }
];

export let platformSettings: PlatformSettings = {
  platformName: 'SkillSphere Marketplace',
  logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop',
  commissionPercent: 10,
  minWithdrawal: 1000,
  contactEmail: 'admin@skillsphere.com',
  maintenanceMode: false,
  autoApproveJobs: false,
};

export let adminStats: AdminOverviewStats = {
  totalUsers: 0,
  totalJobs: 0,
  totalRevenue: 0,
  totalDisputes: 0,
  monthlyRevenue: [
    { month: 'Jan', revenue: 120000, jobs: 45 },
    { month: 'Feb', revenue: 185000, jobs: 62 },
    { month: 'Mar', revenue: 240000, jobs: 78 },
    { month: 'Apr', revenue: 310000, jobs: 92 },
    { month: 'May', revenue: 290000, jobs: 88 },
    { month: 'Jun', revenue: 420000, jobs: 115 },
    { month: 'Jul', revenue: 510000, jobs: 140 },
  ],
  recentActivities: [
    { id: 'act-1', user: 'Chavi Maheshwari', action: 'Requested Withdrawal of ₹18,500', time: '10 mins ago' },
    { id: 'act-2', user: 'Aarav Sharma', action: 'Submitted Verification Document (Aadhaar)', time: '1 hour ago' },
    { id: 'act-3', user: 'TechCorp Pvt Ltd', action: 'Filed Dispute on E-commerce Project', time: '3 hours ago' },
    { id: 'act-4', user: 'System Bot', action: 'Flagged Spam Job Post #job-spam-99', time: '5 hours ago' },
  ],
};
export let portfolioItems: PortfolioItem[] = [];

export function saveDatabase() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const data = {
      users,
      jobs,
      proposals,
      chatMessages,
      chatContacts,
      payments,
      contracts,
      submissions,
      notifications,
      invoices,
      adminStats,
      portfolioItems,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database file:', err);
  }
}

export function loadDatabase() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (Array.isArray(data.users)) users = data.users;
      if (Array.isArray(data.jobs)) jobs = data.jobs;
      if (Array.isArray(data.proposals)) proposals = data.proposals;
      if (Array.isArray(data.chatMessages)) chatMessages = data.chatMessages;
      if (Array.isArray(data.chatContacts)) chatContacts = data.chatContacts;
      if (Array.isArray(data.payments)) payments = data.payments;
      if (Array.isArray(data.contracts)) contracts = data.contracts;
      if (Array.isArray(data.submissions)) submissions = data.submissions;
      if (Array.isArray(data.notifications)) notifications = data.notifications;
      if (Array.isArray(data.invoices)) invoices = data.invoices;
      if (data.adminStats) adminStats = data.adminStats;
      if (Array.isArray(data.portfolioItems)) portfolioItems = data.portfolioItems;
    } else {
      saveDatabase();
    }
    syncContracts();
  } catch (err) {
    console.error('Error loading database file:', err);
  }
}

export function syncContracts() {
  let updated = false;
  proposals.forEach((p) => {
    if (p.status === 'Accepted') {
      const exists = contracts.some(
        (c) => c.proposalId === p.id || c.jobId === p.jobId
      );
      if (!exists) {
        const job = jobs.find((j) => j.id === p.jobId);
        if (job) {
          const client = users.find((u) => u.id === job.clientId);
          const freelancer = users.find((u) => u.id === p.freelancerId);
          contracts.unshift({
            id: `contract-${p.id}`,
            jobId: job.id,
            proposalId: p.id,
            clientId: job.clientId || client?.id || '',
            clientName: job.clientName || client?.name || 'Client',
            clientAvatar: job.clientAvatar || client?.avatar || '',
            freelancerId: p.freelancerId,
            freelancerName: p.freelancerName || freelancer?.name || 'Freelancer',
            freelancerAvatar: p.freelancerAvatar || freelancer?.avatar || '',
            title: job.title,
            description: job.description,
            budget: p.proposedAmount || job.budgetMax || job.budgetMin || 0,
            skills: job.skills || [],
            location: job.location || 'Noida',
            paymentStatus: 'Held in Escrow',
            projectStatus: 'Active',
            createdAt: p.createdAt || new Date().toISOString(),
          });
          updated = true;
        }
      }
    }
  });

  jobs.forEach((j) => {
    if (j.status === 'Active' || j.status === 'In Progress') {
      const exists = contracts.some((c) => c.jobId === j.id);
      if (!exists) {
        const p = proposals.find((prop) => prop.jobId === j.id && prop.status === 'Accepted') ||
                  proposals.find((prop) => prop.jobId === j.id);
        const client = users.find((u) => u.id === j.clientId);
        const freelancer = p ? users.find((u) => u.id === p.freelancerId) : undefined;

        contracts.unshift({
          id: `contract-${j.id}`,
          jobId: j.id,
          proposalId: p?.id || `prop-${j.id}`,
          clientId: j.clientId || client?.id || '',
          clientName: j.clientName || client?.name || 'Client',
          clientAvatar: j.clientAvatar || client?.avatar || '',
          freelancerId: p?.freelancerId || 'u-1784871711120',
          freelancerName: p?.freelancerName || freelancer?.name || 'Chavi',
          freelancerAvatar: p?.freelancerAvatar || freelancer?.avatar || '',
          title: j.title,
          description: j.description,
          budget: p?.proposedAmount || j.budgetMax || j.budgetMin || 0,
          skills: j.skills || [],
          location: j.location || 'Noida',
          paymentStatus: 'Held in Escrow',
          projectStatus: 'Active',
          createdAt: j.createdAt || new Date().toISOString(),
        });
        updated = true;
      }
    }
  });

  if (updated) {
    saveDatabase();
  }
}

// Initialize database from persistent storage on server boot
loadDatabase();

// MongoDB connection is managed centrally by server/src/config/db.ts (connectDB)
