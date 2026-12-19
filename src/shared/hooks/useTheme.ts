import { useLayoutEffect, useState } from 'react';

import { applyTheme, readInitialTheme, themeStorageKey, type Theme } from '../config/theme';

export function useTheme(initialTheme?: Theme, routeTheme?: Theme) {
  const [fallbackTheme] = useState(readInitialTheme);
  const [preference, setThemeState] = useState<Theme>();
  const theme = routeTheme ?? preference ?? initialTheme ?? fallbackTheme;

  useLayoutEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  function setTheme(next: Theme) {
    setThemeState(next);
  }

  function toggleTheme() {
    setThemeState(theme === 'light' ? 'dark' : 'light');
  }

  return { theme, setTheme, toggleTheme };
}
