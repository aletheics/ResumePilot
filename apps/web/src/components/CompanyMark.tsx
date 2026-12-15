import { useId } from 'react';
import { cn } from '@/lib/utils';
import type { CompanyLogo } from '@/lib/opportunities';

type CompanyMarkProps = {
  initial: string;
  color: string;
  logo?: CompanyLogo;
  className?: string;
};

/** 演示岗位对应的公司标识；其余公司回退为首字色块 */
export function CompanyMark({ initial, color, logo, className }: CompanyMarkProps) {
  const gradientId = `mark-tencent-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (logo === 'tencent') {
    return (
      <svg
        viewBox="0 0 32 32"
        className={cn('size-8 shrink-0', className)}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="8" y1="5" x2="26" y2="27" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F8DFF" />
            <stop offset="1" stopColor="#2559E6" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradientId})`}
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8.3 26.9 12 8.3C12.4 6.3 14 5 16.1 5h3.2c4.7 0 7.7 3 6.9 7.4-.8 4.2-4.3 6.5-8.9 6.5h-4.6l-.9 5c-.3 1.4-1.6 2.4-3 2.4-.4 0-.7 0-1-.1-.7-.2-1.1-.7-1.2-1.4-.1-.8 0-1.6.2-2.4Zm7.4-11h3c2.2 0 3.6-.9 4-2.6.3-1.6-.7-2.5-2.6-2.5h-2.8l-1.2 5.1Z"
        />
        <path
          fill="#9BC2FF"
          fillOpacity="0.6"
          d="M12 8.3C12.4 6.3 14 5 16.1 5h1.9c-1.9 0-3.1 1.1-3.5 2.9L10.7 25c-.2 1-.1 1.8.2 2.4-.5-.4-.7-.9-.6-1.7L12 8.3Z"
        />
      </svg>
    );
  }

  if (logo === 'bytedance') {
    return (
      <svg
        viewBox="0 0 32 32"
        className={cn('size-8 shrink-0', className)}
        aria-hidden="true"
      >
        <rect x="3" y="14" width="4.4" height="14" rx="1.6" fill="#33468F" />
        <rect x="9.2" y="9.5" width="4.4" height="18.5" rx="1.6" fill="#2F66F5" />
        <rect x="15.4" y="12" width="4.4" height="16" rx="1.6" fill="#2F8AEE" />
        <rect x="21.6" y="4.5" width="4.4" height="23.5" rx="1.6" fill="#35B8C8" />
      </svg>
    );
  }

  if (logo === 'alibaba') {
    return (
      <svg
        viewBox="0 0 32 32"
        className={cn('size-8 shrink-0', className)}
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="14" fill="#F5742B" />
        <path
          d="M21.8 12.2c-1.8-2-5.6-2.4-8.1.1-2.5 2.6-2 6.8 1.1 8.3 2.4 1.2 5.3.7 6.9-1.3m0-7.9v8.2c0 1.6 1.3 2.3 2.8 1.7"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-[10px] text-xs font-bold text-white',
        className,
      )}
    >
      {initial}
    </span>
  );
}
