import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  applyPaletteVars,
  DEFAULT_APP_PALETTE,
  getAppPalette,
  type AppPalette,
  type AppPaletteId,
} from './app-palettes';

export type Theme = 'light' | 'dark';

const THEME_KEY = 'resumepilot.theme';
const PALETTE_KEY = 'resumepilot.palette';

export function getStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function getStoredPalette(): AppPaletteId {
  try {
    return getAppPalette(localStorage.getItem(PALETTE_KEY)).id;
  } catch {
    return DEFAULT_APP_PALETTE;
  }
}

export interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  paletteId: AppPaletteId;
  palette: AppPalette;
  setPaletteId: (id: AppPaletteId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** 全局主题：深浅模式 + 8 套配色（主色 / 渐变 / 背景 / 首页海报） */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);
  const [paletteId, setPaletteIdState] = useState<AppPaletteId>(getStoredPalette);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    applyPaletteVars(paletteId, theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
      localStorage.setItem(PALETTE_KEY, paletteId);
    } catch {
      /* 本地存储不可用时仅当前会话生效 */
    }
  }, [theme, paletteId]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setPaletteId = useCallback((id: AppPaletteId) => {
    setPaletteIdState(getAppPalette(id).id);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      toggleTheme,
      paletteId,
      palette: getAppPalette(paletteId),
      setPaletteId,
    }),
    [theme, toggleTheme, paletteId, setPaletteId],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme 必须在 ThemeProvider 内使用');
  return context;
}
