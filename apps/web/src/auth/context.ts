import { createContext, useContext } from 'react';
import type { PublicUser } from '../types/resume';

export interface AuthState {
  user: PublicUser | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (input: { name?: string; email?: string; avatar?: string }) => Promise<void>;
  /** 游客模式：免注册直接登录并附带一份示例简历，返回示例简历 id */
  guestLogin: () => Promise<{ resumeId: string }>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth 必须在 AuthProvider 内部使用');
  return context;
}
