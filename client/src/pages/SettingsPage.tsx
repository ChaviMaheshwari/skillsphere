import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Bell,
  Palette,
  CreditCard,
  Shield,
  Sliders,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Save,
  Globe,
  KeyRound,
  Eye,
  EyeOff,
  Smartphone,
  AlertCircle,
  Building,
  Check,
  RefreshCw,
  LogOut,
  Trash2,
  Moon,
  Sun,
  Laptop,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeMode, AccentColor } from '../context/ThemeContext';
import {
  changePasswordApi,
  updateUserSettingsApi,
  deactivateAccountApi,
} from '../services/api';

interface SettingsPageProps {
  onNavigate: (page: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const { user, updateUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<
    'profile' | 'password' | 'notifications' | 'theme' | 'payment' | 'privacy' | 'account'
  >('profile');

  // Success and Error state
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Profile Settings Form State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [title, setTitle] = useState(user?.title || '');
  const [location, setLocation] = useState(user?.location || 'Noida, India');
  const [hourlyRate, setHourlyRate] = useState<number | string>(user?.hourlyRate || (user?.role === 'client' ? 0 : 850));
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [companyRole, setCompanyRole] = useState(user?.companyRole || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skillsInput, setSkillsInput] = useState(
    user?.skills && user.skills.length > 0
      ? user.skills.join(', ')
      : user?.role === 'client'
      ? 'Product Management, Hiring, Leadership'
      : 'React, Node.js, TypeScript, Express, MongoDB, Tailwind CSS'
  );

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // Notification Preferences State
  const [notifs, setNotifs] = useState({
    emailJobAlerts: user?.settings?.notifications?.emailJobAlerts ?? true,
    emailProposals: user?.settings?.notifications?.emailProposals ?? true,
    emailMarketing: user?.settings?.notifications?.emailMarketing ?? false,
    pushChat: user?.settings?.notifications?.pushChat ?? true,
    pushEscrow: user?.settings?.notifications?.pushEscrow ?? true,
    pushSystem: user?.settings?.notifications?.pushSystem ?? true,
  });

  // Theme Settings State from ThemeContext
  const {
    themeMode,
    accentColor,
    compactLayout,
    setThemeMode,
    setAccentColor,
    setCompactLayout,
  } = useTheme();

  // Payment & Wallet Settings State
  const [payoutMethod, setPayoutMethod] = useState<'upi' | 'bank' | 'paypal'>(
    user?.settings?.payment?.payoutMethod || 'upi'
  );
  const [upiId, setUpiId] = useState(user?.settings?.payment?.upiId || 'freelancer@upi');
  const [bankAccount, setBankAccount] = useState(user?.settings?.payment?.bankAccount || 'XXXX-XXXX-8921');
  const [ifscCode, setIfscCode] = useState(user?.settings?.payment?.ifscCode || 'SBIN0001234');
  const [accountName, setAccountName] = useState(user?.settings?.payment?.accountName || user?.name || 'Account Holder');
  const [autoWithdraw, setAutoWithdraw] = useState(user?.settings?.payment?.autoWithdraw ?? true);
  const [taxGstin, setTaxGstin] = useState(user?.settings?.payment?.taxGstin || '07AAAAA0000A1Z5');

  // Privacy & Security State
  const [visibility, setVisibility] = useState<'public' | 'clients' | 'private'>(
    user?.settings?.privacy?.visibility || 'public'
  );
  const [twoFactorAuth, setTwoFactorAuth] = useState(user?.settings?.privacy?.twoFactorAuth ?? false);

  // Account Preferences State
  const [language, setLanguage] = useState(user?.settings?.language || 'English (US)');
  const [timezone, setTimezone] = useState(user?.settings?.timezone || 'Asia/Kolkata (GMT+5:30)');
  const [currency, setCurrency] = useState(user?.settings?.currency || 'INR (₹)');
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);

  // Sync state if user loads after mount
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setTitle(user.title || (user.role === 'client' ? 'Hiring Manager' : 'Specialist'));
      setLocation(user.location || 'Noida, India');
      if (user.hourlyRate !== undefined) setHourlyRate(user.hourlyRate);
      if (user.companyName) setCompanyName(user.companyName);
      if (user.companyRole) setCompanyRole(user.companyRole);
      if (user.bio) setBio(user.bio);
      if (user.skills) setSkillsInput(user.skills.join(', '));

      if (user.settings?.notifications) {
        setNotifs((prev) => ({ ...prev, ...user.settings?.notifications }));
      }
      if (user.settings?.payment) {
        if (user.settings.payment.payoutMethod) setPayoutMethod(user.settings.payment.payoutMethod);
        if (user.settings.payment.upiId) setUpiId(user.settings.payment.upiId);
        if (user.settings.payment.bankAccount) setBankAccount(user.settings.payment.bankAccount);
        if (user.settings.payment.ifscCode) setIfscCode(user.settings.payment.ifscCode);
        if (user.settings.payment.accountName) setAccountName(user.settings.payment.accountName);
        if (user.settings.payment.autoWithdraw !== undefined) setAutoWithdraw(user.settings.payment.autoWithdraw);
        if (user.settings.payment.taxGstin) setTaxGstin(user.settings.payment.taxGstin);
      }
      if (user.settings?.privacy) {
        if (user.settings.privacy.visibility) setVisibility(user.settings.privacy.visibility);
        if (user.settings.privacy.twoFactorAuth !== undefined) setTwoFactorAuth(user.settings.privacy.twoFactorAuth);
      }
      if (user.settings?.language) setLanguage(user.settings.language);
      if (user.settings?.timezone) setTimezone(user.settings.timezone);
      if (user.settings?.currency) setCurrency(user.settings.currency);
    }
  }, [user]);

  const triggerSaveToast = (msg: string) => {
    setFormError(null);
    setSaveSuccess(msg);
    setTimeout(() => setSaveSuccess(null), 4000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLoading(true);

    try {
      const updatedSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await updateUser({
        name,
        email,
        title,
        location,
        hourlyRate: Number(hourlyRate) || 0,
        companyName,
        companyRole,
        bio,
        skills: updatedSkills,
      });

      triggerSaveToast('Profile settings updated and saved successfully!');
    } catch (err: any) {
      setFormError(err.message || 'Failed to update profile settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!currentPassword) {
      setFormError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setFormError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('New passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      const res = await changePasswordApi(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      triggerSaveToast(res.message || 'Password changed successfully!');
    } catch (err: any) {
      setFormError(err.message || 'Failed to change password. Please verify your current password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotifications = async () => {
    setFormError(null);
    setLoading(true);
    try {
      await updateUserSettingsApi({ notifications: notifs });
      triggerSaveToast('Notification preferences saved successfully!');
    } catch (err: any) {
      setFormError(err.message || 'Failed to save notification preferences.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePayment = async () => {
    setFormError(null);
    setLoading(true);
    try {
      await updateUserSettingsApi({
        payment: {
          payoutMethod,
          upiId,
          bankAccount,
          ifscCode,
          accountName,
          autoWithdraw,
          taxGstin,
        },
      });
      triggerSaveToast('Payment and payout details saved successfully!');
    } catch (err: any) {
      setFormError(err.message || 'Failed to save payment settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePrivacy = async () => {
    setFormError(null);
    setLoading(true);
    try {
      await updateUserSettingsApi({
        privacy: {
          visibility,
          twoFactorAuth,
        },
      });
      triggerSaveToast('Privacy and security settings updated successfully!');
    } catch (err: any) {
      setFormError(err.message || 'Failed to save privacy settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAccountPreferences = async () => {
    setFormError(null);
    setLoading(true);
    try {
      await updateUserSettingsApi({
        language,
        timezone,
        currency,
      });
      triggerSaveToast('Account preferences saved successfully!');
    } catch (err: any) {
      setFormError(err.message || 'Failed to save account preferences.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    onNavigate('home');
  };

  const handleDeactivate = async () => {
    setFormError(null);
    try {
      await deactivateAccountApi();
      setShowDeactivateModal(false);
      logout();
      onNavigate('home');
    } catch (err: any) {
      setShowDeactivateModal(false);
      setFormError(err.message || 'Failed to deactivate account.');
    }
  };

  const isClient = user?.role === 'client';

  const menuItems = [
    { id: 'profile', label: 'Profile Settings', icon: User, desc: 'Manage public profile & bio' },
    { id: 'password', label: 'Change Password', icon: Lock, desc: 'Security & login credentials' },
    { id: 'notifications', label: 'Notification Preferences', icon: Bell, desc: 'Alerts, email & push settings' },
    { id: 'theme', label: 'Theme Settings', icon: Palette, desc: 'Appearance & UI density' },
    { id: 'payment', label: isClient ? 'Billing & Payment Methods' : 'Payment & Wallet Settings', icon: CreditCard, desc: isClient ? 'Invoices & payment cards' : 'Payout methods & tax info' },
    { id: 'privacy', label: 'Privacy & Security', icon: Shield, desc: '2FA & visibility controls' },
    { id: 'account', label: 'Account Preferences', icon: Sliders, desc: 'Language, currency & region' },
  ];

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white p-4 sm:p-6 lg:p-10 space-y-8">
      {/* Top Header */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-purple-900/30 pb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onNavigate(isClient ? 'client-dashboard' : 'freelancer-dashboard')}
            className="p-2.5 rounded-2xl bg-[#14103f] hover:bg-purple-900/50 border border-purple-800/40 text-purple-300 hover:text-white transition-all shadow-md group"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-600/20 text-purple-300 border border-purple-500/30 text-[10px] font-bold uppercase tracking-wider">
                {isClient ? 'Client Account' : 'Freelancer Portal'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">Account Settings</h1>
            <p className="text-xs text-gray-400">Configure your profile, security, payment methods, and app preferences.</p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('profile')}
          className="px-4 py-2.5 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-800/40 text-xs font-bold text-purple-200 hover:text-white transition-all flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-purple-400" /> View Public Profile
        </button>
      </div>

      {/* Success Banner */}
      {saveSuccess && (
        <div className="max-w-7xl mx-auto p-4 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center justify-between animate-fade-in shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
          <button onClick={() => setSaveSuccess(null)} className="text-emerald-400 hover:text-white text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* Error Banner */}
      {formError && (
        <div className="max-w-7xl mx-auto p-4 rounded-2xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-semibold flex items-center justify-between animate-fade-in shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{formError}</span>
          </div>
          <button onClick={() => setFormError(null)} className="text-rose-400 hover:text-white text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Settings Layout */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Settings Sidebar Menu */}
        <aside className="lg:col-span-1 space-y-3">
          <div className="p-3 rounded-2xl bg-[#120e38] border border-purple-900/40 shadow-xl space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setFormError(null);
                    setSaveSuccess(null);
                  }}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                      : 'text-gray-400 hover:text-white hover:bg-purple-950/40'
                  }`}
                >
                  <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${isActive ? 'text-white' : 'text-purple-400'}`} />
                  <div>
                    <div className="text-xs font-semibold">{item.label}</div>
                    <div className={`text-[10px] line-clamp-1 ${isActive ? 'text-purple-100' : 'text-gray-500'}`}>
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Logout Button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-rose-950/30 hover:bg-rose-900/50 border border-rose-900/40 text-rose-300 hover:text-rose-200 text-xs font-bold transition-all shadow-md"
          >
            <LogOut className="w-4 h-4 text-rose-400" /> Sign Out
          </button>
        </aside>

        {/* Right Settings Form Content Area */}
        <main className="lg:col-span-3">
          <div className="p-6 sm:p-8 rounded-3xl bg-[#120e38] border border-purple-900/40 shadow-2xl relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

            {/* TAB 1: PROFILE SETTINGS */}
            {activeTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <User className="w-5 h-5 text-purple-400" /> Profile Settings
                  </h2>
                  <p className="text-xs text-gray-400">Update your public profile details and professional summary.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">
                      {isClient ? 'Company Role / Title' : 'Professional Title / Headline'}
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={isClient ? 'e.g. CTO / Technical Recruiter' : 'e.g. Senior MERN Stack Developer'}
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    />
                  </div>

                  {isClient ? (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300">Company Name</label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Acme Innovations Pvt Ltd"
                        className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300">Hourly Rate (₹)</label>
                      <input
                        type="number"
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        placeholder="850"
                        className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Location</label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Noida, India"
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">
                      {isClient ? 'Industry Skills / Focus Areas (Comma Separated)' : 'Technical Skills (Comma Separated)'}
                    </label>
                    <input
                      type="text"
                      value={skillsInput}
                      onChange={(e) => setSkillsInput(e.target.value)}
                      placeholder={isClient ? 'Fintech, SaaS, AI, Web3' : 'React, Node.js, MongoDB, TypeScript'}
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">
                      {isClient ? 'About Company / Organization Overview' : 'Professional Bio & Overview'}
                    </label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={4}
                      placeholder={isClient ? 'Tell freelancers about your projects, hiring culture, and goals...' : 'Share your experience, achievements, and technical expertise...'}
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all leading-relaxed"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Profile Changes'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: CHANGE PASSWORD */}
            {activeTab === 'password' && (
              <form onSubmit={handleChangePassword} className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Lock className="w-5 h-5 text-purple-400" /> Security & Password
                  </h2>
                  <p className="text-xs text-gray-400">Ensure your account uses a secure password of at least 6 characters.</p>
                </div>

                <div className="space-y-4 max-w-lg">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Current Password</label>
                    <div className="relative">
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full p-3.5 pr-11 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3.5 top-3.5 text-gray-400 hover:text-white"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full p-3.5 pr-11 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3.5 top-3.5 text-gray-400 hover:text-white"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <KeyRound className="w-4 h-4" /> {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 3: NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Bell className="w-5 h-5 text-purple-400" /> Notification Preferences
                  </h2>
                  <p className="text-xs text-gray-400">Choose when and how you want to be notified on SkillSphere.</p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider">Email Notifications</h3>
                  <div className="space-y-3 bg-[#0c0a22] p-4 rounded-2xl border border-purple-900/40">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-white">{isClient ? 'New Proposals' : 'New Job Matches & Alerts'}</div>
                        <div className="text-[11px] text-gray-400">Receive emails when freelancers apply or new matching opportunities are posted.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifs.emailJobAlerts}
                        onChange={(e) => setNotifs({ ...notifs, emailJobAlerts: e.target.checked })}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-purple-900/30">
                      <div>
                        <div className="text-xs font-bold text-white">Proposal Status Updates</div>
                        <div className="text-[11px] text-gray-400">Get notified when a client accepts or reviews your proposal.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifs.emailProposals}
                        onChange={(e) => setNotifs({ ...notifs, emailProposals: e.target.checked })}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-purple-900/30">
                      <div>
                        <div className="text-xs font-bold text-white">Platform News & Tips</div>
                        <div className="text-[11px] text-gray-400">Periodic newsletter on high-paying project categories and tips.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifs.emailMarketing}
                        onChange={(e) => setNotifs({ ...notifs, emailMarketing: e.target.checked })}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>
                  </div>

                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider pt-3">Push & In-App Alerts</h3>
                  <div className="space-y-3 bg-[#0c0a22] p-4 rounded-2xl border border-purple-900/40">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-white">Chat Messages</div>
                        <div className="text-[11px] text-gray-400">Real-time alerts for incoming chat messages and video call invites.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifs.pushChat}
                        onChange={(e) => setNotifs({ ...notifs, pushChat: e.target.checked })}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-purple-900/30">
                      <div>
                        <div className="text-xs font-bold text-white">Escrow & Milestone Transactions</div>
                        <div className="text-[11px] text-gray-400">Instant notification when funds are placed in Escrow or released.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifs.pushEscrow}
                        onChange={(e) => setNotifs({ ...notifs, pushEscrow: e.target.checked })}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSaveNotifications}
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Notification Preferences'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: THEME SETTINGS */}
            {activeTab === 'theme' && (
              <div className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Palette className="w-5 h-5 text-purple-400" /> Theme & Appearance
                  </h2>
                  <p className="text-xs text-gray-400">Customize the visual density, theme mode, and accent styling.</p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider">Color Scheme Mode</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'dark' as ThemeMode, label: 'Dark Midnight (Default)', icon: Moon },
                      { id: 'light' as ThemeMode, label: 'Light Day', icon: Sun },
                      { id: 'system' as ThemeMode, label: 'System Default', icon: Laptop },
                    ].map((m) => {
                      const Icon = m.icon;
                      const isSelected = themeMode === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => setThemeMode(m.id)}
                          className={`p-4 rounded-2xl border text-left flex flex-col justify-between gap-3 transition-all ${
                            isSelected
                              ? 'bg-purple-900/50 border-purple-500 shadow-lg shadow-purple-600/20 text-white'
                              : 'bg-[#0c0a22] border-purple-900/40 text-gray-400 hover:text-white hover:bg-purple-950/30'
                          }`}
                        >
                          <Icon className={`w-5 h-5 ${isSelected ? 'text-purple-300' : 'text-gray-500'}`} />
                          <div className="text-xs font-bold">{m.label}</div>
                        </button>
                      );
                    })}
                  </div>

                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider pt-4">Accent Color Palette</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { id: 'purple' as AccentColor, label: 'Vibrant Purple', bg: 'bg-purple-600' },
                      { id: 'indigo' as AccentColor, label: 'Royal Indigo', bg: 'bg-indigo-600' },
                      { id: 'emerald' as AccentColor, label: 'Emerald Mint', bg: 'bg-emerald-600' },
                      { id: 'rose' as AccentColor, label: 'Electric Rose', bg: 'bg-rose-600' },
                    ].map((c) => {
                      const isSelected = accentColor === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => setAccentColor(c.id)}
                          className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                            isSelected
                              ? 'bg-purple-900/50 border-purple-500 text-white'
                              : 'bg-[#0c0a22] border-purple-900/40 text-gray-400 hover:text-white'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full ${c.bg} shrink-0`} />
                          <span className="text-xs font-bold truncate">{c.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider pt-4">Layout Density</h3>
                  <div className="bg-[#0c0a22] p-4 rounded-2xl border border-purple-900/40">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-white">Compact Data Mode</div>
                        <div className="text-[11px] text-gray-400">Reduces spacing on proposals, job cards, and data tables.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={compactLayout}
                        onChange={(e) => setCompactLayout(e.target.checked)}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={() => triggerSaveToast('Theme & appearance settings applied!')}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> Save Theme Settings
                  </button>
                </div>
              </div>
            )}

            {/* TAB 5: PAYMENT & WALLET SETTINGS */}
            {activeTab === 'payment' && (
              <div className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-purple-400" /> {isClient ? 'Billing & Payment Details' : 'Payment & Wallet Settings'}
                  </h2>
                  <p className="text-xs text-gray-400">
                    {isClient ? 'Configure default billing information and invoices.' : 'Configure where you receive milestone releases and escrow payouts.'}
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                    {isClient ? 'Preferred Payment Method' : 'Default Payout Method'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'upi' as const, label: 'Instant UPI (GPay/PhonePe)', badge: 'Fastest' },
                      { id: 'bank' as const, label: 'Direct Bank Transfer (NEFT/RTGS)', badge: 'Zero Fee' },
                      { id: 'paypal' as const, label: 'PayPal / International Wire', badge: 'Global' },
                    ].map((m) => {
                      const isSelected = payoutMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => setPayoutMethod(m.id)}
                          className={`p-4 rounded-2xl border text-left flex flex-col justify-between gap-3 transition-all ${
                            isSelected
                              ? 'bg-purple-900/50 border-purple-500 shadow-lg text-white'
                              : 'bg-[#0c0a22] border-purple-900/40 text-gray-400 hover:text-white'
                          }`}
                        >
                          <span className="px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 text-[10px] font-bold w-fit border border-purple-800/40">
                            {m.badge}
                          </span>
                          <div className="text-xs font-bold">{m.label}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300">UPI ID / VPA</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@okaxis"
                        className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300">Bank Account Number</label>
                      <input
                        type="text"
                        value={bankAccount}
                        onChange={(e) => setBankAccount(e.target.value)}
                        placeholder="123456789012"
                        className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300">IFSC Code</label>
                      <input
                        type="text"
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value)}
                        placeholder="SBIN0001234"
                        className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300">Account Holder Name</label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="Full Legal Name"
                        className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="bg-[#0c0a22] p-4 rounded-2xl border border-purple-900/40">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-white">Auto-Release to Primary Account</div>
                        <div className="text-[11px] text-gray-400">Automatically transfer approved milestone earnings directly to your bank.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoWithdraw}
                        onChange={(e) => setAutoWithdraw(e.target.checked)}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSavePayment}
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Payment Configuration'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 6: PRIVACY & SECURITY */}
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-purple-400" /> Privacy & Security Controls
                  </h2>
                  <p className="text-xs text-gray-400">Manage who can see your profile details and protect account access.</p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider">Profile Visibility</h3>
                  <div className="space-y-2">
                    {[
                      { id: 'public' as const, label: 'Public to Everyone', desc: 'Visible to all visitors, clients, and search engines.' },
                      { id: 'clients' as const, label: 'Registered Clients Only', desc: 'Only visible to logged-in clients on SkillSphere.' },
                      { id: 'private' as const, label: 'Private Mode', desc: 'Hidden from public searches. Visible only to contacts you message.' },
                    ].map((v) => (
                      <label
                        key={v.id}
                        onClick={() => setVisibility(v.id)}
                        className={`p-3.5 rounded-2xl border flex items-center gap-3 cursor-pointer transition-all ${
                          visibility === v.id
                            ? 'bg-purple-900/40 border-purple-500'
                            : 'bg-[#0c0a22] border-purple-900/40 hover:bg-purple-950/20'
                        }`}
                      >
                        <input
                          type="radio"
                          name="visibility"
                          checked={visibility === v.id}
                          onChange={() => setVisibility(v.id)}
                          className="w-4 h-4 accent-purple-600"
                        />
                        <div>
                          <div className="text-xs font-bold text-white">{v.label}</div>
                          <div className="text-[11px] text-gray-400">{v.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>

                  <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider pt-3">Security Features</h3>
                  <div className="space-y-3 bg-[#0c0a22] p-4 rounded-2xl border border-purple-900/40">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-purple-400" /> Two-Factor Authentication (2FA)
                        </div>
                        <div className="text-[11px] text-gray-400">Add an extra verification step during sign-in.</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={twoFactorAuth}
                        onChange={(e) => setTwoFactorAuth(e.target.checked)}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSavePrivacy}
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Privacy Settings'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 7: ACCOUNT PREFERENCES */}
            {activeTab === 'account' && (
              <div className="space-y-6">
                <div className="border-b border-purple-900/40 pb-4">
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-purple-400" /> Account Preferences
                  </h2>
                  <p className="text-xs text-gray-400">Configure regional formats, language, and account options.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Primary Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    >
                      <option value="English (US)">English (US)</option>
                      <option value="Hindi (हिंदी)">Hindi (हिंदी)</option>
                      <option value="Spanish (Español)">Spanish (Español)</option>
                      <option value="French (Français)">French (Français)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Timezone</label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    >
                      <option value="Asia/Kolkata (GMT+5:30)">Asia/Kolkata (GMT+5:30)</option>
                      <option value="UTC (GMT+0:00)">UTC (GMT+0:00)</option>
                      <option value="America/New_York (EST)">America/New_York (EST)</option>
                      <option value="Europe/London (GMT)">Europe/London (GMT)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300">Display Currency</label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-[#0c0a22] border border-purple-800/50 text-white text-xs focus:outline-none focus:border-purple-500 transition-all"
                    >
                      <option value="INR (₹)">INR (₹)</option>
                      <option value="USD ($)">USD ($)</option>
                      <option value="EUR (€)">EUR (€)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleSaveAccountPreferences}
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>

                <div className="pt-6 border-t border-rose-900/30 space-y-3">
                  <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" /> Danger Zone
                  </h3>
                  <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-900/40 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold text-white">
                        {isClient ? 'Deactivate Client Account' : 'Deactivate Freelancer Account'}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        {isClient
                          ? 'Pause job postings and close active listings.'
                          : 'Temporarily disable your profile or close your account.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDeactivateModal(true)}
                      className="px-4 py-2 rounded-xl bg-rose-900/40 hover:bg-rose-900 text-rose-300 border border-rose-700/50 text-xs font-bold transition-all shrink-0"
                    >
                      Deactivate
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Deactivate Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#130f38] border border-rose-900/60 rounded-3xl p-6 max-w-md w-full space-y-4 text-center">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-lg font-black text-white">
              Deactivate {isClient ? 'Client' : 'Freelancer'} Account?
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              {isClient
                ? 'Deactivating your account will hide your job postings and suspend active hiring workflows. You can reactivate anytime by logging back in.'
                : 'Deactivating your account will hide your freelancer profile from client searches and pause your active proposal listings. You can reactivate anytime by logging back in.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setShowDeactivateModal(false)}
                className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 text-xs font-bold hover:bg-purple-900"
              >
                Cancel
              </button>
              <button
                onClick={handleDeactivate}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30"
              >
                Yes, Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
