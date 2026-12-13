import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Search, FileText, DollarSign, MessageSquare, Star, FolderGit2, Settings, Sparkles, MapPin, CheckCircle, ChevronRight, Briefcase, Activity, ShieldCheck, UserCheck, X } from 'lucide-react';
import { fetchAIRecommendedJobs, fetchContractsApi } from '../services/api';
import { Job, Contract } from '../types';
import { MapSearch } from '../components/MapSearch';
import { useAuth } from '../context/AuthContext';
import { ProjectProgressTracker } from '../components/progress/ProjectProgressTracker';

interface FreelancerDashboardProps {
  onNavigate: (page: string, extraData?: any) => void;
}

export const FreelancerDashboard: React.FC<FreelancerDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [freelancerContracts, setFreelancerContracts] = useState<Contract[]>([]);
  const [trackingContract, setTrackingContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      if (user) {
        const [recJobs, contractsList] = await Promise.all([
          fetchAIRecommendedJobs(user.id),
          fetchContractsApi({ userId: user.id, role: 'freelancer' }),
        ]);
        setJobs(recJobs || []);
        setFreelancerContracts(contractsList || []);
      } else {
        setJobs([]);
        setFreelancerContracts([]);
      }
      setLoading(false);
    }
    loadData();
  }, [user]);

  const sidebarItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Find Jobs', icon: Search },
    { name: 'My Proposals', icon: FileText, action: () => onNavigate('job-proposals') },
    { name: 'Project Details', icon: DollarSign, action: () => onNavigate('payment') },
    { name: 'Messages', icon: MessageSquare, action: () => onNavigate('chat') },
    { name: 'Reviews', icon: Star, action: () => onNavigate('profile') },
    { name: 'Portfolio', icon: FolderGit2, action: () => onNavigate('profile') },
    { name: 'Settings', icon: Settings, action: () => onNavigate('settings') },
  ];

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white flex">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#120e38] border-r border-purple-900/30 p-6 hidden md:block space-y-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-black text-white text-xs">
            SS
          </div>
          <span className="text-sm font-extrabold tracking-wider text-white">SKILLSPHERE</span>
        </div>

        <nav className="space-y-1.5 text-xs font-semibold">
          {sidebarItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = activeTab === item.name;
            return (
              <button
                key={idx}
                onClick={() => {
                  setActiveTab(item.name);
                  if (item.action) item.action();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all ${isActive ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'text-gray-400 hover:text-white hover:bg-purple-950/40'}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Freelancer Dashboard */}
      <main className="flex-1 p-6 md:p-10 space-y-8 overflow-x-hidden">
        
        {/* Welcome Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">Welcome back, {user?.name || 'Freelancer'}</h1>
            <p className="text-xs text-gray-400">Discover AI matched local jobs and track your proposal stats.</p>
          </div>
          <button
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 rounded-xl bg-purple-950 border border-purple-800/40 text-xs font-semibold text-purple-200 hover:text-white transition-all flex items-center gap-2"
          >
            <FolderGit2 className="w-4 h-4 text-purple-400" /> View Public Profile
          </button>
        </div>

        {/* 4 STAT CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-white">{user?.proposalsSent ?? 0}</div>
            <div className="text-xs text-gray-400">Proposals Sent</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-purple-300">{user?.activeJobs ?? 0}</div>
            <div className="text-xs text-gray-400">Active Jobs</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-emerald-400">{user?.completedJobs ?? 0}</div>
            <div className="text-xs text-gray-400">Completed</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-1">
            <div className="text-2xl font-black text-indigo-300">₹{(user?.earnings ?? 0).toLocaleString('en-IN')}</div>
            <div className="text-xs text-gray-400">Earnings</div>
          </div>
        </div>

        {/* ACTIVE HIRED CONTRACTS SECTION */}
        {freelancerContracts.length > 0 && (
          <div className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-purple-400" /> Active Hired Contracts & Escrow Progress
              </h3>
              <span className="text-xs text-purple-300 font-semibold">{freelancerContracts.length} active</span>
            </div>

            <div className="space-y-4">
              {freelancerContracts.map((c) => (
                <div
                  key={c.id}
                  className="p-5 rounded-2xl bg-[#0f0c2f] border border-purple-900/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40 text-[10px] font-semibold">
                        Contract
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/60 text-[10px] font-bold">
                        Stage: {c.currentStage || 'Work Started'} ({c.progress || 20}%)
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white">{c.title}</h4>
                    <p className="text-xs text-gray-400">
                      Client: <span className="text-white font-semibold">{c.clientName}</span> • Total Escrow: ₹{Number(c.budget).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setTrackingContract(c)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5"
                    >
                      <Activity className="w-3.5 h-3.5" /> Track Progress & Submit
                    </button>
                    <button
                      onClick={() => onNavigate('payment')}
                      className="px-4 py-2 rounded-xl bg-purple-950/80 border border-purple-800/40 hover:bg-purple-900 text-purple-200 text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" /> View Escrow
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Layout Grid: Recommended Jobs & Map Search */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* RECOMMENDED JOBS (AI MATCH) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Recommended Jobs (AI Match)</h3>
              </div>
              <span className="text-xs text-purple-300 font-semibold">Updated live</span>
            </div>

            {loading ? (
              <div className="p-8 rounded-2xl bg-[#14103f] border border-purple-900/40 text-center text-xs text-gray-400">
                Loading AI matched jobs...
              </div>
            ) : jobs.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#14103f] border border-purple-900/40 text-center space-y-3">
                <Briefcase className="w-10 h-10 text-purple-400 mx-auto opacity-70" />
                <h4 className="text-sm font-bold text-white">No jobs available yet</h4>
                <p className="text-xs text-gray-400">
                  When clients post new projects, they will automatically appear here with AI match scores.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 hover:border-purple-500/50 transition-all shadow-xl space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-white">{job.title}</h4>
                      <span className="px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/40 text-[11px] font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-400" /> {job.aiMatchScore || 90}% Match
                      </span>
                    </div>

                    <p className="text-xs text-gray-300 line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2 border-t border-purple-900/40">
                      <div className="flex items-center gap-4 text-gray-400">
                        <span className="text-white font-semibold">₹{job.budgetMin.toLocaleString('en-IN')} - ₹{job.budgetMax.toLocaleString('en-IN')}</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-purple-400" /> {job.location}
                        </span>
                      </div>

                      <button
                        onClick={() => onNavigate('job-proposals', job)}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-1"
                      >
                        Apply / View Proposals <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hyperlocal Map Widget */}
          <div className="space-y-4">
            <MapSearch />
          </div>

        </div>

      </main>

      {/* PROJECT PROGRESS TRACKER MODAL */}
      {trackingContract && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#120e38] border border-purple-800/60 rounded-3xl w-full max-w-4xl p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setTrackingContract(null)}
              className="absolute top-6 right-6 p-2 rounded-xl bg-purple-950/80 hover:bg-purple-900 text-gray-400 hover:text-white transition-all border border-purple-800/40"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40 text-xs font-semibold">
                Contract Progress & Milestones Tracker
              </span>
              <h2 className="text-xl font-bold text-white">{trackingContract.title}</h2>
              <p className="text-xs text-gray-400">
                Client: <span className="text-white font-semibold">{trackingContract.clientName}</span> • Total Escrow: ₹{Number(trackingContract.budget).toLocaleString('en-IN')}
              </p>
            </div>

            <ProjectProgressTracker contractId={trackingContract.id} role="freelancer" />
          </div>
        </div>
      )}

    </div>
  );
};
