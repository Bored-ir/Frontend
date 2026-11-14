import { useLayoutEffect, useState } from 'react';

import { applyTheme, readInitialTheme, themeStorageKey, type Theme } from '../config/theme';

export function useTheme(initialTheme?: Theme) {
  const [theme, setThemeState] = useState<Theme>(() => initialTheme ?? readInitialTheme());

  useLayoutEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  function setTheme(next: Theme) {
    setThemeState(next);
  }

  function toggleTheme() {
    setThemeState((current) => (current === 'light' ? 'dark' : 'light'));
  }

  return { theme, setTheme, toggleTheme };
}
