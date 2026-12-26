import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { createQueryClient } from '../../../shared/api/query-client';
import { clearSession, establishSession } from '../../../shared/api/session';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { testMembers, testTime } from '../api/board-test-fixtures';
import { BoardHeaderMembers } from './BoardHeaderMembers';

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
});

const owner = {
  member_id: 1,
  display_name: 'Ari Owner',
  avatar: 'https://example.test/ari.webp',
  avatar_color: '#7DD3FC',
  avatar_text_color: '#000000',
  bio: '',
  skills: '',
  role: 'admin',
  role_display: 'Admin',
  joined_at: testTime,
};

type FetchHandler = (input: RequestInfo | URL, init?: RequestInit) => Response | Promise<Response>;

/**
 * Avatar requests are intercepted so invitation tests can keep asserting their own calls.
 * Only ids listed in `avatarIds` resolve to an image; the rest return the contract's 404.
 */
function stubFetch(handler: FetchHandler, avatarIds: number[] = []) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const match = /\/api\/accounts\/profile\/members\/(\d+)\/avatar\/$/.exec(String(input));
    if (match) {
      return avatarIds.includes(Number(match[1]))
        ? new Response(new Blob(['avatar'], { type: 'image/png' }))
        : Response.json({ detail: 'Not found.' }, { status: 404 });
    }
    return handler(input, init);
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function invitationCalls(fetch: ReturnType<typeof stubFetch>) {
  return fetch.mock.calls.filter(([input]) => {
    const path = String(input);
    return path === '/api/boards/42/invitations/' || path === '/api/boards/42/invite-link/';
  });
}

function renderHeader(canInvite = true) {
  establishSession('test-access');
  const data = [
    owner,
    owner,
    ...testMembers,
    { ...owner, member_id: 2, display_name: 'Casey Joiner' },
    { ...owner, member_id: 3, display_name: 'Drew Joiner' },
  ];
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <BoardHeaderMembers
          boardId={42}
          language="en"
          canInvite={canInvite}
          roster={{ data, isError: false, isPending: false, refetch: vi.fn() }}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function openInviteDialog() {
  const invite = screen.getByRole('button', { name: 'Invite' });
  invite.focus();
  fireEvent.click(invite);
  const dialog = within(screen.getByRole('dialog', { name: 'Invite to board' }));
  return {
    input: dialog.getByLabelText('Phone number'),
    send: dialog.getByRole('button', { name: 'Send invitation' }),
  };
}

test('shows fetched member avatars with profile links and falls back to initials', async () => {
  stubFetch(() => Response.json({ detail: 'Not found.' }, { status: 404 }), [1]);
  renderHeader(false);
  const group = within(screen.getByRole('group', { name: 'Board members' }));
  expect(group.getAllByTitle(owner.display_name)).toHaveLength(1);
  const avatar = within(group.getByTitle(owner.display_name));
  await waitFor(() =>
    expect(avatar.getByAltText('')).toHaveAttribute('src', expect.stringMatching(/^blob:/)),
  );
  expect(group.getByRole('link', { name: owner.display_name })).toHaveAttribute('href', '/users/1');
  fireEvent.error(avatar.getByAltText(''));
  expect(avatar.getByText('AO')).toBeVisible();
  expect(within(group.getByTitle('Unassigned member')).getByText('UM')).toBeVisible();
  expect(group.getByTitle('Unassigned member')).toHaveStyle({
    backgroundColor: '#7DD3FC',
    color: '#000000',
  });
  expect(group.getByTitle('Another roster member')).toBeVisible();
  expect(group.getByText('+2')).toBeVisible();
  expect(group.queryByTitle('Casey Joiner')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Invite' })).toBeNull();
});

test('opens a dropdown listing every board member from the overflow button', () => {
  stubFetch(() => Response.json({ detail: 'Not found.' }, { status: 404 }));
  renderHeader(false);

  const trigger = screen.getByRole('button', { name: 'Show all members' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');

  const menu = within(screen.getByRole('menu', { name: 'Show all members' }));
  const items = menu.getAllByRole('menuitem');
  expect(items).toHaveLength(5);
  expect(items[0]).toHaveTextContent('Ari Owner');
  expect(items[1]).toHaveTextContent('Unassigned member');
  expect(items[2]).toHaveTextContent('Another roster member');
  expect(items[3]).toHaveTextContent('Casey Joiner');
  expect(items[4]).toHaveTextContent('Drew Joiner');

  window.history.replaceState({}, '', '/boards/42');
  fireEvent.click(items[3]!);
  expect(window.location.pathname).toBe('/users/2');
});

test('validates before sending, prevents duplicate submissions, and confirms success', async () => {
  let resolveResponse: (response: Response) => void = () => {};
  const response = new Promise<Response>((resolve) => {
    resolveResponse = resolve;
  });
  const fetch = stubFetch(() => response);
  renderHeader();
  const { input, send } = openInviteDialog();
  expect(input).toHaveAttribute('type', 'tel');
  expect(input).toHaveAttribute('inputmode', 'tel');
  fireEvent.change(input, { target: { value: '+989123456789' } });
  fireEvent.click(send);
  expect(input).toHaveAccessibleDescription('Enter an 11-digit phone number starting with 09.');
  expect(invitationCalls(fetch)).toHaveLength(0);

  fireEvent.change(input, { target: { value: '09123456789' } });
  fireEvent.click(send);
  const sending = await screen.findByRole('button', { name: 'Sending…' });
  expect(sending).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  fireEvent.click(sending);
  await waitFor(() => expect(invitationCalls(fetch)).toHaveLength(1));
  expect(fetch).toHaveBeenCalledWith(
    '/api/boards/42/invitations/',
    expect.objectContaining({ method: 'POST', body: '{"phone_number":"09123456789"}' }),
  );

  await act(async () => resolveResponse(Response.json({ invitation_id: 12, status: 'pending' })));
  expect(await screen.findByText('Invitation sent')).toBeVisible();
  expect(screen.queryByRole('dialog', { name: 'Invite to board' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Invite' })).toHaveFocus();
  expect(screen.getByText('+2')).toBeVisible();
});

test.each([
  [400, 'Enter an 11-digit phone number starting with 09.'],
  [403, 'You cannot invite people to this board.'],
  [404, 'The board or an account with this phone number could not be found.'],
  [409, 'This person is already a member or has already been invited.'],
  [503, 'Could not send the invitation. Please try again.'],
])('keeps the number and explains invitation error %s', async (status, message) => {
  const fetch = stubFetch(async () => Response.json({}, { status }));
  renderHeader();
  const { input, send } = openInviteDialog();
  fireEvent.change(input, { target: { value: '09123456789' } });
  fireEvent.click(send);
  if (status === 400) {
    await waitFor(() => expect(input).toHaveAccessibleDescription(message));
  } else {
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  }
  expect(input).toHaveValue('09123456789');
  expect(invitationCalls(fetch)).toHaveLength(1);
});

const linkPath = '/invite/' + 'x'.repeat(43);
const link = { url: window.location.origin + linkPath, expires_at: '2027-01-01T12:00:00Z' };

function openLinks() {
  renderHeader();
  const { input } = openInviteDialog();
  fireEvent.change(input, { target: { value: '09123456789' } });
  fireEvent.click(screen.getByRole('button', { name: 'Invite link' }));
  return screen.getByRole('button', { name: 'Create invite link' });
}

test('creates only on request, preserves the phone draft and selects the returned URL when clipboard fails', async () => {
  const fetch = stubFetch(async () => Response.json(link, { status: 201 }));
  const create = openLinks();
  expect(invitationCalls(fetch)).toHaveLength(0);
  fireEvent.click(create);
  const field = await screen.findByRole('textbox', { name: 'Invitation URL' });
  expect(field).toHaveValue(link.url);
  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
  expect(await screen.findByText(/Copy the selected link/)).toBeVisible();
  expect(field).toHaveFocus();
  expect(field).toHaveProperty('selectionEnd', link.url.length);
  fireEvent.click(screen.getByRole('button', { name: 'By phone' }));
  expect(screen.getByLabelText('Phone number')).toHaveValue('09123456789');
  fireEvent.click(screen.getByRole('button', { name: 'Invite link' }));
  expect(screen.getByRole('textbox')).toHaveValue(link.url);
  expect(invitationCalls(fetch)).toHaveLength(1);
});

test.each([
  [403, {}, 'cannot invite'],
  [404, {}, 'Board not found'],
  [201, { ...link, url: 'https://other.test' + linkPath }, 'different site'],
  [201, { ...link, expires_at: 'yesterday' }, 'invalid invitation'],
  [201, { ...link, url: link.url + '?query' }, 'invalid invitation'],
] as const)('rejects unsafe or failed creation %s %s', async (status, body, message) => {
  stubFetch(async () => Response.json(body, { status }));
  fireEvent.click(openLinks());
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull();
});
