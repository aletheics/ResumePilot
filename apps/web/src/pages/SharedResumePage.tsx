import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Loader2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { ResumePreview } from '@/components/ResumePreview';
import { api } from '@/lib/api';
import { printResumePdf } from '@/lib/print';
import { exportResumeImage } from '@/lib/exportImage';
import { normalizeAccentColor } from '@/lib/templates';
import type { SharedResume } from '@/types/resume';

/**
 * 公开分享页：/r/<token>，无需登录。
 * 只做只读展示 + 打印 / 导出，避免把编辑能力暴露给任何拿到链接的人。
 */
export function SharedResumePage() {
  const { token = '' } = useParams();
  const [resume, setResume] = useState<SharedResume | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    api
      .getSharedResume(token)
      .then((result) => {
        if (cancelled) return;
        setResume(result.resume);
        setState('ok');
      })
      .catch(() => {
        if (!cancelled) setState('missing');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const paper = () => document.getElementById('resume-paper');

  async function handlePrint() {
    if (!resume) return;
    printResumePdf(paper(), resume.title || '简历');
  }

  async function handleExportImage() {
    if (!resume) return;
    setExporting(true);
    try {
      const name = resume.data.basics.name?.trim() || resume.title || '简历';
      await exportResumeImage(paper(), { title: name, format: 'png' });
      toast.success('图片已开始下载');
    } catch {
      toast.error('导出图片失败，请改用「打印 / 存 PDF」');
    } finally {
      setExporting(false);
    }
  }

  if (state === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          正在加载简历…
        </div>
      </div>
    );
  }

  if (state === 'missing' || !resume) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-secondary px-6 text-center">
        <BrandLogo />
        <p className="text-base font-semibold text-foreground">这份简历的分享链接已关闭</p>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          可能作者取消了分享，或者链接不完整。你可以打开 ResumePilot 自己制作一份简历。
        </p>
        <Button asChild>
          <Link to="/login">去 ResumePilot 做一份</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo />
            <span className="hidden truncate text-xs text-muted-foreground sm:block">
              {resume.data.basics.name || resume.title} 的简历
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void handlePrint()}>
              <Printer className="size-4" />
              打印 / 存 PDF
            </Button>
            <Button size="sm" disabled={exporting} onClick={() => void handleExportImage()}>
              {exporting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-4" />
              )}
              下载图片
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="origin-top scale-[0.98] sm:scale-100">
          <div className="shadow-[0_18px_60px_rgba(15,23,42,0.14)]">
            <ResumePreview
              data={resume.data}
              template={resume.template}
              accent={normalizeAccentColor(resume.accent)}
              paperId="resume-paper"
            />
          </div>
        </div>
        <p className="mt-6 text-center text-[11px] text-muted-foreground">
          由 ResumePilot 生成 · 更新于 {new Date(resume.updatedAt).toLocaleDateString('zh-CN')}
        </p>
      </main>
    </div>
  );
}
