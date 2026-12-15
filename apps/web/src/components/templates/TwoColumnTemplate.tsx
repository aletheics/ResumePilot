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
          className="relative pl-3 text-[12px] leading-[1.6] text-neutral-700 before:absolute before:top-[8px] before:left-0 before:h-1 before:w-1 before:rounded-full before:bg-neutral-400"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function SideHeading({ children }: { children: string }) {
  const accent = useResumeAccent();
  return (
    <h2
      className="mb-2 border-b pb-1 text-[10.5px] font-bold tracking-[0.12em] uppercase"
      style={{ borderColor: withAlpha(accent, '55'), color: accent }}
    >
      {children}
    </h2>
  );
}

function MainHeading({ children }: { children: string }) {
  const accent = useResumeAccent();
  return (
    <h2 className="mb-2 flex items-center gap-2 text-[12.5px] font-bold tracking-wide text-neutral-900">
      <span className="h-0.5 w-4" style={{ backgroundColor: accent }} />
      {children}
    </h2>
  );
}

export function TwoColumnTemplate({ data }: { data: ResumeData }) {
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

      <aside
        className="flex w-[31%] shrink-0 flex-col gap-5 border-r border-neutral-200 px-6 py-9"
        style={{ backgroundColor: withAlpha(accent, '0F') }}
      >
        <div>
          {basics.photo ? (
            <img
              src={basics.photo}
              alt="个人照片"
              className="mb-3 h-[116px] w-[87px] rounded-lg border border-neutral-200 object-cover"
            />
          ) : null}
          <h1 className="text-[21px] leading-tight font-bold text-neutral-900">
            {basics.name || '你的姓名'}
          </h1>
          {basics.gender ? (
            <p className="mt-0.5 text-[11px] text-neutral-500">{basics.gender}</p>
          ) : null}
        </div>

        {intents.length > 0 ? (
          <div>
            <SideHeading>求职意向</SideHeading>
            <div className="space-y-0.5 text-[11px] leading-[1.6] text-neutral-700">
              {intents.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </div>
        ) : null}

        {contacts.length > 0 ? (
          <div>
            <SideHeading>联系方式</SideHeading>
            <div className="space-y-0.5 text-[11px] leading-[1.5] break-all text-neutral-600">
              {contacts.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </div>
        ) : null}

        {has.education ? (
          <div>
            <SideHeading>教育背景</SideHeading>
            <div className="space-y-2.5">
              {data.education.map((item) => (
                <div key={item.id}>
                  <p className="text-[11.5px] font-semibold text-neutral-900">
                    {item.school || '学校名称'}
                  </p>
                  <p className="text-[10.5px] leading-snug text-neutral-600">
                    {[item.major, item.degree].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-[10px] text-neutral-400">
                    {formatRange(item.startDate, item.endDate)}
                  </p>
                  {item.detail ? (
                    <p className="mt-0.5 text-[10.5px] leading-[1.5] text-neutral-600">
                      {item.detail}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {has.skills ? (
          <div>
            <SideHeading>专业技能</SideHeading>
            <div className="flex flex-wrap gap-1">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded border border-neutral-300 bg-white px-1.5 py-0.5 text-[10.5px] text-neutral-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {has.awards ? (
          <div>
            <SideHeading>荣誉奖项 / 证书</SideHeading>
            <ul className="space-y-1">
              {data.awards.map((award) => (
                <li key={award} className="text-[10.5px] leading-[1.55] text-neutral-600">
                  {award}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-5 px-7 py-9">
        {has.experience ? (
          <section>
            <MainHeading>实习 / 工作经历</MainHeading>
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
                    <span className="shrink-0 text-[10.5px] text-neutral-400">
                      {formatRange(item.startDate, item.endDate)}
                    </span>
                  </div>
                  <BulletList items={item.highlights} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {has.projects ? (
          <section>
            <MainHeading>项目经历</MainHeading>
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
                    <span className="shrink-0 text-[10.5px] text-neutral-400">
                      {formatRange(item.startDate, item.endDate)}
                    </span>
                  </div>
                  <BulletList items={item.highlights} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {has.campus ? (
          <section>
            <MainHeading>校园经历</MainHeading>
            <div className="space-y-3">
              {data.campus.map((item) => (
                <div key={item.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[12px] font-semibold text-neutral-900">
                      {item.organization || '组织名称'}
                      {item.role ? (
                        <span className="ml-2 font-normal text-neutral-600">{item.role}</span>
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
          </section>
        ) : null}

        {basics.summary ? (
          <section>
            <MainHeading>自我评价</MainHeading>
            <p className="text-[12px] leading-[1.65] text-neutral-700">{basics.summary}</p>
          </section>
        ) : null}
      </main>
    </div>
  );
}
