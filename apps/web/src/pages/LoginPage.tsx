import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/context';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError } from '../lib/api';

type Mode = 'login' | 'register';

const FIELD_LABEL_CLASS = 'text-xs font-medium text-foreground/80';

export function LoginPage() {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        加载中…
      </div>
    );
  }

  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'register') await register(name, email, password);
      else await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '操作失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-hero p-12 lg:flex">
        <div className="absolute -top-24 -left-16 size-72 rounded-full bg-gradient-brand opacity-20 blur-3xl" />
        <div className="absolute -right-10 bottom-24 size-64 rounded-full bg-gradient-warm opacity-30 blur-3xl" />

        <BrandLogo size="md" className="relative z-10" />

        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1 text-xs font-medium text-primary shadow-xs">
            <Sparkles className="size-3.5" />
            面向中国大学生的 AI 职业成长平台
          </span>
          <h1 className="mt-5 text-4xl leading-snug font-bold tracking-tight text-foreground">
            去更大的世界
            <br />
            发光吧
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">Make Your Next Move Matter.</p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            从一份更好的简历开始：粘贴 JD、AI 分析匹配度、逐条改写、一键应用到简历，导出 A4
            PDF。
          </p>
          <ul className="mt-8 space-y-2.5 text-sm text-foreground/80">
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              左侧表单编辑，右侧 A4 实时预览
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#9ADFD1]" />
              匹配度评分 + 关键词缺口提示
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#FFB29C]" />
              本地 ATS 检查，中文校招简历规范
            </li>
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <img src="/icon.png" alt="" aria-hidden="true" className="size-14 rounded-[28%] object-contain" />
          <p className="text-xs text-muted-foreground">数据保存在你自己的服务端文件里</p>
        </div>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <BrandLogo size="md" />
          </div>

          <Tabs
            value={mode}
            onValueChange={(value) => setMode(value as Mode)}
            className="mb-6 w-full"
          >
            <TabsList className="w-full">
              <TabsTrigger value="login" className="flex-1">
                登录
              </TabsTrigger>
              <TabsTrigger value="register" className="flex-1">
                注册
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {mode === 'login' ? '欢迎回来' : '创建账号'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === 'login'
              ? '使用邮箱和密码登录 ResumePilot'
              : '注册后即可创建简历、做 ATS 检查和 AI 优化'}
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {mode === 'register' ? (
              <div className="space-y-1.5">
                <Label htmlFor="name" className={FIELD_LABEL_CLASS}>
                  昵称
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="张同学"
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="email" className={FIELD_LABEL_CLASS}>
                邮箱
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className={FIELD_LABEL_CLASS}>
                密码
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="至少 6 位"
              />
              {mode === 'register' ? (
                <span className="text-[11px] text-muted-foreground">
                  密码会用 scrypt 加盐哈希后存储
                </span>
              ) : null}
            </div>

            <Button type="submit" className="h-10 w-full" disabled={submitting}>
              {submitting ? '处理中…' : mode === 'login' ? '登录' : '注册并开始'}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            第一个账号会自动写入本地数据文件，无需额外配置数据库
          </p>
        </div>
      </main>
    </div>
  );
}
