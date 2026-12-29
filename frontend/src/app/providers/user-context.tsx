import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchMeApi,
  loginApi,
  registerApi,
  updateProfileApi,
} from '../../features/auth/services/auth-api';
import type {
  AccountDto,
  LoginPayload,
  RegisterPayload,
} from '../../features/auth/types/auth.types';
import {
  getStoredToken,
  saveStoredToken,
  setUnauthorizedHandler,
  type ActiveUser,
} from '../../services/api/http-client';

function toActiveUser(dto: AccountDto): ActiveUser {
  return {
    id: dto.id,
    name: dto.name,
    phone: dto.phone,
    email: dto.email,
    role: dto.accountType,
    accountTypeLabel: dto.accountTypeLabel,
  };
}

interface UserContextValue {
  user: ActiveUser | null;
  authLoading: boolean;
  login: (payload: LoginPayload) => Promise<ActiveUser>;
  register: (payload: RegisterPayload) => Promise<ActiveUser>;
  updateProfile: (payload: { name: string; email?: string | null }) => Promise<ActiveUser>;
  logout: () => void;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  profileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ActiveUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const logout = useCallback(() => {
    saveStoredToken(null);
    setUser(null);
    setProfileModalOpen(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      saveStoredToken(null);
      setUser(null);
      setProfileModalOpen(false);
      setAuthModalMode('login');
      setAuthModalOpen(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }

    fetchMeApi()
      .then((dto) => setUser(toActiveUser(dto)))
      .catch(() => {
        saveStoredToken(null);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<ActiveUser> => {
    const res = await loginApi(payload);
    saveStoredToken(res.accessToken);
    const active = toActiveUser(res.user);
    setUser(active);
    return active;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<ActiveUser> => {
    const res = await registerApi(payload);
    saveStoredToken(res.accessToken);
    const active = toActiveUser(res.user);
    setUser(active);
    return active;
  }, []);

  const updateProfile = useCallback(
    async (payload: { name: string; email?: string | null }): Promise<ActiveUser> => {
      const dto = await updateProfileApi(payload);
      const active = toActiveUser(dto);
      setUser(active);
      return active;
    },
    [],
  );

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  return (
    <UserContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        updateProfile,
        logout,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        profileModalOpen,
        openProfileModal: () => setProfileModalOpen(true),
        closeProfileModal: () => setProfileModalOpen(false),
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useActiveUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useActiveUser must be used within UserProvider');
  }
  return ctx;
}
