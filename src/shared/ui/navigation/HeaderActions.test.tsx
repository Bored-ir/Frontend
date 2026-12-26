import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { HeaderActions } from './HeaderActions';

function renderMenus(theme: 'light' | 'dark' = 'light') {
  render(
    <HeaderActions
      language="fa"
      theme={theme}
      surface="solid"
      user={{ name: 'Tester' }}
      showNotifications={false}
      onThemeToggle={vi.fn()}
      onLanguageToggle={vi.fn()}
    />,
  );
}

function menuRows(menu: HTMLElement) {
  return [...menu.querySelectorAll('button')].map((row) => ({
    label: row.querySelector('span:not(.material-symbol)')?.textContent ?? '',
    icon: row.querySelector('.material-symbol')?.getAttribute('data-symbol') ?? null,
  }));
}

describe('HeaderActions account menus', () => {
  test('header controls invoke language and theme callbacks', () => {
    const onThemeToggle = vi.fn();
    const onLanguageToggle = vi.fn();
    render(
      <HeaderActions
        language="en"
        theme="light"
        surface="solid"
        user={{ name: 'Tester' }}
        showNotifications={false}
        onThemeToggle={onThemeToggle}
        onLanguageToggle={onLanguageToggle}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));
    fireEvent.click(screen.getByRole('button', { name: 'Switch language to Persian' }));

    expect(onThemeToggle).toHaveBeenCalledOnce();
    expect(onLanguageToggle).toHaveBeenCalledOnce();
  });

  test('desktop menu shows only the profile and logout actions', () => {
    renderMenus();
    fireEvent.click(screen.getAllByRole('button', { name: 'منوی حساب کاربری' })[0]!);

    const menu = screen.getByRole('menu', { name: 'منوی حساب کاربری' });
    expect(menuRows(menu)).toEqual([
      { label: 'مشاهدهٔ پروفایل', icon: 'person' },
      { label: 'خروج از حساب کاربری', icon: 'logout' },
    ]);
    expect(screen.getByRole('menuitem', { name: 'مشاهدهٔ پروفایل' })).toBeVisible();
  });

  test('compact menu keeps an icon on every row', () => {
    renderMenus('dark');
    fireEvent.click(screen.getAllByRole('button', { name: 'منوی حساب کاربری' })[1]!);

    const menu = screen.getByRole('menu', { name: 'منوی حساب کاربری' });
    expect(menuRows(menu)).toEqual([
      { label: 'مشاهدهٔ پروفایل', icon: 'person' },
      { label: 'حالت روشن', icon: 'sunny' },
      { label: 'تغییر زبان به انگلیسی', icon: 'translate' },
      { label: 'خروج از حساب کاربری', icon: 'logout' },
    ]);
  });
});
