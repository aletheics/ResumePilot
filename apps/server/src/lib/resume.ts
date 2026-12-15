import { randomUUID } from 'node:crypto';
import type {
  CampusItem,
  ExperienceItem,
  PhotoShape,
  PhotoShapeMode,
  ProjectItem,
  ResumeData,
  ResumeTemplate,
} from '../types.js';

export function createId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function createDefaultResumeData(): ResumeData {
  return {
    basics: {
      name: '',
      photo: '',
      photoShape: 'auto',
      photoAutoShape: 'square',
      gender: '',
      jobTitle: '',
      phone: '',
      email: '',
      wechat: '',
      city: '',
      expectedCity: '',
      expectedSalary: '',
      availability: '',
      github: '',
      website: '',
      summary: '',
    },
    education: [],
    experiences: [],
    projects: [],
    campus: [],
    awards: [],
    skills: [],
  };
}

/** 游客/评审一键体验用的示例简历数据（完整、可直接演示 AI 优化、ATS 检查与导出） */
export function createGuestSampleResumeData(): ResumeData {
  return {
    basics: {
      name: '陈思远',
      photo: '',
      photoShape: 'auto',
      photoAutoShape: 'square',
      gender: '男',
      jobTitle: '前端开发实习生',
      phone: '13800138000',
      email: 'chensiyuan.demo@example.com',
      wechat: 'chensiyuan_demo',
      city: '杭州',
      expectedCity: '杭州 / 上海',
      expectedSalary: '200-300/天',
      availability: '每周可实习 4 天，可实习 3 个月',
      github: 'github.com/chensiyuan-demo',
      website: '',
      summary:
        '计算机科学与技术专业大三学生，熟悉 React / TypeScript 前端开发，有校园项目与互联网公司实习经历；习惯用数据验证效果，能独立完成从需求拆解到上线的完整流程。',
    },
    education: [
      {
        id: 'guest_edu_1',
        school: '浙江某大学',
        major: '计算机科学与技术',
        degree: '本科',
        startDate: '2023.09',
        endDate: '2027.06',
        detail: 'GPA 3.8/4.0（专业前 10%）；主修数据结构、计算机网络、数据库原理、操作系统',
      },
    ],
    experiences: [
      {
        id: 'guest_exp_1',
        company: '杭州某科技有限公司',
        role: '前端开发实习生',
        startDate: '2026.07',
        endDate: '2026.09',
        highlights: [
          '负责运营后台 3 个核心页面的 React + TypeScript 开发，按时交付 12 个需求，线上零严重缺陷',
          '封装通用表格与表单组件，被 5 个页面复用，相近需求开发效率提升约 30%',
          '接入性能监控并优化首屏加载，将首屏时间从 2.8s 降至 1.6s',
        ],
      },
    ],
    projects: [
      {
        id: 'guest_prj_1',
        name: '校园二手交易平台',
        role: '前端负责人',
        startDate: '2025.03',
        endDate: '2025.06',
        highlights: [
          '使用 React + Vite + TypeScript 搭建前端，实现商品发布、搜索筛选与聊天功能，校内 800+ 同学使用',
          '负责路由懒加载与图片压缩，将首屏体积减少 40%',
        ],
      },
      {
        id: 'guest_prj_2',
        name: '简历 ATS 检查小工具',
        role: '独立开发',
        startDate: '2025.09',
        endDate: '2025.10',
        highlights: ['基于 12 条规则本地检测简历完整度与关键词匹配，给出可定位到字段的修改建议'],
      },
    ],
    campus: [
      {
        id: 'guest_cmp_1',
        organization: '校学生会技术部',
        role: '部长',
        startDate: '2024.09',
        endDate: '2025.06',
        highlights: ['带领 8 人团队维护学院官网与活动报名系统，累计服务 3000+ 人次'],
      },
    ],
    awards: ['国家励志奖学金（2025）', '全国大学生软件测试大赛省二等奖（2025）'],
    skills: ['React', 'TypeScript', 'JavaScript', 'HTML / CSS', 'Git', 'Vite'],
  };
}

export const DEFAULT_RESUME_ACCENT = '#0E9F8E';

export function normalizeAccent(value: unknown): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return DEFAULT_RESUME_ACCENT;
}

const RESUME_TEMPLATES: readonly ResumeTemplate[] = [
  'classic',
  'two-column',
  'modern',
  'campus',
  'academic',
  'business',
  'mono',
  'jingpin',
  'shenlan',
  'qinglan',
  'jiangzi',
];

export function normalizeTemplate(value: unknown): ResumeTemplate {
  if (typeof value === 'string' && (RESUME_TEMPLATES as readonly string[]).includes(value)) {
    return value as ResumeTemplate;
  }
  return 'classic';
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** 把前端传来的任意 JSON 收敛成稳定的简历结构，避免脏数据写进 db.json */
export function normalizePhotoShape(value: unknown): PhotoShape {
  return value === 'circle' ? 'circle' : 'square';
}

export function normalizePhotoShapeMode(value: unknown): PhotoShapeMode {
  return value === 'circle' || value === 'square' ? value : 'auto';
}

export function normalizeResumeData(input: unknown): ResumeData {
  const raw = (input ?? {}) as Record<string, unknown>;
  const rawBasics = (raw.basics ?? {}) as Record<string, unknown>;

  const education = asArray(raw.education).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('edu'),
      school: asString(row.school),
      major: asString(row.major),
      degree: asString(row.degree),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      detail: asString(row.detail),
    };
  });

  const experiences: ExperienceItem[] = asArray(raw.experiences).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('exp'),
      company: asString(row.company),
      role: asString(row.role),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      highlights: asStringArray(row.highlights),
    };
  });

  const projects: ProjectItem[] = asArray(raw.projects).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('prj'),
      name: asString(row.name),
      role: asString(row.role),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      highlights: asStringArray(row.highlights),
    };
  });

  const campus: CampusItem[] = asArray(raw.campus).map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: asString(row.id) || createId('cmp'),
      organization: asString(row.organization),
      role: asString(row.role),
      startDate: asString(row.startDate),
      endDate: asString(row.endDate),
      highlights: asStringArray(row.highlights),
    };
  });

  return {
    basics: {
      name: asString(rawBasics.name),
      photo: asString(rawBasics.photo).slice(0, 4_000_000),
      photoShape: normalizePhotoShapeMode(rawBasics.photoShape),
      photoAutoShape: normalizePhotoShape(rawBasics.photoAutoShape),
      gender: asString(rawBasics.gender),
      jobTitle: asString(rawBasics.jobTitle),
      phone: asString(rawBasics.phone),
      email: asString(rawBasics.email),
      wechat: asString(rawBasics.wechat),
      city: asString(rawBasics.city),
      expectedCity: asString(rawBasics.expectedCity),
      expectedSalary: asString(rawBasics.expectedSalary),
      availability: asString(rawBasics.availability),
      github: asString(rawBasics.github),
      website: asString(rawBasics.website),
      summary: asString(rawBasics.summary),
    },
    education,
    experiences,
    projects,
    campus,
    awards: asStringArray(raw.awards),
    skills: asStringArray(raw.skills),
  };
}

/** 把简历压成纯文本，喂给 AI 或做关键词匹配 */
export function resumeToText(data: ResumeData): string {
  const { basics } = data;
  const lines: string[] = [
    basics.name,
    basics.gender,
    basics.jobTitle,
    basics.summary,
    basics.city,
    basics.expectedCity,
    basics.expectedSalary,
    basics.availability,
    ...data.education.map((item) => `${item.school} ${item.major} ${item.degree} ${item.detail}`),
    ...data.experiences.flatMap((item) => [item.company, item.role, ...item.highlights]),
    ...data.projects.flatMap((item) => [item.name, item.role, ...item.highlights]),
    ...data.campus.flatMap((item) => [item.organization, item.role, ...item.highlights]),
    ...data.awards,
    ...data.skills,
  ];
  return lines.filter(Boolean).join('\n');
}
