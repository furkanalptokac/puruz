import type { ChangePasswordRequest, UpdateProfileRequest, UserResponse } from '../types/api';
import { apiRequest } from './client';

export function updateProfile(payload: UpdateProfileRequest): Promise<UserResponse> {
  return apiRequest<UserResponse>('/api/v1/users/me', {
    method: 'PATCH',
    body: payload,
  });
}

export function changePassword(payload: ChangePasswordRequest): Promise<void> {
  return apiRequest<void>('/api/v1/users/me/password', {
    method: 'PUT',
    body: payload,
  });
}
