import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  UploadCloud,
  X,
} from 'lucide-react';
import { formatFileSize, validateCvFile } from '../utils/cvValidation';
import { requestUploadUrl, uploadFileToS3 } from '../services/api';

export interface UploadedFilePayload {
  fileName: string;
  fileFormat: 'PDF' | 'DOCX';
  fileSizeBytes: number;
  s3Key?: string;
}

interface UploadDropzoneProps {
  onUploadConfirmed: (payload: UploadedFilePayload) => void;
  compact?: boolean;
}

type UploadVisualState = 'idle' | 'dragover' | 'uploading' | 'success' | 'error';

export function UploadDropzone({
  onUploadConfirmed,
  compact = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uploadTimersRef = useRef<number[]>([]);
  const [status, setStatus] = useState<UploadVisualState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedMeta, setSelectedMeta] = useState<{
    fileName: string;
    fileFormat: 'PDF' | 'DOCX';
    fileSizeBytes: number;
  } | null>(null);

  const clearUploadTimers = useCallback(() => {
    uploadTimersRef.current.forEach((id) => window.clearTimeout(id));
    uploadTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearUploadTimers();
  }, [clearUploadTimers]);

  const beginLiveUpload = async (file: File, fileFormat: 'PDF' | 'DOCX') => {
    clearUploadTimers();
    setErrorMessage(null);
    setSelectedMeta({
      fileName: file.name,
      fileFormat,
      fileSizeBytes: file.size,
    });
    setStatus('uploading');
    setUploadProgress(20);

    try {
      const { uploadUrl, key } = await requestUploadUrl(file);
      setUploadProgress(55);

      await uploadFileToS3(uploadUrl, file);
      setUploadProgress(100);
      setStatus('success');

      const nextTimer = window.setTimeout(() => {
        onUploadConfirmed({
          fileName: file.name,
          fileFormat,
          fileSizeBytes: file.size,
          s3Key: key,
        });
      }, 650);
      uploadTimersRef.current = [nextTimer];
    } catch (err) {
      setStatus('error');
      setUploadProgress(0);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Upload failed. Please check your connection and try again.'
      );
    }
  };

  const handleFileCandidate = (file: File | undefined) => {
    if (!file) return;
    const validation = validateCvFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.valid || !validation.format) {
      setStatus('error');
      setErrorMessage(validation.error ?? 'Unable to read this file. Please try another document.');
      return;
    }

    void beginLiveUpload(file, validation.format);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (status === 'uploading' || status === 'success') return;
    setStatus('dragover');
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (status === 'dragover') {
      setStatus('idle');
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (status === 'uploading' || status === 'success') return;
    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) {
      setStatus('idle');
      return;
    }
    handleFileCandidate(droppedFile);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    handleFileCandidate(file);
    event.target.value = '';
  };

  const resetState = () => {
    clearUploadTimers();
    setStatus('idle');
    setErrorMessage(null);
    setSelectedMeta(null);
    setUploadProgress(0);
  };

  const containerBorder =
    status === 'dragover'
      ? 'border-[#235A84] bg-[#235A84]/[0.03]'
      : status === 'error'
        ? 'border-rose-300 bg-rose-50/40'
        : status === 'success'
          ? 'border-[#1F7A5A]/40 bg-[#1F7A5A]/[0.03]'
          : 'border-slate-300/90 hover:border-[#235A84]/60 bg-white hover:bg-slate-50/40';

  return (
    <div
      data-testid="cv-upload-dropzone"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-xl border border-dashed transition-all duration-200 ${containerBorder} ${
        compact ? 'p-6 sm:p-8' : 'p-8 sm:p-11'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleInputChange}
        aria-label="Choose CV file to upload"
        className="sr-only"
      />

      {status === 'uploading' && selectedMeta ? (
        <div className="max-w-md mx-auto text-center space-y-4 py-3">
          <div className="w-12 h-12 rounded-xl bg-[#235A84]/10 text-[#235A84] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-slate-900">Uploading securely...</p>
            <p className="text-sm text-slate-500 font-mono tabular-nums truncate">
              {selectedMeta.fileName}  {formatFileSize(selectedMeta.fileSizeBytes)}
            </p>
          </div>
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#235A84] transition-all duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">{uploadProgress}% uploaded</p>
        </div>
      ) : status === 'success' && selectedMeta ? (
        <div className="max-w-md mx-auto text-center space-y-3 py-3">
          <div className="w-12 h-12 rounded-xl bg-[#1F7A5A]/10 text-[#1F7A5A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-slate-900">Document uploaded to AWS</p>
            <p className="text-sm text-slate-500 font-mono tabular-nums truncate">
              {selectedMeta.fileName}  {formatFileSize(selectedMeta.fileSizeBytes)}
            </p>
          </div>
          <p className="text-xs text-[#1F7A5A] font-medium">
            Launching AI CV parser and analysis...
          </p>
        </div>
      ) : (
        <div className="max-w-lg mx-auto text-center">
          <div
            className={`w-12 h-12 rounded-xl mx-auto flex items-center justify-center mb-4 transition-colors ${
              status === 'dragover'
                ? 'bg-[#235A84] text-white'
                : status === 'error'
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-slate-100 text-[#235A84]'
            }`}
          >
            {status === 'error' ? (
              <AlertCircle className="w-6 h-6" />
            ) : (
              <UploadCloud className="w-6 h-6" />
            )}
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            {status === 'dragover' ? 'Release to upload your CV' : 'Upload your CV'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Drag and drop your document here or browse files.
          </p>

          <p className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            Supported formats: PDF and DOCX  Max file size 10 MB
          </p>

          {status === 'error' && errorMessage && (
            <div
              role="alert"
              className="mt-4 px-4 py-3 rounded-lg bg-white border border-rose-200 text-left flex items-start justify-between gap-3"
            >
              <div className="text-xs text-rose-700 leading-relaxed">{errorMessage}</div>
              <button
                type="button"
                onClick={resetState}
                aria-label="Dismiss upload error"
                className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="btn-matte-primary px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Upload CV
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

