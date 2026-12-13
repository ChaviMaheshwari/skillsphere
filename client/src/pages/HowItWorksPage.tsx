import React from 'react';
import { ArrowLeft, UserPlus, FileText, Sparkles, MessageSquare, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface HowItWorksPageProps {
  onNavigate: (page: string) => void;
}

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({ onNavigate }) => {
  const steps = [
    {
      num: '01',
      title: 'Sign Up & Role Selection',
      desc: 'Create an account as a Client looking to hire or a Freelancer looking for local projects in Jaipur & major Indian cities.',
      icon: UserPlus,
    },
    {
      num: '02',
      title: 'Post a Job or Find Local Services',
      desc: 'Clients post jobs with AI enhancement. Freelancers explore hyperlocal job recommendations with GPS distance match.',
      icon: FileText,
    },
    {
      num: '03',
      title: 'AI Proposal Generation',
      desc: 'Freelancers generate tailored proposals with Gemini AI. Clients compare ratings, portfolios, and proposed budgets.',
      icon: Sparkles,
    },
    {
      num: '04',
      title: 'Real-Time Chat & Negotiation',
      desc: 'Connect directly via Socket.IO real-time messaging to discuss project milestones and technical requirements.',
      icon: MessageSquare,
    },
    {
      num: '05',
      title: 'Razorpay Escrow Payment',
      desc: 'Client deposits funds safely into SkillSphere Escrow. Money is securely released to freelancer only after work approval.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Homepage
        </button>

        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950 border border-purple-500/40 text-purple-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Transparent Workflow
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">How SkillSphere Works</h1>
          <p className="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
            From job posting to Razorpay escrow payout, experience India's premier AI-powered hyperlocal freelance platform.
          </p>
        </div>

        <div className="space-y-6">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={idx}
                className="p-6 rounded-3xl bg-[#14103f] border border-purple-900/40 shadow-xl flex flex-col sm:flex-row items-start sm:items-center gap-6"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-black text-xl shrink-0">
                  {step.num}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
                    <Icon className="w-4 h-4 text-purple-400" /> {step.title}
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center pt-6">
          <button
            onClick={() => onNavigate('auth-signup')}
            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-xs font-bold text-white shadow-2xl shadow-purple-600/40 hover:opacity-90 transition-all"
          >
            Get Started on SkillSphere Now
          </button>
        </div>

      </div>
    </div>
  );
};
