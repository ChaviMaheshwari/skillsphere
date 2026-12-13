import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Sparkles, MessageSquare, Bell, User as UserIcon, LogOut, Shield, ChevronDown, Menu, X, PlusCircle, CheckCircle2, Briefcase } from 'lucide-react';

interface NavbarProps {
  onNavigate?: (page: string) => void;
  currentPage?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, currentPage = 'home' }) => {
  const { user, role, setRole, logout } = useAuth();
  const { activeNotificationsCount, notifications, toastNotification, clearNotifications, clearToast } = useSocket();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  const handleNavClick = (page: string) => {
    if (onNavigate) {
      onNavigate(page);
    }
    setMobileMenuOpen(false);
    setShowNotificationsDropdown(false);
  };

  const toggleNotifications = () => {
    if (!showNotificationsDropdown) {
      clearNotifications();
    }
    setShowNotificationsDropdown(!showNotificationsDropdown);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0c0a22]/80 backdrop-blur-xl border-b border-purple-900/30 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Brand Logo */}
        <div 
          onClick={() => handleNavClick('home')} 
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-fuchsia-500 p-0.5 shadow-lg shadow-purple-600/30 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-[#0c0a22] rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-purple-400 group-hover:rotate-12 transition-transform" />
            </div>
          </div>
          <span className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-purple-300">
            SKILLSPHERE
          </span>
        </div>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
          {/* Guest / Unauthenticated navigation */}
          {!user && (
            <>
              <button
                onClick={() => handleNavClick('auth-login')}
                className="hover:text-purple-400 transition-colors"
              >
                Find Jobs
              </button>
              <button
                onClick={() => handleNavClick('auth-login')}
                className="hover:text-purple-400 transition-colors"
              >
                Find Talents
              </button>
            </>
          )}

          {/* Freelancer-only navigation items: Find Jobs, My Proposals. (Find Talents & Post a Job hidden) */}
          {user && user.role === 'freelancer' && (
            <>
              <button
                onClick={() => handleNavClick('freelancer-dashboard')}
                className={`hover:text-purple-400 transition-colors ${currentPage === 'freelancer-dashboard' ? 'text-purple-400 font-semibold' : ''}`}
              >
                Find Jobs
              </button>
              <button
                onClick={() => handleNavClick('job-proposals')}
                className={`hover:text-purple-400 transition-colors ${currentPage === 'job-proposals' ? 'text-purple-400 font-semibold' : ''}`}
              >
                My Proposals
              </button>
            </>
          )}

          {/* Client-only navigation items: Find Talents. (Find Jobs hidden) */}
          {user && user.role === 'client' && (
            <>
              <button
                onClick={() => handleNavClick('client-dashboard')}
                className={`hover:text-purple-400 transition-colors ${currentPage === 'client-dashboard' ? 'text-purple-400 font-semibold' : ''}`}
              >
                Find Talents
              </button>
            </>
          )}

          {/* Admin navigation items */}
          {user && user.role === 'admin' && (
            <button
              onClick={() => handleNavClick('admin-dashboard')}
              className={`hover:text-purple-400 transition-colors ${currentPage === 'admin-dashboard' ? 'text-purple-400 font-semibold' : ''}`}
            >
              Admin Dashboard
            </button>
          )}

          {/* Common navigation items */}
          <button
            onClick={() => handleNavClick('home')}
            className={`hover:text-purple-400 transition-colors ${currentPage === 'home' ? 'text-purple-400 font-semibold' : ''}`}
          >
            Categories
          </button>
          <button
            onClick={() => handleNavClick('how-it-works')}
            className={`hover:text-purple-400 transition-colors ${currentPage === 'how-it-works' ? 'text-purple-400 font-semibold' : ''}`}
          >
            About Us
          </button>
        </nav>

        {/* Right Actions & User Menu */}
        <div className="hidden lg:flex items-center gap-4">
          
          {user ? (
            <div className="flex items-center gap-3">
              {user.role === 'admin' && (
                <button
                  onClick={() => handleNavClick('admin-dashboard')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-rose-600 via-purple-600 to-indigo-600 text-white text-xs font-bold shadow-md hover:opacity-90 transition-all border border-purple-400/40"
                >
                  <Shield className="w-3.5 h-3.5 text-rose-300" />
                  Admin Dashboard
                </button>
              )}

              {user.role === 'client' && (
                <button
                  onClick={() => handleNavClick('post-job')}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold hover:opacity-90 shadow-md transition-all"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Post a Job
                </button>
              )}

              <button
                onClick={() => handleNavClick('chat')}
                className="relative p-2 rounded-lg bg-purple-950/60 border border-purple-800/40 text-purple-300 hover:text-white transition-all"
                title="Messages"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              <div className="relative">
                <button
                  onClick={toggleNotifications}
                  className="relative p-2 rounded-lg bg-purple-950/60 border border-purple-800/40 text-purple-300 hover:text-white transition-all"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {activeNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                      {activeNotificationsCount}
                    </span>
                  )}
                </button>

                {/* NOTIFICATIONS DROPDOWN */}
                {showNotificationsDropdown && (
                  <div className="absolute right-0 mt-2 w-80 bg-[#120e38] border border-purple-500/40 rounded-2xl shadow-2xl p-4 z-50 text-white space-y-3">
                    <div className="flex items-center justify-between border-b border-purple-900/40 pb-2">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-purple-400" /> Notifications
                      </h4>
                      <button
                        onClick={() => setShowNotificationsDropdown(false)}
                        className="text-gray-400 hover:text-white text-xs font-semibold"
                      >
                        Close
                      </button>
                    </div>

                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-gray-400 py-4 text-center">No notifications yet</p>
                      ) : (
                        notifications.map((n) => (
                          <div key={n.id} className="p-2.5 rounded-xl bg-purple-950/50 border border-purple-800/30 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-purple-200">{n.title}</span>
                              <span className="text-[10px] text-gray-400">{n.time}</span>
                            </div>
                            <p className="text-[11px] text-gray-300 leading-tight">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pl-2 border-l border-purple-900/40">
                <div 
                  onClick={() => handleNavClick('profile')}
                  className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80'}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-purple-500/50"
                  />
                  <div className="text-left hidden sm:block">
                    <div className="text-xs font-semibold text-white max-w-[110px] truncate">{user.name}</div>
                    <div className="text-[10px] text-purple-300 capitalize">{user.role}</div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    logout();
                    handleNavClick('home');
                  }}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/40 transition-all ml-1"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleNavClick('auth-login')}
                className="px-4 py-1.5 text-sm font-medium text-white border border-gray-400/60 rounded-lg hover:border-white hover:bg-white/10 transition-all"
              >
                Login
              </button>
              <button
                onClick={() => handleNavClick('auth-signup')}
                className="px-4 py-1.5 text-sm font-semibold text-white rounded-lg bg-[#6c47ff] hover:bg-[#5b3adb] shadow-md transition-all"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle Button */}
        <div className="lg:hidden flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-purple-200"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0e0a2d] border-b border-purple-900/50 px-4 py-6 space-y-4 text-sm font-medium">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-purple-900/40">
                <div className="flex items-center gap-2">
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80'}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div>
                    <div className="text-xs font-bold text-white">{user.name}</div>
                    <div className="text-[10px] text-purple-300 capitalize">{user.role}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    handleNavClick('home');
                  }}
                  className="px-3 py-1 rounded bg-rose-950/60 text-rose-300 text-xs font-semibold"
                >
                  Logout
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => handleNavClick('home')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                  Homepage
                </button>
                {user.role === 'client' && (
                  <>
                    <button onClick={() => handleNavClick('client-dashboard')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                      Find Talents
                    </button>
                    <button onClick={() => handleNavClick('post-job')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                      Post a Job
                    </button>
                  </>
                )}
                {user.role === 'freelancer' && (
                  <>
                    <button onClick={() => handleNavClick('freelancer-dashboard')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                      Find Jobs
                    </button>
                    <button onClick={() => handleNavClick('job-proposals')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                      My Proposals
                    </button>
                  </>
                )}
                {user.role === 'admin' && (
                  <button onClick={() => handleNavClick('admin-dashboard')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                    Admin Dashboard
                  </button>
                )}
                <button onClick={() => handleNavClick('chat')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                  Real-Time Chat
                </button>
                <button onClick={() => handleNavClick('profile')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200">
                  Profile Page
                </button>
                <button onClick={() => handleNavClick('how-it-works')} className="p-2.5 bg-purple-950/40 rounded-lg text-left text-xs font-semibold text-purple-200 col-span-2">
                  About Us
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => handleNavClick('home')}
                className="w-full py-2 text-left text-sm font-semibold text-purple-200"
              >
                Homepage
              </button>
              <button
                onClick={() => handleNavClick('auth-login')}
                className="w-full py-2 text-left text-sm font-semibold text-purple-200"
              >
                Find Jobs
              </button>
              <button
                onClick={() => handleNavClick('auth-login')}
                className="w-full py-2 text-left text-sm font-semibold text-purple-200"
              >
                Find Talents
              </button>
              <button
                onClick={() => handleNavClick('how-it-works')}
                className="w-full py-2 text-left text-sm font-semibold text-purple-200"
              >
                About Us
              </button>
              <div className="pt-2 flex flex-col gap-2">
                <button
                  onClick={() => handleNavClick('auth-login')}
                  className="w-full py-2.5 text-center font-semibold text-white border border-purple-500/40 rounded-xl"
                >
                  Login
                </button>
                <button
                  onClick={() => handleNavClick('auth-signup')}
                  className="w-full py-2.5 text-center font-semibold text-white bg-purple-600 rounded-xl"
                >
                  Sign Up
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {/* FLOATING TOAST NOTIFICATION BANNER */}
      {toastNotification && (
        <div className="fixed top-24 right-5 z-50 bg-[#130f37] border-2 border-purple-500 rounded-2xl p-4 shadow-2xl flex items-start gap-3 max-w-sm text-white animate-bounce-short">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h4 className="font-bold text-white">{toastNotification.title}</h4>
            <p className="text-gray-300 leading-relaxed">{toastNotification.message}</p>
            <span className="text-[10px] text-purple-300 block pt-1">{toastNotification.time}</span>
          </div>
          <button onClick={clearToast} className="text-gray-400 hover:text-white ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
};
