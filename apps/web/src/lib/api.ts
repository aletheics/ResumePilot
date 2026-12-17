import type {
  AiSettingsView,
  AnalyzeResult,
  ApplicationItem,
  ApplicationStage,
  AssistantMode,
  AssistantResult,
  ParsedTemplateFile,
  CoverLetterDraftResult,
  CoverLetterItem,
  PublicUser,
  Resume,
  ResumeData,
  ResumeSummary,
  SharedResume,
  TemplateId,
} from '../types/resume';
import type { OpportunityListResult } from './opportunities';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const TOKEN_KEY = 'resumepilot.token';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * 保存登录令牌。
 * remember 为 true 时写入 localStorage（关闭浏览器后仍保持登录），
 * 为 false 时写入 sessionStorage（关闭当前标签页后失效）。
 */
export function setToken(token: string | null, remember = true): void {
  try {
    if (!token) {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      return;
    }
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    /* 浏览器禁用本地存储时忽略，仅影响登录状态持久化 */
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError('无法连接后端服务，请确认 server 已启动（端口 4000）', 0);
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? ((await response.json().catch(() => ({}))) as Record<string, unknown>)
    : {};
  if (!response.ok) {
    const message =
      typeof payload.error === 'string'
        ? payload.error
        : response.status >= 500
          ? '请求失败：后端服务可能未启动，请在项目根目录运行 pnpm dev（或 pnpm dev:server，端口 4000）'
          : '请求失败，请稍后重试';
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  login: (input: { email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  me: () => request<{ user: PublicUser }>('/auth/me'),

  guestLogin: () =>
    request<{ token: string; user: PublicUser; resumeId: string }>('/auth/guest', {
      method: 'POST',
    }),

  updateProfile: (input: { name?: string; email?: string; avatar?: string }) =>
    request<{ user: PublicUser }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  listResumes: () => request<{ items: ResumeSummary[] }>('/resumes'),

  createResume: (input: { title?: string; targetJob?: string; template?: TemplateId; accent?: string; data?: ResumeData }) =>
    request<{ resume: Resume }>('/resumes', { method: 'POST', body: JSON.stringify(input) }),

  getResume: (id: string) => request<{ resume: Resume }>(`/resumes/${id}`),

  getSharedResume: (token: string) =>
    request<{ resume: SharedResume }>(`/share/${token}`),

  updateResume: (
    id: string,
    input: { title?: string; targetJob?: string; template?: TemplateId; accent?: string; data?: ResumeData },
  ) =>
    request<{ resume: Resume }>(`/resumes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  duplicateResume: (id: string) =>
    request<{ resume: Resume }>(`/resumes/${id}/duplicate`, { method: 'POST' }),

  deleteResume: (id: string) => request<void>(`/resumes/${id}`, { method: 'DELETE' }),

  listTrash: () => request<{ items: ResumeSummary[] }>('/resumes/trash'),

  restoreResume: (id: string) =>
    request<{ resume: Resume }>(`/resumes/${id}/restore`, { method: 'POST' }),

  purgeResume: (id: string) => request<void>(`/resumes/${id}/purge`, { method: 'DELETE' }),

  enableShare: (id: string) =>
    request<{ shareToken: string }>(`/resumes/${id}/share`, { method: 'POST' }),

  disableShare: (id: string) => request<void>(`/resumes/${id}/share`, { method: 'DELETE' }),

  listApplications: () => request<{ items: ApplicationItem[] }>('/applications'),

  createApplication: (input: {
    company: string;
    role: string;
    city?: string;
    salary?: string;
    stage?: ApplicationStage;
    appliedAt?: string;
    deadline?: string;
    jd?: string;
    resumeId?: string;
    notes?: string;
  }) => request<{ application: ApplicationItem }>('/applications', { method: 'POST', body: JSON.stringify(input) }),

  updateApplication: (
    id: string,
    input: {
      company?: string;
      role?: string;
      city?: string;
      salary?: string;
      stage?: ApplicationStage;
      appliedAt?: string;
      deadline?: string;
      jd?: string;
      resumeId?: string;
      notes?: string;
    },
  ) =>
    request<{ application: ApplicationItem }>(`/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  deleteApplication: (id: string) => request<void>(`/applications/${id}`, { method: 'DELETE' }),

  assistant: (input: {
    resume: ResumeData;
    instruction: string;
    targetJob?: string;
    mode?: AssistantMode;
    templateText?: string;
    templateImage?: string;
    answers?: string;
  }) => request<AssistantResult>('/ai/assistant', { method: 'POST', body: JSON.stringify(input) }),

  parseTemplateFile: (input: { fileName: string; mimeType: string; dataBase64: string }) =>
    request<ParsedTemplateFile>('/ai/template-parse', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  listLetters: () => request<{ items: CoverLetterItem[] }>('/letters'),

  createLetter: (input: { title?: string; company?: string; role?: string; content?: string }) =>
    request<{ letter: CoverLetterItem }>('/letters', { method: 'POST', body: JSON.stringify(input) }),

  updateLetter: (
    id: string,
    input: { title?: string; company?: string; role?: string; content?: string },
  ) =>
    request<{ letter: CoverLetterItem }>(`/letters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  deleteLetter: (id: string) => request<void>(`/letters/${id}`, { method: 'DELETE' }),

  draftCoverLetter: (input: { resume: ResumeData; company: string; role: string; jd?: string }) =>
    request<CoverLetterDraftResult>('/ai/cover-letter', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getAiSettings: () => request<{ settings: AiSettingsView }>('/settings/ai'),

  saveAiSettings: (input: { baseUrl: string; model: string; apiKey?: string }) =>
    request<{ settings: AiSettingsView }>('/settings/ai', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  fetchAiModels: (input: { baseUrl?: string; apiKey?: string }) =>
    request<{ models: string[] }>('/settings/ai/models', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  testAiConnection: (input: { baseUrl?: string; model?: string; apiKey?: string }) =>
    request<{ ok: boolean; reply: string }>('/settings/ai/test', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  analyze: (input: { resume: ResumeData; jd: string }) =>
    request<AnalyzeResult>('/ai/analyze', { method: 'POST', body: JSON.stringify(input) }),

  listOpportunities: (q?: string) =>
    request<OpportunityListResult>(
      `/opportunities${q && q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
    ),
};
