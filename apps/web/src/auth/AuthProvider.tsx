import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../lib/api';
import type { PublicUser } from '../types/resume';
import { AuthContext, type AuthState } from './context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const result = await api.me();
        if (!cancelled) setUser(result.user);
      } catch {
        setToken(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, remember = true) => {
    const result = await api.login({ email, password });
    setToken(result.token, remember);
    setUser(result.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await api.register({ name, email, password });
    setToken(result.token);
    setUser(result.user);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const guestLogin = useCallback(async () => {
    const result = await api.guestLogin();
    // 游客登录态放 sessionStorage：关闭标签页即退出，避免残留在公用电脑上
    setToken(result.token, false);
    setUser(result.user);
    return { resumeId: result.resumeId };
  }, []);

  const updateProfile = useCallback(
    async (input: { name?: string; email?: string; avatar?: string }) => {
      const result = await api.updateProfile(input);
      setUser(result.user);
    },
    [],
  );

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, register, logout, updateProfile, guestLogin }),
    [user, loading, login, register, logout, updateProfile, guestLogin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
