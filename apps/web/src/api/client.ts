import type { ProblemDetail } from '../types/api';

const TOKEN_STORAGE_KEY = 'puruz_access_token';

function getBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (!configured) {
    throw new Error('VITE_API_BASE_URL is not configured. Check your .env file.');
  }
  if (configured === '/') return window.location.origin;
  return configured.replace(/\/+$/, '');
}

export function getApiBaseUrl(): string {
  return getBaseUrl();
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly problem: ProblemDetail) {
    super(problem.detail || problem.title || `Request failed (${status})`);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
  responseType?: 'image' | 'video';
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    method,
    headers,
    signal: options.signal,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (response.ok && options.responseType === 'video') {
    if (!/^video\/webm(;|$)/i.test(contentType)) throw new Error('Invalid recording response');
    return await response.blob() as T;
  }
  if (response.ok && options.responseType === 'image') {
    if (!/^image\/(png|jpeg)(;|$)/i.test(contentType)) throw new Error('Invalid screenshot response');
    return await response.blob() as T;
  }
  const isJson = contentType.includes('json');
  const data: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const problem = (isJson && typeof data === 'object' && data !== null
      ? data
      : {}) as ProblemDetail;
    throw new ApiError(response.status, problem);
  }

  return data as T;
}
