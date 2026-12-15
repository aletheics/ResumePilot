import { useState } from 'react';
import type { EducationItem, ExperienceItem, ProjectItem, ResumeData } from '../types/resume';
import { newEducation, newExperience, newProject } from '../lib/resume';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SectionCard, TextAreaField, TextField } from './ui-legacy';

interface ResumeFormProps {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}

export function ResumeForm({ data, onChange }: ResumeFormProps) {
  const [skillInput, setSkillInput] = useState('');

  function patch(patchData: Partial<ResumeData>) {
    onChange({ ...data, ...patchData });
  }

  function updateBasics(patchBasics: Partial<ResumeData['basics']>) {
    patch({ basics: { ...data.basics, ...patchBasics } });
  }

  function updateEducation(id: string, patchItem: Partial<EducationItem>) {
    patch({
      education: data.education.map((item) => (item.id === id ? { ...item, ...patchItem } : item)),
    });
  }

  function updateExperience(id: string, patchItem: Partial<ExperienceItem>) {
    patch({
      experiences: data.experiences.map((item) =>
        item.id === id ? { ...item, ...patchItem } : item,
      ),
    });
  }

  function updateProject(id: string, patchItem: Partial<ProjectItem>) {
    patch({
      projects: data.projects.map((item) => (item.id === id ? { ...item, ...patchItem } : item)),
    });
  }

  function setHighlight(
    kind: 'experiences' | 'projects',
    id: string,
    index: number,
    value: string,
  ) {
    if (kind === 'experiences') {
      const target = data.experiences.find((item) => item.id === id);
      if (!target) return;
      updateExperience(id, {
        highlights: target.highlights.map((item, itemIndex) =>
          itemIndex === index ? value : item,
        ),
      });
    } else {
      const target = data.projects.find((item) => item.id === id);
      if (!target) return;
      updateProject(id, {
        highlights: target.highlights.map((item, itemIndex) =>
          itemIndex === index ? value : item,
        ),
      });
    }
  }

  function addHighlight(kind: 'experiences' | 'projects', id: string) {
    if (kind === 'experiences') {
      const target = data.experiences.find((item) => item.id === id);
      if (target) updateExperience(id, { highlights: [...target.highlights, ''] });
    } else {
      const target = data.projects.find((item) => item.id === id);
      if (target) updateProject(id, { highlights: [...target.highlights, ''] });
    }
  }

  function removeHighlight(kind: 'experiences' | 'projects', id: string, index: number) {
    if (kind === 'experiences') {
      const target = data.experiences.find((item) => item.id === id);
      if (target) {
        updateExperience(id, { highlights: target.highlights.filter((_, i) => i !== index) });
      }
    } else {
      const target = data.projects.find((item) => item.id === id);
      if (target) {
        updateProject(id, { highlights: target.highlights.filter((_, i) => i !== index) });
      }
    }
  }

  function addSkill() {
    const value = skillInput.trim();
    if (!value) return;
    if (!data.skills.includes(value)) patch({ skills: [...data.skills, value] });
    setSkillInput('');
  }

  return (
    <div className="space-y-4">
      <SectionCard title="基本信息" description="HR 第一眼看到的内容，尽量填全">
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="姓名"
            id="ats-basics-name"
            value={data.basics.name}
            onChange={(value) => updateBasics({ name: value })}
            placeholder="张同学"
          />
          <TextField
            label="求职意向"
            value={data.basics.jobTitle}
            onChange={(value) => updateBasics({ jobTitle: value })}
            placeholder="前端开发工程师"
          />
          <TextField
            label="手机"
            id="ats-basics-phone"
            value={data.basics.phone}
            onChange={(value) => updateBasics({ phone: value })}
            placeholder="138 0000 0000"
          />
          <TextField
            label="邮箱"
            id="ats-basics-email"
            value={data.basics.email}
            onChange={(value) => updateBasics({ email: value })}
            placeholder="you@example.com"
          />
          <TextField
            label="所在城市"
            value={data.basics.city}
            onChange={(value) => updateBasics({ city: value })}
            placeholder="杭州"
          />
          <TextField
            label="GitHub / 作品集"
            value={data.basics.github}
            onChange={(value) => updateBasics({ github: value })}
            placeholder="github.com/yourname"
          />
          <TextField
            label="个人网站"
            value={data.basics.website}
            onChange={(value) => updateBasics({ website: value })}
            placeholder="可选"
            className="col-span-2"
          />
          <TextAreaField
            label="个人简介 / 自我评价"
            id="ats-basics-summary"
            value={data.basics.summary}
            onChange={(value) => updateBasics({ summary: value })}
            placeholder="一句话说明你是谁、擅长什么、做出过什么结果"
            hint="建议 2-3 行，包含与目标岗位相关的关键词和量化结果"
            className="col-span-2"
            rows={3}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="教育经历"
        description="学校、专业、GPA、奖项都可以写"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => patch({ education: [...data.education, newEducation()] })}
          >
            + 添加
          </Button>
        }
      >
        {data.education.length === 0 ? (
          <p className="text-xs text-muted-foreground">暂无教育经历，点击右上角「+ 添加」</p>
        ) : (
          <div className="space-y-3">
            {data.education.map((item, index) => (
              <div
                key={item.id}
                id={`ats-education-${item.id}`}
                tabIndex={-1}
                className="rounded-lg border border-border bg-muted/40 p-3 scroll-mt-24"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    教育经历 {index + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      patch({ education: data.education.filter((row) => row.id !== item.id) })
                    }
                  >
                    删除
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <TextField
                    label="学校"
                    value={item.school}
                    onChange={(value) => updateEducation(item.id, { school: value })}
                    placeholder="某某大学"
                  />
                  <TextField
                    label="专业"
                    value={item.major}
                    onChange={(value) => updateEducation(item.id, { major: value })}
                    placeholder="计算机科学与技术"
                  />
                  <TextField
                    label="学历"
                    value={item.degree}
                    onChange={(value) => updateEducation(item.id, { degree: value })}
                    placeholder="本科"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <TextField
                      label="开始"
                      value={item.startDate}
                      onChange={(value) => updateEducation(item.id, { startDate: value })}
                      placeholder="2022.09"
                    />
                    <TextField
                      label="结束"
                      value={item.endDate}
                      onChange={(value) => updateEducation(item.id, { endDate: value })}
                      placeholder="2026.06"
                    />
                  </div>
                  <TextAreaField
                    label="在校经历 / 成绩"
                    value={item.detail}
                    onChange={(value) => updateEducation(item.id, { detail: value })}
                    placeholder="GPA 3.8/4.0（专业前 10%）；获国家奖学金"
                    className="col-span-2"
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="实习 / 工作经历"
        id="ats-experiences"
        description="每条要点 = 动作 + 方法 + 量化结果"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => patch({ experiences: [...data.experiences, newExperience()] })}
          >
            + 添加
          </Button>
        }
      >
        {data.experiences.length === 0 ? (
          <p className="text-xs text-muted-foreground">暂无实习经历，可以先写课程项目</p>
        ) : (
          <div className="space-y-3">
            {data.experiences.map((item, index) => (
              <div
                key={item.id}
                id={`ats-experience-${item.id}`}
                tabIndex={-1}
                className="rounded-lg border border-border bg-muted/40 p-3 scroll-mt-24"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    实习 {index + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      patch({ experiences: data.experiences.filter((row) => row.id !== item.id) })
                    }
                  >
                    删除
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <TextField
                    label="公司"
                    value={item.company}
                    onChange={(value) => updateExperience(item.id, { company: value })}
                    placeholder="某某科技有限公司"
                  />
                  <TextField
                    label="职位"
                    value={item.role}
                    onChange={(value) => updateExperience(item.id, { role: value })}
                    placeholder="前端开发实习生"
                  />
                  <TextField
                    label="开始"
                    value={item.startDate}
                    onChange={(value) => updateExperience(item.id, { startDate: value })}
                    placeholder="2025.06"
                  />
                  <TextField
                    label="结束"
                    value={item.endDate}
                    onChange={(value) => updateExperience(item.id, { endDate: value })}
                    placeholder="2025.09"
                  />
                </div>
                <div className="mt-3 space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">工作要点</span>
                  {item.highlights.map((highlight, highlightIndex) => (
                    <div key={`${item.id}-${highlightIndex}`} className="flex items-start gap-2">
                      <Textarea
                        rows={2}
                        value={highlight}
                        onChange={(event) =>
                          setHighlight('experiences', item.id, highlightIndex, event.target.value)
                        }
                        placeholder="负责 XX 模块开发，通过 XX 手段使 XX 指标提升 30%"
                        className="resize-y"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1 shrink-0"
                        onClick={() => removeHighlight('experiences', item.id, highlightIndex)}
                      >
                        移除
                      </Button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => addHighlight('experiences', item.id)}
                  >
                    + 添加要点
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="项目经历"
        description="技术栈、职责、结果，缺一不可"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => patch({ projects: [...data.projects, newProject()] })}
          >
            + 添加
          </Button>
        }
      >
        {data.projects.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            暂无项目，课程设计 / 开源 / 竞赛项目都可以写
          </p>
        ) : (
          <div className="space-y-3">
            {data.projects.map((item, index) => (
              <div
                key={item.id}
                id={`ats-project-${item.id}`}
                tabIndex={-1}
                className="rounded-lg border border-border bg-muted/40 p-3 scroll-mt-24"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    项目 {index + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      patch({ projects: data.projects.filter((row) => row.id !== item.id) })
                    }
                  >
                    删除
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <TextField
                    label="项目名称"
                    value={item.name}
                    onChange={(value) => updateProject(item.id, { name: value })}
                    placeholder="校园二手交易平台"
                  />
                  <TextField
                    label="担任角色"
                    value={item.role}
                    onChange={(value) => updateProject(item.id, { role: value })}
                    placeholder="前端负责人"
                  />
                  <TextField
                    label="开始"
                    value={item.startDate}
                    onChange={(value) => updateProject(item.id, { startDate: value })}
                    placeholder="2024.03"
                  />
                  <TextField
                    label="结束"
                    value={item.endDate}
                    onChange={(value) => updateProject(item.id, { endDate: value })}
                    placeholder="2024.06"
                  />
                </div>
                <div className="mt-3 space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">项目要点</span>
                  {item.highlights.map((highlight, highlightIndex) => (
                    <div key={`${item.id}-${highlightIndex}`} className="flex items-start gap-2">
                      <Textarea
                        rows={2}
                        value={highlight}
                        onChange={(event) =>
                          setHighlight('projects', item.id, highlightIndex, event.target.value)
                        }
                        placeholder="使用 React + Node.js 实现 XX 功能，上线后 DAU 2000+"
                        className="resize-y"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1 shrink-0"
                        onClick={() => removeHighlight('projects', item.id, highlightIndex)}
                      >
                        移除
                      </Button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => addHighlight('projects', item.id)}
                  >
                    + 添加要点
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="技能标签" id="ats-skills" description="按 JD 里出现的技术名词填写，回车添加">
        <div className="flex gap-2">
          <Input
            value={skillInput}
            onChange={(event) => setSkillInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addSkill();
              }
            }}
            placeholder="例如：React、TypeScript、Docker"
            className="h-9"
          />
          <Button variant="outline" onClick={addSkill} className="h-9 shrink-0">
            添加
          </Button>
        </div>
        {data.skills.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">还没有技能标签</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {data.skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-foreground"
              >
                {skill}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => patch({ skills: data.skills.filter((item) => item !== skill) })}
                  aria-label={`删除 ${skill}`}
                  className="text-muted-foreground"
                >
                  ×
                </Button>
              </span>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
