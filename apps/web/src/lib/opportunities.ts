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

/** 分类筛选项的固定展示顺序（只展示当前结果里出现过的分类） */
export const OPPORTUNITY_CATEGORY_ORDER: OpportunityCategory[] = [
  '技术',
  '产品',
  '设计',
  '运营',
  '市场销售',
  '金融',
  '财务',
  '人事行政',
  '教育培训',
  '医疗医药',
  '制造工程',
  '地产建筑',
  '传媒广告',
  '法律咨询',
  '物流采购',
  '客服服务',
  '能源化工',
  '农林环境',
  '公共服务',
  '其他',
];

export type CompanyLogo = 'tencent' | 'bytedance' | 'alibaba';

export interface Opportunity {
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
  logo?: CompanyLogo;
  /** 企业真实 logo 地址（来源提供时显示，否则显示企业名称） */
  logoUrl?: string;
  summary: string;
  /** 岗位来源渠道（如智联招聘、国聘、国家大学生就业服务平台）；示例数据为空 */
  source?: string;
  /** 原岗位详情页链接（公开来源） */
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
  items: Opportunity[];
  total: number;
  fetchedAt: string;
  live: boolean;
  providers: OpportunityProviderStatus[];
  notice?: string;
}

/**
 * 实习机会兜底示例数据：后端 /api/opportunities 实时源不可用时展示，
 * 正常情况下页面使用后端聚合的实时岗位数据。
 */
export const OPPORTUNITIES: Opportunity[] = [
  {
    id: 'opp-tencent-pm',
    company: '腾讯',
    title: '产品实习生',
    city: '深圳',
    degree: '本科及以上',
    salary: '200-300/天',
    category: '产品',
    tags: ['热招', '2026 届', '有转正机会'],
    hot: true,
    initial: '腾',
    color: '#0E9F8E',
    logo: 'tencent',
    summary: '参与产品需求调研、竞品分析与原型设计，跟进版本迭代与数据复盘。',
  },
  {
    id: 'opp-bytedance-algo',
    company: '字节跳动',
    title: '算法实习生',
    city: '北京',
    degree: '本科及以上',
    salary: '300-500/天',
    category: '技术',
    tags: ['热招', '大模型方向', '餐补房补'],
    hot: true,
    initial: '字',
    color: '#0B8577',
    logo: 'bytedance',
    summary: '参与推荐 / 大模型相关算法研发，负责数据处理、模型训练与效果评估。',
  },
  {
    id: 'opp-alibaba-fe',
    company: '阿里巴巴',
    title: '前端开发实习生',
    city: '杭州',
    degree: '本科及以上',
    salary: '250-400/天',
    category: '技术',
    tags: ['热招', 'React', '可转正'],
    hot: true,
    initial: '阿',
    color: '#FF8E72',
    logo: 'alibaba',
    summary: '负责业务前端页面开发与性能优化，参与组件库建设与工程化实践。',
  },
  {
    id: 'opp-meituan-data',
    company: '美团',
    title: '数据分析实习生',
    city: '北京',
    degree: '本科及以上',
    salary: '220-350/天',
    category: '技术',
    tags: ['SQL', '数据可视化'],
    initial: '美',
    color: '#7EE0D2',
    summary: '负责业务指标监控与分析报告输出，支持运营策略制定与效果复盘。',
  },
  {
    id: 'opp-xiaohongshu-ops',
    company: '小红书',
    title: '内容运营实习生',
    city: '上海',
    degree: '本科及以上',
    salary: '180-260/天',
    category: '运营',
    tags: ['内容策划', '年轻团队'],
    initial: '红',
    color: '#E5484D',
    summary: '参与社区内容选题策划与活动运营，跟进创作者合作与数据复盘。',
  },
  {
    id: 'opp-netease-design',
    company: '网易',
    title: '交互设计实习生',
    city: '杭州',
    degree: '本科及以上',
    salary: '200-300/天',
    category: '设计',
    tags: ['Figma', '作品集必投'],
    initial: '网',
    color: '#A9C8FF',
    summary: '参与产品交互流程设计与可用性测试，输出高保真原型与设计规范。',
  },
  {
    id: 'opp-jd-finance',
    company: '京东',
    title: '金融风控实习生',
    city: '北京',
    degree: '硕士及以上',
    salary: '250-380/天',
    category: '金融',
    tags: ['风控模型', 'Python'],
    initial: '京',
    color: '#0A7C70',
    summary: '参与风控策略分析与模型评估，协助搭建数据监控看板。',
  },
  {
    id: 'opp-mihoyo-frontend',
    company: '米哈游',
    title: 'Web 前端实习生',
    city: '上海',
    degree: '本科及以上',
    salary: '250-400/天',
    category: '技术',
    tags: ['TypeScript', '游戏社区'],
    initial: '米',
    color: '#5CC9BB',
    summary: '参与社区与活动页面开发，负责组件封装、动效实现与性能优化。',
  },
];

export const OPPORTUNITY_CATEGORIES: Array<'全部' | OpportunityCategory> = [
  '全部',
  ...OPPORTUNITY_CATEGORY_ORDER,
];

export interface ExternalPlatform {
  id: string;
  label: string;
  /** 按关键词生成官方搜索跳转链接（只跳转，不抓取） */
  buildUrl: (keyword: string) => string;
}

export const EXTERNAL_PLATFORMS: ExternalPlatform[] = [
  {
    id: 'zhipin',
    label: 'BOSS直聘',
    buildUrl: (keyword) =>
      `https://www.zhipin.com/web/geek/jobs?query=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'zhaopin',
    label: '智联招聘',
    buildUrl: (keyword) => `https://sou.zhaopin.com/?kw=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'shixiseng',
    label: '实习僧',
    buildUrl: (keyword) =>
      `https://www.shixiseng.com/interns?keyword=${encodeURIComponent(keyword)}`,
  },
  {
    id: 'ncss',
    label: '24365 国家大学生就业服务平台',
    buildUrl: (keyword) =>
      `https://www.ncss.cn/student/jobs/index.html?jobName=${encodeURIComponent(keyword)}`,
  },
];

export function buildPlatformKeyword(query: string): string {
  const q = query.trim();
  if (!q) return '实习';
  return q.includes('实习') ? q : `${q} 实习`;
}
