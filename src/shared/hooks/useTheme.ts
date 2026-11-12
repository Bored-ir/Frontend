import { useEffect, useState } from 'react';

import { applyTheme, readInitialTheme, themeStorageKey, type Theme } from '../config/theme';

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => readInitialTheme());

  useEffect(() => {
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
