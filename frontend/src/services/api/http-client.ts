export type AccountRole = 'CUSTOMER' | 'MERCHANT' | 'DELIVERY_PERSON' | 'ADMIN';

export interface ActiveUser {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  role: AccountRole;
  accountTypeLabel: string;
}

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api';

const TOKEN_STORAGE_KEY = 'mersal_auth_token';

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  optionsExtra: { skipAuthHandler?: boolean } = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'تعذر الاتصال بالخادم. تأكد من تشغيل الخادم الخلفي وقاعدة البيانات PostgreSQL.',
      0,
      'NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    let errorMessage = 'حدث خطأ غير متوقع أثناء تنفيذ الطلب.';
    let errorCode: string | undefined;
    try {
      const data = (await response.json()) as { message?: string | string[]; code?: string };
      if (Array.isArray(data.message)) {
        errorMessage = data.message.join(' — ');
      } else if (typeof data.message === 'string') {
        errorMessage = data.message;
      }
      errorCode = data.code;
    } catch {
      // Keep default Arabic error message
    }

    if (response.status === 401 && !optionsExtra.skipAuthHandler && token && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(errorMessage, response.status, errorCode);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
