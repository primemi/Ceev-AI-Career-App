export const MAX_CV_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const SUPPORTED_EXTENSIONS = ['.pdf', '.docx'] as const;

export const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export interface FileValidationResult {
  valid: boolean;
  format?: 'PDF' | 'DOCX';
  error?: string;
}

export function getFileExtension(fileName: string): string {
  const trimmed = fileName.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot === -1) return '';
  return trimmed.slice(lastDot);
}

export function validateCvFile(file: {
  name: string;
  size: number;
  type?: string;
}): FileValidationResult {
  if (!file.name || file.name.trim().length === 0) {
    return {
      valid: false,
      error: 'The selected file has an invalid filename. Please choose a valid PDF or DOCX document.',
    };
  }

  const ext = getFileExtension(file.name);
  const isPdf = ext === '.pdf';
  const isDocx = ext === '.docx';

  if (!isPdf && !isDocx) {
    return {
      valid: false,
      error: `Unsupported file format (${ext || 'unknown'}). Please upload a PDF or DOCX document.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file appears to be empty (0 bytes). Please select a complete CV document.',
    };
  }

  if (file.size > MAX_CV_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${formatFileSize(file.size)}) exceeds the 10 MB maximum limit. Please compress or export a smaller file.`,
    };
  }

  return {
    valid: true,
    format: isPdf ? 'PDF' : 'DOCX',
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
