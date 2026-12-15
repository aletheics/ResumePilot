import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark, Briefcase, GraduationCap, MapPin, Wallet } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CompanyMark } from '@/components/CompanyMark';
import { OpportunityDialog } from '@/components/OpportunityDialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { OPPORTUNITIES, OPPORTUNITY_CATEGORIES } from '@/lib/opportunities';

const FAVORITES_KEY = 'resumepilot.favorites';

function readFavorites(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]') as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function InternshipsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const jobParam = searchParams.get('job');
  const [category, setCategory] = useState<(typeof OPPORTUNITY_CATEGORIES)[number]>('全部');
  const [favorites, setFavorites] = useState<string[]>(readFavorites);

  useEffect(() => {
    setCategory('全部');
  }, [query]);

  const selectedJob = useMemo(
    () => OPPORTUNITIES.find((item) => item.id === jobParam) ?? null,
    [jobParam],
  );

  const list = useMemo(() => {
    const q = query.toLowerCase();
    return OPPORTUNITIES.filter((item) => {
      if (category !== '全部' && item.category !== category) return false;
      if (!q) return true;
      return [item.company, item.title, item.city, item.degree, item.category, item.summary, ...item.tags]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [category, query]);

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
            {query
              ? `搜索「${query}」找到 ${list.length} 个相关岗位。`
              : '按城市、学历和岗位方向，找到适合你的实习机会。'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-medium text-primary">
          <Briefcase className="size-3.5" aria-hidden="true" />
          示例岗位数据 · 共 {OPPORTUNITIES.length} 个
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="按岗位方向筛选">
        {OPPORTUNITY_CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
            className={cn(
              'min-h-9 rounded-full border px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
              category === item
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-ink',
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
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
                      initial={item.initial}
                      color={item.color}
                      logo={item.logo}
                      className="size-7"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-ink">{item.title}</h2>
                        <p className="text-xs text-muted-foreground">{item.company}</p>
                      </div>
                      {item.hot ? (
                        <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-primary">
                          热招
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{item.summary}</p>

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
