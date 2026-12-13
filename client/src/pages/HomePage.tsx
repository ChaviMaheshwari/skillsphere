import React, { useState, useEffect } from 'react';
import { HeroIllustration } from '../components/HeroIllustration';
import { Search, MapPin, Sparkles, Shield, Compass, Star, ChevronRight, ArrowRight, CheckCircle2, Briefcase, UserCheck } from 'lucide-react';
import { fetchJobs, fetchPublicFreelancersApi } from '../services/api';
import { Job, User } from '../types';
import { useAuth } from '../context/AuthContext';

interface HomePageProps {
  onNavigate: (page: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('Select Category');
  const [searchQuery, setSearchQuery] = useState('');
  const [jobsList, setJobsList] = useState<Job[]>([]);
  const [freelancersList, setFreelancersList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [jobsData, usersData] = await Promise.all([
          fetchJobs(),
          fetchPublicFreelancersApi(),
        ]);
        setJobsList(jobsData || []);
        if (usersData) {
          setFreelancersList(usersData.filter((u: User) => u.role === 'freelancer'));
        }
      } catch (e) {
        console.error('Error fetching homepage data:', e);
      }
      setLoading(false);
    }
    loadData();

  }, []);

  const popularTags = ['Web Development', 'Design', 'Writing', 'Marketing'];

  const categories = [
    { title: 'Web Development', icon: '💻' },
    { title: 'UI/UX & Design', icon: '🎨' },
    { title: 'Writing & Translation', icon: '✍️' },
    { title: 'Digital Marketing', icon: '📈' },
    { title: 'AI & Machine Learning', icon: '🤖' },
    { title: 'Mobile App Dev', icon: '📱' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('auth-login');
    } else if (user.role === 'client') {
      onNavigate('client-dashboard');
    } else {
      onNavigate('freelancer-dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white space-y-16 pb-20">
      
      {/* HERO SECTION */}
      <section className="relative pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Text Column */}
          <div className="space-y-6 text-left">
            
            {/* Top Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-200 text-xs font-semibold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              Intelligent • Fast • Local
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
              Find Skills. <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-indigo-300 to-fuchsia-400">
                Hire Talent.
              </span> <br />
              Get Things Done.
            </h1>

            {/* Description */}
            <p className="text-sm sm:text-base text-gray-300 max-w-xl leading-relaxed">
              SkillSphere is your hyperlocal freelance marketplace. Connect with skilled freelancers near you and get your work done with AI job recommendations and escrow security.
            </p>

            {/* Search Bar Form */}
            <form onSubmit={handleSearchSubmit} className="p-1.5 bg-white rounded-xl shadow-2xl flex flex-col sm:flex-row items-center gap-2 max-w-xl text-gray-800">
              
              <div className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 sm:border-r sm:border-gray-200">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-gray-700 focus:outline-none cursor-pointer pr-1"
                >
                  <option value="Select Category">Select Category</option>
                  <option value="Web Development">Web Development</option>
                  <option value="Design">Design</option>
                  <option value="Writing">Writing</option>
                  <option value="Marketing">Marketing</option>
                </select>
              </div>

              <div className="flex-1 flex items-center gap-2 px-3 w-full">
                <Search className="w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search jobs, skills, or titles..."
                  className="w-full text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none bg-transparent py-2"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#6c47ff] hover:bg-[#5b3adb] text-xs font-bold text-white transition-all shadow-md flex items-center justify-center gap-1.5"
              >
                Search
              </button>
            </form>

            {/* Popular Tags */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400 pt-1">
              <span className="font-semibold text-gray-300">Popular:</span>
              {popularTags.map((tag, idx) => (
                <button
                  key={idx}
                  onClick={() => setSearchQuery(tag)}
                  className="px-2.5 py-1 rounded-lg bg-purple-950/60 border border-purple-800/40 text-purple-300 hover:text-white transition-all"
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* 3 Value Propositions */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-purple-900/40 text-left">
              <div className="space-y-1">
                <div className="text-xs font-black text-white flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-purple-400" /> Local First
                </div>
                <p className="text-[11px] text-gray-400">Hyperlocal matching</p>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-black text-white flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> AI Matched
                </div>
                <p className="text-[11px] text-gray-400">Smart proposal scoring</p>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-black text-white flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" /> Escrow Safe
                </div>
                <p className="text-[11px] text-gray-400">Razorpay protected</p>
              </div>
            </div>

          </div>

          {/* Right Hero Visual Component */}
          <div className="relative flex items-center justify-center">
            <HeroIllustration />
          </div>

        </div>
      </section>

      {/* CATEGORIES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white">Explore Top Categories</h2>
            <p className="text-xs text-gray-400">Find specialized talent across key technology domains.</p>
          </div>
          <button
            onClick={() => onNavigate('auth-signup')}
            className="text-xs text-purple-300 hover:text-white font-semibold flex items-center gap-1"
          >
            Browse All <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat, idx) => (
            <div
              key={idx}
              onClick={() => onNavigate('auth-signup')}
              className="p-5 rounded-2xl bg-[#14103f] border border-purple-900/40 hover:border-purple-500/50 transition-all cursor-pointer group text-center space-y-3 shadow-xl"
            >
              <div className="text-3xl group-hover:scale-110 transition-transform">{cat.icon}</div>
              <div>
                <h3 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">{cat.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* LIVE RECENT JOBS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white">Recently Posted Jobs</h2>
            <p className="text-xs text-gray-400">Real projects posted by clients on SkillSphere.</p>
          </div>
          <button
            onClick={() => onNavigate('auth-signup')}
            className="px-4 py-2 rounded-xl bg-purple-950 border border-purple-800/40 text-xs font-bold text-purple-200 hover:text-white transition-all flex items-center gap-1"
          >
            View All Jobs <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {jobsList.length === 0 ? (
          <div className="p-12 rounded-3xl bg-[#14103f] border border-purple-900/40 text-center space-y-3">
            <Briefcase className="w-12 h-12 text-purple-400 mx-auto opacity-80" />
            <h3 className="text-base font-bold text-white">No jobs available yet</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Be the first client to post a job or sign up to get notified when new projects arrive.
            </p>
            {user?.role !== 'freelancer' && (
              <button
                onClick={() => onNavigate(user ? 'post-job' : 'auth-signup')}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                Post a Job Now
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobsList.slice(0, 6).map((job) => (
              <div
                key={job.id}
                className="p-6 rounded-2xl bg-[#14103f] border border-purple-900/40 hover:border-purple-500/50 transition-all shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-purple-950 border border-purple-800/40 text-[10px] font-bold text-purple-300">
                    {job.category}
                  </span>
                  <span className="text-xs font-bold text-emerald-400">
                    ₹{job.budgetMin.toLocaleString('en-IN')} - ₹{job.budgetMax.toLocaleString('en-IN')}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-white line-clamp-1">{job.title}</h3>
                <p className="text-xs text-gray-300 line-clamp-2">{job.description}</p>

                <div className="flex items-center justify-between text-xs pt-3 border-t border-purple-900/40 text-gray-400">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-purple-400" /> {job.location}
                  </span>
                  <button
                    onClick={() => onNavigate('auth-login')}
                    className="text-purple-300 hover:text-white font-bold"
                  >
                    Apply Now &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* REGISTERED FREELANCERS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white">Registered Freelancers</h2>
            <p className="text-xs text-gray-400">Verified local experts ready for hire.</p>
          </div>
          <button
            onClick={() => onNavigate('auth-signup')}
            className="text-xs text-purple-300 hover:text-white font-semibold flex items-center gap-1"
          >
            Join as Freelancer <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {freelancersList.length === 0 ? (
          <div className="p-12 rounded-3xl bg-[#14103f] border border-purple-900/40 text-center space-y-3">
            <UserCheck className="w-12 h-12 text-purple-400 mx-auto opacity-80" />
            <h3 className="text-base font-bold text-white">No freelancers found</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Create a freelancer profile on SkillSphere to showcase your skills to clients!
            </p>
            <button
              onClick={() => onNavigate('auth-signup')}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
            >
              Register as Freelancer
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {freelancersList.map((f) => (
              <div
                key={f.id}
                className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl space-y-4"
              >
                <div className="flex items-center gap-4">
                  <img src={f.avatar} alt={f.name} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-purple-500/30" />
                  <div>
                    <h3 className="text-sm font-bold text-white">{f.name}</h3>
                    <p className="text-xs text-purple-300 line-clamp-1">{f.title || 'Freelance Specialist'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <MapPin className="w-3.5 h-3.5 text-purple-400" /> {f.location || 'Location Not Specified'}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {(f.skills || []).map((skill, sIdx) => (
                    <span key={sIdx} className="px-2.5 py-1 rounded-lg bg-purple-950 text-purple-300 border border-purple-800/40 text-[10px] font-semibold">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
