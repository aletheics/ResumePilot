import type * as Docx from 'docx';
import type { ResumeData } from '../types/resume';
import { downloadBlob, safeFileName } from './download';

const FONT = 'Microsoft YaHei';
const TEXT = '1F2937';
const MUTED = '6B7280';
const PAGE_CONTENT_WIDTH = 9746; // A4 宽度 11906 twips 减去左右页边距各 1080

function clean(value: string | null | undefined) {
  return (value ?? '').trim();
}

function formatRange(start: string, end: string) {
  return [clean(start), clean(end)].filter(Boolean).join(' - ');
}

function normalizeAccent(accent?: string) {
  const match = /^#?([0-9a-fA-F]{6})$/.exec(accent?.trim() ?? '');
  return match ? match[1].toUpperCase() : '2563EB';
}

type DocxModule = typeof Docx;

function createHelpers(D: DocxModule) {
  const { BorderStyle, Paragraph, TabStopType, TextRun } = D;

  const noBorders = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };

  function sectionHeading(text: string, accent: string) {
    return new Paragraph({
      spacing: { before: 220, after: 90 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 8, space: 2, color: accent },
      },
      children: [new TextRun({ text, bold: true, size: 24, color: accent, font: FONT })],
    });
  }

  function entryHeading(primary: string, secondary: string, dateRange: string) {
    return new Paragraph({
      spacing: { before: 100, after: 40 },
      tabStops: [{ type: TabStopType.RIGHT, position: PAGE_CONTENT_WIDTH }],
      children: [
        new TextRun({ text: clean(primary), bold: true, size: 21, color: TEXT, font: FONT }),
        ...(clean(secondary)
          ? [
              new TextRun({
                text: `  ${clean(secondary)}`,
                size: 20,
                color: '374151',
                font: FONT,
              }),
            ]
          : []),
        ...(dateRange
          ? [new TextRun({ text: `\t${dateRange}`, size: 19, color: MUTED, font: FONT })]
          : []),
      ],
    });
  }

  function bodyParagraph(text: string, options: Partial<Docx.IParagraphOptions> = {}) {
    return new Paragraph({
      spacing: { after: 40 },
      ...options,
      children: [new TextRun({ text, size: 20, color: '374151', font: FONT })],
    });
  }

  function bulletParagraph(text: string) {
    return new Paragraph({
      bullet: { level: 0 },
      spacing: { after: 30 },
      children: [new TextRun({ text, size: 20, color: '374151', font: FONT })],
    });
  }

  function buildHeader(data: ResumeData, accent: string): Array<Docx.Paragraph | Docx.Table> {
    const { AlignmentType, ImageRun, Paragraph, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType } = D;
    const b = data.basics;
    const name = clean(b.name) || '姓名';
    const infoLines: Array<[string, string]> = [
      ['求职意向', b.jobTitle],
      ['到岗时间', b.availability],
      ['期望城市', b.expectedCity],
      ['期望薪资', b.expectedSalary],
      ['性别', b.gender],
      ['手机', b.phone],
      ['邮箱', b.email],
      ['微信', b.wechat],
      ['现居城市', b.city],
      ['GitHub', b.github],
      ['个人网站', b.website],
    ];
    const contacts = infoLines
      .filter(([, value]) => clean(value))
      .map(([label, value]) => `${label}：${clean(value)}`);

    const paragraphs: Docx.Paragraph[] = [
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: name, bold: true, size: 44, color: TEXT, font: FONT }),
          ...(clean(b.jobTitle)
            ? [
                new TextRun({
                  text: `    ${clean(b.jobTitle)}`,
                  bold: true,
                  size: 24,
                  color: accent,
                  font: FONT,
                }),
              ]
            : []),
        ],
      }),
    ];

    // 联系信息每行最多放 3 项，避免一行过长
    const perLine = 3;
    for (let i = 0; i < contacts.length; i += perLine) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 20 },
          children: [
            new TextRun({
              text: contacts.slice(i, i + perLine).join('    |    '),
              size: 19,
              color: '4B5563',
              font: FONT,
            }),
          ],
        }),
      );
    }

    const photo = clean(b.photo);
    if (!photo.startsWith('data:image/')) {
      return paragraphs;
    }

    const imageType = photo.startsWith('data:image/png') ? 'png' : 'jpg';
    const photoParagraph = new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [
        new ImageRun({
          type: imageType,
          data: photo,
          transformation: { width: 90, height: 120 },
        }),
      ],
    });

    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: noBorders,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 82, type: WidthType.PERCENTAGE },
                borders: noBorders,
                verticalAlign: VerticalAlign.CENTER,
                children: paragraphs,
              }),
              new TableCell({
                width: { size: 18, type: WidthType.PERCENTAGE },
                borders: noBorders,
                verticalAlign: VerticalAlign.TOP,
                children: [photoParagraph],
              }),
            ],
          }),
        ],
      }),
    ];
  }

  function buildResumeDoc(data: ResumeData, accent: string) {
    const { Document } = D;
    const children: Array<Docx.Paragraph | Docx.Table> = buildHeader(data, accent);

    if (clean(data.basics.summary)) {
      children.push(sectionHeading('自我评价', accent));
      for (const line of clean(data.basics.summary).split(/\r?\n/)) {
        if (clean(line)) children.push(bodyParagraph(clean(line)));
      }
    }

    if (data.education.length > 0) {
      children.push(sectionHeading('教育背景', accent));
      for (const item of data.education) {
        const range = formatRange(item.startDate, item.endDate);
        if (!clean(item.school) && !clean(item.major) && !range && !clean(item.detail)) continue;
        children.push(
          entryHeading(
            item.school,
            [item.major, item.degree].map(clean).filter(Boolean).join(' · '),
            range,
          ),
        );
        if (clean(item.detail)) children.push(bodyParagraph(clean(item.detail)));
      }
    }

    const experienceBlocks: Array<{
      title: string;
      items: Array<{
        primary: string;
        secondary: string;
        startDate: string;
        endDate: string;
        highlights: string[];
      }>;
    }> = [
      {
        title: '实习 / 工作经历',
        items: data.experiences.map((item) => ({
          primary: item.company,
          secondary: item.role,
          startDate: item.startDate,
          endDate: item.endDate,
          highlights: item.highlights,
        })),
      },
      {
        title: '项目经历',
        items: data.projects.map((item) => ({
          primary: item.name,
          secondary: item.role,
          startDate: item.startDate,
          endDate: item.endDate,
          highlights: item.highlights,
        })),
      },
      {
        title: '校园经历',
        items: data.campus.map((item) => ({
          primary: item.organization,
          secondary: item.role,
          startDate: item.startDate,
          endDate: item.endDate,
          highlights: item.highlights,
        })),
      },
    ];

    for (const block of experienceBlocks) {
      const valid = block.items.filter(
        (item) =>
          clean(item.primary) ||
          clean(item.secondary) ||
          formatRange(item.startDate, item.endDate) ||
          item.highlights.some((h) => clean(h)),
      );
      if (valid.length === 0) continue;
      children.push(sectionHeading(block.title, accent));
      for (const item of valid) {
        children.push(
          entryHeading(item.primary, item.secondary, formatRange(item.startDate, item.endDate)),
        );
        for (const highlight of item.highlights) {
          if (clean(highlight)) children.push(bulletParagraph(clean(highlight)));
        }
      }
    }

    const awards = data.awards.map(clean).filter(Boolean);
    if (awards.length > 0) {
      children.push(sectionHeading('荣誉奖项 / 证书', accent));
      for (const award of awards) children.push(bulletParagraph(award));
    }

    const skills = data.skills.map(clean).filter(Boolean);
    if (skills.length > 0) {
      children.push(sectionHeading('技能证书', accent));
      children.push(bodyParagraph(skills.join('  ·  ')));
    }

    return new Document({
      styles: {
        default: {
          document: {
            run: { font: FONT, size: 20, color: TEXT },
            paragraph: { spacing: { line: 300 } },
          },
        },
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 }, // A4: 210mm x 297mm
              margin: { top: 720, right: 1008, bottom: 720, left: 1008 },
            },
          },
          children,
        },
      ],
    });
  }

  return buildResumeDoc;
}

/** 导出为真正的 Word (.docx) 文档，可在 Word / WPS 中继续编辑 */
export async function exportResumeWord(
  data: ResumeData,
  options: { accent?: string; title?: string } = {},
) {
  // 按需加载 docx，避免增大首屏包体积
  const D = await import('docx');
  const buildResumeDoc = createHelpers(D);
  const doc = buildResumeDoc(data, normalizeAccent(options.accent));
  const blob = await D.Packer.toBlob(doc);
  downloadBlob(blob, `${safeFileName(options.title ?? '简历')}.docx`);
}
