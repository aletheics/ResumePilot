import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Briefcase, FilePlus2, FileText, Sparkles, type LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { resumeCompletion } from '@/lib/completeness';
import { cn } from '@/lib/utils';

type NoticeTone = 'primary' | 'mint' | 'peach';

type Notice = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: NoticeTone;
  to: string;
};

const SEEN_KEY = 'resumepilot.notifications.seen';

const TONE_CLASS: Record<NoticeTone, string> = {
  primary: 'bg-brand-light text-primary',
  mint: 'bg-mint-light text-success',
  peach: 'bg-peach-light text-coral',
};

const HOT_JOBS_NOTICE: Notice = {
  id: 'hot-jobs',
  title: '3 个热招实习机会',
  description: '腾讯、字节跳动、阿里巴巴正在热招',
  icon: Briefcase,
  tone: 'mint',
  to: '/internships',
};

function readSeen(): string {
  try {
    return localStorage.getItem(SEEN_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeSeen(value: string) {
  try {
    localStorage.setItem(SEEN_KEY, value);
  } catch {
    /* 预览环境可能禁用本地存储，本次会话内仍然生效 */
  }
}

export function NotificationMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [seen, setSeen] = useState<string>(readSeen);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadNotices() {
      const [resumesResult, settingsResult] = await Promise.allSettled([
        api.listResumes(),
        api.getAiSettings(),
      ]);
      if (cancelled) return;

      const next: Notice[] = [];
      let latestId: string | null = null;

      if (resumesResult.status === 'fulfilled') {
        latestId = resumesResult.value.items[0]?.id ?? null;
        if (!latestId) {
          next.push({
            id: 'first-resume',
            title: '创建第一份简历',
            description: '填好基本信息与经历，几分钟生成规范简历',
            icon: FilePlus2,
            tone: 'primary',
            to: '/resumes',
          });
        } else {
          try {
            const detail = await api.getResume(latestId);
            if (cancelled) return;
            const completion = resumeCompletion(detail.resume.data);
            if (completion < 80) {
              next.push({
                id: `completion-${latestId}-${Math.floor(completion / 10)}`,
                title: `简历完成度 ${completion}%`,
                description: '补齐经历、技能和求职意向，让简历更有竞争力',
                icon: FileText,
                tone: 'primary',
                to: `/resumes/${latestId}/edit`,
              });
            }
          } catch {
            /* 完成度读取失败时忽略这条提醒 */
          }
        }
      }

      if (settingsResult.status === 'fulfilled' && !settingsResult.value.settings.hasApiKey) {
        next.push({
          id: 'ai-setup',
          title: 'AI 接口尚未配置',
          description: '配置模型后可逐条改写建议，当前使用本地规则兜底',
          icon: Sparkles,
          tone: 'peach',
          to: latestId ? `/resumes/${latestId}/ai` : '/ai',
        });
      }

      next.push(HOT_JOBS_NOTICE);
      setNotices(next);
      setLoaded(true);
    }

    void loadNotices();
    return () => {
      cancelled = true;
    };
  }, []);

  const signature = useMemo(() => notices.map((item) => item.id).join('|'), [notices]);
  const hasUnread = loaded && signature.length > 0 && signature !== seen;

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

  function openPanel() {
    setOpen(true);
    if (signature && signature !== seen) {
      setSeen(signature);
      writeSeen(signature);
    }
  }

  function closePanel(returnFocus = false) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={hasUnread ? '通知，有未读提醒' : '通知'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? closePanel() : openPanel())}
        className="relative flex size-10 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-card hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none lg:size-9"
      >
        <Bell className="size-[19px]" strokeWidth={1.8} />
        {hasUnread ? (
          <span
            className="absolute top-2 right-2 size-1.5 rounded-full bg-primary ring-2 ring-dash"
            aria-hidden="true"
          />
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="通知"
          className="absolute top-[calc(100%+8px)] right-0 z-50 w-[min(336px,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-2 shadow-panel"
        >
          <div className="flex items-center justify-between px-3 pt-2 pb-1.5">
            <p className="text-sm font-semibold text-ink">通知</p>
            <span className="text-[11px] text-muted-foreground">来自简历与机会进度</span>
          </div>

          {!loaded ? (
            <div className="space-y-2 p-1" aria-label="正在加载通知">
              {[0, 1].map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-xl p-2">
                  <Skeleton className="size-9 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-2.5 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : notices.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">暂时没有新通知</p>
          ) : (
            <ul className="space-y-0.5">
              {notices.map((notice) => {
                const Icon = notice.icon;
                return (
                  <li key={notice.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(notice.to);
                      }}
                      className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-brand-soft focus-visible:bg-brand-soft focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                    >
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-xl',
                          TONE_CLASS[notice.tone],
                        )}
                        aria-hidden="true"
                      >
                        <Icon className="size-[18px]" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium text-ink">
                          {notice.title}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          {notice.description}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
