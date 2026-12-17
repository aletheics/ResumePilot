import type { SVGProps } from 'react';
import { Sparkles } from 'lucide-react';
import type { ProviderId } from '@/lib/providers';
import bytedanceColor from '@/assets/providers/bytedance-color.svg?url';
import deepseekColor from '@/assets/providers/deepseek-color.svg?url';
import kimiColorRaw from '@/assets/providers/kimi-color.svg?raw';
import minimaxColor from '@/assets/providers/minimax-color.svg?url';
import openaiSvg from '@/assets/providers/openai.svg?raw';
import qwenColor from '@/assets/providers/qwen-color.svg?url';
import zaiSvg from '@/assets/providers/zai.svg?raw';

/**
 * 各厂商品牌图标素材放在 `src/assets/providers/`，按厂商命名：
 * - 自带品牌色（含渐变 / 多色）的 `*-color.svg` 用 <img> 展示，保留原始配色；
 * - 路径里用了 currentColor 的单色 logo（kimi / openai / zai）内联成 SVG，
 *   Kimi 固定为品牌蓝，OpenAI 与 Z.ai 跟随文字颜色，深色模式下也看得清。
 */
const COLOR_ICONS: Partial<Record<ProviderId, string>> = {
  deepseek: deepseekColor,
  qwen: qwenColor,
  minimax: minimaxColor,
  doubao: bytedanceColor,
};

/** 取出 SVG 里的内容（去掉外层 <svg> 标签），再包成受 currentColor 控制的内联图标 */
function svgInner(raw: string): string {
  const match = /<svg[^>]*>([\s\S]*?)<\/svg>/i.exec(raw);
  return match?.[1]?.trim() ?? '';
}

const MONO_ICONS: Partial<Record<ProviderId, string>> = {
  openai: svgInner(openaiSvg),
  zhipu: svgInner(zaiSvg),
  moonshot: svgInner(kimiColorRaw),
};

/** 少数固定品牌色的单色 logo：不跟随文字颜色 */
const FIXED_COLOR: Partial<Record<ProviderId, string>> = {
  moonshot: '#1783FF',
};

/** 没有图标的兜底：用文字缩写，和图标一样占一个方块 */
const FALLBACK_LABELS: Partial<Record<ProviderId, string>> = {
  custom: '···',
};

export function ProviderIcon({
  provider,
  size = 16,
  color,
  className,
  ...rest
}: { provider: ProviderId; size?: number; /** 兜底文字标记的底色 */ color?: string } & Omit<
  SVGProps<SVGSVGElement>,
  'width' | 'height'
>) {
  const colorSrc = COLOR_ICONS[provider];
  if (colorSrc) {
    return (
      <img
        src={colorSrc}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={className}
        style={{ width: size, height: size, flex: 'none', display: 'block' }}
      />
    );
  }

  const mono = MONO_ICONS[provider];
  if (mono) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        className={className}
        style={{ flex: 'none', display: 'block', color: FIXED_COLOR[provider] ?? 'currentColor' }}
        dangerouslySetInnerHTML={{ __html: mono }}
        {...rest}
      />
    );
  }

  const label = FALLBACK_LABELS[provider];
  if (label) {
    return (
      <span
        aria-hidden="true"
        className={className}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(6, Math.round(size * 0.42)),
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: Math.round(size * 0.22),
          background: color ?? '#6B7280',
          color: '#fff',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          lineHeight: 1,
          flex: 'none',
        }}
      >
        {label}
      </span>
    );
  }

  return <Sparkles size={size} className={className} aria-hidden="true" />;
}
