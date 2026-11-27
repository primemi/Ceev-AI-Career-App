import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookmarkCheck,
  Braces,
  Check,
  ChevronDown,
  Download,
  FileCode2,
  FileText,
  MessageSquare,
  Upload,
} from 'lucide-react';
import type {
  AppPage,
  CvDocumentRecord,
  CvSectionKey,
  ParsedCv,
} from '../types/cv';
import { TARGET_ROLE_GROUPS } from '../data/sampleCvs';
import { evaluateCvDocument } from '../utils/cvAnalysisEngine';
import {
  downloadParsedCvJson,
  downloadPdfReport,
  downloadPlainTextReport,
} from '../utils/cvExport';
import { formatFileSize } from '../utils/cvValidation';
import { ParsedCvPanel } from './ParsedCvPanel';
import { AiAnalysisPanel } from './AiAnalysisPanel';
import { CareerAssistantDrawer } from './CareerAssistantDrawer';

interface AnalysisDashboardViewProps {
  documents: CvDocumentRecord[];
  activeDocument: CvDocumentRecord;
  scoringStrictness: 'Standard' | 'Technical' | 'Executive';
  onSelectDocument: (documentId: string) => void;
  onUpdateDocumentCv: (documentId: string, nextCv: ParsedCv) => void;
  onUpdateTargetRole: (documentId: string, targetRole: string) => void;
  onToggleSuggestion: (documentId: string, suggestionId: string) => void;
  onSaveSnapshot: (documentId: string, overallScore: number, atsScore: number) => void;
  onNavigate: (page: AppPage) => void;
}

const PRESS_SPRING = { type: 'spring' as const, stiffness: 520, damping: 28 };

export function AnalysisDashboardView({
  documents,
  activeDocument,
  scoringStrictness,
  onSelectDocument,
  onUpdateDocumentCv,
  onUpdateTargetRole,
  onToggleSuggestion,
  onSaveSnapshot,
  onNavigate,
}: AnalysisDashboardViewProps) {
  const [focusedSection, setFocusedSection] = useState<CvSectionKey | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [snapshotSaved, setSnapshotSaved] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<'pdf' | 'txt' | 'json' | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const snapshotTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
      if (snapshotTimerRef.current !== null) window.clearTimeout(snapshotTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setFocusedSection(null);
  }, [activeDocument.id]);

  const handleClearFocus = useCallback(() => {
    setFocusedSection(null);
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [exportMenuOpen]);

  const analysis = useMemo(
    () =>
      evaluateCvDocument(
        activeDocument.parsedCv,
        activeDocument.targetRole,
        scoringStrictness
      ),
    [activeDocument.parsedCv, activeDocument.targetRole, scoringStrictness]
  );

  const handleApplyRecommendedSummary = (summary: string) => {
    onUpdateDocumentCv(activeDocument.id, {
      ...activeDocument.parsedCv,
      summary,
    });
  };

  const handleExportPdf = () => {
    downloadPdfReport(activeDocument, analysis);
    setExportMenuOpen(false);
    setExportFeedback('pdf');
    if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    exportTimerRef.current = window.setTimeout(() => setExportFeedback(null), 2400);
  };

  const handleExportTxt = () => {
    downloadPlainTextReport(activeDocument, analysis);
    setExportMenuOpen(false);
    setExportFeedback('txt');
    if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    exportTimerRef.current = window.setTimeout(() => setExportFeedback(null), 2400);
  };

  const handleExportJson = () => {
    downloadParsedCvJson(activeDocument);
    setExportMenuOpen(false);
    setExportFeedback('json');
    if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    exportTimerRef.current = window.setTimeout(() => setExportFeedback(null), 2400);
  };

  const handleSaveSnapshotClick = () => {
    onSaveSnapshot(activeDocument.id, analysis.overallScore, analysis.atsScore);
    setSnapshotSaved(true);
    if (snapshotTimerRef.current !== null) window.clearTimeout(snapshotTimerRef.current);
    snapshotTimerRef.current = window.setTimeout(() => setSnapshotSaved(false), 2000);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
      {/* Contextual Top Header Bar: Title + Single Primary CTA */}
      <div className="space-y-4 pb-6 border-b border-slate-200/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => onNavigate('documents')}
                className="hover:text-slate-800 transition-colors cursor-pointer"
              >
                My CVs
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-slate-700 font-medium">Analysis Results</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 break-words">
              {activeDocument.fileName}
            </h1>

            <p className="text-xs text-slate-500 font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{activeDocument.fileFormat}</span>
              <span aria-hidden="true">Â·</span>
              <span>{formatFileSize(activeDocument.fileSizeBytes)}</span>
              <span aria-hidden="true">Â·</span>
              <span>Version {activeDocument.version}</span>
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.965, y: 1 }}
            transition={PRESS_SPRING}
            onClick={() => setAssistantOpen(true)}
            className="btn-matte-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <MessageSquare className="w-4 h-4" />
            <span>AI Career Assistant</span>
          </motion.button>
        </div>

        {/* Clean Secondary Workspace Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {documents.length > 1 && (
              <>
                <label className="sr-only" htmlFor="analysis-doc-switcher">
                  Switch CV Document
                </label>
                <select
                  id="analysis-doc-switcher"
                  value={activeDocument.id}
                  onChange={(e) => onSelectDocument(e.target.value)}
                  className="select-matte px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 max-w-[240px] truncate cursor-pointer"
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.fileName}
                    </option>
                  ))}
                </select>
              </>
            )}

            <label className="sr-only" htmlFor="analysis-target-role">
              Target Role Benchmark
            </label>
            <select
              id="analysis-target-role"
              value={activeDocument.targetRole}
              onChange={(e) => onUpdateTargetRole(activeDocument.id, e.target.value)}
              className="select-matte px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
            >
              {TARGET_ROLE_GROUPS.map((group) => (
                <optgroup key={group.category} label={group.category}>
                  {group.roles.map((role) => (
                    <option key={role} value={role}>
                      Target: {role}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.965, y: 1 }}
              transition={PRESS_SPRING}
              onClick={handleSaveSnapshotClick}
              className="btn-matte-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {snapshotSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1F7A5A]" />
                  <span className="text-[#1F7A5A]">Saved to History</span>
                </>
              ) : (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Save Snapshot</span>
                </>
              )}
            </motion.button>

            {/* Export Dropdown Menu (PDF & Plain Text) */}
            <div ref={exportMenuRef} className="relative">
              <motion.button
                type="button"
                whileTap={{ scale: 0.965, y: 1 }}
                transition={PRESS_SPRING}
                onClick={() => setExportMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                className="btn-matte-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {exportFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1F7A5A]" />
                    <span className="text-[#1F7A5A]">
                      {exportFeedback === 'pdf'
                        ? 'Exported PDF'
                        : exportFeedback === 'txt'
                          ? 'Exported TXT'
                          : 'Exported JSON'}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                    exportMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </motion.button>

              <AnimatePresence>
                {exportMenuOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Export analyzed CV options"
                    initial={{ opacity: 0, y: -4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="surface-matte absolute right-0 mt-2 w-64 rounded-xl p-1.5 shadow-lg z-30 origin-top-right"
                  >
                    <motion.button
                      type="button"
                      role="menuitem"
                      whileTap={{ scale: 0.98 }}
                      transition={PRESS_SPRING}
                      onClick={handleExportPdf}
                      className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100/90 transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#235A84] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          Download as PDF (.pdf)
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          Formatted report with parsed CV, scores, and ATS review
                        </p>
                      </div>
                    </motion.button>

                    <motion.button
                      type="button"
                      role="menuitem"
                      whileTap={{ scale: 0.98 }}
                      transition={PRESS_SPRING}
                      onClick={handleExportTxt}
                      className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100/90 transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <FileCode2 className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          Download as Plain Text (.txt)
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          Clean ATS-friendly text export for easy copying
                        </p>
                      </div>
                    </motion.button>

                    <div className="my-1 border-t border-slate-100" role="separator" />

                    <motion.button
                      type="button"
                      role="menuitem"
                      whileTap={{ scale: 0.98 }}
                      transition={PRESS_SPRING}
                      onClick={handleExportJson}
                      className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100/90 transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <Braces className="w-4 h-4 text-[#1F7A5A] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          Backup as JSON (.json)
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          Structured backup of all parsed CV sections
                        </p>
                      </div>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.965, y: 1 }}
              transition={PRESS_SPRING}
              onClick={() => onNavigate('upload')}
              className="btn-matte-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload New</span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Two-Column CV Analysis Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ParsedCvPanel
            key={activeDocument.id}
            parsedCv={activeDocument.parsedCv}
            focusedSection={focusedSection}
            onClearFocus={handleClearFocus}
            onUpdateCv={(nextCv) => onUpdateDocumentCv(activeDocument.id, nextCv)}
          />
        </div>

        <div className="lg:col-span-5">
          <AiAnalysisPanel
            analysis={analysis}
            parsedCv={activeDocument.parsedCv}
            targetRole={activeDocument.targetRole}
            completedSuggestionIds={activeDocument.completedSuggestionIds}
            onToggleSuggestion={(suggestionId) =>
              onToggleSuggestion(activeDocument.id, suggestionId)
            }
            onJumpToSection={(section) => setFocusedSection(section)}
            onApplyRecommendedSummary={handleApplyRecommendedSummary}
          />
        </div>
      </div>

      <CareerAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        documentId={activeDocument.id}
        fileName={activeDocument.fileName}
        targetRole={activeDocument.targetRole}
        parsedCv={activeDocument.parsedCv}
        analysis={analysis}
            parsedCv={activeDocument.parsedCv}
            targetRole={activeDocument.targetRole}
      />
    </div>
  );
}

