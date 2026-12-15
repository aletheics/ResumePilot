import { createContext, useContext } from 'react';
import { cn } from '../../lib/utils';
import type { Basics, PhotoShape, ResumeData } from '../../types/resume';

export const DEFAULT_RESUME_ACCENT = '#0E9F8E';
/** 兼容旧引用 */
export const RESUME_ACCENT = DEFAULT_RESUME_ACCENT;

export const ResumeAccentContext = createContext<string>(DEFAULT_RESUME_ACCENT);

export function useResumeAccent(): string {
  return useContext(ResumeAccentContext);
}

/** 将 #RRGGBB 转为带透明度的 8 位 hex（非法值回落默认主题色） */
export function withAlpha(hex: string, alpha: string): string {
  const safe = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : DEFAULT_RESUME_ACCENT;
  return `${safe}${alpha}`;
}

export function formatRange(start: string, end: string): string {
  if (!start && !end) return '';
  if (!start) return end;
  if (!end) return `${start} - 至今`;
  return `${start} - ${end}`;
}

export function contactList(data: ResumeData): string[] {
  const { basics } = data;
  return [basics.phone, basics.email, basics.wechat, basics.city, basics.github, basics.website].filter(
    (item) => item.trim(),
  );
}

/** 求职意向行：求职意向 · 期望城市 · 期望薪资 · 到岗时间 */
export function intentList(data: ResumeData): string[] {
  const { basics } = data;
  return [
    basics.jobTitle ? `求职意向：${basics.jobTitle}` : '',
    basics.expectedCity ? `期望城市：${basics.expectedCity}` : '',
    basics.expectedSalary ? `期望薪资：${basics.expectedSalary}` : '',
    basics.availability ? `到岗时间：${basics.availability}` : '',
  ].filter((item) => item.trim());
}

export function hasContent(data: ResumeData): {
  education: boolean;
  experience: boolean;
  projects: boolean;
  campus: boolean;
  awards: boolean;
  skills: boolean;
  empty: boolean;
} {
  const { basics } = data;
  const education = data.education.some((item) => item.school || item.major || item.detail);
  const experience = data.experiences.some((item) => item.company || item.role);
  const projects = data.projects.some((item) => item.name || item.role);
  const campus = data.campus.some((item) => item.organization || item.role);
  const awards = data.awards.length > 0;
  const skills = data.skills.length > 0;
  const empty =
    !basics.name &&
    !basics.jobTitle &&
    !basics.summary &&
    !education &&
    !experience &&
    !projects &&
    !campus &&
    !awards &&
    !skills;
  return { education, experience, projects, campus, awards, skills, empty };
}

/** 解析照片实际展示形状：用户手动选的优先，其次用上传时自动识别的结果，默认方形 */
export function resolvePhotoShape(
  basics: Pick<Basics, 'photoShape' | 'photoAutoShape'>,
): PhotoShape {
  if (basics.photoShape === 'circle' || basics.photoShape === 'square') {
    return basics.photoShape;
  }
  return basics.photoAutoShape === 'circle' ? 'circle' : 'square';
}

/** 简历模板通用照片组件：按形状渲染圆形 / 方形，圆形时自动裁成正方形避免变椭圆 */
export function ResumePhoto({
  basics,
  height,
  width,
  className,
}: {
  basics: Basics;
  height: number;
  width: number;
  className?: string;
}) {
  if (!basics.photo) return null;
  const shape = resolvePhotoShape(basics);
  const circle = shape === 'circle';
  return (
    <img
      src={basics.photo}
      alt="个人照片"
      style={{ height, width: circle ? height : width }}
      className={cn(
        'shrink-0 border object-cover',
        circle ? 'rounded-full' : 'rounded-md',
        className,
      )}
    />
  );
}
