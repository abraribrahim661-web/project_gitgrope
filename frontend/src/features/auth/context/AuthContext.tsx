import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { fetchMeApi, loginApi } from '../services/authService';
import type { AuthAccount, LoginRequest } from '../types/auth.types';

const TOKEN_STORAGE_KEY = 'mersal_access_token';
const ACCOUNT_STORAGE_KEY = 'mersal_account';

interface AuthContextValue {
  account: AuthAccount | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<AuthAccount>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredAccount(): AuthAccount | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthAccount) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [account, setAccount] = useState<AuthAccount | null>(() =>
    readStoredAccount(),
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)),
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(ACCOUNT_STORAGE_KEY);
    setToken(null);
    setAccount(null);
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    fetchMeApi(token)
      .then((freshAccount) => {
        if (isCancelled) return;
        setAccount(freshAccount);
        localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(freshAccount));
      })
      .catch(() => {
        if (isCancelled) return;
        logout();
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [token, logout]);

  const login = useCallback(async (payload: LoginRequest) => {
    const result = await loginApi(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, result.accessToken);
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(result.account));
    setToken(result.accessToken);
    setAccount(result.account);
    return result.account;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        account,
        token,
        isAuthenticated: Boolean(token && account),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
