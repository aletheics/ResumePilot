import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, FileText, LogOut, Mail, Settings2, User } from 'lucide-react';
import { useAuth } from '../auth/context';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import type { AiSettingsView } from '@/types/resume';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<AiSettingsView | null>(null);
  const [resumeCount, setResumeCount] = useState<number | null>(null);

  useEffect(() => {
    api
      .getAiSettings()
      .then((result) => setSettings(result.settings))
      .catch(() => undefined);
    api
      .listResumes()
      .then((result) => setResumeCount(result.items.length))
      .catch(() => undefined);
  }, []);

  const initial = (user?.name || user?.email || '同').slice(0, 1).toUpperCase();

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">个人中心</h1>
        <p className="mt-1 text-sm text-muted-foreground">管理账号信息与 AI 接口配置。</p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-5">
          <div className="flex items-center gap-4">
            <span className="flex size-16 items-center justify-center rounded-full bg-gradient-brand text-xl font-bold text-white">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold text-foreground">{user?.name || '同学'}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Mail className="size-3.5" />
                {user?.email}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-secondary/70 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <FileText className="size-3.5" />
                简历数量
              </dt>
              <dd className="mt-1 text-xl font-bold text-foreground">
                {resumeCount ?? '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-secondary/70 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Bot className="size-3.5" />
                AI 接口
              </dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {settings?.hasApiKey ? '已配置' : '未配置'}
              </dd>
            </div>
          </dl>

          <Button variant="outline" className="mt-6" onClick={logout}>
            <LogOut className="size-4" />
            退出登录
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Settings2 className="size-4 text-primary" />
            <h2 className="text-base font-semibold text-foreground">AI 接口配置</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            ResumePilot 支持任意 OpenAI 兼容接口（如 DeepSeek、通义千问、智谱 GLM 等）。API Key
            只保存在你自己的服务端，不会上传到其他位置；未配置时会使用本地规则给出分析结果。
          </p>

          <div className="mt-4 space-y-2 rounded-xl bg-brand-soft p-4 text-xs text-foreground">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Base URL</span>
              <span className="truncate font-mono">{settings?.baseUrl || '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">模型</span>
              <span className="truncate font-mono">{settings?.model || '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">API Key</span>
              <span className="font-mono">{settings?.hasApiKey ? settings.apiKeyPreview : '未配置'}</span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => navigate('/ai')}>
              <Bot className="size-4" />
              前往 AI 工具
            </Button>
            <Button variant="outline" onClick={() => navigate('/resumes')}>
              <User className="size-4" />
              简历管理
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
