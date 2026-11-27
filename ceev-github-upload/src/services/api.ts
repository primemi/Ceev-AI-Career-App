import { getIdToken } from './auth';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE) {
    throw new Error('VITE_API_URL is missing from .env');
  }

  const token = await getIdToken();
  if (!token) {
    throw new Error('You must be signed in to call the API.');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : typeof data === 'object' && data !== null && 'message' in data
          ? String((data as { message: unknown }).message)
          : `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return data as T;
}

export interface UploadUrlResponse {
  uploadUrl?: string;
  upload_url?: string;
  url?: string;
  key?: string;
  s3Key?: string;
  fileKey?: string;
}

export async function requestUploadUrl(file: File): Promise<{ uploadUrl: string; key: string }> {
  const contentType =
    file.type ||
    (file.name.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

  const data = await apiRequest<UploadUrlResponse>('/upload-url', {
    method: 'POST',
    body: JSON.stringify({
      fileName: file.name,
      filename: file.name,
      contentType,
      content_type: contentType,
    }),
  });

  const uploadUrl = data.uploadUrl ?? data.upload_url ?? data.url;
  if (!uploadUrl) {
    throw new Error('API did not return a presigned upload URL.');
  }

  return {
    uploadUrl,
    key: data.key ?? data.s3Key ?? data.fileKey ?? '',
  };
}

export async function uploadFileToS3(uploadUrl: string, file: File): Promise<void> {
  const contentType =
    file.type ||
    (file.name.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
    },
    body: file,
  });

  if (!res.ok) {
    throw new Error(`Upload failed (${res.status}). Please try again.`);
  }
}

export function fetchUserProfile<T = Record<string, unknown>>(): Promise<T> {
  return apiRequest<T>('/profile', { method: 'GET' });
}

export function saveUserProfile<T = Record<string, unknown>>(
  payload: Record<string, unknown>
): Promise<T> {
  return apiRequest<T>('/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function tailorCvForJob<T = Record<string, unknown>>(
  jobDescription: string,
  extra: Record<string, unknown> = {}
): Promise<T> {
  return apiRequest<T>('/tailor', {
    method: 'POST',
    body: JSON.stringify({
      jobDescription,
      job_description: jobDescription,
      ...extra,
    }),
  });
}

export interface InterviewPrepResponse {
  technicalQuestions?: {
    question: string;
    whatTheyLookFor?: string;
    sampleAnswer?: string;
  }[];
  behavioralQuestions?: {
    question: string;
    starGuide?: string;
    sampleAnswer?: string;
  }[];
  gapQuestions?: {
    question: string;
    missingSkill?: string;
    howToAnswer?: string;
  }[];
}

export function generateInterviewPrep(payload: {
  jobDescription: string;
  targetRole: string;
  missingKeywords?: string[];
  parsedCv?: unknown;
}): Promise<InterviewPrepResponse> {
  return apiRequest<InterviewPrepResponse>('/interview-prep', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

