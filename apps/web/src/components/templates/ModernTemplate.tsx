import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent, withAlpha } from './shared';

function BulletList({ items }: { items: string[] }) {
  const list = items.filter((item) => item.trim());
  if (list.length === 0) return null;
  return (
    <ul className="mt-1 space-y-1">
      {list.map((item, index) => (
        <li
          key={`${index}-${item.slice(0, 8)}`}
          className="relative pl-3 text-[11.5px] leading-[1.7] text-neutral-600 before:absolute before:top-[9px] before:left-0 before:h-px before:w-1.5 before:bg-neutral-400"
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
    <section className="mt-6 border-t pt-3" style={{ borderColor: withAlpha(accent, '33') }}>
      <h2
        className="mb-2.5 text-[10.5px] font-semibold tracking-[0.18em] uppercase"
        style={{ color: accent }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ModernTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  return (
    <div className="flex min-h-[1123px] flex-1 flex-col px-[56px] py-[52px]">
      {has.empty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <header className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-[30px] leading-none font-light tracking-tight text-neutral-900">
            {basics.name || '你的姓名'}
            {basics.gender ? (
              <span className="ml-2 text-[12px] font-normal text-neutral-500">{basics.gender}</span>
            ) : null}
          </h1>
          {intents.length > 0 ? (
            <p className="mt-2 flex flex-wrap gap-x-3 text-[11.5px] tracking-wide" style={{ color: accent }}>
              {intents.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </p>
          ) : null}
          {contacts.length > 0 ? (
            <p className="mt-3 text-[11px] leading-relaxed text-neutral-400">
              {contacts.join('  ·  ')}
            </p>
          ) : null}
        </div>
        {basics.photo ? (
          <img
            src={basics.photo}
            alt="个人照片"
            className="h-[112px] w-[84px] shrink-0 rounded-md border border-neutral-200 object-cover"
          />
        ) : null}
      </header>

      {has.education ? (
        <Section title="教育背景">
          <div className="space-y-2.5">
            {data.education.map((item) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] font-medium text-neutral-900">
                    {item.school || '学校名称'}
                    {item.major ? (
                      <span className="ml-2 font-normal text-neutral-500">{item.major}</span>
                    ) : null}
                    {item.degree ? (
                      <span className="ml-2 font-normal text-neutral-400">{item.degree}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[10.5px] text-neutral-400">
                    {formatRange(item.startDate, item.endDate)}
                  </span>
                </div>
                {item.detail ? (
                  <p className="mt-0.5 text-[11.5px] leading-[1.65] text-neutral-600">
                    {item.detail}
                  </p>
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
                  <p className="text-[12px] font-medium text-neutral-900">
                    {item.company || '公司名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-500">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[10.5px] text-neutral-400">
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
                  <p className="text-[12px] font-medium text-neutral-900">
                    {item.name || '项目名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-500">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[10.5px] text-neutral-400">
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
                  <p className="text-[12px] font-medium text-neutral-900">
                    {item.organization || '组织名称'}
                    {item.role ? (
                      <span className="ml-2 font-normal text-neutral-500">{item.role}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[10.5px] text-neutral-400">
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
          <p className="text-[11.5px] leading-relaxed text-neutral-600">{data.awards.join('  ·  ')}</p>
        </Section>
      ) : null}

      {has.skills ? (
        <Section title="专业技能">
          <p className="text-[11.5px] leading-relaxed text-neutral-600">{data.skills.join(' / ')}</p>
        </Section>
      ) : null}

      {basics.summary ? (
        <Section title="自我评价">
          <p className="text-[11.5px] leading-[1.75] text-neutral-600">{basics.summary}</p>
        </Section>
      ) : null}
    </div>
  );
}
