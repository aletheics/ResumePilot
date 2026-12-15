import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '../lib/api';
import { useTheme } from '../lib/theme';
import { applySuggestion } from '../lib/resume';
import type { AiSettingsView, AiSuggestion, AnalyzeResult, ResumeData } from '../types/resume';
import { SECTION_LABELS } from '../types/resume';

const FIELD_LABEL_CLASS = 'text-xs font-medium text-muted-foreground';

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
      <Card>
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
        <div key={index} className="rounded-xl border border-border bg-card p-4">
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
  const [showSettings, setShowSettings] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([api.getResume(resumeId), api.getAiSettings()])
      .then(([resumeResult, settingsResult]) => {
        if (cancelled) return;
        setTitle(resumeResult.resume.title);
        setData(resumeResult.resume.data);
        setSettings(settingsResult.settings);
        setBaseUrl(settingsResult.settings.baseUrl);
        setModel(settingsResult.settings.model);
        setShowSettings(!settingsResult.settings.hasApiKey);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast.error(err instanceof ApiError ? err.message : '加载数据失败');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resumeId]);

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

  async function handleSaveSettings() {
    setSavingSettings(true);
    try {
      const saved = await api.saveAiSettings({ baseUrl, model, apiKey });
      setSettings(saved.settings);
      setApiKey('');
      toast.success('AI 配置已保存，下次分析将调用你的模型');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '保存 AI 配置失败');
    } finally {
      setSavingSettings(false);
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
        <Link to="/" className="text-sm text-foreground underline underline-offset-4">
          返回简历列表
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <Link
              to={`/resumes/${resumeId}/edit`}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              ← 返回编辑器
            </Link>
            <h1 className="font-heading line-clamp-1 text-base text-foreground">
              AI 优化 · {title}
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowSettings((prev) => !prev)}>
            {settings?.hasApiKey ? `AI 设置（${settings.apiKeyPreview}）` : 'AI 设置（未配置 Key）'}
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[380px_1fr] lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">目标岗位 JD</CardTitle>
              <CardDescription className="text-xs">
                从招聘软件复制完整的岗位描述
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={12}
                value={jd}
                onChange={(event) => setJd(event.target.value)}
                placeholder="粘贴 JD，例如：负责公司核心业务前端开发，熟悉 React / TypeScript，了解 Node.js…"
                className="resize-y leading-relaxed"
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">{jd.length} 字</span>
                <Button onClick={() => void handleAnalyze()} disabled={analyzing || jd.trim().length < 30}>
                  {analyzing ? '分析中…' : '开始 AI 分析'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {showSettings ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">AI 接口配置</CardTitle>
                <CardDescription className="text-xs">
                  支持任意 OpenAI 兼容接口，Key 只保存在你的服务端
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ai-base-url" className={FIELD_LABEL_CLASS}>
                      Base URL
                    </Label>
                    <Input
                      id="ai-base-url"
                      value={baseUrl}
                      onChange={(event) => setBaseUrl(event.target.value)}
                      placeholder="https://api.openai.com/v1"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ai-model" className={FIELD_LABEL_CLASS}>
                      模型
                    </Label>
                    <Input
                      id="ai-model"
                      value={model}
                      onChange={(event) => setModel(event.target.value)}
                      placeholder="gpt-4o-mini / deepseek-chat"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ai-key" className={FIELD_LABEL_CLASS}>
                      API Key
                    </Label>
                    <Input
                      id="ai-key"
                      type="password"
                      value={apiKey}
                      onChange={(event) => setApiKey(event.target.value)}
                      placeholder={settings?.hasApiKey ? '已保存，留空则不修改' : 'sk-...'}
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => void handleSaveSettings()}
                    disabled={savingSettings}
                  >
                    {savingSettings ? '保存中…' : '保存配置'}
                  </Button>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    未配置 Key 时会使用本地关键词规则给出分析，保证流程可用。
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          {analyzing ? (
            <AnalysisSkeleton />
          ) : !result ? (
            <div className="rounded-xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
              <p className="text-sm font-medium text-foreground">粘贴 JD 后点击「开始 AI 分析」</p>
              <p className="mt-1 text-xs text-muted-foreground">
                会给出匹配度评分、关键词缺口，以及可一键应用的逐条改写建议
              </p>
            </div>
          ) : (
            <>
              <Card>
                <CardContent className="flex flex-wrap items-center gap-6">
                  <ScoreRing score={result.analysis.score} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">
                      分析来源：{result.provider === 'openai' ? '你的 AI 模型' : '本地规则引擎'}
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

              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  改写建议（{applied.length}/{result.analysis.suggestions.length} 已应用）
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleApplyAll()}
                  disabled={remaining.length === 0}
                >
                  一键应用剩余建议
                </Button>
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
                        <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                          原文：{suggestion.original}
                        </p>
                      ) : null}
                      <p className="mt-2 rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-foreground">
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
                <p className="rounded-lg bg-muted px-3 py-2 whitespace-pre-wrap text-muted-foreground">
                  {detailSuggestion.original || '（空）'}
                </p>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">改写后</p>
                <p className="rounded-lg bg-muted px-3 py-2 whitespace-pre-wrap text-foreground">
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
    </div>
  );
}
