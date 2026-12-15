import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api';
import { formatDateTime } from '@/lib/resume';
import { TEMPLATE_LABELS, type ResumeData, type ResumeSummary, type TemplateId } from '@/types/resume';

export function ResumeListPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ResumeSummary | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      const result = await api.listResumes();
      setItems(result.items);
      setLoadFailed(false);
    } catch (err) {
      setLoadFailed(true);
      toast.error(err instanceof ApiError ? err.message : '加载简历列表失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate() {
    setBusy(true);
    try {
      const result = await api.createResume({ title: '我的简历' });
      navigate(`/resumes/${result.resume.id}/edit`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '创建简历失败');
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicate(id: string) {
    setBusy(true);
    try {
      await api.duplicateResume(id);
      toast.success('已复制为新版本');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '复制简历失败');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    const { id, title } = pendingDelete;
    setBusy(true);
    try {
      await api.deleteResume(id);
      setPendingDelete(null);
      toast.success(`已将「${title}」移入回收站`);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '删除简历失败');
    } finally {
      setBusy(false);
    }
  }

  async function retryLoad() {
    setLoading(true);
    await load();
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const data = (parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed) as ResumeData;
      const result = await api.createResume({
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : '导入的简历',
        targetJob: typeof parsed.targetJob === 'string' ? parsed.targetJob : '',
        template:
          typeof parsed.template === 'string' ? (parsed.template as TemplateId) : undefined,
        data,
      });
      toast.success('已导入简历，正在打开编辑器');
      navigate(`/resumes/${result.resume.id}/edit`);
    } catch {
      toast.error('导入失败：请选择 ResumePilot 编辑器「分享」里下载的 JSON 文件');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">简历管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            建议一岗一版：针对不同岗位 JD 复制版本，再各自做 AI 优化
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void handleImportFile(event)}
          />
          <Button
            variant="outline"
            onClick={() => importInputRef.current?.click()}
            disabled={busy}
            className="h-10 rounded-full px-4"
          >
            <Upload className="size-4" />
            导入 JSON
          </Button>
          <Button onClick={() => void handleCreate()} disabled={busy} className="h-10 px-5">
            + 新建简历
          </Button>
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="rounded-2xl border border-border bg-card p-5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="mt-2 h-3 w-1/2" />
                <Skeleton className="mt-4 h-3 w-1/3" />
                <Skeleton className="mt-4 h-7 w-full" />
              </div>
            ))}
          </div>
        ) : loadFailed ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">简历列表加载失败</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              请确认后端服务已启动（默认 http://localhost:4000）
            </p>
            <Button variant="outline" onClick={() => void retryLoad()}>
              重新加载
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">还没有简历</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              新建一份简历，填好基本信息后上传目标岗位 JD，让 AI 帮你逐条改写
            </p>
            <Button className="mt-2" onClick={() => void handleCreate()} disabled={busy}>
              创建第一份简历
            </Button>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="card-hover flex flex-col rounded-2xl border border-border bg-card p-5"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/resumes/${item.id}/edit`)}
                  className="text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="line-clamp-1 text-base font-semibold text-foreground">
                      {item.title}
                    </h2>
                    <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-primary">
                      {TEMPLATE_LABELS[item.template ?? 'classic']}
                    </span>
                  </div>
                  <p className="mt-1 min-h-4 text-xs text-muted-foreground">
                    {item.targetJob ? `目标岗位：${item.targetJob}` : '未填写目标岗位'}
                  </p>
                </button>
                <p className="mt-3 text-[11px] text-muted-foreground/70">
                  更新于 {formatDateTime(item.updatedAt)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <Button size="sm" onClick={() => navigate(`/resumes/${item.id}/edit`)}>
                    编辑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/resumes/${item.id}/ai`)}
                  >
                    AI 优化
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void handleDuplicate(item.id)}>
                    复制
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="ml-auto"
                    onClick={() => setPendingDelete(item)}
                  >
                    删除
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除简历</DialogTitle>
            <DialogDescription>
              确定删除「{pendingDelete?.title ?? ''}」吗？该操作不可撤销，删除后简历内容无法恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              取消
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void handleDelete()}>
              {busy ? '删除中…' : '删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
