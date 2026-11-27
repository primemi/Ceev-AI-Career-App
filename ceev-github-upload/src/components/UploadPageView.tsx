import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Braces, CheckCircle2, Sparkles, X } from 'lucide-react';
import {
  TARGET_ROLE_GROUPS,
  TARGET_ROLE_OPTIONS,
} from '../data/sampleCvs';
import {
  MAX_JSON_BACKUP_SIZE_BYTES,
  parseImportedCvJson,
} from '../utils/cvExport';
import { UploadDropzone, type UploadedFilePayload } from './UploadDropzone';
import type { ImportedCvBackupPayload } from './MyDocumentsView';

interface UploadPageViewProps {
  defaultTargetRole: string;
  onStartUpload: (payload: UploadedFilePayload, targetRole: string) => void;
  onImportJsonBackup: (payload: ImportedCvBackupPayload) => void;
}

const PRESS_SPRING = { type: 'spring' as const, stiffness: 520, damping: 28 };

export function UploadPageView({
  defaultTargetRole,
  onStartUpload,
  onImportJsonBackup,
}: UploadPageViewProps) {
  const [selectedRole, setSelectedRole] = useState(
    TARGET_ROLE_OPTIONS.includes(defaultTargetRole)
      ? defaultTargetRole
      : TARGET_ROLE_OPTIONS[0]
  );
  const [importError, setImportError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (TARGET_ROLE_OPTIONS.includes(defaultTargetRole)) {
      setSelectedRole(defaultTargetRole);
    }
  }, [defaultTargetRole]);

  const handleDropzoneConfirm = (payload: UploadedFilePayload) => {
    onStartUpload(payload, selectedRole);
  };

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
        targetRole: result.data.targetRole || selectedRole,
        fileSizeBytes: file.size,
      });
    } catch {
      setImportError('Unable to read the selected file. Please try again.');
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      <header className="max-w-2xl">
        <p className="text-xs font-medium text-[#235A84] mb-2">CV Upload</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
          Upload a document for AI parsing and ATS review
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
          Select the role you are targeting so ceev benchmarks your skills, phrasing, and
          keyword coverage against relevant expectations.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Target role + Dropzone */}
        <div className="lg:col-span-8 space-y-5">
          <div className="surface-matte rounded-xl p-5 sm:p-6">
            <label
              htmlFor="upload-target-role"
              className="block text-xs font-semibold text-slate-800 mb-2"
            >
              Target Role for Benchmarking
            </label>
            <select
              id="upload-target-role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="select-matte w-full sm:max-w-md px-3.5 py-2.5 rounded-lg text-sm text-slate-900 cursor-pointer"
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
            <p className="mt-2 text-xs text-slate-500">
              You can switch target roles anytime inside the Analysis Dashboard to compare fit.
            </p>
          </div>

          <UploadDropzone onUploadConfirmed={handleDropzoneConfirm} />
        </div>

        {/* Right: JSON restore, preparation tips & analysis overview */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="surface-matte rounded-xl p-5 space-y-3.5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Braces className="w-4 h-4 text-[#1F7A5A] shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">Restore JSON Backup</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Already exported your parsed CV from ceev? Import the <code className="font-mono text-[11px] text-slate-800">.json</code> file to pick up right where you left off.
            </p>

            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleJsonFileChange}
              aria-label="Choose JSON backup file to restore"
              className="sr-only"
            />

            {importError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2.5 flex items-start justify-between gap-2"
              >
                <div className="flex items-start gap-2 text-[11px] text-rose-800 leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{importError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setImportError(null)}
                  aria-label="Dismiss JSON import error"
                  className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.97, y: 1 }}
              transition={PRESS_SPRING}
              onClick={() => jsonInputRef.current?.click()}
              className="btn-matte-secondary w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              <Braces className="w-3.5 h-3.5 text-[#1F7A5A]" />
              <span>Import JSON Backup</span>
            </motion.button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-5">
            <h2 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Best Results Checklist
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1F7A5A] shrink-0 mt-0.5" />
                <span>Export directly as a text-selectable PDF or DOCX rather than a scanned image.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1F7A5A] shrink-0 mt-0.5" />
                <span>Use standard section headings (Experience, Education, Skills, Projects).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1F7A5A] shrink-0 mt-0.5" />
                <span>Keep file size under 10 MB without embedded high-resolution photographs.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Sparkles className="w-4 h-4 text-[#235A84] shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">What Gets Analysed</h2>
            </div>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <li>
                <span className="font-medium text-slate-800">ATS Readiness:</span> Checks section
                structure, contact details, and role keyword coverage.
              </li>
              <li>
                <span className="font-medium text-slate-800">Impact &amp; Clarity:</span> Reviews
                quantified achievements, action verbs, and executive summary length.
              </li>
              <li>
                <span className="font-medium text-slate-800">Editable Output:</span> Refine any
                parsed section inline and export PDF, TXT, or JSON backups.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
