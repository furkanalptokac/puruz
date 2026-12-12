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

export function requestEmailChange(email: string, currentPassword: string): Promise<void> {
  return apiRequest('/api/v1/users/me/email-changes', {
    method: 'POST', body: { email, currentPassword },
  });
}

export function confirmEmailChange(token: string): Promise<void> {
  return apiRequest('/api/v1/email-changes/confirm', { method: 'POST', auth: false, body: { token } });
}
