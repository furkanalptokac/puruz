import type { AuthResponse, LoginRequest, RegisterRequest, UserResponse } from '../types/api';
import { apiRequest } from './client';

export function registerAccount(payload: RegisterRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function loginAccount(payload: LoginRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function fetchCurrentUser(): Promise<UserResponse> {
  return apiRequest<UserResponse>('/api/v1/auth/me');
}
