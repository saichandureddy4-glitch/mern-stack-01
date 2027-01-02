import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { demoApi, demoOnly, endDemo, getDemoMember, startDemo } from '../api/demo';
import { decodeJwtPayload } from '../utils/format';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const demo = getDemoMember();
    if (demo || demoOnly) {
      setUser(demo);
      setLoading(false);
      return;
    }
    const token = localStorage.getItem('expenselens_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('expenselens_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  // Auto sign-out the moment the real session token expires
  useEffect(() => {
    if (!user || user.isDemo) return undefined;
    const payload = decodeJwtPayload(localStorage.getItem('expenselens_token'));
    if (!payload?.exp) return undefined;
    const remaining = payload.exp * 1000 - Date.now();
    if (remaining <= 0) {
      localStorage.removeItem('expenselens_token');
      setUser(null);
      return undefined;
    }
    const timer = setTimeout(
      () => {
        localStorage.removeItem('expenselens_token');
        setUser(null);
      },
      Math.min(remaining, 2147483647)
    );
    return () => clearTimeout(timer);
  }, [user]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    if (data.isDemo) {
      localStorage.removeItem('expenselens_token');
      const member = startDemo(credentials.email.trim().toLowerCase());
      setUser(member);
      return member;
    }
    localStorage.setItem('expenselens_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('expenselens_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const openDemo = () => {
    setUser(startDemo());
  };

  const logout = async () => {
    if (user?.isDemo) {
      endDemo();
      setUser(null);
      return;
    }
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('expenselens_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        api: user?.isDemo ? demoApi : api,
        openDemo,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
