import { ExternalLink, GraduationCap, Info, MapPin, Sparkles, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Opportunity } from '@/lib/opportunities';
import { CompanyMark } from './CompanyMark';

type OpportunityDialogProps = {
  opportunity: Opportunity | null;
  onClose: () => void;
  onOptimize: (opportunity: Opportunity) => void;
};

export function OpportunityDialog({ opportunity, onClose, onOptimize }: OpportunityDialogProps) {
  return (
    <Dialog
      open={opportunity !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        {opportunity ? (
          <>
            <DialogHeader>
              <div className="flex items-start gap-3 pr-7">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft">
                  <CompanyMark
                    name={opportunity.company}
                    color={opportunity.color}
                    logoUrl={opportunity.logoUrl}
                    className="size-9"
                  />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-lg font-semibold text-ink">
                    {opportunity.title}
                  </DialogTitle>
                  <DialogDescription className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs">
                    <span>{opportunity.company}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opportunity.category}方向</span>
                    <span aria-hidden="true">·</span>
                    <span>{opportunity.source ?? '示例岗位'}</span>
                    {opportunity.publishedAt ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>发布于 {new Date(opportunity.publishedAt).toLocaleDateString('zh-CN')}</span>
                      </>
                    ) : null}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="flex flex-wrap gap-2 text-xs text-foreground/75">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5">
                <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                {opportunity.city}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5">
                <GraduationCap className="size-3.5 text-primary" aria-hidden="true" />
                {opportunity.degree}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5">
                <Wallet className="size-3.5 text-primary" aria-hidden="true" />
                {opportunity.salary}
              </span>
            </div>

            <p className="text-[13px] leading-relaxed text-foreground/75">{opportunity.summary}</p>

            <div className="flex flex-wrap gap-1.5">
              {opportunity.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand-light px-2.5 py-1 text-[11px] font-medium text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="rounded-xl bg-brand-soft p-3.5 text-xs leading-relaxed text-foreground/75">
              <p className="flex items-center gap-1.5 font-medium text-ink">
                <Info className="size-3.5 text-primary" aria-hidden="true" />
                求职小贴士
              </p>
              <ul className="mt-2 space-y-1.5">
                <li>· 先用这份岗位的 JD 做一次 AI 优化，让简历关键词与岗位要求对齐。</li>
                <li>· 建议一岗一版，把最能体现成果的经历放在前面。</li>
                <li>· 岗位来自公开渠道发布的信息，真实投递请前往原岗位详情页并核实企业信息。</li>
              </ul>
            </div>

            <DialogFooter>
              {opportunity.sourceUrl ? (
                <Button variant="outline" asChild>
                  <a href={opportunity.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" aria-hidden="true" />
                    查看原岗位
                  </a>
                </Button>
              ) : null}
              <Button variant="outline" onClick={onClose}>
                关闭
              </Button>
              <Button onClick={() => onOptimize(opportunity)}>
                <Sparkles className="size-4" aria-hidden="true" />
                去优化简历
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
