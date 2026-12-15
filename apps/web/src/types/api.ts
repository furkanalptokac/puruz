import type { ReportDiagnostics } from '../../../../packages/widget/src/diagnostics';
import type { WidgetSettings } from '../../../../packages/widget/src/settings';

export type { ReportDiagnostics };

export type ReportStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type ReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserResponse {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface UpdateProfileRequest {
  displayName: string;
  avatarUrl?: string | null;
  keepAvatar?: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserResponse;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export type { WidgetSettings };
export type WidgetLanguage = WidgetSettings['language'];

export interface ProjectResponse {
  id: string;
  name: string;
  publicKey: string;
  allowedOrigins: string | null;
  widgetLanguage?: WidgetLanguage;
  widgetSettings?: WidgetSettings;
  createdAt: string;
}

export interface CreateProjectRequest {
  name: string;
  allowedOrigins?: string;
}

export interface UpdateProjectRequest {
  widgetLanguage?: WidgetLanguage;
  name: string;
  allowedOrigins?: string;
}

export interface BugReportResponse {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: ReportStatus;
  severity: ReportSeverity;
  pageUrl: string | null;
  userAgent: string | null;
  hasScreenshot?: boolean;
  hasRecording?: boolean;
  hasDiagnostics?: boolean;
  diagnostics?: ReportDiagnostics;
  reporterEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProblemDetail {
  code?: string;
  fieldCodes?: Record<string, string>;
  title?: string;
  status?: number;
  detail?: string;
  fieldErrors?: Record<string, string>;
}

export type ReportActivityEntry = {
  id: string;
  author: string;
  createdAt: string;
} & (
  | { kind: 'COMMENT'; body: string }
  | { kind: 'STATUS_CHANGED'; fromStatus: ReportStatus; toStatus: ReportStatus }
);
