import { User, Job, Proposal, Message, ChatContact, PaymentTransaction, AdminOverviewStats, Contract, WorkSubmission, NotificationItem, Invoice } from '../types';

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function fetchCurrentUser(): Promise<User | null> {
  try {
    const token = localStorage.getItem('skillsphere_token');
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: token ? `Bearer ${token}` : '' },
    });
    const data = await res.json();
    return data.user || null;
  } catch (err) {
    console.error('fetchCurrentUser error:', err);
    return null;
  }
}

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('skillsphere_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function loginApi(email: string, password?: string, role?: string): Promise<{ user: User; token: string }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Login failed');
  }
  if (data.token) {
    localStorage.setItem('skillsphere_token', data.token);
  }
  return data;
}

export async function registerApi(formData: any): Promise<{ user: User; token: string }> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Registration failed');
  }
  if (data.token) {
    localStorage.setItem('skillsphere_token', data.token);
  }
  return data;
}

export async function googleAuthApi(payload: { credential?: string; email?: string; name?: string; avatar?: string; role?: string }): Promise<{ user: User; token: string }> {
  const res = await fetch(`${API_BASE}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Google authentication failed');
  }
  if (data.token) {
    localStorage.setItem('skillsphere_token', data.token);
  }
  return data;
}

export async function updateProfileApi(profileData: Partial<User>): Promise<{ user: User }> {
  const res = await fetch(`${API_BASE}/auth/profile`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(profileData),
  });
  const data = await res.json();
  return data;
}

export async function fetchJobs(params?: { category?: string; search?: string; location?: string; status?: string }): Promise<Job[]> {
  try {
    const url = new URL(`${API_BASE}/jobs`);
    if (params?.category) url.searchParams.append('category', params.category);
    if (params?.search) url.searchParams.append('search', params.search);
    if (params?.location) url.searchParams.append('location', params.location);
    if (params?.status) url.searchParams.append('status', params.status);

    const res = await fetch(url.toString());
    const data = await res.json();
    return data.jobs || [];
  } catch (err) {
    console.error('fetchJobs error:', err);
    return [];
  }
}

export async function fetchAIRecommendedJobs(freelancerId: string): Promise<Job[]> {
  try {
    const res = await fetch(`${API_BASE}/jobs/recommendations?freelancerId=${freelancerId}`);
    const data = await res.json();
    return data.jobs || [];
  } catch (err) {
    console.error('fetchAIRecommendedJobs error:', err);
    return [];
  }
}

export async function createJobApi(jobData: any): Promise<Job> {
  const res = await fetch(`${API_BASE}/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(jobData),
  });
  const data = await res.json();
  return data.job;
}

export async function fetchProposalsByJob(jobId: string): Promise<Proposal[]> {
  try {
    const res = await fetch(`${API_BASE}/proposals/job/${jobId}`);
    const data = await res.json();
    return data.proposals || [];
  } catch (err) {
    console.error('fetchProposalsByJob error:', err);
    return [];
  }
}

export async function submitProposalApi(proposalData: any): Promise<Proposal> {
  const res = await fetch(`${API_BASE}/proposals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(proposalData),
  });
  const data = await res.json();
  return data.proposal;
}

export async function updateProposalStatusApi(
  id: string,
  status: string
): Promise<{ proposal: Proposal; contract?: Contract }> {
  const res = await fetch(`${API_BASE}/proposals/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  return { proposal: data.proposal, contract: data.contract };
}

export async function updateProposalDetailsApi(id: string, proposalData: any): Promise<Proposal> {
  const res = await fetch(`${API_BASE}/proposals/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(proposalData),
  });
  const data = await res.json();
  return data.proposal;
}

export async function withdrawProposalApi(id: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/proposals/${id}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  return data.success;
}

export async function fetchContacts(userId?: string, role?: string): Promise<ChatContact[]> {
  try {
    // userId/role are kept as optional params for backwards compat but the server
    // now extracts the authenticated user from the JWT token — no query params needed.
    const res = await fetch(`${API_BASE}/chat/contacts`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    return data.contacts || [];
  } catch (err) {
    console.error('fetchContacts error:', err);
    return [];
  }
}

export async function fetchMessagesByContact(contactId: string, currentUserId?: string): Promise<Message[]> {
  try {
    const params = new URLSearchParams();
    // Pass the currentUserId as jobId-scoping hint; server uses JWT for auth.
    if (currentUserId) params.append('userId', currentUserId);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/chat/messages/${contactId}${query}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    return data.messages || [];
  } catch (err) {
    console.error('fetchMessagesByContact error:', err);
    return [];
  }
}

export async function sendMessageApi(messageData: any): Promise<Message> {
  const res = await fetch(`${API_BASE}/chat/messages`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(messageData),
  });
  const data = await res.json();
  return data.message;
}

export async function createRazorpayOrderApi(payload: any) {
  const res = await fetch(`${API_BASE}/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return await res.json();
}

export async function verifyAndHoldEscrowApi(payload: any): Promise<{ success: boolean; transaction: PaymentTransaction; message: string }> {
  const res = await fetch(`${API_BASE}/payments/verify-escrow`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return await res.json();
}

async function safeJson(res: Response): Promise<any> {
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    try {
      return JSON.parse(text);
    } catch {
      return { success: false, message: `HTTP Error ${res.status}` };
    }
  }
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await res.json();
  }
  const text = await res.text().catch(() => '');
  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: 'Invalid JSON' };
  }
}

export async function fetchPublicFreelancersApi(): Promise<User[]> {
  try {
    const res = await fetch(`${API_BASE}/auth/freelancers`);
    const data = await safeJson(res);
    return data.freelancers || [];
  } catch (err) {
    console.error('fetchPublicFreelancersApi error:', err);
    return [];
  }
}

export async function fetchUserById(id: string): Promise<User | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/users/${id}`);
    const data = await safeJson(res);
    return data.user || null;
  } catch (err) {
    console.error('fetchUserById error:', err);
    return null;
  }
}

export async function fetchAdminStats(): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/admin/stats`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.stats || {
      totalUsers: 0,
      totalJobs: 0,
      totalRevenue: 0,
      totalDisputes: 0,
      monthlyRevenue: [],
      recentActivities: [],
    };
  } catch (err) {
    console.error('fetchAdminStats error:', err);
    return {
      totalUsers: 0,
      totalJobs: 0,
      totalRevenue: 0,
      totalDisputes: 0,
      monthlyRevenue: [],
      recentActivities: [],
    };
  }
}

export async function fetchAdminUsers(): Promise<User[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/users`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.users || [];
  } catch (err) {
    console.error('fetchAdminUsers error:', err);
    return [];
  }
}

export async function updateAdminUserApi(id: string, updates: Partial<User>): Promise<User | null> {
  try {
    const res = await fetch(`${API_BASE}/admin/users/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await safeJson(res);
    return data.user || null;
  } catch (err) {
    console.error('updateAdminUserApi error:', err);
    return null;
  }
}

export async function toggleUserStatusApi(id: string): Promise<User | null> {
  try {
    const res = await fetch(`${API_BASE}/admin/users/${id}/toggle-status`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await safeJson(res);
    return data.user || null;
  } catch (err) {
    console.error('toggleUserStatusApi error:', err);
    return null;
  }
}

export async function deleteAdminUserApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/users/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('deleteAdminUserApi error:', err);
    return false;
  }
}

export async function fetchAdminVerificationsApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/verifications`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.requests || [];
  } catch (err) {
    console.error('fetchAdminVerificationsApi error:', err);
    return [];
  }
}

export async function approveVerificationApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/verifications/${id}/approve`, { method: 'POST', headers: getAuthHeaders() });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('approveVerificationApi error:', err);
    return false;
  }
}

export async function rejectVerificationApi(id: string, notes?: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/verifications/${id}/reject`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ notes }),
    });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('rejectVerificationApi error:', err);
    return false;
  }
}

export async function fetchAdminJobs(): Promise<Job[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/jobs`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.jobs || [];
  } catch (err) {
    console.error('fetchAdminJobs error:', err);
    return [];
  }
}

export async function updateJobApprovalStatusApi(id: string, status: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/jobs/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('updateJobApprovalStatusApi error:', err);
    return false;
  }
}

export async function fetchAdminPaymentsApi(): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/admin/payments`, { headers: getAuthHeaders() });
    return await safeJson(res);
  } catch (err) {
    console.error('fetchAdminPaymentsApi error:', err);
    return { payments: [], invoices: [], withdrawalRequests: [] };
  }
}

export async function processRefundApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/payments/${id}/refund`, { method: 'POST', headers: getAuthHeaders() });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('processRefundApi error:', err);
    return false;
  }
}

export async function processWithdrawalApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/withdrawals/${id}/approve`, { method: 'POST', headers: getAuthHeaders() });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('processWithdrawalApi error:', err);
    return false;
  }
}

export async function fetchAdminFraudAlertsApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/fraud-alerts`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.alerts || [];
  } catch (err) {
    console.error('fetchAdminFraudAlertsApi error:', err);
    return [];
  }
}

export async function resolveFraudAlertApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/fraud-alerts/${id}/resolve`, { method: 'POST', headers: getAuthHeaders() });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('resolveFraudAlertApi error:', err);
    return false;
  }
}

export async function fetchAdminAnalyticsApi(): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/admin/analytics`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.analytics || {};
  } catch (err) {
    console.error('fetchAdminAnalyticsApi error:', err);
    return {};
  }
}

export async function fetchAdminReviewsApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/reviews`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.reviews || [];
  } catch (err) {
    console.error('fetchAdminReviewsApi error:', err);
    return [];
  }
}

export async function updateReviewStatusApi(id: string, status: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/reviews/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('updateReviewStatusApi error:', err);
    return false;
  }
}

export async function deleteAdminReviewApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/reviews/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('deleteAdminReviewApi error:', err);
    return false;
  }
}

export async function fetchAdminDisputesApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/disputes`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.disputes || [];
  } catch (err) {
    console.error('fetchAdminDisputesApi error:', err);
    return [];
  }
}

export async function resolveDisputeApi(id: string, outcome: string, notes?: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/disputes/${id}/resolve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ outcome, notes }),
    });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('resolveDisputeApi error:', err);
    return false;
  }
}

export async function fetchAdminReportsApi(type: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/admin/reports?type=${type}`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.data || [];
  } catch (err) {
    console.error('fetchAdminReportsApi error:', err);
    return [];
  }
}

export async function fetchAdminNotificationsApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/admin/notifications`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.notifications || [];
  } catch (err) {
    console.error('fetchAdminNotificationsApi error:', err);
    return [];
  }
}

export async function fetchAdminSettingsApi(): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/admin/settings`, { headers: getAuthHeaders() });
    const data = await safeJson(res);
    return data.settings || {};
  } catch (err) {
    console.error('fetchAdminSettingsApi error:', err);
    return {};
  }
}

export async function updateAdminSettingsApi(payload: any): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await safeJson(res);
    return !!data.success;
  } catch (err) {
    console.error('updateAdminSettingsApi error:', err);
    return false;
  }
}


export async function fetchContractByIdApi(id: string): Promise<Contract | null> {
  try {
    const res = await fetch(`${API_BASE}/contracts/${id}`);
    const data = await res.json();
    if (data.success) {
      return data.contract;
    }
    return null;
  } catch (err) {
    console.error('fetchContractByIdApi error:', err);
    return null;
  }
}

export async function fetchContractsApi(params?: {
  userId?: string;
  jobId?: string;
  proposalId?: string;
  role?: string;
}): Promise<Contract[]> {
  try {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    const res = await fetch(`${API_BASE}/contracts?${query}`);
    const data = await res.json();
    if (data.success) {
      return data.contracts || [];
    }
    return [];
  } catch (err) {
    console.error('fetchContractsApi error:', err);
    return [];
  }
}

export async function createContractApi(payload: Partial<Contract>): Promise<Contract | null> {
  try {
    const res = await fetch(`${API_BASE}/contracts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.success) {
      return data.contract;
    }
    return null;
  } catch (err) {
    console.error('createContractApi error:', err);
    return null;
  }
}

export async function updateContractApi(
  id: string,
  payload: Partial<Contract>
): Promise<Contract | null> {
  try {
    const res = await fetch(`${API_BASE}/contracts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.success) {
      return data.contract;
    }
    return null;
  } catch (err) {
    console.error('updateContractApi error:', err);
    return null;
  }
}

export async function fetchContractProgressApi(id: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/contracts/${id}/progress`, {
      headers: getAuthHeaders(),
    });
    return await res.json();
  } catch (err) {
    console.error('fetchContractProgressApi error:', err);
    return { success: false };
  }
}

export async function updateContractProgressApi(id: string, payload: any): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/contracts/${id}/progress`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error('updateContractProgressApi error:', err);
    return { success: false };
  }
}

export async function updateContractStageApi(
  id: string,
  stageName: string,
  notes?: string,
  updatedBy?: string
): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/contracts/${id}/stage`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ stageName, notes, updatedBy }),
    });
    return await res.json();
  } catch (err) {
    console.error('updateContractStageApi error:', err);
    return { success: false };
  }
}

export async function fetchContractTimelineApi(id: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/contracts/${id}/timeline`, {
      headers: getAuthHeaders(),
    });
    return await res.json();
  } catch (err) {
    console.error('fetchContractTimelineApi error:', err);
    return { success: false };
  }
}

export async function submitWorkApi(payload: Partial<WorkSubmission>): Promise<{
  submission: WorkSubmission;
  contract: Contract;
}> {
  const res = await fetch(`${API_BASE}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to submit work');
  }
  return { submission: data.submission, contract: data.contract };
}

export async function fetchSubmissionsApi(params?: {
  contractId?: string;
  clientId?: string;
  freelancerId?: string;
}): Promise<WorkSubmission[]> {
  try {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    const res = await fetch(`${API_BASE}/submissions?${query}`);
    const data = await res.json();
    return data.submissions || [];
  } catch (err) {
    console.error('fetchSubmissionsApi error:', err);
    return [];
  }
}

export async function approveWorkApi(id: string): Promise<{
  contract: Contract;
  submission?: WorkSubmission;
  invoice?: Invoice;
  transaction?: PaymentTransaction;
}> {
  const res = await fetch(`${API_BASE}/submissions/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to approve work');
  }
  return data;
}

export async function requestRevisionApi(
  id: string,
  notes: string
): Promise<{ contract: Contract; submission?: WorkSubmission }> {
  const res = await fetch(`${API_BASE}/submissions/${id}/revision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to request revision');
  }
  return data;
}

export async function fetchContractMilestonesApi(contractId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/milestones/contracts/${contractId}/milestones`, {
      headers: getAuthHeaders(),
    });
    return await res.json();
  } catch (err) {
    console.error('fetchContractMilestonesApi error:', err);
    return { success: false, milestones: [] };
  }
}

export async function fetchMilestoneByIdApi(milestoneId: string, contractId?: string): Promise<any> {
  try {
    const query = contractId ? `?contractId=${contractId}` : '';
    const res = await fetch(`${API_BASE}/milestones/${milestoneId}${query}`, {
      headers: getAuthHeaders(),
    });
    return await res.json();
  } catch (err) {
    console.error('fetchMilestoneByIdApi error:', err);
    return { success: false };
  }
}

export async function submitMilestoneApi(milestoneId: string, payload: {
  contractId: string;
  title?: string;
  description?: string;
  githubUrl?: string;
  demoUrl?: string;
  uploadedFiles?: string[];
  additionalNotes?: string;
  notes?: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/milestones/${milestoneId}/submit`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to submit milestone');
  }
  return data;
}

export async function approveMilestoneApi(milestoneId: string, contractId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/milestones/${milestoneId}/approve`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ contractId }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to approve milestone');
  }
  return data;
}

export async function requestMilestoneRevisionApi(
  milestoneId: string,
  contractId: string,
  revisionReason: string
): Promise<any> {
  const res = await fetch(`${API_BASE}/milestones/${milestoneId}/request-revision`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ contractId, revisionReason, notes: revisionReason }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to request milestone revision');
  }
  return data;
}

export async function releaseMilestonePaymentApi(milestoneId: string, contractId: string): Promise<any> {
  return approveMilestoneApi(milestoneId, contractId);
}

export async function updateContractMilestonesApi(contractId: string, milestones: any[]): Promise<any> {
  const res = await fetch(`${API_BASE}/milestones/contracts/${contractId}/milestones`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ milestones }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to update contract milestones');
  }
  return data;
}

export async function generateContractMilestonesApi(payload: {
  contractId: string;
  jobTitle?: string;
  jobDescription?: string;
  jobCategory?: string;
  skills?: string[];
  budget?: number;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/milestones/generate`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to generate milestones');
  }
  return data;
}

export async function changePasswordApi(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/password`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to change password');
  }
  return data;
}

export async function updateUserSettingsApi(settingsData: any): Promise<{ success: boolean; message: string; user?: any }> {
  const res = await fetch(`${API_BASE}/auth/settings`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(settingsData),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to save settings');
  }
  return data;
}

export async function deactivateAccountApi(): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/auth/account`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to deactivate account');
  }
  return data;
}

export async function fetchNotificationsApi(userId: string): Promise<NotificationItem[]> {
  try {
    const res = await fetch(`${API_BASE}/notifications?userId=${userId}`);
    const data = await res.json();
    return data.notifications || [];
  } catch (err) {
    console.error('fetchNotificationsApi error:', err);
    return [];
  }
}
