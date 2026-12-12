import type { CreateProjectRequest, ProjectResponse, UpdateProjectRequest } from '../types/api';
import { apiRequest } from './client';

export function listProjects(): Promise<ProjectResponse[]> {
  return apiRequest<ProjectResponse[]>('/api/v1/projects');
}

export function createProject(payload: CreateProjectRequest): Promise<ProjectResponse> {
  return apiRequest<ProjectResponse>('/api/v1/projects', {
    method: 'POST',
    body: payload,
  });
}

export function updateProject(
  projectId: string,
  payload: UpdateProjectRequest
): Promise<ProjectResponse> {
  return apiRequest<ProjectResponse>(`/api/v1/projects/${projectId}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function rotateProjectKey(projectId: string): Promise<ProjectResponse> {
  return apiRequest<ProjectResponse>(`/api/v1/projects/${projectId}/rotate-key`, {
    method: 'POST',
  });
}

export function deleteProject(projectId: string): Promise<void> {
  return apiRequest<void>(`/api/v1/projects/${projectId}`, {
    method: 'DELETE',
  });
}
