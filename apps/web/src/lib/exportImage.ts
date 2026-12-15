import { downloadBlob, safeFileName } from './download';

/** 把简历纸面截成高清图片（PNG / JPG）下载 */
export async function exportResumeImage(
  paperElement: HTMLElement | null,
  options: { title?: string; format?: 'png' | 'jpeg'; pixelRatio?: number } = {},
) {
  if (!paperElement) throw new Error('找不到简历预览，请稍后重试');

  // 按需加载截图库，避免增大首屏包体积
  const { toBlob } = await import('html-to-image');

  const format = options.format ?? 'png';
  const pixelRatio = options.pixelRatio ?? 2;

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = paperElement.offsetWidth || 794;
  const height = Math.max(paperElement.scrollHeight, paperElement.offsetHeight, 1123);

  const blob = await toBlob(paperElement, {
    width,
    height,
    pixelRatio,
    backgroundColor: '#ffffff',
    cacheBust: true,
    type: format === 'jpeg' ? 'image/jpeg' : 'image/png',
    quality: format === 'jpeg' ? 0.95 : undefined,
    style: {
      margin: '0',
      boxShadow: 'none',
      transform: 'none',
    },
  });

  if (!blob) throw new Error('生成图片失败，请重试');

  const extension = format === 'jpeg' ? 'jpg' : 'png';
  downloadBlob(blob, `${safeFileName(options.title ?? '简历')}.${extension}`);
}
