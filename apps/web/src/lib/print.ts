/**
 * 打印 / 导出 PDF：把简历纸面 (#resume-paper) 克隆到 body 直接子节点 #resume-print-root 中再打印。
 * 这样打印内容不受编辑器里的缩放 transform、overflow-hidden、固定视口布局影响，
 * 也不会因为弹窗被拦截而出现空白页。
 */
export function printResumePdf(paperElement: HTMLElement | null, title = '简历') {
  if (!paperElement) {
    window.print();
    return;
  }

  // 如果上一次的打印根还没清理，先移除
  document.getElementById('resume-print-root')?.remove();

  const root = document.createElement('div');
  root.id = 'resume-print-root';

  const clone = paperElement.cloneNode(true) as HTMLElement;
  clone.id = 'resume-print-paper';
  clone.removeAttribute('style');
  root.appendChild(clone);

  // 用页面标题作为默认 PDF 文件名
  const previousTitle = document.title;
  if (title.trim()) document.title = title.trim();

  document.body.appendChild(root);

  const cleanup = () => {
    document.title = previousTitle;
    root.remove();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);

  // 等一帧确保克隆内容完成布局后再唤起打印
  window.setTimeout(() => {
    window.print();
    // 某些浏览器不触发 afterprint，延迟兜底清理（打印对话框本身会阻塞脚本）
    window.setTimeout(cleanup, 1500);
  }, 60);
}
