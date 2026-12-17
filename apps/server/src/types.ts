export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  /** 头像 data URL；空字符串或未设置时展示昵称首字母 */
  avatar?: string;
  /** 游客体验账号（免注册，临时数据，不可用密码登录/改密码） */
  isGuest?: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  isGuest?: boolean;
  createdAt?: string;
}

export type PhotoShape = 'circle' | 'square';
export type PhotoShapeMode = 'auto' | PhotoShape;

export interface Basics {
  name: string;
  /** 个人照片（免冠照），data URL；空字符串表示不上传照片 */
  photo: string;
  /** 照片展示形状：auto 按上传原图自动识别，circle 圆形，square 方形 */
  photoShape?: PhotoShapeMode;
  /** 上传时自动识别出的原图形状 */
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

export type ResumeTemplate =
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

export interface Resume {
  id: string;
  userId: string;
  title: string;
  targetJob: string;
  template: ResumeTemplate;
  /** 简历主题强调色（#RRGGBB），用户可在编辑器「设计」里自定义 */
  accent: string;
  data: ResumeData;
  /** 公开分享令牌：有值时 /r/<token> 可被任何人只读访问；关闭分享时置空 */
  shareToken?: string | null;
  /** 软删除时间；为空表示正常简历 */
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeSummary {
  id: string;
  title: string;
  targetJob: string;
  template: ResumeTemplate;
  accent?: string;
  updatedAt: string;
  createdAt: string;
  deletedAt?: string | null;
}

export interface AiSettingsRecord {
  userId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  updatedAt: string;
}

export type ApplicationStage =
  | 'wishlist'
  | 'applied'
  | 'screening'
  | 'interview'
  | 'offer'
  | 'closed';

export interface ApplicationRecord {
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

export interface CoverLetterRecord {
  id: string;
  userId: string;
  title: string;
  company: string;
  role: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbShape {
  users: UserRecord[];
  resumes: Resume[];
  aiSettings: AiSettingsRecord[];
  applications: ApplicationRecord[];
  coverLetters: CoverLetterRecord[];
}

export type SuggestionSection = 'basics' | 'education' | 'experience' | 'project' | 'campus' | 'skills';

export interface AiSuggestion {
  id: string;
  section: SuggestionSection;
  /** 教育 / 实习 / 项目条目的 id，basics 与 skills 不需要 */
  targetId?: string;
  /** summary | detail | highlights | skills */
  field: string;
  /** highlights 数组下标 */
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
  /** 本次调用使用的模型名，provider 为 openai 时返回 */
  model?: string;
  /** 大模型来源：user = 用户自己的 Key，shared = 平台共享 Key */
  aiSource?: 'user' | 'shared';
  notice?: string;
}

export type AssistantMode = 'auto' | 'ask' | 'suggest';

export interface AssistantResult {
  reply: string;
  suggestions: AiSuggestion[];
  /** ask 模式下 AI 反问的问题（用户回答后会再生成改写） */
  questions?: string[];
  provider: 'openai' | 'mock';
  aiSource?: 'user' | 'shared';
  notice?: string;
}

export interface CoverLetterDraftResult {
  content: string;
  provider: 'openai' | 'mock';
  aiSource?: 'user' | 'shared';
  notice?: string;
}
