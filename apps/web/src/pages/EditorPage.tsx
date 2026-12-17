import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronDown,
  Eye,
  Copy,
  Download,
  FileImage,
  FileJson,
  FileText,
  FileType,
  ListChecks,
  Loader2,
  Maximize2,
  Minus,
  Palette,
  Plus,
  PencilLine,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { AssistantPanel } from '../components/AssistantPanel';
import { CheckContent } from '../components/CheckPanel';
import { ResumeForm } from '../components/ResumeForm';
import { EditableResumePreview } from '../components/EditableResumePreview';
import { ResumePreview } from '../components/ResumePreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, ApiError } from '../lib/api';
import { checkResume } from '../lib/ats';
import { downloadTextFile, resumeToMarkdown } from '../lib/completeness';
import { printResumePdf } from '../lib/print';
import { exportResumeWord } from '../lib/exportWord';
import { exportResumeImage } from '../lib/exportImage';
import { cn } from '@/lib/utils';
import { useTheme } from '@/lib/theme';
import { TEMPLATE_LABELS, type ResumeData, type TemplateId } from '../types/resume';
import {
  ACCENT_PRESETS,
  DEFAULT_RESUME_ACCENT,
  TEMPLATE_CATALOG,
  TEMPLATE_FILTERS,
  TEMPLATE_MAP,
  normalizeAccentColor,
  templateMatchesFilter,
  templateMatchesQuery,
  type TemplateFilter,
} from '../lib/templates';

type EditorMode = 'write' | 'design' | 'check' | 'ai' | 'share';

const EDITOR_MODE_KEY_PREFIX = 'resumepilot.editor.mode.';

function isEditorMode(value: string | null | undefined): value is EditorMode {
  return value === 'write' || value === 'design' || value === 'check' || value === 'ai' || value === 'share';
}

/** 用于判断简历内容是否有未保存改动的快照 */
function contentSnapshot(title: string, targetJob: string, data: ResumeData | null) {
  return JSON.stringify({ title, targetJob, data });
}

const MODES: Array<{ id: EditorMode; label: string; icon: typeof PencilLine }> = [
  { id: 'write', label: '写简历', icon: PencilLine },
  { id: 'design', label: '设计', icon: Palette },
  { id: 'check', label: '检查', icon: ListChecks },
  { id: 'ai', label: 'AI 助手', icon: Bot },
  { id: 'share', label: '分享', icon: Share2 },
];

function TemplateThumb({ template }: { template: TemplateId }) {
  if (template === 'two-column') {
    return (
      <div className="flex h-32 w-full overflow-hidden rounded-lg border border-border bg-white p-2">
        <div className="flex w-[32%] flex-col gap-1 rounded-sm bg-[#F1F6F5] p-1.5">
          <div className="h-2 w-3/4 rounded bg-[#0E9F8E]/70" />
          <div className="h-1 w-full rounded bg-[#CFDEDB]" />
          <div className="h-1 w-5/6 rounded bg-[#CFDEDB]" />
          <div className="mt-1 h-1 w-2/3 rounded bg-[#5CC9BB]/60" />
          <div className="h-1 w-full rounded bg-[#CFDEDB]" />
        </div>
        <div className="flex flex-1 flex-col gap-1 p-1.5">
          <div className="h-1.5 w-1/3 rounded bg-[#0E9F8E]/60" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
          <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
          <div className="mt-1 h-1.5 w-2/5 rounded bg-[#0E9F8E]/60" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
          <div className="h-1 w-11/12 rounded bg-[#E2ECEA]" />
        </div>
      </div>
    );
  }
  if (template === 'modern') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="h-2.5 w-2/5 rounded bg-[#1D2E2C]" />
        <div className="h-1 w-1/3 rounded bg-[#CFDEDB]" />
        <div className="mt-1.5 h-px w-full bg-[#E4EEEB]" />
        <div className="h-1 w-1/4 rounded bg-[#5CC9BB]/70" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
        <div className="mt-1 h-px w-full bg-[#E4EEEB]" />
        <div className="h-1 w-1/4 rounded bg-[#5CC9BB]/70" />
        <div className="h-1 w-11/12 rounded bg-[#E2ECEA]" />
      </div>
    );
  }
  if (template === 'campus') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="flex items-center justify-between rounded-md bg-[#E6F8F4] px-1.5 py-1.5">
          <div className="h-2 w-1/3 rounded bg-[#1D2E2C]" />
          <div className="h-1 w-1/4 rounded bg-[#C5C4DE]" />
        </div>
        <div className="h-1.5 w-1/4 rounded-full bg-[#0E9F8E]/70" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
        <div className="h-1.5 w-1/5 rounded-full bg-[#0E9F8E]/70" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
      </div>
    );
  }
  if (template === 'business') {
    return (
      <div className="flex h-32 w-full overflow-hidden rounded-lg border border-border bg-white p-2">
        <div className="flex flex-1 flex-col gap-1 p-1.5">
          <div className="h-2 w-1/2 rounded bg-[#1D2E2C]" />
          <div className="h-1 w-1/3 rounded bg-[#CFDEDB]" />
          <div className="mt-1 h-1.5 w-1/3 rounded bg-[#1D2E2C]/70" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
          <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
          <div className="h-1.5 w-1/3 rounded bg-[#1D2E2C]/70" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        </div>
        <div className="flex w-[30%] flex-col gap-1 rounded-sm bg-[#1D2E2C] p-1.5">
          <div className="h-1.5 w-2/3 rounded bg-white/60" />
          <div className="h-1 w-full rounded bg-white/25" />
          <div className="h-1 w-5/6 rounded bg-white/25" />
          <div className="mt-1 h-1.5 w-2/3 rounded bg-white/60" />
          <div className="h-1 w-full rounded bg-white/25" />
        </div>
      </div>
    );
  }
  if (template === 'academic') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="mx-auto h-2 w-1/3 rounded bg-[#1D2E2C]" />
        <div className="mx-auto h-1 w-1/2 rounded bg-[#CFDEDB]" />
        <div className="mt-1 h-px w-full bg-[#1D2E2C]" />
        <div className="h-1.5 w-1/4 rounded bg-[#1D2E2C]/75" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
        <div className="h-px w-full bg-[#1D2E2C]" />
        <div className="h-1.5 w-1/4 rounded bg-[#1D2E2C]/75" />
        <div className="h-1 w-11/12 rounded bg-[#E2ECEA]" />
      </div>
    );
  }
  if (template === 'mono') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="h-1 w-full bg-[#1D2E2C]" />
        <div className="h-2 w-1/2 rounded bg-[#1D2E2C]" />
        <div className="h-1 w-1/3 rounded bg-[#CFDEDB]" />
        <div className="mt-1 h-1.5 w-1/4 border-b-2 border-[#1D2E2C]" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
        <div className="h-1.5 w-1/4 border-b-2 border-[#1D2E2C]" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
      </div>
    );
  }
  if (template === 'jingpin') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="flex items-end justify-between">
          <div className="h-2.5 w-2/5 rounded bg-[#1D2E2C]" />
          <div className="h-1 w-1/4 rounded bg-[#CFDEDB]" />
        </div>
        <div className="h-[3px] w-8 rounded bg-[#C19F67]" />
        <div className="h-2 w-1/4 rounded-sm bg-[#4E7282]" />
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        <div className="h-2 w-1/4 rounded-sm bg-[#4E7282]" />
        <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
        <div className="h-1 w-2/3 rounded bg-[#E2ECEA]" />
      </div>
    );
  }
  if (template === 'shenlan') {
    return (
      <div className="flex h-32 w-full overflow-hidden rounded-lg border border-border bg-white p-2">
        <div className="flex w-[32%] flex-col gap-1 rounded-sm bg-[#002E48] p-1.5">
          <div className="h-2 w-3/4 rounded bg-white/80" />
          <div className="h-1 w-full rounded bg-white/30" />
          <div className="h-1 w-5/6 rounded bg-white/30" />
          <div className="mt-1 h-1 w-2/3 rounded bg-white/50" />
          <div className="h-1 w-full rounded bg-white/25" />
        </div>
        <div className="flex flex-1 flex-col gap-1 p-1.5">
          <div className="h-1.5 w-1/3 rounded bg-[#002E48]/70" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
          <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
          <div className="mt-1 h-1.5 w-2/5 rounded bg-[#002E48]/70" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
          <div className="h-1 w-11/12 rounded bg-[#E2ECEA]" />
        </div>
      </div>
    );
  }
  if (template === 'qinglan') {
    return (
      <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
        <div className="flex items-center gap-1.5 rounded-md bg-[#489CA2]/10 px-1.5 py-1.5">
          <div className="h-2 w-2/5 rounded bg-[#489CA2]" />
        </div>
        <div className="flex items-center gap-1">
          <div className="size-1.5 rotate-45 bg-[#489CA2]" />
          <div className="h-1.5 w-1/4 rounded bg-[#489CA2]" />
          <div className="h-px flex-1 bg-[#489CA2]/40" />
        </div>
        <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
        <div className="flex items-center gap-1">
          <div className="size-1.5 rotate-45 bg-[#489CA2]" />
          <div className="h-1.5 w-1/4 rounded bg-[#489CA2]" />
          <div className="h-px flex-1 bg-[#489CA2]/40" />
        </div>
        <div className="h-1 w-2/3 rounded bg-[#E2ECEA]" />
      </div>
    );
  }
  if (template === 'jiangzi') {
    return (
      <div className="flex h-32 w-full overflow-hidden rounded-lg border border-border bg-white p-2">
        <div className="flex flex-1 flex-col gap-1 p-1.5">
          <div className="flex items-start gap-1.5">
            <div className="h-8 w-6 rounded bg-[#8E4F5C]/25" />
            <div className="flex-1 space-y-1 pt-0.5">
              <div className="h-2 w-3/4 rounded bg-[#1D2E2C]" />
              <div className="h-1 w-1/2 rounded bg-[#CFDEDB]" />
            </div>
          </div>
          <div className="mt-1 h-1.5 w-1/3 rounded bg-[#8E4F5C]" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
          <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
          <div className="h-1.5 w-1/3 rounded bg-[#8E4F5C]" />
          <div className="h-1 w-full rounded bg-[#E2ECEA]" />
        </div>
        <div className="flex w-[30%] flex-col gap-1 rounded-sm bg-[#8E4F5C] p-1.5">
          <div className="h-1.5 w-2/3 rounded bg-white/70" />
          <div className="h-1 w-full rounded bg-white/30" />
          <div className="h-1 w-5/6 rounded bg-white/30" />
          <div className="mt-1 h-1.5 w-2/3 rounded bg-white/70" />
          <div className="h-1 w-full rounded bg-white/30" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-32 w-full flex-col gap-1.5 rounded-lg border border-border bg-white p-2.5">
      <div className="h-2.5 w-1/2 rounded bg-[#1D2E2C]" />
      <div className="h-1 w-1/3 rounded bg-[#CFDEDB]" />
      <div className="mt-1 flex items-center gap-1">
        <div className="h-2 w-0.5 rounded bg-[#0E9F8E]" />
        <div className="h-1.5 w-1/4 rounded bg-[#0E9F8E]/70" />
      </div>
      <div className="h-1 w-full rounded bg-[#E2ECEA]" />
      <div className="h-1 w-5/6 rounded bg-[#E2ECEA]" />
      <div className="flex items-center gap-1">
        <div className="h-2 w-0.5 rounded bg-[#0E9F8E]" />
        <div className="h-1.5 w-1/4 rounded bg-[#0E9F8E]/70" />
      </div>
      <div className="h-1 w-full rounded bg-[#E2ECEA]" />
      <div className="h-1 w-2/3 rounded bg-[#E2ECEA]" />
    </div>
  );
}

export function EditorPage() {
  const { resumeId = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mode, setMode] = useState<EditorMode>(() => {
    // 刷新页面后保留当前所在标签页：优先 URL ?tab=，其次本地缓存
    const tab = searchParams.get('tab');
    if (isEditorMode(tab)) return tab;
    try {
      const stored = localStorage.getItem(`${EDITOR_MODE_KEY_PREFIX}${resumeId}`);
      if (isEditorMode(stored)) return stored;
    } catch {
      /* 本地存储不可用时忽略 */
    }
    return 'write';
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${EDITOR_MODE_KEY_PREFIX}${resumeId}`, mode);
    } catch {
      /* 本地存储不可用时忽略 */
    }
    const currentTab = searchParams.get('tab');
    if ((mode === 'write' && !currentTab) || currentTab === mode) return;
    const next = new URLSearchParams(searchParams);
    if (mode === 'write') next.delete('tab');
    else next.set('tab', mode);
    setSearchParams(next, { replace: true });
  }, [mode, resumeId, searchParams, setSearchParams]);
  const [title, setTitle] = useState('');
  const [targetJob, setTargetJob] = useState('');
  const [data, setData] = useState<ResumeData | null>(null);
  const [template, setTemplate] = useState<TemplateId>('classic');
  const [accent, setAccent] = useState(DEFAULT_RESUME_ACCENT);
  const accentTimer = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [autoSaveReady, setAutoSaveReady] = useState(false);
  const lastSavedSnapshotRef = useRef('');
  const latestSnapshotRef = useRef('');
  const savingRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const lastSaveErrorAtRef = useRef(0);
  useTheme();
  const [zoom, setZoom] = useState(100);
  const [previewEditing, setPreviewEditing] = useState(false);
  const [templateQuery, setTemplateQuery] = useState('');
  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>('all');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'word' | 'png' | 'jpg' | null>(null);
  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [pdfFileName, setPdfFileName] = useState('');
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);

  const atsReport = useMemo(() => (data ? checkResume(data) : null), [data]);
  const filteredTemplates = useMemo(
    () =>
      TEMPLATE_CATALOG.filter(
        (item) =>
          templateMatchesFilter(item, templateFilter) && templateMatchesQuery(item, templateQuery),
      ).map((item) => item.id),
    [templateFilter, templateQuery],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setAutoSaveReady(false);
    lastSavedSnapshotRef.current = '';
    latestSnapshotRef.current = '';

    api
      .getResume(resumeId)
      .then((result) => {
        if (cancelled) return;
        const snapshot = contentSnapshot(
          result.resume.title,
          result.resume.targetJob,
          result.resume.data,
        );
        lastSavedSnapshotRef.current = snapshot;
        latestSnapshotRef.current = snapshot;
        setTitle(result.resume.title);
        setTargetJob(result.resume.targetJob);
        setTemplate(result.resume.template ?? 'classic');
        setAccent(normalizeAccentColor(result.resume.accent));
        setData(result.resume.data);
        setShareToken(result.resume.shareToken ?? null);
        setAutoSaveReady(true);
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
    // 上一次保存还在进行中时先记下来，结束后立刻补存最新内容
    if (savingRef.current) {
      pendingSaveRef.current = true;
      return false;
    }
    savingRef.current = true;
    setSaving(true);
    const payloadSnapshot = contentSnapshot(title, targetJob, data);
    try {
      const result = await api.updateResume(resumeId, { title, targetJob, template, accent, data });
      const savedSnapshot = contentSnapshot(
        result.resume.title,
        result.resume.targetJob,
        result.resume.data,
      );
      lastSavedSnapshotRef.current = savedSnapshot;
      // 保存期间如果用户又改了内容，不能用旧响应覆盖当前编辑
      if (latestSnapshotRef.current === payloadSnapshot) {
        latestSnapshotRef.current = savedSnapshot;
        setTitle(result.resume.title);
        setTargetJob(result.resume.targetJob);
        setTemplate(result.resume.template ?? 'classic');
        setAccent(normalizeAccentColor(result.resume.accent));
        setData(result.resume.data);
      }
      if (!options.silent) toast.success('已保存到本地 JSON 数据库');
      return true;
    } catch (error) {
      if (!options.silent) {
        toast.error(error instanceof ApiError ? error.message : '保存失败，请检查后端是否启动');
      } else {
        // 自动保存失败时避免每次输入都弹提示，8 秒内只提示一次
        const now = Date.now();
        if (now - lastSaveErrorAtRef.current > 8000) {
          lastSaveErrorAtRef.current = now;
          toast.error(
            error instanceof ApiError ? error.message : '自动保存失败，请检查后端是否启动',
          );
        }
      }
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
      if (pendingSaveRef.current) {
        pendingSaveRef.current = false;
        window.setTimeout(() => {
          void saveRef.current({ silent: true });
        }, 0);
      }
    }
  };

  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  });

  // 自动保存：停止输入 1.2 秒后静默保存
  useEffect(() => {
    if (!autoSaveReady || !data) return;
    const snapshot = contentSnapshot(title, targetJob, data);
    latestSnapshotRef.current = snapshot;
    if (snapshot === lastSavedSnapshotRef.current) return;
    const timer = window.setTimeout(() => {
      void saveRef.current({ silent: true });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autoSaveReady, title, targetJob, data]);

  // 离开页面 / 切到后台时，把还没落盘的改动保存掉
  useEffect(() => {
    const flushPendingSave = () => {
      if (
        latestSnapshotRef.current &&
        latestSnapshotRef.current !== lastSavedSnapshotRef.current
      ) {
        void saveRef.current({ silent: true });
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    window.addEventListener('pagehide', flushPendingSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushPendingSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPendingSave();
    };
  }, [resumeId]);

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

  useEffect(() => {
    if (!exportMenuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setExportMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, [exportMenuOpen]);

  function handleAccentChange(next: string, immediate = true) {
    const normalized = normalizeAccentColor(next);
    setAccent(normalized);
    if (accentTimer.current) window.clearTimeout(accentTimer.current);
    accentTimer.current = window.setTimeout(
      () => {
        void api
          .updateResume(resumeId, { accent: normalized })
          .then(() => toast.success('已更新简历主题色'))
          .catch((error: unknown) => {
            toast.error(error instanceof ApiError ? error.message : '主题色保存失败');
          });
      },
      immediate ? 0 : 350,
    );
  }

  async function handleTemplateChange(next: TemplateId) {
    const prevSuggested = TEMPLATE_MAP[template]?.suggestedAccent?.toUpperCase();
    const nextSuggested = TEMPLATE_MAP[next]?.suggestedAccent?.toUpperCase();
    const accentUpper = accent.toUpperCase();
    let nextAccent = accent;
    if (
      nextSuggested &&
      (accentUpper === DEFAULT_RESUME_ACCENT.toUpperCase() || accentUpper === prevSuggested)
    ) {
      nextAccent = nextSuggested;
    }
    setTemplate(next);
    if (nextAccent !== accent) setAccent(nextAccent);
    try {
      await api.updateResume(resumeId, {
        template: next,
        ...(nextAccent !== accent ? { accent: nextAccent } : {}),
      });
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

  /** 导出统一使用隐藏的模板渲染纸面（即使当前处于手动编辑预览，导出的也是正式模板效果） */
  function getExportPaper() {
    return document.getElementById('resume-export-paper') ?? document.getElementById('resume-paper');
  }

  function handleExportPdf() {
    setExportMenuOpen(false);
    setPdfFileName(title.trim() || '简历');
    setPdfDialogOpen(true);
  }

  const shareUrl = shareToken ? `${window.location.origin}/r/${shareToken}` : '';

  async function enableShare() {
    if (shareBusy) return;
    setShareBusy(true);
    try {
      // 先保存，保证通过链接看到的是最新内容
      const saved = await save({ silent: true });
      if (!saved) {
        toast.error('简历还没保存成功，请稍后再试');
        return;
      }
      const result = await api.enableShare(resumeId);
      setShareToken(result.shareToken);
      toast.success('分享链接已开启，任何拿到链接的人都能查看这份简历');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '开启分享失败');
    } finally {
      setShareBusy(false);
    }
  }

  async function disableShare() {
    if (shareBusy) return;
    setShareBusy(true);
    try {
      await api.disableShare(resumeId);
      setShareToken(null);
      toast.success('已关闭分享，之前的链接立即失效');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : '关闭分享失败');
    } finally {
      setShareBusy(false);
    }
  }

  async function copyShareLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('分享链接已复制');
    } catch {
      toast.error(`复制失败，请手动复制：${shareUrl}`);
    }
  }
  function confirmExportPdf(event?: FormEvent) {
    event?.preventDefault();
    const name = pdfFileName.trim().replace(/\.pdf$/i, '').trim() || title.trim() || '简历';
    setPdfDialogOpen(false);
    // 浏览器「另存为 PDF」默认使用 document.title 作为文件名，这里用用户输入的名字
    printResumePdf(getExportPaper(), name);
  }

  async function handleExportWord() {
    if (!data) return;
    setExportMenuOpen(false);
    setExporting('word');
    try {
      await exportResumeWord(data, { accent, title: title || '简历' });
      toast.success('Word 文档已开始下载');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '导出 Word 失败，请重试');
    } finally {
      setExporting(null);
    }
  }

  async function handleExportImage(format: 'png' | 'jpeg') {
    setExportMenuOpen(false);
    setExporting(format === 'png' ? 'png' : 'jpg');
    try {
      await exportResumeImage(getExportPaper(), {
        title: title || '简历',
        format,
        pixelRatio: 2,
      });
      toast.success(`图片（${format === 'png' ? 'PNG' : 'JPG'}）已开始下载`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '导出图片失败，请重试');
    } finally {
      setExporting(null);
    }
  }

  function handleAssistantApply(next: ResumeData) {
    setData(next);
    void api
      .updateResume(resumeId, { title, targetJob, template, data: next })
      .then((result) => {
        setData(result.resume.data);
      })
      .catch((error: unknown) => {
        toast.error(error instanceof ApiError ? error.message : 'AI 修改保存失败，请重试');
      });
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
      <div className="flex min-h-screen items-center justify-center gap-2 bg-shell bg-gradient-shell text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        正在加载简历…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-shell bg-gradient-shell">
        <p className="text-sm text-muted-foreground">简历不存在或无权访问</p>
        <Link to="/resumes" className="text-sm text-primary underline underline-offset-4">
          返回简历管理
        </Link>
      </div>
    );
  }

  const modeTabs = (
    <Tabs value={mode} onValueChange={(value) => setMode(value as EditorMode)}>
      <TabsList className="h-10 rounded-full border border-border/70 bg-card/80 p-1 shadow-soft">
        {MODES.map((item) => {
          const Icon = item.icon;
          return (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="h-8 flex-none gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-muted-foreground data-active:bg-brand-light data-active:text-primary data-active:shadow-none hover:text-foreground"
            >
              <Icon className="size-3.5" />
              {item.label}
              {item.id === 'check' && atsReport && atsReport.findings.length > 0 ? (
                <span className="ml-0.5 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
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
    <div className="flex min-h-screen flex-col bg-shell bg-gradient-shell text-ink lg:h-screen lg:items-center lg:justify-center lg:overflow-hidden lg:p-3 xl:p-4">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1520px] flex-col overflow-hidden bg-dash bg-gradient-dashboard lg:h-full lg:min-h-0 lg:rounded-[28px] lg:border lg:border-white/80 lg:shadow-shell">
        <header className="relative z-30 flex shrink-0 flex-col border-b border-border/70 bg-card/85 backdrop-blur-md">
          <div className="grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 md:px-5 lg:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                to="/resumes"
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                aria-label="返回简历管理"
              >
                <ArrowLeft className="size-4" />
              </Link>
              <div className="min-w-0">
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="简历名称"
                  aria-label="简历名称"
                  className="h-7 w-[140px] border-transparent bg-transparent px-1.5 text-[15px] font-semibold shadow-none hover:bg-secondary/70 focus-visible:border-ring sm:w-[210px]"
                />
                <div className="flex items-center gap-1.5 px-1.5">
                  <Input
                    value={targetJob}
                    onChange={(event) => setTargetJob(event.target.value)}
                    placeholder="目标岗位（可选）"
                    aria-label="目标岗位"
                    className="hidden h-5 w-[120px] border-transparent bg-transparent px-0 text-[11px] text-muted-foreground shadow-none hover:bg-transparent sm:block"
                  />
                </div>
              </div>
            </div>

            <div className="hidden justify-self-center md:block">{modeTabs}</div>

            <div className="flex items-center justify-self-end gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 rounded-full px-3 text-[13px]"
                disabled={saving}
                onClick={() => void save()}
              >
                {saving ? '保存中…' : '保存'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-9 rounded-full px-3 text-[13px] text-foreground/80 hover:bg-accent hover:text-primary"
                onClick={() => void goToAi()}
              >
                <Sparkles className="size-4 text-primary" />
                <span className="hidden sm:inline">AI 优化</span>
              </Button>
              <div ref={exportMenuRef} className="relative">
                <Button
                  size="sm"
                  onClick={() => setExportMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={exportMenuOpen}
                  className="h-9 rounded-full bg-gradient-cta px-4 text-[13px] font-medium text-white shadow-cta hover:brightness-[1.04]"
                >
                  {exporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                  <span className="hidden sm:inline">{exporting ? '导出中…' : '导出'}</span>
                  <ChevronDown className="size-3.5 opacity-80" />
                </Button>
                {exportMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-50 mt-2 w-56 rounded-2xl border border-border bg-card p-1.5 shadow-card"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleExportPdf}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-secondary"
                    >
                      <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block text-[13px] font-medium text-foreground">导出 PDF</span>
                        <span className="block text-[11px] text-muted-foreground">A4 单页 / 打印另存为 PDF</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleExportWord()}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-secondary"
                    >
                      <FileType className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block text-[13px] font-medium text-foreground">导出 Word</span>
                        <span className="block text-[11px] text-muted-foreground">.docx，可在 Word / WPS 继续编辑</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleExportImage('png')}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-secondary"
                    >
                      <FileImage className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block text-[13px] font-medium text-foreground">导出图片（PNG）</span>
                        <span className="block text-[11px] text-muted-foreground">高清 2x 整页截图</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleExportImage('jpeg')}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-secondary"
                    >
                      <FileImage className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>
                        <span className="block text-[13px] font-medium text-foreground">导出图片（JPG）</span>
                        <span className="block text-[11px] text-muted-foreground">体积更小，适合网申上传</span>
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex justify-center border-t border-border/60 px-3 py-2 md:hidden">{modeTabs}</div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse">
          <aside
            className={cn(
              'scrollbar-none w-full border-b border-border/70 bg-card/95 p-4 lg:h-full lg:max-h-full lg:min-h-0 lg:w-[452px] lg:shrink-0 lg:border-b-0 lg:border-l lg:border-border/70 lg:p-5',
              // 所有模式统一：左侧预览、右侧功能面板
              mode === 'ai' ? 'lg:overflow-hidden' : 'lg:overflow-y-auto',
            )}
          >
          {mode === 'write' ? <ResumeForm data={data} onChange={setData} /> : null}

          {mode === 'design' ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">设计</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  选择简历主题色与模板，修改会立即保存并同步到右侧预览。
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">简历主题色</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      用于求职意向、栏目标题、分隔线和要点圆点，按你的喜好选择
                    </p>
                  </div>
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
                    <input
                      type="color"
                      value={accent}
                      onChange={(event) => handleAccentChange(event.target.value, false)}
                      className="size-4 cursor-pointer rounded border-0 bg-transparent p-0"
                      aria-label="自定义简历主题色"
                    />
                    自定义
                  </label>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {ACCENT_PRESETS.map((preset) => {
                    const active = accent.toLowerCase() === preset.value.toLowerCase();
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleAccentChange(preset.value)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                          active
                            ? 'border-primary bg-brand-soft font-medium text-primary'
                            : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
                        )}
                      >
                        <span
                          className="size-3 rounded-full ring-1 ring-black/10"
                          style={{ backgroundColor: preset.value }}
                        />
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">模板</h3>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  按单栏 / 双栏 / ATS 友好筛选，或搜索中文岗位场景；点击模板会立即保存并同步到预览。
                </p>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/70" />
                <Input
                  value={templateQuery}
                  onChange={(event) => setTemplateQuery(event.target.value)}
                  placeholder="搜索模板，如：校招、学术、双栏…"
                  aria-label="搜索模板"
                  className="h-9 rounded-full bg-card pl-9 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="筛选模板">
                {TEMPLATE_FILTERS.map((option) => {
                  const count = TEMPLATE_CATALOG.filter((item) =>
                    templateMatchesFilter(item, option.id),
                  ).length;
                  const active = templateFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTemplateFilter(option.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors',
                        active
                          ? 'border-primary bg-brand-light font-medium text-primary'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      {option.label}
                      <span
                        className={cn(
                          'text-[10px] tabular-nums',
                          active ? 'text-primary/70' : 'text-muted-foreground/70',
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredTemplates.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center">
                  <p className="text-sm font-medium text-foreground">没有匹配的模板</p>
                  <p className="mt-1 text-xs text-muted-foreground">换个关键词或筛选条件试试</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {filteredTemplates.map((id) => {
                    const meta = TEMPLATE_MAP[id];
                    const selected = template === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => void handleTemplateChange(id)}
                        className={cn(
                          'flex flex-col rounded-2xl border p-2.5 text-left transition-all',
                          selected
                            ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                            : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/50',
                        )}
                      >
                        <TemplateThumb template={id} />
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="truncate text-[13px] font-semibold text-foreground">
                            {meta.name}
                          </span>
                          {selected ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                              <Check className="size-2.5" />
                              当前
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-[10px] text-muted-foreground">
                          {meta.tags.slice(0, 3).join(' · ')}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                          {meta.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="rounded-xl bg-brand-soft px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                小提示：校招投递优先选择 ATS 友好的单栏模板；设计、产品方向可以试试现代细线；保研 / 科研申请推荐学术论文；国企、银行等传统岗位可以用黑白公文。
              </p>
            </div>
          ) : null}

          {mode === 'check' && atsReport ? (
            <CheckContent report={atsReport} data={data} onGoFix={handleGoFix} />
          ) : null}

          {mode === 'ai' ? (
            <AssistantPanel
              data={data}
              targetJob={targetJob}
              resumeId={resumeId}
              onApply={handleAssistantApply}
            />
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
                  onClick={handleExportPdf}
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
                  onClick={() => void handleExportWord()}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#4A7BD6]">
                    <FileType className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">导出 Word</span>
                    <span className="block text-xs text-muted-foreground">
                      下载 .docx 文档，可在 Word / WPS 中直接修改
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleExportImage('png')}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-mint-light text-[#2E9A86]">
                    <FileImage className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">导出图片（PNG）</span>
                    <span className="block text-xs text-muted-foreground">
                      高清 2x 整页图片，适合直接发送或上传
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleExportImage('jpeg')}
                  className="card-hover flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-mint-light text-[#2E9A86]">
                    <FileImage className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">导出图片（JPG）</span>
                    <span className="block text-xs text-muted-foreground">
                      体积更小，适合网申系统限制文件大小时使用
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

              <div className="rounded-xl border border-border bg-card px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground">公开分享链接</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      {shareToken
                        ? '拿到链接的人无需登录即可只读查看，可随时关闭。'
                        : '开启后任何人都能通过链接查看这份简历（只读，不能编辑）。'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={shareToken ? 'outline' : 'default'}
                    className="shrink-0 rounded-full"
                    disabled={shareBusy}
                    onClick={() => void (shareToken ? disableShare() : enableShare())}
                  >
                    {shareBusy ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : shareToken ? (
                      '关闭分享'
                    ) : (
                      '开启分享'
                    )}
                  </Button>
                </div>
                {shareUrl ? (
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      readOnly
                      value={shareUrl}
                      onFocus={(event) => event.currentTarget.select()}
                      aria-label="分享链接"
                      className="min-w-0 flex-1 rounded-lg border border-border bg-secondary px-2.5 py-1.5 font-mono text-[11px] text-foreground"
                    />
                    <Button size="sm" variant="outline" className="shrink-0" onClick={() => void copyShareLink()}>
                      <Copy className="size-3.5" />
                      复制
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="rounded-xl bg-brand-soft px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                分享链接只包含这一份简历的内容，不包含账号信息；关闭分享后旧链接会立即失效。也可以把链接直接发给同学或 HR，
                或者贴到作品介绍里作为在线体验入口。
              </div>
            </div>
          ) : null}
        </aside>

          {/* 导出专用：隐藏渲染一份正式模板纸面，保证 PDF / Word / 图片导出都是模板效果 */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-0 -left-[10000px] opacity-0"
          >
            <ResumePreview data={data} template={template} accent={accent} paperId="resume-export-paper" />
          </div>

          <section className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="scrollbar-none flex-1 overflow-auto p-4 lg:p-8">
              <div className="mx-auto w-fit">
                <div className="mb-3 flex items-center justify-between gap-4 px-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: accent }}
                      aria-hidden="true"
                    />
                    {previewEditing ? '编辑简历内容' : `预览 · ${TEMPLATE_MAP[template].name}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewEditing((prev) => !prev)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                        previewEditing
                          ? 'border-primary bg-brand-soft text-primary'
                          : 'border-border/70 bg-card/75 text-muted-foreground hover:border-primary/40 hover:text-primary',
                      )}
                    >
                      {previewEditing ? <Eye className="size-3.5" /> : <PencilLine className="size-3.5" />}
                      {previewEditing ? '查看模板效果' : '手动编辑预览'}
                    </button>
                    <span className="rounded-full border border-border/70 bg-card/75 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                      第 1 页 · A4
                    </span>
                  </div>
                </div>
                <div
                  className="resume-zoom-layer origin-top transition-transform duration-200"
                  style={zoom === 100 ? undefined : { transform: `scale(${zoom / 100})` }}
                >
                  {previewEditing ? (
                    <EditableResumePreview data={data} onChange={setData} />
                  ) : (
                    <ResumePreview data={data} template={template} accent={accent} />
                  )}
                </div>
              </div>
            </div>

            <div className="pointer-events-none absolute right-4 bottom-4 z-10 flex items-center gap-0.5 rounded-full border border-border/70 bg-card/95 px-1.5 py-1 shadow-card backdrop-blur">
              <button
                type="button"
                onClick={() => setZoom((value) => Math.max(70, value - 10))}
                aria-label="缩小预览"
                className="pointer-events-auto flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-11 text-center text-xs font-medium tabular-nums text-foreground">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((value) => Math.min(120, value + 10))}
                aria-label="放大预览"
                className="pointer-events-auto flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink"
              >
                <Plus className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                aria-label="恢复原始比例"
                className="pointer-events-auto flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-ink"
              >
                <Maximize2 className="size-3.5" />
              </button>
            </div>
          </section>
        </div>
      </div>

      <Dialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={confirmExportPdf}>
            <DialogHeader>
              <DialogTitle>导出 PDF</DialogTitle>
              <DialogDescription>
                输入你想保存的 PDF 文件名，确认后会打开打印对话框，选择「另存为 PDF」即可。
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4">
              <label
                htmlFor="pdf-file-name"
                className="text-xs font-medium text-muted-foreground"
              >
                文件名称
              </label>
              <div className="mt-1 flex items-center gap-2">
                <Input
                  id="pdf-file-name"
                  value={pdfFileName}
                  onChange={(event) => setPdfFileName(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  placeholder="例如：张三-前端实习-简历"
                  maxLength={80}
                  autoFocus
                  className="flex-1"
                />
                <span className="shrink-0 text-sm text-muted-foreground">.pdf</span>
              </div>
            </div>
            <DialogFooter className="mt-5">
              <Button type="button" variant="outline" onClick={() => setPdfDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit">
                <Download className="size-4" />
                导出 PDF
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
