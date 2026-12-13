import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';

// Screen Pages
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { ClientDashboard } from './pages/ClientDashboard';
import { PostJobPage } from './pages/PostJobPage';
import { FreelancerDashboard } from './pages/FreelancerDashboard';
import { JobProposalsPage } from './pages/JobProposalsPage';
import { ChatPage } from './pages/ChatPage';
import { PaymentPage } from './pages/PaymentPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ProfilePage } from './pages/ProfilePage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { SettingsPage } from './pages/SettingsPage';
import { Loader2, ShieldAlert } from 'lucide-react';

const PROTECTED_PAGES = [
  'client-dashboard',
  'post-job',
  'freelancer-dashboard',
  'job-proposals',
  'chat',
  'payment',
  'admin-dashboard',
  'profile',
  'settings',
];

function AppContent() {
  const { user, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [targetProfile, setTargetProfile] = useState<any>(null);
  const [targetChatContact, setTargetChatContact] = useState<any>(null);
  const [targetJob, setTargetJob] = useState<any>(null);
  const [targetPaymentData, setTargetPaymentData] = useState<any>(null);

  const handleNavigate = (page: string, extraData?: any) => {
    if (page === 'profile') {
      if (extraData) {
        setTargetProfile(extraData);
      } else {
        setTargetProfile(null);
      }
    } else if (page === 'chat') {
      if (extraData) {
        setTargetChatContact(extraData);
      } else {
        setTargetChatContact(null);
      }
    } else if (page === 'job-proposals') {
      if (extraData) {
        setTargetJob(extraData);
      } else {
        setTargetJob(null);
      }
    } else if (page === 'payment') {
      if (extraData) {
        setTargetPaymentData(extraData);
      } else {
        setTargetPaymentData(null);
      }
    }
    let targetPage = page;
    if (user) {
      if (user.role === 'freelancer' && (page === 'client-dashboard' || page === 'post-job')) {
        targetPage = 'freelancer-dashboard';
      } else if (user.role === 'client' && page === 'freelancer-dashboard') {
        targetPage = 'client-dashboard';
      }
    }
    setCurrentPage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Guard protected routes and enforce role isolation
  useEffect(() => {
    if (!isLoading && !user && PROTECTED_PAGES.includes(currentPage)) {
      setCurrentPage('auth-login');
    } else if (!isLoading && user) {
      if (user.role === 'freelancer' && (currentPage === 'client-dashboard' || currentPage === 'post-job')) {
        setCurrentPage('freelancer-dashboard');
      } else if (user.role === 'client' && currentPage === 'freelancer-dashboard') {
        setCurrentPage('client-dashboard');
      }
    }
  }, [user, isLoading, currentPage]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0c0a22] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          <p className="text-xs text-gray-400 font-semibold">Loading SkillSphere...</p>
        </div>
      </div>
    );
  }

  const renderCurrentPage = () => {
    // Unauthenticated access to protected routes redirects to login page
    if (!user && PROTECTED_PAGES.includes(currentPage)) {
      return <AuthPage initialMode="login" onNavigate={handleNavigate} />;
    }

    // Role-based route guard for Freelancer accessing Client pages
    if (user?.role === 'freelancer' && (currentPage === 'client-dashboard' || currentPage === 'post-job')) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full bg-[#130f37]/90 border border-purple-500/30 rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Client Feature Only</h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                You are logged in with a Freelancer account. Client-specific features like posting jobs and talent discovery are reserved for client accounts.
              </p>
            </div>
            <div className="pt-2">
              <button
                onClick={() => handleNavigate('freelancer-dashboard')}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                Go to Freelancer Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Role-based route guard for Client accessing Freelancer pages
    if (user?.role === 'client' && currentPage === 'freelancer-dashboard') {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full bg-[#130f37]/90 border border-purple-500/30 rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Freelancer Feature Only</h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                You are logged in with a Client account. Finding jobs and submitting proposals are reserved for freelancer accounts.
              </p>
            </div>
            <div className="pt-2">
              <button
                onClick={() => handleNavigate('client-dashboard')}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                Go to Client Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Role-based route guard for Admin Dashboard
    if (currentPage === 'admin-dashboard' && user?.role !== 'admin') {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full bg-[#130f37]/90 border border-rose-500/30 rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">403 Access Denied</h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                You do not have administrative privileges to view the Admin Dashboard. This area is strictly protected and accessible only by authorized SkillSphere platform administrators.
              </p>
            </div>
            <div className="pt-2">
              <button
                onClick={() => handleNavigate(user?.role === 'client' ? 'client-dashboard' : 'freelancer-dashboard')}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                Return to My Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} />;
      case 'auth-login':
        return <AuthPage initialMode="login" onNavigate={handleNavigate} />;
      case 'auth-signup':
        return <AuthPage initialMode="signup" onNavigate={handleNavigate} />;
      case 'client-dashboard':
        return <ClientDashboard onNavigate={handleNavigate} />;
      case 'post-job':
        return <PostJobPage onNavigate={handleNavigate} />;
      case 'freelancer-dashboard':
        return <FreelancerDashboard onNavigate={handleNavigate} />;
      case 'job-proposals':
        return <JobProposalsPage onNavigate={handleNavigate} targetJob={targetJob} />;
      case 'chat':
        return <ChatPage onNavigate={handleNavigate} targetContact={targetChatContact} />;
      case 'payment':
        return <PaymentPage onNavigate={handleNavigate} targetData={targetPaymentData} />;
      case 'admin-dashboard':
        return <AdminDashboard onNavigate={handleNavigate} />;
      case 'profile':
        return <ProfilePage onNavigate={handleNavigate} targetUser={targetProfile} />;
      case 'settings':
        return <SettingsPage onNavigate={handleNavigate} />;
      case 'how-it-works':
        return <HowItWorksPage onNavigate={handleNavigate} />;
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white flex flex-col font-sans selection:bg-purple-600 selection:text-white">
      <Navbar onNavigate={handleNavigate} currentPage={currentPage} />

      <main className="flex-1">
        {renderCurrentPage()}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <AppContent />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
