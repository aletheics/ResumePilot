import { useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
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
import { TEMPLATE_LABELS, type ResumeSummary } from '@/types/resume';

export function TrashPage() {
  const [items, setItems] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pendingPurge, setPendingPurge] = useState<ResumeSummary | null>(null);

  async function load() {
    try {
      const result = await api.listTrash();
      setItems(result.items);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '加载回收站失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleRestore(item: ResumeSummary) {
    setBusy(true);
    try {
      await api.restoreResume(item.id);
      toast.success(`已恢复「${item.title}」`);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '恢复失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  }

  async function handlePurge() {
    if (!pendingPurge) return;
    setBusy(true);
    try {
      await api.purgeResume(pendingPurge.id);
      toast.success(`已彻底删除「${pendingPurge.title}」`);
      setPendingPurge(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '删除失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">回收站</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          删除的简历会先进入回收站，可以随时恢复；彻底删除后将无法找回。
        </p>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {[0, 1].map((index) => (
              <Skeleton key={index} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <Trash2 className="mx-auto size-8 text-muted-foreground/60" />
            <p className="mt-3 text-sm font-medium text-foreground">回收站是空的</p>
            <p className="mt-1 text-xs text-muted-foreground">
              在「简历管理」删除的简历会出现在这里
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-foreground">{item.title}</h2>
                    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                      {TEMPLATE_LABELS[item.template ?? 'classic']}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {item.targetJob ? `目标岗位：${item.targetJob}` : '未填写目标岗位'}
                    {item.deletedAt ? ` · 删除于 ${formatDateTime(item.deletedAt)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void handleRestore(item)}
                  >
                    <RotateCcw className="size-3.5" />
                    恢复
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() => setPendingPurge(item)}
                  >
                    <Trash2 className="size-3.5" />
                    彻底删除
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={pendingPurge !== null}
        onOpenChange={(open) => {
          if (!open) setPendingPurge(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>彻底删除简历</DialogTitle>
            <DialogDescription>
              确定彻底删除「{pendingPurge?.title ?? ''}」吗？该操作不可撤销，简历内容将无法恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingPurge(null)}>
              取消
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void handlePurge()}>
              {busy ? '删除中…' : '彻底删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
