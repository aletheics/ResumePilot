import type {
  AiAnalysis,
  AiSettingsRecord,
  AiSuggestion,
  AssistantResult,
  CoverLetterDraftResult,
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
      "field": "当 section=basics 时：name | gender | jobTitle | phone | email | wechat | city | expectedCity | expectedSalary | availability | github | website | summary；其余 section：summary | detail | highlights | skills",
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

const BASIC_FIELD_ALIASES: Record<string, string> = {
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

function normalizeBasicsField(field: string): string | null {
  const key = field.trim();
  if (BASIC_FIELD_ALIASES[key]) return BASIC_FIELD_ALIASES[key]!;
  const lower = key.toLowerCase();
  if (BASIC_FIELD_ALIASES[lower]) return BASIC_FIELD_ALIASES[lower]!;
  return null;
}

function coerceSuggestion(raw: unknown, index: number): AiSuggestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const section = item.section as SuggestionSection;
  if (!SECTION_VALUES.includes(section)) return null;

  const rawField = typeof item.field === 'string' ? item.field.trim() : 'summary';
  const field = section === 'basics' ? normalizeBasicsField(rawField) ?? rawField : rawField;
  const rewritten = typeof item.rewritten === 'string' ? item.rewritten.trim() : '';
  // basics 字段允许清空（rewritten 为空字符串），例如清空自我评价 / 移除手机号
  const canClearBasicField = section === 'basics';
  if (!rewritten && !canClearBasicField) return null;

  const numericIndex = Number(item.index);

  return {
    id: `sug_${index}_${Date.now().toString(36)}`,
    section,
    targetId: typeof item.targetId === 'string' ? item.targetId : undefined,
    field,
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

function chatEndpoint(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
}

/**
 * 通用的 OpenAI 兼容 chat/completions 调用：
 * - 先带 response_format=json_object 与 temperature 请求；
 * - 部分模型 / 厂商不支持这些参数（返回 4xx），自动去掉参数重试一次；
 * - 统一处理非 2xx 错误与空返回，方便所有兼容接口（DeepSeek / 通义 / Kimi / GLM / MiniMax / 豆包 / OpenAI 等）使用。
 */
async function requestChatCompletion(
  settings: Pick<AiSettingsRecord, 'baseUrl' | 'model' | 'apiKey'>,
  messages: Array<{
    role: 'system' | 'user';
    content: string | Array<Record<string, unknown>>;
  }>,
  options: { json?: boolean; temperature?: number } = {},
): Promise<string> {
  const endpoint = chatEndpoint(settings.baseUrl);
  const structured = options.json !== false;
  const temperature = options.temperature ?? 0.4;

  const makeBody = (withStructured: boolean) =>
    JSON.stringify({
      model: settings.model,
      ...(withStructured ? { temperature, response_format: { type: 'json_object' } } : {}),
      messages,
    });

  const doFetch = (body: string) =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body,
      signal: AbortSignal.timeout(60_000),
    });

  let response = await doFetch(makeBody(structured));
  if (!response.ok && structured && response.status >= 400 && response.status < 500) {
    const firstDetail = await response.text().catch(() => '');
    response = await doFetch(makeBody(false));
    if (!response.ok) {
      const secondDetail = await response.text().catch(() => '');
      const detail = secondDetail || firstDetail;
      throw new AiError(
        `AI 接口返回 ${response.status}${detail ? `：${detail.slice(0, 200)}` : ''}`,
      );
    }
  } else if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new AiError(`AI 接口返回 ${response.status}${detail ? `：${detail.slice(0, 200)}` : ''}`);
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content ?? '';
  if (!content) throw new AiError('AI 接口没有返回内容');
  return content;
}

/** 解析模型返回的 JSON：兼容 markdown 代码块与前后夹杂说明文字 */
function parseJsonObject(content: string): Record<string, unknown> {
  const cleaned = stripCodeFence(content).trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
  } catch {
    /* 继续尝试截取第一个 { 到最后一个 } */
  }
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    } catch {
      /* ignore */
    }
  }
  throw new AiError('AI 返回的内容不是合法 JSON，请更换模型或检查提示词后重试');
}

export async function analyzeWithAiProvider(
  settings: Pick<AiSettingsRecord, 'baseUrl' | 'model' | 'apiKey'>,
  data: ResumeData,
  jd: string,
): Promise<AiAnalysis> {
  const content = await requestChatCompletion(
    settings,
    [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `【目标岗位 JD】\n${jd}\n\n【简历 JSON】\n${JSON.stringify(data, null, 2)}`,
      },
    ],
    { json: true, temperature: 0.4 },
  );
  return coerceAnalysis(parseJsonObject(content));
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


// ---------------------------------------------------------------------------
// AI 改简历助手：对话式指令 → 可应用的改写建议（参考 Reactive Resume 的 improve 能力）
// ---------------------------------------------------------------------------

const ASSISTANT_PROMPT = `你是 ResumePilot 的 AI 改简历助手，面向中国大学生校招与实习求职。
用户会给一份简历 JSON 和一条改写指令。请根据指令给出可直接替换原文的改写建议。
请严格输出 JSON（不要输出 markdown 代码块），结构如下：
{
  "reply": "一句话说明你改了什么（中文，80 字以内）",
  "suggestions": [
    {
      "section": "basics | education | experience | project | campus | skills",
      "targetId": "对应条目 id（basics / skills 不需要）",
      "field": "当 section=basics 时：name | gender | jobTitle | phone | email | wechat | city | expectedCity | expectedSalary | availability | github | website | summary；其余 section：summary | detail | highlights | skills",
      "index": 0,
      "original": "原文",
      "rewritten": "改写后的中文文案",
      "reason": "为什么这样改",
      "priority": "high | medium | low"
    }
  ]
}
规则：
1. 只改写简历中已有的内容，不要编造经历、公司、数字或技能；需要量化时提示用户填写真实数据，但不要编造具体数字；
2. 每条 suggestion 必须能直接替换原文（original 与简历对应字段保持一致）；
3. 给出 1-4 条与指令最相关的建议，按 priority 排序；
4. 中文简历风格：强动词开头（主导 / 搭建 / 优化 / 设计），避免「负责」「参与」开头，突出结果与数据；
5. reply 用一句中文说明改了什么，自然友好；
6. 如果用户提供了参考模板（文字或图片），请先理解它的结构、措辞与格式，参考其风格改写简历中的真实内容，但不得照搬模板中不属于用户的事实，也不得编造；
7. 用户要求修改到岗时间、期望城市、期望薪资、求职意向、联系方式、姓名、性别、现居城市、GitHub、个人网站等基本信息字段时，section 填 basics，field 填对应的英文规范字段名（availability / expectedCity / expectedSalary / jobTitle / phone / email / wechat / city / name / gender / github / website / summary），original 填当前值，rewritten 填修改后的值；绝对不要把这些修改写进 summary（自我评价），也不要在改写其他内容时顺带重复写入；
8. 如果用户要求清空 / 删除某个基本信息字段（如清空自我评价、删掉手机号），rewritten 填空字符串 ""。`;

const ASSISTANT_ASK_PROMPT = `你是 ResumePilot 的 AI 改简历助手，面向中国大学生校招与实习求职。
用户想修改简历，但需求还不够具体。在动手改写前，请先向用户提出 2-3 个简短、具体的中文澄清问题，
帮助确认他的真实经历、量化数据、目标岗位偏好或语气风格。
请严格输出 JSON（不要输出 markdown 代码块）：
{ "reply": "一句话说明你还需要确认什么", "questions": ["问题1", "问题2"] }
不要编造简历中没有的经历。`;

/** 根据 section 与原文，尽量为建议补齐 targetId / index，避免应用时找不到条目 */
function resolveSuggestionTargets(data: ResumeData, suggestions: AiSuggestion[]): AiSuggestion[] {
  const norm = (value: string | undefined) => (value ?? '').trim();

  return suggestions.map((suggestion) => {
    const original = norm(suggestion.original);
    let targetId = suggestion.targetId;
    let index = suggestion.index;

    if (suggestion.section === 'basics') {
      const normalized = normalizeBasicsField(suggestion.field);
      if (normalized) return { ...suggestion, field: normalized };
      // 字段名无法识别时，按原文匹配到当前基本信息字段
      const matched = Object.entries(data.basics).find(
        ([key, value]) =>
          key !== 'photo' &&
          typeof value === 'string' &&
          value.trim().length > 0 &&
          value.trim() === original,
      );
      if (matched) return { ...suggestion, field: matched[0] };
      if (original && norm(data.basics.summary) === original) {
        return { ...suggestion, field: 'summary' };
      }
      if (/summary|自我|简介|总结/i.test(suggestion.field)) {
        return { ...suggestion, field: 'summary' };
      }
      return suggestion;
    }

    if (suggestion.section === 'education') {
      if (!targetId || !data.education.some((item) => item.id === targetId)) {
        const hit = data.education.find(
          (item) =>
            (original && norm(item.detail) === original) ||
            (original && norm(item.school) && original.includes(norm(item.school))),
        );
        targetId = hit?.id ?? data.education[0]?.id;
      }
      return { ...suggestion, targetId };
    }

    if (
      suggestion.section === 'experience' ||
      suggestion.section === 'project' ||
      suggestion.section === 'campus'
    ) {
      const list =
        suggestion.section === 'experience'
          ? data.experiences
          : suggestion.section === 'project'
            ? data.projects
            : data.campus;

      let target = list.find((item) => item.id === targetId);
      if (!target && original) {
        target = list.find((item) => item.highlights.some((h) => norm(h) === original));
      }
      if (!target && original) {
        target = list.find((item) =>
          item.highlights.some((h) => {
            const value = norm(h);
            return value.length > 0 && (value.includes(original) || original.includes(value));
          }),
        );
      }
      if (!target && list.length > 0) target = list[0];
      if (!target) return suggestion;

      if (index === undefined && original) {
        const foundIndex = target.highlights.findIndex((h) => norm(h) === original);
        if (foundIndex >= 0) index = foundIndex;
      }
      return { ...suggestion, targetId: target.id, index: index ?? 0 };
    }

    return suggestion;
  });
}

export async function rewriteWithAiProvider(
  settings: Pick<AiSettingsRecord, 'baseUrl' | 'model' | 'apiKey'>,
  data: ResumeData,
  instruction: string,
  targetJob = '',
  options: {
    askQuestions?: boolean;
    templateText?: string;
    templateImage?: string;
    answers?: string;
  } = {},
): Promise<AssistantResult> {
  const systemPrompt = options.askQuestions ? ASSISTANT_ASK_PROMPT : ASSISTANT_PROMPT;
  const extraParts: string[] = [
    `【目标岗位】\n${targetJob || '未填写'}`,
    `【改写指令】\n${instruction}`,
  ];
  if (options.templateText?.trim()) {
    extraParts.push(
      `【用户提供的参考模板 / 格式要求】\n${options.templateText.trim()}\n` +
        '请参考它的结构、措辞或格式来改写，但只能使用简历中已有的真实经历与信息，不得编造事实。',
    );
  }
  if (options.templateImage?.trim()) {
    extraParts.push(
      '【用户上传了参考模板图片】请先识别图片中的简历结构、措辞与格式，参考其风格改写【简历 JSON】中的真实内容，不得编造用户没有的经历。',
    );
  }
  if (options.answers?.trim()) {
    extraParts.push(`【用户对澄清问题的回答】\n${options.answers.trim()}`);
  }
  extraParts.push(`【简历 JSON】\n${JSON.stringify(data, null, 2)}`);

  const userText = extraParts.join('\n\n');
  const userContent =
    options.templateImage?.trim() && !options.askQuestions
      ? [
          { type: 'text', text: userText },
          { type: 'image_url', image_url: { url: options.templateImage.trim() } },
        ]
      : userText;

  const content = await requestChatCompletion(
    settings,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    { json: true, temperature: 0.4 },
  );
  const parsed = parseJsonObject(content);

  if (options.askQuestions) {
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 4)
      : [];
    const reply =
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : '为了更准确地改写，我需要先确认几个问题。';
    return { reply, questions, suggestions: [], provider: 'openai' };
  }

  const rawSuggestions = Array.isArray(parsed.suggestions)
    ? parsed.suggestions
        .map((item, index) => coerceSuggestion(item, index))
        .filter((item): item is AiSuggestion => item !== null)
    : [];
  const suggestions = resolveSuggestionTargets(data, rawSuggestions);
  const reply =
    typeof parsed.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim()
      : '已根据你的要求给出以下改写建议。';

  return { reply, suggestions, provider: 'openai' };
}

const ASSISTANT_SKILL_HINTS = [
  'React', 'Vue', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Java', 'Go', 'SQL', 'MySQL',
  'Redis', 'Docker', 'Kubernetes', 'Linux', 'Git', 'Figma', 'Axure', '数据分析', '机器学习',
  '深度学习', '大模型', '产品设计', '用户研究', '项目管理', '运营', '新媒体', '市场营销',
];

function strengthenVerb(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  return trimmed.replace(/^(负责|参与|协助|帮助|配合|完成)/, '主导');
}

const BASIC_FIELD_RULES: Array<{
  field: keyof ResumeData['basics'];
  label: string;
  pattern: RegExp;
}> = [
  { field: 'availability', label: '到岗时间', pattern: /到岗时间|到岗|实习时长|实习时间|可实习|入职时间/ },
  { field: 'expectedCity', label: '期望城市', pattern: /期望城市|意向城市|工作城市|期望地点/ },
  { field: 'expectedSalary', label: '期望薪资', pattern: /期望薪资|期望薪酬|薪资要求|期望工资/ },
  { field: 'jobTitle', label: '求职意向', pattern: /求职意向|目标岗位|应聘岗位|意向岗位/ },
  { field: 'phone', label: '手机号', pattern: /手机号|手机号码|手机|联系电话/ },
  { field: 'email', label: '邮箱', pattern: /邮箱|电子邮件/ },
  { field: 'wechat', label: '微信', pattern: /微信号|微信/ },
  { field: 'city', label: '现居城市', pattern: /现居城市|所在城市|现居地|现居/ },
  { field: 'name', label: '姓名', pattern: /姓名|名字/ },
  { field: 'gender', label: '性别', pattern: /性别/ },
  { field: 'github', label: 'GitHub', pattern: /github/i },
  { field: 'website', label: '个人网站', pattern: /个人网站|作品集/ },
];

const ASSIGN_VERB_PATTERN =
  /^(?:改为|改成|改到|修改为|修改成|更新为|更新成|换成|换为|设为|设置为|调整为|调整成|更改为|更改成|变成|变为|写成|写为|填为|填成|变更为|是|为)\s*/;

function cleanAssignedValue(raw: string): string {
  return raw
    .replace(/^[“"'「『]+/, '')
    .replace(/[”"'」』\s]+$/g, '')
    .trim();
}

/**
 * 从用户指令中确定性识别「把到岗时间改成 1 年」「清空自我评价」这类结构化修改。
 * 不论是否配置了大模型都会执行，保证直接改模式下用户的明确要求能落到正确字段。
 */
export function detectStructuredChanges(data: ResumeData, instruction: string): AiSuggestion[] {
  const text = instruction.trim();
  if (!text) return [];
  const results: AiSuggestion[] = [];
  const now = Date.now().toString(36);

  // 清空自我评价（支持「清空自我评价」「把自我评价里的重复内容删掉」等说法）
  const clearSummary =
    /(清空|清除|删掉|删除|去掉|移除|不要).{0,8}(自我评价|个人简介|个人总结|简介|总结)/.test(text) ||
    /(自我评价|个人简介|个人总结|简介|总结).{0,8}(清空|清除|删掉|删除|去掉|移除)/.test(text);
  if (clearSummary && data.basics.summary.trim()) {
    results.push({
      id: `sug_det_summary_${now}`,
      section: 'basics',
      field: 'summary',
      original: data.basics.summary,
      rewritten: '',
      reason: '按你的要求清空自我评价',
      priority: 'high',
    });
  }

  for (const rule of BASIC_FIELD_RULES) {
    const matched = rule.pattern.exec(text);
    if (!matched) continue;
    const after = text.slice(matched.index + matched[0].length);
    let rest = after.replace(/^[\s：:，,、]+/, '');
    rest = rest.replace(ASSIGN_VERB_PATTERN, '');
    rest = rest.replace(/^[\s：:]+/, '');
    const value = cleanAssignedValue((rest.split(/[，。；;,!.?\n]/)[0] ?? ''));
    if (!value || value.length > 60) continue;
    // 过滤疑问 / 评价性语句，避免把「我的到岗时间合适吗」当成修改值
    if (/[?？]|吗|呢|是否|怎么|如何|合适|可以|不行|好不好/.test(value)) continue;

    const current = String(data.basics[rule.field] ?? '');
    if (current.trim() === value) continue;
    results.push({
      id: `sug_det_${rule.field}_${now}_${results.length}`,
      section: 'basics',
      field: rule.field,
      original: current,
      rewritten: value,
      reason: `按你的要求修改基本信息中的「${rule.label}」`,
      priority: 'high',
    });
  }

  return results;
}

/** 未配置 AI Key 时的本地规则版 AI 助手 */
export function buildMockRewrite(
  data: ResumeData,
  instruction: string,
  targetJob = '',
  options: {
    askQuestions?: boolean;
    templateText?: string;
    templateImage?: string;
    answers?: string;
  } = {},
): AssistantResult {
  const text = instruction.trim();

  if (options.askQuestions) {
    const firstExp = data.experiences[0];
    const firstProj = data.projects[0];
    const questions = [
      firstExp || firstProj
        ? `关于「${firstExp?.company || firstProj?.name || '这段经历'}」，你实际负责的核心工作是什么？有没有可以量化的结果？`
        : '你希望重点突出的经历是什么？有没有可以量化的结果？',
      '你希望改写后的语气更正式专业，还是更精简直接？',
      '目标岗位最看重哪些能力或关键词？',
    ];
    return {
      reply: '为了改得更贴合你的真实情况，我想先确认几个问题：',
      questions,
      suggestions: [],
      provider: 'mock',
      notice: '当前为本地规则模式的澄清提问；配置 AI Key 后可由大模型生成更贴合的问题。',
    };
  }

  const structuredSuggestions = detectStructuredChanges(data, text);
  if (structuredSuggestions.length > 0) {
    const changes = structuredSuggestions
      .map((item) => {
        if (item.field === 'summary' && !item.rewritten) return '清空自我评价';
        const rule = BASIC_FIELD_RULES.find((r) => r.field === item.field);
        return `${rule?.label ?? item.field} → ${item.rewritten}`;
      })
      .join('，');
    return {
      reply: `已按你的要求修改：${changes}`,
      suggestions: structuredSuggestions,
      provider: 'mock',
      notice: '当前为本地规则改写；到「AI 优化」页的 AI 设置中填写 API Key 即可启用大模型改写。',
    };
  }

  const wantsQuantify = /量化|数字|数据|结果|成果|star/i.test(text);
  const wantsConcise = /精简|简洁|简短|压缩|缩短|提炼/.test(text);
  const wantsProject = /项目/.test(text);
  const wantsSkill = /技能|关键词|补充/.test(text);
  const wantsSummary = /自我评价|简介|总结|个人评价/.test(text);
  const suggestions: AiSuggestion[] = [];

  const push = (
    section: SuggestionSection,
    field: string,
    original: string,
    rewritten: string,
    reason: string,
    priority: 'high' | 'medium' | 'low',
    targetId?: string,
    index?: number,
  ) => {
    if (!rewritten.trim()) return;
    suggestions.push({
      id: `sug_mock_assist_${suggestions.length}_${Date.now().toString(36)}`,
      section,
      targetId,
      field,
      index,
      original,
      rewritten,
      reason,
      priority,
    });
  };

  const { basics } = data;
  const job = basics.jobTitle || targetJob || '目标岗位';
  const skillsText = data.skills.slice(0, 5).join('、');

  // 自我评价 / 简介
  if (wantsSummary || basics.summary.trim().length < 20) {
    const original = basics.summary;
    const rewritten = wantsConcise && original.trim()
      ? `求职${job}方向，熟悉${skillsText || '相关技能'}，有扎实的项目与实习实践，注重用结果验证能力。`
      : `求职${job}方向，熟悉${skillsText || '相关技能'}并持续学习；在实习与项目中负责核心任务，习惯用数据复盘结果；希望在目标岗位持续成长。`;
    push('basics', 'summary', original, rewritten, '让自我评价更紧密地对齐求职方向与岗位关键词', 'high');
  }

  // 实习经历要点
  const firstExperience = data.experiences[0];
  if (firstExperience) {
    const index = 0;
    const original = firstExperience.highlights[index] ?? '';
    if (wantsQuantify || !/负责|参与/.test(original) || original.length < 25) {
      const rewritten = wantsConcise
        ? strengthenVerb(original) + '，推动核心任务按期落地。'
        : strengthenVerb(original || '完成业务模块开发') +
          '，通过流程与工具优化推动结果落地，关键指标提升（请补充真实数据，如 30%）。';
      push(
        'experience',
        'highlights',
        original,
        rewritten,
        '用强动词开头并补充可量化的结果（数字请按真实情况填写）',
        'high',
        firstExperience.id,
        index,
      );
    }
  }

  // 项目经历要点
  const firstProject = data.projects[0];
  if (firstProject && (wantsProject || suggestions.length < 2)) {
    const original = firstProject.highlights[0] ?? '';
    const rewritten = wantsConcise
      ? `主导「${firstProject.name || '项目'}」核心功能开发，按期交付并稳定运行。`
      : `主导「${firstProject.name || '项目'}」从需求拆解到上线的完整流程，负责核心模块开发与测试，上线后稳定运行并获得良好反馈（可补充真实用户量 / 性能数据）。`;
    push(
      'project',
      'highlights',
      original,
      rewritten,
      '突出项目职责、技术方案和上线结果',
      'medium',
      firstProject.id,
      0,
    );
  }

  // 补充技能关键词
  if (wantsSkill) {
    const found = Array.from(
      new Set(
        ASSISTANT_SKILL_HINTS.filter((word) => text.toLowerCase().includes(word.toLowerCase())),
      ),
    ).filter((word) => !data.skills.some((skill) => skill.toLowerCase() === word.toLowerCase()));
    if (found.length > 0) {
      push(
        'skills',
        'skills',
        data.skills.join('、'),
        [...data.skills, ...found].join('、'),
        `从指令中识别到可补充的技能关键词：${found.join('、')}`,
        'medium',
      );
    } else if (data.skills.length > 0) {
      push(
        'skills',
        'skills',
        data.skills.join('、'),
        data.skills.join('、') + '（可继续补充：与目标岗位强相关的工具或方法论）',
        '技能标签建议按目标岗位 JD 中的名词补充，不写不熟悉的技能',
        'low',
      );
    }
  }

  if (suggestions.length === 0) {
    push(
      'basics',
      'summary',
      data.basics.summary,
      `求职${job}方向，具备${firstExperience ? `「${firstExperience.company || '实习公司'}」` : ''}相关实践经历，熟悉${skillsText || '相关技能'}，能够快速将所学转化为结果。`,
      '根据当前简历内容生成更完整的自我评价',
      'medium',
    );
  }

  const templateHint =
    options.templateText?.trim() || options.templateImage?.trim()
      ? '（已收到你提供的参考模板）'
      : '';
  const answerHint = options.answers?.trim() ? '（已结合你的回答）' : '';
  return {
    reply: `已按你的要求「${text.slice(0, 36)}${text.length > 36 ? '…' : ''}」${templateHint}${answerHint}整理了 ${suggestions.length} 条改写建议（本地规则模式；配置 AI Key 后可获得更自然的对话式改写）。`,
    suggestions,
    provider: 'mock',
    notice:
      '当前为本地规则改写；到「AI 优化」页的 AI 设置中填写 API Key 即可启用大模型改写。' +
      (options.templateImage?.trim() && !options.templateText?.trim()
        ? ' 已收到模板图片，但本地规则模式无法识别图片内容，请配置支持视觉的模型（如 GPT-4o、qwen-vl、GLM-4V）或把模板文字粘贴到参考模板中。'
        : ''),
  };
}


// ---------------------------------------------------------------------------
// 求职信（Cover Letter）：根据简历 + JD 起草中文求职信
// ---------------------------------------------------------------------------

const COVER_LETTER_PROMPT = `你是中文求职信写作助手，帮助中国大学生撰写简洁、真诚、与岗位匹配的求职信。
用户会给你简历 JSON、目标岗位 JD（可能为空）、公司名称与岗位名称。
请写一封 300-500 字的中文求职信正文（不含标题和"求职信"字样），结构：
1. 称呼（如"尊敬的招聘负责人："）
2. 开头表达应聘意愿
3. 2-3 段说明匹配点：只使用简历中已有的学校、专业、技能、实习/项目/校园经历与荣誉，不得编造任何经历或数字
4. 结尾表达感谢与期待，并署名（姓名、电话、邮箱）
请严格输出 JSON：{"content": "求职信正文"}，不要输出 markdown 代码块。`;

export async function draftCoverLetterWithAiProvider(
  settings: Pick<AiSettingsRecord, 'baseUrl' | 'model' | 'apiKey'>,
  data: ResumeData,
  input: { company: string; role: string; jd: string },
): Promise<CoverLetterDraftResult> {
  const raw = await requestChatCompletion(
    settings,
    [
      { role: 'system', content: COVER_LETTER_PROMPT },
      {
        role: 'user',
        content:
          `【公司】${input.company || '未填写'}\n【岗位】${input.role || '未填写'}\n` +
          `【岗位 JD】\n${input.jd || '未提供'}\n\n【简历 JSON】\n${JSON.stringify(data, null, 2)}`,
      },
    ],
    { json: true, temperature: 0.5 },
  );
  const parsed = parseJsonObject(raw);
  const content = typeof parsed.content === 'string' ? parsed.content.trim() : '';
  if (!content) throw new AiError('AI 返回的内容缺少求职信正文，请重试');
  return { content, provider: 'openai' };
}

/** 未配置 AI Key 时，用简历中的真实信息拼出一封克制的求职信 */
export function buildMockCoverLetter(
  data: ResumeData,
  input: { company: string; role: string; jd: string },
): CoverLetterDraftResult {
  const { basics } = data;
  const name = basics.name || '（你的姓名）';
  const company = input.company || '贵公司';
  const role = input.role || basics.jobTitle || '目标岗位';
  const edu = data.education[0];
  const exp = data.experiences[0];
  const proj = data.projects[0];
  const skills = data.skills.slice(0, 6).join('、');

  const paragraphs: string[] = [];
  paragraphs.push('尊敬的招聘负责人：');
  paragraphs.push('');
  paragraphs.push(
    `您好！我是${name}，${edu ? `就读于${edu.school || ''}${edu.major || ''}${edu.degree || ''}` : `求职方向为${role}`}，` +
      `得知${company}正在招聘${role}，非常希望能够加入贵公司。`,
  );

  const matchParts: string[] = [];
  if (skills) matchParts.push(`熟悉${skills}`);
  if (exp) {
    const highlight = exp.highlights.find((item) => item.trim());
    matchParts.push(
      `曾在${exp.company || '相关单位'}担任${exp.role || '实习生'}` +
        (highlight ? `，${highlight.replace(/[。.]$/, '')}` : ''),
    );
  }
  if (proj) {
    const highlight = proj.highlights.find((item) => item.trim());
    matchParts.push(
      `参与「${proj.name || '项目'}」` +
        (highlight ? `，${highlight.replace(/[。.]$/, '')}` : ''),
    );
  }
  if (data.awards.length > 0) matchParts.push(`获得${data.awards.slice(0, 2).join('、')}`);

  if (matchParts.length > 0) {
    paragraphs.push('');
    paragraphs.push(
      `在校学习与实践过程中，我${matchParts.join('；')}。这些经历让我具备了${role}所需的基础能力，也让我习惯主动沟通、及时复盘并把事情推进落地。`,
    );
  }
  if (input.jd.trim()) {
    paragraphs.push('');
    paragraphs.push(
      `我认真阅读了岗位描述，希望能把自己在相关项目与实践中的积累应用到${company}的实际业务中，并在团队中持续学习成长。`,
    );
  }
  paragraphs.push('');
  paragraphs.push('感谢您在百忙之中阅读我的求职信，期待有机会与您进一步交流。');
  paragraphs.push('');
  paragraphs.push('此致');
  paragraphs.push('敬礼！');
  paragraphs.push('');
  paragraphs.push(name);
  const contacts = [basics.phone, basics.email].filter(Boolean).join(' ｜ ');
  if (contacts) paragraphs.push(contacts);

  return {
    content: paragraphs.join('\n'),
    provider: 'mock',
    notice: '当前为本地模板生成；到「AI 优化」页的 AI 设置中填写 API Key 后可让大模型根据 JD 深度定制。',
  };
}
