import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { HeaderActions } from '../../../shared/ui/navigation/HeaderActions';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

afterEach(() => {
  queryClient.clear();
});

test('the header profile menu navigates to the profile route', () => {
  window.history.replaceState({}, '', '/home');
  const onProfile = vi.fn();

  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <HeaderActions
          language="en"
          theme="light"
          surface="solid"
          user={{ name: 'Current user' }}
          onThemeToggle={vi.fn()}
          onLanguageToggle={vi.fn()}
          onProfile={onProfile}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getAllByRole('button', { name: 'Account menu' })[0]!);
  fireEvent.click(screen.getAllByRole('menuitem', { name: 'View profile' })[0]!);

  expect(window.location.pathname).toBe('/profile');
  expect(onProfile).not.toHaveBeenCalled();
});
