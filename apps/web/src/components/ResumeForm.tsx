import { useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { Upload, UserRound } from 'lucide-react';
import type { EducationItem, ExperienceItem, ProjectItem, ResumeData } from '../types/resume';
import { newCampus, newEducation, newExperience, newProject } from '../lib/resume';
import { compressPhotoFile, detectUploadedPhotoShape } from '../lib/photo';
import { resolvePhotoShape } from './templates/shared';
import type { CampusItem } from '../types/resume';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SectionCard, TextAreaField, TextField } from './ui-legacy';

interface ResumeFormProps {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}


function AwardEditor({
  awards,
  onChange,
}: {
  awards: string[];
  onChange: (next: string[]) => void;
}) {
  const [input, setInput] = useState('');

  function addAward() {
    const value = input.trim();
    if (!value) return;
    if (!awards.includes(value)) onChange([...awards, value]);
    setInput('');
  }

  return (
    <div>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addAward();
            }
          }}
          placeholder="例如：国家奖学金、CET-6 560、蓝桥杯省一等奖"
          className="h-9"
        />
        <Button variant="outline" onClick={addAward} className="h-9 shrink-0">
          添加
        </Button>
      </div>
      {awards.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">还没有荣誉或证书</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {awards.map((award) => (
            <span
              key={award}
              className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-foreground"
            >
              {award}
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onChange(awards.filter((item) => item !== award))}
                aria-label={`删除 ${award}`}
                className="text-muted-foreground"
              >
                ×
              </Button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResumeForm({ data, onChange }: ResumeFormProps) {
  const [skillInput, setSkillInput] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  async function handlePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      const [photo, autoShape] = await Promise.all([
        compressPhotoFile(file),
        detectUploadedPhotoShape(file),
      ]);
      updateBasics({ photo, photoShape: 'auto', photoAutoShape: autoShape });
      toast.success(
        autoShape === 'circle' ? '已上传个人照片，自动识别为圆形头像' : '已上传个人照片，自动识别为方形照片',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '照片上传失败');
    } finally {
      setPhotoBusy(false);
    }
  }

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

  function updateCampus(id: string, patchItem: Partial<CampusItem>) {
    patch({
      campus: data.campus.map((item) => (item.id === id ? { ...item, ...patchItem } : item)),
    });
  }

  function setHighlight(
    kind: 'experiences' | 'projects' | 'campus',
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
    } else if (kind === 'projects') {
      const target = data.projects.find((item) => item.id === id);
      if (!target) return;
      updateProject(id, {
        highlights: target.highlights.map((item, itemIndex) =>
          itemIndex === index ? value : item,
        ),
      });
    } else {
      const target = data.campus.find((item) => item.id === id);
      if (!target) return;
      updateCampus(id, {
        highlights: target.highlights.map((item, itemIndex) =>
          itemIndex === index ? value : item,
        ),
      });
    }
  }

  function addHighlight(kind: 'experiences' | 'projects' | 'campus', id: string) {
    if (kind === 'experiences') {
      const target = data.experiences.find((item) => item.id === id);
      if (target) updateExperience(id, { highlights: [...target.highlights, ''] });
    } else if (kind === 'projects') {
      const target = data.projects.find((item) => item.id === id);
      if (target) updateProject(id, { highlights: [...target.highlights, ''] });
    } else {
      const target = data.campus.find((item) => item.id === id);
      if (target) updateCampus(id, { highlights: [...target.highlights, ''] });
    }
  }

  function removeHighlight(kind: 'experiences' | 'projects' | 'campus', id: string, index: number) {
    if (kind === 'experiences') {
      const target = data.experiences.find((item) => item.id === id);
      if (target) {
        updateExperience(id, { highlights: target.highlights.filter((_, i) => i !== index) });
      }
    } else if (kind === 'projects') {
      const target = data.projects.find((item) => item.id === id);
      if (target) {
        updateProject(id, { highlights: target.highlights.filter((_, i) => i !== index) });
      }
    } else {
      const target = data.campus.find((item) => item.id === id);
      if (target) {
        updateCampus(id, { highlights: target.highlights.filter((_, i) => i !== index) });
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
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-3">
          {data.basics.photo ? (
            <img
              src={data.basics.photo}
              alt="个人照片"
              className={
                resolvePhotoShape(data.basics) === 'circle'
                  ? 'size-[92px] shrink-0 rounded-full border border-border object-cover'
                  : 'h-[92px] w-[70px] shrink-0 rounded-md border border-border object-cover'
              }
            />
          ) : (
            <span className="flex h-[92px] w-[70px] shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
              <UserRound className="size-6" strokeWidth={1.6} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-foreground">个人照片（免冠照）</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              中国校招 / 实习简历常放一张一寸或两寸免冠正装照；支持 JPG / PNG / WebP，会自动压缩并识别原图是圆形还是方形。不传照片也可以投递。
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => void handlePhotoUpload(event)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={photoBusy}
                onClick={() => photoInputRef.current?.click()}
              >
                <Upload className="size-3.5" />
                {photoBusy ? '处理中…' : data.basics.photo ? '更换照片' : '上传照片'}
              </Button>
              {data.basics.photo ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateBasics({ photo: '', photoShape: 'auto', photoAutoShape: 'square' })}
                >
                  移除照片
                </Button>
              ) : null}
            </div>
            {data.basics.photo ? (
              <div className="mt-2.5">
                <p className="text-[11px] text-muted-foreground">
                  照片形状
                  {data.basics.photoShape === 'auto' || !data.basics.photoShape
                    ? `（自动：${data.basics.photoAutoShape === 'circle' ? '圆形' : '方形'}）`
                    : ''}
                </p>
                <div
                  className="mt-1 inline-flex rounded-full border border-border bg-card p-0.5"
                  role="group"
                  aria-label="照片形状"
                >
                  {(
                    [
                      ['auto', '自动'],
                      ['circle', '圆形'],
                      ['square', '方形'],
                    ] as const
                  ).map(([value, label]) => {
                    const active = (data.basics.photoShape ?? 'auto') === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateBasics({ photoShape: value })}
                        className={
                          active
                            ? 'rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground'
                            : 'rounded-full px-2.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground'
                        }
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="姓名"
            id="ats-basics-name"
            value={data.basics.name}
            onChange={(value) => updateBasics({ name: value })}
            placeholder="张同学"
          />
          <TextField
            label="性别"
            value={data.basics.gender}
            onChange={(value) => updateBasics({ gender: value })}
            placeholder="男 / 女（选填）"
          />
          <TextField
            label="求职意向"
            id="ats-basics-jobTitle"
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
            label="微信号"
            value={data.basics.wechat}
            onChange={(value) => updateBasics({ wechat: value })}
            placeholder="微信同号（选填）"
          />
          <TextField
            label="现居城市"
            value={data.basics.city}
            onChange={(value) => updateBasics({ city: value })}
            placeholder="杭州"
          />
          <TextField
            label="期望城市"
            id="ats-basics-expectedCity"
            value={data.basics.expectedCity}
            onChange={(value) => updateBasics({ expectedCity: value })}
            placeholder="杭州 / 上海"
          />
          <TextField
            label="期望薪资"
            value={data.basics.expectedSalary}
            onChange={(value) => updateBasics({ expectedSalary: value })}
            placeholder="8k-12k / 面议"
          />
          <TextField
            label="到岗时间"
            value={data.basics.availability}
            onChange={(value) => updateBasics({ availability: value })}
            placeholder="可立即到岗 / 实习 6 个月"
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
        title="教育背景"
        id="ats-education"
        description="校招简历重点：写清学校、专业、学历、起止时间，GPA/排名可放在详情里"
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
                    placeholder="GPA 3.8/4.0（专业前 10%）；主修课程：数据结构、计算机网络"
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
        description="中文简历建议：强动词开头（主导/搭建/优化）+ 方法 + 量化结果，少用「负责」「参与」"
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


      <SectionCard
        title="校园经历"
        id="ats-campus"
        description="学生会、社团、志愿服务、竞赛团队等，应届生重点补充"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => patch({ campus: [...data.campus, newCampus()] })}
          >
            + 添加
          </Button>
        }
      >
        {data.campus.length === 0 ? (
          <p className="text-xs text-muted-foreground">暂无校园经历，没有实习的同学可以重点写这里</p>
        ) : (
          <div className="space-y-3">
            {data.campus.map((item, index) => (
              <div
                key={item.id}
                id={`ats-campus-${item.id}`}
                tabIndex={-1}
                className="rounded-lg border border-border bg-muted/40 p-3 scroll-mt-24"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    校园经历 {index + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      patch({ campus: data.campus.filter((row) => row.id !== item.id) })
                    }
                  >
                    删除
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <TextField
                    label="组织 / 社团"
                    value={item.organization}
                    onChange={(value) => updateCampus(item.id, { organization: value })}
                    placeholder="校学生会 / 计算机协会"
                  />
                  <TextField
                    label="担任角色"
                    value={item.role}
                    onChange={(value) => updateCampus(item.id, { role: value })}
                    placeholder="技术部部长"
                  />
                  <TextField
                    label="开始"
                    value={item.startDate}
                    onChange={(value) => updateCampus(item.id, { startDate: value })}
                    placeholder="2023.09"
                  />
                  <TextField
                    label="结束"
                    value={item.endDate}
                    onChange={(value) => updateCampus(item.id, { endDate: value })}
                    placeholder="2024.06"
                  />
                </div>
                <div className="mt-3 space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">经历要点</span>
                  {item.highlights.map((highlight, highlightIndex) => (
                    <div key={`${item.id}-${highlightIndex}`} className="flex items-start gap-2">
                      <Textarea
                        rows={2}
                        value={highlight}
                        onChange={(event) =>
                          setHighlight('campus', item.id, highlightIndex, event.target.value)
                        }
                        placeholder="组织 3 场技术分享活动，累计参与 200+ 人"
                        className="resize-y"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1 shrink-0"
                        onClick={() => removeHighlight('campus', item.id, highlightIndex)}
                      >
                        移除
                      </Button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => addHighlight('campus', item.id)}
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
        title="荣誉奖项 / 证书"
        id="ats-awards"
        description="奖学金、竞赛奖项、英语四六级、计算机等级、职业资格证，回车添加"
      >
        <AwardEditor
          awards={data.awards}
          onChange={(awards) => patch({ awards })}
        />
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
