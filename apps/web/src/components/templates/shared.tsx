import type { ResumeData } from '../../types/resume';

/** Calm 主题的苔绿强调色，用于模板中的栏目标记与分隔 */
export const RESUME_ACCENT = '#337344';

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
