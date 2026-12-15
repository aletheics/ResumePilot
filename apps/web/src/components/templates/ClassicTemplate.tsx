import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent } from './shared';

function BulletList({ items }: { items: string[] }) {
  const accent = useResumeAccent();
  const list = items.filter((item) => item.trim());
  if (list.length === 0) return null;
  return (
    <ul className="mt-1 space-y-1">
      {list.map((item, index) => (
        <li
          key={`${index}-${item.slice(0, 8)}`}
          className="relative pl-3.5 text-[12.5px] leading-[1.65] text-neutral-700"
        >
          <span
            className="absolute top-[9px] left-0 h-1 w-1 rounded-full"
            style={{ backgroundColor: accent }}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const accent = useResumeAccent();
  return (
    <section className="mt-5">
      <h2 className="mb-2 flex items-center gap-2 text-[13px] font-bold tracking-wide text-neutral-900">
        <span className="h-3.5 w-1 rounded-sm" style={{ backgroundColor: accent }} />
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ClassicTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  return (
    <div className="flex min-h-[1123px] flex-1 flex-col px-[52px] py-[44px]">
      {has.empty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <header className="border-b-2 pb-3" style={{ borderColor: accent }}>
        <div className="flex items-start justify-between gap-6">
          <div>
            <h1 className="text-[26px] leading-tight font-bold text-neutral-900">
              {basics.name || '你的姓名'}
              {basics.gender ? (
                <span className="ml-2 text-[12px] font-normal text-neutral-500">{basics.gender}</span>
              ) : null}
            </h1>
            {intents.length > 0 ? (
              <p className="mt-1 flex flex-wrap gap-x-3 text-[12px] font-medium" style={{ color: accent }}>
                {intents.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            ) : null}
          </div>
          <div className="flex items-start gap-4">
            {contacts.length > 0 ? (
              <div className="max-w-[240px] pt-1 text-right text-[11.5px] leading-[1.7] text-neutral-500">
                {contacts.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            ) : null}
            {basics.photo ? (
              <img
                src={basics.photo}
                alt="个人照片"
                className="h-[100px] w-[75px] shrink-0 rounded-md border border-neutral-200 object-cover"
              />
            ) : null}
          </div>
        </div>
      </header>

      {has.education ? (
        <Section title="教育背景">
          <div className="space-y-2.5">
            {data.education.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12.5px] font-semibold text-neutral-900">
                    {item.school || '学校名称'}
                    {item.major ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.major}</span>
                    ) : null}
                    {item.degree ? (
                      <span className="ml-2 font-normal text-neutral-500">{item.degree}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                {item.detail ? (
                  <p className="mt-0.5 text-[12px] leading-[1.65] text-neutral-700">{item.detail}</p>
                ) : null}
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.experience ? (
        <Section title="实习 / 工作经历">
          <div className="space-y-3">
            {data.experiences.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12.5px] font-semibold text-neutral-900">
                    {item.company || '公司名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <BulletList items={item.highlights} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.projects ? (
        <Section title="项目经历">
          <div className="space-y-3">
            {data.projects.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12.5px] font-semibold text-neutral-900">
                    {item.name || '项目名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <BulletList items={item.highlights} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.campus ? (
        <Section title="校园经历">
          <div className="space-y-3">
            {data.campus.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12.5px] font-semibold text-neutral-900">
                    {item.organization || '组织名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[11px] text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <BulletList items={item.highlights} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.awards ? (
        <Section title="荣誉奖项 / 证书">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
            {data.awards.map((award) => (
              <li
                key={award}
                className="relative pl-3.5 text-[12px] leading-[1.65] text-neutral-700"
              >
                <span
                  className="absolute top-[9px] left-0 h-1 w-1 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                {award}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {has.skills ? (
        <Section title="专业技能">
          <div className="flex flex-wrap gap-1.5">
            {data.skills.map((skill) => (
              <span
                key={skill}
                className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11.5px] text-neutral-700"
              >
                {skill}
              </span>
            ))}
          </div>
        </Section>
      ) : null}

      {basics.summary ? (
        <Section title="自我评价">
          <p className="text-[12.5px] leading-[1.7] text-neutral-700">{basics.summary}</p>
        </Section>
      ) : null}
    </div>
  );
}
