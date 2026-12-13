import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  MapPin,
  DollarSign,
  ArrowLeft,
  MessageSquare,
  CheckCircle2,
  Award,
  FolderGit2,
  Edit3,
  X,
  Save,
  Briefcase,
  ExternalLink,
  ShieldCheck,
  Camera,
  Upload,
  Image as ImageIcon,
  Plus,
  Trash2,
  FolderPlus,
  Globe,
  Building2,
  Users,
  Check,
  FileText,
  ClipboardList,
  User as UserIcon,
  Phone,
  Code2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { User, PortfolioItem, Contract, Job } from '../types';
import { fetchContractsApi, fetchUserById, fetchJobs } from '../services/api';

interface ProfilePageProps {
  onNavigate: (page: string, extraData?: any) => void;
  targetUser?: User | null;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80',
];

function getInitials(name: string): string {
  if (!name || !name.trim()) return 'TN';
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ onNavigate, targetUser }) => {
  const { user, updateUserProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const portFileInputRef = useRef<HTMLInputElement>(null);

  // Determine if viewing own profile or a target freelancer/user profile
  const isOwnProfile = !targetUser || (user && targetUser.id === user.id);
  const [fetchedTargetUser, setFetchedTargetUser] = useState<User | null>(null);

  useEffect(() => {
    async function loadTargetProfile() {
      if (!isOwnProfile && targetUser?.id) {
        const fullUser = await fetchUserById(targetUser.id);
        if (fullUser) {
          setFetchedTargetUser(fullUser);
        }
      }
    }
    loadTargetProfile();
  }, [targetUser?.id, isOwnProfile]);

  const activeUser = isOwnProfile ? user : (fetchedTargetUser || targetUser);

  // Contracts & Jobs fetch for realistic dynamic stats
  const [userContracts, setUserContracts] = useState<Contract[]>([]);
  const [clientJobs, setClientJobs] = useState<Job[]>([]);

  useEffect(() => {
    async function loadData() {
      if (activeUser?.id) {
        try {
          const [fetchedContracts, allJobs] = await Promise.all([
            fetchContractsApi({ userId: activeUser.id, role: activeUser.role }),
            fetchJobs(),
          ]);
          setUserContracts(fetchedContracts || []);
          if (allJobs) {
            setClientJobs(allJobs.filter((j: Job) => j.clientId === activeUser.id));
          }
        } catch (e) {
          console.error('Error loading profile data:', e);
        }
      }
    }
    loadData();
  }, [activeUser?.id, activeUser?.role]);

  const isClient = activeUser?.role === 'client';

  // Dynamic realistic stats for Freelancers
  const completedContractsCount = userContracts.filter(
    (c) =>
      ['completed', 'Completed'].includes(c.projectStatus) ||
      ['Released', 'released'].includes(c.paymentStatus)
  ).length;

  const contractsEarningsTotal = userContracts
    .filter((c) => ['Released', 'released'].includes(c.paymentStatus))
    .reduce((sum, c) => sum + (Number(c.budget) || 0), 0);

  const completedJobsStat = activeUser?.completedJobs ?? completedContractsCount;
  const totalEarnedStat = activeUser?.earnings ?? contractsEarningsTotal;
  const reviewsCountStat = activeUser?.reviewsCount ?? (isClient ? 12 : 0);
  const ratingStat = activeUser?.rating ?? (isClient ? 4.7 : (reviewsCountStat > 0 ? 5.0 : 0));
  const jobSuccessStat = completedJobsStat > 0 ? '100%' : 'N/A';

  // Dynamic realistic stats for Clients
  const jobsPostedCount = clientJobs.length > 0 ? clientJobs.length : (activeUser?.jobsPosted ?? 12);
  const clientActiveContracts = userContracts.filter(
    (c) =>
      c.projectStatus === 'Active' ||
      c.projectStatus === 'active' ||
      c.projectStatus === 'in_progress' ||
      c.projectStatus === 'In Progress' ||
      c.projectStatus === 'under_review' ||
      c.paymentStatus === 'Held in Escrow' ||
      c.paymentStatus === 'Funded' ||
      c.paymentStatus === 'Waiting for Approval' ||
      c.paymentStatus === 'waiting_for_approval'
  ).length;
  const activeProjectsCount = clientActiveContracts > 0 ? clientActiveContracts : (activeUser?.activeProjects ?? 3);
  const completedProjectsCount = completedContractsCount > 0 ? completedContractsCount : (activeUser?.completedProjects ?? 8);
  const savedFreelancersCount = activeUser?.savedFreelancersCount ?? 5;

  // Client Details derived from actual profile data
  const clientName = activeUser?.name || 'Chavi Maheshwari';
  const clientCompanyRole =
    activeUser?.companyRole ||
    (activeUser?.title?.includes('|') ? activeUser.title.split('|')[0].trim() : activeUser?.title) ||
    'Founder & CEO';
  const clientCompanyName =
    activeUser?.companyName ||
    (activeUser?.title?.includes('|') ? activeUser.title.split('|')[1].trim() : '') ||
    'TechNova Solutions';
  const clientLocation = activeUser?.location || 'Jaipur, Rajasthan';
  const clientBio =
    activeUser?.bio ||
    'We build innovative digital solutions and are always looking for skilled developers, designers and creative talent.';
  const clientAbout =
    activeUser?.about ||
    activeUser?.bio ||
    'We are a technology company focused on building scalable web and mobile applications. We work with talented freelancers to bring our ideas to life and create meaningful digital experiences.';
  const clientIndustry = activeUser?.industry || 'Software Development';
  const clientCompanySize = activeUser?.companySize || '11 - 50 employees';
  const clientWebsite = activeUser?.website || 'www.technova.com';
  const clientPhone = activeUser?.phone || '+91 98765 43210';
  const clientSkills =
    activeUser?.skills && activeUser.skills.length > 0
      ? activeUser.skills
      : ['React', 'Node.js', 'MongoDB', 'UI/UX Design', 'Python', 'AWS'];
  const companyInitials = getInitials(clientCompanyName);
  const websiteUrl = clientWebsite.startsWith('http') ? clientWebsite : `https://${clientWebsite}`;

  // General Profile Object
  const profile = {
    id: activeUser?.id || 'u-default',
    name: activeUser?.name || (isClient ? 'Chavi Maheshwari' : 'Registered User'),
    role: activeUser?.role || 'freelancer',
    title:
      activeUser?.title ||
      (isClient ? `${clientCompanyRole} | ${clientCompanyName}` : 'Freelance Developer'),
    location: activeUser?.location || 'Jaipur, Rajasthan',
    rating: ratingStat,
    reviewsCount: reviewsCountStat,
    avatar: activeUser?.avatar || '',
    bio: activeUser?.bio || (isClient ? clientBio : 'Experienced professional on SkillSphere.'),
    skills:
      activeUser?.skills && activeUser.skills.length > 0
        ? activeUser.skills
        : isClient
        ? clientSkills
        : ['JavaScript', 'React', 'Node.js', 'Tailwind CSS', 'TypeScript'],
    earnings: totalEarnedStat,
    completedJobs: completedJobsStat,
    isVerified: activeUser?.isVerified ?? true,
    companyName: clientCompanyName,
  };

  // Profile Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editCompanyRole, setEditCompanyRole] = useState('');
  const [editCompanyName, setEditCompanyName] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [editCompanySize, setEditCompanySize] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAbout, setEditAbout] = useState('');
  const [editSkills, setEditSkills] = useState('');
  const [editAvatar, setEditAvatar] = useState('');

  // Skills Editor Modal State (for client "Edit Skills" button)
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [skillsModalList, setSkillsModalList] = useState<string[]>([]);
  const [newSkillTag, setNewSkillTag] = useState('');

  // Portfolio Item Modal State (for freelancers)
  const [showPortfolioModal, setShowPortfolioModal] = useState(false);
  const [editingPortIndex, setEditingPortIndex] = useState<number | null>(null);
  const [portTitle, setPortTitle] = useState('');
  const [portCategory, setPortCategory] = useState('Web Development');
  const [portDescription, setPortDescription] = useState('');
  const [portImage, setPortImage] = useState('');
  const [portLink, setPortLink] = useState('');

  const portfolioList: PortfolioItem[] = activeUser?.portfolio || [];

  const openEditModal = () => {
    if (!isOwnProfile) return;
    setEditName(activeUser?.name || '');
    setEditLocation(activeUser?.location || 'Jaipur, Rajasthan');
    setEditAvatar(activeUser?.avatar || '');
    setEditBio(
      activeUser?.bio ||
        (isClient
          ? 'We build innovative digital solutions and are always looking for skilled developers, designers and creative talent.'
          : 'Experienced professional on SkillSphere.')
    );
    setEditSkills(
      activeUser?.skills && activeUser.skills.length > 0
        ? activeUser.skills.join(', ')
        : isClient
        ? 'React, Node.js, MongoDB, UI/UX Design, Python, AWS'
        : 'JavaScript, React, Node.js, Tailwind CSS'
    );

    if (isClient) {
      setEditCompanyRole(clientCompanyRole);
      setEditCompanyName(clientCompanyName);
      setEditIndustry(clientIndustry);
      setEditCompanySize(clientCompanySize);
      setEditWebsite(clientWebsite);
      setEditPhone(clientPhone);
      setEditAbout(clientAbout);
    } else {
      setEditTitle(activeUser?.title || 'Freelance Developer');
    }

    setIsEditing(true);
  };

  const openSkillsModal = () => {
    setSkillsModalList([...clientSkills]);
    setNewSkillTag('');
    setShowSkillsModal(true);
  };

  const handleAddSkillTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkillTag.trim();
    if (trimmed && !skillsModalList.includes(trimmed)) {
      setSkillsModalList((prev) => [...prev, trimmed]);
      setNewSkillTag('');
    }
  };

  const handleRemoveSkillTag = (tagToRemove: string) => {
    setSkillsModalList((prev) => prev.filter((s) => s !== tagToRemove));
  };

  const handleSaveSkillsModal = async () => {
    await updateUserProfile({
      skills: skillsModalList,
    });
    setShowSkillsModal(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit. Please choose a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setEditAvatar(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePortFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit. Please choose a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setPortImage(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArray = editSkills.split(',').map((s) => s.trim()).filter(Boolean);

    if (isClient) {
      const formattedTitle = editCompanyName ? `${editCompanyRole} | ${editCompanyName}` : editCompanyRole;
      await updateUserProfile({
        name: editName.trim(),
        title: formattedTitle,
        companyRole: editCompanyRole.trim(),
        companyName: editCompanyName.trim(),
        industry: editIndustry.trim(),
        companySize: editCompanySize.trim(),
        website: editWebsite.trim(),
        phone: editPhone.trim(),
        location: editLocation.trim(),
        bio: editBio.trim(),
        about: editAbout.trim(),
        skills: skillsArray,
        avatar: editAvatar.trim() || activeUser?.avatar,
      });
    } else {
      await updateUserProfile({
        name: editName.trim(),
        title: editTitle.trim(),
        location: editLocation.trim(),
        bio: editBio.trim(),
        skills: skillsArray,
        avatar: editAvatar.trim() || activeUser?.avatar,
      });
    }
    setIsEditing(false);
  };

  // Portfolio Handlers for Freelancer
  const openAddPortfolioModal = () => {
    setEditingPortIndex(null);
    setPortTitle('');
    setPortCategory('Web Development');
    setPortDescription('');
    setPortImage('');
    setPortLink('');
    setShowPortfolioModal(true);
  };

  const openEditPortfolioModal = (index: number) => {
    const item = portfolioList[index];
    if (!item) return;
    setEditingPortIndex(index);
    setPortTitle(item.title || '');
    setPortCategory(item.category || 'Web Development');
    setPortDescription(item.description || '');
    setPortImage(item.image || '');
    setPortLink(item.link || '');
    setShowPortfolioModal(true);
  };

  const handleSavePortfolioItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portTitle.trim()) {
      alert('Please enter a project title.');
      return;
    }

    const newItem: PortfolioItem = {
      id:
        editingPortIndex !== null && portfolioList[editingPortIndex]
          ? portfolioList[editingPortIndex].id
          : `port-${Date.now()}`,
      title: portTitle.trim(),
      category: portCategory.trim() || 'Web Development',
      description: portDescription.trim(),
      image:
        portImage.trim() ||
        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80',
      link: portLink.trim() || undefined,
      tags: [],
    };

    const updatedList = [...portfolioList];
    if (editingPortIndex !== null) {
      updatedList[editingPortIndex] = newItem;
    } else {
      updatedList.push(newItem);
    }

    await updateUserProfile({ portfolio: updatedList });
    setShowPortfolioModal(false);
  };

  const handleDeletePortfolioItem = async (index: number) => {
    if (window.confirm('Are you sure you want to remove this portfolio item?')) {
      const updatedList = portfolioList.filter((_, idx) => idx !== index);
      await updateUserProfile({ portfolio: updatedList });
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a22] text-white py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-7">
        
        {/* Top Header & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() =>
              onNavigate(
                isOwnProfile
                  ? isClient
                    ? 'client-dashboard'
                    : 'freelancer-dashboard'
                  : 'job-proposals'
              )
            }
            className="flex items-center gap-2 text-xs text-purple-300 hover:text-white font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />{' '}
            {isOwnProfile ? 'Back to Dashboard' : 'Back to Proposals'}
          </button>

          <div className="flex items-center gap-3">
            {!isOwnProfile ? (
              <>
                <button
                  onClick={() =>
                    onNavigate('chat', {
                      id: profile.id,
                      name: profile.name,
                      avatar: profile.avatar,
                      status: 'Online',
                      lastMessage: `Inquiry for ${profile.companyName || profile.title}`,
                      lastMessageTime: 'Just now',
                      unreadCount: 0,
                    })
                  }
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-900/60 border border-purple-800/40 text-xs font-bold text-purple-200 hover:text-white transition-all shadow-md"
                >
                  <MessageSquare className="w-4 h-4 text-purple-400" /> Send Message
                </button>

                {user?.role === 'client' && !isClient && (
                  <button
                    onClick={() => onNavigate('job-proposals')}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-bold text-white shadow-lg transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Hire Freelancer
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={openEditModal}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                <Edit3 className="w-4 h-4" /> Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* -------------------------------------------------------------------- */}
        {/* CLIENT PROFILE VIEW (Matching Reference Image Exactly)               */}
        {/* -------------------------------------------------------------------- */}
        {isClient ? (
          <>
            {/* HERO CARD: Client Info & Company Box */}
            <div className="bg-[#120e38] border border-purple-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                
                {/* Left Column: Avatar + Client Header + Quote */}
                <div className="lg:col-span-7 xl:col-span-8 flex flex-col justify-between space-y-4">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
                    
                    {/* Avatar Container with Office/Building Icon & Verified Badge */}
                    <div className="relative group shrink-0">
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-tr from-[#1b154a] to-[#281b61] border-2 border-purple-400/40 flex items-center justify-center p-3 shadow-xl">
                        {profile.avatar &&
                        !profile.avatar.includes('photo-1535713875002') &&
                        !profile.avatar.includes('photo-1580489944761') ? (
                          <img
                            src={profile.avatar}
                            alt={clientName}
                            className="w-full h-full object-cover rounded-xl"
                          />
                        ) : (
                          <Building2 className="w-12 h-12 text-purple-300" />
                        )}
                      </div>
                      
                      {/* Green Verified Badge */}
                      <span
                        className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full ring-2 ring-[#120e38] shadow-md flex items-center justify-center"
                        title="Verified Client"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    </div>

                    {/* Name, Role Badge, Position, Location, Company Link */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-black text-white">{clientName}</h1>
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-900/80 text-purple-200 border border-purple-700/50 text-[11px] font-bold">
                          Client
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-purple-200 font-semibold">
                        {clientCompanyRole} | {clientCompanyName}
                      </p>

                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-gray-300 pt-1">
                        <span className="flex items-center gap-1.5 text-gray-300">
                          <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" /> {clientLocation}
                        </span>
                        <span className="flex items-center gap-1.5 text-purple-300 font-medium">
                          <Building2 className="w-3.5 h-3.5 text-purple-400 shrink-0" /> {clientCompanyName}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quote / Bio Box */}
                  <div className="bg-[#0b0826] border border-purple-900/50 rounded-2xl p-4 text-xs text-gray-300 italic leading-relaxed">
                    "{clientBio}"
                  </div>
                </div>

                {/* Right Column: Company Box */}
                <div className="lg:col-span-5 xl:col-span-4 bg-[#0e0a2d] border border-purple-900/50 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-inner">
                  <div className="flex items-center gap-3 border-b border-purple-900/40 pb-3">
                    <div className="w-12 h-12 rounded-xl bg-purple-950/90 border border-purple-800/60 flex items-center justify-center font-black text-white text-base shadow-md shrink-0">
                      {companyInitials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-white">{clientCompanyName}</h3>
                        <span className="px-2 py-0.5 rounded-full bg-purple-950 text-gray-300 border border-purple-800/40 text-[10px] font-medium">
                          Company
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs text-gray-300">
                    <div className="flex items-center gap-2.5">
                      <Briefcase className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>{clientIndustry}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>{clientCompanySize}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Globe className="w-4 h-4 text-purple-400 shrink-0" />
                      <a
                        href={websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-purple-300 hover:text-white hover:underline truncate"
                      >
                        {clientWebsite}
                      </a>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>{clientLocation}</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* 4 STAT CARDS ROW */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-purple-950/80 border border-purple-800/50 flex items-center justify-center text-purple-400 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-gray-400 font-medium block">Jobs Posted</span>
                  <span className="text-2xl font-black text-white">{jobsPostedCount}</span>
                </div>
              </div>

              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-teal-950/80 border border-teal-800/50 flex items-center justify-center text-teal-400 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-gray-400 font-medium block">Active Projects</span>
                  <span className="text-2xl font-black text-white">{activeProjectsCount}</span>
                </div>
              </div>

              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-amber-950/80 border border-amber-800/50 flex items-center justify-center text-amber-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-gray-400 font-medium block">Completed Projects</span>
                  <span className="text-2xl font-black text-white">{completedProjectsCount}</span>
                </div>
              </div>

              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-fuchsia-950/80 border border-fuchsia-800/50 flex items-center justify-center text-fuchsia-400 shrink-0">
                  <Star className="w-5 h-5 fill-fuchsia-400" />
                </div>
                <div>
                  <span className="text-xs text-gray-400 font-medium block">Client Rating</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-white">{ratingStat.toFixed(1)}</span>
                    <span className="text-xs text-gray-400">({reviewsCountStat} Reviews)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SKILLS & EXPERTISE SECTION */}
            <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-purple-400" /> Skills & Expertise
                </h3>
                {isOwnProfile && (
                  <button
                    onClick={openSkillsModal}
                    className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Skills
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {clientSkills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-4 py-2 rounded-xl bg-purple-950/90 text-purple-200 border border-purple-800/50 text-xs font-semibold shadow-xs"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* ABOUT SECTION */}
            <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-6 space-y-3 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-purple-400" /> About
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed font-normal">
                {clientAbout}
              </p>
            </div>

            {/* COMPANY DETAILS SECTION */}
            <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-purple-400" /> Company Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-8 text-xs">
                <div className="space-y-3">
                  <div className="grid grid-cols-[110px_10px_1fr] items-center">
                    <span className="text-gray-400 font-medium">Company Name</span>
                    <span className="text-gray-400">:</span>
                    <span className="text-white font-semibold">{clientCompanyName}</span>
                  </div>
                  <div className="grid grid-cols-[110px_10px_1fr] items-center">
                    <span className="text-gray-400 font-medium">Industry</span>
                    <span className="text-gray-400">:</span>
                    <span className="text-white font-semibold">{clientIndustry}</span>
                  </div>
                  <div className="grid grid-cols-[110px_10px_1fr] items-center">
                    <span className="text-gray-400 font-medium">Company Size</span>
                    <span className="text-gray-400">:</span>
                    <span className="text-white font-semibold">{clientCompanySize}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-[90px_10px_1fr] items-center">
                    <span className="text-gray-400 font-medium">Website</span>
                    <span className="text-gray-400">:</span>
                    <a
                      href={websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:text-purple-300 hover:underline font-semibold truncate"
                    >
                      {clientWebsite}
                    </a>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr] items-center">
                    <span className="text-gray-400 font-medium">Location</span>
                    <span className="text-gray-400">:</span>
                    <span className="text-white font-semibold">{clientLocation}</span>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr] items-center">
                    <span className="text-gray-400 font-medium">Contact</span>
                    <span className="text-gray-400">:</span>
                    <span className="text-white font-semibold">{clientPhone}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM ACTION CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-800/50 flex items-center justify-center text-purple-400 shrink-0">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 font-medium block">Posted Jobs</span>
                    <span className="text-xl font-black text-white">{jobsPostedCount}</span>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('client-dashboard')}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white ml-auto transition-all shadow-md"
                >
                  View
                </button>
              </div>

              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-950/80 border border-teal-800/50 flex items-center justify-center text-teal-400 shrink-0">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 font-medium block">Active Projects</span>
                    <span className="text-xl font-black text-white">{activeProjectsCount}</span>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('client-dashboard')}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white ml-auto transition-all shadow-md"
                >
                  View
                </button>
              </div>

              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-950/80 border border-indigo-800/50 flex items-center justify-center text-indigo-400 shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 font-medium block">Saved Freelancers</span>
                    <span className="text-xl font-black text-white">{savedFreelancersCount}</span>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('client-dashboard')}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white ml-auto transition-all shadow-md"
                >
                  View
                </button>
              </div>

              <div className="bg-[#120e38] border border-purple-900/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-fuchsia-950/80 border border-fuchsia-800/50 flex items-center justify-center text-fuchsia-400 shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 font-medium block">Reviews</span>
                    <span className="text-xl font-black text-white">{reviewsCountStat}</span>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('client-dashboard')}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white ml-auto transition-all shadow-md"
                >
                  View
                </button>
              </div>
            </div>
          </>
        ) : (
          /* ------------------------------------------------------------------ */
          /* FREELANCER PROFILE VIEW (Preserved for Freelancers)                */
          /* ------------------------------------------------------------------ */
          <>
            {/* PROFILE HERO CARD */}
            <div className="bg-[#130f37] border border-purple-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6 relative z-10 text-center md:text-left">
                <div className="relative group">
                  <img
                    src={
                      profile.avatar ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={profile.name}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover ring-4 ring-purple-500/40 shadow-2xl"
                  />
                  {isOwnProfile && (
                    <button
                      onClick={openEditModal}
                      className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1.5 backdrop-blur-xs"
                      title="Update Profile Photo"
                    >
                      <Camera className="w-5 h-5 text-purple-300" />
                    </button>
                  )}
                  {profile.isVerified && (
                    <span
                      className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full ring-2 ring-[#130f37]"
                      title="Verified Specialist"
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                  )}
                </div>

                <div className="flex-1 space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <h1 className="text-2xl font-black text-white">{profile.name}</h1>
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800/40 text-[10px] font-bold capitalize">
                        {profile.role}
                      </span>
                      {!isOwnProfile && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/40 text-[10px] font-bold">
                          Available for Hire
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-purple-300 font-semibold mt-0.5">{profile.title}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-gray-300">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-purple-400" /> {profile.location}
                    </span>
                    <span className="flex items-center gap-1 text-yellow-400 font-bold">
                      <Star className="w-3.5 h-3.5 fill-yellow-400" />{' '}
                      {reviewsCountStat > 0
                        ? `${profile.rating.toFixed(1)} (${reviewsCountStat} reviews)`
                        : 'New Freelancer'}
                    </span>
                  </div>

                  <p className="text-xs text-gray-300 leading-relaxed bg-purple-950/40 p-4 rounded-xl border border-purple-900/40">
                    "{profile.bio}"
                  </p>
                </div>
              </div>

              {/* STATS STRIP FOR FREELANCERS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-purple-900/40 text-center">
                <div className="p-3 bg-purple-950/30 rounded-2xl border border-purple-900/30">
                  <span className="text-xs text-gray-400 block">Jobs Completed</span>
                  <span className="text-lg font-black text-white">{profile.completedJobs}</span>
                </div>

                <div className="p-3 bg-purple-950/30 rounded-2xl border border-purple-900/30">
                  <span className="text-xs text-gray-400 block">Rating Score</span>
                  <span className="text-lg font-black text-yellow-400">
                    {reviewsCountStat > 0 ? `${profile.rating.toFixed(1)} / 5.0` : 'New'}
                  </span>
                </div>

                <div className="p-3 bg-purple-950/30 rounded-2xl border border-purple-900/30">
                  <span className="text-xs text-gray-400 block">Total Earned</span>
                  <span className="text-lg font-black text-emerald-400">
                    ₹{profile.earnings.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="p-3 bg-purple-950/30 rounded-2xl border border-purple-900/30">
                  <span className="text-xs text-gray-400 block">Job Success</span>
                  <span className="text-lg font-black text-purple-300">{jobSuccessStat}</span>
                </div>
              </div>
            </div>

            {/* SKILLS SECTION FOR FREELANCERS */}
            <div className="bg-[#130f37] border border-purple-900/40 rounded-3xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-400" /> Skills & Expertise
              </h3>

              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3.5 py-1.5 rounded-xl bg-purple-950 text-purple-200 border border-purple-800/40 text-xs font-semibold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* PORTFOLIO / WORK SAMPLES FOR FREELANCERS */}
            <div className="bg-[#130f37] border border-purple-900/40 rounded-3xl p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FolderGit2 className="w-4 h-4 text-purple-400" /> Featured Portfolio Work
                </h3>
                {isOwnProfile && (
                  <button
                    onClick={openAddPortfolioModal}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </button>
                )}
              </div>

              {portfolioList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {portfolioList.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="bg-[#0e0a2d] border border-purple-900/40 rounded-2xl overflow-hidden shadow-lg space-y-3 p-3 flex flex-col justify-between group relative"
                    >
                      <div className="space-y-3">
                        <div className="relative overflow-hidden rounded-xl h-36 bg-purple-950/50">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80';
                            }}
                          />
                          {item.link && (
                            <a
                              href={item.link.startsWith('http') ? item.link : `https://${item.link}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-purple-600 text-white transition-all shadow-md"
                              title="View Live Project / Repository"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] text-purple-400 font-bold block capitalize">
                            {item.category}
                          </span>
                          <h4 className="text-xs font-bold text-white line-clamp-1">{item.title}</h4>
                          <p className="text-[11px] text-gray-400 line-clamp-3 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {isOwnProfile && (
                        <div className="pt-2 border-t border-purple-900/30 flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditPortfolioModal(idx)}
                            className="p-1.5 rounded-lg bg-purple-900/50 hover:bg-purple-800 text-purple-200 hover:text-white transition-colors text-xs flex items-center gap-1 font-semibold"
                            title="Edit Project"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={() => handleDeletePortfolioItem(idx)}
                            className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 hover:text-white transition-colors text-xs flex items-center gap-1 font-semibold"
                            title="Delete Project"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 rounded-2xl bg-[#0e0a2d] border border-dashed border-purple-900/60 text-center space-y-3">
                  <FolderGit2 className="w-10 h-10 text-purple-400/60 mx-auto" />
                  <h4 className="text-sm font-bold text-white">
                    {isOwnProfile ? 'No portfolio projects added yet' : 'No portfolio work listed'}
                  </h4>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                    {isOwnProfile
                      ? 'Add your real projects, live demo links, and work samples to showcase your skills to clients.'
                      : 'This freelancer has not added any featured portfolio items yet.'}
                  </p>
                  {isOwnProfile && (
                    <button
                      onClick={openAddPortfolioModal}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Add Your First Project
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}

      </div>

      {/* ---------------------------------------------------------------------- */}
      {/* EDIT PROFILE MODAL (Smart Form for both Clients & Freelancers)          */}
      {/* ---------------------------------------------------------------------- */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-lg bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-purple-400" />
                {isClient ? 'Edit Client Profile & Company Details' : 'Edit Your Profile'}
              </h3>
              <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs max-h-[80vh] overflow-y-auto pr-1.5">
              
              {/* Profile Photo / Company Logo */}
              <div className="bg-purple-950/40 p-3 rounded-xl border border-purple-900/50 space-y-3">
                <label className="block font-bold text-gray-200 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-purple-400" />
                  {isClient ? 'Profile / Company Logo' : 'Profile Photo'}
                </label>

                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-purple-950 border border-purple-700/50 flex items-center justify-center overflow-hidden shrink-0">
                    {editAvatar ? (
                      <img src={editAvatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : isClient ? (
                      <Building2 className="w-7 h-7 text-purple-300" />
                    ) : (
                      <UserIcon className="w-7 h-7 text-purple-300" />
                    )}
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-purple-900/80 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/50 text-[11px] font-bold flex items-center gap-1.5 transition-all"
                    >
                      <Upload className="w-3.5 h-3.5 text-purple-400" /> Upload Image
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <p className="text-[10px] text-gray-400">Supports PNG, JPG, GIF up to 5MB</p>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Image URL (Optional)</label>
                  <input
                    type="url"
                    value={editAvatar}
                    onChange={(e) => setEditAvatar(e.target.value)}
                    placeholder="https://example.com/logo.jpg"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-purple-950 border border-purple-800/40 text-[11px] text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Client-Specific Fields */}
              {isClient ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-300 mb-1">Position / Role *</label>
                      <input
                        type="text"
                        required
                        value={editCompanyRole}
                        onChange={(e) => setEditCompanyRole(e.target.value)}
                        placeholder="e.g. Founder & CEO"
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-300 mb-1">Company Name *</label>
                      <input
                        type="text"
                        required
                        value={editCompanyName}
                        onChange={(e) => setEditCompanyName(e.target.value)}
                        placeholder="e.g. TechNova Solutions"
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-300 mb-1">Industry</label>
                      <input
                        type="text"
                        value={editIndustry}
                        onChange={(e) => setEditIndustry(e.target.value)}
                        placeholder="e.g. Software Development"
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-300 mb-1">Company Size</label>
                      <input
                        type="text"
                        value={editCompanySize}
                        onChange={(e) => setEditCompanySize(e.target.value)}
                        placeholder="e.g. 11 - 50 employees"
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-gray-300 mb-1">Website</label>
                      <input
                        type="text"
                        value={editWebsite}
                        onChange={(e) => setEditWebsite(e.target.value)}
                        placeholder="e.g. www.technova.com"
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-300 mb-1">Contact Phone</label>
                      <input
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Location</label>
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="e.g. Jaipur, Rajasthan"
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Short Quote / Mission</label>
                    <textarea
                      rows={2}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder="e.g. We build innovative digital solutions..."
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">About Company</label>
                    <textarea
                      rows={3}
                      value={editAbout}
                      onChange={(e) => setEditAbout(e.target.value)}
                      placeholder="Describe what your company does and what talents you look for..."
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </>
              ) : (
                /* Freelancer Specific Fields */
                <>
                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Professional Title</label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="e.g. Full Stack Developer"
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Location</label>
                    <input
                      type="text"
                      required
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="e.g. Jaipur, Rajasthan"
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-300 mb-1">Bio / Overview</label>
                    <textarea
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder="Describe your background..."
                      className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </>
              )}

              {/* Skills (Comma-Separated) */}
              <div>
                <label className="block font-semibold text-gray-300 mb-1">
                  {isClient ? 'Technologies & Skills Hired For (Comma-Separated)' : 'Skills & Expertise (Comma-Separated)'}
                </label>
                <input
                  type="text"
                  value={editSkills}
                  onChange={(e) => setEditSkills(e.target.value)}
                  placeholder="React, Node.js, MongoDB, UI/UX Design, Python, AWS"
                  className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Form Actions */}
              <div className="pt-3 border-t border-purple-900/40 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 text-xs font-semibold hover:bg-purple-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* QUICK SKILLS EDITOR MODAL                                              */}
      {/* ---------------------------------------------------------------------- */}
      {showSkillsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-purple-400" /> Edit Skills & Expertise
              </h3>
              <button onClick={() => setShowSkillsModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[11px] text-gray-400 block mb-2 font-medium">
                  Current Skills (Click 'x' to remove):
                </span>
                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1 bg-purple-950/40 rounded-xl border border-purple-900/50">
                  {skillsModalList.length === 0 ? (
                    <span className="text-xs text-gray-500 p-2">No skills added yet</span>
                  ) : (
                    skillsModalList.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-900/70 border border-purple-700/50 text-purple-200 text-xs font-semibold"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkillTag(skill)}
                          className="hover:text-rose-400 text-gray-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Add New Skill Tag Form */}
              <form onSubmit={handleAddSkillTag} className="flex gap-2">
                <input
                  type="text"
                  value={newSkillTag}
                  onChange={(e) => setNewSkillTag(e.target.value)}
                  placeholder="e.g. Next.js, Docker, AI..."
                  className="flex-1 px-3 py-2 rounded-xl bg-purple-950 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-purple-800 hover:bg-purple-700 text-white font-bold text-xs"
                >
                  Add
                </button>
              </form>

              <div className="pt-3 border-t border-purple-900/40 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSkillsModal(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 text-xs font-semibold hover:bg-purple-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSkillsModal}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Save Skills
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* ADD / EDIT PORTFOLIO ITEM MODAL (Freelancers only)                      */}
      {/* ---------------------------------------------------------------------- */}
      {showPortfolioModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md bg-[#120e38] border border-purple-500/40 rounded-2xl p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between border-b border-purple-900/40 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-purple-400" />
                {editingPortIndex !== null ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
              </h3>
              <button
                onClick={() => setShowPortfolioModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSavePortfolioItem}
              className="space-y-3 text-xs max-h-[80vh] overflow-y-auto pr-1"
            >
              <div>
                <label className="block font-semibold text-gray-300 mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={portTitle}
                  onChange={(e) => setPortTitle(e.target.value)}
                  placeholder="e.g. E-Commerce Platform Redesign"
                  className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Category</label>
                <select
                  value={portCategory}
                  onChange={(e) => setPortCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14103f] border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="Web Development">Web Development</option>
                  <option value="Mobile Application">Mobile Application</option>
                  <option value="UI/UX & Design">UI/UX & Design</option>
                  <option value="AI & Machine Learning">AI & Machine Learning</option>
                  <option value="Backend & APIs">Backend & APIs</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Project Description</label>
                <textarea
                  rows={3}
                  value={portDescription}
                  onChange={(e) => setPortDescription(e.target.value)}
                  placeholder="Briefly describe what you built, technologies used, and key outcomes..."
                  className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Project Image Selection & Upload */}
              <div className="bg-purple-950/40 p-3 rounded-xl border border-purple-900/50 space-y-3">
                <label className="block font-bold text-gray-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-purple-400" /> Project Screenshot / Cover
                </label>

                {portImage && (
                  <img
                    src={portImage}
                    alt="Preview"
                    className="w-full h-32 object-cover rounded-xl border border-purple-800/40 shadow-md"
                  />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => portFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-purple-900/80 hover:bg-purple-800 text-purple-200 hover:text-white border border-purple-700/50 text-[11px] font-bold flex items-center gap-1.5 transition-all"
                  >
                    <Upload className="w-3.5 h-3.5 text-purple-400" /> Upload Image File
                  </button>
                  <input
                    ref={portFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePortFileChange}
                    className="hidden"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 block mb-1">Or Image Web URL</label>
                  <input
                    type="url"
                    value={portImage}
                    onChange={(e) => setPortImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-purple-950 border border-purple-800/40 text-[11px] text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">
                  Project Link / Live Demo (Optional)
                </label>
                <input
                  type="text"
                  value={portLink}
                  onChange={(e) => setPortLink(e.target.value)}
                  placeholder="https://github.com/username/project or https://myproject.com"
                  className="w-full px-3 py-2 rounded-xl bg-purple-950/60 border border-purple-800/40 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPortfolioModal(false)}
                  className="px-4 py-2 rounded-xl bg-purple-950 text-gray-300 text-xs font-semibold hover:bg-purple-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
