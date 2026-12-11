import type { CreateProjectRequest, ProjectResponse } from '../types/api';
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
