import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent } from './shared';

function BulletList({ items }: { items: string[] }) {
  const list = items.filter((item) => item.trim());
  if (list.length === 0) return null;
  return (
    <ul className="mt-0.5 space-y-0.5">
      {list.map((item, index) => (
        <li key={`${index}-${item.slice(0, 8)}`} className="relative pl-3 text-[11.5px] leading-[1.65] text-neutral-700 before:absolute before:top-[8px] before:left-0 before:text-[10px] before:text-neutral-400 before:content-['–']">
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
        className="mb-1.5 border-b border-neutral-800 pb-1 font-serif text-[13px] font-bold tracking-[0.08em] text-neutral-900"
        style={{ borderBottomColor: accent }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

export function AcademicTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  return (
    <div className="flex min-h-[1123px] flex-1 flex-col px-[54px] py-[44px] font-serif">
      {has.empty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <header className="relative text-center">
        {basics.photo ? (
          <img
            src={basics.photo}
            alt="个人照片"
            className="absolute top-0 right-0 h-[96px] w-[72px] rounded-sm border border-neutral-200 object-cover"
          />
        ) : null}
        <h1 className="text-[26px] leading-tight font-bold tracking-[0.06em] text-neutral-900">
          {basics.name || '你的姓名'}
          {basics.gender ? (
            <span className="ml-2 text-[12px] font-normal tracking-normal text-neutral-500">
              {basics.gender}
            </span>
          ) : null}
        </h1>
        {intents.length > 0 ? (
          <p className="mt-1 flex flex-wrap justify-center gap-x-3 text-[11.5px]" style={{ color: accent }}>
            {intents.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
        ) : null}
        {contacts.length > 0 ? (
          <p className="mt-1.5 text-[11px] text-neutral-500">{contacts.join('  ｜  ')}</p>
        ) : null}
      </header>

      {basics.summary ? (
        <Section title="自我评价">
          <p className="text-[11.5px] leading-[1.7] text-neutral-700">{basics.summary}</p>
        </Section>
      ) : null}

      {has.education ? (
        <Section title="教育背景">
          <div className="space-y-1.5">
            {data.education.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] font-semibold text-neutral-900">
                    {item.school || '学校名称'}
                    {item.major ? (
                      <span className="ml-2 font-normal text-neutral-700">{item.major}</span>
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
                  <p className="mt-0.5 text-[11.5px] leading-[1.65] text-neutral-700">
                    {item.detail}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.projects ? (
        <Section title="科研 / 项目经历">
          <div className="space-y-2">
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
                <BulletList items={item.highlights} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.experience ? (
        <Section title="实习 / 工作经历">
          <div className="space-y-2">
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
                <BulletList items={item.highlights} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.campus ? (
        <Section title="校园经历">
          <div className="space-y-1.5">
            {data.campus.map((item) => (
              <div key={item.id}>
                <p className="text-[12px] font-semibold text-neutral-900">
                  {item.organization || '组织名称'}
                  {item.role ? (
                    <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
                  ) : null}
                  <span className="ml-2 text-[11px] font-normal text-neutral-500">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </p>
                <BulletList items={item.highlights} />
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {has.awards ? (
        <Section title="荣誉奖项 / 证书">
          <ul className="space-y-0.5">
            {data.awards.map((award) => (
              <li key={award} className="relative pl-3 text-[11.5px] leading-[1.6] text-neutral-700 before:absolute before:top-[8px] before:left-0 before:text-[10px] before:text-neutral-400 before:content-['–']">
                {award}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {has.skills ? (
        <Section title="专业技能">
          <p className="text-[11.5px] leading-[1.65] text-neutral-700">{data.skills.join('  ·  ')}</p>
        </Section>
      ) : null}
    </div>
  );
}
