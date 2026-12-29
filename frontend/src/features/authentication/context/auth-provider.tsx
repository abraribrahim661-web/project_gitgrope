import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ApiError, apiRequest } from '../../../services/api/api-client';
import type { RequestOptions } from '../../../services/api/api-client';
import {
  loginAccount,
  logoutAccount,
  refreshSession,
  registerAccount,
} from '../services/auth-api';
import type {
  AuthResponse,
  LoginPayload,
  PublicAccount,
  RegisterPayload,
} from '../types/auth.types';

export interface AuthContextValue {
  account: PublicAccount | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  authorizedRequest: <T>(
    path: string,
    options?: Omit<RequestOptions, 'token'>,
  ) => Promise<T>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Access token stays in memory only; the long-lived refresh token lives in an HttpOnly cookie.
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [account, setAccount] = useState<PublicAccount | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const refreshInFlightRef = useRef<Promise<AuthResponse> | null>(null);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setAccount(null);
  }, []);

  const applyAuth = useCallback((token: string, profile: PublicAccount) => {
    setAccessToken(token);
    setAccount(profile);
  }, []);

  const runSingleFlightRefresh = useCallback(async (): Promise<AuthResponse> => {
    if (!refreshInFlightRef.current) {
      refreshInFlightRef.current = refreshSession().finally(() => {
        refreshInFlightRef.current = null;
      });
    }
    const response = await refreshInFlightRef.current;
    applyAuth(response.accessToken, response.account);
    return response;
  }, [applyAuth]);

  useEffect(() => {
    let isActive = true;

    runSingleFlightRefresh()
      .catch((error: unknown) => {
        if (
          isActive &&
          error instanceof ApiError &&
          (error.status === 401 || error.status === 404)
        ) {
          clearSession();
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [runSingleFlightRefresh, clearSession]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await loginAccount(payload);
      applyAuth(response.accessToken, response.account);
    },
    [applyAuth],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await registerAccount(payload);
      applyAuth(response.accessToken, response.account);
    },
    [applyAuth],
  );

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const authorizedRequest = useCallback(
    async <T,>(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<T> => {
      try {
        return await apiRequest<T>(path, { ...options, token: accessToken });
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
          if (error instanceof ApiError && error.status === 404 && path === '/auth/me') {
            clearSession();
          }
          throw error;
        }

        try {
          const refreshed = await runSingleFlightRefresh();
          return await apiRequest<T>(path, {
            ...options,
            token: refreshed.accessToken,
          });
        } catch (refreshError) {
          clearSession();
          throw refreshError;
        }
      }
    },
    [accessToken, clearSession, runSingleFlightRefresh],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      account,
      accessToken,
      isLoading,
      isAuthenticated: Boolean(account && accessToken),
      login,
      register,
      logout,
      authorizedRequest,
    }),
    [account, accessToken, isLoading, login, register, logout, authorizedRequest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
