import type { EducationItem, ExperienceItem, ProjectItem, ResumeData } from '../types/resume';

export type AtsSeverity = 'error' | 'warning' | 'info';

export type AtsFinding = {
  code: string;
  severity: AtsSeverity;
  /** 简历数据的路径，例如 `basics.email`、`experience.exp_1`，用于在编辑器里定位字段。 */
  path: string;
  message: string;
};

export type AtsReport = {
  findings: AtsFinding[];
  counts: Record<AtsSeverity, number>;
  score: number;
  categories: Record<string, { total: number; passed: number }>;
};

type AtsRuleCode =
  | 'MISSING_NAME'
  | 'MISSING_EMAIL'
  | 'MALFORMED_EMAIL'
  | 'MISSING_PHONE'
  | 'EMPTY_PERIOD'
  | 'REVERSED_PERIOD'
  | 'MISSING_EXPERIENCE_DESCRIPTION'
  | 'NO_QUANTIFIED_RESULT'
  | 'SHORT_SUMMARY'
  | 'MISSING_SKILLS';

export type AtsCategory = 'contact' | 'dates' | 'writing' | 'skills';

export const ATS_CATEGORY_LABELS: Record<AtsCategory, string> = {
  contact: '联系方式',
  dates: '时间信息',
  writing: '内容表达',
  skills: '技能标签',
};

const RULE_META: Record<AtsRuleCode, { severity: AtsSeverity; category: AtsCategory }> = {
  MISSING_NAME: { severity: 'error', category: 'contact' },
  MISSING_EMAIL: { severity: 'error', category: 'contact' },
  MALFORMED_EMAIL: { severity: 'error', category: 'contact' },
  MISSING_PHONE: { severity: 'warning', category: 'contact' },
  EMPTY_PERIOD: { severity: 'warning', category: 'dates' },
  REVERSED_PERIOD: { severity: 'error', category: 'dates' },
  MISSING_EXPERIENCE_DESCRIPTION: { severity: 'warning', category: 'writing' },
  NO_QUANTIFIED_RESULT: { severity: 'warning', category: 'writing' },
  SHORT_SUMMARY: { severity: 'warning', category: 'writing' },
  MISSING_SKILLS: { severity: 'info', category: 'skills' },
};

const SEVERITY_ORDER: Record<AtsSeverity, number> = { error: 0, warning: 1, info: 2 };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ONGOING_PATTERN = /^(至今|现在|目前|present|now|current)$/i;
const YEAR_MONTH_PATTERN = /^(\d{4})(?:[./-](\d{1,2}))?$/;
const QUANTIFIED_PATTERN = /[0-9０-９]|[%％]/;
const MIN_SUMMARY_LENGTH = 20;

/** 一条已经判定过通过与否的检查；pass 的检查只计入分数，不产生 finding。 */
type AtsCheck = {
  code: AtsRuleCode;
  path: string;
  passed: boolean;
  message: string;
};

const text = (value: string) => value.trim();

/** 把 `2024.06` / `2024-6` / `2024` 归一成可比较的月份序号；无法解析或是「至今」时返回 null。 */
function parseMonth(value: string): number | null {
  const normalized = text(value)
    .replace(/年/g, '.')
    .replace(/月/g, '')
    .replace(/\s+/g, '');

  if (!normalized || ONGOING_PATTERN.test(normalized)) return null;

  const matched = YEAR_MONTH_PATTERN.exec(normalized);
  if (!matched) return null;

  const year = Number(matched[1]);
  const month = matched[2] ? Number(matched[2]) : 1;
  if (!Number.isFinite(year) || month < 1 || month > 12) return null;

  return year * 12 + (month - 1);
}

/** 起止时间都存在且可比较时返回是否颠倒；无法判断时返回 null。 */
function isReversedPeriod(start: string, end: string): boolean | null {
  const startMonth = parseMonth(start);
  const endMonth = parseMonth(end);
  if (startMonth === null || endMonth === null) return null;
  return startMonth > endMonth;
}

function isBlankEducation(item: EducationItem): boolean {
  return [item.school, item.major, item.degree, item.startDate, item.endDate, item.detail].every(
    (value) => !text(value),
  );
}

function isBlankExperience(item: ExperienceItem): boolean {
  const hasHighlight = item.highlights.some((highlight) => text(highlight));
  return (
    !text(item.company) && !text(item.role) && !text(item.startDate) && !text(item.endDate) && !hasHighlight
  );
}

function isBlankProject(item: ProjectItem): boolean {
  const hasHighlight = item.highlights.some((highlight) => text(highlight));
  return (
    !text(item.name) && !text(item.role) && !text(item.startDate) && !text(item.endDate) && !hasHighlight
  );
}

/**
 * 纯前端的确定性 ATS 规则检查：不调用后端、不调用模型，输入简历数据即输出报告。
 * 总分 = 通过规则数 / 适用规则总数（取整百分比）。
 */
export function checkResume(data: ResumeData): AtsReport {
  const checks: AtsCheck[] = [];
  const push = (code: AtsRuleCode, path: string, passed: boolean, message: string) => {
    checks.push({ code, path, passed, message });
  };

  const { basics } = data;

  // 联系方式
  const name = text(basics.name);
  push('MISSING_NAME', 'basics.name', Boolean(name), '还没有填写姓名，简历缺少姓名时招聘系统很难正确归档');

  const email = text(basics.email);
  if (email) {
    push('MALFORMED_EMAIL', 'basics.email', EMAIL_PATTERN.test(email), `邮箱「${email}」格式不正确，招聘系统可能解析失败`);
  } else {
    push('MISSING_EMAIL', 'basics.email', false, '还没有填写邮箱，HR 无法回复你');
  }

  const phone = text(basics.phone);
  push('MISSING_PHONE', 'basics.phone', Boolean(phone), '还没有填写手机号，建议补充方便 HR 直接联系');

  // 教育经历的时间
  for (const item of data.education) {
    if (isBlankEducation(item)) continue;
    const label = text(item.school) || '这条教育经历';
    const hasPeriod = Boolean(text(item.startDate) || text(item.endDate));

    push(
      'EMPTY_PERIOD',
      `education.${item.id}`,
      hasPeriod,
      `「${label}」没有填写起止时间，招聘系统无法推算你的在读或毕业时间`,
    );

    const reversed = isReversedPeriod(item.startDate, item.endDate);
    if (reversed !== null) {
      push(
        'REVERSED_PERIOD',
        `education.${item.id}`,
        !reversed,
        `「${label}」的时间顺序写反了（${text(item.startDate)} - ${text(item.endDate)}），开始时间不应晚于结束时间`,
      );
    }
  }

  // 实习 / 项目的时间与要点
  for (const item of data.experiences) {
    if (isBlankExperience(item)) continue;
    const label = text(item.company) || '这条实习经历';
    const hasPeriod = Boolean(text(item.startDate) || text(item.endDate));

    push(
      'EMPTY_PERIOD',
      `experience.${item.id}`,
      hasPeriod,
      `「${label}」没有填写起止时间，招聘系统会认为这段经历信息不完整`,
    );

    const reversed = isReversedPeriod(item.startDate, item.endDate);
    if (reversed !== null) {
      push(
        'REVERSED_PERIOD',
        `experience.${item.id}`,
        !reversed,
        `「${label}」的时间顺序写反了（${text(item.startDate)} - ${text(item.endDate)}），开始时间不应晚于结束时间`,
      );
    }

    push(
      'MISSING_EXPERIENCE_DESCRIPTION',
      `experience.${item.id}`,
      item.highlights.some((highlight) => text(highlight)),
      `「${label}」这条经历还没有写任何工作要点，建议按「做了什么 + 怎么做 + 结果」补充`,
    );
  }

  for (const item of data.projects) {
    if (isBlankProject(item)) continue;
    const label = text(item.name) || '这个项目';
    const hasPeriod = Boolean(text(item.startDate) || text(item.endDate));

    push(
      'EMPTY_PERIOD',
      `project.${item.id}`,
      hasPeriod,
      `「${label}」没有填写起止时间，招聘系统无法判断项目的完成时间`,
    );

    const reversed = isReversedPeriod(item.startDate, item.endDate);
    if (reversed !== null) {
      push(
        'REVERSED_PERIOD',
        `project.${item.id}`,
        !reversed,
        `「${label}」的时间顺序写反了（${text(item.startDate)} - ${text(item.endDate)}），开始时间不应晚于结束时间`,
      );
    }

    push(
      'MISSING_EXPERIENCE_DESCRIPTION',
      `project.${item.id}`,
      item.highlights.some((highlight) => text(highlight)),
      `「${label}」这个项目还没有写任何要点，建议补充技术栈、你的职责和结果`,
    );
  }

  // 量化结果（全篇至少有一条带数字/百分比的要点）
  const highlights = [...data.experiences.flatMap((item) => item.highlights), ...data.projects.flatMap((item) => item.highlights)]
    .map(text)
    .filter(Boolean);

  if (highlights.length > 0) {
    push(
      'NO_QUANTIFIED_RESULT',
      'experiences',
      highlights.some((highlight) => QUANTIFIED_PATTERN.test(highlight)),
      '所有要点里都没有数字或百分比，建议补充量化结果，例如「首屏加载从 3.2s 降到 1.1s」',
    );
  }

  // 个人简介
  const summary = text(basics.summary);
  push(
    'SHORT_SUMMARY',
    'basics.summary',
    summary.length >= MIN_SUMMARY_LENGTH,
    summary
      ? `个人简介只有 ${summary.length} 字，建议写到 ${MIN_SUMMARY_LENGTH} 字以上，说明你的方向、擅长和结果`
      : '还没有填写个人简介，建议用 2-3 句说明你的求职方向与代表性成果',
  );

  // 技能标签
  push(
    'MISSING_SKILLS',
    'skills',
    data.skills.length > 0,
    '还没有填写技能标签，建议按目标岗位 JD 里出现的名词补充',
  );

  const findings: AtsFinding[] = checks
    .filter((check) => !check.passed)
    .map((check) => ({
      code: check.code,
      severity: RULE_META[check.code].severity,
      path: check.path,
      message: check.message,
    }))
    .sort((left, right) => SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]);

  const counts: Record<AtsSeverity, number> = { error: 0, warning: 0, info: 0 };
  for (const finding of findings) counts[finding.severity] += 1;

  const categories: Record<string, { total: number; passed: number }> = {
    contact: { total: 0, passed: 0 },
    dates: { total: 0, passed: 0 },
    writing: { total: 0, passed: 0 },
    skills: { total: 0, passed: 0 },
  };

  let passedRules = 0;
  for (const check of checks) {
    const bucket = categories[RULE_META[check.code].category];
    bucket.total += 1;
    if (check.passed) {
      bucket.passed += 1;
      passedRules += 1;
    }
  }

  const score = checks.length === 0 ? 100 : Math.round((passedRules / checks.length) * 100);

  return { findings, counts, score, categories };
}
