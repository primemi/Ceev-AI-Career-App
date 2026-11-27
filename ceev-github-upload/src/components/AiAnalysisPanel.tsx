import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  MinusCircle,
  Sparkles,
} from 'lucide-react';
import type { CvAnalysisResult, CvSectionKey, ParsedCv } from '../types/cv';
import { tailorCvForJob } from '../services/api';
import { InterviewPrepCard } from './InterviewPrepCard';
import {
  buildFreshTailoredResume,
  downloadTailoredResumeDocx,
  downloadTailoredResumePdf,
  type FreshTailoredResume,
  type TailoredExperienceItem,
} from '../utils/tailoredResumeExport';

interface AiAnalysisPanelProps {
  analysis: CvAnalysisResult;
  parsedCv: ParsedCv;
  targetRole: string;
  completedSuggestionIds: string[];
  onToggleSuggestion: (id: string) => void;
  onJumpToSection: (section: CvSectionKey) => void;
  onApplyRecommendedSummary: (summary: string) => void;
}

interface ParsedTailorReport {
  jobTitle: string;
  matchScore: number | null;
  matchedKeywords: string[];
  missingKeywords: string[];
  tailoredSummary: string | null;
  tailoredExperience: TailoredExperienceItem[];
  tailoredBullets: string[];
  suggestions: string[];
  copyText: string;
}

function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const text =
          obj.rewritten ?? obj.tailored ?? obj.suggestion ?? obj.bullet ?? obj.text ?? obj.detail ?? obj.title;
        if (typeof text === 'string' && text.trim()) return text.trim();
      }
      return '';
    })
    .filter(Boolean);
}

function parseTailoredExperience(value: unknown): TailoredExperienceItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const obj = entry as Record<string, unknown>;
      const role = typeof obj.role === 'string' ? obj.role.trim() : typeof obj.title === 'string' ? obj.title.trim() : '';
      const company = typeof obj.company === 'string' ? obj.company.trim() : '';
      const dates = typeof obj.dates === 'string' ? obj.dates.trim() : '';
      const location = typeof obj.location === 'string' ? obj.location.trim() : '';
      const bullets = toStringList(obj.bullets ?? obj.highlights ?? obj.responsibilities);
      if (!role && !company && bullets.length === 0) return null;
      return { role, company, dates, location, bullets };
    })
    .filter((item): item is TailoredExperienceItem => item !== null);
}

function parseTailorResponse(raw: unknown): ParsedTailorReport {
  if (typeof raw === 'string') {
    const clean = raw.trim();
    return {
      jobTitle: '',
      matchScore: null,
      matchedKeywords: [],
      missingKeywords: [],
      tailoredSummary: clean || null,
      tailoredExperience: [],
      tailoredBullets: [],
      suggestions: [],
      copyText: clean,
    };
  }

  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const data =
    root.result && typeof root.result === 'object' && !Array.isArray(root.result)
      ? (root.result as Record<string, unknown>)
      : root;

  const jobTitle = typeof root.jobTitle === 'string' ? root.jobTitle.trim() : '';
  const rawScore = data.matchScore ?? data.match_score ?? data.score;
  const matchScore =
    typeof rawScore === 'number' && !Number.isNaN(rawScore)
      ? Math.max(0, Math.min(100, Math.round(rawScore)))
      : null;

  const matchedKeywords = toStringList(data.matchedKeywords ?? data.matched_keywords);
  const missingKeywords = toStringList(data.missingKeywords ?? data.missing_keywords);
  const summaryVal = data.tailoredSummary ?? data.tailored_summary ?? data.recommendedSummary ?? data.summary;
  const tailoredSummary = typeof summaryVal === 'string' && summaryVal.trim() ? summaryVal.trim() : null;
  const tailoredExperience = parseTailoredExperience(data.tailoredExperience ?? data.tailored_experience);
  const tailoredBullets = toStringList(
    data.tailoredBullets ?? data.tailored_bullets ?? data.rewrittenBullets ?? data.experienceBullets ?? data.bullets
  );
  const suggestions = toStringList(
    data.suggestions ?? data.recommendations ?? data.improvements ?? data.actionItems
  );

  const lines: string[] = [];
  if (matchScore !== null) lines.push(`Match Score: ${matchScore}%`);
  if (matchedKeywords.length) lines.push(`Matched Keywords: ${matchedKeywords.join(', ')}`);
  if (missingKeywords.length) lines.push(`Missing Keywords: ${missingKeywords.join(', ')}`);
  if (tailoredSummary) lines.push(`\nTailored Summary:\n${tailoredSummary}`);
  if (tailoredExperience.length) {
    lines.push(
      `\nTailored Experience:\n${tailoredExperience
        .map((e) => `${e.role}  ${e.company} (${e.dates})\n${e.bullets.map((b) => `- ${b}`).join('\n')}`)
        .join('\n\n')}`
    );
  }
  if (suggestions.length) lines.push(`\nRecommendations:\n${suggestions.map((s) => `- ${s}`).join('\n')}`);

  return {
    jobTitle,
    matchScore,
    matchedKeywords,
    missingKeywords,
    tailoredSummary,
    tailoredExperience,
    tailoredBullets,
    suggestions,
    copyText: lines.join('\n').trim(),
  };
}

export function AiAnalysisPanel({
  analysis,
  parsedCv,
  targetRole,
  completedSuggestionIds,
  onToggleSuggestion,
  onJumpToSection,
  onApplyRecommendedSummary,
}: AiAnalysisPanelProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [appliedSummary, setAppliedSummary] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [tailorReport, setTailorReport] = useState<ParsedTailorReport | null>(null);
  const [freshResume, setFreshResume] = useState<FreshTailoredResume | null>(null);
  const [copiedTailor, setCopiedTailor] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const applyTimerRef = useRef<number | null>(null);
  const tailorCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (applyTimerRef.current !== null) window.clearTimeout(applyTimerRef.current);
      if (tailorCopyTimerRef.current !== null) window.clearTimeout(tailorCopyTimerRef.current);
    };
  }, []);

  const completedActiveCount = analysis.suggestions.filter((item) =>
    completedSuggestionIds.includes(item.id)
  ).length;

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (analysis.overallScore / 100) * circumference;
  const scoreAccent =
    analysis.overallScore >= 82 ? '#1F7A5A' : analysis.overallScore >= 68 ? '#235A84' : '#B45309';

  const handleCopy = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(analysis.recommendedSummary).catch(() => {});
    setCopiedSummary(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedSummary(false), 1800);
  };

  const handleApply = () => {
    onApplyRecommendedSummary(analysis.recommendedSummary);
    setAppliedSummary(true);
    if (applyTimerRef.current !== null) window.clearTimeout(applyTimerRef.current);
    applyTimerRef.current = window.setTimeout(() => setAppliedSummary(false), 2200);
  };

  const handleTailorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = jobDescription.trim();
    if (!trimmed) {
      setTailorError('Paste a job description first to tailor your CV.');
      return;
    }
    setTailorError(null);
    setFreshResume(null);
    setIsTailoring(true);
    try {
      const response = await tailorCvForJob<Record<string, unknown>>(trimmed);
      const parsed = parseTailorResponse(response);
      if (!parsed.copyText) throw new Error('The tailoring API returned an empty response.');
      setTailorReport(parsed);
      // Automatically build the complete tailored CV (header, contact, summary, competencies, experience, certs, education)
      setFreshResume(buildFreshTailoredResume(parsedCv, parsed, targetRole));
    } catch (err) {
      setTailorError(err instanceof Error ? err.message : 'Unable to tailor CV right now.');
    } finally {
      setIsTailoring(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!freshResume) return;
    downloadTailoredResumePdf(freshResume);
  };

  const handleDownloadDocx = async () => {
    if (!freshResume) return;
    setDownloadingDocx(true);
    try {
      await downloadTailoredResumeDocx(freshResume);
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handleCopyTailor = () => {
    if (!tailorReport?.copyText) return;
    if (navigator.clipboard) navigator.clipboard.writeText(tailorReport.copyText).catch(() => {});
    setCopiedTailor(true);
    if (tailorCopyTimerRef.current !== null) window.clearTimeout(tailorCopyTimerRef.current);
    tailorCopyTimerRef.current = window.setTimeout(() => setCopiedTailor(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">AI Analysis</h2>
        <p className="text-xs text-slate-500 mt-0.5">Live scoring, ATS compatibility, and AI-powered CV tailoring.</p>
      </div>

      <section className="surface-matte rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#235A84]" />
            <h3 className="text-sm font-semibold text-slate-900">Tailor Full CV to Job Description</h3>
          </div>
          <span className="text-[11px] font-mono text-[#1F7A5A]">AI Powered</span>
        </div>

        <form onSubmit={handleTailorSubmit} className="space-y-3">
          <label htmlFor="tailor-jd-input" className="sr-only">Paste job description</label>
          <textarea
            id="tailor-jd-input"
            rows={4}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste a job description here to tailor your entire CV (heading, summary, competencies, experience, certifications)..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#235A84] focus:outline-none resize-y"
          />
          {tailorError && <p role="alert" className="text-xs text-rose-700">{tailorError}</p>}
          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={isTailoring}
              className="btn-matte-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              {isTailoring ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Tailoring Full CV...</span></>
              ) : (
                <><Sparkles className="w-3.5 h-3.5" /><span>Tailor Full CV</span></>
              )}
            </button>
          </div>
        </form>

        {tailorReport && (
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">Tailored Match Report</span>
              <div className="flex items-center gap-2">
                {tailorReport.tailoredSummary && (
                  <button
                    type="button"
                    onClick={() => onApplyRecommendedSummary(tailorReport.tailoredSummary!)}
                    className="btn-matte-secondary px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer"
                  >
                    Apply Summary
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyTailor}
                  className="btn-matte-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer"
                >
                  {copiedTailor ? <Check className="w-3 h-3 text-[#1F7A5A]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedTailor ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {tailorReport.matchScore !== null && (
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Job Description Match</span>
                  <span className={`font-mono font-semibold tabular-nums ${tailorReport.matchScore >= 75 ? 'text-[#1F7A5A]' : tailorReport.matchScore >= 50 ? 'text-[#235A84]' : 'text-amber-700'}`}>
                    {tailorReport.matchScore}%
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${tailorReport.matchScore >= 75 ? 'bg-[#1F7A5A]' : tailorReport.matchScore >= 50 ? 'bg-[#235A84]' : 'bg-amber-600'}`}
                    style={{ width: `${tailorReport.matchScore}%` }}
                  />
                </div>
              </div>
            )}

            {tailorReport.matchedKeywords.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#1F7A5A]">Matched Competencies</p>
                <div className="flex flex-wrap gap-1.5">
                  {tailorReport.matchedKeywords.map((kw) => (
                    <span key={kw} className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-[11px] font-medium text-emerald-800">{kw}</span>
                  ))}
                </div>
              </div>
            )}

            {tailorReport.missingKeywords.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-amber-700">Missing Keywords to Add</p>
                <div className="flex flex-wrap gap-1.5">
                  {tailorReport.missingKeywords.map((kw) => (
                    <span key={kw} className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-[11px] font-medium text-amber-800">{kw}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Complete Tailored CV Preview + Downloads */}
            {freshResume && (
              <div className="rounded-xl bg-slate-50 border border-[#235A84]/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Complete Tailored CV</p>
                    <p className="text-[11px] text-slate-500">
                      Full ATS document aligned to this job description
                    </p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-[#1F7A5A] shrink-0" />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="btn-matte-primary inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingDocx}
                    onClick={handleDownloadDocx}
                    className="btn-matte-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    {downloadingDocx ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Download DOCX</span>
                  </button>
                </div>

                <div className="rounded-lg bg-white border border-slate-200/80 p-4 space-y-3 max-h-96 overflow-y-auto text-[11px] text-slate-700">
                  <div className="border-b border-slate-100 pb-2">
                    <p className="font-bold text-slate-900 text-sm">{freshResume.fullName}</p>
                    {freshResume.headline && <p className="font-semibold text-[#235A84] text-xs">{freshResume.headline}</p>}
                    {freshResume.contactLine && <p className="text-slate-500 mt-0.5">{freshResume.contactLine}</p>}
                  </div>

                  {freshResume.summary && (
                    <div>
                      <p className="font-semibold text-[#235A84] uppercase tracking-wide text-[10px] mb-1">Professional Summary</p>
                      <p className="leading-relaxed">{freshResume.summary}</p>
                    </div>
                  )}

                  {freshResume.skills.length > 0 && (
                    <div>
                      <p className="font-semibold text-[#235A84] uppercase tracking-wide text-[10px] mb-1">Core Competencies &amp; Skills</p>
                      <p className="leading-relaxed">{freshResume.skills.join('  ')}</p>
                    </div>
                  )}

                  {freshResume.experience.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="font-semibold text-[#235A84] uppercase tracking-wide text-[10px]">Tailored Professional Experience</p>
                      {freshResume.experience.map((exp, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <p className="font-semibold text-slate-900">{exp.role}{exp.company ? `  ${exp.company}` : ''}</p>
                          {(exp.dates || exp.location) && (
                            <p className="text-slate-500 text-[10px]">{[exp.dates, exp.location].filter(Boolean).join(' | ')}</p>
                          )}
                          <ul className="list-disc pl-4 mt-1 space-y-1">
                            {exp.bullets.map((b, bi) => (
                              <li key={bi} className="leading-relaxed">{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}

                  {freshResume.projects.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#235A84] uppercase tracking-wide text-[10px]">Key Projects</p>
                      {freshResume.projects.map((p, idx) => (
                        <div key={idx}>
                          <p className="font-semibold text-slate-900">{p.name}{p.role ? ` (${p.role})` : ''}</p>
                          <p className="leading-relaxed">{p.description}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {freshResume.education.length > 0 && (
                    <div className="space-y-1">
                      <p className="font-semibold text-[#235A84] uppercase tracking-wide text-[10px]">Education</p>
                      {freshResume.education.map((edu, idx) => (
                        <p key={idx}>{[edu.degree, edu.institution, edu.year].filter(Boolean).join('  ')}</p>
                      ))}
                    </div>
                  )}

                  {freshResume.certifications.length > 0 && (
                    <div className="space-y-1">
                      <p className="font-semibold text-[#235A84] uppercase tracking-wide text-[10px]">Certifications</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {freshResume.certifications.map((cert, idx) => (
                          <li key={idx}>{cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tailorReport.suggestions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-800">Tailoring Recommendations</p>
                <ul className="space-y-1.5 bg-slate-50 rounded-lg p-3 border border-slate-200/70">
                  {tailorReport.suggestions.map((tip, idx) => (
                    <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#235A84] mt-0.5 shrink-0" /><span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      <InterviewPrepCard
        jobDescription={jobDescription}
        targetRole={targetRole}
        missingKeywords={tailorReport?.missingKeywords ?? []}
        parsedCv={parsedCv}
      />

      <section className="surface-matte rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Overall CV Score</h3>
          <span className="text-xs font-medium text-slate-500">
            {analysis.overallScore >= 82 ? 'Strong Market Readiness' : analysis.overallScore >= 68 ? 'Competitive  Room to Sharpen' : 'Needs Revision'}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-6">
          <div className="relative w-24 h-24 shrink-0" aria-label={`Overall CV score ${analysis.overallScore} out of 100`}>
            <svg viewBox="0 0 96 96" className="w-24 h-24 -rotate-90">
              <circle cx="48" cy="48" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="7" />
              <circle cx="48" cy="48" r={radius} fill="none" stroke={scoreAccent} strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} className="transition-all duration-500 ease-out" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">{analysis.overallScore}</span>
              <span className="text-[11px] text-slate-400 font-mono">/100</span>
            </div>
          </div>

          <div className="flex-1 space-y-3 min-w-0">
            {[
              { label: 'Impact & Metrics', value: analysis.breakdown.impactMetrics },
              { label: 'Keyword Alignment', value: analysis.breakdown.keywordAlignment },
              { label: 'Structure & Clarity', value: analysis.breakdown.structureClarity },
              { label: 'Completeness', value: analysis.breakdown.completeness },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600">{item.label}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-800">{item.value}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#235A84] rounded-full transition-all duration-500" style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="surface-matte rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">ATS Compatibility Assessment</h3>
          <span className={`text-xs font-mono font-semibold tabular-nums ${analysis.atsScore >= 82 ? 'text-[#1F7A5A]' : analysis.atsScore >= 68 ? 'text-[#235A84]' : 'text-amber-700'}`}>
            {analysis.atsScore}%  {analysis.atsRating}
          </span>
        </div>
        <div className="mt-4 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-500 ${analysis.atsScore >= 82 ? 'bg-[#1F7A5A]' : analysis.atsScore >= 68 ? 'bg-[#235A84]' : 'bg-amber-600'}`} style={{ width: `${analysis.atsScore}%` }} />
        </div>
        <ul className="mt-4 space-y-3">
          {analysis.atsChecks.map((check) => (
            <li key={check.id} className="flex items-start gap-2.5">
              {check.passed ? <CheckCircle2 className="w-4 h-4 text-[#1F7A5A] mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />}
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800">{check.label}</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{check.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-matte rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Extracted Skills</h3>
          <span className="text-xs text-slate-500">Role relevance</span>
        </div>
        <div className="mt-4 space-y-3">
          {analysis.extractedSkills.map((skill) => (
            <div key={skill.name}>
              <div className="flex items-center justify-between text-xs mb-1 gap-2">
                <span className="font-medium text-slate-800 truncate">{skill.name}</span>
                <span className="text-slate-500 font-mono tabular-nums shrink-0">{skill.demandLevel}  {skill.relevanceScore}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#235A84]/85 rounded-full transition-all duration-500" style={{ width: `${skill.relevanceScore}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="surface-matte rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-slate-900 pb-4 border-b border-slate-100">Strengths &amp; Weaknesses</h3>
        <div>
          <p className="text-xs font-semibold text-[#1F7A5A] mb-2.5">Key Strengths</p>
          <ul className="space-y-2.5">
            {analysis.strengths.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1F7A5A] mt-0.5 shrink-0" /><span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs font-semibold text-amber-700 mb-2.5">Areas to Strengthen</p>
          {analysis.weaknesses.length === 0 ? (
            <p className="text-xs text-slate-500">No major structural weaknesses detected.</p>
          ) : (
            <ul className="space-y-2.5">
              {analysis.weaknesses.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                  <MinusCircle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" /><span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="surface-matte rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Missing Information</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">{analysis.missingInfo.length} item{analysis.missingInfo.length === 1 ? '' : 's'}</span>
        </div>
        {analysis.missingInfo.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-[#1F7A5A]">
            <CheckCircle2 className="w-4 h-4 shrink-0" /><span>All essential CV sections and contact fields are populated.</span>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {analysis.missingInfo.map((gap) => (
              <li key={gap.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">{gap.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{gap.detail}</p>
                </div>
                <button type="button" onClick={() => onJumpToSection(gap.targetSection)} className="inline-flex items-center gap-1 text-xs font-medium text-[#235A84] hover:text-[#163B57] whitespace-nowrap shrink-0 mt-0.5 cursor-pointer">
                  <span>Fix in CV</span><ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="surface-matte rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Suggestions for Improvement</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">{completedActiveCount}/{analysis.suggestions.length} done</span>
        </div>
        <ul className="mt-4 divide-y divide-slate-100">
          {analysis.suggestions.map((item) => {
            const done = completedSuggestionIds.includes(item.id);
            return (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <input id={`suggestion-${item.id}`} type="checkbox" checked={done} onChange={() => onToggleSuggestion(item.id)} className="mt-1 h-4 w-4 rounded border-slate-300 text-[#235A84] focus:ring-[#235A84] cursor-pointer" />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`suggestion-${item.id}`} className={`text-xs font-medium leading-snug cursor-pointer ${done ? 'line-through text-slate-400' : 'text-slate-900'}`}>{item.title}</label>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.rationale}</p>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px]">
                      <span className={item.priority === 'High' ? 'text-rose-700 font-medium' : item.priority === 'Medium' ? 'text-[#235A84] font-medium' : 'text-slate-500'}>{item.priority} priority</span>
                      <span aria-hidden="true" className="text-slate-300"></span>
                      <button type="button" onClick={() => onJumpToSection(item.targetSection)} className="text-slate-600 hover:text-[#235A84] font-medium cursor-pointer">Jump to section</button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="surface-matte rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Recommended Professional Summary</h3>
        </div>
        <p className="mt-4 text-xs sm:text-[13px] text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-4 border border-slate-100">{analysis.recommendedSummary}</p>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button type="button" onClick={handleCopy} className="btn-matte-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer">
            {copiedSummary ? <Check className="w-3.5 h-3.5 text-[#1F7A5A]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
          </button>
          <button type="button" onClick={handleApply} className="btn-matte-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer">
            {appliedSummary ? <Check className="w-3.5 h-3.5" /> : null}
            <span>{appliedSummary ? 'Applied to CV' : 'Apply to CV'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}

