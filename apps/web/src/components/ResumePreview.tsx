import type { ResumeData, TemplateId } from '../types/resume';
import { DEFAULT_RESUME_ACCENT, ResumeAccentContext } from './templates/shared';
import { AcademicTemplate } from './templates/AcademicTemplate';
import { BusinessTemplate } from './templates/BusinessTemplate';
import { JiangziTemplate } from './templates/JiangziTemplate';
import { JingpinTemplate } from './templates/JingpinTemplate';
import { CampusTemplate } from './templates/CampusTemplate';
import { ClassicTemplate } from './templates/ClassicTemplate';
import { ModernTemplate } from './templates/ModernTemplate';
import { QinglanTemplate } from './templates/QinglanTemplate';
import { MonoTemplate } from './templates/MonoTemplate';
import { ShenlanTemplate } from './templates/ShenlanTemplate';
import { TwoColumnTemplate } from './templates/TwoColumnTemplate';

const TEMPLATE_COMPONENTS: Record<TemplateId, typeof ClassicTemplate> = {
  classic: ClassicTemplate,
  'two-column': TwoColumnTemplate,
  modern: ModernTemplate,
  campus: CampusTemplate,
  academic: AcademicTemplate,
  business: BusinessTemplate,
  mono: MonoTemplate,
  jingpin: JingpinTemplate,
  shenlan: ShenlanTemplate,
  qinglan: QinglanTemplate,
  jiangzi: JiangziTemplate,
};

export function ResumePreview({
  data,
  template,
  accent = DEFAULT_RESUME_ACCENT,
  paperId = 'resume-paper',
}: {
  data: ResumeData;
  template: TemplateId;
  accent?: string;
  paperId?: string;
}) {
  const Template = TEMPLATE_COMPONENTS[template] ?? ClassicTemplate;

  return (
    <div
      id={paperId}
      className="relative mx-auto flex min-h-[1123px] w-[794px] flex-col overflow-hidden bg-white text-neutral-800 shadow-[0_12px_40px_rgba(15,23,42,0.16)]"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      <ResumeAccentContext.Provider value={accent || DEFAULT_RESUME_ACCENT}>
        <Template data={data} />
      </ResumeAccentContext.Provider>
    </div>
  );
}
