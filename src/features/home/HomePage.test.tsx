import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HomePage } from './HomePage';
import { HomeIcon } from './home-icons';
import { FavoritesProvider } from '../favorites/favorites';
import { establishSession, clearSession } from '../../shared/api/session';
import { dashboard, recents, profile, workspaceList } from '../../../tests/fixtures/catalog';
let client: QueryClient;
beforeEach(() => {
  localStorage.clear();
  establishSession({ access: 'synthetic-access', refresh: 'synthetic-refresh' });
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      Response.json(
        url.includes('profile')
          ? profile
          : url.includes('/recent/')
            ? recents
            : url.includes('dashboard')
              ? dashboard
              : [workspaceList],
      ),
    ),
  );
});
afterEach(() => {
  client.clear();
  clearSession();
  vi.unstubAllGlobals();
});
function home(onAction = vi.fn(), onCreateWorkspace = vi.fn()) {
  return render(
    <QueryClientProvider client={client}>
      <FavoritesProvider accountId="1">
        <HomePage onAction={onAction} onCreateWorkspace={onCreateWorkspace} language="en" />
      </FavoritesProvider>
    </QueryClientProvider>,
  );
}
test('home keeps shortcut identity and uses actual API counts and navigation callbacks', async () => {
  const action = vi.fn();
  const create = vi.fn();
  home(action, create);
  expect(await screen.findByRole('button', { name: /All Workspaces/ })).toHaveTextContent(
    '1 Workspaces',
  );
  expect(screen.getByRole('button', { name: /My Boards/ })).toHaveTextContent('2 boards');
  fireEvent.click(screen.getByRole('button', { name: /All Workspaces/ }));
  expect(action).toHaveBeenCalledWith({ type: 'workspaces' });
  fireEvent.click(screen.getByRole('button', { name: /Create Workspace/ }));
  expect(create).toHaveBeenCalledOnce();
  expect(await screen.findByText(/Test Member/)).toBeVisible();
});
test('home stars share device preference and count only accessible board IDs', async () => {
  home();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Add to starred boards: Software Engineering' }),
  );
  expect(screen.getByRole('button', { name: /Starred Boards/ })).toHaveTextContent('1 Starred');
  expect(localStorage.getItem('karboard:favorites:v1:1')).toBe('[21]');
  expect(screen.getByText('Saved on this device · Not synced')).toBeVisible();
});
test('network failure is shown without sample records or fake counts', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('offline');
    }),
  );
  home();
  expect(await screen.findAllByText(/Network error/)).toHaveLength(2);
  expect(screen.queryByText('Website Redesign')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /All Workspaces/ })).not.toBeInTheDocument();
});
test('uses a stable folder glyph when the icon code is unknown', () => {
  const { container } = render(<HomeIcon code="not-in-registry" />);
  expect(container.querySelector('path')).toHaveAttribute(
    'd',
    'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  );
});
