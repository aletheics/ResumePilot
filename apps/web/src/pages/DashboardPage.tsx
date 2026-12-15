import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  FileText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/context';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '../lib/api';
import { resumeCompletion } from '../lib/completeness';
import { OPPORTUNITIES } from '../lib/opportunities';
import { formatDateTime } from '../lib/resume';
import type { ResumeSummary } from '../types/resume';

function ProgressRing({ value }: { value: number }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, value)) / 100);
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 88 88" className="size-24 -rotate-90">
        <circle cx="44" cy="44" r={radius} fill="none" strokeWidth="8" className="stroke-secondary" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xl font-bold text-foreground">{value}%</span>
      </div>
    </div>
  );
}

const GROWTH_BARS = [32, 46, 40, 58, 68, 80, 92];

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [completion, setCompletion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .listResumes()
      .then(async (result) => {
        if (cancelled) return;
        setResumes(result.items);
        const latest = result.items[0];
        if (latest) {
          try {
            const detail = await api.getResume(latest.id);
            if (!cancelled) setCompletion(resumeCompletion(detail.resume.data));
          } catch {
            /* 完成度只是展示数据，读取失败时忽略 */
          }
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(err instanceof ApiError ? err.message : '加载简历数据失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const latest = resumes[0];

  async function handleCreate() {
    setCreating(true);
    try {
      const result = await api.createResume({ title: '我的简历' });
      navigate(`/resumes/${result.resume.id}/edit`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '创建简历失败');
    } finally {
      setCreating(false);
    }
  }

  function goImprove() {
    if (latest) navigate(`/resumes/${latest.id}/edit`);
    else void handleCreate();
  }

  const firstName = user?.name?.trim() || '同学';
  const hotOpportunities = OPPORTUNITIES.filter((item) => item.hot).slice(0, 3);

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-[24px] border border-border bg-gradient-hero px-6 py-8 lg:px-10 lg:py-10">
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1 text-xs font-medium text-primary shadow-xs">
                <Sparkles className="size-3.5" />
                面向中国大学生的 AI 职业成长平台
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground lg:text-4xl">
                你好，{firstName}，开启职业新旅程
              </h1>
              <p className="mt-2 text-sm text-muted-foreground lg:text-base">
                用更好的简历，遇见更大的世界。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={() => void handleCreate()} disabled={creating} className="h-10 px-5">
                  {creating ? '创建中…' : '开始制作简历'}
                  <ArrowRight className="size-4" />
                </Button>
                <Button variant="outline" className="h-10 px-5" onClick={() => navigate('/resumes')}>
                  查看我的简历
                </Button>
              </div>
            </div>

            <div className="relative hidden shrink-0 lg:block">
              <div className="absolute -inset-6 rounded-full bg-gradient-brand opacity-20 blur-2xl" />
              <img
                src="/icon.png"
                alt=""
                aria-hidden="true"
                className="relative size-44 rotate-[-8deg] rounded-[28%] object-contain drop-shadow-xl"
              />
            </div>
          </div>
        </section>

        {/* Stat cards */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="card-hover flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
            {loading ? (
              <Skeleton className="size-24 rounded-full" />
            ) : (
              <ProgressRing value={completion} />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">简历管理</h2>
              <p className="mt-1 text-xs text-muted-foreground">简历完成度</p>
              <button
                type="button"
                onClick={goImprove}
                className="mt-3 inline-flex items-center gap-0.5 text-sm font-medium text-primary hover:text-brand-hover"
              >
                继续完善
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="card-hover flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-light text-primary">
              <Sparkles className="size-7" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">AI 优化建议</h2>
              <p className="mt-1 text-xs text-muted-foreground">提升简历竞争力</p>
              <button
                type="button"
                onClick={() => navigate(latest ? `/resumes/${latest.id}/ai` : '/ai')}
                className="mt-3 inline-flex items-center gap-0.5 text-sm font-medium text-primary hover:text-brand-hover"
              >
                立即查看
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="card-hover flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-mint-light text-[#3AA894]">
              <Briefcase className="size-7" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">实习准备</h2>
              <p className="mt-1 text-xs text-muted-foreground">开启你的实习之旅</p>
              <button
                type="button"
                onClick={() => navigate('/internships')}
                className="mt-3 inline-flex items-center gap-0.5 text-sm font-medium text-primary hover:text-brand-hover"
              >
                去看看
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Bottom row */}
        <section className="grid gap-4 lg:grid-cols-12">
          {/* Career growth */}
          <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">职业成长</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-light px-2 py-0.5 text-xs font-medium text-[#2E9A86]">
                <TrendingUp className="size-3.5" />
                {completion > 0 ? `+${Math.max(8, Math.round(completion / 3))}%` : '+0%'}
              </span>
            </div>
            <div className="mt-5 flex h-28 items-end gap-2">
              {GROWTH_BARS.map((height, index) => (
                <div
                  key={index}
                  className="flex-1 rounded-t-lg transition-all"
                  style={{
                    height: `${completion > 0 ? height : Math.min(height, 34)}%`,
                    background:
                      index === GROWTH_BARS.length - 1
                        ? 'linear-gradient(180deg, #6254F5 0%, #9690FF 100%)'
                        : 'linear-gradient(180deg, #D9D4FF 0%, #EEECFF 100%)',
                  }}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {completion > 0 ? '比上个月更进一步' : '完善简历后，这里会显示你的成长曲线'}
            </p>
          </div>

          {/* Hot opportunities */}
          <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">热门机会</h2>
              <button
                type="button"
                onClick={() => navigate('/internships')}
                className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-primary"
              >
                更多
                <ChevronRight className="size-3.5" />
              </button>
            </div>
            <ul className="mt-4 space-y-3">
              {hotOpportunities.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => navigate('/internships')}
                    className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-secondary"
                  >
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: item.color }}
                    >
                      {item.initial}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {item.company} · {item.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.city} · {item.degree}
                      </span>
                    </span>
                    {item.hot ? (
                      <span className="rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-primary">
                        热招
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Slogan card */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-warm p-6 lg:col-span-4">
            <div className="absolute -right-8 -bottom-8 size-40 rounded-full bg-sky/40 blur-xl" />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div>
                <p className="text-2xl leading-snug font-bold text-foreground">
                  去更大的世界
                  <br />
                  发光吧
                </p>
                <p className="mt-2 text-xs text-foreground/60">Make Your Next Move Matter.</p>
              </div>
              <div className="mt-6 flex items-end justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-card/70 px-3 py-1 text-xs font-medium text-foreground/80">
                  <FileText className="size-3.5" />
                  {resumes.length} 份简历
                </span>
                <img
                  src="/icon.png"
                  alt=""
                  aria-hidden="true"
                  className="size-20 rotate-6 rounded-[28%] object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Recent resumes */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">最近使用的简历</h2>
            <button
              type="button"
              onClick={() => navigate('/resumes')}
              className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-primary"
            >
              全部简历
              <ChevronRight className="size-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-28 rounded-xl" />
              ))}
            </div>
          ) : resumes.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-background/60 px-6 py-8 text-center">
              <p className="text-sm font-medium text-foreground">还没有简历</p>
              <p className="mt-1 text-xs text-muted-foreground">
                新建一份简历，开始 AI 优化与 ATS 检查
              </p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {resumes.slice(0, 3).map((item) => (
                <li
                  key={item.id}
                  className="card-hover rounded-xl border border-border bg-card p-4"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/resumes/${item.id}/edit`)}
                    className="w-full text-left"
                  >
                    <p className="truncate text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {item.targetJob ? `目标岗位：${item.targetJob}` : '未填写目标岗位'}
                    </p>
                    <p className="mt-3 text-[11px] text-muted-foreground/80">
                      更新于 {formatDateTime(item.updatedAt)}
                    </p>
                  </button>
                  <div className="mt-3 flex gap-2 border-t border-border pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/resumes/${item.id}/ai`)}
                    >
                      AI 优化
                    </Button>
                    <Button size="sm" onClick={() => navigate(`/resumes/${item.id}/edit`)}>
                      编辑
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
