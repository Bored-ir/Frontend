import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { SprintBoardTopbar } from './SprintBoardHeader';

function renderTopbar(canCreate = true) {
  const onCreate = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SprintBoardTopbar
          user={{ name: 'Board member' }}
          apiMode
          boardControls={{
            canCreate,
            searchOpen: false,
            query: '',
            useEmbedding: false,
            myWork: false,
            onQuery: vi.fn(),
            onEmbeddingToggle: vi.fn(),
            onMyWorkChange: vi.fn(),
            onSearchToggle: vi.fn(),
            onCreate,
          }}
          navigationToggleRef={createRef<HTMLButtonElement>()}
          locale="en"
          theme="light"
          navigationOpen={false}
          onNavigation={vi.fn()}
          onTheme={vi.fn()}
          onLocale={vi.fn()}
          onProfile={vi.fn()}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { onCreate, trigger: screen.getByRole('button', { name: 'Create Task' }) };
}

test('the Create Task button invokes the direct create callback', () => {
  const { onCreate, trigger } = renderTopbar();
  expect(
    screen.getByRole('button', { name: 'Open navigation' }).closest('.sprint-topbar-panel'),
  ).toBeInTheDocument();
  expect(screen.getByRole('banner')).toHaveClass('app-header');
  expect(screen.getAllByRole('searchbox')).toHaveLength(1);
  expect(trigger).toHaveClass('sprint-topbar-create', 'board-gradient-button');
  fireEvent.click(trigger);
  expect(onCreate).toHaveBeenCalledOnce();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('the Create Task button is disabled when creation is not allowed', () => {
  const { onCreate, trigger } = renderTopbar(false);
  expect(trigger).toBeDisabled();
  fireEvent.click(trigger);
  expect(onCreate).not.toHaveBeenCalled();
});

test('the sidebar toggle stays inside the shared header panel and page actions render there', () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SprintBoardTopbar
          user={{ name: 'Board member' }}
          navigationToggleRef={createRef<HTMLButtonElement>()}
          locale="en"
          theme="light"
          navigationOpen={false}
          onNavigation={vi.fn()}
          onTheme={vi.fn()}
          onLocale={vi.fn()}
          onProfile={vi.fn()}
          pageActions={<button type="button">Upload CSV</button>}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
  const toggle = screen.getByRole('button', { name: 'Open navigation' });
  expect(toggle.closest('.sprint-topbar-panel')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Upload CSV' }).closest('.sprint-topbar-panel'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
});
