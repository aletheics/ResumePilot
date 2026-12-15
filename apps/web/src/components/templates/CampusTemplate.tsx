import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent, withAlpha } from './shared';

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
    <section className="mt-4">
      <h2
        className="mb-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-bold tracking-wide"
        style={{ backgroundColor: withAlpha(accent, '1A'), color: accent }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CampusTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  return (
    <div className="flex min-h-[1123px] flex-1 flex-col px-[44px] py-[38px]">
      {has.empty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <header className="rounded-2xl px-5 py-4" style={{ backgroundColor: withAlpha(accent, '14') }}>
        <div className="flex items-start justify-between gap-5">
          <div>
            <h1 className="text-[24px] leading-tight font-bold text-neutral-900">
              {basics.name || '你的姓名'}
              {basics.gender ? (
                <span className="ml-2 text-[12px] font-normal text-neutral-500">{basics.gender}</span>
              ) : null}
            </h1>
            {intents.length > 0 ? (
              <p className="mt-1.5 flex flex-wrap gap-x-3 text-[11.5px] font-medium text-neutral-700">
                {intents.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            ) : null}
          </div>
          <div className="flex items-start gap-4">
            {contacts.length > 0 ? (
              <div className="max-w-[210px] text-right text-[11px] leading-[1.65] text-neutral-600">
                {contacts.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            ) : null}
            {basics.photo ? (
              <img
                src={basics.photo}
                alt="个人照片"
                className="h-[92px] w-[69px] shrink-0 rounded-md border border-white/70 object-cover"
              />
            ) : null}
          </div>
        </div>
      </header>

      {has.education ? (
        <Section title="教育背景">
          <div className="space-y-2">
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
                  <p className="mt-0.5 text-[12px] leading-[1.6] text-neutral-700">{item.detail}</p>
                ) : null}
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.experience ? (
        <Section title="实习 / 工作经历">
          <div className="space-y-2.5">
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
          <div className="space-y-2.5">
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
          <div className="space-y-2.5">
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
              <li key={award} className="relative pl-3.5 text-[12px] leading-[1.6] text-neutral-700">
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
                className="rounded-full px-2 py-0.5 text-[11.5px]"
                style={{ backgroundColor: withAlpha(accent, '12'), color: accent }}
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
