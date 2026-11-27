import type { AnalysisHistoryEntry, CvDocumentRecord, ParsedCv, UserProfile } from '../types/cv';

export const USER_AVATAR_PATH = '/src/assets/images/avatar_user_elena_1795505274845.jpg';

export const DEFAULT_USER_PROFILE: UserProfile = {
  fullName: 'Elena Vance',
  email: 'elena.vance@northbridge.io',
  currentRole: 'Senior Full-Stack Engineer',
  targetRole: 'Staff Full-Stack Engineer',
  experienceLevel: 'Senior',
  location: 'London, United Kingdom',
  avatarUrl: USER_AVATAR_PATH,
  preferences: {
    targetIndustry: 'B2B SaaS & Cloud Platforms',
    scoringStrictness: 'Standard',
    autoSuggestRewrites: true,
    weeklyCareerDigest: false,
  },
};

export const SAMPLE_PARSED_CV_SENIOR_ENG: ParsedCv = {
  personal: {
    fullName: 'Elena Vance',
    headline: 'Senior Full-Stack Engineer â€” Distributed Web Platforms & Cloud Architecture',
    email: 'elena.vance@northbridge.io',
    phone: '+44 7700 900412',
    location: 'London, UK',
    linkedin: 'linkedin.com/in/elenavance-eng',
    portfolio: '',
  },
  summary:
    'Senior Full-Stack Engineer with 8 years of experience building B2B SaaS platforms using TypeScript, React, Node.js, and AWS. Focused on clean system architecture, developer experience, and reliable product delivery across cross-functional engineering squads.',
  experience: [
    {
      id: 'exp-1',
      role: 'Senior Full-Stack Engineer',
      company: 'Northbridge Analytics',
      location: 'London, UK',
      startDate: 'Mar 2023',
      endDate: 'Present',
      highlights: [
        'Architected a multi-tenant reporting pipeline in TypeScript and Node.js serving 42,000+ monthly active enterprise users with 99.96% uptime.',
        'Reduced p95 dashboard query latency by 48% by redesigning PostgreSQL indexing strategies and introducing selective Redis caching.',
        'Led migration of 14 legacy frontend workflows to a modular React design system, cutting UI regression bugs by 37% across 3 product teams.',
        'Mentored 5 mid-level engineers through weekly architecture reviews and structured onboarding playbooks.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Full-Stack Software Engineer',
      company: 'Clearledger Financial',
      location: 'London, UK',
      startDate: 'Jun 2020',
      endDate: 'Feb 2023',
      highlights: [
        'Built real-time invoice reconciliation APIs in Node.js and GraphQL processing Â£18M+ in monthly transaction volume.',
        'Automated CI/CD deployment pipelines on AWS ECS and GitHub Actions, lowering release lead time from 4 days to under 35 minutes.',
        'Collaborated with product designers and enterprise account managers to ship customer-facing audit logs and role-based permissions.',
      ],
    },
    {
      id: 'exp-3',
      role: 'Software Engineer',
      company: 'Kestrel Digital',
      location: 'Bristol, UK',
      startDate: 'Sep 2018',
      endDate: 'May 2020',
      highlights: [
        'Developed responsive React and TypeScript portals for regulated healthcare and logistics clients.',
        'Improved automated unit and integration test coverage from 34% to 82% across core customer onboarding modules.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'BSc (Hons) Computer Science â€” First-Class Honours',
      institution: 'University of Bristol',
      location: 'Bristol, UK',
      graduationYear: '2018',
      honors: 'Deanâ€™s Commendation for Final Year Distributed Systems Thesis',
    },
  ],
  skills: [
    {
      category: 'Languages & Frontend',
      items: ['TypeScript', 'React', 'JavaScript (ES2023)', 'HTML5 & Accessibility', 'Tailwind CSS'],
    },
    {
      category: 'Backend & Data',
      items: ['Node.js', 'PostgreSQL', 'GraphQL', 'REST APIs', 'Redis'],
    },
    {
      category: 'Cloud & Delivery',
      items: ['AWS', 'Docker', 'CI/CD', 'GitHub Actions', 'System Design'],
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect â€“ Associate',
      issuer: 'Amazon Web Services',
      year: '2024',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'PulseMetrics Query Inspector',
      role: 'Lead Creator',
      techStack: ['TypeScript', 'React', 'PostgreSQL', 'AWS Lambda'],
      description:
        'Internal query profiling workbench allowing product engineers to inspect execution plans and identify slow customer dashboards before release.',
      impact: 'Adopted by 28 engineers; eliminated 60% of recurring production slow-query alerts.',
    },
    {
      id: 'proj-2',
      name: 'AccessCheck UI Auditor',
      role: 'Open Source Maintainer',
      techStack: ['TypeScript', 'WCAG 2.1', 'Playwright'],
      description:
        'Lightweight CI plugin verifying colour contrast, keyboard focus order, and ARIA semantics on pull requests.',
    },
  ],
};

export const SAMPLE_PARSED_CV_MANAGER: ParsedCv = {
  personal: {
    fullName: 'Elena Vance',
    headline: 'Engineering Manager â€” High-Velocity SaaS & Platform Teams',
    email: 'elena.vance@northbridge.io',
    phone: '+44 7700 900412',
    location: 'London, UK',
    linkedin: 'linkedin.com/in/elenavance-eng',
    portfolio: 'elenavance.dev',
  },
  summary:
    'People-first Engineering Leader with 8 years across hands-on full-stack architecture and technical team leadership. Experienced in scaling B2B SaaS engineering squads, establishing clear delivery roadmaps, mentoring senior engineers, and partnering closely with Product and Design stakeholders.',
  experience: [
    {
      id: 'exp-m1',
      role: 'Acting Engineering Manager & Tech Lead',
      company: 'Northbridge Analytics',
      location: 'London, UK',
      startDate: 'Jan 2024',
      endDate: 'Present',
      highlights: [
        'Led a cross-functional squad of 7 engineers delivering the flagship enterprise analytics suite 3 weeks ahead of quarterly roadmap milestones.',
        'Established structured career ladders, technical hiring rubrics, and bi-weekly 1:1 coaching resulting in 100% engineer retention over 18 months.',
        'Aligned quarterly OKRs with VP Product and Customer Success, lifting enterprise feature adoption by 31%.',
      ],
    },
    {
      id: 'exp-m2',
      role: 'Senior Full-Stack Engineer',
      company: 'Clearledger Financial',
      location: 'London, UK',
      startDate: 'Jun 2020',
      endDate: 'Dec 2023',
      highlights: [
        'Directed technical architecture for real-time reconciliation services processing Â£18M+ monthly volume on AWS.',
        'Reduced sprint spillover by 42% through refined Agile Delivery rituals and transparent dependency planning.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-m1',
      degree: 'BSc (Hons) Computer Science',
      institution: 'University of Bristol',
      location: 'Bristol, UK',
      graduationYear: '2018',
    },
  ],
  skills: [
    {
      category: 'Engineering Leadership',
      items: ['Leadership', 'Hiring', 'Mentoring', 'Roadmap', 'Stakeholder Management', 'OKRs'],
    },
    {
      category: 'Technical Foundations',
      items: ['Architecture', 'TypeScript', 'AWS', 'Agile Delivery', 'PostgreSQL'],
    },
  ],
  certifications: [
    {
      id: 'cert-m1',
      name: 'AWS Certified Solutions Architect â€“ Associate',
      issuer: 'Amazon Web Services',
      year: '2024',
    },
  ],
  projects: [
    {
      id: 'proj-m1',
      name: 'Engineering Hiring Calibration Programme',
      role: 'Programme Lead',
      techStack: ['Structured Rubrics', 'Interviewer Training'],
      description:
        'Redesigned technical interview loops to reduce bias and evaluate realistic system collaboration.',
      impact: 'Improved offer acceptance rate from 64% to 88% across 9 senior hires.',
    },
  ],
};

export const SAMPLE_PARSED_CV_DESIGN: ParsedCv = {
  personal: {
    fullName: 'Marcus Chen',
    headline: 'Product Design Lead â€” Enterprise Systems & Workflow Tools',
    email: 'marcus.chen@atelier-ux.co',
    phone: '+44 7700 900881',
    location: 'Manchester, UK',
    linkedin: 'linkedin.com/in/marcuschen-design',
    portfolio: 'marcuschen.design',
  },
  summary:
    'Product Design Lead specialising in complex B2B workflows, scalable design systems, and evidence-led user research. Partner with engineering and product executives to turn dense enterprise data into intuitive, accessible software experiences.',
  experience: [
    {
      id: 'exp-d1',
      role: 'Lead Product Designer',
      company: 'Veridian Workspace',
      location: 'Manchester, UK',
      startDate: 'May 2022',
      endDate: 'Present',
      highlights: [
        'Architected a unified multi-brand Figma Design Systems library adopted across 6 product squads, cutting design-to-dev handoff time by 45%.',
        'Led generative User Research and Usability Testing across 65 enterprise customers to redesign document analytics workflows, raising task completion by 34%.',
        'Championed WCAG 2.1 AA Accessibility compliance across all core web surfaces.',
      ],
    },
    {
      id: 'exp-d2',
      role: 'Senior Product Designer',
      company: 'Harbour Cloud',
      location: 'London, UK',
      startDate: 'Aug 2019',
      endDate: 'Apr 2022',
      highlights: [
        'Designed interactive Prototyping specs and billing dashboards for 12,000+ SMB accounts.',
        'Partnered with PM leads on Product Strategy workshops that cut onboarding drop-off by 27%.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-d1',
      degree: 'BA (Hons) Interaction Design',
      institution: 'Goldsmiths, University of London',
      location: 'London, UK',
      graduationYear: '2017',
    },
  ],
  skills: [
    {
      category: 'Design & Craft',
      items: ['Design Systems', 'Figma', 'Prototyping', 'Accessibility', 'Information Architecture'],
    },
    {
      category: 'Research & Strategy',
      items: ['User Research', 'Usability Testing', 'Product Strategy', 'Design Ops'],
    },
  ],
  certifications: [
    {
      id: 'cert-d1',
      name: 'NN/g UX Management Certification',
      issuer: 'Nielsen Norman Group',
      year: '2023',
    },
  ],
  projects: [
    {
      id: 'proj-d1',
      name: 'Veridian Token Studio',
      role: 'Design Systems Lead',
      techStack: ['Figma Variables', 'Design Tokens', 'Storybook'],
      description: 'Automated semantic colour and spacing token synchronisation between Figma and production CSS.',
      impact: 'Reduced visual QA discrepancies by 52% across 4 quarterly releases.',
    },
  ],
};

export const SAMPLE_PARSED_CV_EARLY_DRAFT: ParsedCv = {
  personal: {
    fullName: 'Elena Vance',
    headline: 'Software Engineer',
    email: 'elena.vance@northbridge.io',
    phone: '+44 7700 900412',
    location: 'London, UK',
    linkedin: '',
    portfolio: '',
  },
  summary:
    'Software engineer working with JavaScript, React, and backend services.',
  experience: [
    {
      id: 'exp-v1',
      role: 'Full-Stack Software Engineer',
      company: 'Clearledger Financial',
      location: 'London, UK',
      startDate: 'Jun 2020',
      endDate: 'Feb 2023',
      highlights: [
        'Worked on invoice reconciliation APIs and frontend features.',
        'Maintained AWS deployments and assisted with releases.',
      ],
    },
    {
      id: 'exp-v2',
      role: 'Software Engineer',
      company: 'Kestrel Digital',
      location: 'Bristol, UK',
      startDate: 'Sep 2018',
      endDate: 'May 2020',
      highlights: [
        'Built web portals for clients using React.',
        'Wrote unit tests for onboarding flows.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-v1',
      degree: 'BSc Computer Science',
      institution: 'University of Bristol',
      location: 'Bristol, UK',
      graduationYear: '2018',
    },
  ],
  skills: [
    {
      category: 'Technical Skills',
      items: ['JavaScript', 'React', 'Node.js', 'SQL'],
    },
  ],
  certifications: [],
  projects: [],
};

export const INITIAL_CV_DOCUMENTS: CvDocumentRecord[] = [
  {
    id: 'doc-elena-staff-v3',
    fileName: 'Elena_Vance_Staff_Engineer_CV_2026.pdf',
    fileFormat: 'PDF',
    fileSizeBytes: 428_032,
    uploadedAt: '2026-11-21T10:15:00Z',
    updatedAt: '2026-11-22T16:40:00Z',
    targetRole: 'Staff Full-Stack Engineer',
    status: 'Analysed',
    version: 3,
    parsedCv: SAMPLE_PARSED_CV_SENIOR_ENG,
    completedSuggestionIds: ['sug-projects'],
    isSample: true,
  },
  {
    id: 'doc-elena-em-v2',
    fileName: 'Elena_Vance_Engineering_Manager_CV.docx',
    fileFormat: 'DOCX',
    fileSizeBytes: 312_400,
    uploadedAt: '2026-11-15T14:20:00Z',
    updatedAt: '2026-11-18T09:10:00Z',
    targetRole: 'Engineering Manager',
    status: 'Analysed',
    version: 2,
    parsedCv: SAMPLE_PARSED_CV_MANAGER,
    completedSuggestionIds: [],
    isSample: true,
  },
  {
    id: 'doc-elena-draft-v1',
    fileName: 'Elena_Vance_Resume_Archive_v1.pdf',
    fileFormat: 'PDF',
    fileSizeBytes: 245_760,
    uploadedAt: '2026-10-04T11:00:00Z',
    updatedAt: '2026-10-04T11:00:00Z',
    targetRole: 'Staff Full-Stack Engineer',
    status: 'Draft',
    version: 1,
    parsedCv: SAMPLE_PARSED_CV_EARLY_DRAFT,
    completedSuggestionIds: [],
    isSample: true,
  },
];

export const INITIAL_ANALYSIS_HISTORY: AnalysisHistoryEntry[] = [
  {
    id: 'hist-4',
    documentId: 'doc-elena-staff-v3',
    fileName: 'Elena_Vance_Staff_Engineer_CV_2026.pdf',
    versionLabel: 'v3 Â· Latest',
    targetRole: 'Staff Full-Stack Engineer',
    analysedAt: '2026-11-22T16:40:00Z',
    overallScore: 86,
    atsScore: 88,
    scoreDelta: 7,
    summaryNote: 'Quantified latency improvements and added AWS Solutions Architect certification.',
  },
  {
    id: 'hist-3',
    documentId: 'doc-elena-em-v2',
    fileName: 'Elena_Vance_Engineering_Manager_CV.docx',
    versionLabel: 'v2 Â· Tailored',
    targetRole: 'Engineering Manager',
    analysedAt: '2026-11-18T09:10:00Z',
    overallScore: 89,
    atsScore: 91,
    scoreDelta: 10,
    summaryNote: 'Tailored leadership track highlighting squad retention, OKRs, and hiring calibration.',
  },
  {
    id: 'hist-2',
    documentId: 'doc-elena-staff-v3',
    fileName: 'Elena_Vance_Staff_Engineer_CV_2026.pdf',
    versionLabel: 'v2 Â· Revision',
    targetRole: 'Staff Full-Stack Engineer',
    analysedAt: '2026-11-02T13:25:00Z',
    overallScore: 79,
    atsScore: 81,
    scoreDelta: 15,
    summaryNote: 'Expanded Northbridge Analytics achievements and organised skills by technical domain.',
  },
  {
    id: 'hist-1',
    documentId: 'doc-elena-draft-v1',
    fileName: 'Elena_Vance_Resume_Archive_v1.pdf',
    versionLabel: 'v1 Â· Baseline',
    targetRole: 'Staff Full-Stack Engineer',
    analysedAt: '2026-10-04T11:00:00Z',
    overallScore: 64,
    atsScore: 66,
    scoreDelta: null,
    summaryNote: 'Initial baseline scan â€” missing quantified impact metrics and cloud keywords.',
  },
];

export const SAMPLE_UPLOAD_PRESETS = [
  {
    id: 'preset-staff-eng',
    label: 'Senior Full-Stack Engineer',
    fileName: 'Elena_Vance_Staff_Engineer_CV.pdf',
    fileFormat: 'PDF' as const,
    fileSizeBytes: 428_032,
    targetRole: 'Staff Full-Stack Engineer',
    description: '8 years experience Â· TypeScript, React, Node.js, AWS',
    parsedCv: SAMPLE_PARSED_CV_SENIOR_ENG,
  },
  {
    id: 'preset-design-lead',
    label: 'Product Design Lead',
    fileName: 'Marcus_Chen_Product_Design_Lead.pdf',
    fileFormat: 'PDF' as const,
    fileSizeBytes: 518_144,
    targetRole: 'Product Design Lead',
    description: 'Enterprise UX Â· Design Systems, Figma, User Research',
    parsedCv: SAMPLE_PARSED_CV_DESIGN,
  },
  {
    id: 'preset-em',
    label: 'Engineering Manager',
    fileName: 'Elena_Vance_Engineering_Manager.docx',
    fileFormat: 'DOCX' as const,
    fileSizeBytes: 312_400,
    targetRole: 'Engineering Manager',
    description: 'Squad Leadership Â· Hiring, OKRs, Cloud Architecture',
    parsedCv: SAMPLE_PARSED_CV_MANAGER,
  },
];

export interface TargetRoleGroup {
  category: string;
  roles: string[];
}

export const TARGET_ROLE_GROUPS: TargetRoleGroup[] = [
  {
    category: 'Software Engineering',
    roles: [
      'Staff Full-Stack Engineer',
      'Senior Full-Stack Engineer',
      'Senior Frontend Engineer',
      'Senior Backend Engineer',
      'Junior / Mid-Level Software Engineer',
      'Mobile Engineer (iOS / Android)',
      'QA & Test Automation Engineer',
      'Embedded Systems Engineer',
      'Blockchain / Web3 Engineer',
      'Engineering Manager',
    ],
  },
  {
    category: 'Cloud, DevOps & Security',
    roles: [
      'Cloud Engineer (AWS / Azure / GCP)',
      'Cloud Solutions Architect',
      'DevOps / Site Reliability Engineer',
      'Platform Engineer',
      'Cloud Support Engineer',
      'Network & Infrastructure Engineer',
      'Cybersecurity Engineer',
      'SOC Analyst / Information Security Analyst',
    ],
  },
    {
    category: 'Data & AI',
    roles: [
      'AI Prompt Engineer',
      'AI Agent Engineer',
      'Generative AI Engineer',
      'AI / LLM Engineer',
      'AI Automation Engineer',
      'AI Solutions Architect',
      'AI Product Manager',
      'Machine Learning Engineer',
      'MLOps Engineer',
      'NLP / Computer Vision Engineer',
      'AI Research Engineer',
      'Data Scientist',
      'Data Engineer',
      'Data Analyst',
      'Business Intelligence Analyst',
    ],
  },
  {
    category: 'Customer Support & Success',
    roles: [
      'Technical Support Specialist',
      'Customer Support Specialist',
      'Customer Support Team Lead',
      'Customer Success Manager',
      'Implementation / Onboarding Specialist',
    ],
  },
  {
    category: 'Product & Design',
    roles: [
      'Senior Product Manager',
      'Associate Product Manager',
      'Product Design Lead',
      'UI / Visual Designer',
      'UX Researcher',
      'Technical Program Manager',
      'Scrum Master / Agile Coach',
    ],
  },
  {
    category: 'Sales, Marketing & Growth',
    roles: [
      'Digital Marketing Specialist',
      'Growth Marketing Manager',
      'Content & Copywriting Specialist',
      'Account Executive (B2B SaaS)',
      'Business Development Representative (BDR)',
    ],
  },
  {
    category: 'Business, Finance & Operations',
    roles: [
      'Project Manager',
      'Business Analyst',
      'Management Consultant',
      'Operations Manager',
      'Financial Analyst',
      'Accountant / Auditor',
      'Supply Chain & Logistics Manager',
    ],
  },
  {
    category: 'Human Resources & People',
    roles: [
      'Technical Recruiter / Talent Acquisition',
      'Human Resources Business Partner (HRBP)',
      'Learning & Development Specialist',
    ],
  },
  {
    category: 'Healthcare, Legal & Education',
    roles: [
      'Registered Nurse / Clinical Specialist',
      'Healthcare Administrator',
      'Legal Counsel / Compliance Officer',
      'Instructional Designer / Educator',
    ],
  },
];

export const TARGET_ROLE_OPTIONS: string[] = TARGET_ROLE_GROUPS.flatMap(
  (group) => group.roles
);

export const HELP_FAQ_ITEMS = [
  {
    id: 'faq-1',
    category: 'CV Parsing',
    question: 'Which document formats and file sizes are supported?',
    answer:
      'ceev accepts standard PDF (.pdf) and Microsoft Word (.docx) documents up to 10 MB. Text-selectable PDFs exported directly from Notion, Google Docs, or Word deliver the highest extraction accuracy.',
  },
  {
    id: 'faq-2',
    category: 'Scoring & ATS',
    question: 'How is my Overall CV Score and ATS Compatibility calculated?',
    answer:
      'Scores combine four transparent dimensions: Impact & Metrics (32%), Target Role Keyword Alignment (28%), Structure & Clarity (22%), and Profile Completeness (18%). When you edit parsed sections on the Analysis Dashboard, scores recalculate immediately so you can see the effect of each improvement.',
  },
  {
    id: 'faq-3',
    category: 'Editing',
    question: 'Can I edit extracted information if a section is parsed inaccurately?',
    answer:
      'Yes. Every card in the left-hand Parsed CV columnâ€”Personal Information, Summary, Experience, Education, Skills, Certifications, and Projectsâ€”supports inline inspection and editing. Changes sync directly with your AI Analysis and Career Assistant context.',
  },
  {
    id: 'faq-4',
    category: 'Privacy & Data',
    question: 'How is my CV data stored and kept private?',
    answer:
      'Your uploaded CVs, inline edits, and analysis history are stored locally in your browser so your career documents remain private to your workspace.',
  },
  {
    id: 'faq-5',
    category: 'AI Assistant',
    question: 'What can I ask the AI Career Assistant?',
    answer:
      'You can ask the assistant to identify your strongest skills, recommend matching job titles, spot missing keywords for a target role, rewrite your professional summary, or build tailored interview questions grounded in your experience.',
  },
];


