import { useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  FileText,
  Home,
  LogOut,
  Menu,
  Search,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/context';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BrandLogo } from './BrandLogo';

const NAV_ITEMS = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/resumes', label: '简历管理', icon: FileText, end: false },
  { to: '/ai', label: 'AI 工具', icon: Sparkles, end: false },
  { to: '/internships', label: '实习机会', icon: Briefcase, end: false },
  { to: '/career', label: '职业规划', icon: Target, end: false },
  { to: '/profile', label: '个人中心', icon: User, end: false },
] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const initial = (user?.name || user?.email || '同').slice(0, 1).toUpperCase();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-2 py-1">
        <NavLink to="/" onClick={onNavigate} aria-label="ResumePilot 首页">
          <BrandLogo size="md" />
        </NavLink>
      </div>

      <nav className="mt-6 flex-1 space-y-1" aria-label="主导航">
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
                  'flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm transition-colors',
                  isActive
                    ? 'bg-accent font-medium text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('size-5', isActive ? 'text-primary' : '')} strokeWidth={1.8} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-4 rounded-2xl border border-border bg-secondary/60 p-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-sm font-semibold text-white">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {user?.name || '同学'}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full justify-start text-muted-foreground"
          onClick={logout}
        >
          <LogOut className="size-4" />
          退出登录
        </Button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const initial = (user?.name || user?.email || '同').slice(0, 1).toUpperCase();

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/internships?q=${encodeURIComponent(q)}` : '/internships');
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r border-border bg-card px-4 py-5 lg:flex">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-foreground/30"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[260px] bg-card px-4 py-5 shadow-xl">
            <button
              type="button"
              aria-label="关闭导航"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
            >
              <X className="size-4" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-[232px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur lg:px-8">
          <button
            type="button"
            aria-label="打开导航"
            onClick={() => setMobileOpen(true)}
            className="flex size-9 items-center justify-center rounded-[10px] border border-border bg-card text-muted-foreground lg:hidden"
          >
            <Menu className="size-4" />
          </button>

          <form onSubmit={handleSearch} className="relative min-w-0 flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索职位、行业或技能…"
              aria-label="搜索职位、行业或技能"
              className="h-10 w-full rounded-xl border border-border bg-card pr-3 pl-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-ring/20"
            />
          </form>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="通知"
              className="relative flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <Bell className="size-[18px]" strokeWidth={1.8} />
            </button>
            <NavLink
              to="/profile"
              aria-label="个人中心"
              className="flex size-9 items-center justify-center rounded-full bg-gradient-brand text-sm font-semibold text-white"
            >
              {initial}
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
