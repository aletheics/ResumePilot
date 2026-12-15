import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { AtsFinding, AtsReport, AtsSeverity } from '@/lib/ats';
import { matchJob } from '@/lib/job-match';
import type { ResumeData } from '../types/resume';

const SEVERITY_LABEL: Record<AtsSeverity, string> = {
  error: '严重',
  warning: '警告',
  info: '提示',
};

/** 严重用深色实心、警告用苔绿浅底、提示用描边，沿用 Calm 主题的语义色。 */
const SEVERITY_BADGE: Record<AtsSeverity, string> = {
  error: 'bg-destructive text-white',
  warning: 'bg-accent text-accent-foreground',
  info: 'border border-border bg-background text-muted-foreground',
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
  data,
  onClose,
}: {
  open: boolean;
  report: AtsReport;
  data: ResumeData;
  onClose: () => void;
}) {
  const [tab, setTab] = useState('issues');
  const [jd, setJd] = useState('');

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const jobMatch = useMemo(() => matchJob(data, jd), [data, jd]);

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
        className="relative flex h-full w-full max-w-[420px] flex-col border-l border-border bg-background shadow-xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2 className="font-heading text-lg text-foreground">检查</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              确定性规则检查 + 本地 JD 关键词匹配，不联网也不调用 AI
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="关闭检查面板">
            <X />
          </Button>
        </header>

        <div className="border-b border-border px-4 py-4">
          <div className="flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="font-heading text-4xl leading-none text-foreground">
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
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE.error}`}>
              严重 {report.counts.error}
            </span>
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE.warning}`}>
              警告 {report.counts.warning}
            </span>
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE.info}`}>
              提示 {report.counts.info}
            </span>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-border px-4 pt-3">
            <TabsList className="w-full">
              <TabsTrigger value="issues" className="flex-1">
                问题
                {report.findings.length > 0 ? (
                  <span className="ml-1 text-[11px] tabular-nums">{report.findings.length}</span>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="match" className="flex-1">
                岗位匹配
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="issues" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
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
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE[finding.severity]}`}
                    >
                      {SEVERITY_LABEL[finding.severity]}
                    </span>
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
          </TabsContent>

          <TabsContent value="match" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <label htmlFor="check-jd" className="text-xs font-medium text-muted-foreground">
              粘贴目标岗位 JD，看看简历里已覆盖了哪些关键词
            </label>
            <Textarea
              id="check-jd"
              value={jd}
              onChange={(event) => setJd(event.target.value)}
              placeholder="从 BOSS 直聘 / 智联招聘复制岗位描述，例如：熟悉 React、TypeScript，了解 Node.js…"
              className="mt-2 min-h-28 resize-y text-xs leading-relaxed"
            />

            {jd.trim().length < 10 ? (
              <p className="mt-4 text-xs text-muted-foreground">
                粘贴 JD 后会自动在本机匹配，不消耗 AI 额度。需要完整的匹配度评分和改写建议，请到「AI 优化」页。
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex items-end justify-between">
                    <span className="text-xs text-muted-foreground">关键词覆盖率</span>
                    <span className="font-heading text-2xl leading-none text-foreground">
                      {jobMatch.coverage}%
                    </span>
                  </div>
                  <Progress value={jobMatch.coverage} className="mt-2 h-1.5" />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    已覆盖 {jobMatch.matched.length} / 共 {jobMatch.total} 个关键词
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-foreground">
                    已覆盖（{jobMatch.matched.length}）
                  </p>
                  {jobMatch.matched.length === 0 ? (
                    <p className="text-xs text-muted-foreground">暂无</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {jobMatch.matched.map((keyword) => (
                        <Badge key={keyword} variant="secondary">
                          ✓ {keyword}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-foreground">
                    简历未体现（{jobMatch.missing.length}）
                  </p>
                  {jobMatch.missing.length === 0 ? (
                    <p className="text-xs text-muted-foreground">JD 里的关键词都已覆盖</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {jobMatch.missing.map((keyword) => (
                        <Badge key={keyword} variant="outline">
                          + {keyword}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    只补充你真实掌握的关键词，不要为了匹配而编造经历。
                  </p>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </aside>
    </div>
  );
}
