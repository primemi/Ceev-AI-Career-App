import { useEffect, useRef, useState } from 'react';
import { Check, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import type { UserProfile } from '../types/cv';
import { TARGET_ROLE_GROUPS } from '../data/sampleCvs';

interface ProfileSettingsViewProps {
  profile: UserProfile;
  onSaveProfile: (nextProfile: UserProfile) => void;
  onClearWorkspaceData: () => void;
  onSignOut: () => void;
}

export function ProfileSettingsView({
  profile,
  onSaveProfile,
  onClearWorkspaceData,
  onSignOut,
}: ProfileSettingsViewProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const savedTimerRef = useRef<number | null>(null);
  const clearedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(profile);
    setAvatarError(false);
  }, [profile]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
      if (clearedTimerRef.current !== null) window.clearTimeout(clearedTimerRef.current);
    };
  }, []);

  const initials =
    draft.fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CV';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setSavedNotice(true);
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleClearWorkspace = () => {
    onClearWorkspaceData();
    setClearedNotice(true);
    if (clearedTimerRef.current !== null) window.clearTimeout(clearedTimerRef.current);
    clearedTimerRef.current = window.setTimeout(() => setClearedNotice(false), 2200);
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <header>
        <p className="text-xs font-medium text-[#235A84] mb-1.5">Account</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Profile &amp; Settings
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Manage your career profile, scoring preferences, and local workspace session.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Card */}
        <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-6">
          <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
            {!avatarError && draft.avatarUrl ? (
              <img
                src={draft.avatarUrl}
                alt={draft.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-16 h-16 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <span className="w-16 h-16 rounded-full bg-[#235A84]/10 text-[#235A84] text-lg font-semibold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {draft.fullName || 'Account Member'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {[draft.currentRole, draft.location].filter(Boolean).join(' · ') ||
                  draft.email ||
                  'Add your current role and location below'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                required
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              />
            </div>

            <div>
              <label htmlFor="profile-current-role" className="block text-xs font-medium text-slate-700 mb-1">
                Current Title
              </label>
              <input
                id="profile-current-role"
                type="text"
                value={draft.currentRole}
                onChange={(e) => setDraft({ ...draft, currentRole: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              />
            </div>

            <div>
              <label htmlFor="profile-target-role" className="block text-xs font-medium text-slate-700 mb-1">
                Default Target Role
              </label>
              <select
                id="profile-target-role"
                value={draft.targetRole}
                onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
                className="select-matte w-full px-3.5 py-2 rounded-lg text-sm cursor-pointer"
              >
                {TARGET_ROLE_GROUPS.map((group) => (
                  <optgroup key={group.category} label={group.category}>
                    {group.roles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-level" className="block text-xs font-medium text-slate-700 mb-1">
                Experience Level
              </label>
              <select
                id="profile-level"
                value={draft.experienceLevel}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    experienceLevel: e.target.value as UserProfile['experienceLevel'],
                  })
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer"
              >
                <option value="Early Career">Early Career</option>
                <option value="Mid-Level">Mid-Level</option>
                <option value="Senior">Senior</option>
                <option value="Staff / Lead">Staff / Lead</option>
                <option value="Executive">Executive</option>
              </select>
            </div>

            <div>
              <label htmlFor="profile-location" className="block text-xs font-medium text-slate-700 mb-1">
                Location
              </label>
              <input
                id="profile-location"
                type="text"
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              />
            </div>
          </div>
        </section>

        {/* Analysis Preferences Card */}
        <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">AI Analysis Preferences</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust how strictly ceev evaluates metrics and recommendations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pref-industry" className="block text-xs font-medium text-slate-700 mb-1">
                Target Industry
              </label>
              <input
                id="pref-industry"
                type="text"
                value={draft.preferences.targetIndustry}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferences: { ...draft.preferences, targetIndustry: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              />
            </div>

            <div>
              <label htmlFor="pref-strictness" className="block text-xs font-medium text-slate-700 mb-1">
                Scoring Calibration
              </label>
              <select
                id="pref-strictness"
                value={draft.preferences.scoringStrictness}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferences: {
                      ...draft.preferences,
                      scoringStrictness: e.target.value as UserProfile['preferences']['scoringStrictness'],
                    },
                  })
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer"
              >
                <option value="Standard">Standard — Balanced ATS &amp; recruiter rubric</option>
                <option value="Technical">Technical — Higher weight on architecture metrics</option>
                <option value="Executive">Executive — Strict outcome &amp; scope calibration</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.preferences.autoSuggestRewrites}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferences: { ...draft.preferences, autoSuggestRewrites: e.target.checked },
                  })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#235A84]"
              />
              <div>
                <span className="text-sm font-medium text-slate-800 block">
                  Generate recommended summary automatically
                </span>
                <span className="text-xs text-slate-500">
                  Draft a tailored professional summary alongside every parsed CV.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.preferences.weeklyCareerDigest}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferences: { ...draft.preferences, weeklyCareerDigest: e.target.checked },
                  })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#235A84]"
              />
              <div>
                <span className="text-sm font-medium text-slate-800 block">
                  Career readiness reminders
                </span>
                <span className="text-xs text-slate-500">
                  Optional reminder when saved CVs have unresolved high-priority ATS suggestions.
                </span>
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F7A5A]">
                <Check className="w-3.5 h-3.5" />
                <span>Settings saved</span>
              </span>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </section>
      </form>

      {/* Workspace Data & Account Session */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-[#235A84] mt-0.5 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Workspace &amp; Session</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Your uploaded CVs, edits, and analysis history stay private to your browser workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Clear saved CV documents and analysis history, or sign out of this session.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {clearedNotice && (
              <span className="text-xs font-medium text-[#1F7A5A]">Workspace data cleared</span>
            )}
            <button
              type="button"
              onClick={handleClearWorkspace}
              className="btn-matte-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Saved CVs</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="btn-matte-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-rose-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
