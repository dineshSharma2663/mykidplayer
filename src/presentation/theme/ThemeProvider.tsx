import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { useStore } from '../hooks/useStore';
import { findTheme } from './themes';
import { FONTS, type Theme } from './types';

const Ctx = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings } = useServices();
  const { themeId, darkMode } = useStore(settings);

  const theme = useMemo<Theme>(() => {
    const def = findTheme(themeId);
    return {
      id: def.id,
      dark: darkMode,
      colors: darkMode ? def.dark : def.light,
      fonts: FONTS,
      radius: { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 },
      space: (n: number) => n * 4,
    };
  }, [themeId, darkMode]);

  // Keep the browser page and phone status bar colour in step with the theme.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.body.style.backgroundColor = theme.colors.background;
    document.documentElement.style.colorScheme = theme.dark ? 'dark' : 'light';
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', theme.colors.background);
  }, [theme]);

  return <Ctx.Provider value={theme}>{children}</Ctx.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(Ctx);
  if (!t) throw new Error('useTheme must be used inside ThemeProvider');
  return t;
}
