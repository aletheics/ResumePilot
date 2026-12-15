import type { TemplateId } from '../types/resume';

export const DEFAULT_RESUME_ACCENT = '#0E9F8E';

export const ACCENT_PRESETS: Array<{ name: string; value: string }> = [
  { name: '青绿', value: '#0E9F8E' },
  { name: '海蓝', value: '#2F6BFF' },
  { name: '天青', value: '#0F8FA8' },
  { name: '珊瑚', value: '#FF8E72' },
  { name: '玫瑰', value: '#D2557A' },
  { name: '琥珀', value: '#C98A2B' },
  { name: '森绿', value: '#2E7D5B' },
  { name: '墨黑', value: '#1D2E2C' },
];

export function normalizeAccentColor(value: string | undefined | null): string {
  const text = (value ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(text) ? text.toUpperCase() : DEFAULT_RESUME_ACCENT;
}

export type TemplateFilter = 'all' | 'one' | 'two' | 'ats';

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  description: string;
  tags: string[];
  /** 1 = 单栏，2 = 双栏（参考 Reactive Resume 的 templateLayouts） */
  columns: 1 | 2;
  /** 单一阅读顺序 + 纯文本标题，招聘系统解析更稳定 */
  atsSafe: boolean;
  /** 切换到此模板时，若用户未自定义主题色则自动推荐的强调色 */
  suggestedAccent?: string;
}

/** 面向中文校招 / 实习场景的模板目录，设计面板用于筛选与搜索 */
export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: 'classic',
    name: '经典单栏',
    description: '结构清晰、层级明确，适合绝大多数校招和实习岗位。',
    tags: ['校招', '通用', '简洁', '应届生'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#0E9F8E',
  },
  {
    id: 'campus',
    name: '校招清爽',
    description: '浅紫信息头 + 圆角栏目标题，应届生和实习生投递更显活力。',
    tags: ['校招', '实习', '应届生', '清爽'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#0E9F8E',
  },
  {
    id: 'two-column',
    name: '左右分栏',
    description: '左侧放基本信息、教育背景和技能，右侧展开实习与项目经历。',
    tags: ['信息密度高', '技术', '实习', '双栏'],
    columns: 2,
    atsSafe: false,
    suggestedAccent: '#2F6BFF',
  },
  {
    id: 'modern',
    name: '现代细线',
    description: '细线分隔与大留白，视觉轻量，适合设计与产品方向。',
    tags: ['极简', '设计', '产品', '留白'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#0F8FA8',
  },
  {
    id: 'business',
    name: '商务稳健',
    description: '深色侧栏配主栏经历，适合金融、咨询、运营等商务岗位。',
    tags: ['商务', '金融', '咨询', '运营', '双栏'],
    columns: 2,
    atsSafe: false,
    suggestedAccent: '#1D2E2C',
  },
  {
    id: 'academic',
    name: '学术论文',
    description: '衬线字体与克制排版，适合保研、科研申请与学术型岗位。',
    tags: ['学术', '保研', '科研', '考研', '论文'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#1D2E2C',
  },
  {
    id: 'mono',
    name: '黑白公文',
    description: '全黑白、强调分割线，适合国企、银行、事业单位等传统岗位。',
    tags: ['国企', '银行', '公务员', '黑白', '传统'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#1D2E2C',
  },
  {
    id: 'jingpin',
    name: '精品蓝灰',
    description: '蓝灰色块栏目标题 + 金色点缀，沉稳大方，适合校招与实习投递。',
    tags: ['蓝灰', '精品', '通用', '校招'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#4E7282',
  },
  {
    id: 'shenlan',
    name: '深蓝商务',
    description: '深蓝侧栏配白底主栏，分区清晰，适合商务、金融、国企类岗位。',
    tags: ['深蓝', '商务', '金融', '国企', '双栏'],
    columns: 2,
    atsSafe: false,
    suggestedAccent: '#002E48',
  },
  {
    id: 'qinglan',
    name: '青蓝清新',
    description: '青蓝标题与浅色信息栏，清新自然，适合医疗、教育、服务类岗位。',
    tags: ['青蓝', '清新', '校招', '实习'],
    columns: 1,
    atsSafe: true,
    suggestedAccent: '#489CA2',
  },
  {
    id: 'jiangzi',
    name: '绛紫侧栏',
    description: '左侧照片 + 右侧绛紫侧栏，主栏用衬线栏目标题，适合实习与校招投递。',
    tags: ['绛紫', '侧栏', '照片', '实习', '校招', '双栏'],
    columns: 2,
    atsSafe: false,
    suggestedAccent: '#8E4F5C',
  },
];

export const TEMPLATE_ORDER: TemplateId[] = TEMPLATE_CATALOG.map((item) => item.id);

export const TEMPLATE_MAP: Record<TemplateId, TemplateMeta> = Object.fromEntries(
  TEMPLATE_CATALOG.map((item) => [item.id, item]),
) as Record<TemplateId, TemplateMeta>;

export const TEMPLATE_FILTERS: Array<{ id: TemplateFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'one', label: '单栏' },
  { id: 'two', label: '双栏' },
  { id: 'ats', label: 'ATS 友好' },
];

export function templateMatchesFilter(meta: TemplateMeta, filter: TemplateFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'one') return meta.columns === 1;
  if (filter === 'two') return meta.columns === 2;
  return meta.atsSafe;
}

export function templateMatchesQuery(meta: TemplateMeta, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [meta.name, meta.description, ...meta.tags].join(' ').toLowerCase().includes(q);
}
