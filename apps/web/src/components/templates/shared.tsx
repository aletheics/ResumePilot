import type { ResumeData } from '../../types/resume';

export function formatRange(start: string, end: string): string {
  if (!start && !end) return '';
  if (!start) return end;
  if (!end) return `${start} - 至今`;
  return `${start} - ${end}`;
}

export function contactList(data: ResumeData): string[] {
  const { basics } = data;
  return [basics.phone, basics.email, basics.city, basics.github, basics.website].filter((item) =>
    item.trim(),
  );
}

export function hasContent(data: ResumeData): {
  education: boolean;
  experience: boolean;
  projects: boolean;
  skills: boolean;
  empty: boolean;
} {
  const { basics } = data;
  const education = data.education.some((item) => item.school || item.major || item.detail);
  const experience = data.experiences.some((item) => item.company || item.role);
  const projects = data.projects.some((item) => item.name || item.role);
  const skills = data.skills.length > 0;
  const empty =
    !basics.name &&
    !basics.jobTitle &&
    !basics.summary &&
    !education &&
    !experience &&
    !projects &&
    !skills;
  return { education, experience, projects, skills, empty };
}
