import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

type CompanyMarkProps = {
  /** 企业全称：没有真实 logo 时用企业名称作为标识 */
  name: string;
  color: string;
  /** 来源提供的真实企业 logo 地址 */
  logoUrl?: string;
  className?: string;
};

/** 去掉常见的公司后缀与地域前缀，取企业名核心部分用于小尺寸文字标识 */
function shortCompanyName(name: string): string {
  const cleaned = name
    .replace(/^(中国|中华|国家|全国)/, '')
    .replace(/\s+/g, '')
    .replace(
      /(股份有限公司|有限责任公司|有限公司|集团有限公司|集团|公司|分公司|研究院|研究所)$/,
      '',
    );
  return (cleaned || name || '企业').slice(0, 4);
}

/** 企业标识：有真实 logo 时展示图片（加载失败自动回退），否则直接展示企业名称 */
export function CompanyMark({ name, color, logoUrl, className }: CompanyMarkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  if (logoUrl && !failed) {
    return (
      <img
        src={logoUrl}
        alt={name}
        title={name}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn('size-8 shrink-0 rounded-[10px] bg-white object-contain', className)}
      />
    );
  }

  return (
    <span
      title={name}
      aria-label={name}
      style={{ backgroundColor: color }}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-[10px] px-0.5 text-center text-[9px] leading-[1.1] font-bold break-all text-white',
        className,
      )}
    >
      {shortCompanyName(name)}
    </span>
  );
}
