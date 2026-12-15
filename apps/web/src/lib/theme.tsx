/** 兼容入口（旧缓存可能引用 theme.tsx），实际实现在 `theme-context.tsx` */
export {
  ThemeProvider,
  useTheme,
  getStoredTheme,
  getStoredPalette,
} from './theme-context';
export type { Theme, ThemeContextValue } from './theme-context';
