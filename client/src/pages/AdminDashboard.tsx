import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  DollarSign,
  AlertCircle,
  FileSpreadsheet,
  Settings,
  ShieldAlert,
  UserCheck,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Edit,
  Search,
  Download,
  FileText,
  RefreshCw,
  Bell,
  ShieldCheck,
  BarChart3,
  Filter,
  Lock,
  Unlock,
  Check,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminStats,
  fetchAdminUsers,
  fetchAdminJobs,
  updateAdminUserApi,
  toggleUserStatusApi,
  deleteAdminUserApi,
  fetchAdminVerificationsApi,
  approveVerificationApi,
  rejectVerificationApi,
  updateJobApprovalStatusApi,
  fetchAdminPaymentsApi,
  processRefundApi,
  processWithdrawalApi,
  fetchAdminFraudAlertsApi,
  resolveFraudAlertApi,
  fetchAdminAnalyticsApi,
  fetchAdminReviewsApi,
  updateReviewStatusApi,
  deleteAdminReviewApi,
  fetchAdminDisputesApi,
  resolveDisputeApi,
  fetchAdminReportsApi,
  fetchAdminNotificationsApi,
  fetchAdminSettingsApi,
  updateAdminSettingsApi,
} from '../services/api';
import { User, Job, VerificationRequest, DisputeItem, ReviewItem, FraudAlertItem, PlatformSettings } from '../types';

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Stats & Data
  const [stats, setStats] = useState<any>({
    totalUsers: 0,
    totalClients: 0,
    totalFreelancers: 0,
    totalJobs: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalRevenue: 0,
    escrowBalance: 0,
    pendingWithdrawals: 0,
    pendingVerifications: 0,
    totalDisputes: 0,
    recentActivities: [],
  });

  const [usersList, setUsersList] = useState<User[]>([]);
  const [jobsList, setJobsList] = useState<Job[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [paymentsData, setPaymentsData] = useState<any>({ payments: [], invoices: [], withdrawalRequests: [] });
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlertItem[]>([]);
  const [analytics, setAnalytics] = useState<any>({});
  const [reviewsList, setReviewsList] = useState<ReviewItem[]>([]);
  const [disputesList, setDisputesList] = useState<DisputeItem[]>([]);
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({
    platformName: 'SkillSphere Marketplace',
    logoUrl: '',
    commissionPercent: 10,
    minWithdrawal: 1000,
    contactEmail: 'admin@skillsphere.com',
    maintenanceMode: false,
    autoApproveJobs: false,
  });

  // Filter States
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [jobStatusFilter, setJobStatusFilter] = useState('All');
  const [reportType, setReportType] = useState('revenue');
  const [reportData, setReportData] = useState<any[]>([]);

  // Modals
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<VerificationRequest | null>(null);
  const [selectedDispute, setSelectedDispute] = useState<DisputeItem | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState('');
  const [disputeNotes, setDisputeNotes] = useState('');

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [
        statsRes,
        usersRes,
        jobsRes,
        verifRes,
        paymentsRes,
        fraudRes,
        analyticsRes,
        reviewsRes,
        disputesRes,
        notifRes,
        settingsRes,
      ] = await Promise.all([
        fetchAdminStats(),
        fetchAdminUsers(),
        fetchAdminJobs(),
        fetchAdminVerificationsApi(),
        fetchAdminPaymentsApi(),
        fetchAdminFraudAlertsApi(),
        fetchAdminAnalyticsApi(),
        fetchAdminReviewsApi(),
        fetchAdminDisputesApi(),
        fetchAdminNotificationsApi(),
        fetchAdminSettingsApi(),
      ]);

      if (statsRes) setStats(statsRes);
      if (usersRes) setUsersList(usersRes);
      if (jobsRes) setJobsList(jobsRes);
      if (verifRes) setVerifications(verifRes);
      if (paymentsRes) setPaymentsData(paymentsRes);
      if (fraudRes) setFraudAlerts(fraudRes);
      if (analyticsRes) setAnalytics(analyticsRes);
      if (reviewsRes) setReviewsList(reviewsRes);
      if (disputesRes) setDisputesList(disputesRes);
      if (notifRes) setNotificationsList(notifRes);
      if (settingsRes && settingsRes.platformName) setSettings(settingsRes);
    } catch (err) {
      console.error('Error fetching admin dashboard data:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Helper: Export to CSV (Excel)
  const exportToExcelCSV = (filename: string, data: any[]) => {
    if (!data || data.length === 0) {
      showToast('No data available to export', 'error');
      return;
    }
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map((obj) =>
      Object.values(obj)
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filename}.csv successfully`);
  };

  // Helper: Trigger Print / Save as PDF
  const exportToPDF = () => {
    window.print();
  };

  // Load Reports data on selection
  useEffect(() => {
    if (activeTab === 'Reports') {
      fetchAdminReportsApi(reportType).then((res) => {
        setReportData(res || []);
      });
    }
  }, [activeTab, reportType]);

  const sidebarItems = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Users', icon: Users, badge: usersList.length },
    { name: 'Verification', icon: ShieldCheck, badge: verifications.filter((v) => v.status === 'Pending').length },
    { name: 'Job Approvals', icon: Briefcase, badge: jobsList.filter((j) => j.status === 'Pending Approval').length },
    { name: 'Payments & Escrow', icon: DollarSign },
    { name: 'Fraud Alerts', icon: ShieldAlert, badge: fraudAlerts.filter((f) => f.status === 'Active').length },
    { name: 'Analytics', icon: BarChart3 },
    { name: 'Reviews', icon: FileText },
    { name: 'Disputes', icon: AlertCircle, badge: disputesList.filter((d) => d.status === 'Open').length },
    { name: 'Reports', icon: FileSpreadsheet },
    { name: 'Notifications', icon: Bell, badge: notificationsList.length },
    { name: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white flex flex-col md:flex-row print:bg-white print:text-black">
      
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-xs font-bold border animate-bounce ${
            feedback.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border-emerald-700'
              : 'bg-rose-950 text-rose-200 border-rose-700'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#120e38] border-r border-purple-900/30 p-6 flex flex-col justify-between space-y-8 shrink-0 print:hidden">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-black text-white text-sm shadow-lg shadow-purple-600/30">
              SS
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-wider text-white block">ADMIN CONSOLE</span>
              <span className="text-[10px] text-purple-400 font-medium">{settings.platformName}</span>
            </div>
          </div>

          <nav className="space-y-1 text-xs font-semibold overflow-y-auto max-h-[calc(100vh-180px)] pr-1">
            {sidebarItems.map((item, idx) => {
              const Icon = item.icon;
              const isActive = activeTab === item.name;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveTab(item.name)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-all ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                      : 'text-gray-400 hover:text-white hover:bg-purple-950/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isActive ? 'bg-white text-purple-900' : 'bg-purple-900/60 text-purple-300 border border-purple-700/50'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-[#181345] border border-purple-900/30 text-center space-y-1">
            <div className="text-[10px] text-gray-400 font-semibold">Maintenance Mode</div>
            <div className="flex items-center justify-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  settings.maintenanceMode ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'
                }`}
              />
              <span className="text-xs font-bold text-white">
                {settings.maintenanceMode ? 'Active (Restricted)' : 'Operational'}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              onNavigate('auth-login');
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/40 text-xs font-bold transition-all"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </div>
      </aside>

      {/* Main Admin View Container */}
      <main className="flex-1 p-6 md:p-10 space-y-8 overflow-x-hidden">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-black text-white flex items-center gap-2">
              {activeTab}
            </h1>
            <p className="text-xs text-gray-400">
              Manage platform operations, user approvals, escrow transactions & platform safety.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadAllAdminData}
              className="p-2.5 rounded-xl bg-[#14103f] hover:bg-purple-900/50 border border-purple-800/40 text-purple-300 transition-all"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <span className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/40 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live System Connected
            </span>
          </div>
        </div>

        {/* ---------------- MODULE 1: DASHBOARD OVERVIEW ---------------- */}
        {activeTab === 'Overview' && (
          <div className="space-y-8">
            {/* 8 OVERVIEW METRIC CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-white">{stats.totalUsers}</div>
                <div className="text-xs text-gray-400 font-medium">Total Registered Users</div>
                <div className="text-[10px] text-purple-400">Clients: {stats.totalClients} | Freelancers: {stats.totalFreelancers}</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-purple-300">{stats.activeProjects}</div>
                <div className="text-xs text-gray-400 font-medium">Active Contracts</div>
                <div className="text-[10px] text-emerald-400">Completed: {stats.completedProjects}</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-emerald-400">₹{stats.totalRevenue.toLocaleString('en-IN')}</div>
                <div className="text-xs text-gray-400 font-medium">Platform Earnings (10%)</div>
                <div className="text-[10px] text-gray-400">Mock Escrow Fee</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-cyan-300">₹{stats.escrowBalance.toLocaleString('en-IN')}</div>
                <div className="text-xs text-gray-400 font-medium">Total Escrow Funds Held</div>
                <div className="text-[10px] text-cyan-400">Protected Client Escrow</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-amber-300">{stats.pendingVerifications}</div>
                <div className="text-xs text-gray-400 font-medium">Pending KYC Verifications</div>
                <div className="text-[10px] text-amber-400">Awaiting Document Approval</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-rose-300">{stats.pendingWithdrawals}</div>
                <div className="text-xs text-gray-400 font-medium">Pending Withdrawals</div>
                <div className="text-[10px] text-rose-400">Bank / UPI Payouts</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-indigo-300">{stats.totalDisputes}</div>
                <div className="text-xs text-gray-400 font-medium">Open Contract Disputes</div>
                <div className="text-[10px] text-indigo-400">Requires Admin Decision</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-rose-400">{fraudAlerts.filter((f) => f.status === 'Active').length}</div>
                <div className="text-xs text-gray-400 font-medium">Fraud / Spam Alerts</div>
                <div className="text-[10px] text-rose-400">Security System Flags</div>
              </div>
            </div>

            {/* RECENT ACTIVITIES & QUICK ACTIONS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-purple-400" /> Recent System Audit Activity Log
                </h3>
                <div className="divide-y divide-purple-900/30 text-xs">
                  {stats.recentActivities && stats.recentActivities.length > 0 ? (
                    stats.recentActivities.map((act: any) => (
                      <div key={act.id} className="py-3 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-purple-300">{act.user}</span>
                          <p className="text-gray-300">{act.action}</p>
                        </div>
                        <span className="text-[10px] text-gray-400">{act.time}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-400 py-4">No recent activity logged.</p>
                  )}
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Settings className="w-4 h-4 text-purple-400" /> Administrative Quick Actions
                </h3>
                <div className="space-y-2.5 text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('Verification')}
                    className="w-full py-2.5 px-3 rounded-xl bg-purple-900/40 hover:bg-purple-800/60 text-purple-200 border border-purple-700/40 text-left flex items-center justify-between transition-all"
                  >
                    <span>Approve Pending KYC Docs</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 text-[10px] font-bold">
                      {stats.pendingVerifications}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('Disputes')}
                    className="w-full py-2.5 px-3 rounded-xl bg-purple-900/40 hover:bg-purple-800/60 text-purple-200 border border-purple-700/40 text-left flex items-center justify-between transition-all"
                  >
                    <span>Resolve Client Disputes</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 text-[10px] font-bold">
                      {stats.totalDisputes}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('Reports')}
                    className="w-full py-2.5 px-3 rounded-xl bg-purple-900/40 hover:bg-purple-800/60 text-purple-200 border border-purple-700/40 text-left flex items-center justify-between transition-all"
                  >
                    <span>Export Financial CSV Report</span>
                    <Download className="w-3.5 h-3.5 text-purple-400" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 2: MANAGE USERS ---------------- */}
        {activeTab === 'Users' && (
          <div className="space-y-6">
            {/* Search & Filters */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[#14103f] border border-purple-900/40">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by name, email or skill..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold">
                <Filter className="w-4 h-4 text-purple-400" />
                <span>Role:</span>
                {['All', 'client', 'freelancer', 'admin'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setUserRoleFilter(r)}
                    className={`px-3 py-1.5 rounded-xl border capitalize transition-all ${
                      userRoleFilter === r
                        ? 'bg-purple-600 text-white border-purple-500'
                        : 'bg-purple-950/40 text-gray-400 border-purple-900/40 hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Users Table */}
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-gray-400 border-b border-purple-900/40">
                    <th className="pb-3 font-semibold">User</th>
                    <th className="pb-3 font-semibold">Email</th>
                    <th className="pb-3 font-semibold">Role</th>
                    <th className="pb-3 font-semibold">KYC Verified</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/30">
                  {usersList
                    .filter((u) => {
                      const matchesSearch =
                        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                        u.email.toLowerCase().includes(userSearch.toLowerCase());
                      const matchesRole = userRoleFilter === 'All' || u.role === userRoleFilter;
                      return matchesSearch && matchesRole;
                    })
                    .map((u) => (
                      <tr key={u.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-white flex items-center gap-2">
                          <img src={u.avatar} alt={u.name} className="w-7 h-7 rounded-full object-cover" />
                          <div>
                            <div>{u.name}</div>
                            <span className="text-[10px] text-gray-400">{u.location || 'Noida'}</span>
                          </div>
                        </td>
                        <td className="py-3 text-gray-300">{u.email}</td>
                        <td className="py-3 font-semibold capitalize text-purple-300">{u.role}</td>
                        <td className="py-3">
                          {u.isVerified ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-bold border border-emerald-800/40 flex items-center gap-1 w-max">
                              <ShieldCheck className="w-3 h-3" /> Verified
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-500">Unverified</span>
                          )}
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              u.status === 'Suspended'
                                ? 'bg-rose-950 text-rose-300 border-rose-800/40'
                                : 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                            }`}
                          >
                            {u.status || 'Active'}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <button
                            onClick={() => setEditingUser(u)}
                            className="p-1.5 rounded-lg bg-purple-900/50 hover:bg-purple-800 text-purple-200 border border-purple-700/40"
                            title="Edit User"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              const updated = await toggleUserStatusApi(u.id);
                              if (updated) {
                                setUsersList((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
                                showToast(`User ${u.name} status updated to ${updated.status}`);
                              }
                            }}
                            className={`p-1.5 rounded-lg border ${
                              u.status === 'Suspended'
                                ? 'bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border-emerald-800/40'
                                : 'bg-amber-950 hover:bg-amber-900 text-amber-300 border-amber-800/40'
                            }`}
                            title={u.status === 'Suspended' ? 'Activate User' : 'Suspend User'}
                          >
                            {u.status === 'Suspended' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(`Are you sure you want to permanently delete user ${u.name}?`)) {
                                const ok = await deleteAdminUserApi(u.id);
                                if (ok) {
                                  setUsersList((prev) => prev.filter((x) => x.id !== u.id));
                                  showToast(`Deleted user ${u.name}`);
                                }
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/40"
                            title="Delete User"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Edit User Modal */}
        {editingUser && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#14103f] border border-purple-900/60 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">Edit User: {editingUser.name}</h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-gray-400 block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editingUser.name}
                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Email</label>
                  <input
                    type="email"
                    value={editingUser.email}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Role</label>
                  <select
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  >
                    <option value="client">Client</option>
                    <option value="freelancer">Freelancer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-400 block mb-1">Location</label>
                  <input
                    type="text"
                    value={editingUser.location || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-xl bg-purple-950/60 text-gray-300 text-xs hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    const res = await updateAdminUserApi(editingUser.id, editingUser);
                    if (res) {
                      setUsersList((prev) => prev.map((u) => (u.id === res.id ? res : u)));
                      showToast('User profile updated successfully');
                      setEditingUser(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-500 shadow-lg"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 3: FREELANCER VERIFICATION ---------------- */}
        {activeTab === 'Verification' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-400" /> Verification Submissions ({verifications.length})
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-400 border-b border-purple-900/40">
                      <th className="pb-3 font-semibold">User</th>
                      <th className="pb-3 font-semibold">Document Type</th>
                      <th className="pb-3 font-semibold">Document No.</th>
                      <th className="pb-3 font-semibold">Submitted</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30">
                    {verifications.map((v) => (
                      <tr key={v.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-white">
                          {v.userName}
                          <span className="block text-[10px] text-gray-400">{v.userEmail}</span>
                        </td>
                        <td className="py-3 text-purple-300 font-medium">{v.docType}</td>
                        <td className="py-3 text-gray-300 font-mono">{v.docNumber}</td>
                        <td className="py-3 text-gray-400">{new Date(v.submittedAt).toLocaleDateString()}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              v.status === 'Approved'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                                : v.status === 'Rejected'
                                ? 'bg-rose-950 text-rose-300 border-rose-800/40'
                                : 'bg-amber-950 text-amber-300 border-amber-800/40'
                            }`}
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <button
                            onClick={() => setSelectedDoc(v)}
                            className="px-3 py-1.5 rounded-lg bg-purple-900/50 hover:bg-purple-800 text-purple-200 border border-purple-700/40 font-semibold"
                          >
                            View & Verify
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Verification Doc Modal */}
        {selectedDoc && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#14103f] border border-purple-900/60 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white flex items-center justify-between">
                <span>Verification Document: {selectedDoc.userName}</span>
                <span className="text-xs text-purple-300">{selectedDoc.docType}</span>
              </h3>

              <div className="rounded-2xl overflow-hidden border border-purple-900/40 bg-black/40 h-56 flex items-center justify-center">
                <img src={selectedDoc.docUrl} alt="Doc preview" className="max-h-full object-contain" />
              </div>

              <div className="text-xs space-y-1 text-gray-300">
                <p>
                  <strong className="text-white">Document Number:</strong> {selectedDoc.docNumber}
                </p>
                <p>
                  <strong className="text-white">Notes:</strong> {selectedDoc.notes || 'None'}
                </p>
              </div>

              {selectedDoc.status === 'Pending' && (
                <div className="space-y-3 pt-2">
                  <input
                    type="text"
                    placeholder="Rejection reason (if rejecting)..."
                    value={rejectionNotes}
                    onChange={(e) => setRejectionNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-xs text-white"
                  />
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={async () => {
                        const ok = await rejectVerificationApi(selectedDoc.id, rejectionNotes);
                        if (ok) {
                          setVerifications((prev) =>
                            prev.map((x) => (x.id === selectedDoc.id ? { ...x, status: 'Rejected' } : x))
                          );
                          showToast('Verification rejected', 'error');
                          setSelectedDoc(null);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-950 text-rose-300 border border-rose-800/40 text-xs font-bold hover:bg-rose-900"
                    >
                      Reject Verification
                    </button>
                    <button
                      onClick={async () => {
                        const ok = await approveVerificationApi(selectedDoc.id);
                        if (ok) {
                          setVerifications((prev) =>
                            prev.map((x) => (x.id === selectedDoc.id ? { ...x, status: 'Approved' } : x))
                          );
                          setUsersList((prev) =>
                            prev.map((u) => (u.id === selectedDoc.userId ? { ...u, isVerified: true } : u))
                          );
                          showToast('Verification approved! Granted Verified Badge.');
                          setSelectedDoc(null);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-lg"
                    >
                      Approve & Grant Badge
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="px-4 py-1.5 rounded-xl bg-purple-950/60 text-gray-300 text-xs hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 4: JOB APPROVAL SYSTEM ---------------- */}
        {activeTab === 'Job Approvals' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#14103f] border border-purple-900/40 text-xs font-semibold">
              <Filter className="w-4 h-4 text-purple-400" />
              <span>Status Filter:</span>
              {['All', 'Pending Approval', 'Active', 'Open', 'Rejected', 'Closed'].map((s) => (
                <button
                  key={s}
                  onClick={() => setJobStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-xl border transition-all ${
                    jobStatusFilter === s
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-purple-950/40 text-gray-400 border-purple-900/40 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-gray-400 border-b border-purple-900/40">
                    <th className="pb-3 font-semibold">Job Title</th>
                    <th className="pb-3 font-semibold">Client</th>
                    <th className="pb-3 font-semibold">Category</th>
                    <th className="pb-3 font-semibold">Budget</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold text-right">Admin Approval Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/30">
                  {jobsList
                    .filter((j) => jobStatusFilter === 'All' || j.status === jobStatusFilter)
                    .map((j) => (
                      <tr key={j.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-white max-w-xs truncate">{j.title}</td>
                        <td className="py-3 text-gray-300">{j.clientName}</td>
                        <td className="py-3 text-purple-300">{j.category}</td>
                        <td className="py-3 text-emerald-400 font-bold">
                          ₹{j.budgetMin} - ₹{j.budgetMax}
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              j.status === 'Active' || j.status === 'Open'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                                : j.status === 'Pending Approval'
                                ? 'bg-amber-950 text-amber-300 border-amber-800/40'
                                : 'bg-rose-950 text-rose-300 border-rose-800/40'
                            }`}
                          >
                            {j.status}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <button
                            onClick={async () => {
                              const ok = await updateJobApprovalStatusApi(j.id, 'Active');
                              if (ok) {
                                setJobsList((prev) =>
                                  prev.map((x) => (x.id === j.id ? { ...x, status: 'Active' } : x))
                                );
                                showToast(`Job "${j.title}" Approved`);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/40 font-bold"
                          >
                            Approve
                          </button>
                          <button
                            onClick={async () => {
                              const ok = await updateJobApprovalStatusApi(j.id, 'Rejected');
                              if (ok) {
                                setJobsList((prev) =>
                                  prev.map((x) => (x.id === j.id ? { ...x, status: 'Rejected' } : x))
                                );
                                showToast(`Job "${j.title}" Rejected`, 'error');
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/40 font-bold"
                          >
                            Reject
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 5: PAYMENTS & ESCROW ---------------- */}
        {activeTab === 'Payments & Escrow' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-cyan-300">
                  ₹{stats.escrowBalance.toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-gray-400 font-medium">Escrow Funds Currently Protected</div>
              </div>
              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-emerald-400">
                  ₹{stats.totalRevenue.toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-gray-400 font-medium">Accumulated Platform Commission</div>
              </div>
              <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
                <div className="text-2xl font-black text-amber-300">{paymentsData.withdrawalRequests?.length || 0}</div>
                <div className="text-xs text-gray-400 font-medium">Freelancer Payout Requests</div>
              </div>
            </div>

            {/* Withdrawals List */}
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-purple-400" /> Pending Withdrawal Requests
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-400 border-b border-purple-900/40">
                      <th className="pb-3 font-semibold">Freelancer</th>
                      <th className="pb-3 font-semibold">Amount</th>
                      <th className="pb-3 font-semibold">Payout Method</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30">
                    {paymentsData.withdrawalRequests?.map((w: any) => (
                      <tr key={w.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-white">{w.userName}</td>
                        <td className="py-3 text-emerald-400 font-bold">₹{w.amount.toLocaleString('en-IN')}</td>
                        <td className="py-3 text-purple-300">{w.payoutMethod}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              w.status === 'Completed'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                                : 'bg-amber-950 text-amber-300 border-amber-800/40'
                            }`}
                          >
                            {w.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {w.status === 'Pending' && (
                            <button
                              onClick={async () => {
                                const ok = await processWithdrawalApi(w.id);
                                if (ok) {
                                  setPaymentsData((prev: any) => ({
                                    ...prev,
                                    withdrawalRequests: prev.withdrawalRequests.map((x: any) =>
                                      x.id === w.id ? { ...x, status: 'Completed' } : x
                                    ),
                                  }));
                                  showToast('Withdrawal approved and processed');
                                }
                              }}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            >
                              Approve Payout
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 6: FRAUD ALERTS ---------------- */}
        {activeTab === 'Fraud Alerts' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" /> Detected Fraud & Spam Signals ({fraudAlerts.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-400 border-b border-purple-900/40">
                      <th className="pb-3 font-semibold">Type</th>
                      <th className="pb-3 font-semibold">Target Item/User</th>
                      <th className="pb-3 font-semibold">Risk Score</th>
                      <th className="pb-3 font-semibold">Reason</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30">
                    {fraudAlerts.map((f) => (
                      <tr key={f.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-rose-300">{f.type}</td>
                        <td className="py-3 font-semibold text-white">{f.targetName}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              f.riskScore === 'High'
                                ? 'bg-rose-950 text-rose-300 border-rose-800'
                                : 'bg-amber-950 text-amber-300 border-amber-800'
                            }`}
                          >
                            {f.riskScore}
                          </span>
                        </td>
                        <td className="py-3 text-gray-300 max-w-xs">{f.reason}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              f.status === 'Resolved'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                                : 'bg-rose-950 text-rose-300 border-rose-800/40'
                            }`}
                          >
                            {f.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {f.status === 'Active' && (
                            <button
                              onClick={async () => {
                                const ok = await resolveFraudAlertApi(f.id);
                                if (ok) {
                                  setFraudAlerts((prev) =>
                                    prev.map((x) => (x.id === f.id ? { ...x, status: 'Resolved' } : x))
                                  );
                                  showToast('Fraud alert marked as resolved');
                                }
                              }}
                              className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold"
                            >
                              Resolve Alert
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 7: ANALYTICS ---------------- */}
        {activeTab === 'Analytics' && (
          <div className="space-y-8">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-6">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-400" /> Platform Revenue & User Growth Analytics
              </h3>

              {/* Bar Visualizer */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-gray-400">Monthly Revenue Trend (₹)</div>
                <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4 border-b border-purple-900/40 pb-2">
                  {stats.monthlyRevenue?.map((m: any, idx: number) => (
                    <div key={idx} className="flex flex-col items-center gap-1 group">
                      <div
                        style={{ height: `${Math.min(100, (m.revenue / 600000) * 100)}%` }}
                        className="w-full bg-gradient-to-t from-purple-600 to-indigo-500 rounded-t-lg group-hover:from-purple-500 group-hover:to-indigo-400 transition-all min-h-[12px]"
                      />
                      <span className="text-[10px] text-gray-400 font-bold">{m.month}</span>
                      <span className="text-[9px] text-purple-300 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                        ₹{(m.revenue / 1000).toFixed(0)}k
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-[#0c0a22] border border-purple-900/30">
                  <div className="text-xs text-gray-400">Job Completion Rate</div>
                  <div className="text-xl font-black text-emerald-400">
                    {analytics.jobSuccessRate || 95.2}%
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#0c0a22] border border-purple-900/30">
                  <div className="text-xs text-gray-400">Total Completed Projects</div>
                  <div className="text-xl font-black text-purple-300">
                    {analytics.completedProjectsCount || stats.completedProjects}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#0c0a22] border border-purple-900/30">
                  <div className="text-xs text-gray-400">Active Freelancers</div>
                  <div className="text-xl font-black text-cyan-300">{stats.totalFreelancers}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 8: REVIEWS ---------------- */}
        {activeTab === 'Reviews' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400" /> Marketplace Reviews Moderation ({reviewsList.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-400 border-b border-purple-900/40">
                      <th className="pb-3 font-semibold">Job</th>
                      <th className="pb-3 font-semibold">Reviewer</th>
                      <th className="pb-3 font-semibold">Rating</th>
                      <th className="pb-3 font-semibold">Comment</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30">
                    {reviewsList.map((r) => (
                      <tr key={r.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-white max-w-xs truncate">{r.jobTitle}</td>
                        <td className="py-3 text-purple-300">{r.reviewerName}</td>
                        <td className="py-3 font-extrabold text-amber-400">⭐ {r.rating}/5</td>
                        <td className="py-3 text-gray-300 max-w-xs">{r.comment}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              r.status === 'Visible'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                                : 'bg-rose-950 text-rose-300 border-rose-800/40'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <button
                            onClick={async () => {
                              const newStatus = r.status === 'Visible' ? 'Hidden' : 'Visible';
                              const ok = await updateReviewStatusApi(r.id, newStatus);
                              if (ok) {
                                setReviewsList((prev) =>
                                  prev.map((x) => (x.id === r.id ? { ...x, status: newStatus } : x))
                                );
                                showToast(`Review marked as ${newStatus}`);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-purple-900/50 hover:bg-purple-800 text-purple-200 border border-purple-700/40 font-semibold"
                          >
                            {r.status === 'Visible' ? 'Hide' : 'Show'}
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('Delete this review permanently?')) {
                                const ok = await deleteAdminReviewApi(r.id);
                                if (ok) {
                                  setReviewsList((prev) => prev.filter((x) => x.id !== r.id));
                                  showToast('Review deleted');
                                }
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 9: DISPUTE MANAGEMENT ---------------- */}
        {activeTab === 'Disputes' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400" /> Contract Disputes Resolution ({disputesList.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-400 border-b border-purple-900/40">
                      <th className="pb-3 font-semibold">Job Title</th>
                      <th className="pb-3 font-semibold">Client</th>
                      <th className="pb-3 font-semibold">Freelancer</th>
                      <th className="pb-3 font-semibold">Escrow Held</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Arbitration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30">
                    {disputesList.map((d) => (
                      <tr key={d.id} className="hover:bg-purple-950/30 transition-colors">
                        <td className="py-3 font-bold text-white">{d.jobTitle}</td>
                        <td className="py-3 text-purple-300">{d.clientName}</td>
                        <td className="py-3 text-indigo-300">{d.freelancerName}</td>
                        <td className="py-3 text-emerald-400 font-bold">₹{d.escrowAmount.toLocaleString('en-IN')}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              d.status === 'Open'
                                ? 'bg-amber-950 text-amber-300 border-amber-800/40'
                                : 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => setSelectedDispute(d)}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold"
                          >
                            Review & Decide
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Dispute Resolution Modal */}
        {selectedDispute && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#14103f] border border-purple-900/60 rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl text-xs">
              <h3 className="text-base font-bold text-white">Dispute Arbitration: {selectedDispute.jobTitle}</h3>

              <div className="p-3 rounded-xl bg-[#0c0a22] space-y-2 border border-purple-900/30">
                <div>
                  <strong className="text-purple-300">Client ({selectedDispute.clientName}) Claim:</strong>
                  <p className="text-gray-300 mt-0.5">{selectedDispute.clientClaim}</p>
                </div>
                <div>
                  <strong className="text-indigo-300">Freelancer ({selectedDispute.freelancerName}) Response:</strong>
                  <p className="text-gray-300 mt-0.5">{selectedDispute.freelancerResponse || 'No response provided.'}</p>
                </div>
                <div>
                  <strong className="text-emerald-400">Escrow Amount in Dispute:</strong> ₹
                  {selectedDispute.escrowAmount.toLocaleString('en-IN')}
                </div>
              </div>

              {selectedDispute.status === 'Open' && (
                <div className="space-y-3 pt-2">
                  <textarea
                    placeholder="Admin decision rationale / notes..."
                    value={disputeNotes}
                    onChange={(e) => setDisputeNotes(e.target.value)}
                    className="w-full h-20 p-2.5 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={async () => {
                        const ok = await resolveDisputeApi(selectedDispute.id, 'Resolved (Freelancer)', disputeNotes);
                        if (ok) {
                          setDisputesList((prev) =>
                            prev.map((x) => (x.id === selectedDispute.id ? { ...x, status: 'Resolved (Freelancer)' } : x))
                          );
                          showToast('Escrow funds released to Freelancer');
                          setSelectedDispute(null);
                        }
                      }}
                      className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
                    >
                      Release to Freelancer
                    </button>

                    <button
                      onClick={async () => {
                        const ok = await resolveDisputeApi(selectedDispute.id, 'Resolved (Client)', disputeNotes);
                        if (ok) {
                          setDisputesList((prev) =>
                            prev.map((x) => (x.id === selectedDispute.id ? { ...x, status: 'Resolved (Client)' } : x))
                          );
                          showToast('Escrow funds refunded to Client', 'error');
                          setSelectedDispute(null);
                        }
                      }}
                      className="py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px]"
                    >
                      Full Refund to Client
                    </button>

                    <button
                      onClick={async () => {
                        const ok = await resolveDisputeApi(selectedDispute.id, 'Resolved (Split)', disputeNotes);
                        if (ok) {
                          setDisputesList((prev) =>
                            prev.map((x) => (x.id === selectedDispute.id ? { ...x, status: 'Resolved (Split)' } : x))
                          );
                          showToast('Escrow split 50/50 between parties');
                          setSelectedDispute(null);
                        }
                      }}
                      className="py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px]"
                    >
                      Split 50 / 50
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedDispute(null)}
                  className="px-4 py-1.5 rounded-xl bg-purple-950/60 text-gray-300 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 10: REPORTS ---------------- */}
        {activeTab === 'Reports' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                  <span>Report Type:</span>
                  {['revenue', 'users', 'projects'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setReportType(t)}
                      className={`px-3 py-1.5 rounded-xl border capitalize transition-all ${
                        reportType === t
                          ? 'bg-purple-600 text-white border-purple-500'
                          : 'bg-purple-950/40 text-gray-400 border-purple-900/40 hover:text-white'
                      }`}
                    >
                      {t} Report
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => exportToExcelCSV(`SkillSphere_${reportType}_Report`, reportData)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Excel (CSV)
                  </button>
                  <button
                    onClick={exportToPDF}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg"
                  >
                    <FileText className="w-3.5 h-3.5" /> Export / Print PDF
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-400 border-b border-purple-900/40">
                      {reportData.length > 0 &&
                        Object.keys(reportData[0]).map((key) => (
                          <th key={key} className="pb-3 font-semibold capitalize">
                            {key}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30">
                    {reportData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-purple-950/30 transition-colors">
                        {Object.values(row).map((val: any, i) => (
                          <td key={i} className="py-3 text-gray-200">
                            {String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 11: NOTIFICATIONS ---------------- */}
        {activeTab === 'Notifications' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-purple-400" /> Administrative System Event Feed ({notificationsList.length})
              </h3>
              <div className="divide-y divide-purple-900/30 text-xs">
                {notificationsList.map((n) => (
                  <div key={n.id} className="py-3 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-white">{n.title}</h4>
                      <p className="text-gray-300">{n.message}</p>
                    </div>
                    <span className="text-[10px] text-gray-400">{n.createdAt ? new Date(n.createdAt).toLocaleTimeString() : 'Just now'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODULE 12: PLATFORM SETTINGS ---------------- */}
        {activeTab === 'Settings' && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-5 text-xs">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-purple-400" /> Platform Configuration & Rules
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="text-gray-300 font-semibold block mb-1">Platform Name</label>
                  <input
                    type="text"
                    value={settings.platformName}
                    onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-gray-300 font-semibold block mb-1">Commission Percentage (%)</label>
                  <input
                    type="number"
                    value={settings.commissionPercent}
                    onChange={(e) => setSettings({ ...settings, commissionPercent: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    Escrow platform charge deducted from freelancer payouts.
                  </span>
                </div>

                <div>
                  <label className="text-gray-300 font-semibold block mb-1">Minimum Payout Withdrawal (₹)</label>
                  <input
                    type="number"
                    value={settings.minWithdrawal}
                    onChange={(e) => setSettings({ ...settings, minWithdrawal: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-gray-300 font-semibold block mb-1">Admin Contact Email</label>
                  <input
                    type="email"
                    value={settings.contactEmail}
                    onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0c0a22] border border-purple-900/40 text-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#0c0a22] border border-purple-900/30">
                  <div>
                    <span className="font-bold text-white block">Maintenance Mode</span>
                    <span className="text-[10px] text-gray-400">
                      Temporarily pause non-admin logins for system upgrades.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
                    className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
                      settings.maintenanceMode ? 'bg-amber-500 justify-end' : 'bg-gray-700 justify-start'
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={async () => {
                    const ok = await updateAdminSettingsApi(settings);
                    if (ok) {
                      showToast('Platform settings saved successfully');
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
