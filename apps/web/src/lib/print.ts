/**
 * 打印 / 导出 PDF：把简历纸面克隆到 body 直接子节点 #resume-print-root 中再打印。
 * 这样打印内容不受编辑器里的缩放 transform、overflow-hidden、固定视口布局影响，
 * 也不会因为隐藏的整页应用布局产生多余空白页或被弹窗拦截而出现空白页。
 */
function mountPrintRoot(paperElement: HTMLElement, title?: string) {
  document.getElementById('resume-print-root')?.remove();

  const root = document.createElement('div');
  root.id = 'resume-print-root';

  const clone = paperElement.cloneNode(true) as HTMLElement;
  clone.id = 'resume-print-paper';
  clone.removeAttribute('style');
  root.appendChild(clone);

  const previousTitle = document.title;
  if (title?.trim()) document.title = title.trim();

  document.body.appendChild(root);

  return () => {
    document.title = previousTitle;
    root.remove();
  };
}

export function printResumePdf(paperElement: HTMLElement | null, title = '简历') {
  if (!paperElement) {
    window.print();
    return;
  }

  const cleanupRoot = mountPrintRoot(paperElement, title);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    cleanupRoot();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);

  // 等两帧确保克隆内容完成布局后再唤起打印
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      window.print();
    });
  });

  // 注意：打印根节点必须保留到 afterprint（打印/保存对话框关闭）之后再移除。
  // 部分浏览器 window.print() 不会阻塞脚本，如果定时提前清理，#resume-print-root 被删掉，
  // 打印预览/另存为 PDF 就会变成空白文件。下次导出时会先移除旧节点，无需超时兜底。
}

// 直接按 Ctrl/Cmd+P 或浏览器菜单打印时，也在打印前把纸面隔离到打印根节点里，
// 避免整个应用的隐藏布局把纸张挤到第二页。
if (typeof window !== 'undefined') {
  window.addEventListener('beforeprint', () => {
    if (document.getElementById('resume-print-root')) return;
    const paper =
      document.getElementById('resume-export-paper') ?? document.getElementById('resume-paper');
    if (!paper) return;
    const cleanupRoot = mountPrintRoot(paper);
    window.addEventListener('afterprint', cleanupRoot, { once: true });
  });
}
