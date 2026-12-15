import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Sparkles, Target, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api';
import { formatDateTime } from '@/lib/resume';
import type { ResumeSummary } from '@/types/resume';

const TOOL_CARDS = [
  {
    icon: Target,
    title: 'JD 匹配度分析',
    desc: '粘贴目标岗位 JD，得到匹配度评分、关键词缺口和逐条改写建议。',
    color: 'bg-brand-light text-primary',
  },
  {
    icon: Wand2,
    title: '逐条改写建议',
    desc: '对比原文与改写结果，确认后一键应用到简历，避免 AI 编造经历。',
    color: 'bg-mint-light text-[#2E9A86]',
  },
  {
    icon: FileText,
    title: '本地 ATS 检查',
    desc: '确定性规则检查简历格式与中文校招规范，不联网、不消耗 AI 额度。',
    color: 'bg-[#EAF1FF] text-[#4A7BD6]',
  },
];

export function AiToolsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .listResumes()
      .then((result) => {
        if (!cancelled) setItems(result.items);
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(err instanceof ApiError ? err.message : '加载简历失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">AI 工具</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          选择一份简历，开始 AI 诊断与逐条优化。
        </p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {TOOL_CARDS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-border bg-card p-5">
              <span className={`flex size-11 items-center justify-center rounded-xl ${item.color}`}>
                <Icon className="size-5" strokeWidth={1.8} />
              </span>
              <h2 className="mt-3 text-base font-semibold text-foreground">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8">
        <h2 className="text-base font-semibold text-foreground">选择简历开始 AI 优化</h2>
        {loading ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {[0, 1].map((item) => (
              <Skeleton key={item} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <Sparkles className="mx-auto size-8 text-primary" />
            <p className="mt-3 text-sm font-medium text-foreground">还没有简历</p>
            <p className="mt-1 text-xs text-muted-foreground">先到「简历管理」创建一份简历</p>
            <Button className="mt-4" onClick={() => navigate('/resumes')}>
              去简历管理
            </Button>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="card-hover flex items-center gap-4 rounded-2xl border border-border bg-card p-5"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-light text-primary">
                  <FileText className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.targetJob ? `目标岗位：${item.targetJob}` : '未填写目标岗位'} · 更新于{' '}
                    {formatDateTime(item.updatedAt)}
                  </p>
                </div>
                <Button size="sm" onClick={() => navigate(`/resumes/${item.id}/ai`)}>
                  <Sparkles className="size-3.5" />
                  AI 优化
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
