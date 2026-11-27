export type AppPage =
  | 'dashboard'
  | 'upload'
  | 'processing'
  | 'analysis'
  | 'documents'
  | 'history'
  | 'help'
  | 'profile';

export type CvSectionKey =
  | 'personal'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'projects';

export interface PersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
}

export interface WorkExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  graduationYear: string;
  honors?: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  techStack: string[];
  description: string;
  impact?: string;
}

export interface ParsedCv {
  personal: PersonalInfo;
  summary: string;
  experience: WorkExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  certifications: CertificationItem[];
  projects: ProjectItem[];
}

export interface AtsCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ExtractedSkillMetric {
  name: string;
  category: string;
  relevanceScore: number; // 0 - 100
  demandLevel: 'High' | 'Core' | 'Growing';
}

export interface MissingInfoItem {
  id: string;
  title: string;
  detail: string;
  targetSection: CvSectionKey;
  impact: 'High' | 'Medium';
}

export interface ImprovementSuggestion {
  id: string;
  title: string;
  rationale: string;
  priority: 'High' | 'Medium' | 'Low';
  targetSection: CvSectionKey;
}

export interface ScoreBreakdown {
  impactMetrics: number;
  structureClarity: number;
  keywordAlignment: number;
  completeness: number;
}

export interface CvAnalysisResult {
  overallScore: number;
  atsScore: number;
  atsRating: 'Strong' | 'Good' | 'Needs Attention';
  breakdown: ScoreBreakdown;
  atsChecks: AtsCheckItem[];
  extractedSkills: ExtractedSkillMetric[];
  strengths: string[];
  weaknesses: string[];
  missingInfo: MissingInfoItem[];
  suggestions: ImprovementSuggestion[];
  recommendedSummary: string;
  missingRoleKeywords: string[];
  qualifiedRoles: {
    title: string;
    matchPercent: number;
    rationale: string;
  }[];
}

export interface CvDocumentRecord {
  id: string;
  fileName: string;
  fileFormat: 'PDF' | 'DOCX';
  fileSizeBytes: number;
  uploadedAt: string;
  updatedAt: string;
  targetRole: string;
  status: 'Analysed' | 'Draft';
  version: number;
  parsedCv: ParsedCv;
  completedSuggestionIds: string[];
  isSample?: boolean;
}

export interface AnalysisHistoryEntry {
  id: string;
  documentId: string;
  fileName: string;
  versionLabel: string;
  targetRole: string;
  analysedAt: string;
  overallScore: number;
  atsScore: number;
  scoreDelta: number | null;
  summaryNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedFollowUps?: string[];
}

export interface UserProfile {
  fullName: string;
  email: string;
  currentRole: string;
  targetRole: string;
  experienceLevel: 'Early Career' | 'Mid-Level' | 'Senior' | 'Staff / Lead' | 'Executive';
  location: string;
  avatarUrl: string;
  preferences: {
    targetIndustry: string;
    scoringStrictness: 'Standard' | 'Technical' | 'Executive';
    autoSuggestRewrites: boolean;
    weeklyCareerDigest: boolean;
  };
}
