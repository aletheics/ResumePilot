import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Camera,
  CalendarDays,
  FileText,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Save,
  Settings2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/context';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, ApiError } from '@/lib/api';
import { compressAvatarFile } from '@/lib/photo';
import type { AiSettingsView } from '@/types/resume';

export function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<AiSettingsView | null>(null);
  const [resumeCount, setResumeCount] = useState<number | null>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
  }, [user?.name, user?.email]);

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

  const isGuest = Boolean(user?.isGuest);
  const initial = (user?.name || user?.email || '同').trim().slice(0, 1).toUpperCase();
  const avatar = user?.avatar ?? '';
  const joinedAt = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSavingAvatar(true);
    try {
      const dataUrl = await compressAvatarFile(file);
      await updateProfile({ avatar: dataUrl });
      toast.success('头像已更新');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '头像上传失败，请重试');
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setSavingAvatar(true);
    try {
      await updateProfile({ avatar: '' });
      toast.success('已移除头像');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '移除头像失败，请重试');
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName) {
      toast.error('昵称不能为空');
      return;
    }
    if (!isGuest && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      toast.error('邮箱格式不正确');
      return;
    }
    if (
      trimmedName === (user?.name ?? '') &&
      (isGuest || trimmedEmail === (user?.email ?? ''))
    ) {
      toast.info('资料没有改动');
      return;
    }
    setSavingProfile(true);
    try {
      // 游客账号不支持修改登录邮箱
      await updateProfile(isGuest ? { name: trimmedName } : { name: trimmedName, email: trimmedEmail });
      toast.success('个人资料已保存');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '保存失败，请重试');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    if (!currentPassword) {
      toast.error('请输入当前密码');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('新密码至少 6 位');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    setChangingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('密码已修改，下次登录请使用新密码');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '修改密码失败，请重试');
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">个人中心</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          管理头像、个人资料、登录密码与 AI 接口配置。
        </p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <span className="flex size-20 items-center justify-center overflow-hidden rounded-full bg-gradient-brand text-2xl font-bold text-white ring-2 ring-white">
                {avatar ? (
                  <img src={avatar} alt="用户头像" className="size-full object-cover" />
                ) : (
                  initial
                )}
              </span>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={savingAvatar}
                aria-label="更换头像"
                title="更换头像"
                className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-60"
              >
                {savingAvatar ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="size-3.5" aria-hidden="true" />
                )}
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => void handleAvatarChange(event)}
              />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-lg font-semibold text-foreground">
                {user?.name || '同学'}
                {isGuest ? (
                  <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-medium text-primary">
                    游客模式
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                <Mail className="size-3.5 shrink-0" />
                {user?.email}
              </p>
              {joinedAt ? (
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <CalendarDays className="size-3" />
                  {joinedAt} 加入
                </p>
              ) : null}
              {avatar ? (
                <button
                  type="button"
                  onClick={() => void handleRemoveAvatar()}
                  disabled={savingAvatar}
                  className="mt-1.5 text-[11px] text-muted-foreground underline-offset-2 hover:text-destructive hover:underline disabled:opacity-60"
                >
                  移除头像
                </button>
              ) : (
                <p className="mt-1.5 text-[11px] text-muted-foreground">支持 JPG / PNG / WebP，自动裁剪为方形</p>
              )}
            </div>
          </div>

          <form className="mt-6 space-y-3" onSubmit={(event) => void handleSaveProfile(event)}>
            <div>
              <label htmlFor="profile-name" className="text-xs font-medium text-muted-foreground">
                昵称
              </label>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="你的昵称"
                maxLength={30}
                className="mt-1"
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="text-xs font-medium text-muted-foreground">
                登录邮箱
              </label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                disabled={isGuest}
                className="mt-1 disabled:cursor-not-allowed disabled:opacity-60"
              />
              {isGuest ? (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  游客模式使用临时账号，注册正式账号后可设置登录邮箱
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={savingProfile} className="w-full sm:w-auto">
              {savingProfile ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              {savingProfile ? '保存中…' : '保存资料'}
            </Button>
          </form>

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
                {settings?.hasApiKey
                  ? '已配置'
                  : settings?.shared.enabled
                    ? '平台共享模型'
                    : '未配置'}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            {isGuest ? (
              <Button
                onClick={() => {
                  logout();
                  navigate('/register');
                }}
              >
                注册正式账号
              </Button>
            ) : null}
            <Button variant="outline" onClick={logout}>
              <LogOut className="size-4" />
              退出登录
            </Button>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              <h2 className="text-base font-semibold text-foreground">修改密码</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              修改后下次登录请使用新密码，当前登录状态不会失效。
            </p>
            {isGuest ? (
              <p className="mt-4 rounded-xl bg-brand-soft px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                当前为游客体验账号，无需设置密码；点击左侧「注册正式账号」后即可设置登录邮箱和密码，长期保存你的简历。
              </p>
            ) : (
            <form className="mt-4 space-y-3" onSubmit={(event) => void handleChangePassword(event)}>
              <div>
                <label htmlFor="current-password" className="text-xs font-medium text-muted-foreground">
                  当前密码
                </label>
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="输入当前密码"
                  className="mt-1"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-password" className="text-xs font-medium text-muted-foreground">
                    新密码
                  </label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="至少 6 位"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="confirm-password" className="text-xs font-medium text-muted-foreground">
                    确认新密码
                  </label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="再次输入新密码"
                    className="mt-1"
                  />
                </div>
              </div>
              <Button type="submit" variant="outline" disabled={changingPassword}>
                {changingPassword ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="size-4" aria-hidden="true" />
                )}
                {changingPassword ? '提交中…' : '修改密码'}
              </Button>
            </form>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-2">
              <Settings2 className="size-4 text-primary" />
              <h2 className="text-base font-semibold text-foreground">AI 接口配置</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              ResumePilot 支持任意 OpenAI 兼容接口（如 DeepSeek、通义千问、智谱 GLM 等）。API Key
              只保存在你自己的服务端，不会上传到其他位置；未配置时会使用本地规则给出分析结果。
            </p>

            {settings?.shared.enabled ? (
              <div className="mt-4 rounded-xl border border-primary/20 bg-brand-light px-4 py-3">
                <p className="text-xs font-semibold text-foreground">
                  {settings.hasApiKey
                    ? '你已配置自己的 API Key，AI 功能优先使用你的 Key'
                    : '平台共享模型已开启，无需填写 Key 即可使用 AI 功能'}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {settings.hasApiKey
                    ? `共享模型 ${settings.shared.model} 仍在，额度耗尽时会自动回落到它。`
                    : `当前共享模型：${settings.shared.model}，今日还剩 ${settings.shared.remaining} / ${settings.shared.limit} 次（每天 0 点恢复）。`}
                </p>
              </div>
            ) : null}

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
      </div>
    </AppShell>
  );
}
