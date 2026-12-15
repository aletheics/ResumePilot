import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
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

const SEVERITY_STYLE: Record<AtsSeverity, string> = {
  error: 'bg-[#FEECEC] text-[#D93A3F]',
  warning: 'bg-peach-light text-[#C96A52]',
  info: 'bg-brand-light text-primary',
};

const SEVERITY_ICON: Record<AtsSeverity, typeof Info> = {
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
};

/** 供编辑器「检查」标签页内嵌使用的确定性检查面板 */
export function CheckContent({
  report,
  data,
  onGoFix,
}: {
  report: AtsReport;
  data: ResumeData;
  onGoFix: (path: string) => void;
}) {
  const [tab, setTab] = useState('issues');
  const [jd, setJd] = useState('');

  const jobMatch = useMemo(() => matchJob(data, jd), [data, jd]);

  const totalRules = Object.values(report.categories).reduce((sum, item) => sum + item.total, 0);
  const passedRules = Object.values(report.categories).reduce((sum, item) => sum + item.passed, 0);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-end justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-foreground">{report.score}</span>
            <span className="text-xs text-muted-foreground">/ 100 分</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {passedRules} / {totalRules} 条规则通过
          </span>
        </div>
        <Progress value={report.score} className="mt-3 h-1.5" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${SEVERITY_STYLE.error}`}>
            严重 {report.counts.error}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${SEVERITY_STYLE.warning}`}>
            警告 {report.counts.warning}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${SEVERITY_STYLE.info}`}>
            提示 {report.counts.info}
          </span>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          确定性规则检查，在本地计算，不联网也不调用 AI；规则参考智联招聘、BOSS 直聘的中文校招简历常见规范。
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full">
          <TabsTrigger value="issues" className="flex-1">
            问题
            {report.findings.length > 0 ? (
              <span className="ml-1 text-[11px]">{report.findings.length}</span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="match" className="flex-1">
            岗位匹配
          </TabsTrigger>
        </TabsList>

        <TabsContent value="issues" className="mt-3">
          {report.findings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center">
              <CheckCircle2 className="mx-auto size-7 text-[#3AA894]" />
              <p className="mt-2 text-sm font-medium text-foreground">简历格式没有发现问题</p>
              <p className="mt-1 text-xs text-muted-foreground">
                所有规则都已通过，可以继续针对目标岗位做 AI 优化
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {report.findings.map((finding: AtsFinding) => {
                const Icon = SEVERITY_ICON[finding.severity];
                return (
                  <li
                    key={`${finding.code}-${finding.path}`}
                    className="rounded-2xl border border-border bg-card p-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${SEVERITY_STYLE[finding.severity]}`}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${SEVERITY_STYLE[finding.severity]}`}
                          >
                            {SEVERITY_LABEL[finding.severity]}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {finding.code}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-foreground">
                          {finding.message}
                        </p>
                        <div className="mt-2 flex justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onGoFix(finding.path)}
                          >
                            去修改
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="match" className="mt-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <label htmlFor="check-jd" className="text-xs font-medium text-foreground">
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
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                粘贴 JD 后会自动在本机匹配，不消耗 AI 额度。需要完整的匹配度评分和改写建议，请点击右上角「AI 优化」。
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex items-end justify-between">
                    <span className="text-xs text-muted-foreground">关键词覆盖率</span>
                    <span className="text-2xl font-bold text-primary">{jobMatch.coverage}%</span>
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
                        <Badge key={keyword} className="bg-mint-light text-[#2E9A86]">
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
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
