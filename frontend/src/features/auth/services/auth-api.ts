import { apiRequest } from '../../../services/api/http-client';
import type {
  AccountDto,
  AuthResponseDto,
  LoginPayload,
  RegisterPayload,
} from '../types/auth.types';

export function registerApi(payload: RegisterPayload): Promise<AuthResponseDto> {
  return apiRequest<AuthResponseDto>(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    { skipAuthHandler: true },
  );
}

export function loginApi(payload: LoginPayload): Promise<AuthResponseDto> {
  return apiRequest<AuthResponseDto>(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    { skipAuthHandler: true },
  );
}

export function fetchMeApi(): Promise<AccountDto> {
  return apiRequest<AccountDto>('/auth/me');
}

export function updateProfileApi(payload: {
  name: string;
  email?: string | null;
}): Promise<AccountDto> {
  return apiRequest<AccountDto>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function changePasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/me/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
