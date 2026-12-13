export type UserRole = 'client' | 'freelancer' | 'admin';

export interface UserSettings {
  notifications?: {
    emailJobAlerts?: boolean;
    emailProposals?: boolean;
    emailMarketing?: boolean;
    pushChat?: boolean;
    pushEscrow?: boolean;
    pushSystem?: boolean;
  };
  payment?: {
    payoutMethod?: 'upi' | 'bank' | 'paypal';
    upiId?: string;
    bankAccount?: string;
    ifscCode?: string;
    accountName?: string;
    autoWithdraw?: boolean;
    taxGstin?: string;
  };
  privacy?: {
    visibility?: 'public' | 'clients' | 'private';
    twoFactorAuth?: boolean;
  };
  language?: string;
  timezone?: string;
  currency?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  location: string;
  rating?: number;
  reviewsCount?: number;
  title?: string;
  bio?: string;
  skills?: string[];
  hourlyRate?: number;
  earnings?: number;
  completedJobs?: number;
  activeJobs?: number;
  proposalsSent?: number;
  isVerified?: boolean;
  status?: 'Active' | 'Suspended';
  registeredAt?: string;
  portfolio?: PortfolioItem[];
  companyName?: string;
  companyRole?: string;
  industry?: string;
  companySize?: string;
  website?: string;
  phone?: string;
  about?: string;
  savedFreelancersCount?: number;
  jobsPosted?: number;
  activeProjects?: number;
  completedProjects?: number;
  settings?: UserSettings;
}

export interface Job {
  id: string;
  title: string;
  clientName: string;
  clientId: string;
  clientAvatar: string;
  category: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  location: string;
  coordinates?: { lat: number; lng: number };
  distanceKm?: number;
  skills: string[];
  proposalsCount: number;
  status: 'Open' | 'In Progress' | 'Active' | 'Completed' | 'Closed' | 'Pending Approval' | 'Rejected' | string;
  createdAt: string;
  aiMatchScore?: number;
  isSpamFlagged?: boolean;
}

export interface Proposal {
  id: string;
  jobId: string;
  freelancerId: string;
  freelancerName: string;
  freelancerAvatar: string;
  freelancerTitle: string;
  freelancerRating: number;
  freelancerReviewsCount: number;
  coverLetter: string;
  proposedAmount: number;
  estimatedDays: number;
  status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected';
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  recipientId: string;
  recipientName: string;
  text: string;
  timestamp: string;
  isRead: boolean;
  jobId?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: 'image' | 'file';
}

export interface ChatContact {
  id: string;
  name: string;
  avatar: string;
  status: 'Online' | 'Offline';
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  jobId?: string;
  jobTitle?: string;
  role?: string;
  clientId?: string;
  freelancerId?: string;
}

export interface PaymentTransaction {
  id: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  freelancerName: string;
  amount: number;
  platformFee: number;
  totalAmount: number;
  status: 'Escrow Held' | 'Released' | 'Refunded' | string;
  method: 'Razorpay (Cards, UPI, Netbanking)' | 'Wallet' | 'Milestone Escrow Release' | string;
  paymentId: string;
  createdAt: string;
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalJobs: number;
  totalRevenue: number;
  totalDisputes: number;
  monthlyRevenue: { month: string; revenue: number; jobs: number }[];
  recentActivities: { id: string; user: string; action: string; time: string }[];
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  link?: string;
  tags: string[];
}

export interface Milestone {
  id: string;
  contractId?: string;
  title: string;
  description: string;
  amount: number;
  status: 'Pending' | 'In Progress' | 'Submitted' | 'Approved' | 'Released' | 'Revision Requested';
  progress: number;
  dueDate: string;
  submittedAt?: string;
  approvedAt?: string;
  releasedAt?: string;
  submissionNotes?: string;
  deliverableUrl?: string;
  githubUrl?: string;
  demoUrl?: string;
  attachments?: string[];
  notes?: string;
  revisionReason?: string;
  tasks?: string[];
}

export interface TimelineItemData {
  id: string;
  title?: string;
  stageName: string;
  status: 'completed' | 'current' | 'future';
  date: string;
  time: string;
  timestamp: string;
  updatedBy?: string;
  notes?: string;
}

export interface Contract {
  id: string;
  jobId: string;
  proposalId: string;
  clientId: string;
  clientName?: string;
  clientAvatar?: string;
  freelancerId: string;
  freelancerName?: string;
  freelancerAvatar?: string;
  title: string;
  description: string;
  budget: number | string;
  skills: string[];
  location: string;
  paymentStatus: 'Held in Escrow' | 'Waiting for Approval' | 'waiting_for_approval' | 'Released' | 'released' | 'Pending Escrow' | string;
  projectStatus: 'Active' | 'In Progress' | 'under_review' | 'revision_requested' | 'completed' | 'Completed' | 'Closed' | string;
  workSubmitted?: boolean;
  deliverableUrl?: string;
  submissionNotes?: string;
  submittedAt?: string;
  createdAt?: string;
  progress?: number;
  currentStage?: string;
  timeline?: TimelineItemData[];
  estimatedCompletion?: string;
  startedAt?: string;
  completedAt?: string;
  milestones?: Milestone[];
}

export interface WorkSubmission {
  id: string;
  contractId: string;
  projectId: string;
  clientId: string;
  freelancerId: string;
  workTitle: string;
  description: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  uploadedFiles?: string[];
  additionalNotes?: string;
  submittedAt: string;
  status: 'under_review' | 'approved' | 'revision_requested' | string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type?: string;
  link?: string;
  isRead?: boolean;
  createdAt?: string;
}

export interface Invoice {
  id: string;
  contractId: string;
  jobTitle: string;
  clientName: string;
  freelancerName: string;
  amount: number;
  platformFee: number;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  docType: 'Government ID' | 'Address Proof' | 'Tax Certificate' | 'Degree Certificate';
  docNumber: string;
  docUrl: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  notes?: string;
  submittedAt: string;
}

export interface DisputeItem {
  id: string;
  contractId: string;
  jobTitle: string;
  clientName: string;
  clientId: string;
  freelancerName: string;
  freelancerId: string;
  reason: string;
  clientClaim: string;
  freelancerResponse?: string;
  escrowAmount: number;
  status: 'Open' | 'Resolved (Client)' | 'Resolved (Freelancer)' | 'Resolved (Split)';
  resolutionNotes?: string;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  jobId: string;
  jobTitle: string;
  reviewerName: string;
  revieweeName: string;
  rating: number;
  comment: string;
  status: 'Visible' | 'Hidden' | 'Reported';
  createdAt: string;
}

export interface FraudAlertItem {
  id: string;
  type: 'Suspicious User' | 'Spam Job' | 'Duplicate Account' | 'Payment Failure';
  targetName: string;
  targetId: string;
  riskScore: 'High' | 'Medium' | 'Low';
  reason: string;
  status: 'Active' | 'Resolved' | 'Ignored';
  createdAt: string;
}

export interface PlatformSettings {
  platformName: string;
  logoUrl: string;
  commissionPercent: number;
  minWithdrawal: number;
  contactEmail: string;
  maintenanceMode: boolean;
  autoApproveJobs: boolean;
}
