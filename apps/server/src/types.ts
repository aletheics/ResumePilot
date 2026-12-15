export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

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

export type ResumeTemplate =
  | 'classic'
  | 'two-column'
  | 'modern'
  | 'campus'
  | 'academic'
  | 'business'
  | 'mono';

export interface Resume {
  id: string;
  userId: string;
  title: string;
  targetJob: string;
  template: ResumeTemplate;
  data: ResumeData;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeSummary {
  id: string;
  title: string;
  targetJob: string;
  template: ResumeTemplate;
  updatedAt: string;
  createdAt: string;
}

export interface AiSettingsRecord {
  userId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  updatedAt: string;
}

export interface DbShape {
  users: UserRecord[];
  resumes: Resume[];
  aiSettings: AiSettingsRecord[];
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
  notice?: string;
}
