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
  bio: '',
  skills: '',
  role: 'admin',
  role_display: 'Admin',
  joined_at: testTime,
};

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

test('shows three unique avatars and counts the rest, with initials for missing and broken images', () => {
  renderHeader(false);
  const group = within(screen.getByRole('group', { name: 'Board members' }));
  expect(group.getAllByTitle(owner.display_name)).toHaveLength(1);
  const avatar = within(group.getByTitle(owner.display_name));
  const image = avatar.getByAltText('');
  expect(image).toHaveAttribute('src', owner.avatar);
  fireEvent.error(image);
  expect(avatar.getByText('AO')).toBeVisible();
  expect(within(group.getByTitle('Unassigned member')).getByText('UM')).toBeVisible();
  expect(group.getByTitle('Another roster member')).toBeVisible();
  expect(group.getByText('+2')).toBeVisible();
  expect(group.queryByTitle('Casey Joiner')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Invite' })).toBeNull();
});

test('validates before sending, prevents duplicate submissions, and confirms success', async () => {
  let resolveResponse: (response: Response) => void = () => {};
  const response = new Promise<Response>((resolve) => {
    resolveResponse = resolve;
  });
  const fetch = vi.fn(() => response);
  vi.stubGlobal('fetch', fetch);
  renderHeader();
  const { input, send } = openInviteDialog();
  expect(input).toHaveAttribute('type', 'tel');
  expect(input).toHaveAttribute('inputmode', 'tel');
  fireEvent.change(input, { target: { value: '+989123456789' } });
  fireEvent.click(send);
  expect(input).toHaveAccessibleDescription('Enter an 11-digit phone number starting with 09.');
  expect(fetch).not.toHaveBeenCalled();

  fireEvent.change(input, { target: { value: '09123456789' } });
  fireEvent.click(send);
  const sending = await screen.findByRole('button', { name: 'Sending…' });
  expect(sending).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  fireEvent.click(sending);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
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
  const fetch = vi.fn(async () => Response.json({}, { status }));
  vi.stubGlobal('fetch', fetch);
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
  expect(fetch).toHaveBeenCalledTimes(1);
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
  const fetch = vi.fn(async () => Response.json(link, { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  const create = openLinks();
  expect(fetch).not.toHaveBeenCalled();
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
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([
  [403, {}, 'cannot invite'],
  [404, {}, 'Board not found'],
  [201, { ...link, url: 'https://other.test' + linkPath }, 'different site'],
  [201, { ...link, expires_at: 'yesterday' }, 'invalid invitation'],
  [201, { ...link, url: link.url + '?query' }, 'invalid invitation'],
] as const)('rejects unsafe or failed creation %s %s', async (status, body, message) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(body, { status })),
  );
  fireEvent.click(openLinks());
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull();
});
