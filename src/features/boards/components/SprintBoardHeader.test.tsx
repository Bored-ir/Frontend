import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { SprintBoardTopbar } from './SprintBoardHeader';

test('the existing Create Task button opens both menu actions and dispatches the selected callback', () => {
  const createOne = vi.fn();
  const createCsv = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SprintBoardTopbar
          user={{ name: 'Board member' }}
          apiMode
          boardControls={{
            canCreate: true,
            searchOpen: false,
            query: '',
            useEmbedding: false,
            myWork: false,
            onQuery: vi.fn(),
            onEmbeddingToggle: vi.fn(),
            onMyWorkChange: vi.fn(),
            onSearchToggle: vi.fn(),
            onCreate: createOne,
            onCreateFromCsv: createCsv,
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
  const trigger = screen.getByRole('button', { name: 'Create Task' });
  expect(trigger).toHaveClass('sprint-topbar-create', 'board-gradient-button');
  fireEvent.click(trigger);
  expect(screen.getByRole('menuitem', { name: 'Create one task' })).toBeInTheDocument();
  expect(screen.getByRole('menuitem', { name: 'Create from CSV' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('menuitem', { name: 'Create one task' }));
  expect(createOne).toHaveBeenCalledOnce();
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Create from CSV' }));
  expect(createCsv).toHaveBeenCalledOnce();
});
