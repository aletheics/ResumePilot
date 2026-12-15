import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ['Ctrl / ⌘', 'K'], label: '打开命令面板：快速跳转页面、搜索简历、新建简历' },
  { keys: ['Ctrl / ⌘', 'S'], label: '保存当前简历（编辑器内）' },
  { keys: ['↑ / ↓'], label: '在命令面板中切换候选项' },
  { keys: ['Enter'], label: '执行命令面板中选中的操作' },
  { keys: ['Esc'], label: '关闭弹窗、命令面板或侧边面板' },
];

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">键盘快捷键</DialogTitle>
          <DialogDescription className="text-xs">
            熟练使用快捷键可以更快地管理简历和投递进度。
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2.5">
          {SHORTCUTS.map((item) => (
            <li key={item.label} className="flex items-start justify-between gap-4 text-xs">
              <span className="leading-relaxed text-foreground/80">{item.label}</span>
              <span className="flex shrink-0 items-center gap-1">
                {item.keys.map((key) => (
                  <kbd
                    key={key}
                    className="rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {key}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
