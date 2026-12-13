
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  UserCheck,
  Briefcase,
  AlertCircle,
  LogIn,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  CheckCircle
} from 'lucide-react';
import { UserRole } from '../types';

declare global {
  interface Window {
    google?: any;
  }
}

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
  onNavigate: (page: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  onNavigate
}) => {
  const { login, signup, loginWithGoogle } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(initialMode);
  const [role, setRole] = useState<UserRole>('freelancer');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const googleButtonRef = useRef<HTMLDivElement>(null);

  // Google Client ID
  const googleClientId =
    import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  const isClientIdConfigured =
    Boolean(googleClientId) &&
    !googleClientId.includes('YOUR_GOOGLE_CLIENT_ID') &&
    !googleClientId.includes('exampleclientid');

  // Navigate according to account role
  const navigateUserByRole = (userRole: UserRole) => {
    if (userRole === 'admin') {
      onNavigate('admin-dashboard');
    } else if (userRole === 'client') {
      onNavigate('client-dashboard');
    } else {
      onNavigate('freelancer-dashboard');
    }
  };

  // Handle Google authentication response
  const handleCredentialResponse = async (response: any) => {
    if (!response || !response.credential) {
      setError('Google authentication failed. No ID Token received.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const loggedInUser = await loginWithGoogle({
        credential: response.credential,
        role
      });

      setIsSubmitting(false);
      navigateUserByRole(loggedInUser.role);

    } catch (err: any) {
      setIsSubmitting(false);
      setError(
        err?.message ||
        'Failed to authenticate Google account with SkillSphere server.'
      );
    }
  };

  // Initialize Google Identity Services
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    const initializeGis = () => {
      if (!window.google?.accounts?.id || !isClientIdConfigured) {
        return;
      }

      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true
        });

        if (googleButtonRef.current) {
          // Prevent duplicate buttons
          googleButtonRef.current.innerHTML = '';

          window.google.accounts.id.renderButton(
            googleButtonRef.current,
            {
              theme: 'outline',
              size: 'large',
              width: 320,
              text: 'continue_with',
              shape: 'pill'
            }
          );
        }

      } catch (err) {
        console.error(
          'Google Identity Services initialization failed:',
          err
        );
      }
    };

    if (!isClientIdConfigured) {
      return;
    }

    if (window.google?.accounts?.id) {
      initializeGis();
    } else {
      interval = setInterval(() => {
        if (window.google?.accounts?.id) {
          if (interval) clearInterval(interval);
          initializeGis();
        }
      }, 300);
    }

    return () => {
      if (interval) clearInterval(interval);

      if (googleButtonRef.current) {
        googleButtonRef.current.innerHTML = '';
      }
    };

  }, [googleClientId, role, isClientIdConfigured]);

  // Email and password login/signup
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError('');
    setSuccessMessage('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    if (activeTab === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (activeTab === 'login') {
        const loggedInUser = await login(
          email.trim(),
          password,
          role
        );

        setIsSubmitting(false);
        navigateUserByRole(loggedInUser.role);

      } else {
        const newUser = await signup(
          name.trim(),
          email.trim(),
          role,
          password
        );

        setIsSubmitting(false);

        setSuccessMessage(
          'Account created successfully! Redirecting...'
        );

        setTimeout(() => {
          navigateUserByRole(newUser.role);
        }, 800);
      }

    } catch (err: any) {
      setIsSubmitting(false);

      setError(
        err?.message ||
        (activeTab === 'login'
          ? 'Invalid email or password.'
          : 'Registration failed.')
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a22] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">

      {/* Background Effects */}
      <div className="absolute w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-3xl -top-20 -left-20 pointer-events-none" />

      <div className="absolute w-[500px] h-[500px] bg-indigo-600/15 rounded-full blur-3xl -bottom-20 -right-20 pointer-events-none" />

      {/* Authentication Card */}
      <div className="w-full max-w-md bg-[#130f37]/90 border border-purple-500/30 rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-white space-y-6 relative z-10">

        {/* Header */}
        <div className="text-center space-y-2">

          <div
            className="inline-flex items-center gap-2.5 cursor-pointer"
            onClick={() => onNavigate('home')}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-fuchsia-500 p-0.5 shadow-lg shadow-purple-600/30">

              <div className="w-full h-full bg-[#0c0a22] rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-purple-400" />
              </div>

            </div>

            <span className="text-2xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-purple-300">
              SKILLSPHERE
            </span>
          </div>

          <p className="text-xs text-gray-400">
            {activeTab === 'login'
              ? 'Sign in to access your SkillSphere workspace'
              : 'Create a new account to hire or work on SkillSphere'}
          </p>

        </div>

        {/* Login / Signup Tabs */}
        <div className="grid grid-cols-2 p-1 bg-purple-950/60 border border-purple-800/40 rounded-2xl">

          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setError('');
              setSuccessMessage('');
            }}
            className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'login'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('signup');
              setError('');
              setSuccessMessage('');
            }}
            className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'signup'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Create Account
          </button>

        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3.5 bg-rose-950/80 border border-rose-500/40 text-rose-200 text-xs rounded-2xl flex items-start gap-2.5 shadow-lg">

            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />

            <div className="flex-1 text-left leading-relaxed">
              {error}
            </div>

          </div>
        )}

        {/* Success Message */}
        {successMessage && (
          <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs rounded-2xl flex items-center gap-2.5 shadow-lg">

            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />

            <span className="font-semibold">
              {successMessage}
            </span>

          </div>
        )}

        {/* Account Role Selection */}
        <div className="space-y-2">

          <label className="block text-xs font-semibold text-gray-300 text-left">
            Select Account Role:
          </label>

          <div className="grid grid-cols-2 gap-2.5">

            <button
              type="button"
              onClick={() => setRole('freelancer')}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                role === 'freelancer'
                  ? 'bg-purple-600/40 border-purple-400 text-white shadow-md'
                  : 'bg-purple-950/30 border-purple-900/40 text-gray-400 hover:border-purple-600/40'
              }`}
            >
              <UserCheck className="w-4 h-4 text-purple-300" />
              Freelancer
            </button>

            <button
              type="button"
              onClick={() => setRole('client')}
              className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                role === 'client'
                  ? 'bg-purple-600/40 border-purple-400 text-white shadow-md'
                  : 'bg-purple-950/30 border-purple-900/40 text-gray-400 hover:border-purple-600/40'
              }`}
            >
              <Briefcase className="w-4 h-4 text-purple-300" />
              Client / Hiring
            </button>

          </div>
        </div>

        {/* Email and Password Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 text-left"
        >

          {/* Full Name */}
          {activeTab === 'signup' && (
            <div className="space-y-1.5">

              <label className="block text-xs font-medium text-gray-300">
                Full Name
              </label>

              <div className="relative">

                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-purple-950/40 border border-purple-800/40 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                />

                <UserCheck className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />

              </div>
            </div>
          )}

          {/* Email */}
          <div className="space-y-1.5">

            <label className="block text-xs font-medium text-gray-300">
              Email Address
            </label>

            <div className="relative">

              <input
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-purple-950/40 border border-purple-800/40 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
              />

              <Mail className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />

            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">

            <label className="block text-xs font-medium text-gray-300">
              Password
            </label>

            <div className="relative">

              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-3 bg-purple-950/40 border border-purple-800/40 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
              />

              <Lock className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-gray-400 hover:text-white"
              >
                {showPassword
                  ? <EyeOff className="w-4 h-4" />
                  : <Eye className="w-4 h-4" />
                }
              </button>

            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50 active:scale-[0.99] flex items-center justify-center gap-2 mt-2"
          >
            {isSubmitting ? (
              <span>Processing...</span>
            ) : activeTab === 'login' ? (
              <>
                <LogIn className="w-4 h-4" />
                Sign In
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Create Account
              </>
            )}
          </button>

        </form>

        {/* OR Divider */}
        <div className="relative flex items-center justify-center my-4">

          <div className="border-t border-purple-900/50 w-full" />

          <span className="bg-[#130f37] px-3 text-[10px] uppercase tracking-wider font-semibold text-gray-400 absolute">
            OR
          </span>

        </div>

        {/* Google Sign In - SINGLE BUTTON */}
        <div className="space-y-3">

          {isClientIdConfigured ? (
            <div
              ref={googleButtonRef}
              className="flex justify-center w-full min-h-[42px]"
            />
          ) : (
            <div className="text-center text-xs text-rose-300">
              Google Sign-In is not configured.
              Please check VITE_GOOGLE_CLIENT_ID in client/.env.
            </div>
          )}

        </div>

        {/* Security Footer */}
        <div className="text-center pt-3 text-[11px] text-gray-400 border-t border-purple-900/40">

          <p className="text-gray-400">
            Protected by bcrypt encryption & JWT authentication
          </p>

        </div>

      </div>
    </div>
  );
};
