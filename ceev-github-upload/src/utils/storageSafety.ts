import type {
  AnalysisHistoryEntry,
  CvDocumentRecord,
  UserProfile,
} from '../types/cv';

export function createSafeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function safeParseDocuments(
  raw: string | null,
  fallback: CvDocumentRecord[]
): CvDocumentRecord[] {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const valid = parsed.filter(
      (item): item is CvDocumentRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CvDocumentRecord).id === 'string' &&
        typeof (item as CvDocumentRecord).fileName === 'string' &&
        typeof (item as CvDocumentRecord).targetRole === 'string' &&
        typeof (item as CvDocumentRecord).parsedCv === 'object' &&
        (item as CvDocumentRecord).parsedCv !== null &&
        typeof (item as CvDocumentRecord).parsedCv.personal === 'object' &&
        Array.isArray((item as CvDocumentRecord).parsedCv.experience) &&
        Array.isArray((item as CvDocumentRecord).parsedCv.education) &&
        Array.isArray((item as CvDocumentRecord).parsedCv.skills) &&
        Array.isArray((item as CvDocumentRecord).parsedCv.certifications) &&
        Array.isArray((item as CvDocumentRecord).parsedCv.projects) &&
        Array.isArray((item as CvDocumentRecord).completedSuggestionIds)
    );
    return parsed.length === 0 ? [] : valid.length > 0 ? valid : fallback;
  } catch {
    return fallback;
  }
}

export function safeParseHistory(
  raw: string | null,
  fallback: AnalysisHistoryEntry[]
): AnalysisHistoryEntry[] {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const valid = parsed.filter(
      (item): item is AnalysisHistoryEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as AnalysisHistoryEntry).id === 'string' &&
        typeof (item as AnalysisHistoryEntry).documentId === 'string' &&
        typeof (item as AnalysisHistoryEntry).fileName === 'string' &&
        typeof (item as AnalysisHistoryEntry).overallScore === 'number' &&
        typeof (item as AnalysisHistoryEntry).atsScore === 'number'
    );
    return parsed.length === 0 ? [] : valid.length > 0 ? valid : fallback;
  } catch {
    return fallback;
  }
}

export function safeParseUserProfile(
  raw: string | null,
  fallback: UserProfile
): UserProfile {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return fallback;
    }
    const record = parsed as Partial<UserProfile>;
    const prefs = (record.preferences ?? {}) as Partial<UserProfile['preferences']>;
    const validStrictness =
      prefs.scoringStrictness === 'Standard' ||
      prefs.scoringStrictness === 'Technical' ||
      prefs.scoringStrictness === 'Executive'
        ? prefs.scoringStrictness
        : fallback.preferences.scoringStrictness;

    const validLevel =
      record.experienceLevel === 'Early Career' ||
      record.experienceLevel === 'Mid-Level' ||
      record.experienceLevel === 'Senior' ||
      record.experienceLevel === 'Staff / Lead' ||
      record.experienceLevel === 'Executive'
        ? record.experienceLevel
        : fallback.experienceLevel;

    return {
      fullName:
        typeof record.fullName === 'string' && record.fullName.trim()
          ? record.fullName
          : fallback.fullName,
      email: typeof record.email === 'string' ? record.email : fallback.email,
      currentRole:
        typeof record.currentRole === 'string' ? record.currentRole : fallback.currentRole,
      targetRole:
        typeof record.targetRole === 'string' && record.targetRole.trim()
          ? record.targetRole
          : fallback.targetRole,
      experienceLevel: validLevel,
      location: typeof record.location === 'string' ? record.location : fallback.location,
      avatarUrl: typeof record.avatarUrl === 'string' ? record.avatarUrl : fallback.avatarUrl,
      preferences: {
        targetIndustry:
          typeof prefs.targetIndustry === 'string'
            ? prefs.targetIndustry
            : fallback.preferences.targetIndustry,
        scoringStrictness: validStrictness,
        autoSuggestRewrites:
          typeof prefs.autoSuggestRewrites === 'boolean'
            ? prefs.autoSuggestRewrites
            : fallback.preferences.autoSuggestRewrites,
        weeklyCareerDigest:
          typeof prefs.weeklyCareerDigest === 'boolean'
            ? prefs.weeklyCareerDigest
            : fallback.preferences.weeklyCareerDigest,
      },
    };
  } catch {
    return fallback;
  }
}
