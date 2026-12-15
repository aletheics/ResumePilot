export interface PublicUser {
  id: string;
  email: string;
  name: string;
}

export interface Basics {
  name: string;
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
  | 'mono';

export const TEMPLATE_LABELS: Record<TemplateId, string> = {
  classic: '经典单栏',
  'two-column': '左右分栏',
  modern: '现代细线',
  campus: '校招清爽',
  academic: '学术论文',
  business: '商务稳健',
  mono: '黑白公文',
};

export interface Resume {
  id: string;
  userId: string;
  title: string;
  targetJob: string;
  template: TemplateId;
  data: ResumeData;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeSummary {
  id: string;
  title: string;
  targetJob: string;
  template: TemplateId;
  createdAt: string;
  updatedAt: string;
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
  notice?: string;
}

export interface AiSettingsView {
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  apiKeyPreview: string;
}

export const SECTION_LABELS: Record<SuggestionSection, string> = {
  basics: '基本信息',
  education: '教育背景',
  experience: '实习/工作',
  project: '项目经历',
  campus: '校园经历',
  skills: '技能证书',
};
