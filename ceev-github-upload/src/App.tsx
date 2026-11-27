import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AnalysisHistoryEntry,
  AppPage,
  CvDocumentRecord,
  ParsedCv,
  UserProfile,
} from './types/cv';
import { evaluateCvDocument, ROLE_KEYWORDS } from './utils/cvAnalysisEngine';
import {
  createSafeId,
  safeParseDocuments,
  safeParseHistory,
  safeParseUserProfile,
} from './utils/storageSafety';
import { getCurrentUserClaims, signOutUser } from './services/auth';
import { fetchUserProfile, saveUserProfile } from './services/api';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { UploadPageView } from './components/UploadPageView';
import { CvProcessingView } from './components/CvProcessingView';
import { AnalysisDashboardView } from './components/AnalysisDashboardView';
import { MyDocumentsView, type ImportedCvBackupPayload } from './components/MyDocumentsView';
import { AnalysisHistoryView } from './components/AnalysisHistoryView';
import { HelpSupportView } from './components/HelpSupportView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { WelcomeLandingView } from './components/WelcomeLandingView';
import type { UploadedFilePayload } from './components/UploadDropzone';

const STORAGE_KEYS = {
  docs: 'ceev_cv_documents_v2',
  history: 'ceev_analysis_history_v2',
  profile: 'ceev_user_profile_v2',
};

const INITIAL_USER_PROFILE: UserProfile = {
  fullName: 'Account Member',
  email: '',
  currentRole: '',
  targetRole: 'Staff Full-Stack Engineer',
  experienceLevel: 'Mid-Level',
  location: '',
  avatarUrl: '',
  preferences: {
    targetIndustry: '',
    scoringStrictness: 'Standard',
    autoSuggestRewrites: true,
    weeklyCareerDigest: false,
  },
};

interface PendingUploadJob {
  fileName: string;
  fileFormat: 'PDF' | 'DOCX';
  fileSizeBytes: number;
  targetRole: string;
  s3Key?: string;
  previousProfileSignature: string;
}

function readStorageItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function deriveNameFromEmail(email: string): string {
  const localPart = email.split('@')[0]?.trim() ?? '';
  if (!localPart) return 'Account Member';
  const formatted = localPart
    .replace(/[._-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
  return formatted || 'Account Member';
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val.trim() : fallback;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function mapBackendProfileToParsedCv(
  raw: Record<string, unknown> | null | undefined,
  fallbackProfile: UserProfile,
  targetRole: string
): ParsedCv | null {
  if (!raw || typeof raw !== 'object') return null;

  const src =
    (raw.parsedProfile as Record<string, unknown> | undefined) ??
    (raw.parsedCv as Record<string, unknown> | undefined) ??
    (raw.parsed_cv as Record<string, unknown> | undefined) ??
    (raw.profile as Record<string, unknown> | undefined) ??
    (raw.Item as Record<string, unknown> | undefined) ??
    raw;

  if (!src || typeof src !== 'object') return null;

  if (src.personal && typeof src.personal === 'object' && Array.isArray(src.experience)) {
    const p = src.personal as Record<string, unknown>;
    return {
      personal: {
        fullName: asString(p.fullName, fallbackProfile.fullName),
        headline: asString(p.headline, fallbackProfile.currentRole || targetRole),
        email: asString(p.email, fallbackProfile.email),
        phone: asString(p.phone),
        location: asString(p.location, fallbackProfile.location),
        linkedin: asString(p.linkedin),
        portfolio: asString(p.portfolio),
      },
      summary: asString(src.summary),
      experience: Array.isArray(src.experience) ? (src.experience as ParsedCv['experience']) : [],
      education: Array.isArray(src.education) ? (src.education as ParsedCv['education']) : [],
      skills: Array.isArray(src.skills) ? (src.skills as ParsedCv['skills']) : [],
      certifications: Array.isArray(src.certifications)
        ? (src.certifications as ParsedCv['certifications'])
        : [],
      projects: Array.isArray(src.projects) ? (src.projects as ParsedCv['projects']) : [],
    };
  }

  const contact = ((src.personalInfo ?? src.contact) as Record<string, unknown> | undefined) ?? {};
  const fullName =
    asString(src.fullName) ||
    asString(src.full_name) ||
    asString(src.name) ||
    asString(contact.name);
  const summary =
    asString(src.summary) ||
    asString(src.professionalSummary) ||
    asString(src.professional_summary);

  const rawExp = Array.isArray(src.experience)
    ? src.experience
    : Array.isArray(src.work_experience)
      ? src.work_experience
      : Array.isArray(src.workExperience)
        ? src.workExperience
        : [];

  const experience = rawExp.map((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const highlights = asStringArray(
      item.highlights ?? item.bullets ?? item.responsibilities ?? item.achievements
    );
    return {
      id: asString(item.id) || createSafeId('exp'),
      role: asString(item.role || item.title || item.position, targetRole),
      company: asString(item.company || item.organization || item.employer, 'Organization'),
      location: asString(item.location),
      startDate: asString(item.startDate || item.start_date || item.dates),
      endDate: asString(item.endDate || item.end_date, 'Present'),
      highlights:
        highlights.length > 0
          ? highlights
          : asString(item.description)
            ? [asString(item.description)]
            : [],
    };
  });

  const rawEdu = Array.isArray(src.education) ? src.education : [];
  const education = rawEdu.map((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    return {
      id: asString(item.id) || createSafeId('edu'),
      degree: asString(item.degree || item.qualification, 'Degree'),
      institution: asString(item.institution || item.school || item.university),
      location: asString(item.location),
      graduationYear: asString(item.graduationYear || item.graduation_year || item.year),
      honors: asString(item.honors) || undefined,
    };
  });

  let skills: ParsedCv['skills'] = [];
  if (Array.isArray(src.skills)) {
    if (src.skills.length > 0 && typeof src.skills[0] === 'string') {
      skills = [{ category: 'Extracted Skills', items: asStringArray(src.skills) }];
    } else {
      skills = src.skills
        .map((group) => {
          const g = (group ?? {}) as Record<string, unknown>;
          return {
            category: asString(g.category || g.name, 'Skills'),
            items: asStringArray(g.items || g.skills),
          };
        })
        .filter((g) => g.items.length > 0);
    }
  }

  const rawCerts = Array.isArray(src.certifications) ? src.certifications : [];
  const certifications = rawCerts.map((entry) => {
    if (typeof entry === 'string') {
      return { id: createSafeId('cert'), name: entry, issuer: '', year: '' };
    }
    const item = (entry ?? {}) as Record<string, unknown>;
    return {
      id: asString(item.id) || createSafeId('cert'),
      name: asString(item.name || item.title),
      issuer: asString(item.issuer || item.organization),
      year: asString(item.year || item.date),
    };
  });

  const rawProjects = Array.isArray(src.projects) ? src.projects : [];
  const projects = rawProjects.map((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    return {
      id: asString(item.id) || createSafeId('proj'),
      name: asString(item.name || item.title, 'Project'),
      role: asString(item.role),
      techStack: asStringArray(item.techStack || item.tech_stack || item.technologies),
      description: asString(item.description),
      impact: asString(item.impact) || undefined,
    };
  });

  const hasContent =
    Boolean(fullName) ||
    Boolean(summary) ||
    experience.length > 0 ||
    education.length > 0 ||
    skills.length > 0;

  if (!hasContent) return null;

  return {
    personal: {
      fullName: fullName || fallbackProfile.fullName,
      headline: asString(src.headline || src.title, fallbackProfile.currentRole || targetRole),
      email: asString(src.email || contact.email, fallbackProfile.email),
      phone: asString(src.phone || contact.phone),
      location: asString(src.location || contact.location, fallbackProfile.location),
      linkedin: asString(src.linkedin || contact.linkedin),
      portfolio: asString(src.portfolio || src.github || contact.portfolio),
    },
    summary,
    experience,
    education,
    skills,
    certifications,
    projects,
  };
}

function buildFallbackParsedCv(
  fileName: string,
  targetRole: string,
  profile: UserProfile
): ParsedCv {
  const displayName =
    profile.fullName.trim() && profile.fullName !== 'Account Member'
      ? profile.fullName.trim()
      : fileName
          .replace(/\.(pdf|docx)$/i, '')
          .replace(/[_-]+/g, ' ')
          .replace(/\b(cv|resume|final|draft|v\d+|20\d{2})\b/gi, '')
          .replace(/\s+/g, ' ')
          .trim() || 'Candidate';

  const roleKeywords = ROLE_KEYWORDS[targetRole] ?? [
    'Problem Solving',
    'Cross-Functional Collaboration',
    'Stakeholder Communication',
    'Project Delivery',
  ];

  return {
    personal: {
      fullName: displayName,
      headline: profile.currentRole.trim() || targetRole,
      email: profile.email.trim(),
      phone: '',
      location: profile.location.trim(),
      linkedin: '',
      portfolio: '',
    },
    summary: `Uploaded ${fileName}. Waiting for parsed content or edit inline below.`,
    experience: [
      {
        id: createSafeId('exp'),
        role: profile.currentRole.trim() || targetRole,
        company: 'Current Organization',
        location: profile.location.trim() || 'Remote',
        startDate: 'Jan 2023',
        endDate: 'Present',
        highlights: [
          `Delivered core ${targetRole} initiatives utilizing ${roleKeywords.slice(0, 2).join(' and ')}.`,
        ],
      },
    ],
    education: [],
    skills: [{ category: 'Core Capabilities', items: roleKeywords.slice(0, 4) }],
    certifications: [],
    projects: [],
  };
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [documents, setDocuments] = useState<CvDocumentRecord[]>(() =>
    safeParseDocuments(readStorageItem(STORAGE_KEYS.docs), [])
  );
  const [history, setHistory] = useState<AnalysisHistoryEntry[]>(() =>
    safeParseHistory(readStorageItem(STORAGE_KEYS.history), [])
  );
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    safeParseUserProfile(readStorageItem(STORAGE_KEYS.profile), INITIAL_USER_PROFILE)
  );
  const [activeDocumentId, setActiveDocumentId] = useState<string>(() => {
    const initialDocs = safeParseDocuments(readStorageItem(STORAGE_KEYS.docs), []);
    return initialDocs[0]?.id ?? '';
  });
  const [pendingUpload, setPendingUpload] = useState<PendingUploadJob | null>(null);
  const [lastProfileSignature, setLastProfileSignature] = useState('');

  const hydrateCloudProfile = useCallback(
    async (profileSeed: UserProfile) => {
      try {
        const cloudData = await fetchUserProfile<Record<string, unknown>>();
        setLastProfileSignature(JSON.stringify(cloudData));
        const mapped = mapBackendProfileToParsedCv(
          cloudData,
          profileSeed,
          profileSeed.targetRole || 'Staff Full-Stack Engineer'
        );
        if (!mapped) return;

        setDocuments((prev) => {
          if (prev.length > 0) return prev;
          const nowIso = new Date().toISOString();
          const newId = createSafeId('doc');
          setActiveDocumentId(newId);
          return [
            {
              id: newId,
              fileName: asString(cloudData.fileName || cloudData.file_name, 'Synced_CV.pdf'),
              fileFormat: 'PDF',
              fileSizeBytes: 0,
              uploadedAt: nowIso,
              updatedAt: nowIso,
              targetRole: profileSeed.targetRole || 'Staff Full-Stack Engineer',
              status: 'Analysed',
              version: 1,
              parsedCv: mapped,
              completedSuggestionIds: [],
            },
          ];
        });
      } catch {
        // New user may not have a DynamoDB item yet
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      try {
        const claims = await getCurrentUserClaims();
        if (!active) return;

        if (claims) {
          let nextProfile = userProfile;
          setUserProfile((prev) => {
            nextProfile = {
              ...prev,
              email: claims.email || prev.email,
              fullName:
                claims.name ||
                (prev.fullName !== 'Account Member'
                  ? prev.fullName
                  : deriveNameFromEmail(claims.email)),
            };
            return nextProfile;
          });
          setIsAuthenticated(true);
          void hydrateCloudProfile(nextProfile);
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        if (active) setIsAuthenticated(false);
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, [hydrateCloudProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(documents));
    } catch {
      // Ignore storage quota errors
    }
  }, [documents]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(userProfile));
    } catch {
      // Ignore storage quota errors
    }
  }, [userProfile]);

  const handleCreateAccount = useCallback(
    (payload: { fullName: string; email: string; targetRole: string }) => {
      const nextProfile: UserProfile = {
        ...userProfile,
        fullName: payload.fullName,
        email: payload.email,
        targetRole: payload.targetRole,
      };
      setUserProfile(nextProfile);
      setIsAuthenticated(true);
      setActivePage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      void hydrateCloudProfile(nextProfile);
    },
    [userProfile, hydrateCloudProfile]
  );

  const handleSignIn = useCallback(
    (payload: { email: string; fullName?: string }) => {
      const nextProfile: UserProfile = {
        ...userProfile,
        email: payload.email || userProfile.email,
        fullName:
          payload.fullName ||
          (userProfile.fullName && userProfile.fullName !== 'Account Member'
            ? userProfile.fullName
            : deriveNameFromEmail(payload.email)),
      };
      setUserProfile(nextProfile);
      setIsAuthenticated(true);
      setActivePage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      void hydrateCloudProfile(nextProfile);
    },
    [userProfile, hydrateCloudProfile]
  );

  const handleSignOut = useCallback(() => {
    signOutUser();
    setIsAuthenticated(false);
    setActivePage('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateTo = useCallback((page: AppPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartUpload = useCallback(
    (payload: UploadedFilePayload, targetRole?: string) => {
      const resolvedRole = targetRole || userProfile.targetRole || 'Staff Full-Stack Engineer';
      setPendingUpload({
        fileName: payload.fileName,
        fileFormat: payload.fileFormat,
        fileSizeBytes: payload.fileSizeBytes,
        targetRole: resolvedRole,
        s3Key: payload.s3Key,
        previousProfileSignature: lastProfileSignature,
      });
      setActivePage('processing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [userProfile.targetRole, lastProfileSignature]
  );

  const handleProcessingComplete = useCallback(
    (backendProfile?: Record<string, unknown> | null) => {
      if (!pendingUpload) {
        setActivePage('analysis');
        return;
      }

      if (backendProfile) {
        setLastProfileSignature(JSON.stringify(backendProfile));
      }

      const nowIso = new Date().toISOString();
      const parsedCv =
        mapBackendProfileToParsedCv(backendProfile, userProfile, pendingUpload.targetRole) ??
        buildFallbackParsedCv(pendingUpload.fileName, pendingUpload.targetRole, userProfile);

      const newDocId = createSafeId('doc');
      const newDoc: CvDocumentRecord = {
        id: newDocId,
        fileName: pendingUpload.fileName,
        fileFormat: pendingUpload.fileFormat,
        fileSizeBytes: pendingUpload.fileSizeBytes,
        uploadedAt: nowIso,
        updatedAt: nowIso,
        targetRole: pendingUpload.targetRole,
        status: 'Analysed',
        version: 1,
        parsedCv,
        completedSuggestionIds: [],
      };

      const evaluation = evaluateCvDocument(
        parsedCv,
        pendingUpload.targetRole,
        userProfile.preferences.scoringStrictness
      );

      const prevLatestScore = history[0]?.overallScore ?? null;
      const newHistoryEntry: AnalysisHistoryEntry = {
        id: createSafeId('hist'),
        documentId: newDocId,
        fileName: newDoc.fileName,
        versionLabel: 'v1  AWS Parsed',
        targetRole: newDoc.targetRole,
        analysedAt: nowIso,
        overallScore: evaluation.overallScore,
        atsScore: evaluation.atsScore,
        scoreDelta: prevLatestScore !== null ? evaluation.overallScore - prevLatestScore : null,
        summaryNote: `Parsed ${parsedCv.experience.length} role${parsedCv.experience.length === 1 ? '' : 's'} and ${parsedCv.skills.flatMap((s) => s.items).length} skills (${evaluation.atsRating} ATS fit).`,
      };

      setDocuments((prev) => [newDoc, ...prev]);
      setHistory((prev) => [newHistoryEntry, ...prev]);
      setActiveDocumentId(newDocId);
      setPendingUpload(null);
      setActivePage('analysis');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pendingUpload, history, userProfile]
  );

  const handleImportJsonBackup = useCallback(
    (payload: ImportedCvBackupPayload) => {
      const nowIso = new Date().toISOString();
      const resolvedRole =
        payload.targetRole || userProfile.targetRole || 'Staff Full-Stack Engineer';
      const newDocId = createSafeId('doc');
      const restoredDoc: CvDocumentRecord = {
        id: newDocId,
        fileName: payload.fileName,
        fileFormat: payload.fileFormat,
        fileSizeBytes: payload.fileSizeBytes,
        uploadedAt: nowIso,
        updatedAt: nowIso,
        targetRole: resolvedRole,
        status: 'Analysed',
        version: 1,
        parsedCv: payload.parsedCv,
        completedSuggestionIds: [],
      };

      const evaluation = evaluateCvDocument(
        payload.parsedCv,
        resolvedRole,
        userProfile.preferences.scoringStrictness
      );
      const prevLatestScore = history[0]?.overallScore ?? null;
      const newHistoryEntry: AnalysisHistoryEntry = {
        id: createSafeId('hist'),
        documentId: newDocId,
        fileName: restoredDoc.fileName,
        versionLabel: 'v1  Imported JSON',
        targetRole: restoredDoc.targetRole,
        analysedAt: nowIso,
        overallScore: evaluation.overallScore,
        atsScore: evaluation.atsScore,
        scoreDelta: prevLatestScore !== null ? evaluation.overallScore - prevLatestScore : null,
        summaryNote: `Restored ${payload.parsedCv.experience.length} role${payload.parsedCv.experience.length === 1 ? '' : 's'} and ${payload.parsedCv.skills.flatMap((s) => s.items).length} skills from JSON backup.`,
      };

      setDocuments((prev) => [restoredDoc, ...prev]);
      setHistory((prev) => [newHistoryEntry, ...prev]);
      setActiveDocumentId(newDocId);
      setActivePage('analysis');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [history, userProfile.targetRole, userProfile.preferences.scoringStrictness]
  );

  const handleOpenDocument = useCallback(
    (documentId: string) => {
      const exists = documents.some((d) => d.id === documentId);
      if (exists) {
        setActiveDocumentId(documentId);
        navigateTo('analysis');
      } else if (documents[0]) {
        setActiveDocumentId(documents[0].id);
        navigateTo('analysis');
      } else {
        navigateTo('upload');
      }
    },
    [documents, navigateTo]
  );

  const handleUpdateDocumentCv = useCallback((documentId: string, nextCv: ParsedCv) => {
    const nowIso = new Date().toISOString();
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === documentId
          ? {
              ...doc,
              parsedCv: nextCv,
              status: 'Analysed',
              updatedAt: nowIso,
            }
          : doc
      )
    );
    void saveUserProfile({ parsedCv: nextCv, updatedAt: nowIso }).catch(() => {
      // Non-blocking background sync to PUT /profile
    });
  }, []);

  const handleUpdateTargetRole = useCallback((documentId: string, targetRole: string) => {
    const nowIso = new Date().toISOString();
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === documentId ? { ...doc, targetRole, updatedAt: nowIso } : doc
      )
    );
  }, []);

  const handleToggleSuggestion = useCallback((documentId: string, suggestionId: string) => {
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== documentId) return doc;
        const exists = doc.completedSuggestionIds.includes(suggestionId);
        return {
          ...doc,
          completedSuggestionIds: exists
            ? doc.completedSuggestionIds.filter((id) => id !== suggestionId)
            : [...doc.completedSuggestionIds, suggestionId],
        };
      })
    );
  }, []);

  const handleSaveSnapshot = useCallback(
    (documentId: string, overallScore: number, atsScore: number) => {
      const doc = documents.find((d) => d.id === documentId);
      if (!doc) return;

      const prevDocHistory = history.find((h) => h.documentId === documentId);
      const nextVersion = doc.version + 1;
      const nowIso = new Date().toISOString();

      setDocuments((prev) =>
        prev.map((item) =>
          item.id === documentId ? { ...item, version: nextVersion, updatedAt: nowIso } : item
        )
      );

      const newEntry: AnalysisHistoryEntry = {
        id: createSafeId('hist'),
        documentId: doc.id,
        fileName: doc.fileName,
        versionLabel: `v${nextVersion}  Snapshot`,
        targetRole: doc.targetRole,
        analysedAt: nowIso,
        overallScore,
        atsScore,
        scoreDelta: prevDocHistory ? overallScore - prevDocHistory.overallScore : null,
        summaryNote: 'Saved revised CV snapshot after inline edits and recommendation updates.',
      };
      setHistory((prev) => [newEntry, ...prev]);

      void saveUserProfile({
        parsedCv: doc.parsedCv,
        targetRole: doc.targetRole,
        updatedAt: nowIso,
      }).catch(() => {});
    },
    [documents, history]
  );

  const handleDuplicateDocument = useCallback(
    (documentId: string) => {
      const source = documents.find((d) => d.id === documentId);
      if (!source) return;
      const nowIso = new Date().toISOString();
      const copyName = source.fileName.replace(/(\.(pdf|docx))$/i, `_Copy$1`);
      const cloned: CvDocumentRecord = {
        ...JSON.parse(JSON.stringify(source)),
        id: createSafeId('doc'),
        fileName: copyName,
        uploadedAt: nowIso,
        updatedAt: nowIso,
        version: 1,
        status: 'Draft',
      };
      setDocuments((prev) => [cloned, ...prev]);
    },
    [documents]
  );

  const handleDeleteDocument = useCallback(
    (documentId: string) => {
      const remaining = documents.filter((doc) => doc.id !== documentId);
      setDocuments(remaining);
      if (activeDocumentId === documentId) {
        setActiveDocumentId(remaining[0]?.id ?? '');
      }
    },
    [documents, activeDocumentId]
  );

  const handleClearWorkspaceData = useCallback(() => {
    setDocuments([]);
    setHistory([]);
    setActiveDocumentId('');
    try {
      window.localStorage.removeItem(STORAGE_KEYS.docs);
      window.localStorage.removeItem(STORAGE_KEYS.history);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin text-[#235A84]" />
        <span className="text-sm font-medium">Checking session...</span>
      </div>
    );
  }

  const activeDocument =
    documents.find((doc) => doc.id === activeDocumentId) ?? documents[0] ?? null;

  if (!isAuthenticated) {
    return (
      <WelcomeLandingView
        onCreateAccount={handleCreateAccount}
        onSignIn={handleSignIn}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <Navbar
        activePage={activePage}
        onNavigate={navigateTo}
        userProfile={userProfile}
      />

      <main className="flex-1">
        {activePage === 'dashboard' && (
          <DashboardView
            documents={documents}
            targetRole={userProfile.targetRole}
            scoringStrictness={userProfile.preferences.scoringStrictness}
            onTargetRoleChange={(nextRole) =>
              setUserProfile((prev) => ({ ...prev, targetRole: nextRole }))
            }
            onUploadConfirmed={(payload) => handleStartUpload(payload)}
            onOpenDocument={handleOpenDocument}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'upload' && (
          <UploadPageView
            defaultTargetRole={userProfile.targetRole}
            onStartUpload={handleStartUpload}
            onImportJsonBackup={handleImportJsonBackup}
          />
        )}

        {activePage === 'processing' && pendingUpload && (
          <CvProcessingView
            fileName={pendingUpload.fileName}
            fileFormat={pendingUpload.fileFormat}
            fileSizeBytes={pendingUpload.fileSizeBytes}
            targetRole={pendingUpload.targetRole}
            previousProfileSignature={pendingUpload.previousProfileSignature}
            onComplete={handleProcessingComplete}
            onCancel={() => {
              setPendingUpload(null);
              navigateTo('dashboard');
            }}
          />
        )}

        {activePage === 'analysis' && activeDocument && (
          <AnalysisDashboardView
            documents={documents}
            activeDocument={activeDocument}
            scoringStrictness={userProfile.preferences.scoringStrictness}
            onSelectDocument={(id) => setActiveDocumentId(id)}
            onUpdateDocumentCv={handleUpdateDocumentCv}
            onUpdateTargetRole={handleUpdateTargetRole}
            onToggleSuggestion={handleToggleSuggestion}
            onSaveSnapshot={handleSaveSnapshot}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'analysis' && !activeDocument && (
          <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
            <h1 className="text-xl font-semibold text-slate-900">No CV selected</h1>
            <p className="text-sm text-slate-600">
              Upload a CV document to inspect parsed sections and AI recommendations.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('upload')}
              className="px-4 py-2.5 rounded-lg bg-[#235A84] text-white text-sm font-medium cursor-pointer"
            >
              Upload a CV
            </button>
          </div>
        )}

        {activePage === 'documents' && (
          <MyDocumentsView
            documents={documents}
            activeDocumentId={activeDocumentId}
            scoringStrictness={userProfile.preferences.scoringStrictness}
            onOpenDocument={handleOpenDocument}
            onDuplicateDocument={handleDuplicateDocument}
            onDeleteDocument={handleDeleteDocument}
            onImportJsonBackup={handleImportJsonBackup}
            onNavigate={navigateTo}
          />
        )}

        {activePage === 'history' && (
          <AnalysisHistoryView
            history={history}
            existingDocumentIds={documents.map((doc) => doc.id)}
            onOpenDocument={handleOpenDocument}
          />
        )}

        {activePage === 'help' && <HelpSupportView />}

        {activePage === 'profile' && (
          <ProfileSettingsView
            profile={userProfile}
            onSaveProfile={setUserProfile}
            onClearWorkspaceData={handleClearWorkspaceData}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/70 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>ceev  AI Career Intelligence  Your CV, Decoded</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('upload')}
              className="hover:text-slate-800 transition-colors cursor-pointer"
            >
              Upload CV
            </button>
            <button
              type="button"
              onClick={() => navigateTo('help')}
              className="hover:text-slate-800 transition-colors cursor-pointer"
            >
              Help &amp; Support
            </button>
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="hover:text-slate-800 transition-colors cursor-pointer"
            >
              Profile &amp; Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

