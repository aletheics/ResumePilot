import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileJson,
  FileText,
  ListChecks,
  Loader2,
  Palette,
  PencilLine,
  Share2,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { CheckContent } from '../components/CheckPanel';
import { ResumeForm } from '../components/ResumeForm';
import { ResumePreview } from '../components/ResumePreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, ApiError } from '../lib/api';
import { checkResume } from '../lib/ats';
import { downloadTextFile, resumeToMarkdown } from '../lib/completeness';
import { cn } from '@/lib/utils';
import { TEMPLATE_LABELS, type ResumeData, type TemplateId } from '../types/resume';

type EditorMode = 'write' | 'design' | 'check' | 'share';

const MODES: Array<{ id: EditorMode; label: string; icon: typeof PencilLine }> = [
  { id: 'write', label: '写简历', icon: PencilLine },
  { id: 'design', label: '设计', icon: Palette },
  { id: 'check', label: '检查', icon: ListChecks },
  { id: 'share', label: '分享', icon: Share2 },
];

const TEMPLATE_META: Record<TemplateId, { name: string; tags: string; desc: string }> = {
  classic: {
    name: TEMPLATE_LABELS.classic,
    tags: '单栏 · ATS 友好',
    desc: '结构清晰，信息层级明确，适合绝大多数校招和实习岗位。',
  },
  'two-column': {
    name: TEMPLATE_LABELS['two-column'],
    tags: '双栏 · 信息密度高',
    desc: '左侧放基本信息、教育背景和技能，右侧展开实习与项目经历。',
  },
  modern: {
    name: TEMPLATE_LABELS.modern,
    tags: '单栏 · 现代极简',
    desc: '细线分隔与大留白，视觉轻量，适合设计与产品方向。',
  },
};

const TEMPLATE_ORDER: TemplateId[] = ['classic', 'two-column', 'modern'];

function TemplateThumb({ template }: { template: TemplateId }) {
  if (template === 'two-column') {
    return (
      <div className="flex h-32 w-full overflow-hidden rounded-lg border border-border bg-white p-2">
        <div className="flex w-[32%] flex-col gap-1 rounded-sm bg-[#F2F2FA] p-1.5">
          <div className="h-2 w-3/4 rounded bg-[#6254F5]/70" />
          <div className="h-1 w-full rounded bg-[#D5D5E2]" />
          <div className="h-1 w-5/6 rounded bg-[#D5D5E2]" />
          <div className="mt-1 h-1 w-2/3 rounded bg-[#9690FF]/60" />
          <div className="h-1 w-full rounded bg-[#D5D5E2]" />
        </div>
        <div className="flex flex-1 flex-col gap-1 p-1.5">
          <div className="h-1.5 w-1/3 rounded bg-[#6254F5]/60" />
          <div className="h-1 w-full rounded bg-[#E3E3EE]" />
          <div className="h-1 w-5/6 rounded bg-[#E3E3EE]" />
          <div className="mt-1 h-1.5 w-2/5 rounded bg-[#6254F5]/60" />
          <div className="h-1 w-full rounded bg-[#E3E3EE]" />
          <div className="h-1 w-11/12 rounded bg-[#E3E3EE]" />
        </div>
      </div>
    );
  }
  if (template === 'modern') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="h-2.5 w-2/5 rounded bg-[#252640]" />
        <div className="h-1 w-1/3 rounded bg-[#D5D5E2]" />
        <div className="mt-1.5 h-px w-full bg-[#EAEAF2]" />
        <div className="h-1 w-1/4 rounded bg-[#9690FF]/70" />
        <div className="h-1 w-full rounded bg-[#E3E3EE]" />
        <div className="h-1 w-5/6 rounded bg-[#E3E3EE]" />
        <div className="mt-1 h-px w-full bg-[#EAEAF2]" />
        <div className="h-1 w-1/4 rounded bg-[#9690FF]/70" />
        <div className="h-1 w-11/12 rounded bg-[#E3E3EE]" />
      </div>
    );
  }
  return (
    <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
      <div className="h-2.5 w-1/2 rounded bg-[#252640]" />
      <div className="h-1 w-1/3 rounded bg-[#D5D5E2]" />
      <div className="mt-1 flex items-center gap-1">
        <div className="h-2 w-0.5 rounded bg-[#6254F5]" />
        <div className="h-1.5 w-1/4 rounded bg-[#6254F5]/70" />
      </div>
      <div className="h-1 w-full rounded bg-[#E3E3EE]" />
      <div className="h-1 w-5/6 rounded bg-[#E3E3EE]" />
      <div className="flex items-center gap-1">
        <div className="h-2 w-0.5 rounded bg-[#6254F5]" />
        <div className="h-1.5 w-1/4 rounded bg-[#6254F5]/70" />
      </div>
      <div className="h-1 w-full rounded bg-[#E3E3EE]" />
      <div className="h-1 w-2/3 rounded bg-[#E3E3EE]" />
    </div>
  );
}

export function EditorPage() {
  const { resumeId = '' } = useParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState<EditorMode>('write');
  const [title, setTitle] = useState('');
  const [targetJob, setTargetJob] = useState('');
  const [data, setData] = useState<ResumeData | null>(null);
  const [template, setTemplate] = useState<TemplateId>('classic');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const atsReport = useMemo(() => (data ? checkResume(data) : null), [data]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .getResume(resumeId)
      .then((result) => {
        if (cancelled) return;
        setTitle(result.resume.title);
        setTargetJob(result.resume.targetJob);
        setTemplate(result.resume.template ?? 'classic');
        setData(result.resume.data);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof ApiError ? error.message : '加载简历失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resumeId]);

  const save = async (options: { silent?: boolean } = {}): Promise<boolean> => {
    if (!data) return false;
    setSaving(true);
    try {
      const result = await api.updateResume(resumeId, { title, targetJob, template, data });
      setTitle(result.resume.title);
      setTargetJob(result.resume.targetJob);
      setTemplate(result.resume.template ?? 'classic');
      setData(result.resume.data);
      if (!options.silent) toast.success('已保存到本地 JSON 数据库');
      return true;
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '保存失败，请检查后端是否启动');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveRef.current();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  async function handleTemplateChange(next: TemplateId) {
    setTemplate(next);
    try {
      await api.updateResume(resumeId, { template: next });
      toast.success(`已切换模板：${TEMPLATE_LABELS[next]}`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '模板保存失败');
    }
  }

  async function goToAi() {
    const ok = await save({ silent: true });
    if (ok) navigate(`/resumes/${resumeId}/ai`);
    else toast.error('请先保存简历，再进入 AI 优化');
  }

  function handleGoFix(path: string) {
    setMode('write');
    window.setTimeout(() => {
      const element = document.getElementById(`ats-${path.replaceAll('.', '-')}`);
      if (!element) return;
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const focusTarget = element.matches('input, textarea')
        ? element
        : element.querySelector<HTMLElement>('input, textarea, [tabindex]');
      (focusTarget ?? element).focus({ preventScroll: true });
    }, 80);
  }

  async function copyMarkdown() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(resumeToMarkdown(data));
      toast.success('已复制 Markdown 到剪贴板');
    } catch {
      toast.error('复制失败，请检查浏览器剪贴板权限');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        正在加载简历…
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

  const modeTabs = (
    <Tabs value={mode} onValueChange={(value) => setMode(value as EditorMode)}>
      <TabsList>
        {MODES.map((item) => {
          const Icon = item.icon;
          return (
            <TabsTrigger key={item.id} value={item.id} className="gap-1.5">
              <Icon className="size-3.5" />
              {item.label}
              {item.id === 'check' && atsReport && atsReport.findings.length > 0 ? (
                <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">
                  {atsReport.findings.length}
                </span>
              ) : null}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
        <div className="flex h-16 items-center gap-2 px-3 lg:px-4">
          <Link
            to="/resumes"
            className="flex size-8 shrink-0 items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label="返回简历管理"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="简历名称"
              aria-label="简历名称"
              className="h-9 w-[150px] border-transparent bg-transparent px-2 font-semibold shadow-none hover:border-border focus-visible:border-ring sm:w-[200px]"
            />
            <Input
              value={targetJob}
              onChange={(event) => setTargetJob(event.target.value)}
              placeholder="目标岗位（可选）"
              aria-label="目标岗位"
              className="hidden h-9 w-[150px] border-transparent bg-transparent px-2 text-xs shadow-none hover:border-border focus-visible:border-ring xl:block"
            />
            <span className="hidden text-[11px] text-muted-foreground md:inline">
              {saving ? '保存中…' : '已保存'}
            </span>
          </div>

          <div className="mx-auto hidden md:block">{modeTabs}</div>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => void goToAi()}>
              <Sparkles className="size-4" />
              <span className="hidden sm:inline">AI 优化</span>
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Download className="size-4" />
              导出 PDF
            </Button>
          </div>
        </div>
        <div className="border-t border-border px-3 py-2 md:hidden">{modeTabs}</div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="w-full border-r border-border bg-card p-4 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-[460px] lg:shrink-0 lg:overflow-y-auto scrollbar-thin">
          {mode === 'write' ? <ResumeForm data={data} onChange={setData} /> : null}

          {mode === 'design' ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">模板</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  选择简历模板，切换后会立即保存并同步到预览。
                </p>
              </div>
              <div className="space-y-3">
                {TEMPLATE_ORDER.map((id) => {
                  const meta = TEMPLATE_META[id];
                  const selected = template === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => void handleTemplateChange(id)}
                      className={cn(
                        'block w-full rounded-2xl border p-3 text-left transition-all',
                        selected
                          ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                          : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/60',
                      )}
                    >
                      <TemplateThumb template={id} />
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{meta.name}</span>
                        {selected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                            <Check className="size-3" />
                            当前
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">{meta.tags}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {meta.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="rounded-xl bg-brand-soft px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                小提示：校招投递优先选择 ATS 友好的单栏模板；设计、产品方向的岗位可以尝试现代极简风格。
              </p>
            </div>
          ) : null}

          {mode === 'check' && atsReport ? (
            <CheckContent report={atsReport} data={data} onGoFix={handleGoFix} />
          ) : null}

          {mode === 'share' ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">导出与分享</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  导出前建议先保存，并确认模板和内容在预览中显示正确。
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-light text-primary">
                    <FileText className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">导出 PDF</span>
                    <span className="block text-xs text-muted-foreground">
                      打开打印对话框，选择「另存为 PDF」，纸张 A4
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      `${title || '简历'}.md`,
                      resumeToMarkdown(data),
                      'text/markdown;charset=utf-8',
                    );
                    toast.success('Markdown 已开始下载');
                  }}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-mint-light text-[#2E9A86]">
                    <FileText className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">下载 Markdown</span>
                    <span className="block text-xs text-muted-foreground">
                      纯文本格式，便于粘贴到网申系统或笔记
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      `${title || '简历'}.json`,
                      JSON.stringify({ title, targetJob, template, data }, null, 2),
                      'application/json;charset=utf-8',
                    );
                    toast.success('JSON 已开始下载');
                  }}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#4A7BD6]">
                    <FileJson className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">下载 JSON</span>
                    <span className="block text-xs text-muted-foreground">
                      备份完整简历数据，后续可恢复或二次处理
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void copyMarkdown()}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                    <Copy className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">复制 Markdown 文本</span>
                    <span className="block text-xs text-muted-foreground">
                      一键复制到剪贴板，方便发送给同学或导师帮忙看
                    </span>
                  </span>
                </button>
              </div>

              <div className="rounded-xl bg-brand-soft px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                当前版本部署在本地，暂未开启公网分享链接。部署后可以把简历分享给同学或 HR 直接查看。
              </div>
            </div>
          ) : null}
        </aside>

        <section className="flex-1 overflow-auto bg-gradient-to-b from-brand-light/40 via-background to-background p-4 lg:p-8">
          <div className="mx-auto w-fit">
            <div className="mb-3 flex items-center justify-between gap-6 px-1 text-xs text-muted-foreground">
              <span>预览 · {TEMPLATE_META[template].name}</span>
              <span>A4 · 210 × 297 mm</span>
            </div>
            <ResumePreview data={data} template={template} />
          </div>
        </section>
      </div>
    </div>
  );
}
