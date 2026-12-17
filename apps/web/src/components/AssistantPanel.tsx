import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  FileText,
  ListChecks,
  Loader2,
  MessageCircle,
  Paperclip,
  Plus,
  Send,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  UserRound,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AiSettingsDialog } from '@/components/AiSettingsDialog';
import { ProviderIcon } from '@/components/ProviderIcon';
import { api, ApiError } from '../lib/api';
import { providerFromModel } from '../lib/providers';
import { applySuggestion, deleteResumeContentByInstruction } from '../lib/resume';
import {
  SECTION_LABELS,
  type AiSettingsView,
  type AiSuggestion,
  type AssistantMode,
  type AssistantResult,
  type ResumeData,
} from '../types/resume';
import { cn } from '@/lib/utils';

const MODELS_CACHE_KEY = 'resumepilot.ai.models';

const MODES: Array<{
  id: AssistantMode;
  label: string;
  hint: string;
  icon: typeof Wand2;
}> = [
  {
    id: 'auto',
    label: '直接改',
    hint: 'AI 会根据你的要求直接修改简历并自动保存',
    icon: Wand2,
  },
  {
    id: 'ask',
    label: '询问式',
    hint: 'AI 先反问 2-3 个问题确认细节，再根据你的回答修改简历并保存',
    icon: MessageCircle,
  },
  {
    id: 'suggest',
    label: '只建议',
    hint: 'AI 只列出改写建议，不会改动简历，由你逐条决定是否应用',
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
  localDelete?: boolean;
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

function readCachedModels(baseUrl: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(MODELS_CACHE_KEY) ?? 'null') as {
      baseUrl?: string;
      models?: unknown;
    } | null;
    if (raw && raw.baseUrl === baseUrl && Array.isArray(raw.models)) {
      return raw.models.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
  } catch {
    /* 忽略本地缓存异常 */
  }
  return [];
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

  const [settings, setSettings] = useState<AiSettingsView | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelChoices, setModelChoices] = useState<string[]>([]);
  const [savingModel, setSavingModel] = useState(false);
  const [openMenu, setOpenMenu] = useState<'mode' | 'model' | 'attach' | null>(null);

  const dataRef = useRef(data);
  const listRef = useRef<HTMLDivElement>(null);
  const menuRootRef = useRef<HTMLDivElement>(null);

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

  const refreshModelInfo = useCallback(async () => {
    try {
      const res = await api.getAiSettings();
      setSettings(res.settings);
      const cached = readCachedModels(res.settings.baseUrl);
      // 只有在用户没有自己的 Key 时才把共享模型列进可选列表，避免点了没反应
      const sharedModel =
        !res.settings.hasApiKey && res.settings.shared.enabled ? res.settings.shared.model : '';
      setModelChoices(
        Array.from(
          new Set([
            ...(res.settings.model ? [res.settings.model] : []),
            ...(sharedModel ? [sharedModel] : []),
            ...cached,
          ]),
        ),
      );
    } catch {
      /* 读取模型配置失败时保持未配置状态 */
    }
  }, []);

  useEffect(() => {
    void refreshModelInfo();
  }, [refreshModelInfo]);

  useEffect(() => {
    if (!openMenu) return;
    function handlePointerDown(event: PointerEvent) {
      if (menuRootRef.current && !menuRootRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenMenu(null);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, loading, answersLoading]);

  const currentMode = MODES.find((item) => item.id === mode) ?? MODES[0];
  const busy = loading || answersLoading || templateParsing;

  /**
   * 模型按钮的文案：优先显示用户自己配置的模型；
   * 没配 Key 时显示平台共享模型，并标出剩余次数，避免被误认为「未配置」。
   */
  const modelLabel = settings?.model
    ? settings.model
    : settings?.shared.enabled
      ? `${settings.shared.model}（平台）`
      : '未配置模型';

  /** 当前生效模型的厂商：先看模型名，再退回 Base URL，用于显示品牌图标 */
  const activeProvider = providerFromModel(
    settings?.model || (settings?.shared.enabled ? settings.shared.model : '') || '',
    settings?.baseUrl || '',
  );

  function updateTurn(id: string, patch: Partial<ChatTurn>) {
    setTurns((prev) => prev.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
  }

  async function changeModel(name: string) {
    if (!settings || savingModel) return;
    if (name === settings.model) {
      setOpenMenu(null);
      return;
    }
    setSavingModel(true);
    try {
      const saved = await api.saveAiSettings({ baseUrl: settings.baseUrl, model: name });
      setSettings(saved.settings);
      setModelChoices((prev) => Array.from(new Set([saved.settings.model, ...prev])));
      setOpenMenu(null);
      toast.success(`已切换模型：${name}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '切换模型失败，请重试');
    } finally {
      setSavingModel(false);
    }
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

  async function sendInstruction() {
    const text = instruction.trim();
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
    // 发送后立即清空输入框，继续修改时直接输入新要求，无需手动删除上一句
    setInstruction('');
    setAnswers('');

    // 「删除联系方式 / 教育背景 / 专业技能 / 荣誉奖项」等删除指令直接本地执行并保存
    const deletion = deleteResumeContentByInstruction(dataRef.current, text);
    if (deletion) {
      const beforeDelete = dataRef.current;
      onApply(deletion.data);
      updateTurn(turnId, {
        result: {
          reply: `已删除并保存：${deletion.removed.join('、')}`,
          suggestions: [],
          provider: 'mock',
        },
        appliedIds: [],
        snapshot: beforeDelete,
        localDelete: true,
      });
      return;
    }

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
      toast.error('请先回答 AI 的问题');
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
    <div className="flex flex-col gap-2 lg:h-full lg:min-h-0">
      <div className="flex flex-none items-center justify-between gap-2 px-0.5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <Sparkles className="size-4 text-primary" />
          AI 改简历助手
        </h2>
        <button
          type="button"
          onClick={() => setShowManual((prev) => !prev)}
          aria-label="手动微调基本信息"
          title="手动微调基本信息"
          className={cn(
            'flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-primary',
            showManual && 'bg-brand-soft text-primary',
          )}
        >
          <SlidersHorizontal className="size-4" />
        </button>
      </div>

      {showManual ? (
        <div className="flex-none space-y-2.5 rounded-2xl border border-border/70 bg-card p-3">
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
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-10 text-center">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-brand text-white">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <p className="text-[13px] text-muted-foreground">今天想怎么改简历？</p>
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
                      {turn.answer}
                    </div>
                  </div>
                ) : null}

                <div className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-white">
                    <Bot className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    {pendingMain || pendingAnswer ? (
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-brand-soft/70 px-3 py-2 text-[12px] text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                        正在处理…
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

                        {turn.localDelete && turn.snapshot ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            onClick={() => handleUndo(turn)}
                          >
                            <Undo2 className="size-3" />
                            撤销本次删除
                          </Button>
                        ) : null}

                        {waitingAnswer ? (
                          <div className="space-y-2.5 rounded-2xl border border-border bg-card p-3">
                            <ol className="list-decimal space-y-1 pl-4 text-[11.5px] leading-relaxed text-foreground/85">
                              {turn.result.questions?.map((question) => (
                                <li key={question}>{question}</li>
                              ))}
                            </ol>
                            <Textarea
                              value={answers}
                              onChange={(event) => setAnswers(event.target.value)}
                              rows={3}
                              placeholder="回答上面的问题…"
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
                                <Send className="size-3.5" />
                              )}
                              提交回答
                            </Button>
                          </div>
                        ) : null}

                        {!hasQuestions && turn.result.suggestions.length > 0 ? (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[11.5px] font-medium text-foreground">
                                {autoApplied
                                  ? `已自动应用 ${turn.appliedIds.length} 处修改`
                                  : `改写建议（${turn.appliedIds.length}/${turn.result.suggestions.length}）`}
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
                                    撤销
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
                                        {suggestion.reason}
                                      </p>
                                    ) : null}
                                  </li>
                                );
                              })}
                            </ul>
                          </>
                        ) : null}

                        {!hasQuestions &&
                        turn.result.suggestions.length === 0 &&
                        !turn.localDelete ? (
                          <div className="rounded-2xl rounded-tl-sm border border-dashed border-border bg-card px-3 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
                            没有生成可应用的修改，换个说法试试。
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

      {/* 对话输入框：模式 / 模型选择在左下，发送按钮在右侧 */}
      <form
        onSubmit={handleAsk}
        className="flex-none rounded-2xl border border-border/80 bg-card shadow-card transition-colors focus-within:border-primary/50"
      >
        <Textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void sendInstruction();
            }
          }}
          placeholder="给 AI 发送消息，修改你的简历…"
          rows={2}
          className="scrollbar-thin max-h-[148px] min-h-[66px] resize-none overflow-y-auto border-0 bg-transparent px-3 pt-2.5 pb-1 text-[12.5px] leading-relaxed shadow-none focus-visible:ring-0"
          aria-label="告诉 AI 你想怎么改简历"
        />

        <div ref={menuRootRef} className="flex items-center justify-between gap-2 px-2 pb-2">
          <div className="flex min-w-0 items-center gap-0.5">
            {/* 附件菜单（参考 Claude / TRAE 的输入框：左侧 + 号弹出上传入口） */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openMenu === 'attach'}
                aria-label="添加附件"
                title="添加附件"
                onClick={() => setOpenMenu((prev) => (prev === 'attach' ? null : 'attach'))}
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
                  openMenu === 'attach' && 'bg-secondary text-foreground',
                )}
              >
                <Plus className="size-4" />
              </button>
              {openMenu === 'attach' ? (
                <div
                  role="menu"
                  className="absolute bottom-full left-0 z-40 mb-1.5 w-56 rounded-xl border border-border bg-card p-1 shadow-panel"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={templateParsing}
                    onClick={() => {
                      setOpenMenu(null);
                      templateFileRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[12px] text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
                  >
                    {templateParsing ? (
                      <Loader2 className="size-3.5 shrink-0 animate-spin" />
                    ) : (
                      <Paperclip className="size-3.5 shrink-0" />
                    )}
                    <span className="flex-1">上传附件</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">图片 / PDF / Word</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      setShowTemplate((prev) => !prev);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[12px] text-foreground transition-colors hover:bg-secondary"
                  >
                    <FileText className="size-3.5 shrink-0" />
                    <span className="flex-1">粘贴参考格式</span>
                    {showTemplate ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
                  </button>
                  <div className="my-1 h-px bg-border" />
                  <p className="px-2 py-1 text-[10px] leading-relaxed text-muted-foreground">
                    附件会作为这次改写要求的参考，不写入简历。
                  </p>
                </div>
              ) : null}
            </div>

            {/* 模式选择 */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openMenu === 'mode'}
                title={currentMode.hint}
                onClick={() => setOpenMenu((prev) => (prev === 'mode' ? null : 'mode'))}
                className="inline-flex h-7 max-w-[104px] items-center gap-1 rounded-lg px-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <currentMode.icon className="size-3.5 shrink-0" />
                <span className="truncate">{currentMode.label}</span>
                <ChevronDown className="size-3 shrink-0 opacity-60" />
              </button>
              {openMenu === 'mode' ? (
                <div
                  role="menu"
                  className="absolute bottom-full left-0 z-40 mb-1.5 w-40 rounded-xl border border-border bg-card p-1 shadow-panel"
                >
                  {MODES.map((item) => {
                    const Icon = item.icon;
                    const active = mode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        title={item.hint}
                        onClick={() => {
                          setMode(item.id);
                          setOpenMenu(null);
                        }}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition-colors',
                          active
                            ? 'bg-brand-soft text-primary'
                            : 'text-foreground hover:bg-secondary',
                        )}
                      >
                        <Icon className="size-3.5 shrink-0" />
                        <span className="flex-1">{item.label}</span>
                        {active ? <Check className="size-3.5 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* 已附带的文件 / 模板入口用小标识提示，不占宽度 */}
            <button
              type="button"
              onClick={() => setShowTemplate((prev) => !prev)}
              aria-label="参考模板"
              title="参考模板 / 格式要求"
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-primary',
                showTemplate && 'bg-brand-soft text-primary',
              )}
            >
              <FileText className="size-3.5" />
            </button>
            <input
              ref={templateFileRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.pdf,.docx,.doc,.txt,.md,.markdown,.json,.csv,.html,.htm"
              className="hidden"
              onChange={(event) => void handleTemplateFile(event)}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {/* 模型选择：图标 + 厂商 / 模型名，点开是模型列表 */}
            <div className="relative min-w-0">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openMenu === 'model'}
                aria-label={`当前模型：${modelLabel}`}
                title={`当前模型：${modelLabel}`}
                onClick={() => {
                  if (openMenu !== 'model') void refreshModelInfo();
                  setOpenMenu((prev) => (prev === 'model' ? null : 'model'));
                }}
                className="inline-flex h-7 max-w-[168px] items-center gap-1.5 rounded-lg px-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <span className="flex size-4 shrink-0 items-center justify-center rounded-[5px] bg-secondary">
                  <ProviderIcon provider={activeProvider.id} size={12} />
                </span>
                <span className="truncate">{modelLabel}</span>
                <ChevronDown className="size-3 shrink-0 opacity-60" />
              </button>
              {openMenu === 'model' ? (
                <div
                  role="menu"
                  className="absolute right-0 bottom-full left-auto z-40 mb-1.5 w-60 rounded-xl border border-border bg-card p-1 shadow-panel"
                >
                  {modelChoices.length > 0 ? (
                    modelChoices.map((name) => {
                      const isShared =
                        settings?.shared.enabled && name === settings.shared.model && !settings.hasApiKey;
                      const active = isShared || (!isShared && settings?.model === name);
                      const provider = providerFromModel(
                        name,
                        isShared ? '' : (settings?.baseUrl ?? ''),
                      );
                      return (
                        <button
                          key={name}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          disabled={savingModel}
                          onClick={() => {
                            if (isShared) {
                              // 平台共享模型不需要写入用户配置，直接用即可
                              setOpenMenu(null);
                              return;
                            }
                            void changeModel(name);
                          }}
                          className={cn(
                            'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition-colors disabled:opacity-60',
                            active
                              ? 'bg-brand-soft text-primary'
                              : 'text-foreground hover:bg-secondary',
                          )}
                        >
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-secondary">
                            <ProviderIcon provider={provider.id} size={14} color={provider.color} />
                          </span>
                          <span className="min-w-0 flex-1 truncate">{name}</span>
                          {isShared ? (
                            <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                              平台
                            </span>
                          ) : null}
                          {active ? <Check className="size-3.5 shrink-0" /> : null}
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-2 py-1.5 text-[11px] text-muted-foreground">暂无可用模型</p>
                  )}
                  <div className="my-1 h-px bg-border" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      // 直接在当前页弹出配置，不再跳到 /ai 页面
                      setSettingsOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-foreground transition-colors hover:bg-secondary"
                  >
                    <SlidersHorizontal className="size-3.5 shrink-0" />
                    模型设置…
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={busy || !instruction.trim()}
              aria-label={loading || answersLoading ? 'AI 正在处理' : '发送'}
              title="发送（Enter）"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-cta text-white shadow-cta transition-[filter] hover:brightness-[1.04] disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
            >
              {loading || answersLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowUp className="size-4" />
              )}
            </button>
          </div>
        </div>

        {templateFileName ? (
          <div className="mx-2 mb-2 flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-2.5 py-2 text-[11px] text-muted-foreground">
            {templateImage ? (
              <img
                src={templateImage}
                alt="模板图片预览"
                className="h-10 w-14 shrink-0 rounded-md object-cover"
              />
            ) : (
              <FileText className="size-4 shrink-0 text-primary" />
            )}
            <span className="min-w-0 flex-1 truncate">{templateFileName}</span>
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
          <div className="px-2 pb-2">
            <Textarea
              value={templateText}
              onChange={(event) => setTemplateText(event.target.value)}
              rows={3}
              placeholder="粘贴模板结构或格式要求…"
              className="resize-y bg-card text-[11.5px] leading-relaxed"
              aria-label="参考模板或格式要求"
            />
          </div>
        ) : null}
      </form>

      {/* 模型配置弹窗：保存后立即刷新助手里的模型状态，不需要离开编辑器 */}
      <AiSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSaved={(next) => {
          setSettings(next);
          void refreshModelInfo();
        }}
      />
    </div>
  );
}
