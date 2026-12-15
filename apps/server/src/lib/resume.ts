import { randomUUID } from 'node:crypto';
import type { ExperienceItem, ProjectItem, ResumeData, ResumeTemplate } from '../types.js';

export function createId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function createDefaultResumeData(): ResumeData {
  return {
    basics: {
      name: '',
      jobTitle: '',
      phone: '',
      email: '',
      city: '',
      github: '',
      website: '',
      summary: '',
    },
    education: [],
    experiences: [],
    projects: [],
    skills: [],
  };
}

export function normalizeTemplate(value: unknown): ResumeTemplate {
  if (value === 'two-column' || value === 'modern' || value === 'classic') return value;
  return 'classic';
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** 把前端传来的任意 JSON 收敛成稳定的简历结构，避免脏数据写进 db.json */
export function normalizeResumeData(input: unknown): ResumeData {
  const raw = (input ?? {}) as Record<string, unknown>;
  const rawBasics = (raw.basics ?? {}) as Record<string, unknown>;

  const education = asArray(raw.education).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('edu'),
      school: asString(row.school),
      major: asString(row.major),
      degree: asString(row.degree),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      detail: asString(row.detail),
    };
  });

  const experiences: ExperienceItem[] = asArray(raw.experiences).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('exp'),
      company: asString(row.company),
      role: asString(row.role),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      highlights: asStringArray(row.highlights),
    };
  });

  const projects: ProjectItem[] = asArray(raw.projects).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('prj'),
      name: asString(row.name),
      role: asString(row.role),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      highlights: asStringArray(row.highlights),
    };
  });

  return {
    basics: {
      name: asString(rawBasics.name),
      jobTitle: asString(rawBasics.jobTitle),
      phone: asString(rawBasics.phone),
      email: asString(rawBasics.email),
      city: asString(rawBasics.city),
      github: asString(rawBasics.github),
      website: asString(rawBasics.website),
      summary: asString(rawBasics.summary),
    },
    education,
    experiences,
    projects,
    skills: asStringArray(raw.skills),
  };
}

/** 把简历压成纯文本，喂给 AI 或做关键词匹配 */
export function resumeToText(data: ResumeData): string {
  const { basics } = data;
  const lines: string[] = [
    basics.name,
    basics.jobTitle,
    basics.summary,
    basics.city,
    ...data.education.map((item) => `${item.school} ${item.major} ${item.degree} ${item.detail}`),
    ...data.experiences.flatMap((item) => [item.company, item.role, ...item.highlights]),
    ...data.projects.flatMap((item) => [item.name, item.role, ...item.highlights]),
    ...data.skills,
  ];
  return lines.filter(Boolean).join('\n');
}
