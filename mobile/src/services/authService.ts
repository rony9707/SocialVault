import { ENV } from '../config/env';
import type {
  AuthConfig,
  AuthLoginResponse,
  LogoutResponse,
  ProfileResponse,
} from '../types/auth';
import { apiRequest } from './apiClient';

export function getAuthConfig(): Promise<AuthConfig> {
  return apiRequest<AuthConfig>('/auth/config');
}

export function loginWithBackend(token: string): Promise<AuthLoginResponse> {
  return apiRequest<AuthLoginResponse>('/auth/login', { token });
}

export function getProfile(token: string): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>('/auth/profile', { token });
}

export function logoutFromBackend(token: string): Promise<LogoutResponse> {
  return apiRequest<LogoutResponse>('/auth/logout', {
    method: 'POST',
    token,
    timeoutMs: ENV.LOGOUT_TIMEOUT_MS,
  });
}
