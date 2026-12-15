import type { ReactNode } from 'react';
import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent } from './shared';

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
            className="absolute top-[8px] left-0 h-1.5 w-1.5 rounded-full"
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
      <h2 className="mb-2 flex items-center gap-2 text-[13px] font-bold tracking-[0.04em]" style={{ color: accent }}>
        <span className="inline-block h-2 w-2 rotate-45" style={{ backgroundColor: accent }} />
        {title}
        <span className="h-px flex-1" style={{ backgroundColor: `${accent}55` }} />
      </h2>
      {children}
    </section>
  );
}

/** 青蓝清新：参考「简历模板(2).docx」的青蓝标题 + 色块信息栏 */
export function QinglanTemplate({ data }: { data: ResumeData }) {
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

      <header className="rounded-2xl px-5 py-4" style={{ backgroundColor: `${accent}12` }}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] leading-tight font-bold" style={{ color: accent }}>
              {basics.name || '你的姓名'}
            </h1>
            {intents.length > 0 ? (
              <p className="mt-1 flex flex-wrap gap-x-3 text-[11.5px] font-medium" style={{ color: accent }}>
                {intents.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            {basics.gender ? (
              <span className="text-[11px] text-neutral-500">{basics.gender}</span>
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
        {contacts.length > 0 ? (
          <p className="mt-2 text-[11px] leading-[1.7] text-neutral-600">
            {contacts.join('   ｜   ')}
          </p>
        ) : null}
      </header>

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
                      <span className="ml-2 font-normal text-neutral-500">{item.degree}</span>
                    ) : null}
                  </p>
                  <span className="shrink-0 text-[10.5px] text-neutral-500">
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
        <Section title="工作 / 实习经历" accent={accent}>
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
                  <span className="shrink-0 text-[10.5px] text-neutral-500">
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
                  <span className="shrink-0 text-[10.5px] text-neutral-500">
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
                  <span className="shrink-0 text-[10.5px] text-neutral-500">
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
        <Section title="证书奖励" accent={accent}>
          {has.awards ? (
            <ul className="mb-2 space-y-0.5">
              {data.awards.map((award) => (
                <li key={award} className="relative pl-3.5 text-[11.5px] leading-[1.65] text-neutral-700">
                  <span
                    className="absolute top-[8px] left-0 h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                  {award}
                </li>
              ))}
            </ul>
          ) : null}
          {has.skills ? (
            <div className="flex flex-wrap gap-1.5">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full px-2 py-0.5 text-[11px]"
                  style={{ backgroundColor: `${accent}14`, color: accent }}
                >
                  {skill}
                </span>
              ))}
            </div>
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
