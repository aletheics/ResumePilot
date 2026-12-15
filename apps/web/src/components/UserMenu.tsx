import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Keyboard, LogOut, Moon, Palette, Sun, User } from 'lucide-react';
import { useAuth } from '../auth/context';
import { ShortcutsDialog } from './ShortcutsDialog';
import type { Theme } from '@/lib/theme';
import { ThemePaletteDialog } from './ThemePaletteDialog';

export function UserMenu({
  theme,
  onToggleTheme,
}: {
  theme: Theme;
  onToggleTheme: () => void;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const initial = (user?.name || user?.email || '同').trim().slice(0, 1).toUpperCase();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleLogout() {
    setOpen(false);
    logout();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="打开账号菜单"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-gradient-brand text-[13px] font-semibold text-white ring-2 ring-white transition-shadow hover:shadow-cta focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-dash focus-visible:outline-none lg:size-9"
      >
        {user?.avatar ? (
          <img src={user.avatar} alt="" className="size-full object-cover" />
        ) : (
          initial
        )}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="账号菜单"
          className="absolute top-[calc(100%+8px)] right-0 z-50 w-60 rounded-2xl border border-border bg-card p-2 shadow-panel"
        >
          <div className="flex items-center gap-2.5 px-3 py-2">
            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-brand text-xs font-semibold text-white">
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="size-full object-cover" />
              ) : (
                initial
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user?.name || '同学'}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {user?.isGuest ? '游客体验模式 · 数据临时保存' : user?.email}
              </p>
            </div>
          </div>
          <div className="my-1 h-px bg-border" role="separator" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              navigate('/profile');
            }}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-foreground/80 transition-colors hover:bg-brand-soft hover:text-primary focus-visible:bg-brand-soft focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          >
            <User className="size-4" strokeWidth={1.8} />
            个人中心
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onToggleTheme();
            }}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-foreground/80 transition-colors hover:bg-brand-soft hover:text-primary focus-visible:bg-brand-soft focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" strokeWidth={1.8} />
            ) : (
              <Moon className="size-4" strokeWidth={1.8} />
            )}
            {theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setPaletteOpen(true);
            }}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-foreground/80 transition-colors hover:bg-brand-soft hover:text-primary focus-visible:bg-brand-soft focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          >
            <Palette className="size-4" strokeWidth={1.8} />
            主题配色
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setShortcutsOpen(true);
            }}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-foreground/80 transition-colors hover:bg-brand-soft hover:text-primary focus-visible:bg-brand-soft focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          >
            <Keyboard className="size-4" strokeWidth={1.8} />
            键盘快捷键
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-destructive transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-destructive/40 focus-visible:outline-none"
          >
            <LogOut className="size-4" strokeWidth={1.8} />
            退出登录
          </button>
        </div>
      ) : null}
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <ThemePaletteDialog open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
