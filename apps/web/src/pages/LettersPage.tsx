import { useEffect, useState, type FormEvent } from 'react';
import { Copy, Loader2, Mail, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '@/lib/api';
import { formatDateTime } from '@/lib/resume';
import type { CoverLetterItem, ResumeSummary } from '@/types/resume';

type LetterForm = {
  title: string;
  company: string;
  role: string;
  content: string;
};

const EMPTY_FORM: LetterForm = { title: '', company: '', role: '', content: '' };
const FIELD_LABEL = 'text-xs font-medium text-muted-foreground';

export function LettersPage() {
  const [items, setItems] = useState<CoverLetterItem[]>([]);
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CoverLetterItem | null>(null);
  const [form, setForm] = useState<LetterForm>(EMPTY_FORM);
  const [jd, setJd] = useState('');
  const [sourceResumeId, setSourceResumeId] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CoverLetterItem | null>(null);

  async function load() {
    try {
      const [lettersResult, resumesResult] = await Promise.all([
        api.listLetters(),
        api.listResumes(),
      ]);
      setItems(lettersResult.items);
      setResumes(resumesResult.items);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '加载求职信失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setJd('');
    setSourceResumeId(resumes[0]?.id ?? '');
    setDialogOpen(true);
  }

  function openEdit(letter: CoverLetterItem) {
    setEditing(letter);
    setForm({
      title: letter.title,
      company: letter.company,
      role: letter.role,
      content: letter.content,
    });
    setJd('');
    setSourceResumeId(resumes[0]?.id ?? '');
    setDialogOpen(true);
  }

  function updateForm<K extends keyof LetterForm>(key: K, value: LetterForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleDraft() {
    if (!sourceResumeId) {
      toast.error('请先在「简历管理」创建一份简历，再让 AI 生成求职信');
      return;
    }
    setDrafting(true);
    try {
      const resumeResult = await api.getResume(sourceResumeId);
      const result = await api.draftCoverLetter({
        resume: resumeResult.resume.data,
        company: form.company,
        role: form.role,
        jd,
      });
      updateForm('content', result.content);
      if (!form.title) {
        const title = [form.company, form.role].filter(Boolean).join(' · ') || '求职信';
        updateForm('title', title);
      }
      toast.success(result.provider === 'mock' ? '已生成本地模板版求职信，可继续修改' : 'AI 已生成求职信');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '生成失败，请稍后重试');
    } finally {
      setDrafting(false);
    }
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.updateLetter(editing.id, form);
        toast.success('已保存求职信');
      } else {
        await api.createLetter(form);
        toast.success('已创建求职信');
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
      await api.deleteLetter(pendingDelete.id);
      toast.success('已删除求职信');
      setPendingDelete(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '删除失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  }

  async function copyContent(letter: CoverLetterItem) {
    try {
      await navigator.clipboard.writeText(letter.content);
      toast.success('已复制求职信正文');
    } catch {
      toast.error('复制失败，请检查浏览器剪贴板权限');
    }
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">求职信</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            根据你的简历和岗位 JD，快速起草一封真诚、匹配的中文求职信。
          </p>
        </div>
        <Button onClick={openCreate} className="h-10 rounded-full px-5">
          <Plus className="size-4" />
          新建求职信
        </Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((index) => (
              <Skeleton key={index} className="h-52 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <Mail className="mx-auto size-8 text-primary" />
            <p className="mt-3 text-sm font-medium text-foreground">还没有求职信</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              新建一封求职信，填写公司和岗位后可以让 AI 根据简历生成初稿。
            </p>
            <Button className="mt-4 rounded-full px-5" onClick={openCreate}>
              <Plus className="size-4" />
              新建第一封求职信
            </Button>
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((letter) => (
              <li
                key={letter.id}
                className="card-hover flex flex-col rounded-2xl border border-border/70 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-foreground">
                      {letter.title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {[letter.company, letter.role].filter(Boolean).join(' · ') || '未填写公司与岗位'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-primary">
                    求职信
                  </span>
                </div>
                <p className="mt-3 line-clamp-4 flex-1 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
                  {letter.content || '暂无正文'}
                </p>
                <p className="mt-3 text-[11px] text-muted-foreground/70">
                  更新于 {formatDateTime(letter.updatedAt)}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                  <Button size="sm" onClick={() => openEdit(letter)}>
                    <Pencil className="size-3.5" />
                    编辑
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void copyContent(letter)}>
                    <Copy className="size-3.5" />
                    复制正文
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setPendingDelete(letter)}
                  >
                    <Trash2 className="size-3.5" />
                    删除
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">{editing ? '编辑求职信' : '新建求职信'}</DialogTitle>
            <DialogDescription className="text-xs">
              填写公司、岗位与 JD 后点击「AI 生成」，会基于所选简历中的真实经历起草正文。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => void handleSave(event)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="letter-title" className={FIELD_LABEL}>
                  标题
                </Label>
                <Input
                  id="letter-title"
                  value={form.title}
                  onChange={(event) => updateForm('title', event.target.value)}
                  placeholder="例如：腾讯产品实习生求职信"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="letter-company" className={FIELD_LABEL}>
                  公司
                </Label>
                <Input
                  id="letter-company"
                  value={form.company}
                  onChange={(event) => updateForm('company', event.target.value)}
                  placeholder="例如：腾讯"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="letter-role" className={FIELD_LABEL}>
                  岗位
                </Label>
                <Input
                  id="letter-role"
                  value={form.role}
                  onChange={(event) => updateForm('role', event.target.value)}
                  placeholder="例如：产品实习生"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="letter-resume" className={FIELD_LABEL}>
                  参考简历
                </Label>
                <select
                  id="letter-resume"
                  value={sourceResumeId}
                  onChange={(event) => setSourceResumeId(event.target.value)}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {resumes.length === 0 ? <option value="">暂无简历</option> : null}
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 w-full rounded-full"
                  disabled={drafting}
                  onClick={() => void handleDraft()}
                >
                  {drafting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Sparkles className="size-4 text-primary" />
                  )}
                  {drafting ? 'AI 正在起草…' : form.content ? 'AI 重新生成' : 'AI 生成求职信'}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="letter-jd" className={FIELD_LABEL}>
                岗位 JD（可选，用于让 AI 对齐岗位要求）
              </Label>
              <Textarea
                id="letter-jd"
                rows={3}
                value={jd}
                onChange={(event) => setJd(event.target.value)}
                placeholder="粘贴招聘页面上的岗位描述…"
                className="resize-y text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="letter-content" className={FIELD_LABEL}>
                求职信正文
              </Label>
              <Textarea
                id="letter-content"
                rows={12}
                value={form.content}
                onChange={(event) => updateForm('content', event.target.value)}
                placeholder="可以手动撰写，也可以点击上方「AI 生成求职信」自动起草后修改"
                className="max-h-[42vh] resize-y overflow-y-auto text-xs leading-relaxed [field-sizing:fixed]"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                取消
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? '保存中…' : editing ? '保存修改' : '创建求职信'}
              </Button>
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
            <DialogTitle>删除求职信</DialogTitle>
            <DialogDescription>
              确定删除「{pendingDelete?.title ?? ''}」吗？该操作不可撤销。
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
