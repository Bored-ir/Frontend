import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import { SidebarPreviewPage } from './SidebarPreviewPage';
import { readPreviewState } from './preview-data';

test('untrusted URL options fall back to known preview states', () => {
  window.localStorage.setItem('tak-ray-theme', 'light');
  window.history.replaceState(
    {},
    '',
    '/ui-kit-sidebars?variant=unknown&view=unknown&workspace=unknown&theme=unknown',
  );
  expect(readPreviewState()).toEqual({
    variant: 'minimal',
    theme: 'light',
    view: 'board',
    workspace: 'core',
    rtl: false,
    mobile: false,
  });
});

test('workspace changes replace sprint context and progress without losing the selected view', () => {
  window.history.replaceState({}, '', '/ui-kit-sidebars?variant=context&view=retro');
  render(<SidebarPreviewPage />);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '8');
  fireEvent.click(screen.getByRole('button', { name: 'Workspace: Core Team' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Acme Core Engine' }));
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '8');
  expect(screen.getByRole('link', { name: 'Retrospective' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(readPreviewState()).toMatchObject({ workspace: 'acme', view: 'retro' });
});

test('preview theme restores the document and never changes the saved preference', () => {
  window.history.replaceState({}, '', '/ui-kit-sidebars?theme=dark');
  document.documentElement.dataset.theme = 'light';
  document.documentElement.style.colorScheme = 'light';
  window.localStorage.setItem('tak-ray-theme', 'light');
  const { unmount } = render(<SidebarPreviewPage />);
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  fireEvent.click(screen.getByRole('button', { name: 'Light mode' }));
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(document.documentElement.style.colorScheme).toBe('light');
  expect(readPreviewState()).toMatchObject({ theme: 'light' });
  fireEvent.click(screen.getByRole('button', { name: /Layered Surfaces/ }));
  expect(readPreviewState()).toMatchObject({ variant: 'layered', theme: 'light' });
  fireEvent.click(screen.getByRole('button', { name: 'Dark mode' }));
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
  expect(
    screen.getByRole('menuitem', { name: 'Sign out (unavailable in preview)' }),
  ).toBeDisabled();
  expect(window.localStorage.getItem('tak-ray-theme')).toBe('light');
  unmount();
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(document.documentElement.style.colorScheme).toBe('light');
});
