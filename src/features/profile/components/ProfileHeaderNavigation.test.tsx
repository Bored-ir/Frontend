import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { HeaderActions } from '../../../shared/ui/navigation/HeaderActions';

test('the header profile menu navigates to the profile route', () => {
  window.history.replaceState({}, '', '/home');
  const onProfile = vi.fn();

  render(
    <HeaderActions
      language="en"
      theme="light"
      surface="solid"
      user={{ name: 'Current user' }}
      onThemeToggle={vi.fn()}
      onLanguageToggle={vi.fn()}
      onProfile={onProfile}
    />,
  );

  fireEvent.click(screen.getAllByRole('button', { name: 'Account menu' })[0]!);
  fireEvent.click(screen.getAllByRole('menuitem', { name: 'View profile' })[0]!);

  expect(window.location.pathname).toBe('/profile');
  expect(onProfile).not.toHaveBeenCalled();
});
