import type { ResumeData } from '../../types/resume';
import { contactList, formatRange, hasContent, intentList, useResumeAccent } from './shared';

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

function SideHeading({ title }: { title: string }) {
  return (
    <h2 className="mb-2 border-b border-white/30 pb-1 text-[11px] font-bold tracking-[0.14em] text-white uppercase">
      {title}
    </h2>
  );
}

function MainHeading({ title, accent }: { title: string; accent: string }) {
  return (
    <h2
      className="mb-2.5 flex items-center gap-2 border-b-2 pb-1 text-[13px] font-bold tracking-[0.06em] text-neutral-900"
      style={{ borderColor: accent }}
    >
      <span className="h-3 w-1 rounded-sm" style={{ backgroundColor: accent }} />
      {title}
    </h2>
  );
}

/** 深蓝商务：参考「简历模板.docx」的深蓝侧栏 + 白底主栏布局 */
export function ShenlanTemplate({ data }: { data: ResumeData }) {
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
        className="flex w-[31%] shrink-0 flex-col gap-5 px-6 py-9 text-white"
        style={{ backgroundColor: accent }}
      >
        <div>
          {basics.photo ? (
            <img
              src={basics.photo}
              alt="个人照片"
              className="mb-3 h-[116px] w-[87px] rounded-lg border-2 border-white/50 object-cover"
            />
          ) : null}
          <h1 className="text-[26px] leading-tight font-bold tracking-wide">
            {basics.name || '你的姓名'}
          </h1>
          {basics.gender ? (
            <p className="mt-1 text-[10.5px] text-white/70">{basics.gender}</p>
          ) : null}
          {intents.length > 0 ? (
            <div className="mt-2 space-y-0.5 text-[11px] leading-[1.55] text-white/90">
              {intents.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          ) : null}
        </div>

        {contacts.length > 0 ? (
          <div>
            <SideHeading title="联系方式" />
            <div className="space-y-0.5 text-[10.5px] leading-[1.6] break-all text-white/85">
              {contacts.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          </div>
        ) : null}

        {has.education ? (
          <div>
            <SideHeading title="教育背景" />
            <div className="space-y-2.5">
              {data.education.map((item) => (
                <div key={item.id}>
                  <p className="text-[11.5px] font-semibold text-white">
                    {item.school || '学校名称'}
                  </p>
                  <p className="text-[10.5px] leading-snug text-white/80">
                    {[item.major, item.degree].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-[10px] text-white/60">
                    {formatRange(item.startDate, item.endDate)}
                  </p>
                  {item.detail ? (
                    <p className="mt-0.5 text-[10px] leading-[1.5] text-white/75">{item.detail}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {has.skills ? (
          <div>
            <SideHeading title="技能证书" />
            <div className="flex flex-wrap gap-1">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded px-1.5 py-0.5 text-[10.5px] text-white/90"
                  style={{ backgroundColor: 'rgba(255,255,255,0.13)' }}
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {has.awards ? (
          <div>
            <SideHeading title="荣誉奖项" />
            <ul className="space-y-0.5">
              {data.awards.map((award) => (
                <li key={award} className="text-[10.5px] leading-[1.55] text-white/85">
                  · {award}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-5 px-8 py-9">
        {has.experience ? (
          <section>
            <MainHeading title="工作 / 实习经历" accent={accent} />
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
                  <BulletList items={item.highlights} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {has.projects ? (
          <section>
            <MainHeading title="项目经历" accent={accent} />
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
                  <BulletList items={item.highlights} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {has.campus ? (
          <section>
            <MainHeading title="校园经历" accent={accent} />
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
                  <BulletList items={item.highlights} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {basics.summary ? (
          <section>
            <MainHeading title="自我评价" accent={accent} />
            <p className="text-[12px] leading-[1.65] text-neutral-700">{basics.summary}</p>
          </section>
        ) : null}
      </main>
    </div>
  );
}
