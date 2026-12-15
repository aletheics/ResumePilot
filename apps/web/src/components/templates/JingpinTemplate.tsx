import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent } from './shared';

const GOLD = '#C19F67';

function BulletList({ items, accent }: { items: string[]; accent: string }) {
  const list = items.filter((item) => item.trim());
  if (list.length === 0) return null;
  return (
    <ul className="mt-1 space-y-1">
      {list.map((item, index) => (
        <li
          key={`${index}-${item.slice(0, 8)}`}
          className="relative pl-3.5 text-[12px] leading-[1.65] text-neutral-700"
        >
          <span
            className="absolute top-[8px] left-0 h-1.5 w-1.5 rotate-45"
            style={{ backgroundColor: accent }}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Section({ title, accent, children }: { title: string; accent: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h2
        className="mb-2.5 flex items-center gap-2 rounded-[3px] px-3 py-1 text-[12.5px] font-bold tracking-[0.08em] text-white"
        style={{ backgroundColor: accent }}
      >
        <span className="h-2.5 w-0.5 rounded-sm" style={{ backgroundColor: GOLD }} />
        {title}
      </h2>
      {children}
    </section>
  );
}

/** 精品蓝灰：参考「个人简历模板-【精品】.docx」的色块栏目标题 + 金色点缀 */
export function JingpinTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  const rawInfoItems: Array<[string, string]> = [
    ['姓名', basics.name],
    ['性别', basics.gender],
    ['求职意向', basics.jobTitle],
    ['手机', basics.phone],
    ['邮箱', basics.email],
    ['微信', basics.wechat],
    ['现居城市', basics.city],
    ['期望城市', basics.expectedCity],
    ['期望薪资', basics.expectedSalary],
    ['到岗时间', basics.availability],
    ['GitHub', basics.github],
    ['个人网站', basics.website],
  ];
  const infoItems = rawInfoItems.filter(([, value]) => Boolean(value && value.trim()));

  return (
    <div className="flex min-h-[1123px] flex-1 flex-col px-[46px] py-[38px]">
      {has.empty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <header className="border-b-2 pb-3" style={{ borderColor: accent }}>
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-[11px] tracking-[0.32em] text-neutral-400 uppercase">Resume</p>
            <h1 className="mt-1 text-[28px] leading-tight font-bold tracking-[0.04em] text-neutral-900">
              {basics.name || '你的姓名'}
            </h1>
            {intents.length > 0 ? (
              <p className="mt-1.5 flex flex-wrap gap-x-3 text-[12px] font-medium" style={{ color: accent }}>
                {intents.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            ) : null}
          </div>
          <div className="flex items-end gap-4">
            {contacts.length > 0 ? (
              <div className="max-w-[220px] pb-1 text-right text-[11px] leading-[1.7] text-neutral-600">
                {contacts.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            ) : null}
            {basics.photo ? (
              <img
                src={basics.photo}
                alt="个人照片"
                className="h-[100px] w-[75px] shrink-0 rounded-sm border border-neutral-200 object-cover"
              />
            ) : null}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="h-[3px] w-16 rounded-full" style={{ backgroundColor: GOLD }} />
          <span className="text-[11px] tracking-[0.12em] text-neutral-400">细心从每一个小细节开始</span>
        </div>
      </header>

      {infoItems.length > 0 ? (
        <Section title="基本信息" accent={accent}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            {infoItems.map(([label, value]) => (
              <p key={label} className="text-[12px] leading-[1.7] text-neutral-700">
                <span className="inline-block w-[64px] font-medium text-neutral-500">{label}：</span>
                {value}
              </p>
            ))}
          </div>
        </Section>
      ) : null}

      {has.education ? (
        <Section title="教育背景" accent={accent}>
          <div className="space-y-2">
            {data.education.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] font-semibold text-neutral-900">
                    {item.school || '学校名称'}
                    {item.major ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.major}</span>
                    ) : null}
                    {item.degree ? (
                      <span className="ml-2 font-normal text-neutral-500">（{item.degree}）</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                {item.detail ? (
                  <p className="mt-0.5 text-[11.5px] leading-[1.65] text-neutral-700">{item.detail}</p>
                ) : null}
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.experience ? (
        <Section title="实习 / 工作经历" accent={accent}>
          <div className="space-y-2.5">
            {data.experiences.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] font-semibold text-neutral-900">
                    {item.company || '公司名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <BulletList items={item.highlights} accent={accent} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.projects ? (
        <Section title="项目经历" accent={accent}>
          <div className="space-y-2.5">
            {data.projects.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] font-semibold text-neutral-900">
                    {item.name || '项目名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <BulletList items={item.highlights} accent={accent} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.campus ? (
        <Section title="校园经历" accent={accent}>
          <div className="space-y-2.5">
            {data.campus.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] font-semibold text-neutral-900">
                    {item.organization || '组织名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <BulletList items={item.highlights} accent={accent} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.awards || has.skills ? (
        <Section title="技能证书" accent={accent}>
          {has.skills ? (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-sm border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
          {has.awards ? (
            <ul className="space-y-0.5">
              {data.awards.map((award) => (
                <li key={award} className="relative pl-3.5 text-[11.5px] leading-[1.65] text-neutral-700">
                  <span
                    className="absolute top-[8px] left-0 h-1.5 w-1.5 rotate-45"
                    style={{ backgroundColor: accent }}
                  />
                  {award}
                </li>
              ))}
            </ul>
          ) : null}
        </Section>
      ) : null}

      {basics.summary ? (
        <Section title="自我评价" accent={accent}>
          <p className="text-[12px] leading-[1.7] text-neutral-700">{basics.summary}</p>
        </Section>
      ) : null}
    </div>
  );
}
