import { Plus, Trash2, X } from 'lucide-react';
import type {
  Basics,
  CampusItem,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeData,
} from '../types/resume';

const inputClass =
  'min-w-0 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-inherit outline-none transition-colors placeholder:text-neutral-300 hover:border-neutral-200 hover:bg-neutral-50 focus:border-primary focus:bg-white';
const textareaClass =
  'field-sizing-content min-h-0 w-full resize-none rounded-md border border-transparent bg-transparent px-1.5 py-0.5 leading-[1.65] text-inherit outline-none transition-colors placeholder:text-neutral-300 hover:border-neutral-200 hover:bg-neutral-50 focus:border-primary focus:bg-white';

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="mb-2 flex items-center gap-2 border-b border-neutral-300 pb-1 text-[13px] font-bold tracking-wide text-neutral-900">
      <span className="h-3.5 w-1 rounded-sm bg-primary" />
      {children}
    </h2>
  );
}

function DeleteButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-6 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-rose-50 hover:text-rose-500"
    >
      <Trash2 className="size-3.5" />
    </button>
  );
}

/** 右侧预览的可编辑版本：直接在 A4 纸面上修改文字、删除不对的条目 / 要点 */
export function EditableResumePreview({
  data,
  onChange,
}: {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}) {
  const updateBasics = (patch: Partial<Basics>) =>
    onChange({ ...data, basics: { ...data.basics, ...patch } });

  const updateEducation = (id: string, patch: Partial<EducationItem>) =>
    onChange({
      ...data,
      education: data.education.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  const updateExperience = (id: string, patch: Partial<ExperienceItem>) =>
    onChange({
      ...data,
      experiences: data.experiences.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    });
  const updateProject = (id: string, patch: Partial<ProjectItem>) =>
    onChange({
      ...data,
      projects: data.projects.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  const updateCampus = (id: string, patch: Partial<CampusItem>) =>
    onChange({
      ...data,
      campus: data.campus.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });

  return (
    <div
      id="resume-paper"
      className="relative mx-auto flex min-h-[1123px] w-[794px] flex-col gap-5 bg-white px-[48px] py-[40px] text-[12px] text-neutral-800 shadow-[0_12px_40px_rgba(15,23,42,0.16)]"
    >
      <div className="flex items-center justify-between rounded-lg bg-brand-soft px-3 py-2 text-[11px] text-muted-foreground">
        <span>正在直接编辑简历内容：修改文字 / 用右侧垃圾桶删除不需要的内容，左侧表单会同步更新</span>
      </div>

      {/* 基本信息 */}
      <section>
        <SectionTitle>基本信息</SectionTitle>
        <div className="flex items-start gap-2">
          <input
            value={data.basics.name}
            onChange={(event) => updateBasics({ name: event.target.value })}
            placeholder="姓名"
            className={`${inputClass} w-full max-w-[220px] text-[24px] leading-tight font-bold text-neutral-900`}
          />
          <input
            value={data.basics.gender}
            onChange={(event) => updateBasics({ gender: event.target.value })}
            placeholder="性别"
            className={`${inputClass} w-16 shrink-0 text-neutral-500`}
          />
        </div>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5">
          {(
            [
              ['jobTitle', '求职意向'],
              ['availability', '到岗时间'],
              ['expectedCity', '期望城市'],
              ['expectedSalary', '期望薪资'],
              ['phone', '手机'],
              ['email', '邮箱'],
              ['wechat', '微信'],
              ['city', '现居城市'],
              ['github', 'GitHub'],
              ['website', '个人网站'],
            ] as Array<[keyof Basics, string]>
          ).map(([field, placeholder]) => (
            <label key={field} className="flex items-center gap-1 text-neutral-500">
              <span className="w-[52px] shrink-0 text-[10.5px]">{placeholder}</span>
              <input
                value={String(data.basics[field] ?? '')}
                onChange={(event) => updateBasics({ [field]: event.target.value })}
                placeholder={placeholder}
                className={`${inputClass} w-full`}
              />
              {String(data.basics[field] ?? '').trim() ? (
                <button
                  type="button"
                  aria-label={`清空${placeholder}`}
                  title={`清空${placeholder}`}
                  onClick={(event) => {
                    event.preventDefault();
                    updateBasics({ [field]: '' });
                  }}
                  className="flex size-5 shrink-0 items-center justify-center rounded-full text-neutral-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
                >
                  <X className="size-3" />
                </button>
              ) : null}
            </label>
          ))}
        </div>
      </section>

      {/* 自我评价 */}
      <section>
        <div className="flex items-center justify-between">
          <SectionTitle>自我评价</SectionTitle>
          {data.basics.summary ? (
            <DeleteButton label="清空自我评价" onClick={() => updateBasics({ summary: '' })} />
          ) : null}
        </div>
        <textarea
          value={data.basics.summary}
          onChange={(event) => updateBasics({ summary: event.target.value })}
          rows={2}
          placeholder="点击输入自我评价，或点右侧垃圾桶清空…"
          className={textareaClass}
        />
      </section>

      {/* 教育背景 */}
      <section>
        <div className="flex items-center justify-between">
          <SectionTitle>教育背景</SectionTitle>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                education: [
                  ...data.education,
                  {
                    id: `edu_${crypto.randomUUID()}`,
                    school: '',
                    major: '',
                    degree: '本科',
                    startDate: '',
                    endDate: '',
                    detail: '',
                  },
                ],
              })
            }
            className="mb-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-primary hover:bg-brand-soft"
          >
            <Plus className="size-3" />
            添加
          </button>
        </div>
        <div className="space-y-2">
          {data.education.map((item) => (
            <div key={item.id} className="rounded-lg border border-neutral-200 p-2">
              <div className="flex items-center gap-2">
                <input
                  value={item.school}
                  onChange={(event) => updateEducation(item.id, { school: event.target.value })}
                  placeholder="学校"
                  className={`${inputClass} flex-1 font-semibold`}
                />
                <input
                  value={item.major}
                  onChange={(event) => updateEducation(item.id, { major: event.target.value })}
                  placeholder="专业"
                  className={`${inputClass} flex-1`}
                />
                <input
                  value={item.degree}
                  onChange={(event) => updateEducation(item.id, { degree: event.target.value })}
                  placeholder="学历"
                  className={`${inputClass} w-20 shrink-0`}
                />
                <DeleteButton
                  label="删除这条教育经历"
                  onClick={() =>
                    onChange({
                      ...data,
                      education: data.education.filter((row) => row.id !== item.id),
                    })
                  }
                />
              </div>
              <div className="mt-1 flex items-center gap-2">
                <input
                  value={item.startDate}
                  onChange={(event) => updateEducation(item.id, { startDate: event.target.value })}
                  placeholder="开始时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
                <span className="text-neutral-400">-</span>
                <input
                  value={item.endDate}
                  onChange={(event) => updateEducation(item.id, { endDate: event.target.value })}
                  placeholder="结束时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
              </div>
              <textarea
                value={item.detail}
                onChange={(event) => updateEducation(item.id, { detail: event.target.value })}
                rows={1}
                placeholder="主修课程 / GPA / 在校经历…"
                className={`${textareaClass} mt-1`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* 实习 / 工作经历 */}
      <section>
        <SectionTitle>实习 / 工作经历</SectionTitle>
        <div className="space-y-2">
          {data.experiences.map((item) => (
            <div key={item.id} className="rounded-lg border border-neutral-200 p-2">
              <div className="flex items-center gap-2">
                <input
                  value={item.company}
                  onChange={(event) => updateExperience(item.id, { company: event.target.value })}
                  placeholder="公司 / 组织"
                  className={`${inputClass} flex-1 font-semibold`}
                />
                <input
                  value={item.role}
                  onChange={(event) => updateExperience(item.id, { role: event.target.value })}
                  placeholder="职位"
                  className={`${inputClass} flex-1`}
                />
                <DeleteButton
                  label="删除这条实习经历"
                  onClick={() =>
                    onChange({
                      ...data,
                      experiences: data.experiences.filter((row) => row.id !== item.id),
                    })
                  }
                />
              </div>
              <div className="mt-1 flex items-center gap-2">
                <input
                  value={item.startDate}
                  onChange={(event) => updateExperience(item.id, { startDate: event.target.value })}
                  placeholder="开始时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
                <span className="text-neutral-400">-</span>
                <input
                  value={item.endDate}
                  onChange={(event) => updateExperience(item.id, { endDate: event.target.value })}
                  placeholder="结束时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
              </div>
              <div className="mt-1 space-y-1">
                {item.highlights.map((highlight, index) => (
                  <div key={`${item.id}-${index}`} className="flex items-start gap-1">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-neutral-400" />
                    <textarea
                      value={highlight}
                      onChange={(event) =>
                        updateExperience(item.id, {
                          highlights: item.highlights.map((value, i) =>
                            i === index ? event.target.value : value,
                          ),
                        })
                      }
                      rows={1}
                      placeholder="工作要点"
                      className={textareaClass}
                    />
                    <DeleteButton
                      label="删除这条工作要点"
                      onClick={() =>
                        updateExperience(item.id, {
                          highlights: item.highlights.filter((_, i) => i !== index),
                        })
                      }
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateExperience(item.id, { highlights: [...item.highlights, ''] })
                  }
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-primary hover:bg-brand-soft"
                >
                  <Plus className="size-3" />
                  添加要点
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 项目经历 */}
      <section>
        <SectionTitle>项目经历</SectionTitle>
        <div className="space-y-2">
          {data.projects.map((item) => (
            <div key={item.id} className="rounded-lg border border-neutral-200 p-2">
              <div className="flex items-center gap-2">
                <input
                  value={item.name}
                  onChange={(event) => updateProject(item.id, { name: event.target.value })}
                  placeholder="项目名称"
                  className={`${inputClass} flex-1 font-semibold`}
                />
                <input
                  value={item.role}
                  onChange={(event) => updateProject(item.id, { role: event.target.value })}
                  placeholder="担任角色"
                  className={`${inputClass} flex-1`}
                />
                <DeleteButton
                  label="删除这个项目"
                  onClick={() =>
                    onChange({
                      ...data,
                      projects: data.projects.filter((row) => row.id !== item.id),
                    })
                  }
                />
              </div>
              <div className="mt-1 flex items-center gap-2">
                <input
                  value={item.startDate}
                  onChange={(event) => updateProject(item.id, { startDate: event.target.value })}
                  placeholder="开始时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
                <span className="text-neutral-400">-</span>
                <input
                  value={item.endDate}
                  onChange={(event) => updateProject(item.id, { endDate: event.target.value })}
                  placeholder="结束时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
              </div>
              <div className="mt-1 space-y-1">
                {item.highlights.map((highlight, index) => (
                  <div key={`${item.id}-${index}`} className="flex items-start gap-1">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-neutral-400" />
                    <textarea
                      value={highlight}
                      onChange={(event) =>
                        updateProject(item.id, {
                          highlights: item.highlights.map((value, i) =>
                            i === index ? event.target.value : value,
                          ),
                        })
                      }
                      rows={1}
                      placeholder="项目要点"
                      className={textareaClass}
                    />
                    <DeleteButton
                      label="删除这条项目要点"
                      onClick={() =>
                        updateProject(item.id, {
                          highlights: item.highlights.filter((_, i) => i !== index),
                        })
                      }
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => updateProject(item.id, { highlights: [...item.highlights, ''] })}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-primary hover:bg-brand-soft"
                >
                  <Plus className="size-3" />
                  添加要点
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 校园经历 */}
      <section>
        <SectionTitle>校园经历</SectionTitle>
        <div className="space-y-2">
          {data.campus.map((item) => (
            <div key={item.id} className="rounded-lg border border-neutral-200 p-2">
              <div className="flex items-center gap-2">
                <input
                  value={item.organization}
                  onChange={(event) => updateCampus(item.id, { organization: event.target.value })}
                  placeholder="组织 / 社团"
                  className={`${inputClass} flex-1 font-semibold`}
                />
                <input
                  value={item.role}
                  onChange={(event) => updateCampus(item.id, { role: event.target.value })}
                  placeholder="担任角色"
                  className={`${inputClass} flex-1`}
                />
                <DeleteButton
                  label="删除这条校园经历"
                  onClick={() =>
                    onChange({
                      ...data,
                      campus: data.campus.filter((row) => row.id !== item.id),
                    })
                  }
                />
              </div>
              <div className="mt-1 flex items-center gap-2">
                <input
                  value={item.startDate}
                  onChange={(event) => updateCampus(item.id, { startDate: event.target.value })}
                  placeholder="开始时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
                <span className="text-neutral-400">-</span>
                <input
                  value={item.endDate}
                  onChange={(event) => updateCampus(item.id, { endDate: event.target.value })}
                  placeholder="结束时间"
                  className={`${inputClass} w-28 shrink-0 text-neutral-500`}
                />
              </div>
              <div className="mt-1 space-y-1">
                {item.highlights.map((highlight, index) => (
                  <div key={`${item.id}-${index}`} className="flex items-start gap-1">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-neutral-400" />
                    <textarea
                      value={highlight}
                      onChange={(event) =>
                        updateCampus(item.id, {
                          highlights: item.highlights.map((value, i) =>
                            i === index ? event.target.value : value,
                          ),
                        })
                      }
                      rows={1}
                      placeholder="经历要点"
                      className={textareaClass}
                    />
                    <DeleteButton
                      label="删除这条校园经历要点"
                      onClick={() =>
                        updateCampus(item.id, {
                          highlights: item.highlights.filter((_, i) => i !== index),
                        })
                      }
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => updateCampus(item.id, { highlights: [...item.highlights, ''] })}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-primary hover:bg-brand-soft"
                >
                  <Plus className="size-3" />
                  添加要点
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 荣誉奖项 / 证书 */}
      <section>
        <SectionTitle>荣誉奖项 / 证书</SectionTitle>
        <div className="space-y-1">
          {data.awards.map((award, index) => (
            // key 不能依赖输入内容，否则每次输入都会重新挂载输入框导致丢失焦点
            <div key={index} className="flex items-center gap-1">
              <input
                value={award}
                onChange={(event) =>
                  onChange({
                    ...data,
                    awards: data.awards.map((value, i) =>
                      i === index ? event.target.value : value,
                    ),
                  })
                }
                placeholder="荣誉奖项 / 证书"
                className={`${inputClass} flex-1`}
              />
              <DeleteButton
                label="删除这条荣誉奖项"
                onClick={() =>
                  onChange({ ...data, awards: data.awards.filter((_, i) => i !== index) })
                }
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...data, awards: [...data.awards, ''] })}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-primary hover:bg-brand-soft"
          >
            <Plus className="size-3" />
            添加荣誉 / 证书
          </button>
        </div>
      </section>

      {/* 技能标签 */}
      <section>
        <SectionTitle>技能证书</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {data.skills.map((skill, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-0.5 rounded-full border border-neutral-200 bg-neutral-50 pl-2"
            >
              <input
                value={skill}
                onChange={(event) =>
                  onChange({
                    ...data,
                    skills: data.skills.map((value, i) =>
                      i === index ? event.target.value : value,
                    ),
                  })
                }
                placeholder="技能"
                className="field-sizing-content min-w-[42px] max-w-[260px] bg-transparent py-0.5 text-[11px] outline-none"
              />
              <DeleteButton
                label="删除这个技能标签"
                onClick={() =>
                  onChange({ ...data, skills: data.skills.filter((_, i) => i !== index) })
                }
              />
            </span>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...data, skills: [...data.skills, ''] })}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-primary hover:bg-brand-soft"
          >
            <Plus className="size-3" />
            添加技能
          </button>
        </div>
      </section>
    </div>
  );
}
