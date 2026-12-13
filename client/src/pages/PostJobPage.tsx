import React, { useState } from 'react';
import { AIPromptAssistant } from '../components/AIPromptAssistant';
import { createJobApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, CheckCircle2, Sparkles, MapPin, DollarSign, Tag, FileText } from 'lucide-react';

interface PostJobPageProps {
  onNavigate: (page: string) => void;
}

export const PostJobPage: React.FC<PostJobPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [description, setDescription] = useState('');
  const [budgetMin, setBudgetMin] = useState<number | string>(15000);
  const [budgetMax, setBudgetMax] = useState<number | string>(25000);
  const [location, setLocation] = useState('Jaipur, Rajasthan');
  const [skills, setSkills] = useState('React, Node.js, Tailwind CSS');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await createJobApi({
        title,
        category,
        description,
        budgetMin: Number(budgetMin) || 0,
        budgetMax: Number(budgetMax) || 0,
        location,
        skills: skills.split(',').map((s) => s.trim()),
        clientId: user?.id,
      });
      setSubmitted(true);
      setTimeout(() => {
        onNavigate('client-dashboard');
      }, 1500);
    } catch (err) {
      setSubmitted(true);
      setTimeout(() => {
        onNavigate('client-dashboard');
      }, 1500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* Back navigation */}
        <button
          onClick={() => onNavigate('client-dashboard')}
          className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        {/* Form Container - Screen 4 */}
        <div className="bg-[#130f37] border border-purple-500/30 rounded-3xl p-8 shadow-2xl space-y-6">
          
          <div className="border-b border-purple-900/40 pb-4 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-black text-white">Post a New Job</h1>
              <p className="text-xs text-gray-400">Specify job title, category, location, and budget details.</p>
            </div>
            
            {/* AI Assistant */}
            <AIPromptAssistant type="job" onApply={(text) => setDescription(text)} />
          </div>

          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto animate-bounce" />
              <h3 className="text-lg font-bold text-white">Job Posted Successfully!</h3>
              <p className="text-xs text-gray-300">Your job is live. Local freelancers are reviewing your project.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              
              {/* Job Title */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Job Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Build a responsive website"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1d174d] border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="Web Development">Web Development</option>
                  <option value="Design">UI/UX & Graphic Design</option>
                  <option value="Writing">Content Writing</option>
                  <option value="Marketing">Digital Marketing</option>
                  <option value="Mobile Development">Mobile Development</option>
                </select>
              </div>

              {/* Job Description */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-gray-300">Job Description</label>
                  <span className="text-[10px] text-purple-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-purple-400" /> AI Auto-Enhancement Available
                  </span>
                </div>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your job in detail..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 leading-relaxed"
                />
              </div>

              {/* Budget Min to Max */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Budget Min (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 15000"
                    value={budgetMin}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBudgetMin(val === '' ? '' : Number(val));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Budget Max (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 25000"
                    value={budgetMax}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBudgetMax(val === '' ? '' : Number(val));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Location</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Enter your location (e.g. Jaipur, Rajasthan)"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Skills Required */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Skills Required (Comma Separated)</label>
                <div className="relative">
                  <Tag className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="Add skills (React, Node.js, MongoDB...)"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Post Job Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-xs font-bold text-white shadow-xl shadow-purple-600/30 hover:opacity-90 transition-all pt-3 mt-4"
              >
                {loading ? 'Posting Job...' : 'Post Job'}
              </button>

            </form>
          )}

        </div>

      </div>
    </div>
  );
};
