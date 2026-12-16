import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { themeStorageKey, type Theme } from '../config/theme';
import { useTheme } from './useTheme';

function ThemeControls({ initialTheme }: { initialTheme?: Theme }) {
  const { theme, toggleTheme } = useTheme(initialTheme);

  return (
    <button type="button" onClick={toggleTheme}>
      {theme}
    </button>
  );
}

beforeEach(() => {
  window.localStorage.removeItem(themeStorageKey);
});

afterEach(() => {
  window.localStorage.removeItem(themeStorageKey);
  delete document.documentElement.dataset.theme;
});

test('uses the asynchronously loaded profile mode instead of the local fallback', () => {
  window.localStorage.setItem(themeStorageKey, 'dark');
  const { rerender } = render(<ThemeControls />);
  const toggle = screen.getByRole('button');
  expect(toggle).toHaveTextContent('dark');

  rerender(<ThemeControls initialTheme="light" />);
  expect(toggle).toHaveTextContent('light');
  fireEvent.click(toggle);

  expect(toggle).toHaveTextContent('dark');
});
