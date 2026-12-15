/**
 * 实习机会聚合：以适配层（provider）方式接入合法公开来源，统一成前端使用的 Opportunity 结构。
 *
 * - 国家大学生就业服务平台（24365，www.ncss.cn）公开岗位列表接口：实时数据，含智联招聘、
 *   国聘、高校就业网等渠道同步的岗位，来源与原文链接均保留。
 * - 通过环境变量 OPPORTUNITY_FEED_URLS 可追加自有/授权的 JSON 岗位源（逗号分隔），
 *   便于后续接入企业官方招聘接口或其他公开聚合源，无需改动代码。
 * - 所有外部数据源失败时回退到本地示例数据，保证页面可用并明确提示。
 */

export type OpportunityCategory = '技术' | '产品' | '设计' | '运营' | '金融' | '其他';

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
    category: '技术',
    keywords:
      /开发|前端|后端|全栈|算法|软件|测试|运维|数据|研发|工程师|编程|人工智能|AI|嵌入式|硬件|电子|网络|安全|计算机|Java|Python|C\+\+|Go\b|客户端|游戏|芯片|通信|自动化/i,
  },
  { category: '设计', keywords: /设计|UI|UX|视觉|交互|美工|剪辑|视频|动画|摄影|插画|建筑|工业设计/i },
  { category: '产品', keywords: /产品|需求|原型|策划/i },
  {
    category: '运营',
    keywords: /运营|新媒体|内容|文案|市场|营销|推广|编辑|主播|客服|销售|商务|公关|品牌|行政|人事|HR|招聘/i,
  },
  { category: '金融', keywords: /金融|财务|会计|审计|风控|投资|银行|证券|保险|税务|经济|信贷|理财/i },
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

  return {
    id: `ncss-${jobId}`,
    company,
    title,
    city,
    degree,
    salary: formatNcssSalary(job.lowMonthPay, job.highMonthPay),
    category: inferCategory(`${title} ${rawTags} ${major}`),
    tags: Array.from(new Set(tags)).slice(0, 3),
    hot: isRecent,
    initial: initialFor(company),
    color: colorFor(company),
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
    // 默认拉取 24365 最新的 3 页实习岗位
    const pages = await Promise.all([1, 2, 3].map((page) => fetchNcssPage('实习', page)));
    jobs = pages.flat();
  } else {
    // 按关键词搜索（平台不支持「前端 实习」这类组合词），取前 5 页并筛选实习/见习岗位
    const pages = await Promise.all([1, 2, 3, 4, 5].map((page) => fetchNcssPage(q, page)));
    jobs = pages.flat().filter((job) => INTERN_TITLE_PATTERN.test(clean(job.jobName)));
    if (jobs.length === 0) {
      // 关键词命中的实习岗较少时，再从最新实习岗位里按关键词兜底筛选
      const fallbackPages = await Promise.all([1, 2, 3].map((page) => fetchNcssPage('实习', page)));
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

const CACHE_TTL_MS = Number(process.env.OPPORTUNITY_CACHE_TTL_MS ?? 10 * 60 * 1000);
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
