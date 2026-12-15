import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ClipboardList,
  FileText,
  Home,
  LogOut,
  Mail,
  Menu,
  Search,
  Sparkles,
  Target,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/context';
import { cn } from '@/lib/utils';
import { useTheme } from '@/lib/theme';
import { BrandLogo } from './BrandLogo';
import { CommandPalette } from './CommandPalette';
import { NotificationMenu } from './NotificationMenu';
import { UserMenu } from './UserMenu';

const NAV_ITEMS = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/resumes', label: '简历管理', icon: FileText, end: false },
  { to: '/letters', label: '求职信', icon: Mail, end: false },
  { to: '/ai', label: 'AI 工具', icon: Sparkles, end: false },
  { to: '/applications', label: '投递管理', icon: ClipboardList, end: false },
  { to: '/internships', label: '实习机会', icon: Briefcase, end: false },
  { to: '/career', label: '职业规划', icon: Target, end: false },
  { to: '/trash', label: '回收站', icon: Trash2, end: false },
  { to: '/profile', label: '个人中心', icon: User, end: false },
] as const;

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50';

function SidebarDecoration() {
  return (
    <div
      className="sidebar-deco pointer-events-none absolute inset-x-0 bottom-0 h-[196px] overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 216 196"
        className="absolute bottom-0 left-0 h-full w-full"
        preserveAspectRatio="xMinYMax slice"
      >
        <defs>
          <linearGradient id="side-lavender" x1="24" y1="200" x2="128" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#B9EDE6" />
            <stop offset="1" stopColor="#D6F5F0" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="side-peach" x1="72" y1="80" x2="220" y2="176" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFC6B7" stopOpacity="0.8" />
            <stop offset="1" stopColor="#FFDCD3" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d="M-8 200C6 154 42 104 118 70C128 112 108 158 78 200H-8Z" fill="url(#side-lavender)" />
        <path d="M62 86C104 78 166 112 224 150V200H86C104 160 94 118 62 86Z" fill="url(#side-peach)" />
        <path d="M86 200C112 168 158 158 224 168V204H86Z" fill="#FFFFFF" fillOpacity="0.5" />
      </svg>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="mt-6 flex-1 space-y-1.5 px-3 lg:mt-7" aria-label="主导航">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex min-h-11 items-center gap-3 rounded-[14px] px-4 text-[14px] transition-colors',
                FOCUS_RING,
                isActive
                  ? 'bg-accent font-medium text-primary'
                  : 'text-foreground/70 hover:bg-secondary/80 hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <span
                    className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon
                  className={cn(
                    'size-[19px] shrink-0 transition-colors',
                    isActive ? 'text-primary' : 'text-foreground/55 group-hover:text-ink',
                  )}
                  strokeWidth={1.8}
                  fill="none"
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function ShellSearch({
  className,
  onSubmitted,
}: {
  className?: string;
  onSubmitted?: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentQuery =
    location.pathname === '/internships'
      ? (new URLSearchParams(location.search).get('q') ?? '')
      : '';
  const [query, setQuery] = useState(currentQuery);

  useEffect(() => {
    setQuery(currentQuery);
  }, [currentQuery]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    setQuery(value);
    navigate(value ? `/internships?q=${encodeURIComponent(value)}` : '/internships');
    onSubmitted?.();
  }

  function handleClear() {
    setQuery('');
    if (location.pathname === '/internships') navigate('/internships');
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-foreground/45"
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="搜索职位、行业或技能..."
        aria-label="搜索职位、行业或技能"
        enterKeyHint="search"
        className="h-9 w-full rounded-full border border-white bg-card/85 pr-8 pl-9 text-[13px] text-ink shadow-soft transition-colors placeholder:text-muted-foreground focus:border-primary/50 focus:bg-card focus:ring-2 focus:ring-primary/20 focus:outline-none"
      />
      {query ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="清空搜索内容"
          className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-foreground/45 transition-colors hover:bg-secondary hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </form>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const lockScroll = location.pathname === '/';
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const initial = (user?.name || user?.email || '同').trim().slice(0, 1).toUpperCase();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        window.setTimeout(() => menuButtonRef.current?.focus(), 0);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  function closeMobile(returnFocus = true) {
    setMobileOpen(false);
    if (returnFocus) {
      window.setTimeout(() => menuButtonRef.current?.focus(), 0);
    }
  }

  return (
    <>
      <div className="min-h-screen bg-shell bg-gradient-shell text-ink lg:flex lg:h-screen lg:items-center lg:justify-center lg:overflow-hidden lg:p-3 xl:p-4">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-xl focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:text-primary focus:shadow-panel"
        >
          跳到主要内容
        </a>

        <div className="relative mx-auto flex min-h-screen w-full max-w-[1520px] flex-col bg-dash bg-gradient-dashboard lg:h-full lg:min-h-0 lg:flex-row lg:overflow-hidden lg:rounded-[28px] lg:border lg:border-white/80 lg:shadow-shell">
          {/* 桌面侧边栏 */}
          <aside className="relative hidden w-[216px] shrink-0 flex-col overflow-hidden border-r border-border/70 bg-card lg:flex">
            <div className="flex items-center px-6 pt-7 pb-2">
              <NavLink
                to="/"
                aria-label="ResumePilot 首页"
                className={cn('rounded-xl', FOCUS_RING)}
              >
                <BrandLogo size="sm" />
              </NavLink>
            </div>
            <SidebarNav />
            <SidebarDecoration />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {/* 顶栏：搜索、通知、账号 */}
            <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-dash/90 px-4 backdrop-blur-md md:gap-3 md:px-6 lg:static lg:bg-transparent lg:px-8 lg:backdrop-blur-none">
              <button
                ref={menuButtonRef}
                type="button"
                aria-label="打开导航"
                onClick={() => setMobileOpen(true)}
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-full border border-white bg-card/80 text-foreground/70 transition-colors hover:text-primary lg:hidden',
                  FOCUS_RING,
                )}
              >
                <Menu className="size-[19px]" strokeWidth={1.8} />
              </button>

              <NavLink
                to="/"
                aria-label="ResumePilot 首页"
                className={cn('rounded-xl md:hidden', FOCUS_RING)}
              >
                <BrandLogo size="sm" />
              </NavLink>

              <div className="ml-auto flex items-center gap-1.5 md:gap-2">
                <ShellSearch className="hidden w-[280px] md:block xl:w-[326px]" />
                <NotificationMenu />
                <UserMenu theme={theme} onToggleTheme={toggleTheme} />
              </div>
            </header>

            <div
              ref={scrollRef}
              className={cn(
                'scrollbar-none min-h-0 flex-1 overflow-x-hidden',
                lockScroll ? 'lg:overflow-hidden' : 'lg:overflow-y-auto',
              )}
            >
              <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto flex w-full max-w-[1360px] flex-col px-4 py-4 focus:outline-none md:px-6 md:py-4 lg:min-h-full lg:px-8 lg:pt-2 lg:pb-4"
              >
                {children}
              </main>
            </div>
          </div>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

      {/* 移动端导航抽屉 */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => closeMobile()}
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="导航与搜索"
            tabIndex={-1}
            className="scrollbar-thin relative flex h-full w-[280px] max-w-[84vw] flex-col overflow-y-auto rounded-r-[24px] bg-card px-4 pt-5 pb-5 shadow-panel focus:outline-none"
          >
            <div className="flex items-center justify-between px-2">
              <NavLink
                to="/"
                onClick={() => setMobileOpen(false)}
                aria-label="ResumePilot 首页"
                className={cn('rounded-xl', FOCUS_RING)}
              >
                <BrandLogo size="sm" />
              </NavLink>
              <button
                type="button"
                aria-label="关闭导航"
                onClick={() => closeMobile()}
                className={cn(
                  'flex size-9 items-center justify-center rounded-full text-foreground/60 transition-colors hover:bg-secondary hover:text-ink',
                  FOCUS_RING,
                )}
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 px-2">
              <ShellSearch onSubmitted={() => setMobileOpen(false)} />
            </div>

            <SidebarNav onNavigate={() => setMobileOpen(false)} />

            <div className="mt-3 rounded-2xl border border-border bg-secondary/60 p-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-sm font-semibold text-white"
                  aria-hidden="true"
                >
                  {initial}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{user?.name || '同学'}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className={cn(
                  'mt-2 flex min-h-10 w-full items-center gap-2 rounded-xl px-2 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-destructive',
                  FOCUS_RING,
                )}
              >
                <LogOut className="size-4" strokeWidth={1.8} />
                退出登录
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
