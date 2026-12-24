import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { testMembers } from '../../boards/api/board-test-fixtures';
import { useBoardMembers } from '../../boards/hooks/useBoardQueries';
import { createQueryClient } from '../../../shared/api/query-client';
import { clearSession, establishSession } from '../../../shared/api/session';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { NotificationPopover } from '../components/NotificationPopover';
import type { Notification } from '../types/notification-types';
import { NotificationsPage } from './NotificationsPage';

const invitation: Notification = {
  id: 31,
  notification_type: 'board_invitation',
  title: 'Invitation to API board',
  message: 'An invitation is waiting.',
  board_id: 42,
  board_name: 'API board',
  invitation_id: 12,
  actor_id: 700,
  actor_name: 'Alex Farrow',
  card_id: null,
  card_title: null,
  created_at: '2026-11-27T10:00:00Z',
  read_at: null,
};
const card: Notification = {
  ...invitation,
  id: 99,
  board_id: null,
  board_name: null,
  invitation_id: null,
  title: 'Server card title',
  message: 'A card needs your attention.',
  notification_type: 'card_assigned',
};
const response = { detail: 'Updated' };

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
});

function expectIconGlyph(button: HTMLElement, glyph: string) {
  const symbol = button.querySelector<HTMLElement>('.material-symbol');
  expect(symbol).toHaveAttribute('aria-hidden', 'true');
  expect(symbol).toHaveAttribute('data-symbol', glyph);
}

function BoardRoster() {
  const roster = useBoardMembers(42);
  return (
    <div aria-label="Roster">{roster.data?.map((member) => member.display_name).join(', ')}</div>
  );
}

function setup(options: { popover?: boolean; boardRoster?: boolean } = {}) {
  establishSession('test-access');
  let resolveResponse: (response: Response) => void = () => {};
  const pending = new Promise<Response>((resolve) => {
    resolveResponse = resolve;
  });
  const requests = { memberReads: 0, listReads: 0, writes: [] as string[] };
  let accepted = false;
  let notifications = [invitation, card];
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url, window.location.origin).pathname;
    if (path === '/api/boards/42/members/' && init.method === 'GET') {
      requests.memberReads++;
      const [member] = testMembers;
      return Response.json(
        accepted && member
          ? [...testMembers, { ...member, member_id: 900, display_name: 'New Observer' }]
          : testMembers,
      );
    }
    if (path === '/api/boards/notifications/' && init.method === 'GET') {
      requests.listReads++;
      return Response.json(notifications);
    }
    expect(init.method).toBe('POST');
    expect(init.body).toBeUndefined();
    requests.writes.push(path);
    if (
      path === '/api/boards/notifications/31/read/' ||
      path === '/api/boards/notifications/99/read/'
    ) {
      notifications = notifications.map((item) =>
        path.endsWith(`/${item.id}/read/`) ? { ...item, read_at: item.created_at } : item,
      );
      return Response.json(response);
    }
    if (
      path === '/api/boards/invitations/12/accept/' ||
      path === '/api/boards/invitations/12/reject/'
    ) {
      const result = await pending;
      accepted = path.endsWith('/accept/') && result.ok;
      return result;
    }
    throw new Error(`Unexpected mock request: ${path}`);
  });
  vi.stubGlobal('fetch', fetch);
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        {options.popover && <NotificationPopover language="en" />}
        <NotificationsPage language="en" />
        {options.boardRoster && <BoardRoster />}
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { resolveResponse, requests };
}

test('maps the title, inviter and board and preserves other notification cards and read IDs', async () => {
  const { requests } = setup();
  expect(await screen.findByText(invitation.title)).toBeVisible();
  expect(screen.getByText('Alex Farrow')).toBeVisible();
  expect(screen.getByText('API board')).toBeVisible();
  expect(screen.getByText('Card Assigned')).toBeVisible();
  expect(screen.getByText(card.message)).toBeVisible();
  expect(screen.getAllByRole('button', { name: 'Accept invitation' })).toHaveLength(1);
  expectIconGlyph(screen.getByRole('button', { name: 'Accept invitation' }), 'check');

  const cardRow = screen.getByRole('button', { name: /A card needs your attention/ });
  fireEvent.click(cardRow);
  fireEvent.click(cardRow);
  await waitFor(() => expect(screen.getByText('1 unread')).toBeVisible());
  expect(requests.writes).toEqual(['/api/boards/notifications/99/read/']);
  await waitFor(() => expect(requests.listReads).toBe(2));
});

test.each(['accept', 'reject'] as const)(
  '%s uses the invitation ID, shares pending state, marks read once and refreshes affected queries',
  async (action) => {
    const { resolveResponse, requests } = setup({ popover: true, boardRoster: true });
    await screen.findByText(invitation.title);
    await waitFor(() =>
      expect(screen.getByLabelText('Roster')).toHaveTextContent('Unassigned member'),
    );
    expect(requests.memberReads).toBe(1);
    expect(requests.listReads).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    const popup = within(await screen.findByRole('dialog', { name: 'Notifications' }));
    const accept = popup.getByRole('button', { name: 'Accept invitation' });
    const reject = popup.getByRole('button', { name: 'Reject invitation' });
    expectIconGlyph(accept, 'check');
    expectIconGlyph(reject, 'close');
    fireEvent.click(action === 'accept' ? accept : reject);
    fireEvent.click(action === 'accept' ? reject : accept);
    await waitFor(() => expect(requests.writes).toEqual([`/api/boards/invitations/12/${action}/`]));
    const actions = screen.getAllByRole('button', {
      name: /^(Accept invitation|Reject invitation)$/,
    });
    expect(actions).toHaveLength(4);
    for (const button of actions) expect(button).toBeDisabled();
    await waitFor(() => expect(requests.listReads).toBe(2));

    await act(async () => resolveResponse(Response.json(response)));
    expect(
      await screen.findByText(action === 'accept' ? 'Invitation accepted' : 'Invitation rejected'),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).toBeNull();
    expect(screen.getByText(action === 'accept' ? 'Accepted' : 'Rejected')).toBeVisible();
    expect(requests.writes).toEqual([
      `/api/boards/invitations/12/${action}/`,
      '/api/boards/notifications/31/read/',
    ]);
    await waitFor(() => expect(requests.listReads).toBe(3));
    if (action === 'accept') {
      await waitFor(() =>
        expect(screen.getByLabelText('Roster')).toHaveTextContent('New Observer'),
      );
      expect(requests.memberReads).toBe(2);
    } else {
      expect(screen.getByLabelText('Roster')).not.toHaveTextContent('New Observer');
      expect(requests.memberReads).toBe(1);
    }
  },
);

test('read invitations can still be answered without a second read POST', async () => {
  const { resolveResponse, requests } = setup();
  await screen.findByText(invitation.title);
  fireEvent.click(screen.getByRole('button', { name: /invited you to join/ }));
  await waitFor(() => expect(screen.getByText('1 unread')).toBeVisible());
  fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }));
  await act(async () => resolveResponse(Response.json(response)));
  await screen.findByText('Invitation accepted');
  expect(requests.writes).toEqual([
    '/api/boards/notifications/31/read/',
    '/api/boards/invitations/12/accept/',
  ]);
});

test.each([
  [410, 'This invitation has expired.', 'Expired'],
  [404, 'This invitation is no longer pending.', 'No longer pending'],
])(
  'refreshes and removes stale actions for %s even if the server keeps the invitation ID',
  async (status, toast, state) => {
    const { resolveResponse, requests } = setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));
    await act(async () => resolveResponse(Response.json({}, { status })));
    await waitFor(() => expect(requests.listReads).toBe(2));
    expect(await screen.findByText(toast)).toBeVisible();
    expect(screen.getByText(state)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject invitation' })).toBeNull();
    expect(requests.writes).toEqual(['/api/boards/invitations/12/accept/']);
  },
);

test('keeps the actions available after a server error', async () => {
  const { resolveResponse, requests } = setup();
  fireEvent.click(await screen.findByRole('button', { name: 'Reject invitation' }));
  await act(async () => resolveResponse(Response.json({}, { status: 503 })));
  expect(
    await screen.findByText('Could not update the invitation. Please try again.'),
  ).toBeVisible();
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Accept invitation' })).toBeEnabled(),
  );
  expect(screen.getByRole('button', { name: 'Reject invitation' })).toBeEnabled();
  expect(requests.writes).toEqual(['/api/boards/invitations/12/reject/']);
});
