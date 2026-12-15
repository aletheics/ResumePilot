import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Compass, Sparkles, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/AppShell';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '../lib/api';
import { checkResume } from '@/lib/ats';
import { resumeCompletion } from '../lib/completeness';
import type { ResumeData } from '@/types/resume';

const STAGES = [
  { key: 'explore', title: '探索方向', desc: '了解行业与岗位，确定求职方向' },
  { key: 'build', title: '积累经历', desc: '补充实习、项目、校园经历与技能' },
  { key: 'polish', title: '打磨简历', desc: '用 ATS 检查与 AI 优化打磨简历' },
  { key: 'apply', title: '投递面试', desc: '一岗一版，持续复盘与迭代' },
];

function MetricCard({
  label,
  value,
  suffix = '',
  hint,
  color,
}: {
  label: string;
  value: number | string;
  suffix?: string;
  hint: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className="mt-2 text-3xl font-bold text-foreground">
        {value}
        <span className="ml-1 text-sm font-normal text-muted-foreground">{suffix}</span>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function CareerPage() {
  const [data, setData] = useState<ResumeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .listResumes()
      .then(async (result) => {
        const latest = result.items[0];
        if (!latest) return;
        const detail = await api.getResume(latest.id);
        if (!cancelled) setData(detail.resume.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(err instanceof ApiError ? err.message : '加载职业数据失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const completion = resumeCompletion(data);
    const report = checkResume(data);
    const highlights = [
      ...data.experiences.flatMap((item) => item.highlights),
      ...data.projects.flatMap((item) => item.highlights),
      ...data.campus.flatMap((item) => item.highlights),
    ].filter((item) => item.trim());
    const quantified = highlights.filter((item) => /[0-9０-９]|[%％]/.test(item)).length;
    const quantifiedRate = highlights.length === 0 ? 0 : Math.round((quantified / highlights.length) * 100);
    const skills = data.skills.length;
    const activeStage =
      completion >= 80 && report.score >= 80 ? 3 : completion >= 60 ? 2 : completion >= 30 ? 1 : 0;
    return { completion, report, skills, quantifiedRate, activeStage };
  }, [data]);

  const advice = useMemo(() => {
    if (!stats) return ['先创建一份简历，开始你的职业成长记录'];
    const tips: string[] = [];
    if (stats.completion < 80) tips.push('完善简历到 80% 以上：补齐求职意向、教育背景、实习/项目经历和技能。');
    if (stats.report.score < 85) tips.push(`简历检查当前 ${stats.report.score} 分，优先处理严重与警告项。`);
    if (stats.quantifiedRate < 50) tips.push('用数字量化成果，例如「接口耗时下降 30%」「服务 1 万+ 用户」。');
    if (stats.skills < 5) tips.push('补充与目标岗位相关的技能关键词，提升 JD 关键词覆盖。');
    if (tips.length === 0) tips.push('简历质量很不错，下一步可以针对每个目标岗位做一岗一版并持续投递。');
    return tips.slice(0, 3);
  }, [stats]);

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">职业规划</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          从简历数据提炼你的成长进度、能力画像与下一步行动建议。
        </p>
      </div>

      {loading ? (
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : !stats ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <Compass className="mx-auto size-8 text-primary" />
          <p className="mt-3 text-sm font-medium text-foreground">还没有简历数据</p>
          <p className="mt-1 text-xs text-muted-foreground">
            创建并完善一份简历后，这里会展示你的能力分析和成长路径。
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="简历完成度"
              value={stats.completion}
              suffix="%"
              hint="信息越完整，越容易通过筛选"
              color="#6254F5"
            />
            <MetricCard
              label="格式健康度"
              value={stats.report.score}
              suffix="分"
              hint={`${stats.report.findings.length} 条待处理建议`}
              color="#9690FF"
            />
            <MetricCard
              label="技能储备"
              value={stats.skills}
              suffix="项"
              hint="与目标岗位对齐的技能关键词"
              color="#9ADFD1"
            />
            <MetricCard
              label="成果量化率"
              value={stats.quantifiedRate}
              suffix="%"
              hint="带数字/百分比的要点占比"
              color="#A9C8FF"
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-7">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">成长路径</h2>
              </div>
              <ol className="mt-5 space-y-4">
                {STAGES.map((stage, index) => {
                  const done = index < stats.activeStage;
                  const current = index === stats.activeStage;
                  return (
                    <li key={stage.key} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                            done
                              ? 'bg-primary text-primary-foreground'
                              : current
                                ? 'bg-brand-light text-primary ring-2 ring-primary/30'
                                : 'bg-secondary text-muted-foreground'
                          }`}
                        >
                          {done ? <CheckCircle2 className="size-4" /> : index + 1}
                        </span>
                        {index < STAGES.length - 1 ? (
                          <span
                            className={`mt-1 w-px flex-1 ${done ? 'bg-primary/40' : 'bg-border'}`}
                          />
                        ) : null}
                      </div>
                      <div className="pb-1">
                        <p className="text-sm font-medium text-foreground">
                          {stage.title}
                          {current ? (
                            <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-primary">
                              当前阶段
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{stage.desc}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  <h2 className="text-base font-semibold text-foreground">下一步建议</h2>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {advice.map((tip) => (
                    <li key={tip} className="rounded-xl bg-brand-soft px-3 py-2.5 text-xs leading-relaxed text-foreground">
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>

              {data && data.skills.length > 0 ? (
                <div className="rounded-2xl border border-border bg-card p-5">
                  <h2 className="text-base font-semibold text-foreground">技能画像</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {data.skills.map((skill, index) => (
                      <span
                        key={skill}
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          index % 3 === 0
                            ? 'bg-brand-light text-primary'
                            : index % 3 === 1
                              ? 'bg-mint-light text-[#2E9A86]'
                              : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
