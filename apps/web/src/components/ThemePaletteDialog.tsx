import { Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { APP_PALETTES } from '@/lib/app-palettes';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function ThemePaletteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { paletteId, setPaletteId } = useTheme();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg">主题配色</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            选择你喜欢的整体配色：按钮、导航、背景、图表和首页「去更大的世界发光吧」海报会同步切换，也可以继续在编辑器「设计」里单独设置每份简历的主题色。
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {APP_PALETTES.map((palette) => {
            const active = palette.id === paletteId;
            return (
              <button
                key={palette.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPaletteId(palette.id)}
                className={cn(
                  'flex flex-col rounded-2xl border p-2 text-left transition-all',
                  active
                    ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                    : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/50',
                )}
              >
                <img
                  src={palette.poster}
                  alt=""
                  className="h-20 w-full rounded-lg object-cover"
                />
                <div className="mt-2 flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <span
                      className="size-3 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: palette.value }}
                    />
                    {palette.name}
                  </span>
                  {active ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
                </div>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{palette.hint}</p>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          当前配色会在浏览器本地保存，下次打开自动生效；右上角账号菜单里也可以随时切换深色 / 浅色模式。
        </p>
      </DialogContent>
    </Dialog>
  );
}
