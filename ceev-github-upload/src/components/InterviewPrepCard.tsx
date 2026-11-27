import { useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquareText,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { ParsedCv } from '../types/cv';
import {
  generateInterviewPrep,
  type InterviewPrepResponse,
} from '../services/api';

interface InterviewPrepCardProps {
  jobDescription: string;
  targetRole: string;
  missingKeywords: string[];
  parsedCv: ParsedCv;
}

type PrepTab = 'technical' | 'behavioral' | 'gaps';

export function InterviewPrepCard({
  jobDescription,
  targetRole,
  missingKeywords,
  parsedCv,
}: InterviewPrepCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prep, setPrep] = useState<InterviewPrepResponse | null>(null);
  const [activeTab, setActiveTab] = useState<PrepTab>('technical');
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [practiceNotes, setPracticeNotes] = useState<Record<string, string>>({});

  const handleGenerate = async () => {
    const trimmed = jobDescription.trim();
    if (!trimmed) {
      setError('Paste a job description in the Tailor CV box above first.');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const data = await generateInterviewPrep({
        jobDescription: trimmed,
        targetRole,
        missingKeywords,
        parsedCv,
      });
      setPrep(data);
      setActiveTab('technical');
      setOpenIndex(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate interview prep right now.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleItem = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  const technical = prep?.technicalQuestions ?? [];
  const behavioral = prep?.behavioralQuestions ?? [];
  const gaps = prep?.gapQuestions ?? [];

  return (
    <section className="surface-matte rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#235A84]" />
          <h3 className="text-sm font-semibold text-slate-900">
            AI Interview Preparation
          </h3>
        </div>
        <span className="text-[11px] font-mono text-[#1F7A5A]">AI Powered</span>
      </div>

      <p className="text-xs text-slate-600 leading-relaxed">
        Generate role-specific technical questions, STAR behavioral prompts, and
        gap-defense strategies tailored to your CV and the pasted job description.
      </p>

      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={isLoading}
        onClick={handleGenerate}
        className="btn-matte-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Generating Interview Kit...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-3.5 h-3.5" />
            <span>{prep ? 'Regenerate Interview Prep' : 'Prep for Interview'}</span>
          </>
        )}
      </button>

      {prep && (
        <div className="pt-3 border-t border-slate-100 space-y-4">
          {/* Category Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100/80 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('technical');
                setOpenIndex(0);
              }}
              className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === 'technical'
                  ? 'bg-white text-[#235A84] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Technical ({technical.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('behavioral');
                setOpenIndex(0);
              }}
              className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === 'behavioral'
                  ? 'bg-white text-[#235A84] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Behavioral ({behavioral.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('gaps');
                setOpenIndex(0);
              }}
              className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                activeTab === 'gaps'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gap Defense ({gaps.length})
            </button>
          </div>

          {/* Technical Questions */}
          {activeTab === 'technical' && (
            <div className="space-y-2.5">
              {technical.map((item, idx) => {
                const isOpen = openIndex === idx;
                const noteKey = `tech-${idx}`;
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200/80 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(idx)}
                      className="w-full text-left px-3.5 py-3 flex items-start justify-between gap-2 cursor-pointer hover:bg-slate-50/70"
                    >
                      <span className="text-xs font-semibold text-slate-900 leading-snug">
                        {idx + 1}. {item.question}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-slate-100 text-xs">
                        {item.whatTheyLookFor && (
                          <p className="text-slate-500">
                            <span className="font-semibold text-slate-700">What they look for: </span>
                            {item.whatTheyLookFor}
                          </p>
                        )}
                        {item.sampleAnswer && (
                          <div className="rounded-md bg-slate-50 p-2.5 border border-slate-200/70 text-slate-700 leading-relaxed">
                            <p className="text-[11px] font-semibold text-[#1F7A5A] mb-1">
                              Sample Answer
                            </p>
                            {item.sampleAnswer}
                          </div>
                        )}
                        <textarea
                          rows={2}
                          value={practiceNotes[noteKey] ?? ''}
                          onChange={(e) =>
                            setPracticeNotes((prev) => ({ ...prev, [noteKey]: e.target.value }))
                          }
                          placeholder="Draft your own talking points here..."
                          className="w-full rounded-md border border-slate-200 px-2.5 py-2 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-[#235A84] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Behavioral Questions */}
          {activeTab === 'behavioral' && (
            <div className="space-y-2.5">
              {behavioral.map((item, idx) => {
                const isOpen = openIndex === idx;
                const noteKey = `beh-${idx}`;
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200/80 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(idx)}
                      className="w-full text-left px-3.5 py-3 flex items-start justify-between gap-2 cursor-pointer hover:bg-slate-50/70"
                    >
                      <span className="text-xs font-semibold text-slate-900 leading-snug flex items-start gap-1.5">
                        <MessageSquareText className="w-3.5 h-3.5 text-[#235A84] shrink-0 mt-0.5" />
                        <span>{item.question}</span>
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-slate-100 text-xs">
                        {item.starGuide && (
                          <p className="text-slate-500">
                            <span className="font-semibold text-slate-700">STAR Guide: </span>
                            {item.starGuide}
                          </p>
                        )}
                        {item.sampleAnswer && (
                          <div className="rounded-md bg-slate-50 p-2.5 border border-slate-200/70 text-slate-700 leading-relaxed">
                            <p className="text-[11px] font-semibold text-[#1F7A5A] mb-1">
                              Sample STAR Response
                            </p>
                            {item.sampleAnswer}
                          </div>
                        )}
                        <textarea
                          rows={2}
                          value={practiceNotes[noteKey] ?? ''}
                          onChange={(e) =>
                            setPracticeNotes((prev) => ({ ...prev, [noteKey]: e.target.value }))
                          }
                          placeholder="Outline your Situation, Task, Action, Result..."
                          className="w-full rounded-md border border-slate-200 px-2.5 py-2 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-[#235A84] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Gap Defense Questions */}
          {activeTab === 'gaps' && (
            <div className="space-y-2.5">
              {gaps.map((item, idx) => {
                const isOpen = openIndex === idx;
                const noteKey = `gap-${idx}`;
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-amber-200/80 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(idx)}
                      className="w-full text-left px-3.5 py-3 flex items-start justify-between gap-2 cursor-pointer hover:bg-amber-50/40"
                    >
                      <div className="space-y-1">
                        {item.missingSkill && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200/80 text-[10px] font-semibold text-amber-800">
                            <ShieldAlert className="w-3 h-3" />
                            Gap: {item.missingSkill}
                          </span>
                        )}
                        <p className="text-xs font-semibold text-slate-900 leading-snug">
                          {item.question}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-slate-100 text-xs">
                        {item.howToAnswer && (
                          <div className="rounded-md bg-amber-50/50 p-2.5 border border-amber-200/60 text-slate-700 leading-relaxed">
                            <p className="text-[11px] font-semibold text-amber-800 mb-1">
                              How to Frame Your Answer
                            </p>
                            {item.howToAnswer}
                          </div>
                        )}
                        <textarea
                          rows={2}
                          value={practiceNotes[noteKey] ?? ''}
                          onChange={(e) =>
                            setPracticeNotes((prev) => ({ ...prev, [noteKey]: e.target.value }))
                          }
                          placeholder="Write your confident response..."
                          className="w-full rounded-md border border-slate-200 px-2.5 py-2 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-[#235A84] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

