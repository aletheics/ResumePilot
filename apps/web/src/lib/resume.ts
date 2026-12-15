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
type HighlightItem = { id: string; highlights: string[] };

function findHighlightTarget<T extends HighlightItem>(
  list: T[],
  suggestion: AiSuggestion,
): { target: T; index: number } | null {
  const original = suggestion.original.trim();
  let target = list.find((item) => item.id === suggestion.targetId);

  if (!target && original) {
    target = list.find((item) => item.highlights.some((h) => h.trim() === original));
  }
  if (!target && original) {
    target = list.find((item) =>
      item.highlights.some((h) => {
        const value = h.trim();
        return value.length > 0 && (value.includes(original) || original.includes(value));
      }),
    );
  }
  if (!target && list.length > 0) target = list[0];
  if (!target) return null;

  let index = suggestion.index;
  if (index === undefined || index < 0) {
    index = original ? target.highlights.findIndex((h) => h.trim() === original) : -1;
    if (index < 0) index = 0;
  }
  return { target, index };
}

/**
 * 把一条 AI 建议写回简历数据，返回新对象（不修改入参）。
 * 优先使用 targetId 精确定位；模型未给出 / 给出不存在的 id 时，按「原文内容」自动匹配条目，
 * 避免出现「该建议对应的简历条目已不存在」导致无法应用。
 */
export function applySuggestion(data: ResumeData, suggestion: AiSuggestion): ResumeData | null {
  const next = structuredClone(data);
  const original = suggestion.original.trim();

  switch (suggestion.section) {
    case 'basics': {
      const basicsFields = [
        'name',
        'photo',
        'gender',
        'jobTitle',
        'phone',
        'email',
        'wechat',
        'city',
        'expectedCity',
        'expectedSalary',
        'availability',
        'github',
        'website',
        'summary',
      ] as const;
      const fieldAliases: Record<string, string> = {
        availability: 'availability',
        到岗时间: 'availability',
        到岗: 'availability',
        实习时长: 'availability',
        实习时间: 'availability',
        arrivaltime: 'availability',
        'arrival time': 'availability',
        expectedcity: 'expectedCity',
        期望城市: 'expectedCity',
        意向城市: 'expectedCity',
        expectedsalary: 'expectedSalary',
        期望薪资: 'expectedSalary',
        期望薪酬: 'expectedSalary',
        jobtitle: 'jobTitle',
        求职意向: 'jobTitle',
        目标岗位: 'jobTitle',
        phone: 'phone',
        手机: 'phone',
        手机号: 'phone',
        电话: 'phone',
        email: 'email',
        邮箱: 'email',
        wechat: 'wechat',
        微信: 'wechat',
        city: 'city',
        现居城市: 'city',
        所在城市: 'city',
        name: 'name',
        姓名: 'name',
        gender: 'gender',
        性别: 'gender',
        github: 'github',
        website: 'website',
        个人网站: 'website',
        作品集: 'website',
        summary: 'summary',
        自我评价: 'summary',
        个人简介: 'summary',
        简介: 'summary',
        总结: 'summary',
      };
      const rawField = (suggestion.field || 'summary').trim();
      let field: string = fieldAliases[rawField] ?? fieldAliases[rawField.toLowerCase()] ?? rawField;

      if (!(basicsFields as readonly string[]).includes(field) || field === 'photo') {
        // 字段名无法识别时，先按原文匹配当前已有的基本信息字段，避免误写进自我评价
        const original = suggestion.original.trim();
        const matched = Object.entries(next.basics).find(
          ([key, value]) =>
            !key.startsWith('photo') &&
            typeof value === 'string' &&
            value.trim().length > 0 &&
            value.trim() === original,
        );
        if (matched) {
          field = matched[0];
        } else if (original && next.basics.summary.trim() === original) {
          field = 'summary';
        } else if (/summary|自我|简介|总结/i.test(rawField)) {
          field = 'summary';
        } else {
          return null;
        }
      }

      (next.basics as unknown as Record<string, string>)[field] = suggestion.rewritten;
      return next;
    }
    case 'education': {
      let target = next.education.find((item) => item.id === suggestion.targetId);
      if (!target && original) {
        target = next.education.find(
          (item) =>
            item.detail.trim() === original ||
            (item.school.trim() && original.includes(item.school.trim())),
        );
      }
      if (!target && next.education.length > 0) target = next.education[0];
      if (!target) return null;
      target.detail = suggestion.rewritten;
      return next;
    }
    case 'experience': {
      const resolved = findHighlightTarget(next.experiences, suggestion);
      if (!resolved) return null;
      resolved.target.highlights = replaceAt(
        resolved.target.highlights,
        resolved.index,
        suggestion.rewritten,
      );
      return next;
    }
    case 'project': {
      const resolved = findHighlightTarget(next.projects, suggestion);
      if (!resolved) return null;
      resolved.target.highlights = replaceAt(
        resolved.target.highlights,
        resolved.index,
        suggestion.rewritten,
      );
      return next;
    }
    case 'campus': {
      const resolved = findHighlightTarget(next.campus, suggestion);
      if (!resolved) return null;
      resolved.target.highlights = replaceAt(
        resolved.target.highlights,
        resolved.index,
        suggestion.rewritten,
      );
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
