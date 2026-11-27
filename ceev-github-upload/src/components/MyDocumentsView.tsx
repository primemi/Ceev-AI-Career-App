import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Braces,
  Copy,
  FileText,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AppPage, CvDocumentRecord, ParsedCv } from '../types/cv';
import { evaluateCvDocument } from '../utils/cvAnalysisEngine';
import {
  MAX_JSON_BACKUP_SIZE_BYTES,
  parseImportedCvJson,
} from '../utils/cvExport';
import { formatFileSize, formatRelativeDate } from '../utils/cvValidation';

export interface ImportedCvBackupPayload {
  fileName: string;
  fileFormat: 'PDF' | 'DOCX';
  fileSizeBytes: number;
  targetRole: string;
  parsedCv: ParsedCv;
}

interface MyDocumentsViewProps {
  documents: CvDocumentRecord[];
  activeDocumentId: string;
  scoringStrictness: 'Standard' | 'Technical' | 'Executive';
  onOpenDocument: (documentId: string) => void;
  onDuplicateDocument: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
  onImportJsonBackup: (payload: ImportedCvBackupPayload) => void;
  onNavigate: (page: AppPage) => void;
}

const PRESS_SPRING = { type: 'spring' as const, stiffness: 520, damping: 28 };

export function MyDocumentsView({
  documents,
  activeDocumentId,
  scoringStrictness,
  onOpenDocument,
  onDuplicateDocument,
  onDeleteDocument,
  onImportJsonBackup,
  onNavigate,
}: MyDocumentsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Analysed' | 'Draft'>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const handleJsonFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setImportError('Please select a .json backup file exported from ceev.');
      return;
    }
    if (file.size > MAX_JSON_BACKUP_SIZE_BYTES) {
      setImportError('The selected JSON file exceeds the 2 MB backup limit.');
      return;
    }

    try {
      const text = await file.text();
      const result = parseImportedCvJson(text, file.name);
      if (!result.ok || !result.data) {
        setImportError(result.error ?? 'Could not import this JSON backup.');
        return;
      }
      setImportError(null);
      onImportJsonBackup({
        ...result.data,
        fileSizeBytes: file.size,
      });
    } catch {
      setImportError('Unable to read the selected file. Please try again.');
    }
  };

  const enrichedDocs = useMemo(() => {
    return documents.map((doc) => ({
      doc,
      analysis: evaluateCvDocument(doc.parsedCv, doc.targetRole, scoringStrictness),
    }));
  }, [documents, scoringStrictness]);

  const filteredDocs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return enrichedDocs.filter(({ doc }) => {
      if (statusFilter !== 'All' && doc.status !== statusFilter) return false;
      if (!query) return true;
      return (
        doc.fileName.toLowerCase().includes(query) ||
        doc.targetRole.toLowerCase().includes(query) ||
        doc.parsedCv.personal.fullName.toLowerCase().includes(query)
      );
    });
  }, [enrichedDocs, searchQuery, statusFilter]);

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#235A84] mb-1.5">My Documents</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            My CVs
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Manage tailored CV versions, compare ATS readiness, and open full analysis reports.
          </p>
        </div>

        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleJsonFileChange}
          aria-label="Import CV backup JSON file"
          className="sr-only"
        />

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <motion.button
            type="button"
            whileTap={{ scale: 0.965, y: 1 }}
            transition={PRESS_SPRING}
            onClick={() => jsonInputRef.current?.click()}
            className="btn-matte-secondary inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Braces className="w-4 h-4 text-[#1F7A5A]" />
            <span>Import JSON</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.965, y: 1 }}
            transition={PRESS_SPRING}
            onClick={() => onNavigate('upload')}
            className="btn-matte-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload New CV</span>
          </motion.button>
        </div>
      </div>

      {importError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{importError}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportError(null)}
            aria-label="Dismiss import error"
            className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="cv-search-input" className="sr-only">
            Search CVs by file name or target role
          </label>
          <input
            id="cv-search-input"
            type="search"
            placeholder="Search by file name or target role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#235A84]"
          />
        </div>

        <div
          role="group"
          aria-label="Filter documents by status"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 self-start sm:self-auto"
        >
          {(['All', 'Analysed', 'Draft'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Document Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        {filteredDocs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              {documents.length === 0 ? 'No CV documents yet' : 'No matching documents found'}
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {documents.length === 0
                ? 'Upload your first PDF or DOCX resume to generate a structured parse and ATS report.'
                : 'Try adjusting your search query or switching the status filter.'}
            </p>
            <div className="pt-2">
              {documents.length === 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.965, y: 1 }}
                    transition={PRESS_SPRING}
                    onClick={() => onNavigate('upload')}
                    className="btn-matte-primary px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Upload Your First CV
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.965, y: 1 }}
                    transition={PRESS_SPRING}
                    onClick={() => jsonInputRef.current?.click()}
                    className="btn-matte-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    <Braces className="w-3.5 h-3.5 text-[#1F7A5A]" />
                    <span>Import JSON Backup</span>
                  </motion.button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('All');
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-3.5 px-5">Document</th>
                  <th className="py-3.5 px-4">Target Role</th>
                  <th className="py-3.5 px-4 text-right">CV Score</th>
                  <th className="py-3.5 px-4 text-right">ATS Match</th>
                  <th className="py-3.5 px-4">Updated</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredDocs.map(({ doc, analysis }) => {
                  const isActive = doc.id === activeDocumentId;
                  const confirming = confirmDeleteId === doc.id;

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc.id)}
                              className="text-sm font-medium text-slate-900 hover:text-[#235A84] text-left truncate block max-w-[280px] cursor-pointer"
                            >
                              {doc.fileName}
                            </button>
                            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                              {doc.fileFormat} · {formatFileSize(doc.fileSizeBytes)} · {doc.status}
                              {isActive ? ' · Active' : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {doc.targetRole}
                      </td>

                      <td className="py-4 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {analysis.overallScore}/100
                      </td>

                      <td
                        className={`py-4 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          analysis.atsScore >= 82
                            ? 'text-[#1F7A5A]'
                            : analysis.atsScore >= 68
                              ? 'text-[#235A84]'
                              : 'text-amber-700'
                        }`}
                      >
                        {analysis.atsScore}%
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formatRelativeDate(doc.updatedAt)}
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {confirming ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-rose-700">Delete?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteDocument(doc.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-md text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc.id)}
                              aria-label={`View analysis for ${doc.fileName}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              <span>Analyse</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateDocument(doc.id)}
                              aria-label={`Duplicate ${doc.fileName}`}
                              title="Duplicate version"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(doc.id)}
                              aria-label={`Delete ${doc.fileName}`}
                              title="Delete CV"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
