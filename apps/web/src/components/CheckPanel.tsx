import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { AtsFinding, AtsReport, AtsSeverity } from '@/lib/ats';

const SEVERITY_LABEL: Record<AtsSeverity, string> = {
  error: '严重',
  warning: '警告',
  info: '提示',
};

/** 黑白灰三级：严重用实心、警告用浅灰、提示用描边。 */
const SEVERITY_BADGE: Record<AtsSeverity, 'default' | 'secondary' | 'outline'> = {
  error: 'default',
  warning: 'secondary',
  info: 'outline',
};

/** 把规则路径映射到编辑器里的 DOM 锚点，并滚动 + 聚焦过去。 */
function locateField(path: string) {
  const element = document.getElementById(`ats-${path.replaceAll('.', '-')}`);
  if (!element) return;

  element.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const focusTarget = element.matches('input, textarea')
    ? element
    : element.querySelector<HTMLElement>('input, textarea, [tabindex], button');
  (focusTarget ?? element).focus({ preventScroll: true });
}

export function CheckPanel({
  open,
  report,
  onClose,
}: {
  open: boolean;
  report: AtsReport;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const totalRules = Object.values(report.categories).reduce((sum, item) => sum + item.total, 0);
  const passedRules = Object.values(report.categories).reduce((sum, item) => sum + item.passed, 0);

  function goToFinding(finding: AtsFinding) {
    locateField(finding.path);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="absolute inset-0 bg-foreground/20"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-label="简历检查"
        className="relative flex h-full w-full max-w-[400px] flex-col border-l border-border bg-background shadow-xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">检查</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              确定性规则检查，在本地计算，不联网也不调用 AI
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="关闭检查面板">
            <X />
          </Button>
        </header>

        <div className="border-b border-border px-4 py-4">
          <div className="flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-semibold tabular-nums text-foreground">
                {report.score}
              </span>
              <span className="text-xs text-muted-foreground">/ 100 分</span>
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">
              {passedRules} / {totalRules} 条规则通过
            </span>
          </div>
          <Progress value={report.score} className="mt-3 h-1.5" />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge variant={SEVERITY_BADGE.error}>严重 {report.counts.error}</Badge>
            <Badge variant={SEVERITY_BADGE.warning}>警告 {report.counts.warning}</Badge>
            <Badge variant={SEVERITY_BADGE.info}>提示 {report.counts.info}</Badge>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {report.findings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-10 text-center">
              <p className="text-sm font-medium text-foreground">简历格式没有发现问题</p>
              <p className="mt-1 text-xs text-muted-foreground">
                所有规则都已通过，可以继续针对目标岗位做 AI 优化
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {report.findings.map((finding) => (
                <li
                  key={`${finding.code}-${finding.path}`}
                  className="rounded-xl border border-border bg-card p-3"
                >
                  <Badge variant={SEVERITY_BADGE[finding.severity]}>
                    {SEVERITY_LABEL[finding.severity]}
                  </Badge>
                  <p className="mt-2 text-xs leading-relaxed text-foreground">{finding.message}</p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {finding.code}
                    </span>
                    <Button size="sm" variant="outline" onClick={() => goToFinding(finding)}>
                      去修改
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
