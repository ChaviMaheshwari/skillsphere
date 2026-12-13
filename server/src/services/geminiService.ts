import { GoogleGenAI } from '@google/genai';
import { Milestone } from '../../src/types';

let aiClient: GoogleGenAI | null = null;

function getAIClient(): { ai: GoogleGenAI; key: string } | null {
  const currentKey = process.env.GEMINI_API_KEY || '';
  if (!currentKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: currentKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return { ai: aiClient, key: currentKey };
}

/**
 * Smart local heuristic for job matching score calculation based on skill overlap
 */
export function calculateLocalMatchScore(jobDescription: string, jobSkills: string[] = [], freelancerSkills: string[] = []): number {
  const descLower = jobDescription.toLowerCase();
  const lowerFreelancerSkills = freelancerSkills.map((s) => s.toLowerCase());

  let matchedCount = 0;
  // Check overlap with job explicitly required skills
  jobSkills.forEach((skill) => {
    if (lowerFreelancerSkills.some((fs) => fs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(fs))) {
      matchedCount += 2;
    }
  });

  // Check description text for freelancer skills
  lowerFreelancerSkills.forEach((fs) => {
    if (fs && descLower.includes(fs)) {
      matchedCount += 1;
    }
  });

  const baseScore = 72;
  const calculated = baseScore + matchedCount * 5;
  return Math.min(98, Math.max(68, calculated));
}

/**
 * AI-powered Job Match calculation comparing freelancer skills & location with job requirements
 */
export async function calculateAIMatchScore(
  jobDescription: string,
  freelancerSkills: string[],
  jobSkills: string[] = []
): Promise<number> {
  const localScore = calculateLocalMatchScore(jobDescription, jobSkills, freelancerSkills);

  const clientInfo = getAIClient();
  if (!clientInfo) {
    return localScore;
  }

  try {
    const prompt = `You are SkillSphere's AI Job Match Engine.
Analyze the job description and the freelancer's skills.
Return ONLY a JSON object with a single integer property "matchScore" between 60 and 99 representing the match percentage.

Job Description: "${jobDescription.slice(0, 300)}"
Freelancer Skills: ${freelancerSkills.join(', ')}`;

    const response = await clientInfo.ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '';
    const parsed = JSON.parse(text);
    return parsed.matchScore || localScore;
  } catch (error: any) {
    if (error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('429')) {
      console.warn('Gemini API quota exceeded or rate limited. Using local AI match engine fallback.');
    } else {
      console.error('Error in calculateAIMatchScore:', error?.message || error);
    }
    return localScore;
  }
}

/**
 * Enhance Job Description using Gemini AI
 */
export async function enhanceJobDescription(title: string, rawDescription: string, skills: string[]): Promise<string> {
  const clientInfo = getAIClient();
  if (!clientInfo) {
    return `${rawDescription}\n\nKey Requirements:\n- Expertise in ${skills.join(', ')}\n- Clean, responsive code and timely delivery.\n- Clear communication throughout the project.`;
  }

  try {
    const prompt = `You are an expert tech recruiter on SkillSphere freelance marketplace.
Enhance and structure this job posting to attract high-quality freelancers.

Job Title: ${title}
Raw Description: ${rawDescription}
Skills Required: ${skills.join(', ')}

Provide a clear, formatted, high-impact job description with objective, scope, and key deliverables. Return as plain markdown text.`;

    const response = await clientInfo.ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    });

    return response.text || rawDescription;
  } catch (error: any) {
    if (error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('429')) {
      console.warn('Gemini API quota exceeded during job enhancement. Falling back to default format.');
    } else {
      console.error('Error enhancing job description:', error?.message || error);
    }
    return `${rawDescription}\n\n### Key Deliverables & Scope\n- Professional implementation using ${skills.join(', ') || 'modern best practices'}.\n- Timely completion with modular code architecture.\n- Active communication and project updates.`;
  }
}

/**
 * Generate AI proposal draft for freelancers
 */
export async function generateAIProposal(jobTitle: string, jobDescription: string, freelancerName: string, freelancerSkills: string[]): Promise<string> {
  const clientInfo = getAIClient();
  if (!clientInfo) {
    return `Hi, I am ${freelancerName}, a professional developer skilled in ${freelancerSkills.slice(0, 3).join(', ')}. I read your job details for "${jobTitle}" and I am confident I can deliver high quality work within your deadline. Let us discuss the requirements further.`;
  }

  try {
    const prompt = `Write a persuasive, concise 3-paragraph freelance proposal for the following job posting:

Job Title: ${jobTitle}
Job Description: ${jobDescription}
Freelancer Name: ${freelancerName}
Freelancer Skills: ${freelancerSkills.join(', ')}

Tone: Professional, enthusiastic, focused on deliverables and solving the client's problem.`;

    const response = await clientInfo.ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    });

    return response.text || 'Proposal generated successfully.';
  } catch (error: any) {
    if (error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('429')) {
      console.warn('Gemini API quota exceeded during proposal generation. Falling back to template.');
    } else {
      console.error('Error generating AI proposal:', error?.message || error);
    }
    return `Dear Client,\n\nI am ${freelancerName}, an experienced developer specializing in ${freelancerSkills.join(', ')}.\n\nAfter reviewing your requirements for "${jobTitle}", I am confident in my ability to deliver an exceptional result. I focus on clean code, timely delivery, and proactive communication.\n\nI would welcome the opportunity to discuss your goals in detail. Looking forward to working together!`;
  }
}

/**
 * Category-based Milestone Templates Generator (Fast, deterministic & local fallback)
 */
export function getCategoryMilestones(
  category?: string,
  jobTitle?: string,
  jobDescription?: string,
  skills: string[] = [],
  contractBudget: number | string = 25000,
  contractId?: string
): Milestone[] {
  const total = Number(contractBudget) || 25000;
  const m1Amount = Math.round(total * 0.3);
  const m2Amount = Math.round(total * 0.4);
  const m3Amount = total - m1Amount - m2Amount;

  const now = new Date();
  const d1 = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const d2 = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const d3 = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const cId = contractId || 'c';

  const normCat = (category || '').toLowerCase();
  const text = `${category || ''} ${jobTitle || ''} ${jobDescription || ''} ${skills.join(' ')}`.toLowerCase();

  let detected = '';
  if (normCat.includes('mobile')) detected = 'mobile';
  else if (normCat.includes('video') || normCat.includes('animation')) detected = 'video';
  else if (normCat.includes('writing') || normCat.includes('content') || normCat.includes('translation')) detected = 'writing';
  else if (normCat.includes('marketing') || normCat.includes('seo')) detected = 'marketing';
  else if (normCat.includes('data') || normCat.includes('ai')) detected = 'data';
  else if (normCat.includes('devops') || normCat.includes('cloud')) detected = 'devops';
  else if (normCat.includes('design')) detected = 'design';
  else if (normCat.includes('web')) detected = 'web';

  if (!detected) {
    if (/\b(mobile|android|ios|flutter|react native|swift|kotlin|expo|apk)\b/i.test(text)) detected = 'mobile';
    else if (/\b(video|videos|animation|motion|premiere|after effects|davinci|final cut|vlog)\b/i.test(text)) detected = 'video';
    else if (/\b(writer|writing|copywriter|copywriting|article|blog post|blogs|proofreading|proofread|translation|translator)\b/i.test(text)) detected = 'writing';
    else if (/\b(marketing|seo|social media|sem|adwords|meta ads|google ads|campaigns|backlinks|growth hacker)\b/i.test(text)) detected = 'marketing';
    else if (/\b(data science|machine learning|deep learning|neural network|nlp|pandas|numpy|pytorch|tensorflow|scikit)\b/i.test(text)) detected = 'data';
    else if (/\b(devops|cloud|aws|azure|gcp|docker|kubernetes|k8s|ci\/cd|terraform|ansible)\b/i.test(text)) detected = 'devops';
    else if (/\b(graphic|graphics|designer|logo|logos|ui\/ux|ux\/ui|branding|brand identity|illustration|illustrator|figma|photoshop)\b/i.test(text)) detected = 'design';
  }

  // 1. Mobile App Development
  if (detected === 'mobile') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: App Architecture & UI Mockups',
        description: 'Project scaffold, state management architecture, navigation stack, component structure, and base screen mockups.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Project Initialization & Native Configs',
          'Navigation Flow & State Architecture',
          'Theme & Reusable UI Component Setup',
          'Authentication & Onboarding Screens',
          'Initial Prototype Build Review',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: Core Features & API Integration',
        description: 'Implementation of primary business flows, REST/GraphQL API connectivity, device hardware features, and push notifications.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'Core Screens & Business Workflow',
          'API Integration & Offline Sync',
          'Device Permissions & Hardware Hooks',
          'Push Notifications & Background Tasks',
          'Form Validations & Error Handling',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: QA Testing & App Store Submission',
        description: 'Comprehensive cross-device testing, crash analytics integration, performance tuning, and release build package preparation.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'Cross-Device (iOS & Android) Testing',
          'Performance & Memory Optimization',
          'Crashlytics & Analytics Setup',
          'Release Bundle Signing (APK/AAB/IPA)',
          'Store Metadata Handover & Submission Prep',
        ],
      },
    ];
  }

  // 2. Video Editing & Motion Graphics
  if (detected === 'video') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: Rough Cut & Story Structure',
        description: 'Footage ingestion, narrative assembly, pacing synchronization, select reels, and first pass rough cut.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Media Ingestion & Footage Organization',
          'Audio Sync & Multicam Setup',
          'A-Roll Narrative Sequencing',
          'First Draft Rough Cut Assembly',
          'Initial Client Feedback Session',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: B-Roll, Motion Graphics & Audio Mixing',
        description: 'Integrating dynamic B-Roll, motion typography, visual transitions, noise reduction, and background sound design.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'B-Roll Insertion & Pacing Tweaks',
          'Lower Thirds & Kinetic Typography',
          'Dialogue Enhancement & Sound FX',
          'Licensed Background Music Scoring',
          'Client Revision Round 2',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: Color Grading & Final Master Export',
        description: 'Shot-matching color grading, final audio mastering (broadcast standards), subtitle generation, and multi-format master delivery.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'Professional Color Grading & LUTs',
          'Final Audio Mastering & Limiting',
          'Burned-in & SRT Subtitles',
          'Multi-Format Exports (4K, 1080p, 9:16 Shorts)',
          'Project Archive & Final Handover',
        ],
      },
    ];
  }

  // 3. Content Writing & Translation
  if (detected === 'writing') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: Topic Research & Content Outline',
        description: 'Market and competitor research, target audience analysis, SEO keyword mapping, and comprehensive article outlines.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Target Persona & Competitor Research',
          'Primary & Secondary Keyword Strategy',
          'Detailed Headings & Content Outline',
          'Brand Tone & Style Agreement',
          'Client Outline Approval',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: Full First Draft & SEO Optimization',
        description: 'Writing complete narrative draft, on-page SEO integration, compelling hooks, cited statistics, and client interim review.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'Complete Initial Draft Creation',
          'On-Page SEO & Keyword Placement',
          'Engaging Hooks & Subheading Formatting',
          'Fact Checking & External Citations',
          'Client Feedback Integration',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: Final Edits, Proofreading & Delivery',
        description: 'Line editing, grammar polish, plagiarism and AI-score verification, meta-tags creation, and publication-ready file handover.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'Line-by-Line Editorial Polish',
          'Plagiarism & Readability Audit',
          'Meta Title & Description Crafting',
          'Final Format Delivery (Docx/Markdown/CMS)',
          'Sign-off & Final Publication Approval',
        ],
      },
    ];
  }

  // 4. Digital Marketing & SEO
  if (detected === 'marketing') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: Technical Audit & Campaign Strategy',
        description: 'Full website/account audit, competitor research, target audience definition, and strategic roadmap development.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Technical Audit & Benchmark Metrics',
          'Competitor Analysis & Keyword Opportunities',
          'Audience Persona & Funnel Mapping',
          'Campaign Strategy & KPIs Definition',
          'Action Plan Presentation to Client',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: Execution & Campaign Setup',
        description: 'On-page optimizations, tracking pixel configurations, ad copy creation, audience targeting, and campaign launch.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'On-Page Tag & Content Optimization',
          'Conversion Pixels & Tag Manager Setup',
          'Ad Creatives & Copy Writing',
          'Target Audience & Budget Allocation',
          'Live Campaign Rollout',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: Optimization & Performance Report',
        description: 'Bid optimization, A/B testing of creatives, conversion rate optimization, and detailed ROI analytics report.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'A/B Creative & Headline Testing',
          'Bid & Keyword Placement Optimization',
          'Conversion Rate Improvement Tweaks',
          'Comprehensive Analytics Report Handover',
          'Next-Phase Growth Recommendations',
        ],
      },
    ];
  }

  // 5. Data Science, AI & Machine Learning
  if (detected === 'data') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: Data Gathering & Exploratory Analysis',
        description: 'Data ingestion, ETL cleaning pipelines, exploratory data analysis (EDA), anomaly detection, and data visualization.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Dataset Ingestion & Quality Audit',
          'Data Cleaning & Preprocessing Pipeline',
          'Exploratory Data Analysis (EDA) Notebook',
          'Feature Engineering & Variable Selection',
          'Initial Findings Presentation',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: Model Training & Evaluation',
        description: 'Algorithm selection, baseline benchmarking, hyperparameter tuning, model cross-validation, and performance metrics analysis.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'Model Benchmarking & Selection',
          'Hyperparameter Tuning & Cross-Validation',
          'Performance Evaluation (F1/AUC/RMSE)',
          'Feature Importance & Error Diagnostics',
          'Client Review of Model Accuracy',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: Model Deployment & Technical Handover',
        description: 'Model serialization, REST inference API deployment, documentation, interactive dashboards, and code repository handover.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'Model Serialization & Containerization',
          'REST API / Inference Endpoint Setup',
          'Interactive Dashboard / Reporting Tool',
          'Automated Validation Tests & Docs',
          'Full Codebase & Model Handover',
        ],
      },
    ];
  }

  // 6. DevOps & Cloud Engineering
  if (detected === 'devops') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: Cloud Architecture & Infrastructure as Code',
        description: 'Cloud environment provisioning, network VPC configurations, IAM security policies, and Terraform/IaC scripts.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Cloud Architecture Design & Planning',
          'VPC, Subnets & Security Groups Config',
          'IAM Roles & Access Policies Setup',
          'Infrastructure as Code (Terraform) Setup',
          'Base Virtual Environment Provisioning',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: Containerization & CI/CD Pipeline',
        description: 'Dockerization of applications, GitHub Actions/GitLab CI setup, automated testing stages, and staging deployment.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'Optimized Dockerfile Multi-Stage Builds',
          'CI/CD Pipeline Automation Config',
          'Automated Unit & Linting Steps',
          'Staging Environment Deployment',
          'Secrets & Environment Variables Management',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: Monitoring, Security Audit & Production Release',
        description: 'Prometheus/Grafana telemetry, logging aggregation, SSL/TLS certificates, backup automation, and runbook handover.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'Monitoring & Alerting Dashboards Setup',
          'Centralized Log Management',
          'SSL/TLS Hardening & Security Audit',
          'Automated Database & State Backups',
          'Operational Runbook Handover',
        ],
      },
    ];
  }

  // 7. Graphic Design / UI/UX / Logo / Branding
  if (detected === 'design') {
    return [
      {
        id: `${cId}-m1`,
        contractId: cId,
        title: 'Milestone 1: Brand Research & Concept Development',
        description: 'Brand identity exploration, moodboards, color schemes, typography definition, and initial concept sketches for client review.',
        amount: m1Amount,
        status: 'In Progress',
        progress: 0,
        dueDate: d1,
        tasks: [
          'Brief Analysis & Creative Direction',
          'Moodboard & Style Exploration',
          'Color Palette & Typography Selection',
          'Initial Concept Sketches / Wireframes',
          'Client Feedback & Concept Alignment',
        ],
      },
      {
        id: `${cId}-m2`,
        contractId: cId,
        title: 'Milestone 2: Design Execution & Iterations',
        description: 'Development of high-fidelity visual assets, layout mockups, design components, and incorporating client revision requests.',
        amount: m2Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d2,
        tasks: [
          'High-Fidelity Mockup Generation',
          'Vector Asset & Iconography Creation',
          'Interactive Prototype / Preview Link',
          'Client Revisions & Adjustments',
          'Secondary Variant Polish',
        ],
      },
      {
        id: `${cId}-m3`,
        contractId: cId,
        title: 'Milestone 3: Final Delivery & Source Files',
        description: 'Production exports in all required resolutions (SVG, PNG, PDF), source files packaging (Figma/AI/PSD), and brand guideline handover.',
        amount: m3Amount,
        status: 'Pending',
        progress: 0,
        dueDate: d3,
        tasks: [
          'Final Asset Quality Audit',
          'High-Res Export (PNG, SVG, Print PDF)',
          'Organized Source Files Handover (Figma/AI/PSD)',
          'Brand Usage Spec Sheet',
          'Final Deliverable Sign-off',
        ],
      },
    ];
  }

  // Default: Web Development & General Software Engineering
  return [
    {
      id: `${cId}-m1`,
      contractId: cId,
      title: 'Milestone 1: Architecture, Setup & UI Wireframes',
      description: 'Requirements breakdown, project repository setup, database schema modeling, authentication module, and core UI wireframes.',
      amount: m1Amount,
      status: 'In Progress',
      progress: 0,
      dueDate: d1,
      tasks: [
        'Requirement Specification Review',
        'Repository & Development Stack Setup',
        'Database Schema & Data Models',
        'Authentication & User Sessions',
        'Core UI Layout & Responsive Wireframes',
      ],
    },
    {
      id: `${cId}-m2`,
      contractId: cId,
      title: 'Milestone 2: Core Feature Implementation & APIs',
      description: 'Building core business modules, RESTful API endpoints, state management, form workflows, and backend service integrations.',
      amount: m2Amount,
      status: 'Pending',
      progress: 0,
      dueDate: d2,
      tasks: [
        'Core Feature Modules & Controllers',
        'Frontend Interactive Pages & Routing',
        'RESTful API Endpoints & Validations',
        'State Management & Data Fetching',
        'Integration Testing & Bug Fixes',
      ],
    },
    {
      id: `${cId}-m3`,
      contractId: cId,
      title: 'Milestone 3: QA Testing, Optimization & Deployment',
      description: 'Cross-device responsiveness, performance optimization, security audits, final client feedback incorporation, and production deployment.',
      amount: m3Amount,
      status: 'Pending',
      progress: 0,
      dueDate: d3,
      tasks: [
        'Cross-Browser & Device QA Testing',
        'Performance & Asset Optimization',
        'Security Review & Final Bug Squashing',
        'Deployment to Production Server',
        'Documentation & Project Handover',
      ],
    },
  ];
}

/**
 * Dynamically Generate Milestones for a Contract using Gemini AI with smart local category fallback
 */
export async function generateMilestonesForContract(
  jobTitle: string = 'Software Project',
  jobDescription: string = '',
  jobCategory: string = 'General',
  budget: number | string = 25000,
  skills: string[] = [],
  contractId?: string
): Promise<Milestone[]> {
  const fallbackMilestones = getCategoryMilestones(
    jobCategory,
    jobTitle,
    jobDescription,
    skills,
    budget,
    contractId
  );

  const clientInfo = getAIClient();
  if (!clientInfo) {
    return fallbackMilestones;
  }

  try {
    const total = Number(budget) || 25000;
    const m1Amount = Math.round(total * 0.3);
    const m2Amount = Math.round(total * 0.4);
    const m3Amount = total - m1Amount - m2Amount;

    const now = new Date();
    const d1 = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const d2 = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const d3 = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const cId = contractId || 'c';

    const prompt = `You are an expert freelance project manager on SkillSphere.
Generate exactly 3 sequential, high-quality milestones tailored specifically to this job:

Job Title: ${jobTitle}
Category: ${jobCategory}
Description: ${jobDescription.slice(0, 500)}
Key Skills: ${skills.join(', ') || 'N/A'}
Total Budget: ₹${total}

Return ONLY a JSON array with 3 objects. Do not wrap in markdown tags or extra text.
Format for each object:
{
  "title": "Milestone [1|2|3]: [Specific descriptive milestone name]",
  "description": "[2-3 sentence overview of what will be built and delivered in this milestone]",
  "tasks": ["Specific Task 1", "Specific Task 2", "Specific Task 3", "Specific Task 4", "Specific Task 5"]
}`;

    const response = await clientInfo.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '';
    const cleanJson = text.trim().replace(/^```json/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleanJson);

    if (Array.isArray(parsed) && parsed.length >= 3) {
      const amounts = [m1Amount, m2Amount, m3Amount];
      const dates = [d1, d2, d3];

      return parsed.slice(0, 3).map((item, idx) => ({
        id: `${cId}-m${idx + 1}`,
        contractId: cId,
        title: item.title?.startsWith('Milestone') ? item.title : `Milestone ${idx + 1}: ${item.title || 'Phase ' + (idx + 1)}`,
        description: item.description || fallbackMilestones[idx].description,
        amount: amounts[idx],
        status: (idx === 0 ? 'In Progress' : 'Pending') as any,
        progress: 0,
        dueDate: dates[idx],
        tasks: Array.isArray(item.tasks) && item.tasks.length > 0 ? item.tasks : fallbackMilestones[idx].tasks,
      }));
    }
  } catch (error: any) {
    if (error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('429')) {
      console.warn('Gemini API quota reached. Used intelligent category milestone generator fallback.');
    } else {
      console.warn('Notice from Gemini milestone generator (using category fallback):', error?.message || error);
    }
  }

  return fallbackMilestones;
}

