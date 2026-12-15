import { useEffect, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useAuth } from '../auth/context';
import { AuthBackdrop } from '@/components/auth/AuthBackdrop';
import { AuthCheckbox, AuthField } from '@/components/auth/AuthField';
import { AuthHeroVisual } from '@/components/auth/AuthHeroVisual';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiError } from '../lib/api';
import { cn } from '@/lib/utils';

type Mode = 'login' | 'register';
type FieldName = 'name' | 'email' | 'password' | 'confirm' | 'agreement';
type FieldErrors = Partial<Record<FieldName, string>>;
type FormValues = {
  name: string;
  email: string;
  password: string;
  confirm: string;
  agreed: boolean;
};
type FormAlert =
  | {
      kind: 'summary';
      count: number;
      items: Array<{ id: string; label: string; message: string }>;
    }
  | { kind: 'server'; message: string; showLoginAction?: boolean };
type InfoDialogKind = 'forgot' | 'terms' | 'privacy';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const MODE_META: Record<
  Mode,
  {
    tab: string;
    path: string;
    title: string;
    heading: string;
    description: string;
    submit: string;
    submitting: string;
  }
> = {
  login: {
    tab: '登录',
    path: '/login',
    title: '登录 · ResumePilot',
    heading: '欢迎回来',
    description: '登录 ResumePilot，开启你的职业成长之旅',
    submit: '登录',
    submitting: '登录中…',
  },
  register: {
    tab: '注册',
    path: '/register',
    title: '注册 · ResumePilot',
    heading: '创建账号',
    description: '注册 ResumePilot，开启你的职业成长之旅',
    submit: '注册并开始',
    submitting: '正在创建账号…',
  },
};

const FIELD_META: Record<FieldName, { id: string; label: string }> = {
  name: { id: 'auth-name', label: '昵称' },
  email: { id: 'auth-email', label: '邮箱地址' },
  password: { id: 'auth-password', label: '密码' },
  confirm: { id: 'auth-confirm', label: '确认密码' },
  agreement: { id: 'auth-agreement', label: '协议勾选' },
};

const EYE_BUTTON_CLASS =
  'absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60';

function validateField(field: FieldName, mode: Mode, values: FormValues): string | undefined {
  switch (field) {
    case 'name':
      if (mode !== 'register') return undefined;
      if (!values.name.trim()) return '请输入昵称，方便在工作台称呼你';
      if (values.name.trim().length > 20) return '昵称请控制在 20 个字符以内';
      return undefined;
    case 'email': {
      const value = values.email.trim();
      if (!value) return '请输入邮箱地址';
      if (!EMAIL_PATTERN.test(value)) return '邮箱格式不正确，请检查是否包含 @ 和域名';
      return undefined;
    }
    case 'password':
      if (!values.password) return '请输入密码';
      if (mode === 'register' && values.password.length < 6) {
        return '密码至少 6 位，建议混合字母与数字';
      }
      return undefined;
    case 'confirm':
      if (mode !== 'register') return undefined;
      if (!values.confirm) return '请再次输入密码';
      if (values.confirm !== values.password) return '两次输入的密码不一致，请重新输入';
      return undefined;
    case 'agreement':
      if (mode !== 'register') return undefined;
      if (!values.agreed) return '请先阅读并同意用户协议与隐私政策';
      return undefined;
    default:
      return undefined;
  }
}

function getPasswordStrength(password: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!password) return { score: 0, label: '' };
  if (password.length < 6) return { score: 1, label: '弱' };
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const isLong = password.length >= 10;
  if ((hasLetter && hasDigit && (isLong || hasSymbol)) || (isLong && hasSymbol)) {
    return { score: 3, label: '强' };
  }
  return { score: 2, label: '中' };
}

function PasswordStrength({ password }: { password: string }) {
  const { score, label } = getPasswordStrength(password);
  const color = score === 1 ? 'text-destructive' : score === 2 ? 'text-warning' : 'text-success';
  const bar = score === 1 ? 'bg-destructive' : score === 2 ? 'bg-warning' : 'bg-success';

  return (
    <div className="flex items-center gap-2.5" aria-live="polite">
      <div className="flex flex-1 gap-1.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-200',
              step <= score ? bar : 'bg-foreground/10',
            )}
          />
        ))}
      </div>
      <span className={cn('shrink-0 text-[11px] font-medium', color)}>密码强度：{label}</span>
    </div>
  );
}

function SocialButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-12 items-center justify-center rounded-full border border-white bg-card shadow-soft transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-card focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-dash focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function AuthAlert({
  alert,
  onFocusField,
  onQuickLogin,
}: {
  alert: FormAlert;
  onFocusField: (id: string) => void;
  onQuickLogin: () => void;
}) {
  if (alert.kind === 'summary') {
    return (
      <div
        role="alert"
        className="rounded-[14px] border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs leading-relaxed text-destructive"
      >
        <p className="flex items-center gap-1.5 text-[13px] font-medium">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          请检查以下 {alert.count} 项内容
        </p>
        <ul className="mt-2 space-y-1.5">
          {alert.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onFocusField(item.id)}
                className="rounded text-left underline decoration-destructive/40 underline-offset-2 transition-colors hover:decoration-destructive focus-visible:ring-2 focus-visible:ring-destructive/40 focus-visible:outline-none"
              >
                {item.label}：{item.message}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[14px] border border-destructive/20 bg-destructive/5 px-4 py-3 text-[13px] leading-relaxed text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p>{alert.message}</p>
        {alert.showLoginAction ? (
          <button
            type="button"
            onClick={onQuickLogin}
            className="mt-1.5 inline-flex items-center gap-1 rounded font-medium underline underline-offset-4 transition-colors hover:text-destructive/80 focus-visible:ring-2 focus-visible:ring-destructive/40 focus-visible:outline-none"
          >
            直接登录
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function AuthInfoDialog({
  dialog,
  onClose,
  onGoRegister,
}: {
  dialog: InfoDialogKind | null;
  onClose: () => void;
  onGoRegister: () => void;
}) {
  let content: ReactNode = null;

  if (dialog === 'forgot') {
    content = (
      <>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-ink">忘记密码怎么办？</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            当前版本未接入邮件验证码服务，暂时无法自动重置密码。
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2.5 text-[13px] leading-relaxed text-foreground/80">
          <p>· 还记得密码：关闭窗口后重新输入即可。</p>
          <p>· 想换个邮箱：用新邮箱注册一个账号，两份账号的数据相互独立。</p>
          <p>· 想保留原简历：请联系部署者协助重置本地账号密码。</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            继续登录
          </Button>
          <Button onClick={onGoRegister}>去注册新账号</Button>
        </DialogFooter>
      </>
    );
  } else if (dialog === 'terms') {
    content = (
      <>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-ink">用户协议</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            使用 ResumePilot 前，请了解以下约定。
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[46vh] space-y-3 overflow-y-auto pr-1 text-[13px] leading-relaxed text-foreground/80">
          <section>
            <h3 className="font-medium text-ink">1. 服务内容</h3>
            <p className="mt-1">
              ResumePilot 提供简历编辑、ATS 检查、岗位匹配和 AI
              优化建议，帮助你更高效地准备校招与实习申请。
            </p>
          </section>
          <section>
            <h3 className="font-medium text-ink">2. 使用规范</h3>
            <p className="mt-1">
              请填写真实、合法的个人信息与经历，不要上传侵犯他人权益或违反法律法规的内容。AI
              生成的建议仅供参考，投递前请核对事实。
            </p>
          </section>
          <section>
            <h3 className="font-medium text-ink">3. 数据责任</h3>
            <p className="mt-1">
              账号和简历数据保存在部署者管理的本地数据文件中。请妥善保管账号密码，并在公共设备上及时退出登录。
            </p>
          </section>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>我知道了</Button>
        </DialogFooter>
      </>
    );
  } else if (dialog === 'privacy') {
    content = (
      <>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-ink">隐私政策</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            我们只使用为你提供简历服务所必需的数据。
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[46vh] space-y-3 overflow-y-auto pr-1 text-[13px] leading-relaxed text-foreground/80">
          <section>
            <h3 className="font-medium text-ink">1. 我们保存什么</h3>
            <p className="mt-1">
              昵称、邮箱、加盐哈希后的密码、你填写的简历内容，以及你主动配置的 AI 接口地址与模型名称。
            </p>
          </section>
          <section>
            <h3 className="font-medium text-ink">2. 我们如何使用</h3>
            <p className="mt-1">
              这些数据仅用于登录鉴权、展示与编辑你的简历、进行本地 ATS 检查和保存你的设置，不会用于其他用途。
            </p>
          </section>
          <section>
            <h3 className="font-medium text-ink">3. 第三方与浏览器存储</h3>
            <p className="mt-1">
              当你主动发起 AI 分析时，简历文本与岗位 JD 会发送给你配置的 AI
              接口；浏览器会保存登录令牌、岗位收藏和成长记录。你可以随时退出登录或清除浏览器数据。
            </p>
          </section>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>我知道了</Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <Dialog
      open={dialog !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">{content}</DialogContent>
    </Dialog>
  );
}

function AuthLoading() {
  return (
    <div
      className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-auth-canvas"
      aria-busy="true"
    >
      <AuthBackdrop />
      <div className="relative z-10 flex flex-col items-center gap-3">
        <BrandLogo size="lg" mark="ribbon" />
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          正在恢复登录状态…
        </span>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { user, loading, login, register, guestLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const pathMode: Mode = location.pathname === '/register' ? 'register' : 'login';
  const state = location.state as { from?: string } | null;
  const destination =
    state?.from && state.from !== '/login' && state.from !== '/register' ? state.from : '/';

  const [mode, setMode] = useState<Mode>(pathMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [remember, setRemember] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formAlert, setFormAlert] = useState<FormAlert | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [guestBusy, setGuestBusy] = useState(false);
  const [infoDialog, setInfoDialog] = useState<InfoDialogKind | null>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);

  // 路由 /login ↔ /register 变化时同步模式，并清空敏感字段与旧错误
  useEffect(() => {
    setMode(pathMode);
    setPassword('');
    setConfirm('');
    setShowPassword(false);
    setShowConfirm(false);
    setErrors({});
    setFormAlert(null);
  }, [pathMode]);

  useEffect(() => {
    const previous = document.title;
    document.title = MODE_META[mode].title;
    return () => {
      document.title = previous;
    };
  }, [mode]);

  // 切换模式或关闭弹窗后，把焦点交给目标输入框
  useEffect(() => {
    if (!focusTarget) return;
    const element = document.getElementById(focusTarget);
    if (element instanceof HTMLInputElement) element.focus();
    setFocusTarget(null);
  }, [focusTarget, mode]);

  if (loading) return <AuthLoading />;
  if (user) return <Navigate to={destination} replace />;

  const meta = MODE_META[mode];
  const isRegister = mode === 'register';

  function getValues(): FormValues {
    return { name, email, password, confirm, agreed };
  }

  function focusField(id: string) {
    document.getElementById(id)?.focus();
  }

  function switchMode(next: Mode, options?: { focusFirst?: boolean }) {
    if (next === mode || submitting) return;
    setMode(next);
    setPassword('');
    setConfirm('');
    setShowPassword(false);
    setShowConfirm(false);
    setErrors({});
    setFormAlert(null);
    const nextMeta = MODE_META[next];
    if (location.pathname !== nextMeta.path) {
      navigate(nextMeta.path, { replace: true, state: location.state });
    }
    if (options?.focusFirst) {
      setFocusTarget(next === 'register' ? FIELD_META.name.id : FIELD_META.email.id);
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') {
      return;
    }
    event.preventDefault();
    const next: Mode =
      key === 'Home' || (key === 'ArrowLeft' && mode === 'register')
        ? 'login'
        : key === 'End' || (key === 'ArrowRight' && mode === 'login')
          ? 'register'
          : mode;
    if (next !== mode) {
      switchMode(next);
      window.setTimeout(() => document.getElementById(`auth-tab-${next}`)?.focus(), 0);
    }
  }

  function updateField(field: 'name' | 'email' | 'password' | 'confirm', value: string) {
    const values: FormValues = { ...getValues(), [field]: value };
    if (field === 'name') setName(value);
    else if (field === 'email') setEmail(value);
    else if (field === 'password') setPassword(value);
    else setConfirm(value);

    setFormAlert(null);
    setErrors((prev) => {
      if (!prev[field] && !(field === 'password' && prev.confirm)) return prev;
      const next = { ...prev };
      if (next[field]) {
        if (value) {
          const message = validateField(field, mode, values);
          if (message) next[field] = message;
          else delete next[field];
        } else {
          delete next[field];
        }
      }
      if (field === 'password' && next.confirm && values.confirm) {
        const message = validateField('confirm', mode, values);
        if (message) next.confirm = message;
        else delete next.confirm;
      }
      return next;
    });
  }

  function handleBlur(field: 'name' | 'email' | 'password' | 'confirm') {
    const values = getValues();
    if (!values[field]) return;
    const message = validateField(field, mode, values);
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  }

  function handleAgreementChange(checked: boolean) {
    setAgreed(checked);
    setFormAlert(null);
    setErrors((prev) => {
      if (!prev.agreement) return prev;
      const next = { ...prev };
      delete next.agreement;
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const values = getValues();
    const fieldOrder: FieldName[] = isRegister
      ? ['name', 'email', 'password', 'confirm', 'agreement']
      : ['email', 'password'];
    const nextErrors: FieldErrors = {};
    for (const field of fieldOrder) {
      const message = validateField(field, mode, values);
      if (message) nextErrors[field] = message;
    }
    const invalidFields = fieldOrder.filter((field) => nextErrors[field]);

    if (invalidFields.length > 0) {
      setErrors(nextErrors);
      if (invalidFields.length > 1) {
        setFormAlert({
          kind: 'summary',
          count: invalidFields.length,
          items: invalidFields.map((field) => ({
            id: FIELD_META[field].id,
            label: FIELD_META[field].label,
            message: nextErrors[field] ?? '',
          })),
        });
      } else {
        setFormAlert(null);
      }
      focusField(FIELD_META[invalidFields[0]].id);
      return;
    }

    setErrors({});
    setFormAlert(null);
    setSubmitting(true);

    const finalEmail = values.email.trim();
    const finalName = values.name.trim();

    try {
      if (isRegister) await register(finalName, finalEmail, values.password);
      else await login(finalEmail, values.password, remember);
      navigate(destination, { replace: true });
    } catch (err: unknown) {
      const status = err instanceof ApiError ? err.status : -1;
      const message =
        err instanceof ApiError
          ? err.message
          : isRegister
            ? '注册失败，请稍后重试'
            : '登录失败，请稍后重试';

      if (isRegister && (status === 409 || message.includes('已注册'))) {
        setErrors({ email: '该邮箱已被注册' });
        setFormAlert({
          kind: 'server',
          message: '这个邮箱已经注册过了，可以直接登录，或换一个邮箱注册。',
          showLoginAction: true,
        });
        setFocusTarget(FIELD_META.email.id);
      } else {
        setFormAlert({ kind: 'server', message });
        if (status === 401) setFocusTarget(FIELD_META.password.id);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuestLogin() {
    if (submitting || guestBusy) return;
    setGuestBusy(true);
    setFormAlert(null);
    try {
      const { resumeId } = await guestLogin();
      navigate(`/resumes/${resumeId}/edit`, { replace: true });
    } catch (err: unknown) {
      setFormAlert({
        kind: 'server',
        message: err instanceof ApiError ? err.message : '游客模式启动失败，请稍后重试',
      });
    } finally {
      setGuestBusy(false);
    }
  }

  function quickLoginWithEmail() {
    switchMode('login');
    setFocusTarget(FIELD_META.password.id);
  }

  // 弹窗有关闭动画，等它卸载后再把焦点交给输入框，避免被 Radix 的焦点还原覆盖
  function focusLater(id: string) {
    window.setTimeout(() => {
      const element = document.getElementById(id);
      if (element instanceof HTMLInputElement) element.focus();
    }, 240);
  }

  function goRegisterFromDialog() {
    setInfoDialog(null);
    switchMode('register');
    focusLater(FIELD_META.name.id);
  }

  const passwordHelper = isRegister ? (
    password ? (
      <PasswordStrength password={password} />
    ) : (
      '至少 6 位，建议混合字母与数字'
    )
  ) : undefined;

  const passwordToggle = (
    show: boolean,
    onToggle: () => void,
    labelHidden: string,
    labelShown: string,
  ) => (
    <button
      type="button"
      onClick={onToggle}
      aria-label={show ? labelShown : labelHidden}
      aria-pressed={show}
      disabled={submitting}
      className={EYE_BUTTON_CLASS}
    >
      {show ? (
        <Eye className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <EyeOff className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
      )}
    </button>
  );

  return (
    <div className="relative flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-auth-canvas text-ink">
      <AuthBackdrop />

      <header className="relative z-20 flex w-full shrink-0 items-center justify-between px-5 pt-6 pb-2 sm:px-8 lg:px-[clamp(32px,5vw,78px)] lg:pt-8 lg:pb-4">
        <BrandLogo size="lg" mark="ribbon" />
        <p className="hidden items-center gap-3 text-[13px] tracking-[0.02em] text-auth-ink md:flex">
          去更大的世界发光吧
          <span className="h-px w-9 bg-auth-ink/30" aria-hidden="true" />
        </p>
      </header>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1536px] flex-1 flex-col items-center justify-center gap-6 px-5 pb-6 sm:px-8 lg:flex-row lg:items-center lg:gap-6 lg:px-[clamp(32px,5vw,78px)] lg:py-6 lg:pr-[clamp(40px,8.2vw,128px)]">
        <section
          className="relative hidden min-h-0 min-w-0 flex-1 items-center justify-center lg:flex xl:justify-start xl:pl-8"
          aria-label="ResumePilot 品牌主视觉"
        >
          <AuthHeroVisual />
        </section>

        <section
          className="relative flex min-h-0 w-full max-w-[480px] shrink-0 flex-col xl:max-w-[540px]"
          aria-labelledby="auth-heading"
        >
          <div className="auth-card max-h-full overflow-y-auto scrollbar-none rounded-[26px] p-5 sm:p-6 xl:p-7">
            {/* 登录 / 注册切换 */}
            <div
              role="tablist"
              aria-label="登录或注册"
              className="relative grid h-[50px] grid-cols-2 rounded-[18px] bg-brand-light/70 p-1.5"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%_-_6px)] rounded-[14px] bg-card shadow-soft transition-transform duration-200 ease-out',
                  isRegister && 'translate-x-full',
                )}
              >
                <span className="absolute bottom-0 left-1/2 h-[2px] w-14 -translate-x-1/2 rounded-full bg-primary" />
              </span>
              {(['login', 'register'] as const).map((item) => (
                <button
                  key={item}
                  id={`auth-tab-${item}`}
                  type="button"
                  role="tab"
                  aria-selected={mode === item}
                  aria-controls="auth-panel"
                  tabIndex={mode === item ? 0 : -1}
                  disabled={submitting}
                  onClick={() => switchMode(item)}
                  onKeyDown={handleTabKeyDown}
                  className={cn(
                    'relative z-10 flex h-full items-center justify-center rounded-[14px] text-[15px] transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none disabled:cursor-not-allowed',
                    mode === item
                      ? 'font-semibold text-primary'
                      : 'font-medium text-muted-foreground hover:text-foreground',
                  )}
                >
                  {MODE_META[item].tab}
                </button>
              ))}
            </div>

            <div id="auth-panel" role="tabpanel" aria-labelledby={`auth-tab-${mode}`} className="mt-5">
              <h2
                id="auth-heading"
                className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-ink"
              >
                {meta.heading}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {meta.description}
              </p>

              <form
                className="mt-5 space-y-3"
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
                aria-busy={submitting}
              >
                {formAlert ? (
                  <AuthAlert
                    alert={formAlert}
                    onFocusField={focusField}
                    onQuickLogin={quickLoginWithEmail}
                  />
                ) : null}

                {!isRegister ? (
                  <div key="login-fields" className="space-y-3">
                    <AuthField
                      id="auth-email"
                      name="email"
                      label="邮箱地址"
                      type="email"
                      value={email}
                      onChange={(value) => updateField('email', value)}
                      onBlur={() => handleBlur('email')}
                      placeholder="请输入邮箱地址"
                      icon={Mail}
                      error={errors.email}
                      autoComplete="email"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      disabled={submitting}
                    />
                    <AuthField
                      id="auth-password"
                      name="password"
                      label="密码"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(value) => updateField('password', value)}
                      onBlur={() => handleBlur('password')}
                      placeholder="请输入密码"
                      icon={Lock}
                      error={errors.password}
                      autoComplete="current-password"
                      disabled={submitting}
                      trailing={passwordToggle(
                        showPassword,
                        () => setShowPassword((prev) => !prev),
                        '显示密码',
                        '隐藏密码',
                      )}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <AuthCheckbox
                        id="auth-remember"
                        checked={remember}
                        onChange={setRemember}
                        disabled={submitting}
                      >
                        记住登录状态
                      </AuthCheckbox>
                      <button
                        type="button"
                        onClick={() => setInfoDialog('forgot')}
                        className="rounded-md text-[13px] font-medium text-primary transition-colors hover:text-brand-hover focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                      >
                        忘记密码？
                      </button>
                    </div>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-[50px] w-full rounded-[14px] bg-gradient-cta text-[15px] font-medium shadow-cta transition-[filter] hover:brightness-[1.04] disabled:opacity-80"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : null}
                      {submitting ? meta.submitting : meta.submit}
                    </Button>
                  </div>
                ) : (
                  <div key="register-fields" className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <AuthField
                        id="auth-name"
                        name="name"
                        label="昵称"
                        value={name}
                        onChange={(value) => updateField('name', value)}
                        onBlur={() => handleBlur('name')}
                        placeholder="例如：张同学"
                        icon={User}
                        error={errors.name}
                        autoComplete="nickname"
                        maxLength={20}
                        disabled={submitting}
                      />
                      <AuthField
                        id="auth-email"
                        name="email"
                        label="邮箱地址"
                        type="email"
                        value={email}
                        onChange={(value) => updateField('email', value)}
                        onBlur={() => handleBlur('email')}
                        placeholder="请输入邮箱地址"
                        icon={Mail}
                        error={errors.email}
                        autoComplete="email"
                        inputMode="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        disabled={submitting}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <AuthField
                        id="auth-password"
                        name="password"
                        label="密码"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(value) => updateField('password', value)}
                        onBlur={() => handleBlur('password')}
                        placeholder="至少 6 位密码"
                        icon={Lock}
                        error={errors.password}
                        helper={passwordHelper}
                        autoComplete="new-password"
                        disabled={submitting}
                        trailing={passwordToggle(
                          showPassword,
                          () => setShowPassword((prev) => !prev),
                          '显示密码',
                          '隐藏密码',
                        )}
                      />
                      <AuthField
                        id="auth-confirm"
                        name="confirm"
                        label="确认密码"
                        type={showConfirm ? 'text' : 'password'}
                        value={confirm}
                        onChange={(value) => updateField('confirm', value)}
                        onBlur={() => handleBlur('confirm')}
                        placeholder="请再次输入密码"
                        icon={Lock}
                        error={errors.confirm}
                        autoComplete="new-password"
                        disabled={submitting}
                        trailing={passwordToggle(
                          showConfirm,
                          () => setShowConfirm((prev) => !prev),
                          '显示确认密码',
                          '隐藏确认密码',
                        )}
                      />
                    </div>
                    <AuthCheckbox
                      id="auth-agreement"
                      checked={agreed}
                      onChange={handleAgreementChange}
                      disabled={submitting}
                      error={errors.agreement}
                      afterLabel={
                        <span className="-ml-1 inline-flex flex-wrap items-center gap-x-0.5 text-[13px]">
                          <button
                            type="button"
                            onClick={() => setInfoDialog('terms')}
                            className="rounded font-medium text-primary transition-colors hover:text-brand-hover focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                          >
                            《用户协议》
                          </button>
                          <span className="text-foreground/70">与</span>
                          <button
                            type="button"
                            onClick={() => setInfoDialog('privacy')}
                            className="rounded font-medium text-primary transition-colors hover:text-brand-hover focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
                          >
                            《隐私政策》
                          </button>
                        </span>
                      }
                    >
                      我已阅读并同意
                    </AuthCheckbox>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-[50px] w-full rounded-[14px] bg-gradient-cta text-[15px] font-medium shadow-cta transition-[filter] hover:brightness-[1.04] disabled:opacity-80"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : null}
                      {submitting ? meta.submitting : meta.submit}
                    </Button>
                  </div>
                )}
              </form>

              <div className="mt-5 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-foreground/10" aria-hidden="true" />
                <span className="whitespace-nowrap">或免注册直接体验</span>
                <span className="h-px flex-1 bg-foreground/10" aria-hidden="true" />
              </div>

              <div className="mt-4 flex flex-col items-center gap-2">
                <SocialButton
                  label={guestBusy ? '正在进入游客模式…' : '游客体验（免注册，直接上手）'}
                  onClick={() => {
                    if (!submitting && !guestBusy) void handleGuestLogin();
                  }}
                  disabled={submitting || guestBusy}
                >
                  {guestBusy ? (
                    <Loader2 className="size-[22px] animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-[22px] text-primary" strokeWidth={1.8} aria-hidden="true" />
                  )}
                </SocialButton>
                <div className="text-center">
                  <p className="text-[13px] font-medium text-foreground">
                    {guestBusy ? '正在进入游客模式…' : '游客体验'}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    免注册，自动生成一份示例简历，直接体验 AI 优化、ATS 检查、模板与导出等功能
                  </p>
                </div>
              </div>

              <p className="mt-5 text-center text-[13px] text-muted-foreground">
                {isRegister ? '已有账号？' : '还没有账号？'}
                <button
                  type="button"
                  onClick={() =>
                    switchMode(isRegister ? 'login' : 'register', { focusFirst: true })
                  }
                  disabled={submitting}
                  className="ml-1.5 rounded font-medium text-primary transition-colors hover:text-brand-hover focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none disabled:opacity-60"
                >
                  {isRegister ? '直接登录' : '立即注册'}
                </button>
              </p>
            </div>
          </div>
        </section>
      </main>

      <AuthInfoDialog
        dialog={infoDialog}
        onClose={() => setInfoDialog(null)}
        onGoRegister={goRegisterFromDialog}
      />
    </div>
  );
}
