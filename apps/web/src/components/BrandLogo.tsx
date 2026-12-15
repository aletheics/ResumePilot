import { cn } from '@/lib/utils';

/** ResumePilot 品牌标识：三色交织丝带图标 + 文字 */
export function BrandLogo({
  size = 'md',
  showText = true,
  subtitle,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  className?: string;
}) {
  const iconSize = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[17px]' : 'text-lg';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <img
        src="/icon.png"
        alt={showText ? '' : 'ResumePilot'}
        className={cn(iconSize, 'shrink-0 rounded-[28%] object-contain')}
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
