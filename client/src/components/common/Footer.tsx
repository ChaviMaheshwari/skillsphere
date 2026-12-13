import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Sparkles, ShieldCheck, Heart, Github, Twitter, Linkedin } from 'lucide-react';

export const Footer: React.FC<{ onNavigate?: (page: string) => void }> = ({ onNavigate }) => {
  const { user } = useAuth();

  return (
    <footer className="bg-[#09071b] border-t border-purple-900/30 text-gray-400 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        
        {/* Col 1 */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 p-0.5">
              <div className="w-full h-full bg-[#09071b] rounded-[6px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-purple-400" />
              </div>
            </div>
            <span className="text-lg font-bold text-white tracking-wider">SKILLSPHERE</span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            SkillSphere is your hyperlocal freelance marketplace. Connect with skilled freelancers near you and get your work done with AI matching and escrow protection.
          </p>
          <div className="flex items-center gap-3 text-purple-400">
            <a href="#" className="p-2 rounded-lg bg-purple-950/40 hover:bg-purple-900/60 transition-colors"><Twitter className="w-4 h-4" /></a>
            <a href="#" className="p-2 rounded-lg bg-purple-950/40 hover:bg-purple-900/60 transition-colors"><Linkedin className="w-4 h-4" /></a>
            <a href="#" className="p-2 rounded-lg bg-purple-950/40 hover:bg-purple-900/60 transition-colors"><Github className="w-4 h-4" /></a>
          </div>
        </div>

        {/* Col 2 */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Categories</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#" className="hover:text-purple-300 transition-colors">Web Development</a></li>
            <li><a href="#" className="hover:text-purple-300 transition-colors">UI/UX & Graphic Design</a></li>
            <li><a href="#" className="hover:text-purple-300 transition-colors">Content & Copywriting</a></li>
            <li><a href="#" className="hover:text-purple-300 transition-colors">Digital Marketing</a></li>
            <li><a href="#" className="hover:text-purple-300 transition-colors">AI & Data Science</a></li>
          </ul>
        </div>

        {/* Col 3 */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Platform Views</h4>
          <ul className="space-y-2 text-xs">
            {(!user || user.role === 'client') && (
              <li><button onClick={() => onNavigate?.('client-dashboard')} className="hover:text-purple-300 text-left transition-colors">Client Dashboard</button></li>
            )}
            {(!user || user.role === 'freelancer') && (
              <li><button onClick={() => onNavigate?.('freelancer-dashboard')} className="hover:text-purple-300 text-left transition-colors">Freelancer Dashboard</button></li>
            )}
            {(!user || user.role === 'client') && (
              <li><button onClick={() => onNavigate?.('post-job')} className="hover:text-purple-300 text-left transition-colors">Post a Job</button></li>
            )}
            {(!user || user.role === 'freelancer') && (
              <li><button onClick={() => onNavigate?.('job-proposals')} className="hover:text-purple-300 text-left transition-colors">Job Proposals</button></li>
            )}
            <li><button onClick={() => onNavigate?.('chat')} className="hover:text-purple-300 text-left transition-colors">Real-time Chat</button></li>
            <li><button onClick={() => onNavigate?.('payment')} className="hover:text-purple-300 text-left transition-colors">Payment Escrow</button></li>
            {(!user || user.role === 'admin') && (
              <li><button onClick={() => onNavigate?.('admin-dashboard')} className="hover:text-purple-300 text-left transition-colors">Admin Console</button></li>
            )}
          </ul>
        </div>

        {/* Col 4 */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Trust & Safety</h4>
          <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-900/40 text-xs space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> Escrow Protected
            </div>
            <p className="text-[11px] text-gray-400">
              Funds are held safely in escrow via Razorpay until you review and approve completed project deliverables.
            </p>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-purple-900/20 text-center text-xs text-gray-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>© 2026 SkillSphere Marketplace Inc. All rights reserved.</div>
        <div className="flex items-center gap-1 text-purple-400">
          Built with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for freelancers & clients
        </div>
      </div>
    </footer>
  );
};
