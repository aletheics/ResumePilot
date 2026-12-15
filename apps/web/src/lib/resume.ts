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

export type ResumeDeletionResult = {
  data: ResumeData;
  removed: string[];
};

/** 判断指令文本是否明确提到了某个具体值（支持去掉括号补充说明，如「国家励志奖学金（2025）」匹配「国家励志奖学金」） */
function textMentionsValue(text: string, value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const base = trimmed.replace(/[（(][^）)]*[）)]/g, '').trim();
  const candidates = Array.from(new Set([trimmed, base])).filter((item) => item.length >= 2);
  for (const candidate of candidates) {
    if (/^[A-Za-z0-9+#./ -]+$/.test(candidate)) {
      // 英文技能名要求词边界，避免「Git」误匹配「github」
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`(^|[^A-Za-z0-9])${escaped}([^A-Za-z0-9]|$)`, 'i');
      if (pattern.test(text)) return true;
    } else if (text.includes(candidate)) {
      return true;
    }
  }
  return false;
}

/**
 * 从 AI 对话的自然语言指令中确定性识别「删除 / 清空」类操作：
 * - 指令里提到具体条目（如「删除证书的国家励志奖学金」「删掉技能 Git」）时只删除对应条目，其余保持不变；
 * - 只提到整块模块（如「删除教育背景」「清空联系方式」）时才清空整块。
 * 命中时直接返回删除后的简历数据，不依赖大模型，未命中返回 null 交给 AI 处理。
 */
export function deleteResumeContentByInstruction(
  data: ResumeData,
  instruction: string,
): ResumeDeletionResult | null {
  const text = instruction.trim();
  if (!text) return null;
  if (!/(删除|删掉|删去|去掉|去除|移除|清除|清空|不要|抹掉|删了)/.test(text)) return null;

  const removed: string[] = [];
  const addLabel = (label: string) => {
    if (!removed.includes(label)) removed.push(label);
  };

  if (/(清空简历|清空所有|全部删除|全部清空|所有内容都?(删|清空|去掉)|整个简历)/.test(text)) {
    return { data: createEmptyResumeData(), removed: ['简历全部内容'] };
  }

  const next = structuredClone(data);
  const basics = next.basics as unknown as Record<string, string>;

  const clearField = (field: keyof ResumeData['basics'], label: string) => {
    const value = basics[field];
    if (typeof value === 'string' && value.trim()) {
      basics[field] = '';
      addLabel(label);
    }
  };

  const contactFields: Array<[keyof ResumeData['basics'], string]> = [
    ['phone', '手机号'],
    ['email', '邮箱'],
    ['wechat', '微信'],
    ['city', '现居城市'],
    ['github', 'GitHub'],
    ['website', '个人网站'],
  ];

  // 联系方式整块删除
  const deleteContacts = /(联系方式|联系信息|联系栏|所有联系|全部联系)/.test(text);
  if (deleteContacts) {
    let any = false;
    for (const [field] of contactFields) {
      if (typeof basics[field] === 'string' && basics[field]!.trim()) {
        basics[field] = '';
        any = true;
      }
    }
    if (any) addLabel('联系方式');
  } else {
    // 按字段关键词或指令中粘贴的具体值删除联系方式
    const fieldRules: Array<{ pattern: RegExp; field: keyof ResumeData['basics']; label: string }> = [
      { pattern: /(手机号|手机号码|电话|phone)/i, field: 'phone', label: '手机号' },
      { pattern: /(邮箱|电子邮箱|邮件地址|e-?mail)/i, field: 'email', label: '邮箱' },
      { pattern: /(微信号?|wechat)/i, field: 'wechat', label: '微信' },
      { pattern: /github/i, field: 'github', label: 'GitHub' },
      { pattern: /(个人网站|作品集|博客|个人主页)/, field: 'website', label: '个人网站' },
      { pattern: /(自我评价|个人简介|个人总结|自我介绍|简介|总结)/, field: 'summary', label: '自我评价' },
      { pattern: /(到岗时间|到岗)/, field: 'availability', label: '到岗时间' },
      { pattern: /(期望薪资|期望薪酬)/, field: 'expectedSalary', label: '期望薪资' },
      { pattern: /(求职意向|目标岗位)/, field: 'jobTitle', label: '求职意向' },
      { pattern: /(期望城市|意向城市)/, field: 'expectedCity', label: '期望城市' },
    ];
    for (const rule of fieldRules) {
      if (rule.pattern.test(text)) clearField(rule.field, rule.label);
    }
    if (
      /(现居城市|所在城市|居住城市|现居住地|现居|居住地)/.test(text) ||
      (/城市/.test(text) && !/(期望城市|意向城市)/.test(text))
    ) {
      clearField('city', '现居城市');
    }
    if (/(性别)/.test(text)) clearField('gender', '性别');
    if (/(个人照片|照片|头像|免冠照)/.test(text)) clearField('photo', '个人照片');

    // 指令里直接粘贴了联系方式的原始值（手机号、邮箱等）也能识别删除
    for (const [field, label] of contactFields) {
      const value = basics[field];
      if (typeof value === 'string' && value.trim().length >= 3 && text.includes(value.trim())) {
        clearField(field, label);
      }
    }
  }

  // ---------- 教育背景：优先按学校 / 专业匹配单条 ----------
  const eduWithContent = next.education.filter(
    (item) => item.school || item.major || item.detail || item.startDate || item.endDate,
  );
  if (eduWithContent.length > 0) {
    const matchedEdu = next.education.filter((item) =>
      [item.school, item.major, item.detail].some((value) => textMentionsValue(text, value)),
    );
    const genericEdu = /(教育背景|教育经历|教育信息|学历信息|学校经历)/.test(text);
    if (matchedEdu.length > 0) {
      next.education = next.education.filter((item) => !matchedEdu.includes(item));
      addLabel(
        `教育背景：${matchedEdu
          .map((item) => [item.school, item.major].filter(Boolean).join(' '))
          .join('、')}`,
      );
    } else if (genericEdu) {
      next.education = [];
      addLabel('教育背景');
    }
  }

  // ---------- 实习 / 工作经历：优先删指定公司或指定要点 ----------
  const expWithContent = next.experiences.filter(
    (item) => item.company || item.role || item.highlights.some((h) => h.trim()),
  );
  if (expWithContent.length > 0) {
    let touched = false;
    const removedExpLabels: string[] = [];
    const kept: ResumeData['experiences'] = [];
    for (const item of next.experiences) {
      if ([item.company, item.role].some((value) => textMentionsValue(text, value))) {
        touched = true;
        removedExpLabels.push(item.company || item.role || '经历');
        continue;
      }
      const matchedHighlights = item.highlights.filter((highlight) =>
        textMentionsValue(text, highlight),
      );
      if (matchedHighlights.length > 0) {
        touched = true;
        kept.push({
          ...item,
          highlights: item.highlights.filter((highlight) => !matchedHighlights.includes(highlight)),
        });
        addLabel('实习 / 工作经历要点');
        continue;
      }
      kept.push(item);
    }
    if (touched) {
      next.experiences = kept;
      if (removedExpLabels.length > 0) {
        addLabel(`实习 / 工作经历：${removedExpLabels.join('、')}`);
      }
    } else if (/(实习经历|工作经历|工作履历|实习经验|工作经验|实习\/工作经历)/.test(text)) {
      next.experiences = [];
      addLabel('实习 / 工作经历');
    }
  }

  // ---------- 项目经历：优先删指定项目或指定要点 ----------
  const projWithContent = next.projects.filter(
    (item) => item.name || item.role || item.highlights.some((h) => h.trim()),
  );
  if (projWithContent.length > 0) {
    let touched = false;
    const removedProjectNames: string[] = [];
    const kept: ResumeData['projects'] = [];
    for (const item of next.projects) {
      if ([item.name, item.role].some((value) => textMentionsValue(text, value))) {
        touched = true;
        removedProjectNames.push(item.name || item.role || '项目');
        continue;
      }
      const matchedHighlights = item.highlights.filter((highlight) =>
        textMentionsValue(text, highlight),
      );
      if (matchedHighlights.length > 0) {
        touched = true;
        kept.push({
          ...item,
          highlights: item.highlights.filter((highlight) => !matchedHighlights.includes(highlight)),
        });
        addLabel('项目要点');
        continue;
      }
      kept.push(item);
    }
    if (touched) {
      next.projects = kept;
      if (removedProjectNames.length > 0) {
        addLabel(`项目经历：${removedProjectNames.join('、')}`);
      }
    } else if (/(项目经历|项目经验|项目)/.test(text)) {
      next.projects = [];
      addLabel('项目经历');
    }
  }

  // ---------- 校园经历：优先删指定组织 / 角色或指定要点 ----------
  const campusWithContent = next.campus.filter(
    (item) => item.organization || item.role || item.highlights.some((h) => h.trim()),
  );
  if (campusWithContent.length > 0) {
    let touched = false;
    const removedCampusLabels: string[] = [];
    const kept: ResumeData['campus'] = [];
    for (const item of next.campus) {
      if ([item.organization, item.role].some((value) => textMentionsValue(text, value))) {
        touched = true;
        removedCampusLabels.push(item.organization || item.role || '校园经历');
        continue;
      }
      const matchedHighlights = item.highlights.filter((highlight) =>
        textMentionsValue(text, highlight),
      );
      if (matchedHighlights.length > 0) {
        touched = true;
        kept.push({
          ...item,
          highlights: item.highlights.filter((highlight) => !matchedHighlights.includes(highlight)),
        });
        addLabel('校园经历要点');
        continue;
      }
      kept.push(item);
    }
    if (touched) {
      next.campus = kept;
      if (removedCampusLabels.length > 0) {
        addLabel(`校园经历：${removedCampusLabels.join('、')}`);
      }
    } else if (/(校园经历|校园经验|社团经历|学生工作)/.test(text)) {
      next.campus = [];
      addLabel('校园经历');
    }
  }

  // ---------- 荣誉奖项 / 证书：优先只删被点名的奖项，其余保留 ----------
  const hasAwards = next.awards.some((item) => item.trim());
  // 「技能证书」属于技能模块，先从文本中剔除，避免误删荣誉 / 证书
  const awardText = text.replace(/技能证书/g, '');
  if (hasAwards) {
    const matchedAwards = next.awards.filter(
      (award) => award.trim() && textMentionsValue(awardText, award),
    );
    if (matchedAwards.length > 0) {
      next.awards = next.awards.filter((award) => !matchedAwards.includes(award));
      addLabel(`荣誉奖项 / 证书：${matchedAwards.join('、')}`);
    } else if (/(荣誉奖项|荣誉证书|奖项|荣誉|获奖|奖学金|竞赛|证书|资格证书)/.test(awardText)) {
      next.awards = [];
      addLabel('荣誉奖项 / 证书');
    }
  }

  // ---------- 专业技能：优先只删被点名的技能 ----------
  const hasSkills = next.skills.some((item) => item.trim());
  if (hasSkills) {
    const matchedSkills = next.skills.filter(
      (skill) => skill.trim() && textMentionsValue(text, skill),
    );
    if (matchedSkills.length > 0) {
      next.skills = next.skills.filter((skill) => !matchedSkills.includes(skill));
      addLabel(`专业技能：${matchedSkills.join('、')}`);
    } else if (/(专业技能|技能证书|技能标签|技能特长|技能)/.test(text)) {
      next.skills = [];
      addLabel('专业技能');
    }
  }

  if (removed.length === 0) return null;
  return { data: next, removed };
}
