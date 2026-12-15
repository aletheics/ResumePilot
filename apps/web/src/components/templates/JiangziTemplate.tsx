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
          className="relative pl-3.5 text-[11.5px] leading-[1.65] text-neutral-700"
        >
          <span
            className="absolute top-[8px] left-0 h-1 w-1 rounded-full"
            style={{ backgroundColor: accent }}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function MainSection({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-5">
      <h2
        className="mb-2 border-b pb-1 font-serif text-[15px] font-semibold tracking-[0.02em]"
        style={{ color: accent, borderColor: accent }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function SideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 first:mt-0">
      <h2 className="mb-2 border-b border-white/45 pb-1 font-serif text-[14px] font-semibold text-white">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** 绛紫侧栏：参考 Reactive Resume chikorita 的「左上照片 + 右侧色块侧栏」，改为中文实习简历结构 */
export function JiangziTemplate({ data }: { data: ResumeData }) {
  const accent = useResumeAccent();
  const { basics } = data;
  const contacts = contactList(data);
  const intents = intentList(data);
  const has = hasContent(data);

  return (
    <div className="flex min-h-[1123px] flex-1">
      {has.empty ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-sm text-neutral-300">在左侧填写内容，简历会实时出现在这里</p>
        </div>
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col px-8 py-10">
        <header className="flex items-start gap-4">
          {basics.photo ? (
            <img
              src={basics.photo}
              alt="个人照片"
              className="h-[112px] w-[84px] shrink-0 rounded-lg border border-neutral-200 object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-[27px] leading-tight font-bold tracking-[0.01em] text-neutral-900">
              {basics.name || '你的姓名'}
            </h1>
            {basics.jobTitle ? (
              <p className="mt-1 text-[12.5px] font-medium text-neutral-700">{basics.jobTitle}</p>
            ) : null}
            {intents.length > 0 ? (
              <p className="mt-1 flex flex-wrap gap-x-3 text-[11px]" style={{ color: accent }}>
                {intents.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            ) : null}
            {contacts.length > 0 ? (
              <div className="mt-2 space-y-0.5 text-[11px] leading-[1.55] text-neutral-600">
                {contacts.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            ) : null}
          </div>
        </header>

        {basics.summary ? (
          <MainSection title="个人简介" accent={accent}>
            <p className="text-[11.5px] leading-[1.7] text-neutral-700">{basics.summary}</p>
          </MainSection>
        ) : null}

        {has.experience ? (
          <MainSection title="实习 / 工作经历" accent={accent}>
            <div className="space-y-3">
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
          </MainSection>
        ) : null}

        {has.projects ? (
          <MainSection title="项目经历" accent={accent}>
            <div className="space-y-3">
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
          </MainSection>
        ) : null}

        {has.campus ? (
          <MainSection title="校园经历" accent={accent}>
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
          </MainSection>
        ) : null}
      </main>

      <aside
        className="flex w-[31%] shrink-0 flex-col px-6 py-10 text-white"
        style={{ backgroundColor: accent }}
      >
        {has.education ? (
          <SideSection title="教育背景">
            <div className="space-y-3">
              {data.education.map((item) => (
                <div key={item.id}>
                  <p className="text-[11.5px] font-semibold text-white">
                    {item.school || '学校名称'}
                  </p>
                  <p className="text-[10.5px] leading-snug text-white/85">
                    {[item.major, item.degree].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-[10px] text-white/65">
                    {formatRange(item.startDate, item.endDate)}
                  </p>
                  {item.detail ? (
                    <p className="mt-1 text-[10.5px] leading-[1.55] text-white/80">{item.detail}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </SideSection>
        ) : null}

        {has.skills ? (
          <SideSection title="技能证书">
            <div className="flex flex-wrap gap-1">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded border border-white/25 px-1.5 py-0.5 text-[10.5px] text-white/95"
                >
                  {skill}
                </span>
              ))}
            </div>
          </SideSection>
        ) : null}

        {has.awards ? (
          <SideSection title="荣誉奖项">
            <ul className="space-y-1">
              {data.awards.map((award) => (
                <li key={award} className="text-[10.5px] leading-[1.55] text-white/90">
                  · {award}
                </li>
              ))}
            </ul>
          </SideSection>
        ) : null}
      </aside>
    </div>
  );
}
