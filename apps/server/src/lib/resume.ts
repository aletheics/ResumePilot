import { randomUUID } from 'node:crypto';
import type {
  CampusItem,
  ExperienceItem,
  PhotoShape,
  PhotoShapeMode,
  ProjectItem,
  ResumeData,
  ResumeTemplate,
} from '../types.js';

export function createId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function createDefaultResumeData(): ResumeData {
  return {
    basics: {
      name: '',
      photo: '',
      photoShape: 'auto',
      photoAutoShape: 'square',
      gender: '',
      jobTitle: '',
      phone: '',
      email: '',
      wechat: '',
      city: '',
      expectedCity: '',
      expectedSalary: '',
      availability: '',
      github: '',
      website: '',
      summary: '',
    },
    education: [],
    experiences: [],
    projects: [],
    campus: [],
    awards: [],
    skills: [],
  };
}

export const DEFAULT_RESUME_ACCENT = '#0E9F8E';

export function normalizeAccent(value: unknown): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return DEFAULT_RESUME_ACCENT;
}

const RESUME_TEMPLATES: readonly ResumeTemplate[] = [
  'classic',
  'two-column',
  'modern',
  'campus',
  'academic',
  'business',
  'mono',
  'jingpin',
  'shenlan',
  'qinglan',
  'jiangzi',
];

export function normalizeTemplate(value: unknown): ResumeTemplate {
  if (typeof value === 'string' && (RESUME_TEMPLATES as readonly string[]).includes(value)) {
    return value as ResumeTemplate;
  }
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
export function normalizePhotoShape(value: unknown): PhotoShape {
  return value === 'circle' ? 'circle' : 'square';
}

export function normalizePhotoShapeMode(value: unknown): PhotoShapeMode {
  return value === 'circle' || value === 'square' ? value : 'auto';
}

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

  const campus: CampusItem[] = asArray(raw.campus).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('cmp'),
      organization: asString(row.organization),
      role: asString(row.role),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      highlights: asStringArray(row.highlights),
    };
  });

  return {
    basics: {
      name: asString(rawBasics.name),
      photo: asString(rawBasics.photo).slice(0, 4_000_000),
      photoShape: normalizePhotoShapeMode(rawBasics.photoShape),
      photoAutoShape: normalizePhotoShape(rawBasics.photoAutoShape),
      gender: asString(rawBasics.gender),
      jobTitle: asString(rawBasics.jobTitle),
      phone: asString(rawBasics.phone),
      email: asString(rawBasics.email),
      wechat: asString(rawBasics.wechat),
      city: asString(rawBasics.city),
      expectedCity: asString(rawBasics.expectedCity),
      expectedSalary: asString(rawBasics.expectedSalary),
      availability: asString(rawBasics.availability),
      github: asString(rawBasics.github),
      website: asString(rawBasics.website),
      summary: asString(rawBasics.summary),
    },
    education,
    experiences,
    projects,
    campus,
    awards: asStringArray(raw.awards),
    skills: asStringArray(raw.skills),
  };
}

/** 把简历压成纯文本，喂给 AI 或做关键词匹配 */
export function resumeToText(data: ResumeData): string {
  const { basics } = data;
  const lines: string[] = [
    basics.name,
    basics.gender,
    basics.jobTitle,
    basics.summary,
    basics.city,
    basics.expectedCity,
    basics.expectedSalary,
    basics.availability,
    ...data.education.map((item) => `${item.school} ${item.major} ${item.degree} ${item.detail}`),
    ...data.experiences.flatMap((item) => [item.company, item.role, ...item.highlights]),
    ...data.projects.flatMap((item) => [item.name, item.role, ...item.highlights]),
    ...data.campus.flatMap((item) => [item.organization, item.role, ...item.highlights]),
    ...data.awards,
    ...data.skills,
  ];
  return lines.filter(Boolean).join('\n');
}
