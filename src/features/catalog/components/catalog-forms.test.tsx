import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CreateWorkspaceModal } from '../../home/home';
import { CreateBoardModal } from './CreateBoardModal';
import { CatalogState } from './CatalogState';
import { ApiHttpError } from '../../../shared/api/http';
import { establishSession, clearSession } from '../../../shared/api/session';
import { workspaceList } from '../../../../tests/fixtures/catalog';
let client: QueryClient;
beforeEach(() => {
  establishSession({ access: 'synthetic-access', refresh: 'synthetic-refresh' });
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
});
afterEach(() => {
  cleanup();
  client.clear();
  clearSession();
  vi.unstubAllGlobals();
});
test('workspace dialog retains input and field errors after rejection; duplicate submission is blocked', async () => {
  let reject: ((reason: Error) => void) | undefined;
  const create = vi.fn(
    () =>
      new Promise<void>((_resolve, fail) => {
        reject = fail;
      }),
  );
  const close = vi.fn();
  render(<CreateWorkspaceModal open language="en" onClose={close} onCreate={create} />);
  fireEvent.change(screen.getByLabelText('Workspace Name'), { target: { value: ' Research ' } });
  fireEvent.submit(screen.getByLabelText('Workspace Name').closest('form') ?? document.body);
  fireEvent.submit(screen.getByLabelText('Workspace Name').closest('form') ?? document.body);
  expect(create).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Create Workspace' })).toBeDisabled();
  reject?.(new ApiHttpError(400, 'Name taken', { name: ['Use another name.'] }));
  expect(await screen.findByText('Use another name.')).toBeVisible();
  expect(screen.getByLabelText('Workspace Name')).toHaveValue(' Research ');
  expect(close).not.toHaveBeenCalled();
});
test('board dialog preselects workspace, submits supported fields, and preserves input after 403', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) =>
    String(input).includes('/create/')
      ? Response.json({ detail: 'Only workspace owners may create boards.' }, { status: 403 })
      : Response.json([workspaceList]),
  );
  vi.stubGlobal('fetch', fetch);
  const created = vi.fn();
  const closed = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <CreateBoardModal
        open
        workspaceId={10}
        language="en"
        onClose={closed}
        onCreated={created}
        onCreateWorkspace={vi.fn()}
      />
    </QueryClientProvider>,
  );
  await screen.findByRole('option', { name: workspaceList.name });
  fireEvent.change(screen.getByLabelText('BOARD NAME'), { target: { value: 'Research board' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create Board' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Only workspace owners');
  expect(screen.getByLabelText('BOARD NAME')).toHaveValue('Research board');
  expect(screen.getByLabelText('WORKSPACE')).toHaveValue('10');
  expect(created).not.toHaveBeenCalled();
  expect(closed).not.toHaveBeenCalled();
  const call = fetch.mock.calls.find(([url]) => String(url).includes('/create/'));
  expect(JSON.parse(String(call?.[1]?.body))).toEqual({
    workspace_id: 10,
    name: 'Research board',
    description: '',
    category: '',
    icon_id: 1,
    sprint_duration_days: 14,
  });
});
test('no workspace offers a working workspace creation path and missing/forbidden resources stay distinct', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json([])),
  );
  const createWorkspace = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <CreateBoardModal
        open
        language="en"
        onClose={vi.fn()}
        onCreated={vi.fn()}
        onCreateWorkspace={createWorkspace}
      />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Create Workspace' }));
  expect(createWorkspace).toHaveBeenCalledOnce();
  expect(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Board' }),
  ).toBeDisabled();
  cleanup();
  render(<CatalogState language="en" error={new ApiHttpError(403, 'No permission', null)} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Access denied');
  cleanup();
  render(<CatalogState language="en" error={new ApiHttpError(404, 'Missing', null)} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Not found');
});
test('trimmed empty names show validation and do not submit', async () => {
  const create = vi.fn();
  render(<CreateWorkspaceModal open language="en" onClose={vi.fn()} onCreate={create} />);
  fireEvent.change(screen.getByLabelText('Workspace Name'), { target: { value: '  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create Workspace' }));
  await waitFor(() => expect(screen.getByText('Enter a name of 1–150 characters.')).toBeVisible());
  expect(create).not.toHaveBeenCalled();
});
