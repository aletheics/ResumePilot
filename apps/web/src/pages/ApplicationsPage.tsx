import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, CalendarDays, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '@/lib/api';
import { formatDateTime } from '@/lib/resume';
import { cn } from '@/lib/utils';
import {
  APPLICATION_STAGES,
  type ApplicationItem,
  type ApplicationStage,
  type ResumeSummary,
} from '@/types/resume';

type FormState = {
  company: string;
  role: string;
  city: string;
  salary: string;
  stage: ApplicationStage;
  appliedAt: string;
  deadline: string;
  jd: string;
  resumeId: string;
  notes: string;
};

const EMPTY_FORM: FormState = {
  company: '',
  role: '',
  city: '',
  salary: '',
  stage: 'wishlist',
  appliedAt: '',
  deadline: '',
  jd: '',
  resumeId: '',
  notes: '',
};

const AVATAR_COLORS = ['#6254F5', '#9690FF', '#FFB29C', '#9ADFD1', '#A9C8FF', '#514DE8'];
const FIELD_LABEL = 'text-xs font-medium text-muted-foreground';

function colorFor(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function toForm(app: ApplicationItem): FormState {
  return {
    company: app.company,
    role: app.role,
    city: app.city,
    salary: app.salary,
    stage: app.stage,
    appliedAt: app.appliedAt,
    deadline: app.deadline,
    jd: app.jd,
    resumeId: app.resumeId,
    notes: app.notes,
  };
}

export function ApplicationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ApplicationItem[]>([]);
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ApplicationItem | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ApplicationItem | null>(null);

  async function load() {
    try {
      const [appsResult, resumesResult] = await Promise.all([
        api.listApplications(),
        api.listResumes(),
      ]);
      setItems(appsResult.items);
      setResumes(resumesResult.items);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '加载投递记录失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const resumeTitles = useMemo(
    () => new Map(resumes.map((item) => [item.id, item.title])),
    [resumes],
  );

  const columns = useMemo(
    () =>
      APPLICATION_STAGES.map((stage) => ({
        ...stage,
        items: items.filter((item) => item.stage === stage.id),
      })),
    [items],
  );

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(app: ApplicationItem) {
    setEditing(app);
    setForm(toForm(app));
    setDialogOpen(true);
  }

  function updateForm<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!form.company.trim() && !form.role.trim()) {
      toast.error('请至少填写公司名称或岗位名称');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateApplication(editing.id, form);
        toast.success('已更新投递记录');
      } else {
        await api.createApplication(form);
        toast.success('已添加到投递管理');
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setSaving(true);
    try {
      await api.deleteApplication(pendingDelete.id);
      toast.success('已删除投递记录');
      setPendingDelete(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '删除失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">投递管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            记录每一份投递的进度、JD 与关联简历，面试前不再手忙脚乱。
          </p>
        </div>
        <Button onClick={openCreate} className="h-10 rounded-full px-5">
          <Plus className="size-4" />
          新建投递
        </Button>
      </div>

      {loading ? (
        <div className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {APPLICATION_STAGES.map((stage) => (
            <div key={stage.id} className="h-56 animate-pulse rounded-2xl bg-secondary/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <Briefcase className="mx-auto size-8 text-primary" />
          <p className="mt-3 text-sm font-medium text-foreground">还没有投递记录</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            新建一条投递记录，把目标公司、岗位 JD 和对应版本的简历关联起来。
          </p>
          <Button className="mt-4 rounded-full px-5" onClick={openCreate}>
            <Plus className="size-4" />
            新建第一条投递
          </Button>
        </div>
      ) : (
        <div className="scrollbar-none mt-6 overflow-x-auto pb-2">
          <div className="grid min-w-[1080px] grid-cols-6 gap-3 xl:min-w-0">
            {columns.map((column) => (
              <section
                key={column.id}
                className="flex min-h-[360px] flex-col rounded-2xl border border-border/70 bg-card/70 p-3"
                aria-label={`${column.label}（${column.items.length}）`}
              >
                <header className="mb-3 flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-foreground">
                    <span className={cn('size-2 rounded-full', column.dot)} aria-hidden="true" />
                    {column.label}
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">
                    {column.items.length}
                  </span>
                </header>

                <ul className="space-y-2.5">
                  {column.items.map((item) => (
                    <li key={item.id}>
                      <article className="card-hover group rounded-xl border border-border/80 bg-card p-3 shadow-[0_6px_18px_-16px_rgba(55,50,130,0.3)]">
                        <div className="flex items-start gap-2.5">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                            style={{ backgroundColor: colorFor(item.company || item.role) }}
                            aria-hidden="true"
                          >
                            {(item.company || item.role).slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-foreground">
                              {item.role || '未填写岗位'}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {item.company || '未填写公司'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`编辑 ${item.role || item.company}`}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-70 transition-colors hover:bg-secondary hover:text-primary group-hover:opacity-100"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                        </div>

                        <div className="mt-2.5 space-y-1 text-[11px] text-muted-foreground">
                          {item.city || item.salary ? (
                            <p className="truncate">
                              {[item.city, item.salary].filter(Boolean).join(' · ')}
                            </p>
                          ) : null}
                          {item.deadline ? (
                            <p className="inline-flex items-center gap-1">
                              <CalendarDays className="size-3" />
                              截止 {item.deadline}
                            </p>
                          ) : null}
                          {item.resumeId ? (
                            <p className="truncate text-primary/80">
                              简历：{resumeTitles.get(item.resumeId) ?? '已删除的简历'}
                            </p>
                          ) : null}
                        </div>

                        {item.notes ? (
                          <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground/90">
                            {item.notes}
                          </p>
                        ) : null}

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2">
                          <span className="text-[10px] text-muted-foreground/70">
                            {formatDateTime(item.updatedAt)}
                          </span>
                          {item.resumeId ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/resumes/${item.resumeId}/ai`)}
                              className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-accent"
                            >
                              <Sparkles className="size-3" />
                              AI 优化
                            </button>
                          ) : null}
                        </div>
                      </article>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg">{editing ? '编辑投递记录' : '新建投递记录'}</DialogTitle>
            <DialogDescription className="text-xs">
              记录公司、岗位和进度；可以关联一份已做好的简历，方便一键去 AI 优化。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => void handleSave(event)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="app-company" className={FIELD_LABEL}>
                  公司名称
                </Label>
                <Input
                  id="app-company"
                  value={form.company}
                  onChange={(event) => updateForm('company', event.target.value)}
                  placeholder="例如：腾讯"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-role" className={FIELD_LABEL}>
                  岗位名称
                </Label>
                <Input
                  id="app-role"
                  value={form.role}
                  onChange={(event) => updateForm('role', event.target.value)}
                  placeholder="例如：前端开发实习生"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-city" className={FIELD_LABEL}>
                  城市
                </Label>
                <Input
                  id="app-city"
                  value={form.city}
                  onChange={(event) => updateForm('city', event.target.value)}
                  placeholder="深圳 / 远程"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-salary" className={FIELD_LABEL}>
                  薪资
                </Label>
                <Input
                  id="app-salary"
                  value={form.salary}
                  onChange={(event) => updateForm('salary', event.target.value)}
                  placeholder="例如：200/天 或 面议"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-stage" className={FIELD_LABEL}>
                  当前阶段
                </Label>
                <select
                  id="app-stage"
                  value={form.stage}
                  onChange={(event) => updateForm('stage', event.target.value as ApplicationStage)}
                  className="h-9 w-full rounded-[10px] border border-input bg-white px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {APPLICATION_STAGES.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-resume" className={FIELD_LABEL}>
                  关联简历
                </Label>
                <select
                  id="app-resume"
                  value={form.resumeId}
                  onChange={(event) => updateForm('resumeId', event.target.value)}
                  className="h-9 w-full rounded-[10px] border border-input bg-white px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">不关联</option>
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-applied" className={FIELD_LABEL}>
                  投递日期
                </Label>
                <Input
                  id="app-applied"
                  type="date"
                  value={form.appliedAt}
                  onChange={(event) => updateForm('appliedAt', event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-deadline" className={FIELD_LABEL}>
                  截止日期
                </Label>
                <Input
                  id="app-deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(event) => updateForm('deadline', event.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-jd" className={FIELD_LABEL}>
                岗位 JD
              </Label>
              <Textarea
                id="app-jd"
                rows={4}
                value={form.jd}
                onChange={(event) => updateForm('jd', event.target.value)}
                placeholder="粘贴岗位描述，方便后续对照修改简历"
                className="resize-y text-xs leading-relaxed"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-notes" className={FIELD_LABEL}>
                备注
              </Label>
              <Textarea
                id="app-notes"
                rows={2}
                value={form.notes}
                onChange={(event) => updateForm('notes', event.target.value)}
                placeholder="面试时间、内推人、准备事项…"
                className="resize-y text-xs leading-relaxed"
              />
            </div>
            <DialogFooter className="gap-2 sm:justify-between">
              {editing ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    setDialogOpen(false);
                    setPendingDelete(editing);
                  }}
                >
                  <Trash2 className="size-4" />
                  删除记录
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? '保存中…' : editing ? '保存修改' : '创建记录'}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除投递记录</DialogTitle>
            <DialogDescription>
              确定删除「{pendingDelete?.company} · {pendingDelete?.role}」这条投递记录吗？删除后无法恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              取消
            </Button>
            <Button variant="destructive" disabled={saving} onClick={() => void handleDelete()}>
              {saving ? '删除中…' : '删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
