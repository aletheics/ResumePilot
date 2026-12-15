import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { CheckPanel } from '../components/CheckPanel';
import { ResumeForm } from '../components/ResumeForm';
import { ResumePreview } from '../components/ResumePreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api, ApiError } from '../lib/api';
import { checkResume } from '../lib/ats';
import { TEMPLATE_LABELS, type ResumeData, type TemplateId } from '../types/resume';

const TEMPLATE_OPTIONS = Object.entries(TEMPLATE_LABELS) as Array<[TemplateId, string]>;

export function EditorPage() {
  const { resumeId = '' } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [targetJob, setTargetJob] = useState('');
  const [data, setData] = useState<ResumeData | null>(null);
  const [template, setTemplate] = useState<TemplateId>('classic');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);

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
        <Link to="/" className="text-sm text-foreground underline underline-offset-4">
          返回简历列表
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3 px-4 py-2.5">
          <Link
            to="/"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            ← 我的简历
          </Link>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="简历名称"
              className="h-8 w-full max-w-[260px] font-semibold"
            />
            <Input
              value={targetJob}
              onChange={(event) => setTargetJob(event.target.value)}
              placeholder="目标岗位（可选）"
              className="hidden h-8 w-[180px] text-xs sm:block"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select value={template} onValueChange={(value) => void handleTemplateChange(value as TemplateId)}>
              <SelectTrigger className="h-8 w-[128px] text-xs" aria-label="简历模板">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEMPLATE_OPTIONS.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setCheckOpen(true)}>
              检查
              {atsReport && atsReport.findings.length > 0 ? (
                <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[11px] tabular-nums text-muted-foreground">
                  {atsReport.findings.length}
                </span>
              ) : null}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              导出 PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => void goToAi()}>
              AI 优化
            </Button>
            <Button size="sm" onClick={() => void save()} disabled={saving}>
              {saving ? '保存中…' : '保存'}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row lg:items-start">
        <div className="w-full lg:sticky lg:top-[68px] lg:max-h-[calc(100vh-84px)] lg:w-[420px] lg:shrink-0 lg:overflow-y-auto lg:pr-1 scrollbar-thin">
          <ResumeForm data={data} onChange={setData} />
        </div>
        <div className="flex-1 overflow-x-auto pb-4">
          <ResumePreview data={data} template={template} />
        </div>
      </div>

      {atsReport ? (
        <CheckPanel open={checkOpen} report={atsReport} data={data} onClose={() => setCheckOpen(false)} />
      ) : null}
    </div>
  );
}
