import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  Briefcase,
  CalendarClock,
  Clock,
  FileCheck,
  FilePlus2,
  FileText,
  ListChecks,
  Send,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { checkResume } from '@/lib/ats';
import { resumeCompletion } from '@/lib/completeness';
import { cn } from '@/lib/utils';
import type { ApplicationItem } from '@/types/resume';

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
const REFRESH_MS = 60 * 1000;

const TONE_CLASS: Record<NoticeTone, string> = {
  primary: 'bg-brand-light text-primary',
  mint: 'bg-mint-light text-success',
  peach: 'bg-peach-light text-coral',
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

function formatRelative(iso: string): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return '最近';
  const diff = Date.now() - time;
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} 小时前`;
  if (diff < 30 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / (24 * 60 * 60 * 1000))} 天前`;
  return new Date(time).toLocaleDateString('zh-CN');
}

function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 只剩几天截止（只考虑今天到未来 7 天内） */
function daysUntilDeadline(deadline: string): number | null {
  const trimmed = deadline.trim();
  if (!trimmed) return null;
  const target = new Date(trimmed);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const days = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  return days >= 0 && days <= 7 ? days : null;
}

function appLabel(item: ApplicationItem) {
  return [item.company || '未命名公司', item.role].filter(Boolean).join(' · ');
}

function buildApplicationNotices(apps: ApplicationItem[]): Notice[] {
  const notices: Notice[] = [];
  const active = apps.filter((item) => item.stage !== 'closed');

  if (apps.length === 0) {
    notices.push({
      id: 'applications-empty',
      title: '还没有投递记录',
      description: '把感兴趣的岗位加入投递进度，跟进笔试、面试与 Offer',
      icon: Send,
      tone: 'primary',
      to: '/applications',
    });
    return notices;
  }

  // 即将截止（优先提醒）
  const upcoming = active
    .map((item) => ({ item, days: daysUntilDeadline(item.deadline) }))
    .filter((row): row is { item: ApplicationItem; days: number } => row.days !== null)
    .sort((a, b) => a.days - b.days);
  if (upcoming.length > 0) {
    const desc = upcoming
      .slice(0, 2)
      .map(({ item, days }) => `${appLabel(item)}：${days === 0 ? '今天' : `${days} 天后`}截止`)
      .join('；');
    notices.push({
      id: `apps-deadline-${upcoming.map(({ item }) => item.id).join(',')}`,
      title:
        upcoming[0]!.days === 0
          ? `「${upcoming[0]!.item.company || '岗位'}」今天截止`
          : `有 ${upcoming.length} 个岗位即将截止`,
      description: upcoming.length > 2 ? `${desc} 等` : desc,
      icon: Clock,
      tone: 'peach',
      to: '/applications',
    });
  }

  const offers = apps.filter((item) => item.stage === 'offer');
  if (offers.length > 0) {
    notices.push({
      id: `apps-offer-${offers.map((item) => item.id).join(',')}`,
      title: `已收到 ${offers.length} 个 Offer`,
      description: `${offers
        .slice(0, 2)
        .map(appLabel)
        .join('；')}${offers.length > 2 ? ' 等' : ''}，记得对比岗位与薪资`,
      icon: Award,
      tone: 'mint',
      to: '/applications',
    });
  }

  const interviews = active.filter((item) => item.stage === 'interview');
  if (interviews.length > 0) {
    notices.push({
      id: `apps-interview-${interviews.map((item) => item.id).join(',')}`,
      title: `${interviews.length} 个岗位正在面试中`,
      description: `${interviews
        .slice(0, 2)
        .map(appLabel)
        .join('；')}${interviews.length > 2 ? ' 等' : ''}，提前准备好项目复盘`,
      icon: CalendarClock,
      tone: 'peach',
      to: '/applications',
    });
  }

  const screening = active.filter((item) => item.stage === 'screening');
  if (screening.length > 0) {
    notices.push({
      id: `apps-screening-${screening.map((item) => item.id).join(',')}`,
      title: `${screening.length} 个投递正在笔试 / 筛选`,
      description: `${screening
        .slice(0, 2)
        .map(appLabel)
        .join('；')}${screening.length > 2 ? ' 等' : ''}，留意笔试通知`,
      icon: ListChecks,
      tone: 'primary',
      to: '/applications',
    });
  }

  const wishlist = active.filter((item) => item.stage === 'wishlist');
  if (wishlist.length > 0) {
    notices.push({
      id: `apps-wishlist-${wishlist.map((item) => item.id).join(',')}`,
      title: `${wishlist.length} 个想投岗位还未投递`,
      description: `${wishlist
        .slice(0, 2)
        .map(appLabel)
        .join('；')}${wishlist.length > 2 ? ' 等' : ''}，准备好简历就投递吧`,
      icon: Send,
      tone: 'primary',
      to: '/applications',
    });
  }

  const applied = active.filter((item) => item.stage === 'applied');
  if (applied.length > 0 && interviews.length === 0 && screening.length === 0) {
    notices.push({
      id: `apps-applied-${applied.map((item) => item.id).join(',')}`,
      title: `已投递 ${applied.length} 个岗位，等待筛选`,
      description: `${applied
        .slice(0, 2)
        .map(appLabel)
        .join('；')}${applied.length > 2 ? ' 等' : ''}`,
      icon: Send,
      tone: 'primary',
      to: '/applications',
    });
  }

  return notices;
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
  const requestIdRef = useRef(0);

  const loadNotices = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const [resumesResult, settingsResult, appsResult, opportunitiesResult] =
      await Promise.allSettled([
        api.listResumes(),
        api.getAiSettings(),
        api.listApplications(),
        api.listOpportunities(),
      ]);
    if (requestId !== requestIdRef.current) return;

    const next: Notice[] = [];
    let latestId: string | null = null;

    // 投递 / 机会进度
    if (appsResult.status === 'fulfilled') {
      next.push(...buildApplicationNotices(appsResult.value.items));
    }

    // 简历进度
    if (resumesResult.status === 'fulfilled') {
      const items = resumesResult.value.items;
      const latest = items[0];
      latestId = latest?.id ?? null;
      if (!latest) {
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
          const detail = await api.getResume(latest.id);
          if (requestId !== requestIdRef.current) return;
          const data = detail.resume.data;
          const completion = resumeCompletion(data);
          const report = checkResume(data);
          const errorCount = report.counts.error ?? 0;

          if (errorCount > 0) {
            next.push({
              id: `ats-${latest.id}-${errorCount}-${latest.updatedAt}`,
              title: `简历有 ${errorCount} 处需要修正`,
              description: `《${latest.title}》存在信息缺失或格式问题，到「检查」里逐条修复`,
              icon: ListChecks,
              tone: 'peach',
              to: `/resumes/${latest.id}/edit`,
            });
          }
          if (completion < 80) {
            next.push({
              id: `completion-${latest.id}-${Math.floor(completion / 10)}`,
              title: `简历完成度 ${completion}%`,
              description: `《${latest.title}》补齐经历、技能和求职意向，让简历更有竞争力`,
              icon: FileText,
              tone: 'primary',
              to: `/resumes/${latest.id}/edit`,
            });
          } else if (errorCount === 0) {
            const updated = items[0]?.updatedAt ?? new Date().toISOString();
            next.push({
              id: `resume-good-${latest.id}-${Math.floor(completion / 10)}-${updated.slice(0, 10)}`,
              title: `简历《${latest.title}》完成度 ${completion}%`,
              description: `最近更新于 ${formatRelative(updated)}，状态良好，可以放心投递`,
              icon: FileCheck,
              tone: 'mint',
              to: `/resumes/${latest.id}/edit`,
            });
          }
        } catch {
          /* 完成度读取失败时忽略这条提醒 */
        }
      }
    }

    if (
      settingsResult.status === 'fulfilled' &&
      !settingsResult.value.settings.hasApiKey &&
      !settingsResult.value.settings.shared.enabled
    ) {
      next.push({
        id: 'ai-setup',
        title: 'AI 接口尚未配置',
        description: '配置模型后可逐条改写建议，当前使用本地规则兜底',
        icon: Sparkles,
        tone: 'peach',
        to: latestId ? `/resumes/${latestId}/ai` : '/ai',
      });
    }

    // 实习机会实时数据
    if (opportunitiesResult.status === 'fulfilled') {
      const { items, fetchedAt, live } = opportunitiesResult.value;
      if (items.length > 0) {
        const companies = Array.from(new Set(items.map((item) => item.company).filter(Boolean)));
        const topCompanies = companies.slice(0, 3);
        const count = items.length;
        next.push({
          id: `hot-jobs-${live ? 'live' : 'fallback'}-${topCompanies[0] ?? 'latest'}-${count}`,
          title: live ? `${count} 个实习岗位实时更新` : `${count} 个实习岗位推荐`,
          description: `${topCompanies.join('、')}${companies.length > 3 ? ' 等' : ''} · ${formatClock(fetchedAt)} 更新`,
          icon: Briefcase,
          tone: 'mint',
          to: '/internships',
        });
      } else {
        next.push({
          id: 'hot-jobs-empty',
          title: '实习机会',
          description: '去实习机会页按城市、方向筛选最新岗位',
          icon: Briefcase,
          tone: 'mint',
          to: '/internships',
        });
      }
    } else {
      next.push({
        id: 'hot-jobs-fallback',
        title: '实习机会',
        description: '实时岗位暂时不可用，点击前往实习机会页重试',
        icon: Briefcase,
        tone: 'mint',
        to: '/internships',
      });
    }

    setNotices(next.slice(0, 6));
    setLoaded(true);
  }, []);

  // 进入新页面时刷新一次
  useEffect(() => {
    void loadNotices();
  }, [loadNotices, location.pathname]);

  // 定时刷新 + 回到前台时刷新，保证通知内容跟随简历与机会进度变化
  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void loadNotices();
    };
    const timer = window.setInterval(refreshIfVisible, REFRESH_MS);
    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [loadNotices]);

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
    void loadNotices();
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
