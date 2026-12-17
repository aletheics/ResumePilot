import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Cpu, Loader2, RefreshCw, Settings2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '../lib/api';
import { useTheme } from '../lib/theme';
import { applySuggestion } from '../lib/resume';
import { providerName } from '../lib/providers';
import { AiSettingsDialog } from '../components/AiSettingsDialog';
import type { AiSettingsView, AiSuggestion, AnalyzeResult, ResumeData } from '../types/resume';
import { SECTION_LABELS } from '../types/resume';

const PRIORITY_LABEL: Record<NonNullable<AiSuggestion['priority']>, string> = {
  high: '高优先级',
  medium: '中优先级',
  low: '低优先级',
};

function PriorityBadge({ priority }: { priority?: AiSuggestion['priority'] }) {
  if (!priority) return null;
  const style =
    priority === 'high'
      ? 'bg-primary text-primary-foreground'
      : priority === 'medium'
        ? 'bg-brand-light text-primary'
        : 'bg-secondary text-muted-foreground';
  return (
    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${style}`}>
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

function AnalysisSkeleton() {
  return (
    <div className="space-y-4">
      <Card className="rounded-2xl">
        <CardContent className="flex flex-wrap items-center gap-6">
          <Skeleton className="h-32 w-32 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <div className="flex gap-1.5 pt-1">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-14" />
            </div>
          </div>
        </CardContent>
      </Card>
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-7 w-24" />
          </div>
          <Skeleton className="mt-3 h-10 w-full" />
          <Skeleton className="mt-2 h-14 w-full" />
        </div>
      ))}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);

  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 100 100" className="h-32 w-32 -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="9" className="stroke-border" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold text-foreground">{score}</span>
        <span className="text-[10px] text-muted-foreground">匹配度</span>
      </div>
    </div>
  );
}

export function AiOptimizePage() {
  useTheme();
  const { resumeId = '' } = useParams();
  const [title, setTitle] = useState('');
  const [data, setData] = useState<ResumeData | null>(null);
  const [jd, setJd] = useState('');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [applied, setApplied] = useState<string[]>([]);
  const [settings, setSettings] = useState<AiSettingsView | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  // 模型设置弹窗状态
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([api.getResume(resumeId), api.getAiSettings()])
      .then(([resumeResult, settingsResult]) => {
        if (cancelled) return;
        setTitle(resumeResult.resume.title);
        setData(resumeResult.resume.data);
        setSettings(settingsResult.settings);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast.error(err instanceof ApiError ? err.message : '加载数据失败');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    try {
      const savedJd = localStorage.getItem(`resumepilot.jd.${resumeId}`);
      if (savedJd) setJd(savedJd);
    } catch {
      /* 忽略本地存储异常 */
    }

    return () => {
      cancelled = true;
    };
  }, [resumeId]);

  useEffect(() => {
    if (loading) return;
    try {
      if (jd) localStorage.setItem(`resumepilot.jd.${resumeId}`, jd);
    } catch {
      /* 忽略本地存储异常 */
    }
  }, [jd, resumeId, loading]);

  const remaining = useMemo(
    () => result?.analysis.suggestions.filter((item) => !applied.includes(item.id)) ?? [],
    [result, applied],
  );

  const detailSuggestion = useMemo(
    () => result?.analysis.suggestions.find((item) => item.id === detailId) ?? null,
    [result, detailId],
  );

  async function handleAnalyze() {
    if (!data) return;
    setAnalyzing(true);
    try {
      const analysis = await api.analyze({ resume: data, jd });
      setResult(analysis);
      setApplied([]);
      if (analysis.notice) toast.info(analysis.notice);
      // 用了平台共享额度就顺手刷新剩余次数，让用户看到今天还能用几次
      if (analysis.aiSource === 'shared') {
        void api
          .getAiSettings()
          .then((next) => setSettings(next.settings))
          .catch(() => undefined);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'AI 分析失败');
    } finally {
      setAnalyzing(false);
    }
  }

  async function persist(next: ResumeData): Promise<boolean> {
    try {
      const saved = await api.updateResume(resumeId, { title, data: next });
      setData(saved.resume.data);
      return true;
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '保存失败');
      return false;
    }
  }

  async function handleApplyAll() {
    if (!data || remaining.length === 0) return;
    let next: ResumeData = data;
    const appliedIds: string[] = [];
    for (const suggestion of remaining) {
      const updated = applySuggestion(next, suggestion);
      if (updated) {
        next = updated;
        appliedIds.push(suggestion.id);
      }
    }
    const saved = await persist(next);
    if (saved) {
      setApplied((prev) => [...prev, ...appliedIds]);
      toast.success(`已应用 ${appliedIds.length} 条建议并保存`);
    }
  }

  async function handleApplyOne(suggestionId: string) {
    if (!data || !result) return;
    const suggestion = result.analysis.suggestions.find((item) => item.id === suggestionId);
    if (!suggestion) return;
    const updated = applySuggestion(data, suggestion);
    if (!updated) {
      toast.error('该建议对应的简历条目已不存在，请回到编辑器检查');
      return;
    }
    const saved = await persist(updated);
    if (saved) {
      setApplied((prev) => [...prev, suggestionId]);
      toast.success('已应用到简历并保存');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        正在加载简历与 AI 配置…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <p className="text-sm text-muted-foreground">简历不存在或无权访问</p>
        <Link to="/resumes" className="text-sm text-primary underline underline-offset-4">
          返回简历管理
        </Link>
      </div>
    );
  }

  const activeModelLabel = settings?.hasApiKey
    ? `${providerName(settings.baseUrl)} · ${settings.model}`
    : settings?.shared.enabled
      ? `平台共享模型 · ${settings.shared.model}`
      : '未配置模型';

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={`/resumes/${resumeId}/edit`}
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              aria-label="返回编辑器"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">AI 简历优化</p>
              <h1 className="truncate text-[15px] font-semibold text-foreground">{title}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex h-9 max-w-[60vw] items-center gap-2 rounded-full border border-border/70 bg-card px-3 text-xs text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Cpu className="size-4 shrink-0 text-primary" />
            <span className="truncate">{activeModelLabel}</span>
            <Settings2 className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[380px_1fr] lg:items-start">
        <div className="space-y-4">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <Sparkles className="size-4 text-primary" />
                目标岗位 JD
              </CardTitle>
              <CardDescription className="text-xs">
                从 BOSS 直聘 / 智联招聘复制完整的岗位描述，内容越完整分析越准
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={12}
                value={jd}
                onChange={(event) => setJd(event.target.value)}
                placeholder="粘贴 JD，例如：负责公司核心业务前端开发，熟悉 React / TypeScript，了解 Node.js…"
                className="resize-y text-xs leading-relaxed"
              />
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {jd.length} 字{jd.length > 0 && jd.length < 30 ? '（至少 30 字）' : ''}
                </span>
                <Button
                  onClick={() => void handleAnalyze()}
                  disabled={analyzing || jd.trim().length < 30}
                  className="h-9 rounded-full bg-gradient-cta px-4 text-[13px] font-medium text-white shadow-cta hover:brightness-[1.04]"
                >
                  {analyzing ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Sparkles className="size-4" />
                  )}
                  {analyzing ? '分析中…' : '开始 AI 分析'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-primary">
                <Cpu className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {settings?.hasApiKey
                    ? activeModelLabel
                    : settings?.shared.enabled
                      ? activeModelLabel
                      : '尚未配置大模型'}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  {settings?.hasApiKey
                    ? `API Key：${settings.apiKeyPreview}，点击可切换模型`
                    : settings?.shared.enabled
                      ? `平台共享模型，今日剩余 ${settings.shared.remaining} / ${settings.shared.limit} 次；填写自己的 Key 可无限使用`
                      : '当前使用本地规则分析；配置任意 OpenAI 兼容模型后更精准'}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 rounded-full"
                onClick={() => setSettingsOpen(true)}
              >
                {settings?.hasApiKey ? '切换模型' : settings?.shared.enabled ? '更换模型' : '配置模型'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {analyzing ? (
            <AnalysisSkeleton />
          ) : !result ? (
            <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-light text-primary">
                <Sparkles className="size-6" />
              </span>
              <p className="mt-4 text-base font-semibold text-foreground">
                粘贴 JD 后点击「开始 AI 分析」
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                会给出匹配度评分、关键词缺口，以及可以直接应用到简历的逐条改写建议。
              </p>
              <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2 text-left">
                {[
                  ['1', '粘贴岗位 JD'],
                  ['2', 'AI 分析匹配度'],
                  ['3', '一键应用建议'],
                ].map(([step, label]) => (
                  <div
                    key={step}
                    className="rounded-xl border border-border/70 bg-background/60 p-2.5"
                  >
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                      {step}
                    </span>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <Card className="rounded-2xl">
                <CardContent className="flex flex-wrap items-center gap-6">
                  <ScoreRing score={result.analysis.score} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">
                      分析来源：
                      {result.provider === 'openai'
                        ? result.aiSource === 'shared'
                          ? `平台共享模型${result.model ? ` · ${result.model}` : ''}`
                          : `${providerName(settings?.baseUrl ?? '')}${result.model ? ` · ${result.model}` : ''}`
                        : '本地规则引擎'}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-foreground">
                      {result.analysis.summary}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {result.analysis.matchedKeywords.map((word) => (
                        <Badge key={word} variant="secondary">
                          ✓ {word}
                        </Badge>
                      ))}
                      {result.analysis.missingKeywords.map((word) => (
                        <Badge key={word} variant="outline">
                          + {word}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  改写建议（{applied.length}/{result.analysis.suggestions.length} 已应用）
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleAnalyze()}
                    disabled={analyzing || jd.trim().length < 30}
                  >
                    <RefreshCw className="size-3.5" />
                    重新分析
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleApplyAll()}
                    disabled={remaining.length === 0}
                  >
                    一键应用剩余建议
                  </Button>
                </div>
              </div>

              <ul className="space-y-3">
                {result.analysis.suggestions.map((suggestion, index) => {
                  const isApplied = applied.includes(suggestion.id);
                  return (
                    <li
                      key={suggestion.id}
                      className={`rounded-2xl border bg-card p-4 ${
                        isApplied ? 'border-primary/40 bg-brand-soft/40' : 'border-border'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="secondary">
                            {index + 1}. {SECTION_LABELS[suggestion.section]}
                          </Badge>
                          <PriorityBadge priority={suggestion.priority} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDetailId(suggestion.id)}
                          >
                            查看详情
                          </Button>
                          <Button
                            size="sm"
                            variant={isApplied ? 'ghost' : 'default'}
                            disabled={isApplied}
                            onClick={() => void handleApplyOne(suggestion.id)}
                          >
                            {isApplied ? '已应用' : '应用到简历'}
                          </Button>
                        </div>
                      </div>

                      {suggestion.original ? (
                        <p className="mt-3 rounded-xl bg-secondary px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                          原文：{suggestion.original}
                        </p>
                      ) : null}
                      <p className="mt-2 rounded-xl bg-brand-soft px-3 py-2 text-xs leading-relaxed text-foreground">
                        改写：{suggestion.rewritten}
                      </p>
                      {suggestion.reason ? (
                        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                          为什么：{suggestion.reason}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </main>

      <Dialog
        open={detailSuggestion !== null}
        onOpenChange={(open) => {
          if (!open) setDetailId(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              {detailSuggestion ? SECTION_LABELS[detailSuggestion.section] : ''}改写建议
              <PriorityBadge priority={detailSuggestion?.priority} />
            </DialogTitle>
            <DialogDescription className="text-xs">
              对比原文与改写结果，确认后可直接应用到简历并保存
            </DialogDescription>
          </DialogHeader>

          {detailSuggestion ? (
            <div className="space-y-3 text-xs leading-relaxed">
              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">原文</p>
                <p className="rounded-xl bg-secondary px-3 py-2 whitespace-pre-wrap text-muted-foreground">
                  {detailSuggestion.original || '（空）'}
                </p>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">改写后</p>
                <p className="rounded-xl bg-brand-soft px-3 py-2 whitespace-pre-wrap text-foreground">
                  {detailSuggestion.rewritten}
                </p>
              </div>
              {detailSuggestion.reason ? (
                <div>
                  <p className="mb-1 text-[11px] font-medium text-muted-foreground">为什么这样改</p>
                  <p className="text-muted-foreground">{detailSuggestion.reason}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDetailId(null)}>
              关闭
            </Button>
            <Button
              size="sm"
              disabled={!detailSuggestion || applied.includes(detailSuggestion.id)}
              onClick={() => {
                if (!detailSuggestion) return;
                void handleApplyOne(detailSuggestion.id).then(() => setDetailId(null));
              }}
            >
              {detailSuggestion && applied.includes(detailSuggestion.id) ? '已应用' : '应用此建议'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AiSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSaved={setSettings}
      />
    </div>
  );
}
