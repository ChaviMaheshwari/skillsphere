import mongoose, { Schema } from 'mongoose';

// User Schema
export const UserSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: false, default: '' },
  role: { type: String, enum: ['client', 'freelancer', 'admin'], default: 'freelancer' },
  avatar: { type: String, default: '' },
  location: { type: String, default: 'Jaipur, Rajasthan' },
  rating: { type: Number, default: 5.0 },
  reviewsCount: { type: Number, default: 0 },
  title: { type: String, default: 'Full Stack Developer' },
  bio: { type: String, default: '' },
  skills: [{ type: String }],
  earnings: { type: Number, default: 0 },
  completedJobs: { type: Number, default: 0 },
  activeJobs: { type: Number, default: 0 },
  proposalsSent: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: true },
  portfolio: [{ type: Schema.Types.Mixed }],
  companyName: { type: String, default: '' },
  companyRole: { type: String, default: '' },
  industry: { type: String, default: '' },
  companySize: { type: String, default: '' },
  website: { type: String, default: '' },
  phone: { type: String, default: '' },
  about: { type: String, default: '' },
  savedFreelancersCount: { type: Number, default: 0 },
  jobsPosted: { type: Number, default: 0 },
  activeProjects: { type: Number, default: 0 },
  completedProjects: { type: Number, default: 0 },
  hourlyRate: { type: Number, default: 0 },
  status: { type: String, enum: ['Active', 'Suspended'], default: 'Active' },
  settings: { type: Schema.Types.Mixed, default: {} },
  registeredAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

// Job Schema
export const JobSchema = new Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  clientName: { type: String, required: true },
  clientId: { type: String, required: true },
  clientAvatar: { type: String, default: '' },
  category: { type: String, required: true },
  description: { type: String, required: true },
  budgetMin: { type: Number, required: true },
  budgetMax: { type: Number, required: true },
  location: { type: String, default: 'Jaipur, Rajasthan' },
  coordinates: {
    lat: { type: Number, default: 26.9124 },
    lng: { type: Number, default: 75.7873 },
  },
  distanceKm: { type: Number },
  skills: [{ type: String }],
  proposalsCount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['Open', 'Active', 'In Progress', 'Completed', 'Closed', 'Pending Approval', 'Rejected'],
    default: 'Open',
  },
  aiMatchScore: { type: Number, default: 90 },
  isSpamFlagged: { type: Boolean, default: false },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

JobSchema.index({ clientId: 1 });
JobSchema.index({ category: 1, status: 1 });

// Proposal Schema
export const ProposalSchema = new Schema({
  id: { type: String, required: true, unique: true },
  jobId: { type: String, required: true },
  freelancerId: { type: String, required: true },
  freelancerName: { type: String, required: true },
  freelancerAvatar: { type: String, default: '' },
  freelancerTitle: { type: String, default: 'Developer' },
  freelancerRating: { type: Number, default: 5.0 },
  freelancerReviewsCount: { type: Number, default: 10 },
  coverLetter: { type: String, required: true },
  proposedAmount: { type: Number, required: true },
  estimatedDays: { type: Number, default: 7 },
  status: { type: String, enum: ['Pending', 'Shortlisted', 'Accepted', 'Rejected'], default: 'Pending' },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

ProposalSchema.index({ jobId: 1 });
ProposalSchema.index({ freelancerId: 1 });

// Message Schema
export const MessageSchema = new Schema({
  id: { type: String, required: true, unique: true },
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  senderAvatar: { type: String, default: '' },
  recipientId: { type: String, required: true },
  recipientName: { type: String, required: true },
  text: { type: String, default: '' },
  timestamp: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  jobId: { type: String, default: '' },
  attachmentUrl: { type: String, default: '' },
  attachmentName: { type: String, default: '' },
  attachmentType: { type: String, default: '' },
}, { timestamps: true });

MessageSchema.index({ senderId: 1, recipientId: 1 });

// Call History Schema
export const CallHistorySchema = new Schema({
  id: { type: String, required: true, unique: true },
  callerId: { type: String, required: true },
  callerName: { type: String, required: true },
  receiverId: { type: String, required: true },
  receiverName: { type: String, required: true },
  callType: { type: String, enum: ['voice', 'video'], required: true },
  durationSeconds: { type: Number, default: 0 },
  status: { type: String, enum: ['accepted', 'rejected', 'missed'], default: 'accepted' },
  jobId: { type: String, default: '' },
}, { timestamps: true });

CallHistorySchema.index({ callerId: 1, receiverId: 1 });

const PAYMENT_STATUS_ENUM: string[] = ['Escrow Held', 'Released', 'Refunded'];

// Payment Schema
export const PaymentSchema = new Schema({
  id: { type: String, required: true, unique: true },
  jobId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  clientName: { type: String, required: true },
  freelancerName: { type: String, required: true },
  amount: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: PAYMENT_STATUS_ENUM, default: 'Escrow Held' },
  method: { type: String, default: 'Razorpay' },
  paymentId: { type: String, required: true },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

PaymentSchema.index({ jobId: 1 });

// Contract Schema
export const ContractSchema = new Schema({
  id: { type: String, required: true, unique: true },
  jobId: { type: String, required: true },
  proposalId: { type: String, required: true },
  clientId: { type: String, required: true },
  clientName: { type: String, default: '' },
  clientAvatar: { type: String, default: '' },
  freelancerId: { type: String, required: true },
  freelancerName: { type: String, default: '' },
  freelancerAvatar: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, required: true },
  budget: { type: Schema.Types.Mixed, required: true },
  skills: [{ type: String }],
  location: { type: String, default: 'Noida' },
  paymentStatus: { type: String, default: 'Held in Escrow' },
  projectStatus: { type: String, default: 'Active' },
  workSubmitted: { type: Boolean, default: false },
  deliverableUrl: { type: String, default: '' },
  submissionNotes: { type: String, default: '' },
  submittedAt: { type: String, default: '' },
  progress: { type: Number, default: 20 },
  currentStage: { type: String, default: 'Work Started' },
  timeline: [{ type: Schema.Types.Mixed }],
  estimatedCompletion: { type: String, default: '' },
  startedAt: { type: String, default: '' },
  completedAt: { type: String, default: '' },
  milestones: [{ type: Schema.Types.Mixed }],
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

ContractSchema.index({ clientId: 1 });
ContractSchema.index({ freelancerId: 1 });
ContractSchema.index({ jobId: 1 });

// Submission Schema (Work Submission)
export const SubmissionSchema = new Schema({
  id: { type: String, required: true, unique: true },
  contractId: { type: String, required: true },
  projectId: { type: String, default: '' },
  clientId: { type: String, required: true },
  freelancerId: { type: String, required: true },
  workTitle: { type: String, required: true },
  description: { type: String, default: '' },
  githubUrl: { type: String, default: '' },
  liveDemoUrl: { type: String, default: '' },
  uploadedFiles: [{ type: String }],
  additionalNotes: { type: String, default: '' },
  submittedAt: { type: String, required: true },
  status: { type: String, default: 'under_review' },
}, { timestamps: true });

SubmissionSchema.index({ contractId: 1 });

// Notification Schema
export const NotificationSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: 'submission' },
  link: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

NotificationSchema.index({ userId: 1 });

// Invoice Schema
export const InvoiceSchema = new Schema({
  id: { type: String, required: true, unique: true },
  contractId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  clientName: { type: String, required: true },
  freelancerName: { type: String, required: true },
  amount: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, default: 'Paid' },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

InvoiceSchema.index({ contractId: 1 });

// Verification Request Schema (Admin)
export const VerificationRequestSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  userEmail: { type: String, required: true },
  userRole: { type: String, enum: ['client', 'freelancer', 'admin'], default: 'freelancer' },
  docType: {
    type: String,
    enum: ['Government ID', 'Address Proof', 'Tax Certificate', 'Degree Certificate'],
    required: true,
  },
  docNumber: { type: String, required: true },
  docUrl: { type: String, default: '' },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  notes: { type: String, default: '' },
  submittedAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

VerificationRequestSchema.index({ userId: 1 });

// Dispute Schema (Admin)
export const DisputeSchema = new Schema({
  id: { type: String, required: true, unique: true },
  contractId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  clientName: { type: String, required: true },
  clientId: { type: String, required: true },
  freelancerName: { type: String, required: true },
  freelancerId: { type: String, required: true },
  reason: { type: String, required: true },
  clientClaim: { type: String, required: true },
  freelancerResponse: { type: String, default: '' },
  escrowAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Open', 'Resolved (Client)', 'Resolved (Freelancer)', 'Resolved (Split)'],
    default: 'Open',
  },
  resolutionNotes: { type: String, default: '' },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

DisputeSchema.index({ contractId: 1 });

// Review Schema
export const ReviewSchema = new Schema({
  id: { type: String, required: true, unique: true },
  jobId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  reviewerName: { type: String, required: true },
  revieweeName: { type: String, required: true },
  rating: { type: Number, required: true },
  comment: { type: String, default: '' },
  status: { type: String, enum: ['Visible', 'Hidden', 'Reported'], default: 'Visible' },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

ReviewSchema.index({ jobId: 1 });

// Fraud Alert Schema (Admin)
export const FraudAlertSchema = new Schema({
  id: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ['Suspicious User', 'Spam Job', 'Duplicate Account', 'Payment Failure'],
    required: true,
  },
  targetName: { type: String, required: true },
  targetId: { type: String, required: true },
  riskScore: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
  reason: { type: String, required: true },
  status: { type: String, enum: ['Active', 'Resolved', 'Ignored'], default: 'Active' },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: { createdAt: false, updatedAt: true } });

// Withdrawal Request Schema (Admin / Wallet)
export const WithdrawalRequestSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  userEmail: { type: String, required: true },
  amount: { type: Number, required: true },
  payoutMethod: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Completed', 'Rejected'], default: 'Pending' },
  requestedAt: { type: String, default: () => new Date().toISOString() },
}, { timestamps: true });

WithdrawalRequestSchema.index({ userId: 1 });

// Platform Settings Schema (Admin singleton)
export const PlatformSettingsSchema = new Schema({
  id: { type: String, required: true, unique: true, default: 'default' },
  platformName: { type: String, default: 'SkillSphere Marketplace' },
  logoUrl: { type: String, default: '' },
  commissionPercent: { type: Number, default: 10 },
  minWithdrawal: { type: Number, default: 1000 },
  contactEmail: { type: String, default: 'admin@skillsphere.com' },
  maintenanceMode: { type: Boolean, default: false },
  autoApproveJobs: { type: Boolean, default: false },
}, { timestamps: true });

// Admin Overview Stats Schema (singleton)
export const AdminStatsSchema = new Schema({
  id: { type: String, required: true, unique: true, default: 'default' },
  totalUsers: { type: Number, default: 0 },
  totalJobs: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  totalDisputes: { type: Number, default: 0 },
  monthlyRevenue: [{
    month: { type: String },
    revenue: { type: Number },
    jobs: { type: Number },
  }],
  recentActivities: [{
    id: { type: String },
    user: { type: String },
    action: { type: String },
    time: { type: String },
  }],
}, { timestamps: true });

// Portfolio Item Schema
export const PortfolioItemSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  category: { type: String, default: '' },
  link: { type: String, default: '' },
  tags: [{ type: String }],
}, { timestamps: true });

PortfolioItemSchema.index({ userId: 1 });

// Chat Contact Schema
export const ChatContactSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, default: '' },
  name: { type: String, required: true },
  avatar: { type: String, default: '' },
  status: { type: String, enum: ['Online', 'Offline'], default: 'Online' },
  lastMessage: { type: String, default: '' },
  lastMessageTime: { type: String, default: '' },
  unreadCount: { type: Number, default: 0 },
  jobId: { type: String, default: '' },
  jobTitle: { type: String, default: '' },
  role: { type: String, default: '' },
  clientId: { type: String, default: '' },
  freelancerId: { type: String, default: '' },
}, { timestamps: true });

function defineModel<TSchema extends Schema>(name: string, schema: TSchema) {
  type DocType = mongoose.InferSchemaType<TSchema>;
  return (
    (mongoose.models[name] as mongoose.Model<DocType> | undefined) ??
    mongoose.model<DocType>(name, schema)
  );
}

export const UserModel = defineModel('User', UserSchema);
export const JobModel = defineModel('Job', JobSchema);
export const ProposalModel = defineModel('Proposal', ProposalSchema);
export const MessageModel = defineModel('Message', MessageSchema);
export const CallHistoryModel = defineModel('CallHistory', CallHistorySchema);
export const PaymentModel = defineModel('Payment', PaymentSchema);
export const ContractModel = defineModel('Contract', ContractSchema);
export const SubmissionModel = defineModel('Submission', SubmissionSchema);
export const NotificationModel = defineModel('Notification', NotificationSchema);
export const InvoiceModel = defineModel('Invoice', InvoiceSchema);
export const VerificationRequestModel = defineModel('VerificationRequest', VerificationRequestSchema);
export const DisputeModel = defineModel('Dispute', DisputeSchema);
export const ReviewModel = defineModel('Review', ReviewSchema);
export const FraudAlertModel = defineModel('FraudAlert', FraudAlertSchema);
export const WithdrawalRequestModel = defineModel('WithdrawalRequest', WithdrawalRequestSchema);
export const PlatformSettingsModel = defineModel('PlatformSettings', PlatformSettingsSchema);
export const AdminStatsModel = defineModel('AdminStats', AdminStatsSchema);
export const PortfolioItemModel = defineModel('PortfolioItem', PortfolioItemSchema);
export const ChatContactModel = defineModel('ChatContact', ChatContactSchema);
