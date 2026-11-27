import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CertificationItem,
  CvSectionKey,
  EducationItem,
  ParsedCv,
  ProjectItem,
  WorkExperienceItem,
} from '../types/cv';
import { createSafeId } from '../utils/storageSafety';

interface ParsedCvPanelProps {
  parsedCv: ParsedCv;
  focusedSection: CvSectionKey | null;
  onClearFocus: () => void;
  onUpdateCv: (nextCv: ParsedCv) => void;
}

export function ParsedCvPanel({
  parsedCv,
  focusedSection,
  onClearFocus,
  onUpdateCv,
}: ParsedCvPanelProps) {
  const [editingSection, setEditingSection] = useState<CvSectionKey | null>(null);

  // Draft states for inline editing
  const [personalDraft, setPersonalDraft] = useState(parsedCv.personal);
  const [summaryDraft, setSummaryDraft] = useState(parsedCv.summary);
  const [experienceDraft, setExperienceDraft] = useState<WorkExperienceItem[]>(parsedCv.experience);
  const [educationDraft, setEducationDraft] = useState<EducationItem[]>(parsedCv.education);
  const [certDraft, setCertDraft] = useState<CertificationItem[]>(parsedCv.certifications);
  const [projectDraft, setProjectDraft] = useState<ProjectItem[]>(parsedCv.projects);
  const [newSkillCategory, setNewSkillCategory] = useState(parsedCv.skills[0]?.category || 'Core Skills');
  const [newSkillText, setNewSkillText] = useState('');

  useEffect(() => {
    setPersonalDraft(parsedCv.personal);
    setSummaryDraft(parsedCv.summary);
    setExperienceDraft(parsedCv.experience);
    setEducationDraft(parsedCv.education);
    setCertDraft(parsedCv.certifications);
    setProjectDraft(parsedCv.projects);
    if (parsedCv.skills[0]?.category) {
      setNewSkillCategory(parsedCv.skills[0].category);
    }
  }, [parsedCv]);

  const lastFocusedRef = useRef<CvSectionKey | null>(null);

  useEffect(() => {
    if (!focusedSection) {
      lastFocusedRef.current = null;
      return;
    }
    if (lastFocusedRef.current === focusedSection) return;
    lastFocusedRef.current = focusedSection;
    setEditingSection(focusedSection);
    const el = document.getElementById(`cv-section-${focusedSection}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const timer = window.setTimeout(() => onClearFocus(), 1800);
    return () => window.clearTimeout(timer);
  }, [focusedSection, onClearFocus]);

  const startEdit = (section: CvSectionKey) => {
    setPersonalDraft(parsedCv.personal);
    setSummaryDraft(parsedCv.summary);
    setExperienceDraft(parsedCv.experience);
    setEducationDraft(parsedCv.education);
    setCertDraft(parsedCv.certifications);
    setProjectDraft(parsedCv.projects);
    setEditingSection(section);
  };

  const cancelEdit = () => {
    setEditingSection(null);
    onClearFocus();
  };

  const savePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCv({ ...parsedCv, personal: personalDraft });
    setEditingSection(null);
    onClearFocus();
  };

  const saveSummary = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCv({ ...parsedCv, summary: summaryDraft.trim() });
    setEditingSection(null);
    onClearFocus();
  };

  const saveExperience = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCv({
      ...parsedCv,
      experience: experienceDraft.map((item) => ({
        ...item,
        highlights: item.highlights.map((h) => h.trim()).filter(Boolean),
      })),
    });
    setEditingSection(null);
    onClearFocus();
  };

  const saveEducation = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCv({ ...parsedCv, education: educationDraft });
    setEditingSection(null);
    onClearFocus();
  };

  const saveCertifications = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCv({
      ...parsedCv,
      certifications: certDraft.filter((c) => c.name.trim().length > 0),
    });
    setEditingSection(null);
    onClearFocus();
  };

  const saveProjects = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCv({
      ...parsedCv,
      projects: projectDraft.filter((p) => p.name.trim().length > 0),
    });
    setEditingSection(null);
    onClearFocus();
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkillText.trim();
    if (!cleaned) return;

    const existingGroupIdx = parsedCv.skills.findIndex(
      (g) => g.category.toLowerCase() === newSkillCategory.trim().toLowerCase()
    );
    const updatedSkills = [...parsedCv.skills];
    if (existingGroupIdx >= 0) {
      const group = updatedSkills[existingGroupIdx];
      if (!group.items.some((i) => i.toLowerCase() === cleaned.toLowerCase())) {
        updatedSkills[existingGroupIdx] = {
          ...group,
          items: [...group.items, cleaned],
        };
      }
    } else {
      updatedSkills.push({
        category: newSkillCategory.trim() || 'Additional Skills',
        items: [cleaned],
      });
    }
    onUpdateCv({ ...parsedCv, skills: updatedSkills });
    setNewSkillText('');
  };

  const handleRemoveSkill = (category: string, skillName: string) => {
    const updatedSkills = parsedCv.skills
      .map((group) =>
        group.category === category
          ? { ...group, items: group.items.filter((i) => i !== skillName) }
          : group
      )
      .filter((group) => group.items.length > 0);
    onUpdateCv({ ...parsedCv, skills: updatedSkills });
  };

  const sectionRing = (key: CvSectionKey) =>
    focusedSection === key
      ? 'ring-2 ring-[#235A84]/40 border-[#235A84]/50'
      : '';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Parsed CV</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect or edit any extracted section. Your AI analysis updates automatically.
          </p>
        </div>
      </div>

      {/* 1. Personal Information */}
      <article
        id="cv-section-personal"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('personal')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Personal Information</h3>
          {editingSection !== 'personal' && (
            <button
              type="button"
              onClick={() => startEdit('personal')}
              aria-label="Edit Personal Information"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingSection === 'personal' ? (
          <form onSubmit={savePersonal} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="cv-full-name" className="block text-xs font-medium text-slate-600 mb-1">
                  Full Name
                </label>
                <input
                  id="cv-full-name"
                  type="text"
                  required
                  value={personalDraft.fullName}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
              <div>
                <label htmlFor="cv-location" className="block text-xs font-medium text-slate-600 mb-1">
                  Location
                </label>
                <input
                  id="cv-location"
                  type="text"
                  value={personalDraft.location}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, location: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cv-headline" className="block text-xs font-medium text-slate-600 mb-1">
                  Professional Headline
                </label>
                <input
                  id="cv-headline"
                  type="text"
                  value={personalDraft.headline}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, headline: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
              <div>
                <label htmlFor="cv-email" className="block text-xs font-medium text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  id="cv-email"
                  type="email"
                  value={personalDraft.email}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
              <div>
                <label htmlFor="cv-phone" className="block text-xs font-medium text-slate-600 mb-1">
                  Phone Number
                </label>
                <input
                  id="cv-phone"
                  type="text"
                  value={personalDraft.phone}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
              <div>
                <label htmlFor="cv-linkedin" className="block text-xs font-medium text-slate-600 mb-1">
                  LinkedIn URL
                </label>
                <input
                  id="cv-linkedin"
                  type="text"
                  placeholder="linkedin.com/in/yourname"
                  value={personalDraft.linkedin}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, linkedin: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
              <div>
                <label htmlFor="cv-portfolio" className="block text-xs font-medium text-slate-600 mb-1">
                  Portfolio or GitHub URL
                </label>
                <input
                  id="cv-portfolio"
                  type="text"
                  placeholder="github.com/yourhandle or yoursite.dev"
                  value={personalDraft.portfolio}
                  onChange={(e) => setPersonalDraft({ ...personalDraft, portfolio: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-matte-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-3">
            <div>
              <p className="text-lg font-semibold text-slate-900">{parsedCv.personal.fullName}</p>
              <p className="text-sm text-slate-600 mt-0.5">{parsedCv.personal.headline}</p>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-2 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Email</dt>
                <dd className="text-slate-800 mt-0.5">{parsedCv.personal.email || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Phone</dt>
                <dd className="text-slate-800 font-mono tabular-nums text-[13px] mt-0.5">
                  {parsedCv.personal.phone || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Location</dt>
                <dd className="text-slate-800 mt-0.5">{parsedCv.personal.location || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Links</dt>
                <dd className="text-slate-800 mt-0.5 flex flex-wrap items-center gap-x-2">
                  <span>{parsedCv.personal.linkedin || 'LinkedIn missing'}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className={parsedCv.personal.portfolio ? 'text-[#235A84]' : 'text-amber-700'}>
                    {parsedCv.personal.portfolio || 'Portfolio missing'}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        )}
      </article>

      {/* 2. Professional Summary */}
      <article
        id="cv-section-summary"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('summary')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Professional Summary</h3>
          {editingSection !== 'summary' && (
            <button
              type="button"
              onClick={() => startEdit('summary')}
              aria-label="Edit Professional Summary"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingSection === 'summary' ? (
          <form onSubmit={saveSummary} className="mt-4 space-y-3">
            <label htmlFor="cv-summary-input" className="sr-only">
              Professional Summary
            </label>
            <textarea
              id="cv-summary-input"
              rows={4}
              value={summaryDraft}
              onChange={(e) => setSummaryDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {summaryDraft.trim().split(/\s+/).filter(Boolean).length} words
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-matte-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Summary</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <p className="mt-4 text-sm text-slate-700 leading-relaxed">
            {parsedCv.summary || 'No professional summary detected.'}
          </p>
        )}
      </article>

      {/* 3. Work Experience */}
      <article
        id="cv-section-experience"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('experience')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Work Experience</h3>
          {editingSection !== 'experience' && (
            <button
              type="button"
              onClick={() => startEdit('experience')}
              aria-label="Edit Work Experience"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingSection === 'experience' ? (
          <form onSubmit={saveExperience} className="mt-4 space-y-6">
            {experienceDraft.map((exp, idx) => (
              <div key={exp.id} className="pb-5 border-b border-slate-100 last:border-b-0 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Role {idx + 1}</span>
                  {experienceDraft.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExperienceDraft(experienceDraft.filter((item) => item.id !== exp.id))
                      }
                      aria-label={`Remove ${exp.role}`}
                      className="text-xs text-rose-600 hover:text-rose-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Role Title"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...experienceDraft];
                      next[idx] = { ...exp, role: e.target.value };
                      setExperienceDraft(next);
                    }}
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...experienceDraft];
                      next[idx] = { ...exp, company: e.target.value };
                      setExperienceDraft(next);
                    }}
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    placeholder="Start Date (e.g. Mar 2023)"
                    value={exp.startDate}
                    onChange={(e) => {
                      const next = [...experienceDraft];
                      next[idx] = { ...exp, startDate: e.target.value };
                      setExperienceDraft(next);
                    }}
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    placeholder="End Date (e.g. Present)"
                    value={exp.endDate}
                    onChange={(e) => {
                      const next = [...experienceDraft];
                      next[idx] = { ...exp, endDate: e.target.value };
                      setExperienceDraft(next);
                    }}
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Key achievements (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={exp.highlights.join('\n')}
                    onChange={(e) => {
                      const next = [...experienceDraft];
                      next[idx] = { ...exp, highlights: e.target.value.split('\n') };
                      setExperienceDraft(next);
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 leading-relaxed"
                  />
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  setExperienceDraft([
                    ...experienceDraft,
                    {
                      id: createSafeId('exp'),
                      role: 'New Role',
                      company: 'Company Name',
                      location: parsedCv.personal.location,
                      startDate: 'Jan 2024',
                      endDate: 'Present',
                      highlights: ['Delivered measurable improvements across core product workflows.'],
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#235A84] hover:text-[#163B57] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Experience</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-xs font-medium cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Experience</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {parsedCv.experience.map((exp) => (
              <div key={exp.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{exp.role}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {exp.company} · {exp.location}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    {exp.startDate} – {exp.endDate}
                  </span>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-slate-700 leading-relaxed list-disc pl-4 marker:text-slate-300">
                  {exp.highlights.map((bullet, i) => (
                    <li key={i}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* 4. Education */}
      <article
        id="cv-section-education"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('education')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Education</h3>
          {editingSection !== 'education' && (
            <button
              type="button"
              onClick={() => startEdit('education')}
              aria-label="Edit Education"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingSection === 'education' ? (
          <form onSubmit={saveEducation} className="mt-4 space-y-4">
            {educationDraft.map((edu, idx) => (
              <div key={edu.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-slate-100 last:border-b-0">
                <input
                  type="text"
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...educationDraft];
                    next[idx] = { ...edu, degree: e.target.value };
                    setEducationDraft(next);
                  }}
                  className="sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  placeholder="Institution"
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...educationDraft];
                    next[idx] = { ...edu, institution: e.target.value };
                    setEducationDraft(next);
                  }}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  placeholder="Graduation Year"
                  value={edu.graduationYear}
                  onChange={(e) => {
                    const next = [...educationDraft];
                    next[idx] = { ...edu, graduationYear: e.target.value };
                    setEducationDraft(next);
                  }}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
            ))}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-xs font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Education</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-3">
            {parsedCv.education.map((edu) => (
              <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{edu.degree}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {edu.institution} · {edu.location}
                  </p>
                  {edu.honors && <p className="text-xs text-slate-600 mt-1">{edu.honors}</p>}
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {edu.graduationYear}
                </span>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* 5. Technical Skills */}
      <article
        id="cv-section-skills"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('skills')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Technical Skills</h3>
          <button
            type="button"
            onClick={() => {
              const closing = editingSection === 'skills';
              setEditingSection(closing ? null : 'skills');
              if (closing) onClearFocus();
            }}
            aria-label={editingSection === 'skills' ? 'Done editing Technical Skills' : 'Edit Technical Skills'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
          >
            {editingSection === 'skills' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {parsedCv.skills.map((group) => (
            <div key={group.category} className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
              <p className="sm:col-span-4 text-xs font-medium text-slate-500">{group.category}</p>
              <div className="sm:col-span-8 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-800">
                {group.items.map((skill, idx) => (
                  <span key={skill} className="inline-flex items-center gap-1">
                    <span>{skill}</span>
                    {editingSection === 'skills' ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(group.category, skill)}
                        aria-label={`Remove skill ${skill}`}
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    ) : (
                      idx < group.items.length - 1 && (
                        <span aria-hidden="true" className="text-slate-300 ml-2">·</span>
                      )
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {editingSection === 'skills' && (
            <form
              onSubmit={handleAddSkill}
              className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                aria-label="Skill category"
                placeholder="Category (e.g. Cloud & Delivery)"
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value)}
                className="sm:w-44 px-3 py-2 text-xs rounded-lg border border-slate-200"
              />
              <input
                type="text"
                aria-label="New skill name"
                placeholder="Add skill (e.g. Kubernetes, Observability)"
                value={newSkillText}
                onChange={(e) => setNewSkillText(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Add Skill
              </button>
            </form>
          )}
        </div>
      </article>

      {/* 6. Certifications */}
      <article
        id="cv-section-certifications"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('certifications')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Certifications</h3>
          {editingSection !== 'certifications' && (
            <button
              type="button"
              onClick={() => startEdit('certifications')}
              aria-label="Edit Certifications"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingSection === 'certifications' ? (
          <form onSubmit={saveCertifications} className="mt-4 space-y-3">
            {certDraft.map((cert, idx) => (
              <div key={cert.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Certification Name"
                  value={cert.name}
                  onChange={(e) => {
                    const next = [...certDraft];
                    next[idx] = { ...cert, name: e.target.value };
                    setCertDraft(next);
                  }}
                  className="sm:col-span-6 px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  placeholder="Issuer"
                  value={cert.issuer}
                  onChange={(e) => {
                    const next = [...certDraft];
                    next[idx] = { ...cert, issuer: e.target.value };
                    setCertDraft(next);
                  }}
                  className="sm:col-span-4 px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
                <div className="sm:col-span-2 flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Year"
                    value={cert.year}
                    onChange={(e) => {
                      const next = [...certDraft];
                      next[idx] = { ...cert, year: e.target.value };
                      setCertDraft(next);
                    }}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setCertDraft(certDraft.filter((c) => c.id !== cert.id))}
                    aria-label={`Remove ${cert.name}`}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() =>
                  setCertDraft([
                    ...certDraft,
                    { id: createSafeId('cert'), name: '', issuer: '', year: '2026' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#235A84] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Certification</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-xs font-medium cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        ) : parsedCv.certifications.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No certifications detected in this CV.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {parsedCv.certifications.map((cert) => (
              <li key={cert.id} className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">{cert.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{cert.issuer}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {cert.year}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>

      {/* 7. Projects */}
      <article
        id="cv-section-projects"
        className={`surface-matte rounded-xl p-6 transition-all ${sectionRing('projects')}`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Projects</h3>
          {editingSection !== 'projects' && (
            <button
              type="button"
              onClick={() => startEdit('projects')}
              aria-label="Edit Projects"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#235A84] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {editingSection === 'projects' ? (
          <form onSubmit={saveProjects} className="mt-4 space-y-4">
            {projectDraft.map((proj, idx) => (
              <div key={proj.id} className="space-y-2.5 pb-4 border-b border-slate-100 last:border-b-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Project Name"
                    value={proj.name}
                    onChange={(e) => {
                      const next = [...projectDraft];
                      next[idx] = { ...proj, name: e.target.value };
                      setProjectDraft(next);
                    }}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200"
                  />
                  <input
                    type="text"
                    placeholder="Your Role"
                    value={proj.role}
                    onChange={(e) => {
                      const next = [...projectDraft];
                      next[idx] = { ...proj, role: e.target.value };
                      setProjectDraft(next);
                    }}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Project overview"
                  value={proj.description}
                  onChange={(e) => {
                    const next = [...projectDraft];
                    next[idx] = { ...proj, description: e.target.value };
                    setProjectDraft(next);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  placeholder="Measured outcome (optional)"
                  value={proj.impact ?? ''}
                  onChange={(e) => {
                    const next = [...projectDraft];
                    next[idx] = { ...proj, impact: e.target.value };
                    setProjectDraft(next);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
              </div>
            ))}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setProjectDraft([
                    ...projectDraft,
                    {
                      id: createSafeId('proj'),
                      name: '',
                      role: 'Creator',
                      techStack: ['TypeScript'],
                      description: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#235A84] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-xs font-medium cursor-pointer"
                >
                  Save Projects
                </button>
              </div>
            </div>
          </form>
        ) : parsedCv.projects.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No project entries detected in this CV.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {parsedCv.projects.map((proj) => (
              <div key={proj.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{proj.name}</p>
                  <span className="text-xs text-slate-500">{proj.role}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{proj.description}</p>
                {proj.impact && (
                  <p className="mt-1.5 text-xs text-[#1F7A5A] font-medium">Outcome: {proj.impact}</p>
                )}
                {proj.techStack.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500 font-mono">
                    {proj.techStack.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
