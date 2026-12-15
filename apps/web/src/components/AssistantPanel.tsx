import { useState, type FormEvent } from 'react';
import { Bot, Check, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '../lib/api';
import { applySuggestion } from '../lib/resume';
import { SECTION_LABELS, type AiSuggestion, type AssistantResult, type ResumeData } from '../types/resume';
import { cn } from '@/lib/utils';

const QUICK_PROMPTS = [
  '帮我把实习和项目成果写得更量化',
  '把自我评价改得更精炼、更有针对性',
  '突出项目经历里的职责和结果',
  '帮我检查并补充技能关键词',
];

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
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  async function ask(event?: FormEvent) {
    event?.preventDefault();
    const text = instruction.trim();
    if (text.length < 2) {
      toast.error('请告诉 AI 你想怎么改简历');
      return;
    }
    setLoading(true);
    try {
      const response = await api.assistant({ resume: data, instruction: text, targetJob });
      setResult(response);
      setAppliedIds([]);
      if (response.provider === 'mock') {
        toast.info('当前为本地规则改写，配置 AI Key 后可获得更自然的改写');
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'AI 改写失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }

  function applyOne(suggestion: AiSuggestion) {
    const updated = applySuggestion(data, suggestion);
    if (!updated) {
      toast.error('该建议对应的简历条目已不存在，请回到「写简历」检查');
      return;
    }
    onApply(updated);
    setAppliedIds((prev) => [...prev, suggestion.id]);
    toast.success('已应用并保存');
  }

  function applyAll() {
    if (!result) return;
    const pending = result.suggestions.filter((item) => !appliedIds.includes(item.id));
    if (pending.length === 0) return;
    let next = data;
    const ids: string[] = [];
    for (const suggestion of pending) {
      const updated = applySuggestion(next, suggestion);
      if (updated) {
        next = updated;
        ids.push(suggestion.id);
      }
    }
    if (ids.length === 0) {
      toast.error('这些建议对应的简历条目已不存在，请回到「写简历」检查');
      return;
    }
    onApply(next);
    setAppliedIds((prev) => [...prev, ...ids]);
    toast.success(`已应用 ${ids.length} 条改写并保存`);
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-1.5 text-lg font-semibold text-foreground">
          <Sparkles className="size-4 text-primary" />
          AI 改简历助手
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          用一句话告诉 AI 你想怎么改，例如「把实习经历写得更量化」。AI 会给出逐条改写建议，确认后一键应用到简历。
        </p>
      </div>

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

      <form onSubmit={(event) => void ask(event)} className="space-y-2.5">
        <Textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          placeholder="例如：帮我把第一段实习经历改得更有数据感，语气更专业…"
          rows={3}
          className="resize-y bg-white text-xs leading-relaxed"
          aria-label="告诉 AI 你想怎么改简历"
        />
        <Button
          type="submit"
          disabled={loading}
          className="h-9 w-full rounded-full bg-gradient-cta text-[13px] font-medium text-white shadow-cta hover:brightness-[1.04]"
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Wand2 className="size-4" />
          )}
          {loading ? 'AI 正在改写…' : '让 AI 帮我改简历'}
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

          {result.suggestions.length > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-foreground">
                  改写建议（{appliedIds.length}/{result.suggestions.length} 已应用）
                </p>
                <Button size="sm" variant="outline" onClick={applyAll} disabled={appliedIds.length >= result.suggestions.length}>
                  全部应用
                </Button>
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
                            {SECTION_LABELS[suggestion.section]}
                          </span>
                          <PriorityBadge priority={suggestion.priority} />
                        </div>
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
        </div>
      ) : null}

      {!loading && !result ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center">
          <Wand2 className="mx-auto size-6 text-primary" />
          <p className="mt-2 text-sm font-medium text-foreground">AI 改简历，一句话就够了</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            输入你的想法，AI 会结合当前简历内容生成可直接应用的改写建议；不会编造你没有的经历。
          </p>
        </div>
      ) : null}
    </div>
  );
}
