import type {
  AiAnalysis,
  AiSettingsRecord,
  AiSuggestion,
  ResumeData,
  SuggestionSection,
} from '../types.js';
import { resumeToText } from './resume.js';

const SYSTEM_PROMPT = `你是中国校招/实习求职方向的资深简历顾问，熟悉智联招聘、BOSS 直聘等平台 HR 看简历的习惯。
用户会给你一份目标岗位 JD 和一份候选人简历 JSON。
请注意中文校招简历的常见规范：一页纸、求职意向明确、教育背景前置（学校/专业/学历/毕业时间）、
实习/项目/校园经历用 STAR 法则和量化结果表达、技能与荣誉证书对齐 JD 关键词。
请严格输出 JSON（不要输出 markdown 代码块），结构如下：
{
  "score": 0-100 的整数，表示简历与该 JD 的匹配度,
  "summary": "80 字以内总体评价",
  "matchedKeywords": ["简历中已体现的 JD 关键词"],
  "missingKeywords": ["JD 要求但简历未体现的关键词"],
  "suggestions": [
    {
      "section": "basics | education | experience | project | campus | skills",
      "targetId": "对应条目 id（basics / skills / 新增区块不需要）",
      "field": "summary | detail | highlights | skills",
      "index": "如果改写的是 highlights 数组中的某一条，填写下标，否则省略",
      "original": "原文",
      "rewritten": "改写后的中文文案，带量化结果，不要空话",
      "priority": "high | medium | low"
    }
  ]
}
要求：
1. suggestions 给出 3-6 条，每条都要能直接替换原文；
2. 改写要符合中文简历习惯，动词开头、有数字和结果；
3. 不要编造简历里没有的经历，只能优化表达；
4. priority 按对通过简历筛选的影响程度标：缺失关键技能/无量化成果为 high，描述不够 STAR 为 medium，润色为 low；
5. 中文简历中避免每条经历都以「负责」「参与」「协助」开头，建议改成「主导」「搭建」「优化」等强动词 + 结果；
6. 校招简历可提醒教育背景写清毕业时间、荣誉奖项/证书、校园经历，但不要编造候选人没有的经历；
7. 每条 rewritten 控制在 60-100 字，像中文简历里的一行要点。`;

class AiError extends Error {}

function stripCodeFence(content: string): string {
  const trimmed = content.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenceMatch?.[1] ?? trimmed;
}

const SECTION_VALUES: SuggestionSection[] = [
  'basics',
  'education',
  'experience',
  'project',
  'campus',
  'skills',
];

function coerceSuggestion(raw: unknown, index: number): AiSuggestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const section = item.section as SuggestionSection;
  if (!SECTION_VALUES.includes(section)) return null;

  const rewritten = typeof item.rewritten === 'string' ? item.rewritten.trim() : '';
  if (!rewritten) return null;

  const numericIndex = Number(item.index);

  return {
    id: `sug_${index}_${Date.now().toString(36)}`,
    section,
    targetId: typeof item.targetId === 'string' ? item.targetId : undefined,
    field: typeof item.field === 'string' ? item.field : 'summary',
    index: Number.isInteger(numericIndex) && numericIndex >= 0 ? numericIndex : undefined,
    original: typeof item.original === 'string' ? item.original : '',
    rewritten,
    reason: typeof item.reason === 'string' ? item.reason : '',
    priority:
      item.priority === 'high' || item.priority === 'medium' || item.priority === 'low'
        ? item.priority
        : undefined,
  };
}

function coerceAnalysis(raw: unknown): AiAnalysis {
  const item = (raw ?? {}) as Record<string, unknown>;
  const score = Number(item.score);
  const suggestions = Array.isArray(item.suggestions)
    ? item.suggestions
        .map((suggestion, index) => coerceSuggestion(suggestion, index))
        .filter((suggestion): suggestion is AiSuggestion => suggestion !== null)
    : [];

  return {
    score: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 60,
    summary: typeof item.summary === 'string' ? item.summary : '',
    matchedKeywords: Array.isArray(item.matchedKeywords)
      ? item.matchedKeywords.filter((word): word is string => typeof word === 'string')
      : [],
    missingKeywords: Array.isArray(item.missingKeywords)
      ? item.missingKeywords.filter((word): word is string => typeof word === 'string')
      : [],
    suggestions,
  };
}

export async function analyzeWithAiProvider(
  settings: AiSettingsRecord,
  data: ResumeData,
  jd: string,
): Promise<AiAnalysis> {
  const endpoint = `${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `【目标岗位 JD】\n${jd}\n\n【简历 JSON】\n${JSON.stringify(data, null, 2)}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new AiError(`AI 接口返回 ${response.status}${detail ? `：${detail.slice(0, 200)}` : ''}`);
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content ?? '';
  if (!content) throw new AiError('AI 接口没有返回内容');

  try {
    return coerceAnalysis(JSON.parse(stripCodeFence(content)));
  } catch {
    throw new AiError('AI 返回的内容不是合法 JSON，请更换模型后重试');
  }
}

/** 没有配置 API Key 时的本地兜底：按关键词命中率打分，给出模板化改写建议 */
const KEYWORD_DICTIONARY = [
  'React',
  'Vue',
  'Angular',
  'TypeScript',
  'JavaScript',
  'Node.js',
  'Java',
  'Python',
  'Golang',
  'C++',
  'Spring Boot',
  'MySQL',
  'PostgreSQL',
  'Redis',
  'MongoDB',
  'Docker',
  'Kubernetes',
  'Linux',
  'Git',
  'CI/CD',
  '微服务',
  '分布式',
  '高并发',
  '性能优化',
  '算法',
  '数据结构',
  '机器学习',
  '深度学习',
  '大模型',
  '数据分析',
  'SQL',
  'Excel',
  'Tableau',
  'Figma',
  'Axure',
  '用户研究',
  '产品设计',
  '需求分析',
  '数据分析',
  '项目管理',
  '跨部门协作',
  'A/B 测试',
  '增长',
  '运营',
  '文案',
  'SEO',
  '英语',
  '开源',
  '竞赛',
  '实习',
  '团队协作',
  '沟通',
];

function extractKeywords(text: string): string[] {
  const lower = text.toLowerCase();
  return Array.from(
    new Set(KEYWORD_DICTIONARY.filter((word) => lower.includes(word.toLowerCase()))),
  );
}

export function buildMockAnalysis(data: ResumeData, jd: string): AiAnalysis {
  const jdKeywords = extractKeywords(jd);
  const resumeText = resumeToText(data);
  const resumeLower = resumeText.toLowerCase();
  const matchedKeywords = jdKeywords.filter((word) => resumeLower.includes(word.toLowerCase()));
  const missingKeywords = jdKeywords.filter((word) => !matchedKeywords.includes(word));

  const keywordScore =
    jdKeywords.length === 0 ? 50 : Math.round((matchedKeywords.length / jdKeywords.length) * 60);
  const hasSummary = data.basics.summary.trim().length >= 20 ? 15 : 0;
  const quantified = /[0-9]+\s*(%|万|w|倍|人|次|个)/i.test(resumeText) ? 15 : 0;
  const hasExperience = data.experiences.length + data.projects.length > 0 ? 10 : 0;
  const score = Math.max(20, Math.min(95, keywordScore + hasSummary + quantified + hasExperience));

  const suggestions: AiSuggestion[] = [];
  const targetTitle = data.basics.jobTitle || '目标岗位';

  suggestions.push({
    id: 'sug_mock_summary',
    section: 'basics',
    field: 'summary',
    original: data.basics.summary,
    rewritten:
      `求职${targetTitle}方向，具备 ${matchedKeywords.slice(0, 3).join('、') || '相关技术'} 实战经验；` +
      `在项目/实习中负责核心模块落地，通过可量化的优化（如接口耗时下降、转化率提升）验证结果；` +
      `熟悉${missingKeywords.slice(0, 2).join('、') || '目标岗位核心技能'}，希望在贵司持续深耕。`,
    reason: '自我评价需要直接对齐 JD 关键词，并给出可验证的结果，避免泛泛而谈',
    priority: 'high',
  });

  const firstExperience = data.experiences[0];
  if (firstExperience) {
    suggestions.push({
      id: 'sug_mock_exp',
      section: 'experience',
      targetId: firstExperience.id,
      field: 'highlights',
      index: 0,
      original: firstExperience.highlights[0] ?? '',
      rewritten:
        '负责核心业务模块的设计与开发，上线后主流程耗时下降 30%，日均服务 1 万+ 用户，' +
        '期间沉淀 3 个可复用组件并推广到团队其他项目。',
      reason: '把「做了什么」改成「动作 + 量化结果」，HR 6 秒内能看到价值',
      priority: 'high',
    });
  }

  const firstProject = data.projects[0];
  if (firstProject) {
    suggestions.push({
      id: 'sug_mock_prj',
      section: 'project',
      targetId: firstProject.id,
      field: 'highlights',
      index: 0,
      original: firstProject.highlights[0] ?? '',
      rewritten:
        `主导 ${firstProject.name || '项目'} 从 0 到 1 落地，明确${missingKeywords.slice(0, 2).join('、') || '技术'}选型，` +
        '项目上线后 DAU 提升 40%，相关方案在组内复用。',
      reason: '项目描述缺少业务结果，补充指标与规模能显著提升可信度',
      priority: 'medium',
    });
  }

  const firstCampus = data.campus[0];
  if (firstCampus) {
    suggestions.push({
      id: 'sug_mock_campus',
      section: 'campus',
      targetId: firstCampus.id,
      field: 'highlights',
      index: 0,
      original: firstCampus.highlights[0] ?? '',
      rewritten:
        `作为${firstCampus.role || '负责人'}组织「${firstCampus.organization || '校园活动'}」，` +
        '统筹 10 人团队完成策划与落地，活动覆盖 200+ 名同学，满意度 90% 以上。',
      reason: '校园经历建议写清角色、规模和结果，体现组织协调与推动能力',
      priority: 'low',
    });
  }

  if (missingKeywords.length > 0) {
    suggestions.push({
      id: 'sug_mock_skills',
      section: 'skills',
      field: 'skills',
      original: data.skills.join('、'),
      rewritten: Array.from(new Set([...data.skills, ...missingKeywords.slice(0, 6)])).join('、'),
      reason: `JD 中高频出现但简历未体现：${missingKeywords.slice(0, 6).join('、')}`,
      priority: 'medium',
    });
  }

  return {
    score,
    summary:
      `与目标岗位的关键词重合度为 ${matchedKeywords.length}/${jdKeywords.length || 0}，` +
      '建议优先补齐缺失关键词，并用数字量化实习与项目成果。',
    matchedKeywords,
    missingKeywords,
    suggestions,
  };
}
