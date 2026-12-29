import { apiRequest } from '../../../services/api/api-client';
import type {
  AuthResponse,
  LoginPayload,
  PublicAccount,
  RegisterPayload,
} from '../types/auth.types';

export function registerAccount(payload: RegisterPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: {
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      ...(payload.email?.trim() ? { email: payload.email.trim() } : {}),
      password: payload.password,
    },
  });
}

export function loginAccount(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: {
      identifier: payload.identifier.trim(),
      password: payload.password,
    },
  });
}

export function refreshSession(): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/refresh', {
    method: 'POST',
  });
}

export function logoutAccount(): Promise<void> {
  return apiRequest<void>('/auth/logout', {
    method: 'POST',
  });
}

export function fetchCurrentAccount(token: string): Promise<PublicAccount> {
  return apiRequest<PublicAccount>('/auth/me', {
    method: 'GET',
    token,
  });
}
