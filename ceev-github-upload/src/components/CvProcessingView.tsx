import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Loader2,
} from 'lucide-react';
import { formatFileSize } from '../utils/cvValidation';
import { fetchUserProfile } from '../services/api';

interface CvProcessingViewProps {
  fileName: string;
  fileFormat: 'PDF' | 'DOCX';
  fileSizeBytes: number;
  targetRole: string;
  previousProfileSignature?: string;
  onComplete: (backendProfile?: Record<string, unknown> | null) => void;
  onCancel: () => void;
}

const PROCESSING_STAGES = [
  {
    id: 'stage-upload',
    title: 'Document received & secured',
    detail: 'Verifying file integrity and starting AI analysis',
    threshold: 18,
  },
  {
    id: 'stage-extract',
    title: 'Extracting text and layout hierarchy',
    detail: 'Reading PDF/DOCX structure, dates, and bullet points',
    threshold: 42,
  },
  {
    id: 'stage-sections',
    title: 'Identifying CV sections with AI',
    detail: 'Mapping Experience, Education, Skills, Certifications, and Projects',
    threshold: 68,
  },
  {
    id: 'stage-analyse',
    title: 'Saving your structured career profile',
    detail: 'Syncing parsed profile and evaluating ATS compatibility',
    threshold: 92,
  },
  {
    id: 'stage-recommend',
    title: 'Preparing career recommendations',
    detail: 'Compiling personalised suggestions and summary rewrite',
    threshold: 100,
  },
];

function hasParsedPayload(data: Record<string, unknown> | null): boolean {
  if (!data || typeof data !== 'object') return false;
  const candidate =
    (data.parsedProfile as Record<string, unknown> | undefined) ??
    (data.profile as Record<string, unknown> | undefined) ??
    (data.parsedCv as Record<string, unknown> | undefined) ??
    (data.parsed_cv as Record<string, unknown> | undefined) ??
    (data.Item as Record<string, unknown> | undefined) ??
    data;

  if (!candidate || typeof candidate !== 'object') return false;
  const keys = Object.keys(candidate).filter(
    (k) => !['userId', 'user_id', 'pk', 'sk', 'message', 'status'].includes(k)
  );
  return keys.length > 0;
}

export function CvProcessingView({
  fileName,
  fileFormat,
  fileSizeBytes,
  targetRole,
  previousProfileSignature = '',
  onComplete,
  onCancel,
}: CvProcessingViewProps) {
  const [progress, setProgress] = useState(18);
  const [isFinished, setIsFinished] = useState(false);
  const [statusNote, setStatusNote] = useState(
    'Analyzing your CV and extracting your career profile...'
  );
  const completedRef = useRef(false);
  const latestProfileRef = useRef<Record<string, unknown> | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const triggerCompleteOnce = useCallback((profile?: Record<string, unknown> | null) => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current(profile ?? latestProfileRef.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    completedRef.current = false;
    setProgress(18);
    setIsFinished(false);

    const pollBackend = async () => {
      const maxAttempts = 12;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (cancelled || completedRef.current) return;

        await new Promise((resolve) => window.setTimeout(resolve, 2500));
        if (cancelled || completedRef.current) return;

        setProgress(Math.min(90, 22 + attempt * 6));

        try {
          const data = await fetchUserProfile<Record<string, unknown>>();
          if (cancelled || completedRef.current) return;

          if (hasParsedPayload(data)) {
            latestProfileRef.current = data;
            const signature = JSON.stringify(data);
            if (!previousProfileSignature || signature !== previousProfileSignature) {
              setProgress(100);
              setIsFinished(true);
              setStatusNote('Your profile is ready. Opening your workspace...');
              window.setTimeout(() => {
                if (!cancelled) triggerCompleteOnce(data);
              }, 700);
              return;
            }
          }
        } catch {
          // Profile may still return 404 while parse_cv is running
        }
      }

      if (!cancelled && !completedRef.current) {
        setProgress(100);
        setIsFinished(true);
        setStatusNote('Parser is taking longer than expected. Opening your workspace now.');
        window.setTimeout(() => {
          if (!cancelled) triggerCompleteOnce(latestProfileRef.current);
        }, 900);
      }
    };

    void pollBackend();

    return () => {
      cancelled = true;
    };
  }, [fileName, targetRole, previousProfileSignature, triggerCompleteOnce]);

  const activeStageIndex = PROCESSING_STAGES.findIndex((stage) => progress < stage.threshold);

  return (
    <section
      aria-label="CV Processing"
      className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16"
    >
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#235A84] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1F7A5A]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Document uploaded</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{fileName}</p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {fileFormat}  {formatFileSize(fileSizeBytes)}  Target: {targetRole}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {isFinished ? (
                <CheckCircle2 className="w-5 h-5 text-[#1F7A5A]" />
              ) : (
                <Loader2 className="w-5 h-5 text-[#235A84] animate-spin" />
              )}
              <h1 className="text-lg sm:text-xl font-semibold text-slate-900">
                {isFinished ? 'Analysis ready' : 'Analysing your CV'}
              </h1>
            </div>
            <span className="text-sm font-mono font-medium text-slate-700 tabular-nums">
              {progress}%
            </span>
          </div>

          <p className="mt-1.5 text-sm text-slate-600">{statusNote}</p>

          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="CV analysis progress"
            className="mt-5 w-full h-2 bg-slate-100 rounded-full overflow-hidden"
          >
            <div
              className={`h-full transition-all duration-500 ease-out rounded-full ${
                isFinished ? 'bg-[#1F7A5A]' : 'bg-[#235A84]'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <ol className="mt-8 space-y-4">
          {PROCESSING_STAGES.map((stage, index) => {
            const completed = progress >= stage.threshold;
            const isCurrent =
              !completed &&
              (activeStageIndex === index ||
                (activeStageIndex === -1 && index === PROCESSING_STAGES.length - 1));

            return (
              <li key={stage.id} className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    completed
                      ? 'bg-[#1F7A5A] text-white'
                      : isCurrent
                        ? 'border-2 border-[#235A84] bg-white'
                        : 'border border-slate-300 bg-white'
                  }`}
                >
                  {completed ? (
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  ) : isCurrent ? (
                    <span className="w-2 h-2 rounded-full bg-[#235A84]" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      completed || isCurrent ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {stage.title}
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      completed || isCurrent ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {stage.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              completedRef.current = true;
              onCancel();
            }}
            className="text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => triggerCompleteOnce()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isFinished ? 'View Analysis Results' : 'Skip to Results'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}



