import type { BugReportResponse, PageResponse, ReportActivityEntry, ReportSeverity, ReportStatus } from '../types/api';
import { apiRequest } from './client';

export interface ListReportsParams {
  projectId: string;
  severity?: ReportSeverity[];
  query?: string;
  signal?: AbortSignal;
  status?: ReportStatus | 'ALL';
  page?: number;
  size?: number;
}

export function listProjectReports({
  projectId,
  status,
  severity,
  query,
  signal,
  page = 0,
  size = 20,
}: ListReportsParams): Promise<PageResponse<BugReportResponse>> {
  const search = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  for (const level of severity ?? []) search.append('severity', level);
  if (query) search.set('q', query);
  if (status && status !== 'ALL') {
    search.set('status', status);
  }
  return apiRequest<PageResponse<BugReportResponse>>(
    `/api/v1/projects/${projectId}/reports?${search.toString()}`, { signal }
  );
}

export function getProjectReport(projectId: string, reportId: string, signal: AbortSignal) {
  return apiRequest<BugReportResponse>(`/api/v1/projects/${projectId}/reports/${reportId}`, { signal });
}

export function getReportRecording(projectId: string, reportId: string, signal: AbortSignal) {
  return apiRequest<Blob>(`/api/v1/projects/${projectId}/reports/${reportId}/recording`, {
    signal, responseType: 'video',
  });
}

export function getReportScreenshot(projectId: string, reportId: string, signal: AbortSignal) {
  return apiRequest<Blob>('/api/v1/projects/' + projectId + '/reports/' + reportId + '/screenshot', {
    signal, responseType: 'image',
  });
}

export function updateReportStatus(
  projectId: string,
  reportId: string,
  status: ReportStatus
): Promise<BugReportResponse> {
  return apiRequest<BugReportResponse>(
    `/api/v1/projects/${projectId}/reports/${reportId}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
}

export function deleteReport(projectId: string, reportId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/projects/${projectId}/reports/${reportId}`, {
    method: 'DELETE',
  });
}

export function listActivity(projectId: string, reportId: string, page: number, signal: AbortSignal) {
  return apiRequest<PageResponse<ReportActivityEntry>>(
    `/api/v1/projects/${projectId}/reports/${reportId}/activity?page=${page}`, { signal }
  );
}

export function addComment(projectId: string, reportId: string, body: string) {
  return apiRequest<ReportActivityEntry>(
    `/api/v1/projects/${projectId}/reports/${reportId}/comments`, { method: 'POST', body: { body } }
  );
}
