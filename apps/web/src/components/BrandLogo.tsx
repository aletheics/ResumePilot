import { cn } from '@/lib/utils';

/**
 * ResumePilot 品牌标识：三色交织丝带图标 + 文字。
 * mark="ribbon" 使用去除白底的透明丝带（由 icon.png 派生），用于登录 / 注册页的浅色画布。
 */
export function BrandLogo({
  size = 'md',
  showText = true,
  subtitle,
  className,
  mark = 'tile',
}: {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  className?: string;
  mark?: 'tile' | 'ribbon';
}) {
  const isRibbon = mark === 'ribbon';
  const iconSize = isRibbon
    ? size === 'lg'
      ? 'h-14 w-14'
      : size === 'sm'
        ? 'h-10 w-10'
        : 'h-12 w-12'
    : size === 'lg'
      ? 'h-11 w-11'
      : size === 'sm'
        ? 'h-8 w-8'
        : 'h-9 w-9';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[17px]' : 'text-lg';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <img
        src={isRibbon ? '/auth/ribbon-mark.png' : '/icon.png'}
        alt={showText ? '' : 'ResumePilot'}
        className={cn(iconSize, 'shrink-0 object-contain', !isRibbon && 'rounded-[28%]')}
      />
      {showText ? (
        <span className="flex flex-col leading-tight">
          <span className={cn('font-bold tracking-[-0.01em] text-ink', textSize)}>
            ResumePilot
          </span>
          {subtitle ? (
            <span className="text-[11px] text-muted-foreground">{subtitle}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
