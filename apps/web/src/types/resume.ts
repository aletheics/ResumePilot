export interface PublicUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  /** 游客体验账号（免注册，数据仅临时保存） */
  isGuest?: boolean;
  createdAt?: string;
}

export type PhotoShape = 'circle' | 'square';
export type PhotoShapeMode = 'auto' | PhotoShape;

export interface Basics {
  name: string;
  photo: string;
  /** 照片展示形状：auto 按上传原图自动识别，circle 圆形，square 方形 */
  photoShape?: PhotoShapeMode;
  /** 上传时自动识别出的原图形状（透明圆角方图 / 圆形图 → circle） */
  photoAutoShape?: PhotoShape;
  gender: string;
  jobTitle: string;
  phone: string;
  email: string;
  wechat: string;
  city: string;
  expectedCity: string;
  expectedSalary: string;
  availability: string;
  github: string;
  website: string;
  summary: string;
}

export interface EducationItem {
  id: string;
  school: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  detail: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface CampusItem {
  id: string;
  organization: string;
  role: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface ResumeData {
  basics: Basics;
  education: EducationItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  campus: CampusItem[];
  awards: string[];
  skills: string[];
}

export type TemplateId =
  | 'classic'
  | 'two-column'
  | 'modern'
  | 'campus'
  | 'academic'
  | 'business'
  | 'mono'
  | 'jingpin'
  | 'shenlan'
  | 'qinglan'
  | 'jiangzi';

export const TEMPLATE_LABELS: Record<TemplateId, string> = {
  classic: '经典单栏',
  'two-column': '左右分栏',
  modern: '现代细线',
  campus: '校招清爽',
  academic: '学术论文',
  business: '商务稳健',
  mono: '黑白公文',
  jingpin: '精品蓝灰',
  shenlan: '深蓝商务',
  qinglan: '青蓝清新',
  jiangzi: '绛紫侧栏',
};

export interface Resume {
  id: string;
  userId: string;
  title: string;
  targetJob: string;
  template: TemplateId;
  accent: string;
  data: ResumeData;
  /** 公开分享令牌，为空表示未开启分享 */
  shareToken?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** /r/<token> 公开分享页读取的只读简历 */
export interface SharedResume {
  title: string;
  targetJob: string;
  template: TemplateId;
  accent: string;
  data: ResumeData;
  updatedAt: string;
}

export interface ResumeSummary {
  id: string;
  title: string;
  targetJob: string;
  template: TemplateId;
  accent?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export type SuggestionSection = 'basics' | 'education' | 'experience' | 'project' | 'campus' | 'skills';

export interface AiSuggestion {
  id: string;
  section: SuggestionSection;
  targetId?: string;
  field: string;
  index?: number;
  original: string;
  rewritten: string;
  reason: string;
  priority?: 'high' | 'medium' | 'low';
}

export interface AiAnalysis {
  score: number;
  summary: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: AiSuggestion[];
}

export interface AnalyzeResult {
  analysis: AiAnalysis;
  provider: 'openai' | 'mock';
  model?: string;
  /** 大模型来源：user = 用户自己的 Key，shared = 平台共享 Key */
  aiSource?: 'user' | 'shared';
  notice?: string;
}

export type AssistantMode = 'auto' | 'ask' | 'suggest';

export interface AssistantResult {
  reply: string;
  suggestions: AiSuggestion[];
  questions?: string[];
  provider: 'openai' | 'mock';
  aiSource?: 'user' | 'shared';
  notice?: string;
}

export interface ParsedTemplateFile {
  kind: 'text' | 'image';
  fileName: string;
  mimeType: string;
  text?: string;
  dataUrl?: string;
  note?: string;
}

export interface CoverLetterItem {
  id: string;
  userId: string;
  title: string;
  company: string;
  role: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CoverLetterDraftResult {
  content: string;
  provider: 'openai' | 'mock';
  aiSource?: 'user' | 'shared';
  notice?: string;
}

export type ApplicationStage =
  | 'wishlist'
  | 'applied'
  | 'screening'
  | 'interview'
  | 'offer'
  | 'closed';

export interface ApplicationItem {
  id: string;
  userId: string;
  company: string;
  role: string;
  city: string;
  salary: string;
  stage: ApplicationStage;
  appliedAt: string;
  deadline: string;
  jd: string;
  resumeId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const APPLICATION_STAGES: Array<{
  id: ApplicationStage;
  label: string;
  dot: string;
  badge: string;
}> = [
  { id: 'wishlist', label: '想投', dot: 'bg-[#5CC9BB]', badge: 'bg-brand-light text-primary' },
  { id: 'applied', label: '已投递', dot: 'bg-[#6B93D6]', badge: 'bg-[#EAF1FF] text-[#4A7BD6]' },
  { id: 'screening', label: '笔试/筛选', dot: 'bg-primary', badge: 'bg-brand-light text-primary' },
  { id: 'interview', label: '面试中', dot: 'bg-[#E08A6F]', badge: 'bg-peach-light text-[#C96A52]' },
  { id: 'offer', label: 'Offer', dot: 'bg-success', badge: 'bg-mint-light text-success' },
  { id: 'closed', label: '已结束', dot: 'bg-muted-foreground', badge: 'bg-secondary text-muted-foreground' },
];

export interface AiSettingsView {
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  apiKeyPreview: string;
  /** 平台共享模型（部署方配置），用户没填 Key 时自动使用 */
  shared: SharedAiView;
}

export type SharedAiView =
  | { enabled: false }
  | { enabled: true; model: string; remaining: number; limit: number };

export const SECTION_LABELS: Record<SuggestionSection, string> = {
  basics: '基本信息',
  education: '教育背景',
  experience: '实习/工作',
  project: '项目经历',
  campus: '校园经历',
  skills: '技能证书',
};
