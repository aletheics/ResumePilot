import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent, withAlpha } from './shared';

function BulletList({ items }: { items: string[] }) {
  const list = items.filter((item) => item.trim());
  if (list.length === 0) return null;
  return (
    <ul className="mt-1 space-y-0.5">
      {list.map((item, index) => (
        <li
          key={`${index}-${item.slice(0, 8)}`}
          className="relative pl-3 text-[12px] leading-[1.65] text-neutral-800 before:absolute before:top-[9px] before:left-0 before:h-1 before:w-1 before:bg-neutral-900"
        >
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
        className="mb-2 flex items-center gap-1.5 border-b-2 pb-1 text-[13px] font-bold tracking-[0.06em] text-neutral-900"
        style={{ borderBottomColor: accent }}
      >
        <span
          className="inline-block size-1.5"
          style={{ backgroundColor: accent }}
          aria-hidden="true"
        />
        {title}
      </h2>
      {children}
    </section>
  );
}

export function MonoTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  return (
    <div
      className="flex min-h-[1123px] flex-1 flex-col border-t-[6px] px-[50px] py-[40px]"
      style={{ borderTopColor: accent, backgroundColor: withAlpha(accent, '05') }}
    >
      {has.empty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <header className="flex items-end justify-between gap-6 border-b border-neutral-900 pb-3">
        <div>
          <h1 className="text-[26px] leading-tight font-bold text-neutral-900">
            {basics.name || '你的姓名'}
          </h1>
          {intents.length > 0 ? (
            <p className="mt-1 flex flex-wrap gap-x-3 text-[11.5px] font-medium text-neutral-700">
              {intents.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </p>
          ) : null}
        </div>
        <div className="flex items-end gap-4">
          <div className="pb-0.5 text-right text-[11px] leading-[1.65] text-neutral-600">
            {basics.gender ? <p>{basics.gender}</p> : null}
            {contacts.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
          {basics.photo ? (
            <img
              src={basics.photo}
              alt="个人照片"
              className="h-[100px] w-[75px] shrink-0 border border-neutral-900 object-cover grayscale"
            />
          ) : null}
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
                      <span className="ml-2 font-normal text-neutral-700">{item.major}</span>
                    ) : null}
                    {item.degree ? (
                      <span className="ml-2 font-normal text-neutral-600">{item.degree}</span>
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
              <li key={award} className="relative pl-3 text-[12px] leading-[1.6] text-neutral-800 before:absolute before:top-[9px] before:left-0 before:h-1 before:w-1 before:bg-neutral-900">
                {award}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {has.skills ? (
        <Section title="专业技能">
          <p className="text-[12px] leading-[1.7] text-neutral-800">{data.skills.join('　/　')}</p>
        </Section>
      ) : null}

      {basics.summary ? (
        <Section title="自我评价">
          <p className="text-[12.5px] leading-[1.7] text-neutral-800">{basics.summary}</p>
        </Section>
      ) : null}
    </div>
  );
}
