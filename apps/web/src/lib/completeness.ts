import type { ResumeData } from '../types/resume';

/**
 * 粗略计算简历完成度（0-100），用于 Dashboard 的完成度环。
 * 只做展示参考，不作为评审或筛选依据。
 */
export function resumeCompletion(data: ResumeData): number {
  let score = 0;
  const b = data.basics;

  if (b.name.trim()) score += 6;
  if (b.jobTitle.trim()) score += 6;
  if (b.phone.trim()) score += 8;
  if (b.email.trim()) score += 8;
  if (b.summary.trim().length >= 20) score += 10;
  if (b.expectedCity.trim()) score += 4;
  if (b.availability.trim()) score += 2;

  if (data.education.some((e) => e.school.trim() && e.major.trim() && e.endDate.trim())) {
    score += 12;
  }
  if (data.experiences.some((e) => e.company.trim() && e.highlights.some((h) => h.trim()))) {
    score += 14;
  }
  if (data.projects.some((p) => p.name.trim() && p.highlights.some((h) => h.trim()))) {
    score += 14;
  }
  if (data.skills.length >= 3) score += 10;
  if (data.campus.some((c) => c.organization.trim()) || data.awards.length > 0) score += 6;

  return Math.min(100, score);
}

/** 把 ResumeData 导出为 Markdown，用于「分享」里的快速导出 */
export function resumeToMarkdown(data: ResumeData): string {
  const { basics } = data;
  const lines: string[] = [];
  lines.push(`# ${basics.name || '姓名'}${basics.jobTitle ? ` · ${basics.jobTitle}` : ''}`);
  const contacts = [basics.phone, basics.email, basics.wechat, basics.city].filter(Boolean);
  if (contacts.length) lines.push('', contacts.join(' ｜ '));
  if (basics.summary) lines.push('', '## 自我评价', '', basics.summary);

  if (data.education.length) {
    lines.push('', '## 教育背景');
    for (const item of data.education) {
      lines.push('', `**${item.school || '学校'}** ${[item.major, item.degree].filter(Boolean).join(' · ')}  `);
      lines.push(`${item.startDate || ''} - ${item.endDate || '至今'}${item.detail ? `  \n${item.detail}` : ''}`);
    }
  }
  if (data.experiences.length) {
    lines.push('', '## 实习 / 工作经历');
    for (const item of data.experiences) {
      lines.push('', `**${item.company || '公司'}** ${item.role || ''}  `);
      lines.push(`${item.startDate || ''} - ${item.endDate || '至今'}`);
      for (const h of item.highlights.filter(Boolean)) lines.push(`- ${h}`);
    }
  }
  if (data.projects.length) {
    lines.push('', '## 项目经历');
    for (const item of data.projects) {
      lines.push('', `**${item.name || '项目'}** ${item.role || ''}  `);
      lines.push(`${item.startDate || ''} - ${item.endDate || '至今'}`);
      for (const h of item.highlights.filter(Boolean)) lines.push(`- ${h}`);
    }
  }
  if (data.campus.length) {
    lines.push('', '## 校园经历');
    for (const item of data.campus) {
      lines.push('', `**${item.organization || '组织'}** ${item.role || ''}  `);
      lines.push(`${item.startDate || ''} - ${item.endDate || '至今'}`);
      for (const h of item.highlights.filter(Boolean)) lines.push(`- ${h}`);
    }
  }
  if (data.awards.length) lines.push('', '## 荣誉奖项 / 证书', '', data.awards.join(' · '));
  if (data.skills.length) lines.push('', '## 专业技能', '', data.skills.join(' / '));

  return `${lines.join('\n')}\n`;
}

/** 触发浏览器下载文本文件 */
export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
