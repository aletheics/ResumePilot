/**
 * 兼容入口：Vite 开发服务器可能缓存旧的 `theme.ts` 解析路径，
 * 实际实现放在 `theme-context.tsx`，这里统一转发导出。
 */
export {
  ThemeProvider,
  useTheme,
  getStoredTheme,
  getStoredPalette,
} from './theme-context';
export type { Theme, ThemeContextValue } from './theme-context';
