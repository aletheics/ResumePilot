import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bot,
  Check,
  FileText,
  ListChecks,
  Loader2,
  MessageCircle,
  PencilLine,
  Send,
  Sparkles,
  Undo2,
  Upload,
  UserRound,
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

type ChatTurn = {
  id: string;
  instruction: string;
  mode: AssistantMode;
  answer?: string;
  result: AssistantResult | null;
  appliedIds: string[];
  snapshot: ResumeData | null;
  error?: string;
  templateText?: string;
  templateImage?: string;
};

function applyManySuggestions(suggestions: AiSuggestion[], sourceData: ResumeData) {
  let next = sourceData;
  const ids: string[] = [];
  for (const suggestion of suggestions) {
    const updated = applySuggestion(next, suggestion);
    if (updated) {
      next = updated;
      ids.push(suggestion.id);
    }
  }
  return { next, ids };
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
  const [answers, setAnswers] = useState('');
  const [answersLoading, setAnswersLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [showManual, setShowManual] = useState(false);
  const [manual, setManual] = useState({
    jobTitle: data.basics.jobTitle,
    availability: data.basics.availability,
    expectedCity: data.basics.expectedCity,
    expectedSalary: data.basics.expectedSalary,
    summary: data.basics.summary,
  });
  const dataRef = useRef(data);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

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

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, loading, answersLoading]);

  const currentMode = MODES.find((item) => item.id === mode) ?? MODES[0];
  const busy = loading || answersLoading || templateParsing;

  function updateTurn(id: string, patch: Partial<ChatTurn>) {
    setTurns((prev) => prev.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
  }

  function switchMode(next: AssistantMode) {
    if (next === mode) return;
    setMode(next);
  }

  function finishTurn(turnId: string, response: AssistantResult, autoApply: boolean) {
    const base = dataRef.current;
    let appliedIds: string[] = [];
    let snapshot: ResumeData | null = null;
    if (autoApply && response.suggestions.length > 0) {
      const { next, ids } = applyManySuggestions(response.suggestions, base);
      if (ids.length > 0) {
        snapshot = base;
        onApply(next);
        appliedIds = ids;
        toast.success(`AI 已自动应用 ${ids.length} 处修改并保存`);
      }
    }
    updateTurn(turnId, { result: response, appliedIds, snapshot });
    if (response.notice) toast.info(response.notice);
  }

  async function sendInstruction(override?: string) {
    const text = (override ?? instruction).trim();
    if (text.length < 2) {
      toast.error('请告诉 AI 你想怎么改简历');
      return;
    }
    if (busy) return;

    const turnId = crypto.randomUUID();
    const capturedTemplateText = templateText.trim() || undefined;
    const capturedTemplateImage = templateImage.trim() || undefined;
    setTurns((prev) => [
      ...prev,
      {
        id: turnId,
        instruction: text,
        mode,
        result: null,
        appliedIds: [],
        snapshot: null,
        templateText: capturedTemplateText,
        templateImage: capturedTemplateImage,
      },
    ]);
    // 发送后立刻清空输入框，继续修改时直接输入新要求即可，不用手动删除上一句
    setInstruction('');
    setAnswers('');
    setLoading(true);
    try {
      const response = await api.assistant({
        resume: dataRef.current,
        instruction: text,
        targetJob,
        mode,
        templateText: capturedTemplateText,
        templateImage: capturedTemplateImage,
      });
      if (response.questions && response.questions.length > 0) {
        updateTurn(turnId, { result: response });
        if (response.notice) toast.info(response.notice);
        return;
      }
      finishTurn(turnId, response, mode === 'auto');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'AI 改写失败，请稍后重试';
      updateTurn(turnId, { error: message });
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswers(turn: ChatTurn) {
    const answerText = answers.trim();
    if (!answerText) {
      toast.error('请先回答 AI 的问题，或换一句新要求重新提问');
      return;
    }
    if (busy) return;
    setAnswers('');
    updateTurn(turn.id, { answer: answerText });
    setAnswersLoading(true);
    try {
      const response = await api.assistant({
        resume: dataRef.current,
        instruction: turn.instruction,
        targetJob,
        mode: turn.mode,
        templateText: turn.templateText,
        templateImage: turn.templateImage,
        answers: answerText,
      });
      finishTurn(turn.id, response, true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'AI 改写失败，请稍后重试';
      updateTurn(turn.id, { error: message });
      toast.error(message);
    } finally {
      setAnswersLoading(false);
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
    void sendInstruction();
  }

  function applyOne(turnId: string, suggestion: AiSuggestion) {
    const turn = turns.find((item) => item.id === turnId);
    if (!turn) return;
    const base = dataRef.current;
    const updated = applySuggestion(base, suggestion);
    if (!updated) {
      toast.error('无法定位到对应简历条目，请回到「写简历」手动修改');
      return;
    }
    onApply(updated);
    updateTurn(turnId, {
      snapshot: turn.snapshot ?? base,
      appliedIds: [...turn.appliedIds, suggestion.id],
    });
    toast.success('已应用并保存');
  }

  function applyAll(turnId: string) {
    const turn = turns.find((item) => item.id === turnId);
    if (!turn?.result) return;
    const pending = turn.result.suggestions.filter((item) => !turn.appliedIds.includes(item.id));
    if (pending.length === 0) return;
    const base = dataRef.current;
    const { next, ids } = applyManySuggestions(pending, base);
    if (ids.length === 0) return;
    onApply(next);
    updateTurn(turnId, {
      snapshot: turn.snapshot ?? base,
      appliedIds: [...turn.appliedIds, ...ids],
    });
    toast.success(`已应用 ${ids.length} 处修改并保存`);
  }

  function handleUndo(turn: ChatTurn) {
    if (!turn.snapshot) return;
    onApply(turn.snapshot);
    updateTurn(turn.id, { snapshot: null, appliedIds: [] });
    toast.success('已撤销本次 AI 修改');
  }

  function handleSaveManual() {
    onApply({ ...dataRef.current, basics: { ...dataRef.current.basics, ...manual } });
    toast.success('已保存手动修改');
  }

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <div className="flex-none">
        <h2 className="flex items-center gap-1.5 text-lg font-semibold text-foreground">
          <Sparkles className="size-4 text-primary" />
          AI 改简历助手
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          像聊天一样一句话告诉 AI 你想怎么改，支持连续多轮修改；发送后输入框会自动清空。
        </p>
      </div>

      {/* 模式切换 */}
      <div className="grid flex-none grid-cols-3 gap-1 rounded-2xl border border-border/70 bg-secondary/60 p-1">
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
      <div className="flex flex-none items-start justify-between gap-2 rounded-xl bg-brand-soft px-3 py-2">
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
        <div className="flex-none space-y-2.5 rounded-2xl border border-border/70 bg-card p-3">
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

      {/* 对话记录 */}
      <div
        ref={listRef}
        className="scrollbar-none flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1"
        aria-live="polite"
      >
        {turns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-6 text-center">
            <Wand2 className="mx-auto size-6 text-primary" />
            <p className="mt-2 text-sm font-medium text-foreground">AI 改简历，像聊天一样简单</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              点一句示例直接开始，或在下方输入框输入你的修改要求，改完还能继续追问。
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() => void sendInstruction(prompt)}
                  className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:bg-brand-soft hover:text-primary disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn, index) => {
            const isLast = index === turns.length - 1;
            const pendingMain = loading && isLast;
            const pendingAnswer = answersLoading && isLast;
            const hasQuestions = Boolean(turn.result?.questions && turn.result.questions.length > 0);
            const waitingAnswer = hasQuestions && !turn.answer;
            const autoApplied =
              turn.mode === 'auto' ||
              (turn.mode === 'ask' && Boolean(turn.answer) && turn.appliedIds.length > 0);
            return (
              <div key={turn.id} className="space-y-2">
                {/* 用户消息 */}
                <div className="flex items-start justify-end gap-2">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3 py-2 text-[12px] leading-relaxed break-words text-primary-foreground shadow-soft">
                    {turn.instruction}
                  </div>
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                    <UserRound className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
                {turn.answer ? (
                  <div className="flex items-start justify-end gap-2">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary/90 px-3 py-2 text-[12px] leading-relaxed break-words text-primary-foreground">
                      我的回答：{turn.answer}
                    </div>
                  </div>
                ) : null}

                {/* AI 消息 */}
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-white">
                    <Bot className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {pendingMain || pendingAnswer ? (
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-brand-soft/70 px-3 py-2 text-[12px] text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                        {pendingAnswer ? 'AI 正在根据你的回答修改简历…' : 'AI 正在思考并处理…'}
                      </div>
                    ) : turn.error ? (
                      <div className="rounded-2xl rounded-tl-sm border border-destructive/25 bg-destructive/5 px-3 py-2 text-[12px] leading-relaxed text-destructive">
                        {turn.error}
                      </div>
                    ) : turn.result ? (
                      <>
                        {turn.result.reply ? (
                          <div className="rounded-2xl rounded-tl-sm border border-border bg-brand-soft/70 px-3 py-2 text-[12px] leading-relaxed text-foreground">
                            {turn.result.reply}
                            {turn.result.notice ? (
                              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                                {turn.result.notice}
                              </p>
                            ) : null}
                          </div>
                        ) : null}

                        {waitingAnswer ? (
                          <div className="space-y-2.5 rounded-2xl border border-border bg-card p-3">
                            <div>
                              <p className="text-xs font-semibold text-foreground">AI 想先确认这些细节</p>
                              <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[11.5px] leading-relaxed text-foreground/85">
                                {turn.result.questions?.map((question) => (
                                  <li key={question}>{question}</li>
                                ))}
                              </ol>
                            </div>
                            <Textarea
                              value={answers}
                              onChange={(event) => setAnswers(event.target.value)}
                              rows={3}
                              placeholder="逐条回答上面的问题，例如：1. 我主要负责… 2. 指标提升了… 3. 希望更正式"
                              className="resize-y bg-card text-[12px] leading-relaxed"
                              aria-label="回答 AI 的问题"
                            />
                            <Button
                              type="button"
                              disabled={busy}
                              onClick={() => void submitAnswers(turn)}
                              className="h-8 w-full rounded-full bg-gradient-cta text-xs font-medium text-white shadow-cta hover:brightness-[1.04]"
                            >
                              {busy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Wand2 className="size-3.5" />
                              )}
                              提交回答并修改简历
                            </Button>
                          </div>
                        ) : null}

                        {!hasQuestions && turn.result.suggestions.length > 0 ? (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[11.5px] font-medium text-foreground">
                                {autoApplied
                                  ? `AI 已自动应用 ${turn.appliedIds.length} 处修改`
                                  : `改写建议（${turn.appliedIds.length}/${turn.result.suggestions.length} 已应用）`}
                              </p>
                              <div className="flex items-center gap-1">
                                {turn.snapshot && turn.appliedIds.length > 0 ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-2 text-[11px]"
                                    onClick={() => handleUndo(turn)}
                                  >
                                    <Undo2 className="size-3" />
                                    撤销本次
                                  </Button>
                                ) : null}
                                {turn.mode === 'suggest' ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 px-2 text-[11px]"
                                    onClick={() => applyAll(turn.id)}
                                    disabled={turn.appliedIds.length >= turn.result.suggestions.length}
                                  >
                                    全部应用
                                  </Button>
                                ) : null}
                              </div>
                            </div>
                            <ul className="space-y-2">
                              {turn.result.suggestions.map((suggestion) => {
                                const applied = turn.appliedIds.includes(suggestion.id);
                                return (
                                  <li
                                    key={suggestion.id}
                                    className={cn(
                                      'rounded-2xl border bg-card p-2.5',
                                      applied ? 'border-primary/40 bg-brand-soft/40' : 'border-border',
                                    )}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex min-w-0 flex-wrap items-center gap-1">
                                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-medium text-foreground/80">
                                          {suggestionLabel(suggestion)}
                                        </span>
                                        <PriorityBadge priority={suggestion.priority} />
                                      </div>
                                      {turn.mode === 'suggest' ? (
                                        <Button
                                          size="sm"
                                          variant={applied ? 'ghost' : 'default'}
                                          className="h-6 shrink-0 px-2 text-[11px]"
                                          disabled={applied}
                                          onClick={() => applyOne(turn.id, suggestion)}
                                        >
                                          {applied ? (
                                            <>
                                              <Check className="size-3" />
                                              已应用
                                            </>
                                          ) : (
                                            '应用'
                                          )}
                                        </Button>
                                      ) : (
                                        <span
                                          className={cn(
                                            'inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                                            applied
                                              ? 'bg-mint-light text-success'
                                              : 'bg-secondary text-muted-foreground',
                                          )}
                                        >
                                          {applied ? (
                                            <>
                                              <Check className="size-2.5" />
                                              已修改
                                            </>
                                          ) : (
                                            '未应用'
                                          )}
                                        </span>
                                      )}
                                    </div>
                                    {suggestion.original ? (
                                      <p className="mt-2 rounded-xl bg-secondary px-2.5 py-1.5 text-[11px] leading-relaxed text-muted-foreground line-through decoration-muted-foreground/40">
                                        {suggestion.original}
                                      </p>
                                    ) : null}
                                    <p className="mt-1.5 rounded-xl bg-brand-soft px-2.5 py-1.5 text-[11px] leading-relaxed text-foreground">
                                      {suggestion.rewritten}
                                    </p>
                                    {suggestion.reason ? (
                                      <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
                                        为什么：{suggestion.reason}
                                      </p>
                                    ) : null}
                                  </li>
                                );
                              })}
                            </ul>
                          </>
                        ) : null}

                        {!hasQuestions && turn.result.suggestions.length === 0 ? (
                          <div className="rounded-2xl rounded-tl-sm border border-dashed border-border bg-card px-3 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
                            这条指令暂时没有生成可应用的修改，可以换一种说法或补充一些细节再试。
                          </div>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 对话输入框 */}
      <form
        onSubmit={handleAsk}
        className="flex-none space-y-2 rounded-2xl border border-border/70 bg-card p-2.5 shadow-soft"
      >
        {turns.length > 0 ? (
          <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={busy}
                onClick={() => void sendInstruction(prompt)}
                className="shrink-0 rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-[10.5px] whitespace-nowrap text-muted-foreground transition-colors hover:border-primary/40 hover:bg-brand-soft hover:text-primary disabled:opacity-60"
              >
                {prompt}
              </button>
            ))}
          </div>
        ) : null}

        <Textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void sendInstruction();
            }
          }}
          placeholder="输入修改要求，按 Enter 发送，Shift + Enter 换行，例如：把实习经历改得更量化…"
          rows={2}
          className="resize-none bg-secondary/30 text-[12.5px] leading-relaxed"
          aria-label="告诉 AI 你想怎么改简历"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowTemplate((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <FileText className="size-3.5" />
              {showTemplate ? '收起参考模板' : '参考模板'}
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
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10.5px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-brand-soft disabled:opacity-60"
            >
              {templateParsing ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Upload className="size-3" />
              )}
              {templateParsing ? '解析中…' : '上传模板'}
            </button>
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="h-8 rounded-full bg-gradient-cta px-3.5 text-xs font-medium text-white shadow-cta hover:brightness-[1.04]"
          >
            {busy ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
            {loading || answersLoading ? '处理中…' : '发送'}
          </Button>
        </div>

        {templateFileName ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-2.5 py-2 text-[11px] text-muted-foreground">
            {templateImage ? (
              <img
                src={templateImage}
                alt="模板图片预览"
                className="h-10 w-14 shrink-0 rounded-md object-cover"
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
            rows={3}
            placeholder="也可直接粘贴模板结构 / 要求；支持上传图片（PNG/JPG/WebP）、PDF、Word(.docx)、TXT/MD/JSON/CSV，AI 会参考模板改写你的真实经历，不会编造内容"
            className="resize-y bg-card text-[11.5px] leading-relaxed"
            aria-label="参考模板或格式要求"
          />
        ) : null}
      </form>
    </div>
  );
}
