import type {
  AtsCheckItem,
  CvAnalysisResult,
  ExtractedSkillMetric,
  ImprovementSuggestion,
  MissingInfoItem,
  ParsedCv,
} from '../types/cv';

export const ROLE_KEYWORDS: Record<string, string[]> = {
  // Software Engineering
  'Staff Full-Stack Engineer': [
    'TypeScript',
    'React',
    'Node.js',
    'AWS',
    'System Design',
    'PostgreSQL',
    'GraphQL',
    'CI/CD',
    'Observability',
    'Kubernetes',
  ],
  'Senior Full-Stack Engineer': [
    'TypeScript',
    'React',
    'Node.js',
    'PostgreSQL',
    'REST APIs',
    'AWS',
    'Docker',
    'CI/CD',
    'Testing',
  ],
  'Senior Frontend Engineer': [
    'TypeScript',
    'React',
    'Accessibility',
    'Performance',
    'Design Systems',
    'Testing',
    'GraphQL',
    'Next.js',
    'CSS Architecture',
  ],
  'Senior Backend Engineer': [
    'Node.js',
    'PostgreSQL',
    'Microservices',
    'REST APIs',
    'Distributed Systems',
    'Redis',
    'AWS',
    'Docker',
    'Observability',
  ],
  'Mobile Engineer (iOS / Android)': [
    'Swift',
    'Kotlin',
    'React Native',
    'TypeScript',
    'REST APIs',
    'App Store',
    'Performance',
    'CI/CD',
    'Accessibility',
  ],
  'Engineering Manager': [
    'Leadership',
    'Hiring',
    'Roadmap',
    'Mentoring',
    'Architecture',
    'Stakeholder Management',
    'Agile Delivery',
    'AWS',
    'OKRs',
  ],
  'QA & Test Automation Engineer': [
    'Playwright',
    'Cypress',
    'Test Automation',
    'CI/CD',
    'API Testing',
    'TypeScript',
    'Performance Testing',
    'Regression Testing',
    'Accessibility',
  ],

  // Cloud, DevOps & Security
  'Cloud Solutions Architect': [
    'AWS',
    'Terraform',
    'Kubernetes',
    'Security',
    'Microservices',
    'Serverless',
    'Networking',
    'Cost Optimisation',
    'System Design',
  ],
  'DevOps / Site Reliability Engineer': [
    'Kubernetes',
    'Terraform',
    'AWS',
    'CI/CD',
    'Docker',
    'Observability',
    'Linux',
    'Incident Response',
    'SLOs',
  ],
  'Platform Engineer': [
    'Kubernetes',
    'Terraform',
    'Developer Experience',
    'CI/CD',
    'AWS',
    'Docker',
    'Observability',
    'Internal Developer Platform',
    'Go',
  ],
  'Cybersecurity Engineer': [
    'Security',
    'IAM',
    'Threat Modeling',
    'AWS',
    'SIEM',
    'Vulnerability Management',
    'Zero Trust',
    'Compliance',
    'Incident Response',
  ],

  // Data & AI
  'Data Scientist': [
    'Python',
    'SQL',
    'Machine Learning',
    'Statistics',
    'Experimentation',
    'A/B Testing',
    'Data Visualization',
    'Scikit-learn',
    'Stakeholder Management',
  ],
  'Data Engineer': [
    'Python',
    'SQL',
    'ETL',
    'Airflow',
    'Spark',
    'Snowflake',
    'AWS',
    'Data Modeling',
    'dbt',
  ],
  'Machine Learning Engineer': [
    'Python',
    'PyTorch',
    'MLOps',
    'AWS',
    'Docker',
    'Kubernetes',
    'Model Deployment',
    'LLMs',
    'Evaluation',
  ],
  'Business Intelligence Analyst': [
    'SQL',
    'Tableau',
    'Power BI',
    'Data Modeling',
    'KPI Reporting',
    'Excel',
    'Dashboarding',
    'Stakeholder Management',
    'Analytics',
  ],

  // Product & Design
  'Senior Product Manager': [
    'Product Strategy',
    'Roadmap',
    'OKRs',
    'User Research',
    'A/B Testing',
    'Analytics',
    'Stakeholder Management',
    'Go-to-Market',
    'Agile Delivery',
  ],
  'Product Design Lead': [
    'Design Systems',
    'User Research',
    'Figma',
    'Prototyping',
    'Accessibility',
    'Product Strategy',
    'Usability Testing',
    'Design Ops',
  ],
  'UX Researcher': [
    'User Research',
    'Usability Testing',
    'Qualitative Research',
    'Quantitative Research',
    'Interviewing',
    'Journey Mapping',
    'Survey Design',
    'Synthesis',
    'Accessibility',
  ],
  'Technical Program Manager': [
    'Program Management',
    'Cross-Functional Delivery',
    'Risk Management',
    'Roadmap',
    'Stakeholder Management',
    'Agile Delivery',
    'Architecture',
    'OKRs',
    'Release Management',
  ],

  // Business & Operations
  'Management Consultant': [
    'Strategy',
    'Financial Modeling',
    'Stakeholder Management',
    'Market Analysis',
    'Executive Communication',
    'Change Management',
    'Operations',
    'KPIs',
    'Client Delivery',
  ],
  'Financial Analyst': [
    'Financial Modeling',
    'Forecasting',
    'Budgeting',
    'Variance Analysis',
    'Excel',
    'SQL',
    'Valuation',
    'P&L Management',
    'Reporting',
  ],
  'Operations Manager': [
    'Process Improvement',
    'KPI Management',
    'Supply Chain',
    'Budgeting',
    'Cross-Functional Leadership',
    'Vendor Management',
    'Lean Six Sigma',
    'Forecasting',
    'Compliance',
  ],
  'Customer Success Manager': [
    'Enterprise Accounts',
    'Retention',
    'Onboarding',
    'Renewal Management',
    'Stakeholder Management',
    'QBRs',
    'CRM',
    'Product Adoption',
    'Expansion',
  ],
};

const ACTION_VERBS = [
  'architected',
  'led',
  'built',
  'reduced',
  'increased',
  'designed',
  'delivered',
  'launched',
  'scaled',
  'mentored',
  'improved',
  'migrated',
  'optimised',
  'optimized',
  'automated',
  'established',
  'spearheaded',
  'streamlined',
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function collectAllSkills(cv: ParsedCv): string[] {
  return cv.skills.flatMap((group) => group.items.map((item) => item.trim()).filter(Boolean));
}

function collectCvText(cv: ParsedCv): string {
  const parts: string[] = [
    cv.personal.headline,
    cv.summary,
    ...cv.experience.flatMap((exp) => [exp.role, exp.company, ...exp.highlights]),
    ...cv.education.flatMap((edu) => [edu.degree, edu.institution, edu.honors ?? '']),
    ...collectAllSkills(cv),
    ...cv.certifications.map((cert) => `${cert.name} ${cert.issuer}`),
    ...cv.projects.flatMap((proj) => [
      proj.name,
      proj.role,
      proj.description,
      proj.impact ?? '',
      ...proj.techStack,
    ]),
  ];
  return parts.join(' ').toLowerCase();
}

function countQuantifiedHighlights(cv: ParsedCv): { quantified: number; total: number } {
  const highlights = cv.experience.flatMap((exp) => exp.highlights);
  const metricRegex = /(\d+%|\$\d+|\Â£\d+|â‚¬\d+|\d+x|\d+\+|\d+\s?(ms|s|users|engineers|teams|months|weeks|k|m|million))/i;
  const quantified = highlights.filter((item) => metricRegex.test(item)).length;
  return { quantified, total: highlights.length };
}

function countStrongVerbHighlights(cv: ParsedCv): number {
  const highlights = cv.experience.flatMap((exp) => exp.highlights);
  return highlights.filter((item) => {
    const firstWord = item.trim().toLowerCase().split(/\s+/)[0]?.replace(/[^a-z]/g, '') ?? '';
    return ACTION_VERBS.includes(firstWord);
  }).length;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchesKeyword(normalizedText: string, keyword: string): boolean {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return false;
  const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(kw)}(?:$|[^a-z0-9])`, 'i');
  return pattern.test(normalizedText);
}

const RELATED_ROLE_FAMILIES: string[][] = [
  [
    'Staff Full-Stack Engineer',
    'Senior Full-Stack Engineer',
    'Senior Frontend Engineer',
    'Senior Backend Engineer',
    'Mobile Engineer (iOS / Android)',
    'Engineering Manager',
    'QA & Test Automation Engineer',
  ],
  [
    'Cloud Solutions Architect',
    'DevOps / Site Reliability Engineer',
    'Platform Engineer',
    'Cybersecurity Engineer',
  ],
  [
    'Data Scientist',
    'Data Engineer',
    'Machine Learning Engineer',
    'Business Intelligence Analyst',
  ],
  [
    'Senior Product Manager',
    'Product Design Lead',
    'UX Researcher',
    'Technical Program Manager',
  ],
  [
    'Management Consultant',
    'Financial Analyst',
    'Operations Manager',
    'Customer Success Manager',
  ],
];

function getAdjacentRoles(targetRole: string): [string, string] {
  const family = RELATED_ROLE_FAMILIES.find((group) => group.includes(targetRole));
  if (family) {
    const others = family.filter((role) => role !== targetRole);
    return [others[0] ?? targetRole, others[1] ?? others[0] ?? targetRole];
  }
  return ['Senior Full-Stack Engineer', 'Technical Lead (Product Engineering)'];
}

export function getTargetKeywords(targetRole: string): string[] {
  if (ROLE_KEYWORDS[targetRole]) {
    return ROLE_KEYWORDS[targetRole];
  }
  const lower = targetRole.toLowerCase();
  if (lower.includes('design')) return ROLE_KEYWORDS['Product Design Lead'];
  if (lower.includes('cloud') || lower.includes('architect')) {
    return ROLE_KEYWORDS['Cloud Solutions Architect'];
  }
  if (lower.includes('manager') || lower.includes('director')) {
    return ROLE_KEYWORDS['Engineering Manager'];
  }
  if (lower.includes('frontend')) return ROLE_KEYWORDS['Senior Frontend Engineer'];
  return ROLE_KEYWORDS['Staff Full-Stack Engineer'];
}


Object.assign(ROLE_KEYWORDS, {
  'Junior / Mid-Level Software Engineer': ['JavaScript', 'TypeScript', 'Git', 'REST APIs', 'SQL', 'Unit Testing', 'React', 'Node.js', 'Debugging', 'Agile'],
  'Embedded Systems Engineer': ['C', 'C++', 'RTOS', 'Microcontrollers', 'SPI', 'I2C', 'Firmware', 'Debugging', 'Linux', 'Hardware Interfaces'],
  'Blockchain / Web3 Engineer': ['Solidity', 'Smart Contracts', 'Ethereum', 'Web3.js', 'Ethers.js', 'Hardhat', 'Security Audits', 'DeFi', 'TypeScript', 'Cryptography'],
  'Cloud Engineer (AWS / Azure / GCP)': ['AWS', 'Linux', 'Terraform', 'IAM', 'VPC', 'Docker', 'CI/CD', 'Python', 'Bash', 'Serverless', 'Monitoring'],
  'Cloud Support Engineer': ['AWS', 'Linux', 'Networking', 'DNS', 'Troubleshooting', 'IAM', 'CloudWatch', 'TCP/IP', 'Ticketing Systems', 'SLA Management'],
  'Network & Infrastructure Engineer': ['TCP/IP', 'BGP', 'VPC', 'Firewalls', 'VPN', 'DNS', 'Load Balancing', 'Linux', 'Cisco', 'Network Security'],
  'SOC Analyst / Information Security Analyst': ['SIEM', 'Incident Response', 'Threat Hunting', 'Vulnerability Management', 'Log Analysis', 'MITRE ATT&CK', 'Firewalls', 'IAM', 'ISO 27001', 'Phishing Triage'],
  'Data Analyst': ['SQL', 'Excel', 'Python', 'Power BI', 'Tableau', 'Data Cleaning', 'KPIs', 'A/B Testing', 'Stakeholder Reporting', 'Dashboarding'],
  'AI / LLM Engineer': ['Python', 'LLMs', 'Prompt Engineering', 'RAG', 'Vector Databases', 'Amazon Bedrock', 'LangChain', 'Evaluation', 'APIs', 'Fine-Tuning'],
  'MLOps Engineer': ['Python', 'Docker', 'Kubernetes', 'CI/CD', 'Model Monitoring', 'SageMaker', 'MLflow', 'Feature Stores', 'Terraform', 'AWS'],
  'Technical Support Specialist': ['Technical Troubleshooting', 'CRM', 'Zendesk', 'Jira', 'Bug Reporting', 'API Debugging', 'SLA', 'Root Cause Analysis', 'Documentation', 'Customer Empathy'],
  'Customer Support Specialist': ['Omnichannel Support', 'CRM', 'Ticket Resolution', 'CSAT', 'Escalation Management', 'SLA Compliance', 'Billing Support', 'De-escalation', 'Knowledge Base', 'Communication'],
  'Customer Support Team Lead': ['Team Coaching', 'QA Auditing', 'Onboarding', 'Training', 'KPI Reporting', 'CSAT', 'Escalation Handling', 'Workflow Optimization', 'Workforce Planning', 'CRM Administration'],
  'Customer Success Manager': ['Account Retention', 'Onboarding', 'Churn Reduction', 'QBRs', 'Upselling', 'CRM', 'Stakeholder Management', 'Product Adoption', 'NPS', 'Renewal Strategy'],
  'Implementation / Onboarding Specialist': ['Client Onboarding', 'Project Coordination', 'Training Delivery', 'CRM Configuration', 'Technical Setup', 'Documentation', 'Go-Live Support', 'Stakeholder Communication'],
  'Associate Product Manager': ['User Stories', 'Product Roadmap', 'Agile', 'A/B Testing', 'Wireframing', 'SQL', 'Cross-Functional Collaboration', 'KPIs', 'User Research', 'Backlog Prioritization'],
  'UI / Visual Designer': ['Figma', 'Design Systems', 'Typography', 'Prototyping', 'Accessibility', 'Responsive Design', 'Component Libraries', 'Brand Identity', 'Interaction Design'],
  'Scrum Master / Agile Coach': ['Scrum', 'Kanban', 'Sprint Planning', 'Retrospectives', 'Jira', 'Agile Transformation', 'Velocity Metrics', 'Stakeholder Alignment', 'Impediment Removal'],
  'Digital Marketing Specialist': ['SEO', 'SEM', 'Google Analytics', 'Paid Social', 'Email Marketing', 'Conversion Rate Optimization', 'Content Strategy', 'Campaign Analytics', 'Copywriting'],
  'Growth Marketing Manager': ['Funnel Optimization', 'A/B Testing', 'CAC', 'LTV', 'Retention', 'Lifecycle Marketing', 'Attribution', 'SQL', 'Paid Acquisition', 'Experimentation'],
  'Content & Copywriting Specialist': ['Copywriting', 'SEO Writing', 'Editorial Calendar', 'Brand Voice', 'Content Strategy', 'B2B Storytelling', 'Email Sequences', 'Editing', 'Analytics'],
  'Account Executive (B2B SaaS)': ['Pipeline Management', 'Discovery Calls', 'Product Demos', 'Contract Negotiation', 'Quota Attainment', 'Salesforce', 'MEDDIC', 'Enterprise Sales', 'Forecasting'],
  'Business Development Representative (BDR)': ['Outbound Prospecting', 'Cold Outreach', 'Lead Qualification', 'CRM', 'HubSpot', 'Salesforce', 'Pipeline Generation', 'Discovery', 'KPI Targets'],
  'Project Manager': ['Project Planning', 'Risk Management', 'Budget Tracking', 'Stakeholder Management', 'Agile', 'Waterfall', 'Jira', 'Milestones', 'Resource Allocation', 'Status Reporting'],
  'Business Analyst': ['Requirements Gathering', 'Process Mapping', 'SQL', 'User Stories', 'Stakeholder Workshops', 'Data Modeling', 'UAT', 'Gap Analysis', 'KPI Dashboards'],
  'Accountant / Auditor': ['Financial Reporting', 'GAAP', 'IFRS', 'Reconciliation', 'Tax Compliance', 'General Ledger', 'QuickBooks', 'Excel', 'Internal Controls', 'Audit Preparation'],
  'Supply Chain & Logistics Manager': ['Inventory Management', 'Procurement', 'Vendor Negotiation', 'Demand Forecasting', 'ERP', 'Logistics Optimization', 'Cost Reduction', 'SLA Tracking'],
  'Technical Recruiter / Talent Acquisition': ['Full-Cycle Recruiting', 'Boolean Search', 'ATS', 'Candidate Sourcing', 'Interview Coordination', 'Offer Negotiation', 'Hiring Manager Partnership', 'Employer Branding'],
  'Human Resources Business Partner (HRBP)': ['Employee Relations', 'Performance Management', 'Onboarding', 'HR Compliance', 'Compensation Planning', 'Org Design', 'HRIS', 'Retention Strategy'],
  'Learning & Development Specialist': ['Curriculum Design', 'LMS', 'Training Facilitation', 'Onboarding Programs', 'Instructional Design', 'Needs Analysis', 'Performance Metrics', 'Coaching'],
  'Registered Nurse / Clinical Specialist': ['Patient Care', 'Triage', 'EHR', 'Clinical Documentation', 'Medication Administration', 'HIPAA Compliance', 'Care Planning', 'Patient Education'],
  'Healthcare Administrator': ['Healthcare Operations', 'HIPAA', 'Revenue Cycle', 'Staff Scheduling', 'Quality Assurance', 'Regulatory Compliance', 'Budget Management', 'EHR Systems'],
  'Legal Counsel / Compliance Officer': ['Contract Review', 'Regulatory Compliance', 'Risk Assessment', 'Data Privacy', 'GDPR', 'Policy Drafting', 'Corporate Governance', 'Dispute Resolution'],
  'Instructional Designer / Educator': ['Curriculum Development', 'E-Learning', 'Articulate Storyline', 'Assessment Design', 'Adult Learning', 'LMS', 'Facilitation', 'Learning Outcomes'],
});


Object.assign(ROLE_KEYWORDS, {
  'AI Prompt Engineer': ['Prompt Engineering', 'System Prompts', 'Few-Shot Prompting', 'Chain-of-Thought', 'LLM Evaluation', 'Structured Outputs', 'Guardrails', 'Amazon Bedrock', 'OpenAI API', 'Claude', 'Gemini'],
  'AI Agent Engineer': ['AI Agents', 'Tool Calling', 'Function Calling', 'Multi-Agent Systems', 'LangGraph', 'MCP', 'RAG', 'Memory Management', 'Workflow Orchestration', 'Python', 'Amazon Bedrock'],
  'Generative AI Engineer': ['Generative AI', 'LLMs', 'RAG', 'Vector Databases', 'Embeddings', 'Fine-Tuning', 'Amazon Bedrock', 'Python', 'FastAPI', 'Evaluation Pipelines'],
  'AI Automation Engineer': ['Workflow Automation', 'Zapier', 'Make', 'n8n', 'APIs', 'Webhooks', 'Python', 'LLM Integration', 'CRM Automation', 'Process Optimization'],
  'AI Solutions Architect': ['AWS', 'Amazon Bedrock', 'SageMaker', 'System Design', 'RAG Architecture', 'Security & Governance', 'Cost Optimization', 'Serverless', 'Enterprise Integration', 'Scalability'],
  'AI Product Manager': ['AI Product Strategy', 'LLM Evaluation', 'User Research', 'Product Roadmap', 'Prompt Prototyping', 'Responsible AI', 'KPIs', 'Go-to-Market', 'Cross-Functional Leadership'],
  'NLP / Computer Vision Engineer': ['PyTorch', 'Transformers', 'Hugging Face', 'OpenCV', 'Deep Learning', 'Python', 'Model Training', 'Tokenization', 'Inference Optimization', 'CUDA'],
  'AI Research Engineer': ['PyTorch', 'Transformers', 'Reinforcement Learning', 'RLHF', 'Benchmarking', 'Distributed Training', 'Paper Implementation', 'Python', 'Experiment Tracking', 'Mathematics'],
});

export function evaluateCvDocument(
  cv: ParsedCv,
  targetRole: string,
  strictness: 'Standard' | 'Technical' | 'Executive' = 'Standard'
): CvAnalysisResult {
  const allSkills = collectAllSkills(cv);
  const fullText = collectCvText(cv);
  const targetKeywords = getTargetKeywords(targetRole);
  const { quantified, total: totalHighlights } = countQuantifiedHighlights(cv);
  const strongVerbCount = countStrongVerbHighlights(cv);

  // 1. Keyword alignment (token-boundary aware to prevent false positives like "Go" matching "good")
  const matchedKeywords = targetKeywords.filter((kw) => matchesKeyword(fullText, kw));
  const missingRoleKeywords = targetKeywords.filter((kw) => !matchesKeyword(fullText, kw));
  const keywordAlignment = clamp(
    targetKeywords.length > 0 ? (matchedKeywords.length / targetKeywords.length) * 100 : 80,
    38,
    98
  );

  // 2. Impact & Metrics score
  const metricRatio = totalHighlights > 0 ? quantified / totalHighlights : 0;
  const verbRatio = totalHighlights > 0 ? strongVerbCount / totalHighlights : 0;
  const impactRaw = metricRatio * 68 + verbRatio * 32;
  const strictnessOffset = strictness === 'Executive' ? -4 : strictness === 'Technical' ? -2 : 0;
  const impactMetrics = clamp(impactRaw + strictnessOffset, 35, 98);

  // 3. Structure & Clarity score
  const summaryWordCount = cv.summary.trim().split(/\s+/).filter(Boolean).length;
  const goodSummaryLength = summaryWordCount >= 32 && summaryWordCount <= 95;
  const hasConsistentDates =
    cv.experience.length > 0 &&
    cv.experience.every((e) => Boolean(e.startDate.trim() && e.endDate.trim()));
  const structureRaw =
    (goodSummaryLength ? 34 : summaryWordCount >= 18 ? 24 : 14) +
    (hasConsistentDates ? 26 : 16) +
    (cv.experience.length >= 2 ? 22 : 12) +
    (cv.skills.length >= 2 ? 18 : 10);
  const structureClarity = clamp(structureRaw, 45, 98);

  // 4. Completeness score
  const hasContact = Boolean(cv.personal.email.trim() && cv.personal.phone.trim() && cv.personal.location.trim());
  const hasLinks = Boolean(cv.personal.linkedin.trim() && cv.personal.portfolio.trim());
  const hasEducation = cv.education.length > 0;
  const hasCertifications = cv.certifications.length > 0;
  const hasProjects = cv.projects.length > 0;
  const completenessRaw =
    (hasContact ? 28 : 14) +
    (hasLinks ? 16 : cv.personal.linkedin.trim() || cv.personal.portfolio.trim() ? 9 : 2) +
    (hasEducation ? 18 : 4) +
    (hasCertifications ? 18 : 5) +
    (hasProjects ? 20 : 6);
  const completeness = clamp(completenessRaw, 40, 100);

  // Overall weighted score
  const overallScore = clamp(
    impactMetrics * 0.32 +
      keywordAlignment * 0.28 +
      structureClarity * 0.22 +
      completeness * 0.18,
    40,
    98
  );

  // ATS checks
  const atsChecks: AtsCheckItem[] = [
    {
      id: 'ats-headings',
      label: 'Standard section headings detected',
      passed: cv.experience.length > 0 && cv.education.length > 0 && allSkills.length > 0,
      detail: 'Experience, Education, and Skills map cleanly to standard ATS parsers.',
    },
    {
      id: 'ats-contact',
      label: 'Complete contact header present',
      passed: hasContact,
      detail: hasContact
        ? 'Email, phone, and location parsed without formatting errors.'
        : 'Add complete email, phone, and city/region details for recruiter contact.',
    },
    {
      id: 'ats-keywords',
      label: `Target role keyword coverage (${matchedKeywords.length}/${targetKeywords.length})`,
      passed: matchedKeywords.length >= Math.ceil(targetKeywords.length * 0.6),
      detail:
        missingRoleKeywords.length > 0
          ? `Consider incorporating: ${missingRoleKeywords.slice(0, 3).join(', ')}.`
          : 'Strong keyword alignment with your selected target role.',
    },
    {
      id: 'ats-quantified',
      label: 'Quantified impact in experience bullets',
      passed: metricRatio >= 0.55,
      detail: `${quantified} of ${totalHighlights} experience bullets include measurable outcomes.`,
    },
    {
      id: 'ats-summary',
      label: 'Focused executive summary length',
      passed: goodSummaryLength,
      detail: `${summaryWordCount} words detected (recommended range: 35â€“85 words).`,
    },
  ];

  const passedAtsCount = atsChecks.filter((item) => item.passed).length;
  const atsScore = clamp((passedAtsCount / atsChecks.length) * 65 + keywordAlignment * 0.35, 42, 99);
  const atsRating: CvAnalysisResult['atsRating'] =
    atsScore >= 82 ? 'Strong' : atsScore >= 68 ? 'Good' : 'Needs Attention';

  // Extracted skills metrics (top 7 for visual chart)
  const extractedSkills: ExtractedSkillMetric[] = [];
  cv.skills.forEach((group) => {
    group.items.forEach((skill, idx) => {
      const isTarget = targetKeywords.some((kw) => kw.toLowerCase() === skill.toLowerCase());
      const mentionsInExperience = cv.experience
        .flatMap((exp) => exp.highlights)
        .filter((h) => h.toLowerCase().includes(skill.toLowerCase())).length;
      const relevanceScore = clamp(
        (isTarget ? 84 : 68) + Math.min(12, mentionsInExperience * 5) - Math.min(8, idx * 2),
        58,
        98
      );
      extractedSkills.push({
        name: skill,
        category: group.category,
        relevanceScore,
        demandLevel: isTarget ? 'High' : relevanceScore >= 76 ? 'Core' : 'Growing',
      });
    });
  });
  extractedSkills.sort((a, b) => b.relevanceScore - a.relevanceScore);

  // Strengths
  const strengths: string[] = [];
  if (metricRatio >= 0.55) {
    strengths.push(
      `Strong outcome orientation: ${quantified} of ${totalHighlights} experience highlights include concrete metrics.`
    );
  }
  if (matchedKeywords.length >= 5) {
    strengths.push(
      `High domain alignment for ${targetRole} with core capabilities in ${matchedKeywords.slice(0, 4).join(', ')}.`
    );
  }
  if (cv.projects.length > 0) {
    strengths.push(
      `Hands-on technical depth demonstrated through ${cv.projects.length} documented project initiative${cv.projects.length > 1 ? 's' : ''}.`
    );
  }
  if (cv.certifications.length > 0) {
    strengths.push(
      `Verified credentials (${cv.certifications[0].name}) reinforce technical credibility with hiring panels.`
    );
  }
  if (strengths.length < 3) {
    strengths.push('Clean chronological progression makes career trajectory straightforward to scan.');
  }

  // Weaknesses
  const weaknesses: string[] = [];
  if (missingRoleKeywords.length > 0) {
    weaknesses.push(
      `Key ${targetRole} terms are underrepresented (${missingRoleKeywords.slice(0, 3).join(', ')}).`
    );
  }
  if (metricRatio < 0.65) {
    weaknesses.push(
      'Several experience bullets describe responsibilities rather than measurable business or performance impact.'
    );
  }
  if (!cv.personal.portfolio.trim()) {
    weaknesses.push('No portfolio, GitHub, or architecture showcase link is listed in the contact header.');
  }
  if (!goodSummaryLength) {
    weaknesses.push(
      summaryWordCount < 32
        ? 'Professional summary is too brief to position senior scope and domain focus.'
        : 'Professional summary runs slightly long; tightening to 3 concise sentences improves first-scan retention.'
    );
  }
  if (cv.certifications.length === 0) {
    weaknesses.push('No cloud, methodology, or domain certifications are currently listed.');
  }

  // Missing Information
  const missingInfo: MissingInfoItem[] = [];
  if (!cv.personal.portfolio.trim()) {
    missingInfo.push({
      id: 'miss-portfolio',
      title: 'Portfolio or GitHub URL',
      detail: 'Adding a direct portfolio or repository link increases engineering & product recruiter callbacks.',
      targetSection: 'personal',
      impact: 'Medium',
    });
  }
  if (!cv.personal.linkedin.trim()) {
    missingInfo.push({
      id: 'miss-linkedin',
      title: 'LinkedIn profile link',
      detail: 'Recruiters cross-reference LinkedIn profiles during initial screening.',
      targetSection: 'personal',
      impact: 'Medium',
    });
  }
  if (cv.certifications.length === 0) {
    missingInfo.push({
      id: 'miss-certs',
      title: 'Professional certifications',
      detail: 'Include relevant cloud, security, or leadership credentials if held.',
      targetSection: 'certifications',
      impact: 'Medium',
    });
  }
  if (missingRoleKeywords.length >= 2) {
    missingInfo.push({
      id: 'miss-keywords',
      title: `Role-specific competencies (${missingRoleKeywords.slice(0, 2).join(', ')})`,
      detail: `Explicitly add these skills if you have hands-on experience to improve ${targetRole} ATS matching.`,
      targetSection: 'skills',
      impact: 'High',
    });
  }
  if (cv.projects.length === 0) {
    missingInfo.push({
      id: 'miss-projects',
      title: 'Selected projects or case studies',
      detail: 'Documenting 1â€“2 flagship projects clarifies end-to-end ownership.',
      targetSection: 'projects',
      impact: 'Medium',
    });
  }

  // Actionable Suggestions
  const suggestions: ImprovementSuggestion[] = [
    {
      id: 'sug-summary',
      title: 'Sharpen your professional summary with scope and headline outcomes',
      rationale:
        'Lead with years of experience, core architecture or domain specialty, and one headline metric in the first two lines.',
      priority: goodSummaryLength ? 'Medium' : 'High',
      targetSection: 'summary',
    },
    ...(missingRoleKeywords.length > 0
      ? [
          {
            id: 'sug-keywords',
            title: `Surface missing ${targetRole} keywords where genuine experience exists`,
            rationale: `Weave ${missingRoleKeywords.slice(0, 3).join(', ')} naturally into your Technical Skills and recent role bullets.`,
            priority: 'High' as const,
            targetSection: 'skills' as const,
          },
        ]
      : []),
    {
      id: 'sug-metrics',
      title: 'Quantify team scale, latency, or revenue impact in earlier roles',
      rationale:
        'Replacing activity descriptions with before/after percentages or user scale improves recruiter screening scores.',
      priority: metricRatio < 0.65 ? 'High' : 'Medium',
      targetSection: 'experience',
    },
    ...(!cv.personal.portfolio.trim()
      ? [
          {
            id: 'sug-portfolio',
            title: 'Add a verified portfolio or GitHub link in Personal Information',
            rationale: 'Gives hiring managers immediate proof of craft without waiting for follow-up emails.',
            priority: 'Medium' as const,
            targetSection: 'personal' as const,
          },
        ]
      : []),
    {
      id: 'sug-projects',
      title: 'Pair each project description with a measurable adoption or reliability result',
      rationale: 'Concise outcome lines distinguish production initiatives from exploratory prototypes.',
      priority: 'Low',
      targetSection: 'projects',
    },
  ];

  // Recommended Professional Summary tailored to the actual parsed CV
  const topSkillsText = extractedSkills
    .slice(0, 4)
    .map((s) => s.name)
    .join(', ');
  const latestRole = cv.experience[0];
  const recommendedSummary = `${targetRole} with a track record of delivering high-reliability digital products and scalable platforms${latestRole ? `, most recently as ${latestRole.role} at ${latestRole.company}` : ''}. Deep expertise across ${topSkillsText || 'modern cloud and web technologies'}, combining technical rigour with measurable product outcomes. Proven partner to product and design leadership in reducing delivery friction, mentoring multidisciplinary teams, and shipping resilient customer-facing systems.`;

  // Qualified roles recommendation aligned with target role family
  const [secondaryRole, tertiaryRole] = getAdjacentRoles(targetRole);
  const qualifiedRoles = [
    {
      title: targetRole,
      matchPercent: clamp(overallScore + 4, 65, 96),
      rationale: `Strong alignment across ${matchedKeywords.slice(0, 3).join(', ') || 'core skills'} and recent leadership scope.`,
    },
    {
      title: secondaryRole,
      matchPercent: clamp(overallScore + 1, 62, 94),
      rationale: 'Direct fit based on end-to-end delivery history and documented production projects.',
    },
    {
      title: tertiaryRole,
      matchPercent: clamp(overallScore - 4, 58, 90),
      rationale: 'Well-positioned for cross-team ownership and mentoring responsibilities.',
    },
  ];

  return {
    overallScore,
    atsScore,
    atsRating,
    breakdown: {
      impactMetrics,
      structureClarity,
      keywordAlignment,
      completeness,
    },
    atsChecks,
    extractedSkills: extractedSkills.slice(0, 7),
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 4),
    missingInfo,
    suggestions,
    recommendedSummary,
    missingRoleKeywords,
    qualifiedRoles,
  };
}


