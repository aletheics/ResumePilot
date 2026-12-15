import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bot,
  Check,
  FileText,
  ListChecks,
  Loader2,
  MessageCircle,
  PencilLine,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '../lib/api';
import { applySuggestion } from '../lib/resume';
import {
  SECTION_LABELS,
  type AiSuggestion,
  type AssistantMode,
  type AssistantResult,
  type ResumeData,
} from '../types/resume';
import { cn } from '@/lib/utils';

const QUICK_PROMPTS = [
  '帮我把实习和项目成果写得更量化',
  '把自我评价改得更精炼、更有针对性',
  '突出项目经历里的职责和结果',
  '帮我检查并补充技能关键词',
];

const MODES: Array<{
  id: AssistantMode;
  label: string;
  hint: string;
  submitLabel: string;
  icon: typeof Wand2;
}> = [
  {
    id: 'auto',
    label: '直接改',
    hint: 'AI 会根据你的要求直接修改简历并自动保存，适合明确知道自己要什么的时候',
    submitLabel: '让 AI 直接修改简历',
    icon: Wand2,
  },
  {
    id: 'ask',
    label: '询问式',
    hint: 'AI 先反问 2-3 个问题确认细节，再根据你的回答修改简历并保存',
    submitLabel: '让 AI 先问我几个问题',
    icon: MessageCircle,
  },
  {
    id: 'suggest',
    label: '只建议',
    hint: 'AI 只列出改写建议，不会改动简历，由你逐条决定是否应用',
    submitLabel: '获取 AI 改写建议',
    icon: ListChecks,
  },
];

const BASIC_FIELD_LABELS: Record<string, string> = {
  name: '姓名',
  gender: '性别',
  jobTitle: '求职意向',
  phone: '手机号',
  email: '邮箱',
  wechat: '微信',
  city: '现居城市',
  expectedCity: '期望城市',
  expectedSalary: '期望薪资',
  availability: '到岗时间',
  github: 'GitHub',
  website: '个人网站',
  summary: '自我评价',
};

function suggestionLabel(suggestion: AiSuggestion): string {
  if (suggestion.section === 'basics') {
    const fieldLabel = BASIC_FIELD_LABELS[suggestion.field];
    if (fieldLabel) return `基本信息 · ${fieldLabel}`;
  }
  return SECTION_LABELS[suggestion.section];
}

const PRIORITY_LABEL: Record<NonNullable<AiSuggestion['priority']>, string> = {
  high: '高优先级',
  medium: '中优先级',
  low: '低优先级',
};

const PRIORITY_STYLE: Record<NonNullable<AiSuggestion['priority']>, string> = {
  high: 'bg-primary text-primary-foreground',
  medium: 'bg-brand-light text-primary',
  low: 'bg-secondary text-muted-foreground',
};

function PriorityBadge({ priority }: { priority?: AiSuggestion['priority'] }) {
  if (!priority) return null;
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium',
        PRIORITY_STYLE[priority],
      )}
    >
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function AssistantPanel({
  data,
  targetJob,
  onApply,
}: {
  data: ResumeData;
  targetJob: string;
  onApply: (next: ResumeData) => void;
}) {
  const [mode, setMode] = useState<AssistantMode>('auto');
  const [instruction, setInstruction] = useState('');
  const [templateText, setTemplateText] = useState('');
  const [templateImage, setTemplateImage] = useState('');
  const [templateFileName, setTemplateFileName] = useState('');
  const [templateParsing, setTemplateParsing] = useState(false);
  const [showTemplate, setShowTemplate] = useState(false);
  const templateFileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState('');
  const [answersLoading, setAnswersLoading] = useState(false);
  const [lastSnapshot, setLastSnapshot] = useState<ResumeData | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [manual, setManual] = useState({
    jobTitle: data.basics.jobTitle,
    availability: data.basics.availability,
    expectedCity: data.basics.expectedCity,
    expectedSalary: data.basics.expectedSalary,
    summary: data.basics.summary,
  });

  useEffect(() => {
    setManual({
      jobTitle: data.basics.jobTitle,
      availability: data.basics.availability,
      expectedCity: data.basics.expectedCity,
      expectedSalary: data.basics.expectedSalary,
      summary: data.basics.summary,
    });
  }, [
    data.basics.jobTitle,
    data.basics.availability,
    data.basics.expectedCity,
    data.basics.expectedSalary,
    data.basics.summary,
  ]);

  const currentMode = MODES.find((item) => item.id === mode) ?? MODES[0];

  function switchMode(next: AssistantMode) {
    if (next === mode) return;
    setMode(next);
    setResult(null);
    setAppliedIds([]);
    setAnswers('');
  }

  function applyMany(suggestions: AiSuggestion[], sourceData: ResumeData) {
    let next = sourceData;
    const ids: string[] = [];
    for (const suggestion of suggestions) {
      const updated = applySuggestion(next, suggestion);
      if (updated) {
        next = updated;
        ids.push(suggestion.id);
      }
    }
    if (ids.length > 0) {
      setLastSnapshot(sourceData);
      onApply(next);
      setAppliedIds(ids);
      toast.success(`AI 已自动应用 ${ids.length} 处修改并保存`);
      return next;
    }
    return sourceData;
  }

  async function requestAssistant(options: { answers?: string; silent?: boolean } = {}) {
    const text = instruction.trim();
    if (text.length < 2) {
      toast.error('请告诉 AI 你想怎么改简历');
      return;
    }
    const isAnswerStep = Boolean(options.answers?.trim());
    const setBusy = isAnswerStep ? setAnswersLoading : setLoading;
    setBusy(true);
    try {
      const response = await api.assistant({
        resume: data,
        instruction: text,
        targetJob,
        mode,
        templateText: templateText.trim() || undefined,
        templateImage: templateImage.trim() || undefined,
        answers: options.answers?.trim() || undefined,
      });

      if (response.questions && response.questions.length > 0) {
        setResult(response);
        setAppliedIds([]);
        setAnswers('');
        if (response.notice) toast.info(response.notice);
        return;
      }

      setResult(response);
      if (response.notice) toast.info(response.notice);

      const shouldAutoApply = mode === 'auto' || (mode === 'ask' && isAnswerStep);
      if (shouldAutoApply && response.suggestions.length > 0) {
        applyMany(response.suggestions, data);
      } else {
        setAppliedIds([]);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'AI 改写失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  }

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('read error'));
      reader.readAsDataURL(file);
    });
  }

  async function handleTemplateFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('模板文件不能超过 10MB');
      return;
    }
    setTemplateParsing(true);
    try {
      const dataBase64 = await readFileAsDataUrl(file);
      const parsed = await api.parseTemplateFile({
        fileName: file.name,
        mimeType: file.type,
        dataBase64,
      });
      setTemplateFileName(parsed.fileName);
      if (parsed.kind === 'text') {
        setTemplateText(parsed.text ?? '');
        setTemplateImage('');
        toast.success(`已读取「${parsed.fileName}」的模板内容`);
      } else {
        setTemplateImage(parsed.dataUrl ?? '');
        toast.success('已上传模板图片，将交给支持视觉的大模型读取');
      }
      if (parsed.note) toast.info(parsed.note);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '模板文件解析失败');
    } finally {
      setTemplateParsing(false);
    }
  }

  function clearTemplateFile() {
    setTemplateFileName('');
    setTemplateText('');
    setTemplateImage('');
  }

  function handleAsk(event: FormEvent) {
    event.preventDefault();
    void requestAssistant();
  }

  function handleSubmitAnswers() {
    if (!answers.trim()) {
      toast.error('请先回答 AI 的问题，或点击重新提问');
      return;
    }
    void requestAssistant({ answers });
  }

  function applyOne(suggestion: AiSuggestion) {
    const updated = applySuggestion(data, suggestion);
    if (!updated) {
      toast.error('无法定位到对应简历条目，请回到「写简历」手动修改');
      return;
    }
    setLastSnapshot(data);
    onApply(updated);
    setAppliedIds((prev) => [...prev, suggestion.id]);
    toast.success('已应用并保存');
  }

  function applyAll() {
    if (!result) return;
    const pending = result.suggestions.filter((item) => !appliedIds.includes(item.id));
    if (pending.length === 0) return;
    applyMany(pending, data);
  }

  function handleUndo() {
    if (!lastSnapshot) return;
    onApply(lastSnapshot);
    setLastSnapshot(null);
    setAppliedIds([]);
    toast.success('已撤销本次 AI 修改');
  }

  function handleSaveManual() {
    onApply({ ...data, basics: { ...data.basics, ...manual } });
    toast.success('已保存手动修改');
  }

  const hasQuestions = Boolean(result?.questions && result.questions.length > 0);
  const autoApplied = mode === 'auto' || (mode === 'ask' && !hasQuestions && appliedIds.length > 0);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-1.5 text-lg font-semibold text-foreground">
          <Sparkles className="size-4 text-primary" />
          AI 改简历助手
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          用一句话告诉 AI 你想怎么改。「直接改」会自主完成修改并保存，「询问式」先问清细节再改，「只建议」则由你决定是否应用。
        </p>
      </div>

      {/* 模式切换 */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border/70 bg-secondary/60 p-1">
        {MODES.map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => switchMode(item.id)}
              className={cn(
                'flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-medium transition-colors',
                active
                  ? 'bg-card text-primary shadow-soft'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="-mt-2 flex items-start justify-between gap-2 rounded-xl bg-brand-soft px-3 py-2">
        <p className="text-[11px] leading-relaxed text-muted-foreground">{currentMode.hint}</p>
        <button
          type="button"
          onClick={() => setShowManual((prev) => !prev)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/70 bg-card px-2 py-0.5 text-[10.5px] font-medium text-primary transition-colors hover:border-primary/40"
        >
          <PencilLine className="size-3" />
          {showManual ? '收起手动编辑' : '手动修改'}
        </button>
      </div>

      {showManual ? (
        <div className="space-y-2.5 rounded-2xl border border-border/70 bg-card p-3">
          <p className="text-xs font-semibold text-foreground">手动微调基本信息</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px] text-muted-foreground">
              求职意向
              <Input
                value={manual.jobTitle}
                onChange={(event) => setManual((prev) => ({ ...prev, jobTitle: event.target.value }))}
                placeholder="前端开发工程师"
                className="h-8 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px] text-muted-foreground">
              到岗时间
              <Input
                value={manual.availability}
                onChange={(event) => setManual((prev) => ({ ...prev, availability: event.target.value }))}
                placeholder="可立即到岗 / 实习 6 个月"
                className="h-8 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px] text-muted-foreground">
              期望城市
              <Input
                value={manual.expectedCity}
                onChange={(event) => setManual((prev) => ({ ...prev, expectedCity: event.target.value }))}
                placeholder="杭州 / 上海"
                className="h-8 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px] text-muted-foreground">
              期望薪资
              <Input
                value={manual.expectedSalary}
                onChange={(event) => setManual((prev) => ({ ...prev, expectedSalary: event.target.value }))}
                placeholder="8k-12k / 面议"
                className="h-8 text-xs"
              />
            </label>
          </div>
          <label className="block space-y-1 text-[11px] text-muted-foreground">
            自我评价
            <Textarea
              value={manual.summary}
              onChange={(event) => setManual((prev) => ({ ...prev, summary: event.target.value }))}
              rows={3}
              className="resize-y text-xs leading-relaxed"
            />
          </label>
          <Button type="button" size="sm" className="h-8 w-full rounded-full" onClick={handleSaveManual}>
            保存手动修改
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => setInstruction(prompt)}
            className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:bg-brand-soft hover:text-primary"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form onSubmit={handleAsk} className="space-y-2.5">
        <Textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          placeholder="例如：帮我把第一段实习经历改得更有数据感，语气更专业…"
          rows={3}
          className="resize-y bg-card text-xs leading-relaxed"
          aria-label="告诉 AI 你想怎么改简历"
        />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTemplate((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <FileText className="size-3.5" />
              {showTemplate ? '收起参考模板 / 格式要求' : '参考模板 / 格式要求（可选）'}
            </button>
            <input
              ref={templateFileRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.pdf,.docx,.doc,.txt,.md,.markdown,.json,.csv,.html,.htm"
              className="hidden"
              onChange={(event) => void handleTemplateFile(event)}
            />
            <button
              type="button"
              disabled={templateParsing}
              onClick={() => templateFileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-brand-soft disabled:opacity-60"
            >
              {templateParsing ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Upload className="size-3" />
              )}
              {templateParsing ? '解析中…' : '上传模板文件'}
            </button>
          </div>

          {templateFileName ? (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-2.5 py-2 text-[11px] text-muted-foreground">
              {templateImage ? (
                <img
                  src={templateImage}
                  alt="模板图片预览"
                  className="h-12 w-16 shrink-0 rounded-md object-cover"
                />
              ) : (
                <FileText className="size-4 shrink-0 text-primary" />
              )}
              <span className="min-w-0 flex-1 truncate">
                已上传：{templateFileName}
                {templateImage ? '（图片模板，需视觉模型）' : '（已提取文字，可继续编辑）'}
              </span>
              <button
                type="button"
                onClick={clearTemplateFile}
                aria-label="移除模板文件"
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-destructive"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ) : null}

          {showTemplate ? (
            <Textarea
              value={templateText}
              onChange={(event) => setTemplateText(event.target.value)}
              rows={4}
              placeholder="也可直接粘贴模板结构 / 要求；支持上传图片（PNG/JPG/WebP）、PDF、Word(.docx)、TXT/MD/JSON/CSV，AI 会参考模板改写你的真实经历，不会编造内容"
              className="mt-2 resize-y bg-card text-xs leading-relaxed"
              aria-label="参考模板或格式要求"
            />
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={loading || answersLoading || templateParsing}
          className="h-9 w-full rounded-full bg-gradient-cta text-[13px] font-medium text-white shadow-cta hover:brightness-[1.04]"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <currentMode.icon className="size-4" />}
          {loading ? 'AI 正在处理…' : currentMode.submitLabel}
        </Button>
      </form>

      {loading ? (
        <div className="space-y-2.5">
          <div className="h-16 animate-pulse rounded-2xl bg-secondary" />
          <div className="h-28 animate-pulse rounded-2xl bg-secondary" />
        </div>
      ) : null}

      {!loading && result ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-brand-soft/70 p-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-white">
              <Bot className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-relaxed text-foreground">{result.reply}</p>
              {result.notice ? (
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{result.notice}</p>
              ) : null}
            </div>
          </div>

          {hasQuestions ? (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-3.5">
              <div>
                <p className="text-xs font-semibold text-foreground">AI 想先确认这些细节</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-foreground/85">
                  {result?.questions?.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ol>
              </div>
              <Textarea
                value={answers}
                onChange={(event) => setAnswers(event.target.value)}
                rows={4}
                placeholder="逐条回答上面的问题，例如：1. 我主要负责… 2. 指标提升了… 3. 希望更正式"
                className="resize-y bg-card text-xs leading-relaxed"
                aria-label="回答 AI 的问题"
              />
              <Button
                type="button"
                disabled={answersLoading}
                onClick={handleSubmitAnswers}
                className="h-9 w-full rounded-full bg-gradient-cta text-[13px] font-medium text-white shadow-cta hover:brightness-[1.04]"
              >
                {answersLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Wand2 className="size-4" />
                )}
                {answersLoading ? 'AI 正在修改…' : '提交回答并修改简历'}
              </Button>
            </div>
          ) : null}

          {!hasQuestions && result.suggestions.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-foreground">
                  {autoApplied
                    ? `AI 已自动应用 ${appliedIds.length} 处修改`
                    : `${mode === 'suggest' ? '改写建议' : '修改结果'}（${appliedIds.length}/${result.suggestions.length} 已应用）`}
                </p>
                <div className="flex items-center gap-1.5">
                  {lastSnapshot && appliedIds.length > 0 ? (
                    <Button size="sm" variant="ghost" onClick={handleUndo}>
                      <Undo2 className="size-3.5" />
                      撤销本次修改
                    </Button>
                  ) : null}
                  {mode === 'suggest' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={applyAll}
                      disabled={appliedIds.length >= result.suggestions.length}
                    >
                      全部应用
                    </Button>
                  ) : null}
                </div>
              </div>
              <ul className="space-y-2.5">
                {result.suggestions.map((suggestion) => {
                  const applied = appliedIds.includes(suggestion.id);
                  return (
                    <li
                      key={suggestion.id}
                      className={cn(
                        'rounded-2xl border bg-card p-3.5',
                        applied ? 'border-primary/40 bg-brand-soft/40' : 'border-border',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground/80">
                            {suggestionLabel(suggestion)}
                          </span>
                          <PriorityBadge priority={suggestion.priority} />
                        </div>
                        {mode === 'suggest' ? (
                          <Button
                            size="sm"
                            variant={applied ? 'ghost' : 'default'}
                            disabled={applied}
                            onClick={() => applyOne(suggestion)}
                          >
                            {applied ? (
                              <>
                                <Check className="size-3.5" />
                                已应用
                              </>
                            ) : (
                              '应用'
                            )}
                          </Button>
                        ) : (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                              applied
                                ? 'bg-mint-light text-success'
                                : 'bg-secondary text-muted-foreground',
                            )}
                          >
                            {applied ? (
                              <>
                                <Check className="size-3" />
                                已修改
                              </>
                            ) : (
                              '未应用'
                            )}
                          </span>
                        )}
                      </div>
                      {suggestion.original ? (
                        <p className="mt-2.5 rounded-xl bg-secondary px-2.5 py-2 text-[11.5px] leading-relaxed text-muted-foreground line-through decoration-muted-foreground/40">
                          {suggestion.original}
                        </p>
                      ) : null}
                      <p className="mt-1.5 rounded-xl bg-brand-soft px-2.5 py-2 text-[11.5px] leading-relaxed text-foreground">
                        {suggestion.rewritten}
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
          ) : null}

          {!hasQuestions && result.suggestions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">
              这条指令暂时没有生成可应用的修改，可以换一种说法或补充一些细节再试。
            </div>
          ) : null}
        </div>
      ) : null}

      {!loading && !result ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <Wand2 className="mx-auto size-6 text-primary" />
          <p className="mt-2 text-sm font-medium text-foreground">AI 改简历，一句话就够了</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            选择「直接改」让 AI 自主完成修改并保存，或切到「询问式」先确认细节、「只建议」自己决定是否应用。
          </p>
        </div>
      ) : null}
    </div>
  );
}
