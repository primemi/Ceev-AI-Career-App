import { ArrowRight, ArrowUpRight, FileText } from 'lucide-react';
import type { AppPage, CvDocumentRecord } from '../types/cv';
import { evaluateCvDocument } from '../utils/cvAnalysisEngine';
import { formatFileSize, formatRelativeDate } from '../utils/cvValidation';
import { UploadDropzone, type UploadedFilePayload } from './UploadDropzone';
import { MarketTrendsSection } from './MarketTrendsSection';

interface DashboardViewProps {
  documents: CvDocumentRecord[];
  targetRole: string;
  scoringStrictness: 'Standard' | 'Technical' | 'Executive';
  onTargetRoleChange: (nextRole: string) => void;
  onUploadConfirmed: (payload: UploadedFilePayload) => void;
  onOpenDocument: (documentId: string) => void;
  onNavigate: (page: AppPage) => void;
}

export function DashboardView({
  documents,
  targetRole,
  scoringStrictness,
  onTargetRoleChange,
  onUploadConfirmed,
  onOpenDocument,
  onNavigate,
}: DashboardViewProps) {
  const evaluatedDocs = documents.map((doc) => ({
    doc,
    analysis: evaluateCvDocument(doc.parsedCv, doc.targetRole, scoringStrictness),
  }));

  const latestEvaluated = evaluatedDocs[0];
  const avgAts =
    evaluatedDocs.length > 0
      ? Math.round(
          evaluatedDocs.reduce((acc, item) => acc + item.analysis.atsScore, 0) /
            evaluatedDocs.length
        )
      : 0;
  const highestScore =
    evaluatedDocs.length > 0
      ? Math.max(...evaluatedDocs.map((item) => item.analysis.overallScore))
      : 0;

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      {/* Hero Welcome Section */}
      <section className="max-w-2xl">
        <p className="text-xs font-medium text-[#235A84] tracking-wide mb-3">
          Career Intelligence Workspace
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-[1.16] text-balance">
          Let&apos;s make your next career move count.
        </h1>
        <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-[62ch]">
          Upload your CV and let AI help you understand your professional strengths, identify
          opportunities, and improve your career profile.
        </p>
      </section>

      {/* Primary Focal Anchor: Drag-and-Drop CV Upload */}
      <section aria-label="CV Upload" className="space-y-3">
        <UploadDropzone onUploadConfirmed={onUploadConfirmed} />
        <div className="px-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>Uploaded documents are saved privately in your workspace.</span>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-1 text-[#235A84] hover:text-[#163B57] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Select target role before uploading</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Quiet Workspace Summary Row */}
      <section
        aria-label="Workspace overview metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200/80 rounded-xl overflow-hidden border border-slate-200/80"
      >
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Saved CVs</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {documents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across active versions</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Highest CV Score</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {evaluatedDocs.length > 0 ? (
              <>
                {highestScore}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </>
            ) : (
              <span className="text-slate-400">—</span>
            )}
          </p>
          <p className={`mt-1 text-xs ${evaluatedDocs.length > 0 ? 'text-[#1F7A5A]' : 'text-slate-500'}`}>
            {evaluatedDocs.length > 0 ? 'Benchmarked against role' : 'Upload your first CV'}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Average ATS Match</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {evaluatedDocs.length > 0 ? `${avgAts}%` : <span className="text-slate-400">—</span>}
          </p>
          <p className="mt-1 text-xs text-slate-500">Parser &amp; keyword check</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Latest Analysis</p>
          <p className="mt-2 text-base font-semibold text-slate-900 truncate">
            {latestEvaluated ? latestEvaluated.doc.targetRole : 'No CV yet'}
          </p>
          <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            {latestEvaluated ? formatRelativeDate(latestEvaluated.doc.updatedAt) : '—'}
          </p>
        </div>
      </section>

      {/* Live Search-Grounded Market Trends */}
      <MarketTrendsSection
        targetRole={targetRole}
        onTargetRoleChange={onTargetRoleChange}
      />

      {/* Recent CV Analyses */}
      <section aria-label="Recent CV Analyses" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Recent CV Analyses</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Inspect parsed sections, review ATS readiness, or continue refining a saved document.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('documents')}
            className="text-sm font-medium text-[#235A84] hover:text-[#163B57] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all CVs</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          {evaluatedDocs.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-700">No CVs analysed yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Upload a PDF or DOCX above to parse your CV and generate an ATS analysis report.
              </p>
            </div>
          ) : (
            evaluatedDocs.slice(0, 3).map(({ doc, analysis }) => (
              <div
                key={doc.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{doc.fileName}</p>
                    <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{doc.targetRole}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {doc.fileFormat} · {formatFileSize(doc.fileSizeBytes)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Updated {formatRelativeDate(doc.updatedAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0">
                  <div className="flex items-center gap-5 text-right">
                    <div>
                      <p className="text-[11px] text-slate-400">CV Score</p>
                      <p className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                        {analysis.overallScore}/100
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">ATS Match</p>
                      <p
                        className={`text-sm font-semibold font-mono tabular-nums ${
                          analysis.atsScore >= 82
                            ? 'text-[#1F7A5A]'
                            : analysis.atsScore >= 68
                              ? 'text-[#235A84]'
                              : 'text-amber-700'
                        }`}
                      >
                        {analysis.atsScore}%
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc.id)}
                    aria-label={`Open analysis for ${doc.fileName}`}
                    className="btn-matte-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Analysis</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
