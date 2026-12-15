export type AppPaletteId =
  | 'qinglv'
  | 'hailan'
  | 'tianqing'
  | 'shanhu'
  | 'meigui'
  | 'hupo'
  | 'senlv'
  | 'mohei';

export interface AppPalette {
  id: AppPaletteId;
  name: string;
  /** 该配色的主色（也对应简历主题色预设） */
  value: string;
  /** 首页「去更大的世界发光吧」卡片配图 */
  poster: string;
  hint: string;
}

export const APP_PALETTES: AppPalette[] = [
  { id: 'qinglv', name: '青绿', value: '#0E9F8E', poster: '/dashboard/poster-qinglv.webp', hint: '成长 · 清新' },
  { id: 'hailan', name: '海蓝', value: '#2F6BFF', poster: '/dashboard/poster-hailan.webp', hint: '专业 · 可信赖' },
  { id: 'tianqing', name: '天青', value: '#0F8FA8', poster: '/dashboard/poster-tianqing.webp', hint: '沉静 · 清澈' },
  { id: 'shanhu', name: '珊瑚', value: '#FF8E72', poster: '/dashboard/poster-shanhu.webp', hint: '温暖 · 活力' },
  { id: 'meigui', name: '玫瑰', value: '#D2557A', poster: '/dashboard/poster-meigui.webp', hint: '自信 · 表达' },
  { id: 'hupo', name: '琥珀', value: '#C98A2B', poster: '/dashboard/poster-hupo.webp', hint: '沉稳 · 向上' },
  { id: 'senlv', name: '森绿', value: '#2E7D5B', poster: '/dashboard/poster-senlv.webp', hint: '踏实 · 自然' },
  { id: 'mohei', name: '墨黑', value: '#1D2E2C', poster: '/dashboard/poster-mohei.webp', hint: '克制 · 经典' },
];

export const DEFAULT_APP_PALETTE: AppPaletteId = 'qinglv';

export function getAppPalette(id: string | null | undefined): AppPalette {
  const palette = APP_PALETTES.find((item) => item.id === id);
  return palette ?? (APP_PALETTES.find((item) => item.id === DEFAULT_APP_PALETTE) ?? APP_PALETTES[0]);
}

// ---------------------------------------------------------------------------
// 颜色工具：根据一个主色自动派生完整的设计 Token（浅色 + 深色）
// ---------------------------------------------------------------------------

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const safe = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '0E9F8E';
  return [
    parseInt(safe.slice(0, 2), 16),
    parseInt(safe.slice(2, 4), 16),
    parseInt(safe.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: Rgb): string {
  const toHex = (value: number) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/** 混合两个颜色：weight 为 b 的占比 0~1 */
export function mixColor(a: string, b: string, weight: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex([
    ca[0] + (cb[0] - ca[0]) * w,
    ca[1] + (cb[1] - ca[1]) * w,
    ca[2] + (cb[2] - ca[2]) * w,
  ]);
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 根据主色与深浅模式生成需要写到 html 的 CSS 变量集合 */
export function buildPaletteVars(base: string, dark: boolean): Record<string, string> {
  if (!dark) {
    const hover = mixColor(base, '#000000', 0.16);
    const light = mixColor(base, '#FFFFFF', 0.85);
    const soft = mixColor(base, '#FFFFFF', 0.93);
    const secondary = mixColor(base, '#FFFFFF', 0.42);
    const deep = mixColor(base, '#000000', 0.24);
    const background = mixColor(base, '#FFFFFF', 0.955);
    const foreground = mixColor(base, '#101C1B', 0.78);
    const mutedForeground = mixColor(base, '#4F6360', 0.8);
    const border = mixColor(base, '#FFFFFF', 0.86);
    const input = mixColor(base, '#FFFFFF', 0.82);
    const shell = mixColor(base, '#FFFFFF', 0.86);
    const dash = mixColor(base, '#FFFFFF', 0.955);
    const ink = mixColor(base, '#152523', 0.72);
    const authInk = mixColor(base, '#3F5A57', 0.8);
    const field = mixColor(base, '#FFFFFF', 0.78);
    const placeholder = mixColor(base, '#90A5A2', 0.75);

    return {
      '--background': background,
      '--foreground': foreground,
      '--card': '#FFFFFF',
      '--card-foreground': foreground,
      '--popover': '#FFFFFF',
      '--popover-foreground': foreground,
      '--primary': base,
      '--primary-foreground': '#FFFFFF',
      '--secondary': soft,
      '--secondary-foreground': foreground,
      '--muted': soft,
      '--muted-foreground': mutedForeground,
      '--accent': light,
      '--accent-foreground': hover,
      '--border': border,
      '--input': input,
      '--ring': base,
      '--chart-1': base,
      '--chart-2': secondary,
      '--chart-3': light,
      '--chart-4': '#A9C8FF',
      '--chart-5': '#FF8E72',
      '--sidebar': '#FFFFFF',
      '--sidebar-foreground': foreground,
      '--sidebar-primary': base,
      '--sidebar-primary-foreground': '#FFFFFF',
      '--sidebar-accent': light,
      '--sidebar-accent-foreground': hover,
      '--sidebar-border': border,
      '--sidebar-ring': base,

      '--color-brand': base,
      '--color-brand-hover': hover,
      '--color-brand-light': light,
      '--color-brand-soft': soft,
      '--color-violet-2': secondary,
      '--color-violet-deep': deep,
      '--color-mint': mixColor(base, '#FFFFFF', 0.5),
      '--color-mint-light': mixColor(base, '#FFFFFF', 0.9),
      '--color-peach': '#FF8E72',
      '--color-peach-light': '#FFF0EA',
      '--color-shell': shell,
      '--color-dash': dash,
      '--color-ink': ink,
      '--color-auth-ink': authInk,
      '--color-field': field,
      '--color-placeholder': placeholder,
      '--shadow-cta': `0 12px 24px -12px ${rgba(base, 0.5)}`,
      '--shadow-shell': `0 32px 80px -38px ${rgba(base, 0.32)}`,
      '--shadow-card': `0 18px 36px -24px ${rgba(base, 0.22)}, 0 2px 8px -4px ${rgba(base, 0.06)}`,

      '--gradient-brand': `linear-gradient(135deg, ${base} 0%, ${mixColor(base, '#FFFFFF', 0.38)} 48%, ${mixColor(base, '#FFFFFF', 0.68)} 100%)`,
      '--gradient-growth': `linear-gradient(135deg, ${mixColor(base, '#FFFFFF', 0.45)} 0%, #A9C8FF 100%)`,
      '--gradient-warm': 'linear-gradient(135deg, #FF8E72 0%, #FFD2C5 100%)',
      '--gradient-hero': `linear-gradient(135deg, ${mixColor(base, '#FFFFFF', 0.84)} 0%, ${background} 55%, #FFF4EF 100%)`,
      '--gradient-shell': `linear-gradient(180deg, ${mixColor(base, '#FFFFFF', 0.86)} 0%, ${mixColor(base, '#FFFFFF', 0.95)} 100%)`,
      '--gradient-dashboard': `radial-gradient(${rgba(base, 0.08)} 1px, transparent 1.2px), linear-gradient(180deg, ${mixColor(base, '#FFFFFF', 0.985)} 0%, ${mixColor(base, '#FFFFFF', 0.95)} 100%)`,
      '--gradient-cta': `linear-gradient(180deg, ${mixColor(base, '#FFFFFF', 0.08)} 0%, ${base} 100%)`,
      '--gradient-bar': `linear-gradient(180deg, ${base} 0%, ${mixColor(base, '#FFFFFF', 0.45)} 100%)`,
      '--gradient-auth': `radial-gradient(54% 62% at 90% 4%, ${rgba(base, 0.34)} 0%, ${rgba(base, 0)} 70%), radial-gradient(52% 56% at 102% 100%, rgba(255, 142, 114, 0.42) 0%, rgba(255, 142, 114, 0) 72%), radial-gradient(48% 42% at 0% 100%, rgba(169, 200, 255, 0.4) 0%, rgba(169, 200, 255, 0) 72%), linear-gradient(124deg, ${mixColor(base, '#FFFFFF', 0.82)} 0%, ${mixColor(base, '#FFFFFF', 0.9)} 36%, ${mixColor(base, '#FFFFFF', 0.95)} 66%, #FBF3EF 100%)`,
    };
  }

  // 深色模式
  const bright = mixColor(base, '#FFFFFF', 0.36);
  const brightHover = mixColor(base, '#FFFFFF', 0.52);
  const bg = mixColor(base, '#0B1514', 0.93);
  const card = mixColor(base, '#131F1E', 0.9);
  const popover = mixColor(base, '#1A2A28', 0.88);
  const secondarySurface = mixColor(base, '#1A2A28', 0.85);
  const accentSurface = mixColor(base, '#10201E', 0.72);
  const border = mixColor(base, '#2A3B39', 0.84);
  const inputSurface = mixColor(base, '#2A3B39', 0.78);
  const shell = mixColor(base, '#081110', 0.94);
  const dash = mixColor(base, '#0C1716', 0.94);

  return {
    '--background': bg,
    '--foreground': '#ECF5F3',
    '--card': card,
    '--card-foreground': '#ECF5F3',
    '--popover': popover,
    '--popover-foreground': '#ECF5F3',
    '--primary': bright,
    '--primary-foreground': mixColor(base, '#0A1211', 0.82),
    '--secondary': secondarySurface,
    '--secondary-foreground': '#ECF5F3',
    '--muted': secondarySurface,
    '--muted-foreground': '#9CB5B1',
    '--accent': accentSurface,
    '--accent-foreground': bright,
    '--border': border,
    '--input': inputSurface,
    '--ring': bright,
    '--chart-1': bright,
    '--chart-2': brightHover,
    '--chart-3': mixColor(base, '#FFFFFF', 0.6),
    '--chart-4': '#A9C8FF',
    '--chart-5': '#FF8E72',
    '--sidebar': card,
    '--sidebar-foreground': '#ECF5F3',
    '--sidebar-primary': bright,
    '--sidebar-primary-foreground': '#06201C',
    '--sidebar-accent': accentSurface,
    '--sidebar-accent-foreground': bright,
    '--sidebar-border': border,
    '--sidebar-ring': bright,

    '--color-brand': bright,
    '--color-brand-hover': brightHover,
    '--color-brand-light': accentSurface,
    '--color-brand-soft': mixColor(base, '#0C1716', 0.85),
    '--color-violet-2': brightHover,
    '--color-violet-deep': base,
    '--color-mint': mixColor(base, '#FFFFFF', 0.5),
    '--color-mint-light': mixColor(base, '#0E1B1A', 0.8),
    '--color-peach': '#FF8E72',
    '--color-peach-light': '#3B2A24',
    '--color-shell': shell,
    '--color-dash': dash,
    '--color-ink': '#ECF5F3',
    '--color-auth-ink': '#B7CCC8',
    '--color-field': '#35524E',
    '--color-placeholder': '#8AA6A2',
    '--shadow-cta': `0 12px 24px -12px ${rgba(base, 0.55)}`,
    '--shadow-shell': `0 32px 80px -38px ${rgba(base, 0.4)}`,
    '--shadow-card': `0 18px 36px -24px ${rgba(base, 0.35)}, 0 2px 8px -4px ${rgba(base, 0.15)}`,

    '--gradient-brand': `linear-gradient(135deg, ${base} 0%, ${mixColor(base, '#FFFFFF', 0.4)} 48%, ${mixColor(base, '#FFFFFF', 0.7)} 100%)`,
    '--gradient-growth': `linear-gradient(135deg, ${mixColor(base, '#FFFFFF', 0.35)} 0%, #A9C8FF 100%)`,
    '--gradient-warm': 'linear-gradient(135deg, #FF8E72 0%, #FFD2C5 100%)',
    '--gradient-hero': `linear-gradient(135deg, ${mixColor(base, '#FFFFFF', 0.16)} 0%, ${bg} 55%, ${mixColor('#FF8E72', '#0B1514', 0.85)} 100%)`,
    '--gradient-shell': `linear-gradient(180deg, ${shell} 0%, ${dash} 100%)`,
    '--gradient-dashboard': `radial-gradient(${rgba(bright, 0.1)} 1px, transparent 1.2px), linear-gradient(180deg, ${mixColor(base, '#0F1B1A', 0.9)} 0%, ${bg} 100%)`,
    '--gradient-cta': `linear-gradient(180deg, ${bright} 0%, ${base} 100%)`,
    '--gradient-bar': `linear-gradient(180deg, ${bright} 0%, ${mixColor(base, '#FFFFFF', 0.6)} 100%)`,
    '--gradient-auth': `radial-gradient(54% 62% at 90% 4%, ${rgba(base, 0.3)} 0%, ${rgba(base, 0)} 70%), radial-gradient(52% 56% at 102% 100%, rgba(255, 142, 114, 0.24) 0%, rgba(255, 142, 114, 0) 72%), linear-gradient(124deg, ${mixColor(base, '#0B1514', 0.88)} 0%, ${bg} 50%, ${mixColor(base, '#0B1514', 0.9)} 100%)`,
  };
}

/** 把配色变量写入 document.documentElement 的 inline style（覆盖 :root 与 .dark） */
export function applyPaletteVars(paletteId: string, dark: boolean): void {
  const palette = getAppPalette(paletteId);
  const vars = buildPaletteVars(palette.value, dark);
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(vars)) {
    style.setProperty(name, value);
  }
}
