import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Loader2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../auth/context';
import { AppShell } from '@/components/AppShell';
import { CompanyMark } from '@/components/CompanyMark';
import { OpportunityDialog } from '@/components/OpportunityDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '../lib/api';
import { resumeCompletion } from '../lib/completeness';
import { OPPORTUNITIES, type Opportunity } from '../lib/opportunities';
import { cn } from '../lib/utils';
import type { ResumeSummary } from '../types/resume';

const HOT_OPPORTUNITIES = OPPORTUNITIES.filter((item) => item.hot).slice(0, 3);
const GROWTH_KEY_PREFIX = 'resumepilot.growth.';
const GROWTH_STORE_LIMIT = 30;

type GrowthSnapshot = { date: string; score: number };
type GrowthDay = { key: string; score: number | null; label: string };

const CARD_LINK_CLASS =
  'inline-flex min-h-9 items-center gap-0.5 rounded-lg text-[13px] font-medium text-primary transition-colors hover:text-brand-hover focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60';

function getDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function readGrowthSnapshots(userId: string): GrowthSnapshot[] {
  try {
    const raw = JSON.parse(localStorage.getItem(`${GROWTH_KEY_PREFIX}${userId}`) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (item): item is GrowthSnapshot =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as GrowthSnapshot).date === 'string' &&
          typeof (item as GrowthSnapshot).score === 'number',
      )
      .map((item) => ({
        date: item.date,
        score: Math.max(0, Math.min(100, Math.round(item.score))),
      }));
  } catch {
    return [];
  }
}

function recordGrowthSnapshot(userId: string, score: number): GrowthSnapshot[] {
  const today = getDateKey();
  const next = [
    ...readGrowthSnapshots(userId).filter((item) => item.date !== today),
    { date: today, score: Math.max(0, Math.min(100, Math.round(score))) },
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-GROWTH_STORE_LIMIT);

  try {
    localStorage.setItem(`${GROWTH_KEY_PREFIX}${userId}`, JSON.stringify(next));
  } catch {
    /* 本地存储不可用时仅在当前会话内展示 */
  }
  return next;
}

/** 取最近 7 天（含今天）的完成度快照，没有记录的日期为 null */
function buildGrowthWeek(snapshots: GrowthSnapshot[]): GrowthDay[] {
  const byDate = new Map(snapshots.map((item) => [item.date, item.score]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const key = getDateKey(date);
    return {
      key,
      score: byDate.get(key) ?? null,
      label: `${date.getMonth() + 1}月${date.getDate()}日`,
    };
  });
}

function HeroRibbon() {
  return (
    <svg viewBox="0 0 560 300" className="h-auto w-full" aria-hidden="true">
      <defs>
        <radialGradient id="hero-glow" cx="0.5" cy="0.5" r="0.5">
          <stop stopColor="#D9D4FF" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#C9D6FF" stopOpacity="0.22" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-purple" x1="118" y1="212" x2="458" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6C5CF5" />
          <stop offset="0.52" stopColor="#8C79FA" />
          <stop offset="1" stopColor="#B8A8FF" />
        </linearGradient>
        <linearGradient id="hero-blue" x1="82" y1="272" x2="400" y2="138" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4B78F4" />
          <stop offset="0.55" stopColor="#5E9DF9" />
          <stop offset="1" stopColor="#78DDF2" />
        </linearGradient>
        <linearGradient id="hero-peach" x1="350" y1="232" x2="540" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFA998" />
          <stop offset="0.55" stopColor="#FF968C" />
          <stop offset="1" stopColor="#FFB5A7" />
        </linearGradient>
        <radialGradient id="hero-spark" cx="0.35" cy="0.3" r="0.85">
          <stop stopColor="#FFD3C6" />
          <stop offset="1" stopColor="#FF8E86" />
        </radialGradient>
        <filter id="hero-shadow" x="-30%" y="-40%" width="160%" height="180%">
          <feDropShadow dx="0" dy="10" stdDeviation="11" floodColor="#6254F5" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* 柔光（无边框） */}
      <ellipse cx="292" cy="164" rx="268" ry="136" fill="url(#hero-glow)" />

      {/* 三色交织丝带 */}
      <g filter="url(#hero-shadow)">
        <path
          d="M92 188C136 113 232 48 322 44C408 40 470 92 462 172C458 202 440 224 412 234C396 192 356 164 306 160C236 154 158 172 92 188Z"
          fill="url(#hero-purple)"
        />
        <path
          d="M104 172C152 126 234 108 306 124C352 134 388 164 414 198C384 216 352 226 310 234C244 246 186 266 132 281C88 291 58 262 70 222C77 200 90 184 104 172Z"
          fill="url(#hero-blue)"
        />
        <path
          d="M292 160C336 146 388 166 418 198C388 214 352 226 312 232C326 208 316 180 292 160Z"
          fill="#FFFFFF"
          fillOpacity="0.28"
        />
        <path
          d="M406 198C448 186 496 158 528 146C552 138 564 164 553 194C534 244 478 276 420 276C372 276 344 248 332 216C354 210 380 204 406 198Z"
          fill="url(#hero-peach)"
        />
        <path
          d="M398 200C420 204 436 218 436 238C414 240 390 234 368 224Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
      </g>

      {/* 星芒 */}
      <path
        d="M500 50C503 66 510 73 526 76C510 79 503 86 500 102C497 86 490 79 474 76C490 73 497 66 500 50Z"
        fill="url(#hero-spark)"
      />
    </svg>
  );
}

function AiDecor() {
  return (
    <svg
      viewBox="0 0 150 96"
      className="pointer-events-none absolute right-0 bottom-0 h-[76px] w-[120px] xl:h-[90px] xl:w-[144px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ai-decor-a" x1="30" y1="90" x2="130" y2="10" gradientUnits="userSpaceOnUse">
          <stop stopColor="#CFC7FF" stopOpacity="0.72" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ai-decor-b" x1="20" y1="95" x2="115" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A99FFF" stopOpacity="0.48" />
          <stop offset="1" stopColor="#F1EEFF" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <path d="M14 96C46 88 54 62 82 58C106 55 112 32 138 24L150 96H14Z" fill="url(#ai-decor-a)" />
      <path d="M42 96C68 86 78 70 100 66C118 63 122 48 142 42L150 96H42Z" fill="url(#ai-decor-b)" />
      <path
        d="M14 96C46 88 54 62 82 58C106 55 112 32 138 24"
        fill="none"
        stroke="#B9AEFF"
        strokeOpacity="0.5"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function InternDecor() {
  return (
    <svg
      viewBox="0 0 160 96"
      className="pointer-events-none absolute right-0 bottom-0 h-[76px] w-[124px] xl:h-[92px] xl:w-[150px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="intern-decor-a" x1="90" y1="96" x2="150" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A9E7DA" stopOpacity="0.78" />
          <stop offset="1" stopColor="#E8F8F3" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="intern-decor-b" x1="62" y1="96" x2="120" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C5F1E7" stopOpacity="0.62" />
          <stop offset="1" stopColor="#F3FBF9" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <path d="M62 96C70 68 92 48 120 42C118 66 108 86 92 96H62Z" fill="url(#intern-decor-b)" />
      <path d="M90 96C102 66 124 46 156 36L160 96H90Z" fill="url(#intern-decor-a)" />
      <path
        d="M120 42C118 66 108 86 92 96"
        fill="none"
        stroke="#9ADFD1"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function SparkleMark() {
  return (
    <svg viewBox="0 0 40 40" className="size-8 shrink-0 xl:size-9" aria-hidden="true">
      <defs>
        <linearGradient id="spark-coral" x1="4" y1="36" x2="34" y2="6" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFB29C" />
          <stop offset="1" stopColor="#FF7F6C" />
        </linearGradient>
      </defs>
      <path
        d="M20 2C21.8 12.6 25.4 16.2 36 18C25.4 19.8 21.8 23.4 20 34C18.2 23.4 14.6 19.8 4 18C14.6 16.2 18.2 12.6 20 2Z"
        fill="url(#spark-coral)"
      />
      <path
        d="M33 28C33.6 31 35 32.4 38 33C35 33.6 33.6 35 33 38C32.4 35 31 33.6 28 33C31 32.4 32.4 31 33 28Z"
        fill="#FFB29C"
        fillOpacity="0.8"
      />
    </svg>
  );
}

function ProgressRing({ value }: { value: number | null }) {
  const clamped = value === null ? 0 : Math.min(100, Math.max(0, value));
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative size-[84px] shrink-0 xl:size-[96px]"
      role="img"
      aria-label={value === null ? '简历完成度暂未加载' : `简历完成度 ${Math.round(clamped)}%`}
    >
      <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="completion-ring" x1="16" y1="96" x2="96" y2="16" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6254F5" />
            <stop offset="0.55" stopColor="#7D70FA" />
            <stop offset="1" stopColor="#A7A0FF" />
          </linearGradient>
        </defs>
        <circle cx="56" cy="56" r={radius} fill="none" strokeWidth="10" className="stroke-brand-light" />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="url(#completion-ring)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <span className="text-[22px] font-bold tracking-[-0.02em] text-ink xl:text-[25px]">
          {value === null ? '—' : `${Math.round(clamped)}%`}
        </span>
      </div>
    </div>
  );
}

function GrowthBadge({
  loading,
  recordedCount,
  delta,
}: {
  loading: boolean;
  recordedCount: number;
  delta: number | null;
}) {
  const base =
    'inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold';

  if (loading) return <Skeleton className="h-7 w-16 rounded-full" />;
  if (recordedCount === 0) {
    return <span className={cn(base, 'bg-secondary text-muted-foreground')}>待记录</span>;
  }
  if (recordedCount === 1) {
    return <span className={cn(base, 'bg-mint-light text-success')}>今日起步</span>;
  }
  if (delta !== null && delta > 0) {
    return (
      <span className={cn(base, 'bg-mint-light text-success')}>
        <TrendingUp className="size-3.5" strokeWidth={2} aria-hidden="true" />+{delta}%
      </span>
    );
  }
  if (delta !== null && delta < 0) {
    return (
      <span className={cn(base, 'bg-peach-light text-warning')}>
        <TrendingDown className="size-3.5" strokeWidth={2} aria-hidden="true" />
        {delta}%
      </span>
    );
  }
  return <span className={cn(base, 'bg-secondary text-muted-foreground')}>持平</span>;
}

function growthCaption({
  loading,
  recordedCount,
  delta,
}: {
  loading: boolean;
  recordedCount: number;
  delta: number | null;
}): string {
  if (loading) return '正在整理成长记录…';
  if (recordedCount === 0) return '完善简历后，这里会记录你的成长';
  if (recordedCount === 1) return '今天是成长记录的起点，继续完善简历吧';
  if (delta !== null && delta > 0) return '比此前记录更进一步';
  if (delta !== null && delta < 0) return '较此前记录有所回落，继续完善简历';
  return '保持当前节奏，继续打磨简历';
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?.id ?? '';
  const requestRef = useRef(0);

  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [completion, setCompletion] = useState<number | null>(null);
  const [snapshots, setSnapshots] = useState<GrowthSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Opportunity | null>(null);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setLoadError(false);

    try {
      const result = await api.listResumes();
      if (requestRef.current !== requestId) return;
      setResumes(result.items);

      const latest = result.items[0];
      if (!latest) {
        setCompletion(0);
        setSnapshots(userId ? recordGrowthSnapshot(userId, 0) : []);
        return;
      }

      try {
        const detail = await api.getResume(latest.id);
        if (requestRef.current !== requestId) return;
        const value = resumeCompletion(detail.resume.data);
        setCompletion(value);
        setSnapshots(userId ? recordGrowthSnapshot(userId, value) : []);
      } catch {
        if (requestRef.current !== requestId) return;
        setCompletion(null);
        setLoadError(true);
      }
    } catch (err: unknown) {
      if (requestRef.current !== requestId) return;
      setCompletion(null);
      setLoadError(true);
      toast.error(err instanceof ApiError ? err.message : '加载简历数据失败，请稍后重试');
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const latest = resumes[0];

  async function handleCreate() {
    setCreating(true);
    try {
      const result = await api.createResume({ title: '我的简历' });
      navigate(`/resumes/${result.resume.id}/edit`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '创建简历失败，请确认后端服务已启动');
    } finally {
      setCreating(false);
    }
  }

  function goImprove() {
    if (loadError) {
      void load();
      return;
    }
    if (latest) navigate(`/resumes/${latest.id}/edit`);
    else void handleCreate();
  }

  function goAi() {
    navigate(latest ? `/resumes/${latest.id}/ai` : '/ai');
  }

  function goOptimize() {
    setSelectedJob(null);
    if (latest) navigate(`/resumes/${latest.id}/ai`);
    else navigate('/ai');
  }

  const week = buildGrowthWeek(snapshots);
  const recordedDays = week.filter((day): day is GrowthDay & { score: number } => day.score !== null);
  const firstRecorded = recordedDays[0];
  const lastRecorded = recordedDays[recordedDays.length - 1];
  const delta =
    recordedDays.length >= 2 && firstRecorded && lastRecorded
      ? lastRecorded.score - firstRecorded.score
      : null;
  const highlightKey = lastRecorded?.key ?? null;
  const chartSummary = week
    .map((day) => (day.score === null ? `${day.label}未记录` : `${day.label}完成度 ${day.score}%`))
    .join('，');

  return (
    <AppShell>
      <div>
        {/* Hero */}
        <section className="relative isolate grid items-start gap-3 pb-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-4 -top-3 bottom-0 -z-10 overflow-hidden sm:-inset-x-6"
          >
            <div className="absolute -top-24 right-[4%] h-[300px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(169,200,255,0.42),rgba(169,200,255,0))] blur-2xl" />
            <div className="absolute top-4 right-[-4%] h-[280px] w-[460px] rounded-full bg-[radial-gradient(closest-side,rgba(255,178,156,0.34),rgba(255,178,156,0))] blur-2xl" />
            <div className="absolute -top-16 left-[14%] h-[240px] w-[540px] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.95),rgba(255,255,255,0))] blur-2xl" />
            <div className="absolute -top-20 left-[-8%] h-48 w-[130%] -rotate-6 bg-gradient-to-r from-white/0 via-white/45 to-white/0 blur-2xl" />
          </div>
          <div className="relative z-10 lg:pt-2 xl:pt-3">
            <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.02em] text-ink xl:text-[34px] 2xl:text-[36px]">
              你好，开启职业新旅程
              <span
                className="ml-1.5 inline-block align-[-0.08em] text-[0.82em]"
                aria-hidden="true"
              >
                👋
              </span>
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-foreground/65 xl:mt-3 xl:text-base">
              用更好的简历，遇见更大的世界
            </p>
            <div className="mt-4 xl:mt-5">
              <Button
                type="button"
                onClick={() => void handleCreate()}
                disabled={creating}
                className="h-10 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-cta transition-colors hover:bg-brand-hover"
              >
                {creating ? '正在创建…' : '开始制作简历'}
                {creating ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          <div
            className="pointer-events-none relative hidden justify-end lg:flex"
            aria-hidden="true"
          >
            <div className="w-full max-w-[420px] xl:max-w-[470px]">
              <HeroRibbon />
            </div>
          </div>
        </section>

        {/* 三张快捷卡片 */}
        <section className="mt-3 grid gap-4 md:grid-cols-3" aria-label="简历与求职快捷入口">
          {/* 简历管理 */}
          <article className="card-hover relative flex items-center gap-3 overflow-hidden rounded-[20px] border border-border/60 bg-card p-4 shadow-card xl:gap-4">
            {loading ? (
              <Skeleton className="size-[84px] shrink-0 rounded-full xl:size-[96px]" />
            ) : (
              <ProgressRing value={loadError ? null : completion} />
            )}
            <div className="min-w-0">
              <h2 className="text-[17px] leading-tight font-semibold whitespace-nowrap text-ink xl:text-[19px]">
                简历管理
              </h2>
              <p className="mt-1.5 text-xs text-muted-foreground xl:text-[13px]">
                {loadError ? '加载失败，点击重试' : '简历完成度'}
              </p>
              <button
                type="button"
                onClick={goImprove}
                disabled={creating || loading}
                className={cn(CARD_LINK_CLASS, 'mt-2 -ml-1 px-1 xl:mt-2.5')}
              >
                {creating ? '创建中…' : loadError ? '重新加载' : '继续完善'}
                {creating ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
          </article>

          {/* AI 优化建议 */}
          <article className="card-hover relative flex items-center gap-3 overflow-hidden rounded-[20px] border border-border/60 bg-card p-4 shadow-card xl:gap-4">
            <AiDecor />
            <SparkleMark />
            <div className="relative z-10 min-w-0">
              <h2 className="text-[17px] leading-tight font-semibold whitespace-nowrap text-ink xl:text-[19px]">
                AI 优化建议
              </h2>
              <p className="mt-1.5 text-xs text-muted-foreground xl:text-[13px]">提升简历竞争力</p>
              <button
                type="button"
                onClick={goAi}
                className={cn(CARD_LINK_CLASS, 'mt-2 -ml-1 px-1 xl:mt-2.5')}
              >
                立即查看
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* 实习准备 */}
          <article className="card-hover relative flex items-center gap-3 overflow-hidden rounded-[20px] border border-border/60 bg-card p-4 shadow-card xl:gap-4">
            <InternDecor />
            <span
              className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-cta text-white shadow-cta xl:size-10"
              aria-hidden="true"
            >
              <Briefcase className="size-[18px] xl:size-5" strokeWidth={1.8} />
            </span>
            <div className="relative z-10 min-w-0">
              <h2 className="text-[17px] leading-tight font-semibold whitespace-nowrap text-ink xl:text-[19px]">
                实习准备
              </h2>
              <p className="mt-1.5 text-xs text-muted-foreground xl:text-[13px]">开启你的实习之旅</p>
              <button
                type="button"
                onClick={() => navigate('/internships')}
                className={cn(CARD_LINK_CLASS, 'mt-2 -ml-1 px-1 xl:mt-2.5')}
              >
                去看看
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </article>
        </section>

        {/* 成长、机会与品牌海报 */}
        <section
          className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-[1.05fr_1.45fr_1.2fr]"
          aria-label="职业成长与热门机会"
        >
          {/* 职业成长 */}
          <article className="relative flex flex-col overflow-hidden rounded-[20px] border border-border/60 bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px] leading-tight font-semibold tracking-[-0.01em] text-ink xl:text-[19px]">
                职业成长
              </h2>
              <GrowthBadge
                loading={loading}
                recordedCount={recordedDays.length}
                delta={delta}
              />
            </div>

            <div
              className="mt-3 flex h-[68px] items-end gap-2 xl:h-[76px] xl:gap-3"
              role="img"
              aria-label={`近 7 天简历完成度。${chartSummary}`}
            >
              {week.map((day) => (
                <span
                  key={day.key}
                  aria-hidden="true"
                  className={cn(
                    'w-[14px] shrink-0 rounded-t-[6px] xl:w-[20px]',
                    day.key === highlightKey
                      ? 'bg-gradient-bar'
                      : day.score !== null
                        ? 'bg-primary/25'
                        : 'bg-primary/10',
                  )}
                  style={{ height: `${day.score === null ? 8 : Math.max(12, day.score)}%` }}
                />
              ))}
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-foreground/75">
              {growthCaption({ loading, recordedCount: recordedDays.length, delta })}
            </p>
          </article>

          {/* 热门机会 */}
          <article className="relative flex flex-col overflow-hidden rounded-[20px] border border-border/60 bg-card p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px] leading-tight font-semibold tracking-[-0.01em] text-ink xl:text-[19px]">
                热门机会
              </h2>
              <button
                type="button"
                onClick={() => navigate('/internships')}
                className="inline-flex min-h-8 items-center gap-0.5 rounded-lg px-1.5 -mr-1.5 text-xs text-muted-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
              >
                更多
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <ul className="mt-2 space-y-0.5">
              {HOT_OPPORTUNITIES.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedJob(item)}
                    aria-label={`查看 ${item.company} ${item.title} 详情`}
                    className="flex w-full items-center gap-3 rounded-xl px-1.5 py-1.5 text-left transition-colors hover:bg-brand-soft focus-visible:bg-brand-soft focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  >
                    <CompanyMark
                      initial={item.initial}
                      color={item.color}
                      logo={item.logo}
                      className="size-8"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] leading-snug font-semibold text-ink">
                        {item.company} · {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {item.city} · {item.degree}
                      </span>
                    </span>
                    {item.hot ? (
                      <span className="shrink-0 rounded-full bg-brand-light px-2.5 py-1 text-[11px] font-medium text-primary">
                        热招
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </article>

          {/* 品牌海报 */}
          <div className="relative mx-auto aspect-[312/236] w-full max-w-[420px] md:col-span-2 xl:col-span-1 xl:mx-0 xl:aspect-auto xl:min-h-[204px] xl:max-w-none">
            <button
              type="button"
              onClick={() => navigate('/internships')}
              aria-label="去更大的世界，发光吧。查看实习机会"
              className="card-hover absolute inset-0 block overflow-hidden rounded-[20px] border border-border/50 bg-card text-left shadow-card focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-dash focus-visible:outline-none"
            >
              <img
                src="/dashboard/slogan-poster.png"
                alt="去更大的世界，发光吧：一名背着书包的学生眺望城市天际线"
                width={860}
                height={662}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </button>
          </div>
        </section>
      </div>

      <OpportunityDialog
        opportunity={selectedJob}
        onClose={() => setSelectedJob(null)}
        onOptimize={goOptimize}
      />
    </AppShell>
  );
}
