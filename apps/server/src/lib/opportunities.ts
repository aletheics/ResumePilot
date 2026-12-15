/**
 * 实习机会聚合：以适配层（provider）方式接入合法公开来源，统一成前端使用的 Opportunity 结构。
 *
 * - 国家大学生就业服务平台（24365，www.ncss.cn）公开岗位列表接口：实时数据，含智联招聘、
 *   国聘、高校就业网等渠道同步的岗位，来源与原文链接均保留。
 * - 通过环境变量 OPPORTUNITY_FEED_URLS 可追加自有/授权的 JSON 岗位源（逗号分隔），
 *   便于后续接入企业官方招聘接口或其他公开聚合源，无需改动代码。
 * - 所有外部数据源失败时回退到本地示例数据，保证页面可用并明确提示。
 */

export type OpportunityCategory =
  | '技术'
  | '产品'
  | '设计'
  | '运营'
  | '市场销售'
  | '金融'
  | '财务'
  | '人事行政'
  | '教育培训'
  | '医疗医药'
  | '制造工程'
  | '地产建筑'
  | '传媒广告'
  | '法律咨询'
  | '物流采购'
  | '客服服务'
  | '能源化工'
  | '农林环境'
  | '公共服务'
  | '其他';

export interface OpportunityItem {
  id: string;
  company: string;
  title: string;
  city: string;
  degree: string;
  salary: string;
  category: OpportunityCategory;
  tags: string[];
  hot?: boolean;
  initial: string;
  color: string;
  logo?: 'tencent' | 'bytedance' | 'alibaba';
  /** 企业官方 logo 地址（来源提供且为 http/https 时才有；否则前端显示企业名称） */
  logoUrl?: string;
  summary: string;
  /** 岗位来源渠道，例如「智联招聘」「国聘」「国家大学生就业服务平台」 */
  source: string;
  /** 原岗位详情页（合法公开链接） */
  sourceUrl?: string;
  publishedAt?: string;
}

export interface OpportunityProviderStatus {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  error?: string;
}

export interface OpportunityListResult {
  items: OpportunityItem[];
  total: number;
  fetchedAt: string;
  live: boolean;
  providers: OpportunityProviderStatus[];
  notice?: string;
}

interface OpportunityQuery {
  q?: string;
}

interface OpportunityProvider {
  id: string;
  name: string;
  fetch: (query: OpportunityQuery) => Promise<OpportunityItem[]>;
}

const COLORS = [
  '#0E9F8E',
  '#4A7BD6',
  '#FF8E72',
  '#7EE0D2',
  '#E5484D',
  '#A9C8FF',
  '#0A7C70',
  '#5CC9BB',
  '#F59E0B',
];

const CATEGORY_RULES: Array<{ category: OpportunityCategory; keywords: RegExp }> = [
  {
    category: '医疗医药',
    keywords: /医疗|医药|药学|临床|护理|护士|医生|医师|影像|检验|康复|生物|制药|口腔|兽医|健康管理|心理咨询|药剂/,
  },
  {
    category: '财务',
    keywords: /财务|会计|出纳|审计|税务|成本核算|核算员/,
  },
  {
    category: '金融',
    keywords: /金融|风控|投资|银行|证券|保险|信贷|理财|基金|信托|经济|融资|资产评估/,
  },
  {
    category: '教育培训',
    keywords: /教师|老师|助教|讲师|教研|课程顾问|班主任|培训|教育|辅导|早教|托育|教务|校长|督学/,
  },
  {
    category: '法律咨询',
    keywords: /律师|法务|法律|咨询顾问|管理咨询|知识产权|合规|专利|顾问/,
  },
  {
    category: '传媒广告',
    keywords: /传媒|广告|编导|摄影|摄像|剪辑|后期|主播|直播|记者|编辑|文案|新媒体|短视频|动画|出版|策划编辑/,
  },
  {
    category: '设计',
    keywords: /设计|UI|UX|视觉|交互|美工|插画|建模|原画|艺术/,
  },
  {
    category: '产品',
    keywords: /产品|需求分析|原型/,
  },
  {
    category: '制造工程',
    keywords:
      /工艺|机械|电气|电气工程|暖通|模具|质量|品控|生产|设备|车间|数控|焊接|装配|制造|工业工程|PLC|厂务|机电|材料|冶金|纺织|食品工程|自动化|仪表|车间主任/,
  },
  {
    category: '技术',
    keywords:
      /开发|前端|后端|全栈|算法|软件|测试|运维|数据|研发|工程师|编程|人工智能|AI|嵌入式|硬件|电子|网络|安全|计算机|Java|Python|C\+\+|Go\b|客户端|游戏|芯片|通信|IT|技术支持|实施顾问|系统|架构/,
  },
  {
    category: '地产建筑',
    keywords: /建筑|土木|工程管理|施工|造价|监理|房产|地产|物业|城市规划|景观|给排水|装修|装饰|测量|测绘工程/,
  },
  {
    category: '能源化工',
    keywords: /化工|化学|能源|电力|新能源|光伏|储能|石油|油气|采矿|矿业|环保|水处理|环境工程|安全工程/,
  },
  {
    category: '物流采购',
    keywords: /物流|供应链|采购|仓储|仓管|运输|报关|关务|外贸|国际贸易|快递|配送|调度|单证/,
  },
  {
    category: '农林环境',
    keywords: /农业|农林|园艺|园林|畜牧|水产|林业|种植|养殖|气象|地质|生态|环境监测/,
  },
  {
    category: '公共服务',
    keywords: /公务员|事业单位|社区|社工|公益|政府|党建|村官|公共管理|社会组织/,
  },
  {
    category: '客服服务',
    keywords: /客服|服务员|店员|前台|接待|酒店|餐饮|厨师|旅游|导游|保安|保洁|美容|健身|礼宾|收银|管家/,
  },
  {
    category: '运营',
    keywords: /运营|内容|用户|社群|活动|电商|店铺|品类|会员|增长/,
  },
  {
    category: '市场销售',
    keywords: /销售|业务员|业务代表|客户经理|大客户|BD|地推|门店|市场|营销|推广|渠道|招商|商务拓展/,
  },
  {
    category: '人事行政',
    keywords: /人力资源|人事|HR|招聘|行政|文员|助理|秘书|后勤|档案|办公室|综合管理/,
  },
];

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function inferCategory(text: string): OpportunityCategory {
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.test(text)) return rule.category;
  }
  return '其他';
}

function colorFor(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return COLORS[hash % COLORS.length] ?? COLORS[0]!;
}

function initialFor(name: string): string {
  const trimmed = name.replace(/^[（(【].*?[)）】]/, '').trim();
  return trimmed.slice(0, 1) || '聘';
}

/* ------------------------------------------------------------------ */
/* 国家大学生就业服务平台（24365）                                      */
/* ------------------------------------------------------------------ */

const NCSS_ENDPOINT = 'https://www.ncss.cn/student/jobs/jobslist/ajax/';
const NCSS_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  Accept: 'application/json',
  Referer: 'https://www.ncss.cn/student/jobs/index.html',
};

interface NcssJob {
  jobId?: string;
  jobName?: string;
  recName?: string;
  areaCodeName?: string;
  degreeName?: string;
  lowMonthPay?: number | null;
  highMonthPay?: number | null;
  publishDate?: number | null;
  updateDate?: number | null;
  sourcesNameCh?: string;
  recTags?: string;
  recProperty?: string;
  recScale?: string | null;
  headCount?: number | null;
  major?: string;
  recLogo?: string;
}

interface NcssResponse {
  flag?: boolean;
  data?: {
    list?: NcssJob[];
    pagenation?: { total?: number; count?: number };
  };
}

async function fetchNcssPage(keyword: string, page: number): Promise<NcssJob[]> {
  const url = `${NCSS_ENDPOINT}?jobName=${encodeURIComponent(keyword)}&offset=${page}&limit=20`;
  const response = await fetch(url, {
    headers: NCSS_HEADERS,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`24365 接口返回 ${response.status}`);
  const payload = (await response.json()) as NcssResponse;
  return payload.data?.list ?? [];
}

const INTERN_TITLE_PATTERN = /实习|见习/;

function formatNcssSalary(low: number | null | undefined, high: number | null | undefined) {
  const min = typeof low === 'number' && low > 0 ? low : null;
  const max = typeof high === 'number' && high > 0 ? high : null;
  if (min === null && max === null) return '薪资面议';
  if (min !== null && max !== null) {
    return min === max ? `${min}K/月` : `${min}-${max}K/月`;
  }
  return `约 ${min ?? max}K/月`;
}

function cleanTags(raw: string): string[] {
  return raw
    .split(/[,，;；、\n\r]+/)
    .map((item) => item.replace(/^[\d.、\s]+/, '').trim())
    .filter((item) => item.length >= 2 && item.length <= 14)
    .slice(0, 2);
}

function mapNcssJob(job: NcssJob): OpportunityItem | null {
  const jobId = clean(job.jobId);
  const title = clean(job.jobName);
  const company = clean(job.recName);
  if (!jobId || !title || !company) return null;

  const city = clean(job.areaCodeName) || '全国';
  const degree = clean(job.degreeName) || '学历不限';
  const major = clean(job.major);
  const channel = clean(job.sourcesNameCh);
  const source = channel || '国家大学生就业服务平台';
  const rawTags = clean(job.recTags);
  const timestamp = job.publishDate || job.updateDate || 0;
  const publishedAt = timestamp > 0 ? new Date(timestamp).toISOString() : undefined;
  const isRecent = timestamp > 0 && Date.now() - timestamp < 3 * 24 * 60 * 60 * 1000;

  const tags = cleanTags(rawTags);
  if (clean(job.recProperty)) tags.push(clean(job.recProperty));
  if (typeof job.headCount === 'number' && job.headCount > 1) {
    tags.push(`招 ${job.headCount} 人`);
  }
  if (tags.length === 0) tags.push('实习');

  const summaryParts = [company, city, degree];
  if (major) summaryParts.push(`专业：${major}`);
  const baseSummary = summaryParts.join(' · ');
  const extra = rawTags.length > 0 && rawTags.length <= 60 ? rawTags : '';

  // 岗位名称是最可靠的分类依据，名称判断不出来时再看标签与专业要求
  const titleCategory = inferCategory(title);
  const category =
    titleCategory !== '其他' ? titleCategory : inferCategory(`${rawTags} ${major}`);

  return {
    id: `ncss-${jobId}`,
    company,
    title,
    city,
    degree,
    salary: formatNcssSalary(job.lowMonthPay, job.highMonthPay),
    category,
    tags: Array.from(new Set(tags)).slice(0, 3),
    hot: isRecent,
    initial: initialFor(company),
    color: colorFor(company),
    logoUrl: /^https?:\/\//.test(clean(job.recLogo)) ? clean(job.recLogo) : undefined,
    summary: extra ? `${baseSummary}。${extra}` : `${baseSummary}。来源：${source}，点击「查看原岗位」前往 24365 平台了解详情。`,
    source,
    sourceUrl: `https://www.ncss.cn/student/jobs/${jobId}/detail.html`,
    publishedAt,
  };
}

async function fetchNcssOpportunities(query: OpportunityQuery): Promise<OpportunityItem[]> {
  const q = clean(query.q);
  let jobs: NcssJob[] = [];

  if (!q) {
    // 默认拉取 24365 最新的 5 页实习岗位（100 条）
    const pages = await Promise.all([1, 2, 3, 4, 5].map((page) => fetchNcssPage('实习', page)));
    jobs = pages.flat();
  } else {
    // 按关键词搜索（平台不支持「前端 实习」这类组合词），取前 5 页并筛选实习/见习岗位
    const pages = await Promise.all([1, 2, 3, 4, 5].map((page) => fetchNcssPage(q, page)));
    jobs = pages.flat().filter((job) => INTERN_TITLE_PATTERN.test(clean(job.jobName)));
    if (jobs.length === 0) {
      // 关键词命中的实习岗较少时，再从最新实习岗位里按关键词兜底筛选
      const fallbackPages = await Promise.all([1, 2, 3, 4, 5].map((page) => fetchNcssPage('实习', page)));
      const needle = q.toLowerCase();
      jobs = fallbackPages
        .flat()
        .filter((job) =>
          [job.jobName, job.recName, job.areaCodeName, job.major, job.recTags]
            .map((value) => clean(value))
            .join(' ')
            .toLowerCase()
            .includes(needle),
        );
    }
  }

  const seen = new Set<string>();
  const items: OpportunityItem[] = [];
  for (const job of jobs) {
    const mapped = mapNcssJob(job);
    if (!mapped || seen.has(mapped.id)) continue;
    seen.add(mapped.id);
    items.push(mapped);
  }
  return items;
}

const ncssProvider: OpportunityProvider = {
  id: 'ncss',
  name: '国家大学生就业服务平台（24365）',
  fetch: fetchNcssOpportunities,
};

/* ------------------------------------------------------------------ */
/* 环境变量配置的 JSON 岗位源（自有/授权接口）                           */
/* ------------------------------------------------------------------ */

interface FeedItem {
  id?: string;
  company?: string;
  title?: string;
  city?: string;
  degree?: string;
  salary?: string;
  category?: string;
  tags?: string[];
  summary?: string;
  url?: string;
  logoUrl?: string;
  publishedAt?: string;
}

function createFeedProvider(rawUrl: string): OpportunityProvider | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const name = url.hostname;
  return {
    id: `feed-${url.hostname}`,
    name,
    fetch: async () => {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': NCSS_HEADERS['User-Agent'] },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`${name} 接口返回 ${response.status}`);
      const payload = (await response.json()) as FeedItem[] | { items?: FeedItem[] };
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      const items: OpportunityItem[] = [];
      for (const [index, row] of list.entries()) {
        const title = clean(row.title);
        const company = clean(row.company);
        if (!title || !company) continue;
        const category = CATEGORY_RULES.find((rule) => rule.category === row.category)?.category;
        items.push({
          id: clean(row.id) || `feed-${url.hostname}-${index}`,
          company,
          title,
          city: clean(row.city) || '全国',
          degree: clean(row.degree) || '学历不限',
          salary: clean(row.salary) || '薪资面议',
          category: category ?? inferCategory(`${title} ${row.summary ?? ''}`),
          tags: Array.isArray(row.tags) ? row.tags.map(clean).filter(Boolean).slice(0, 3) : ['实习'],
          initial: initialFor(company),
          color: colorFor(company),
          summary: clean(row.summary) || `${company} · ${title}`,
          source: name,
          sourceUrl: clean(row.url) || undefined,
          logoUrl: /^https?:\/\//.test(clean(row.logoUrl)) ? clean(row.logoUrl) : undefined,
          publishedAt: clean(row.publishedAt) || undefined,
        });
      }
      return items;
    },
  };
}

function configuredFeedProviders(): OpportunityProvider[] {
  return (process.env.OPPORTUNITY_FEED_URLS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map(createFeedProvider)
    .filter((item): item is OpportunityProvider => item !== null);
}

/* ------------------------------------------------------------------ */
/* 示例数据兜底（所有外部源都不可用时使用）                             */
/* ------------------------------------------------------------------ */

const FALLBACK_ITEMS: OpportunityItem[] = [
  ['opp-tencent-pm', '腾讯', '产品实习生', '深圳', '本科及以上', '200-300/天', '产品', ['热招', '2026 届', '有转正机会'], '参与产品需求调研、竞品分析与原型设计，跟进版本迭代与数据复盘。'],
  ['opp-bytedance-algo', '字节跳动', '算法实习生', '北京', '本科及以上', '300-500/天', '技术', ['热招', '大模型方向', '餐补房补'], '参与推荐 / 大模型相关算法研发，负责数据处理、模型训练与效果评估。'],
  ['opp-alibaba-fe', '阿里巴巴', '前端开发实习生', '杭州', '本科及以上', '250-400/天', '技术', ['热招', 'React', '可转正'], '负责业务前端页面开发与性能优化，参与组件库建设与工程化实践。'],
  ['opp-meituan-data', '美团', '数据分析实习生', '北京', '本科及以上', '220-350/天', '技术', ['SQL', '数据可视化'], '负责业务指标监控与分析报告输出，支持运营策略制定与效果复盘。'],
  ['opp-xiaohongshu-ops', '小红书', '内容运营实习生', '上海', '本科及以上', '180-260/天', '运营', ['内容策划', '年轻团队'], '参与社区内容选题策划与活动运营，跟进创作者合作与数据复盘。'],
  ['opp-netease-design', '网易', '交互设计实习生', '杭州', '本科及以上', '200-300/天', '设计', ['Figma', '作品集必投'], '参与产品交互流程设计与可用性测试，输出高保真原型与设计规范。'],
  ['opp-jd-finance', '京东', '金融风控实习生', '北京', '硕士及以上', '250-380/天', '金融', ['风控模型', 'Python'], '参与风控策略分析与模型评估，协助搭建数据监控看板。'],
  ['opp-mihoyo-frontend', '米哈游', 'Web 前端实习生', '上海', '本科及以上', '250-400/天', '技术', ['TypeScript', '游戏社区'], '参与社区与活动页面开发，负责组件封装、动效实现与性能优化。'],
].map(([id, company, title, city, degree, salary, category, tags, summary]) => ({
  id: id as string,
  company: company as string,
  title: title as string,
  city: city as string,
  degree: degree as string,
  salary: salary as string,
  category: category as OpportunityCategory,
  tags: tags as string[],
  hot: true,
  initial: initialFor(company as string),
  color: colorFor(company as string),
  summary: summary as string,
  source: '示例数据',
}));

/* ------------------------------------------------------------------ */
/* 聚合与缓存                                                           */
/* ------------------------------------------------------------------ */

const CACHE_TTL_MS = Number(process.env.OPPORTUNITY_CACHE_TTL_MS ?? 3 * 60 * 1000);
const cache = new Map<string, { expiresAt: number; value: OpportunityListResult }>();
const inflight = new Map<string, Promise<OpportunityListResult>>();

async function loadOpportunities(query: OpportunityQuery): Promise<OpportunityListResult> {
  const q = clean(query.q);
  const providers = [ncssProvider, ...configuredFeedProviders()];
  const fetchedAt = new Date().toISOString();

  const settled = await Promise.allSettled(
    providers.map(async (provider) => ({ provider, items: await provider.fetch({ q }) })),
  );

  const statuses: OpportunityProviderStatus[] = [];
  const items: OpportunityItem[] = [];
  let anyLive = false;

  settled.forEach((result, index) => {
    const provider = providers[index]!;
    if (result.status === 'fulfilled') {
      statuses.push({ id: provider.id, name: provider.name, ok: true, count: result.value.items.length });
      items.push(...result.value.items);
      if (result.value.items.length > 0) anyLive = true;
    } else {
      statuses.push({
        id: provider.id,
        name: provider.name,
        ok: false,
        count: 0,
        error: (result.reason as Error)?.message ?? '请求失败',
      });
    }
  });

  if (items.length === 0) {
    const needle = q.toLowerCase();
    const fallback = needle
      ? FALLBACK_ITEMS.filter((item) =>
          [item.company, item.title, item.city, item.degree, item.category, item.summary, ...item.tags]
            .join(' ')
            .toLowerCase()
            .includes(needle),
        )
      : FALLBACK_ITEMS;
    return {
      items: fallback,
      total: fallback.length,
      fetchedAt,
      live: false,
      providers: statuses,
      notice: '实时岗位源暂时不可用，当前展示示例岗位数据；真实岗位请点击下方官方平台入口查询。',
    };
  }

  // 去重：同一岗位常被多个高校就业网/渠道重复转发，按「公司 + 岗位 + 城市」合并
  const seen = new Set<string>();
  const deduped = items.filter((item) => {
    const key = `${item.company}|${item.title}|${item.city}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // 新发布的排前面
  deduped.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return tb - ta;
  });

  return {
    items: deduped,
    total: deduped.length,
    fetchedAt,
    live: anyLive,
    providers: statuses,
    notice: statuses.find((status) => !status.ok)?.error
      ? `部分岗位源获取失败（${statuses
          .filter((status) => !status.ok)
          .map((status) => status.name)
          .join('、')}），已展示其余可用来源。`
      : undefined,
  };
}

export async function getOpportunities(query: OpportunityQuery = {}): Promise<OpportunityListResult> {
  const key = clean(query.q).toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const existing = inflight.get(key);
  if (existing) return existing;

  const promise = loadOpportunities(query)
    .then((value) => {
      cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}
