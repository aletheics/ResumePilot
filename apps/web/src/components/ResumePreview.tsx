import type { ResumeData, TemplateId } from '../types/resume';
import { ClassicTemplate } from './templates/ClassicTemplate';
import { ModernTemplate } from './templates/ModernTemplate';
import { TwoColumnTemplate } from './templates/TwoColumnTemplate';

export function ResumePreview({ data, template }: { data: ResumeData; template: TemplateId }) {
  return (
    <div
      id="resume-paper"
      className="relative mx-auto flex min-h-[1123px] w-[794px] flex-col overflow-hidden bg-white text-neutral-800 shadow-[0_12px_40px_rgba(15,23,42,0.16)]"
    >
      {template === 'two-column' ? (
        <TwoColumnTemplate data={data} />
      ) : template === 'modern' ? (
        <ModernTemplate data={data} />
      ) : (
        <ClassicTemplate data={data} />
      )}
    </div>
  );
}
