import path from 'node:path';

export type ParsedTemplateFile = {
  kind: 'text' | 'image';
  fileName: string;
  mimeType: string;
  /** 文本类模板（PDF / Word / 纯文本）提取出的文字 */
  text?: string;
  /** 图片模板的 data URL，交给支持视觉的大模型读取 */
  dataUrl?: string;
  note?: string;
};

export class TemplateParseError extends Error {}

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TEXT_LENGTH = 6000;

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'];
const TEXT_EXTENSIONS = ['.txt', '.md', '.markdown', '.json', '.csv', '.html', '.htm'];

function extensionOf(fileName: string): string {
  return path.extname(fileName || '').toLowerCase();
}

function decodeBase64(input: string): Buffer {
  const cleaned = input.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  if (!cleaned) throw new TemplateParseError('文件内容为空');
  return Buffer.from(cleaned, 'base64');
}

function truncateText(text: string): { text: string; note?: string } {
  const normalized = text.replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
  if (normalized.length <= MAX_TEXT_LENGTH) return { text: normalized };
  return {
    text: normalized.slice(0, MAX_TEXT_LENGTH),
    note: `模板内容较长，已截取前 ${MAX_TEXT_LENGTH} 字供 AI 参考`,
  };
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    useSystemFonts: true,
  }).promise;

  try {
    const pageCount = Math.min(doc.numPages, 12);
    const pages: string[] = [];
    for (let index = 1; index <= pageCount; index += 1) {
      const page = await doc.getPage(index);
      const content = await page.getTextContent();
      const line = content.items
        .map((item) => {
          const row = item as { str?: unknown };
          return typeof row.str === 'string' ? row.str : '';
        })
        .join(' ');
      pages.push(line);
    }
    return pages.join('\n');
  } finally {
    const destroyable = doc as unknown as { destroy?: () => Promise<void> };
    if (typeof destroyable.destroy === 'function') await destroyable.destroy();
  }
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result?.value ?? '';
}

export async function parseTemplateFile(input: {
  fileName: string;
  mimeType: string;
  dataBase64: string;
}): Promise<ParsedTemplateFile> {
  const fileName = String(input.fileName ?? '模板文件').slice(0, 150);
  const mimeType = (String(input.mimeType ?? '').split(';')[0] ?? '').trim().toLowerCase();
  const ext = extensionOf(fileName);

  if (!input.dataBase64) throw new TemplateParseError('请选择要上传的模板文件');

  const buffer = decodeBase64(input.dataBase64);
  if (buffer.length === 0) throw new TemplateParseError('文件内容为空');
  if (buffer.length > MAX_FILE_BYTES) {
    throw new TemplateParseError('文件过大，请上传 10MB 以内的模板文件');
  }

  // 图片模板：交给支持视觉的大模型读取
  if (mimeType.startsWith('image/') || IMAGE_EXTENSIONS.includes(ext)) {
    const normalizedMime = mimeType.startsWith('image/')
      ? mimeType
      : ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.gif'
            ? 'image/gif'
            : 'image/jpeg';
    return {
      kind: 'image',
      fileName,
      mimeType: normalizedMime,
      dataUrl: `data:${normalizedMime};base64,${buffer.toString('base64')}`,
      note: '图片模板会交给支持视觉的大模型读取，请使用如 GPT-4o、qwen-vl、GLM-4V 等模型',
    };
  }

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    let rawText = '';
    try {
      rawText = await extractPdfText(buffer);
    } catch {
      throw new TemplateParseError('PDF 解析失败，请确认文件未损坏，或尝试转为图片 / Word 上传');
    }
    if (rawText.replace(/\s/g, '').length < 2) {
      throw new TemplateParseError('PDF 中没有提取到文字，可能是扫描件或图片型 PDF，请直接上传图片模板或复制文字');
    }
    const truncated = truncateText(rawText);
    return {
      kind: 'text',
      fileName,
      mimeType: 'application/pdf',
      text: truncated.text,
      note: truncated.note,
    };
  }

  if (ext === '.doc' || mimeType === 'application/msword') {
    throw new TemplateParseError('旧版 .doc 格式暂不支持，请在 Word 中另存为 .docx，或导出 PDF / 截图后上传');
  }

  if (
    ext === '.docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    let rawText = '';
    try {
      rawText = await extractDocxText(buffer);
    } catch {
      throw new TemplateParseError('Word 文档解析失败，请确认是有效的 .docx 文件');
    }
    if (rawText.replace(/\s/g, '').length < 2) {
      throw new TemplateParseError('Word 文档中没有提取到有效文字');
    }
    const truncated = truncateText(rawText);
    return {
      kind: 'text',
      fileName,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      text: truncated.text,
      note: truncated.note,
    };
  }

  if (TEXT_EXTENSIONS.includes(ext) || mimeType.startsWith('text/') || mimeType === 'application/json') {
    const rawText = buffer.toString('utf8');
    if (rawText.replace(/\s/g, '').length < 2) {
      throw new TemplateParseError('模板文件内容为空');
    }
    const truncated = truncateText(rawText);
    return {
      kind: 'text',
      fileName,
      mimeType: mimeType || 'text/plain',
      text: truncated.text,
      note: truncated.note,
    };
  }

  throw new TemplateParseError(
    '暂不支持该文件格式，支持图片（PNG/JPG/WebP）、PDF、Word（.docx）以及 TXT / MD / JSON / CSV 文本文件',
  );
}
