import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Briefcase, MapPin, GraduationCap, Wallet } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { OPPORTUNITIES, OPPORTUNITY_CATEGORIES, type Opportunity } from '@/lib/opportunities';

const FAVORITES_KEY = 'resumepilot.favorites';

function readFavorites(): string[] {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}

export function InternshipsPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const [category, setCategory] = useState<(typeof OPPORTUNITY_CATEGORIES)[number]>('全部');
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  const [applying, setApplying] = useState<Opportunity | null>(null);

  const list = useMemo(() => {
    const q = query.toLowerCase();
    return OPPORTUNITIES.filter((item) => {
      if (category !== '全部' && item.category !== category) return false;
      if (!q) return true;
      return [item.company, item.title, item.city, item.category, ...item.tags]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [category, query]);

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">实习机会</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {query ? `搜索「${query}」的结果：` : '按城市、学历和岗位方向，找到适合你的实习机会。'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-medium text-primary">
          <Briefcase className="size-3.5" />
          示例岗位数据 · 共 {OPPORTUNITIES.length} 个
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {OPPORTUNITY_CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm transition-colors',
              category === item
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <p className="text-sm font-medium text-foreground">没有找到匹配的岗位</p>
          <p className="mt-1 text-xs text-muted-foreground">换个关键词或选择其他分类试试</p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {list.map((item) => {
            const favorite = favorites.includes(item.id);
            return (
              <li
                key={item.id}
                className="card-hover flex flex-col rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: item.color }}
                  >
                    {item.initial}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-foreground">
                          {item.title}
                        </h2>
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
                    <MapPin className="size-3.5" />
                    {item.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="size-3.5" />
                    {item.degree}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wallet className="size-3.5" />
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
                      onClick={() => toggleFavorite(item.id)}
                    >
                      <Bookmark className={cn('size-3.5', favorite ? 'fill-current' : '')} />
                      {favorite ? '已收藏' : '收藏'}
                    </Button>
                    <Button size="sm" onClick={() => setApplying(item)}>
                      投递
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={applying !== null} onOpenChange={(open) => !open && setApplying(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>求职小贴士</DialogTitle>
            <DialogDescription>
              {applying ? `${applying.company} · ${applying.title}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
            <p>· 投递前先针对该岗位的 JD 做一次 AI 优化，让简历关键词与岗位匹配。</p>
            <p>· 建议准备一份「一岗一版」的简历，并把最能体现成果的经历放在前面。</p>
            <p>· 本页岗位为演示数据，真实投递请前往企业官方招聘渠道或 BOSS 直聘 / 智联招聘。</p>
          </div>
          <DialogFooter>
            <Button onClick={() => setApplying(null)}>知道了</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
