import type {
  AiSuggestion,
  CampusItem,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeData,
} from '../types/resume';

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function createEmptyResumeData(): ResumeData {
  return {
    basics: {
      name: '',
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

export function newEducation(): EducationItem {
  return {
    id: newId('edu'),
    school: '',
    major: '',
    degree: '本科',
    startDate: '',
    endDate: '',
    detail: '',
  };
}

export function newExperience(): ExperienceItem {
  return {
    id: newId('exp'),
    company: '',
    role: '',
    startDate: '',
    endDate: '',
    highlights: [''],
  };
}

export function newProject(): ProjectItem {
  return {
    id: newId('prj'),
    name: '',
    role: '',
    startDate: '',
    endDate: '',
    highlights: [''],
  };
}

export function newCampus(): CampusItem {
  return {
    id: newId('cmp'),
    organization: '',
    role: '',
    startDate: '',
    endDate: '',
    highlights: [''],
  };
}

export function parseSkills(value: string): string[] {
  return value
    .split(/[,，、;；]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function isEmptyResume(data: ResumeData): boolean {
  const { basics } = data;
  return (
    !basics.name &&
    !basics.jobTitle &&
    !basics.summary &&
    data.education.length === 0 &&
    data.experiences.length === 0 &&
    data.projects.length === 0 &&
    data.campus.length === 0 &&
    data.awards.length === 0 &&
    data.skills.length === 0
  );
}

function replaceAt(list: string[], index: number, value: string): string[] {
  const next = [...list];
  if (index >= next.length) next.push(value);
  else next[index] = value;
  return next;
}

/**
 * 把一条 AI 建议写回简历数据，返回新对象（不修改入参）。
 * 定位不到目标条目时返回 null，由调用方提示用户。
 */
export function applySuggestion(data: ResumeData, suggestion: AiSuggestion): ResumeData | null {
  const next = structuredClone(data);

  switch (suggestion.section) {
    case 'basics': {
      next.basics.summary = suggestion.rewritten;
      return next;
    }
    case 'education': {
      const target = next.education.find((item) => item.id === suggestion.targetId);
      if (!target) return null;
      target.detail = suggestion.rewritten;
      return next;
    }
    case 'experience': {
      const target = next.experiences.find((item) => item.id === suggestion.targetId);
      if (!target) return null;
      target.highlights = replaceAt(target.highlights, suggestion.index ?? 0, suggestion.rewritten);
      return next;
    }
    case 'project': {
      const target = next.projects.find((item) => item.id === suggestion.targetId);
      if (!target) return null;
      target.highlights = replaceAt(target.highlights, suggestion.index ?? 0, suggestion.rewritten);
      return next;
    }
    case 'campus': {
      const target = next.campus.find((item) => item.id === suggestion.targetId);
      if (!target) return null;
      target.highlights = replaceAt(target.highlights, suggestion.index ?? 0, suggestion.rewritten);
      return next;
    }
    case 'skills': {
      const merged = [...next.skills, ...parseSkills(suggestion.rewritten)];
      next.skills = Array.from(new Set(merged));
      return next;
    }
    default:
      return null;
  }
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
