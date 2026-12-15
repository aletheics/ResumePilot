/** 触发浏览器下载一个 Blob（用于 Word / 图片等二进制导出） */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFileName(name: string, fallback = '简历') {
  return (name || fallback).replace(/[\\/:*?"<>|]+/g, '_').trim() || fallback;
}
