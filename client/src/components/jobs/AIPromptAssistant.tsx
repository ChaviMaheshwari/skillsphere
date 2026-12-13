import React, { useState } from 'react';
import { Sparkles, Bot, Check, Loader2, X } from 'lucide-react';

interface AIPromptAssistantProps {
  type: 'job' | 'proposal';
  onApply: (text: string) => void;
}

export const AIPromptAssistant: React.FC<AIPromptAssistantProps> = ({ type, onApply }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [promptInput, setPromptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedText, setGeneratedText] = useState('');

  const handleGenerate = async () => {
    if (!promptInput.trim()) return;
    setLoading(true);

    try {
      if (type === 'job') {
        const res = await fetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: 'Custom AI Project',
            category: 'Web Development',
            description: promptInput,
            budgetMin: 15000,
            budgetMax: 25000,
            skills: ['React', 'Node.js', 'Tailwind'],
            useAI: true,
          }),
        });
        const data = await res.json();
        setGeneratedText(data.job?.description || 'Enhanced Job Description Generated Successfully!');
      } else {
        const res = await fetch('/api/proposals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jobId: 'job-1',
            freelancerId: 'u-rahul',
            coverLetter: promptInput,
            proposedAmount: 20000,
            estimatedDays: 5,
            useAI: true,
          }),
        });
        const data = await res.json();
        setGeneratedText(data.proposal?.coverLetter || 'AI Proposal Written Successfully!');
      }
    } catch (err) {
      setGeneratedText(`Hi! I am a skilled freelancer ready to handle your project "${promptInput}". I guarantee fast execution, clean code, and excellent communication.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-xs font-semibold shadow-md hover:opacity-90 transition-all"
      >
        <Sparkles className="w-3.5 h-3.5" />
        {type === 'job' ? 'Enhance with Gemini AI' : 'Generate AI Proposal'}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold">SkillSphere Gemini AI Assistant</h3>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-purple-200 mb-1.5">
                {type === 'job' ? 'Describe your project key goals or requirements' : 'Mention your background or what makes you a fit'}
              </label>
              <textarea
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder={type === 'job' ? 'e.g. Need a mobile responsive React dashboard with dark theme and socket.io chat...' : 'e.g. 3 years MERN stack experience, built 10+ web apps...'}
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading || !promptInput.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-xs font-bold text-white shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating with Gemini AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate AI Content
                </>
              )}
            </button>

            {generatedText && (
              <div className="p-3 bg-purple-950/80 border border-purple-500/30 rounded-xl space-y-2">
                <div className="text-[11px] font-bold text-purple-300">Generated Preview:</div>
                <p className="text-xs text-gray-200 max-h-40 overflow-y-auto leading-relaxed">{generatedText}</p>
                <button
                  type="button"
                  onClick={() => {
                    onApply(generatedText);
                    setIsOpen(false);
                  }}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Apply to Form
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
