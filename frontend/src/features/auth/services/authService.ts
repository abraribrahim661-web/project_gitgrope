import { API_BASE_URL } from '@/services/apiClient';
import type {
  AuthAccount,
  LoginRequest,
  LoginResponse,
} from '../types/auth.types';

function extractErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg) && msg.length > 0) {
      return String(msg[0]);
    }
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  return fallback;
}

export async function loginApi(payload: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        'تعذر تسجيل الدخول. يرجى التحقق من البيانات والمحاولة مرة أخرى.',
      ),
    );
  }

  return data as LoginResponse;
}

export async function fetchMeApi(token: string): Promise<AuthAccount> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.');
  }

  const data = (await response.json()) as { account: AuthAccount };
  return data.account;
}
