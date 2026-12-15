import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError } from '../lib/api';

type Mode = 'login' | 'register';

const FIELD_LABEL_CLASS = 'text-xs font-medium text-muted-foreground';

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
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-foreground/15 text-xs font-bold">
            RP
          </span>
          <span className="text-sm font-semibold tracking-wide">ResumePilot</span>
        </div>
        <div>
          <h1 className="text-3xl leading-snug font-semibold">
            让每一份简历
            <br />
            都对齐目标岗位
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/70">
            为中国大学生求职场景打造：粘贴 JD、AI 分析匹配度、逐条改写、一键应用到简历，导出 A4
            PDF。
          </p>
          <ul className="mt-8 space-y-2 text-sm text-primary-foreground/80">
            <li>· 左侧表单编辑，右侧 A4 实时预览</li>
            <li>· 匹配度评分 + 关键词缺口提示</li>
            <li>· 多版本简历管理，一岗一版</li>
          </ul>
        </div>
        <p className="text-xs text-primary-foreground/50">数据保存在你自己的服务端 JSON 文件里</p>
      </aside>

      <main className="flex items-center justify-center bg-muted/30 px-6 py-12">
        <div className="w-full max-w-sm">
          <Tabs
            value={mode}
            onValueChange={(value) => setMode(value as Mode)}
            className="mb-6 w-full"
          >
            <TabsList className="w-full">
              <TabsTrigger value="login">登录</TabsTrigger>
              <TabsTrigger value="register">注册</TabsTrigger>
            </TabsList>
          </Tabs>

          <h2 className="text-xl font-semibold text-foreground">
            {mode === 'login' ? '欢迎回来' : '创建账号'}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {mode === 'login'
              ? '使用邮箱和密码登录 ResumePilot'
              : '本地账号密码即可，后续可换成 Supabase'}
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

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? '处理中…' : mode === 'login' ? '登录' : '注册并开始'}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            第一个账号会自动写入本地 db.json，无需额外配置数据库
          </p>
        </div>
      </main>
    </div>
  );
}
