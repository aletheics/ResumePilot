import type { ResumeData } from '../types/resume';

/** 常见的 JD 英文停用词，不作为技能关键词 */
const EN_STOPWORDS = new Set([
  'and', 'or', 'the', 'to', 'of', 'in', 'on', 'for', 'with', 'a', 'an', 'is', 'are', 'be', 'as',
  'at', 'by', 'from', 'that', 'this', 'it', 'we', 'you', 'your', 'our', 'will', 'can', 'have',
  'has', 'not', 'but', 'if', 'so', 'well', 'more', 'than', 'about', 'into', 'over', 'per', 'etc',
  'job', 'team', 'work', 'working', 'experience', 'years', 'year', 'ability', 'skills', 'skill',
  'good', 'strong', 'familiar', 'knowledge', 'related', 'others', 'other', 'using', 'use', 'used',
]);

/** 中文简历常见关键词词典：仅当 JD 中出现时才纳入匹配，避免把口语词当成关键词 */
const ZH_KEYWORDS = [
  '前端', '后端', '全栈', '算法', '测试', '运维', '嵌入式', '数据分析', '数据挖掘', '机器学习',
  '深度学习', '大模型', '自然语言处理', '计算机视觉', '推荐系统', '产品经理', '产品设计', '交互设计',
  '视觉设计', '运营', '新媒体', '市场营销', '项目管理', '需求分析', '用户研究', '用户增长', '商业分析',
  '数据可视化', '微服务', '分布式', '高并发', '性能优化', '工程化', '组件化', '自动化测试', '云原生',
  '容器化', '数据库', '数据结构', '设计模式', '计算机网络', '操作系统', '编译原理', '团队协作',
  '沟通能力', '学习能力', '抗压能力', '责任心', '英语', '四六级', '奖学金', '竞赛', '实习',
];

const EN_TOKEN_PATTERN = /[A-Za-z][A-Za-z0-9+#./-]*/g;

function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/[.,;:]+$/g, '');
}

/** 从 JD 文本里提取去重后的关键词（英文技术词 + 中文词典词） */
export function extractKeywords(jd: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const add = (token: string) => {
    const key = token.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(token);
  };

  for (const raw of jd.match(EN_TOKEN_PATTERN) ?? []) {
    const token = normalizeToken(raw);
    if (token.length < 2) continue;
    if (EN_STOPWORDS.has(token)) continue;
    if (/^\d+$/.test(token)) continue;
    // 保留原始大小写比较美观（如 React、TypeScript），去重时用小写
    add(raw.replace(/[.,;:]+$/g, ''));
  }

  for (const word of ZH_KEYWORDS) {
    if (jd.includes(word)) add(word);
  }

  return result;
}

/** 把简历数据压成纯文本，用于关键词匹配 */
export function resumePlainText(data: ResumeData): string {
  const { basics } = data;
  return [
    basics.name, basics.gender, basics.jobTitle, basics.summary,
    basics.city, basics.expectedCity, basics.expectedSalary, basics.availability,
    basics.phone, basics.email, basics.wechat, basics.github, basics.website,
    ...data.education.flatMap((item) => [item.school, item.major, item.degree, item.detail]),
    ...data.experiences.flatMap((item) => [item.company, item.role, ...item.highlights]),
    ...data.projects.flatMap((item) => [item.name, item.role, ...item.highlights]),
    ...data.campus.flatMap((item) => [item.organization, item.role, ...item.highlights]),
    ...data.awards,
    ...data.skills,
  ]
    .filter((item) => item && item.trim())
    .join('\n');
}

export type JobMatchReport = {
  matched: string[];
  missing: string[];
  total: number;
  /** 0-100 的关键词覆盖率 */
  coverage: number;
};

/** 本地 JD 关键词匹配：不调用 AI、不联网 */
export function matchJob(data: ResumeData, jd: string): JobMatchReport {
  const keywords = extractKeywords(jd);
  const resumeText = resumePlainText(data).toLowerCase();

  const matched: string[] = [];
  const missing: string[] = [];
  for (const keyword of keywords) {
    if (resumeText.includes(keyword.toLowerCase())) matched.push(keyword);
    else missing.push(keyword);
  }

  const total = matched.length + missing.length;
  const coverage = total === 0 ? 0 : Math.round((matched.length / total) * 100);
  return { matched, missing, total, coverage };
}
