import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  ExternalLink,
  GraduationCap,
  Loader2,
  MapPin,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CompanyMark } from '@/components/CompanyMark';
import { OpportunityDialog } from '@/components/OpportunityDialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import {
  EXTERNAL_PLATFORMS,
  OPPORTUNITIES as FALLBACK_OPPORTUNITIES,
  OPPORTUNITY_CATEGORY_ORDER,
  buildPlatformKeyword,
  type Opportunity,
  type OpportunityCategory,
} from '@/lib/opportunities';

const FAVORITES_KEY = 'resumepilot.favorites';

function readFavorites(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]') as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function filterByQuery(list: Opportunity[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((item) =>
    [item.company, item.title, item.city, item.degree, item.category, item.summary, ...item.tags]
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

function formatFetchedTime(iso?: string) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function InternshipsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const jobParam = searchParams.get('job');
  const [category, setCategory] = useState<'全部' | OpportunityCategory>('全部');
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  const [items, setItems] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<{ live: boolean; fetchedAt?: string; notice?: string }>({
    live: false,
  });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    setCategory('全部');
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .listOpportunities(query)
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setMeta({ live: result.live, fetchedAt: result.fetchedAt, notice: result.notice });
      })
      .catch(() => {
        if (cancelled) return;
        setItems(filterByQuery(FALLBACK_OPPORTUNITIES, query));
        setMeta({
          live: false,
          notice: '实时岗位源暂时不可用（请确认后端已启动并能访问外网），当前展示示例岗位数据。',
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, reloadTick]);

  const selectedJob = useMemo(
    () => items.find((item) => item.id === jobParam) ?? null,
    [items, jobParam],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<OpportunityCategory, number>();
    for (const item of items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return OPPORTUNITY_CATEGORY_ORDER.filter((name) => counts.has(name)).map((name) => ({
      name,
      count: counts.get(name) ?? 0,
    }));
  }, [items]);

  useEffect(() => {
    if (category !== '全部' && !categoryCounts.some((item) => item.name === category)) {
      setCategory('全部');
    }
  }, [category, categoryCounts]);

  const list = useMemo(() => {
    if (category === '全部') return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  const platformKeyword = buildPlatformKeyword(query);

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        /* 本地存储不可用时仅保留当前会话内的收藏 */
      }
      return next;
    });
  }

  function openJob(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set('job', id);
    setSearchParams(next);
  }

  function closeJob() {
    const next = new URLSearchParams(searchParams);
    next.delete('job');
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setCategory('全部');
    setSearchParams({});
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">实习机会</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading
              ? '正在获取最新实习岗位…'
              : query
                ? `搜索「${query}」找到 ${list.length} 个相关岗位。`
                : '按城市、学历和岗位方向，找到适合你的实习机会。'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-medium text-primary">
            {loading ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Briefcase className="size-3.5" aria-hidden="true" />
            )}
            {loading
              ? '正在获取实时岗位…'
              : meta.live
                ? `实时岗位 · ${formatFetchedTime(meta.fetchedAt)} 更新 · 共 ${list.length} 个`
                : `示例岗位数据 · 共 ${list.length} 个`}
          </span>
          <button
            type="button"
            onClick={() => setReloadTick((tick) => tick + 1)}
            disabled={loading}
            aria-label="刷新岗位"
            title="刷新岗位"
            className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
          >
            <RefreshCw className={cn('size-3.5', loading ? 'animate-spin' : '')} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {meta.live
          ? '岗位实时同步自国家大学生就业服务平台（24365），包含智联招聘、国聘、高校就业网等渠道发布的公开岗位；投递前请以原岗位详情页为准。'
          : '当前为示例岗位数据；真实岗位请使用下方官方平台入口或稍后重试刷新。'}
      </p>

      {meta.notice ? (
        <div className="mt-3 rounded-xl bg-brand-soft px-3 py-2 text-xs text-muted-foreground">
          {meta.notice}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">去官方平台搜索更多实时岗位：</span>
        {EXTERNAL_PLATFORMS.map((platform) => (
          <a
            key={platform.id}
            href={platform.buildUrl(platformKeyword)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            {platform.label}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="按岗位方向筛选">
        {[{ name: '全部' as const, count: items.length }, ...categoryCounts].map((item) => (
          <button
            key={item.name}
            type="button"
            aria-pressed={category === item.name}
            onClick={() => setCategory(item.name)}
            className={cn(
              'inline-flex min-h-9 items-center gap-1 rounded-full border px-3.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
              category === item.name
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-ink',
            )}
          >
            {item.name}
            <span
              className={cn(
                'text-[11px] tabular-nums',
                category === item.name ? 'text-primary-foreground/80' : 'text-muted-foreground/70',
              )}
            >
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {loading && list.length === 0 ? (
        <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          正在获取实时实习岗位，请稍候…
        </div>
      ) : list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <p className="text-sm font-medium text-ink">没有找到匹配的岗位</p>
          <p className="mt-1 text-xs text-muted-foreground">
            换个关键词或选择其他分类试试
          </p>
          <Button variant="outline" className="mt-4" onClick={clearFilters}>
            清空搜索与筛选
          </Button>
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {list.map((item) => {
            const favorite = favorites.includes(item.id);
            const selected = selectedJob?.id === item.id;
            return (
              <li
                key={item.id}
                className={cn(
                  'card-hover flex flex-col rounded-2xl border bg-card p-5 transition-shadow',
                  selected ? 'border-primary/50 ring-2 ring-primary/15' : 'border-border',
                )}
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
                    <CompanyMark
                      name={item.company}
                      color={item.color}
                      logoUrl={item.logoUrl}
                      className="size-7"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-ink">{item.title}</h2>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.company}
                          {item.source ? ` · ${item.source}` : ''}
                        </p>
                      </div>
                      {item.hot ? (
                        <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-primary">
                          热招
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {item.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="size-3.5" aria-hidden="true" />
                    {item.degree}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wallet className="size-3.5" aria-hidden="true" />
                    {item.salary}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant={favorite ? 'default' : 'outline'}
                      size="sm"
                      aria-pressed={favorite}
                      onClick={() => toggleFavorite(item.id)}
                    >
                      <Bookmark className={cn('size-3.5', favorite ? 'fill-current' : '')} aria-hidden="true" />
                      {favorite ? '已收藏' : '收藏'}
                    </Button>
                    <Button size="sm" onClick={() => openJob(item.id)}>
                      投递
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <OpportunityDialog
        opportunity={selectedJob}
        onClose={closeJob}
        onOptimize={() => {
          closeJob();
          navigate('/ai');
        }}
      />
    </AppShell>
  );
}
