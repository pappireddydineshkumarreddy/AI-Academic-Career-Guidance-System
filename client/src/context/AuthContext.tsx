import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, getStoredToken, setStoredToken } from '../api/http';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string, portal: 'student' | 'admin', remember_me: boolean) => Promise<User>;
  register: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    grade_level: string;
    stream: string;
  }) => Promise<User>;
  loginDemo: (portal?: 'student' | 'admin') => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { user: me } = await authApi.me();
      setUser(me);
    } catch {
      setStoredToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (
    identifier: string,
    password: string,
    portal: 'student' | 'admin',
    remember_me: boolean
  ) => {
    const data = await authApi.login({ identifier, password, portal, remember_me });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    grade_level: string;
    stream: string;
  }) => {
    const data = await authApi.register(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const loginDemo = async (portal: 'student' | 'admin' = 'student') => {
    const data = await authApi.demo(portal);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    const existingToken = getStoredToken();
    if (existingToken) {
      authApi.logout().catch(() => {
        // Best-effort server revocation even if token is already expired or network is offline
      });
    }
    setStoredToken('');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
