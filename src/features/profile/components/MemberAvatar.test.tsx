import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { createQueryClient } from '../../../shared/api/query-client';
import { clearSession, establishSession } from '../../../shared/api/session';
import { memberProfileHref } from '../lib/member-profile-href';
import { MemberAvatar, MemberAvatarGroup } from './MemberAvatar';

afterEach(() => {
  cleanup();
  clearSession();
  vi.unstubAllGlobals();
});

function stubAvatarFetch(avatarIds: number[]) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const match = /\/api\/accounts\/profile\/members\/(\d+)\/avatar\/$/.exec(String(input));
    if (!match) return Response.json({ detail: 'Not found.' }, { status: 404 });
    return avatarIds.includes(Number(match[1]))
      ? new Response(new Blob(['avatar'], { type: 'image/png' }), {
          headers: { 'Content-Type': 'image/png' },
        })
      : Response.json({ detail: 'Not found.' }, { status: 404 });
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function renderWithQuery(node: ReactNode) {
  return render(<QueryClientProvider client={createQueryClient()}>{node}</QueryClientProvider>);
}

test('loads the shared member avatar and links it to the member profile', async () => {
  establishSession('synthetic-access');
  stubAvatarFetch([42]);
  renderWithQuery(<MemberAvatar userId={42} name="Jordan Lee" />);

  const link = screen.getByRole('link', { name: 'Jordan Lee' });
  expect(link).toHaveAttribute('href', '/users/42');
  await waitFor(() =>
    expect(within(link).getByAltText('')).toHaveAttribute('src', expect.stringMatching(/^blob:/)),
  );
});

test('falls back to initials when the member avatar is unavailable', async () => {
  establishSession('synthetic-access');
  stubAvatarFetch([]);
  renderWithQuery(<MemberAvatar userId={42} name="Jordan Lee" />);

  const link = screen.getByRole('link', { name: 'Jordan Lee' });
  expect(within(link).getByText('JL')).toBeVisible();
  expect(within(link).queryByAltText('')).toBeNull();
});

test('keeps the avatar out of the link when link is disabled', async () => {
  establishSession('synthetic-access');
  stubAvatarFetch([42]);
  renderWithQuery(<MemberAvatar userId={42} name="Jordan Lee" link={false} />);

  expect(screen.queryByRole('link')).toBeNull();
  await waitFor(() =>
    expect(screen.getByAltText('')).toHaveAttribute('src', expect.stringMatching(/^blob:/)),
  );
});

test('renders initials without fetching when no member id is provided', () => {
  establishSession('synthetic-access');
  const fetch = stubAvatarFetch([42]);
  renderWithQuery(<MemberAvatar userId={undefined} name="Jordan Lee" />);

  expect(screen.getByText('JL')).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

test('renders a bounded avatar group with overflow count and profile links', async () => {
  establishSession('synthetic-access');
  stubAvatarFetch([1, 2]);
  renderWithQuery(
    <MemberAvatarGroup
      max={2}
      people={[
        { id: 1, name: 'Ari Owner' },
        { id: 2, name: 'Casey Joiner' },
        { id: 3, name: 'Drew Joiner' },
      ]}
    />,
  );

  expect(screen.getByRole('link', { name: 'Ari Owner' })).toHaveAttribute('href', '/users/1');
  expect(screen.getByRole('link', { name: 'Casey Joiner' })).toHaveAttribute('href', '/users/2');
  expect(screen.queryByRole('link', { name: 'Drew Joiner' })).toBeNull();
  expect(screen.getByText('+1')).toBeVisible();
});

test('renders fallback initials for demo people without an id', () => {
  renderWithQuery(<MemberAvatarGroup people={[{ name: 'Demo Person' }]} />);

  expect(screen.getByText('DP')).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});

test('replaces a broken avatar image with initials', async () => {
  establishSession('synthetic-access');
  stubAvatarFetch([42]);
  renderWithQuery(<MemberAvatar userId={42} name="Jordan Lee" />);

  const link = screen.getByRole('link', { name: 'Jordan Lee' });
  const image = await waitFor(() => within(link).getByAltText(''));
  fireEvent.error(image);

  expect(within(link).getByText('JL')).toBeVisible();
});

test('applies roster colors to the initials fallback', async () => {
  establishSession('synthetic-access');
  stubAvatarFetch([]);
  renderWithQuery(
    <MemberAvatar userId={42} name="Jordan Lee" avatarColor="#7DD3FC" avatarTextColor="#000000" />,
  );

  const link = screen.getByRole('link', { name: 'Jordan Lee' });
  expect(within(link).getByTitle('Jordan Lee')).toHaveStyle({
    backgroundColor: '#7DD3FC',
    color: '#000000',
  });
});

test('routes the signed-in user to /profile and everyone else to /users/:id', () => {
  expect(memberProfileHref(42, '42')).toBe('/profile');
  expect(memberProfileHref(42, '7')).toBe('/users/42');
  expect(memberProfileHref(42, null)).toBe('/users/42');
});

test('shows the signed-in user profile avatar and /profile link instead of the member endpoint', async () => {
  const token = `synthetic.${btoa(JSON.stringify({ user_id: 42 }))}.synthetic`;
  establishSession(token);
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const path = String(input);
    if (path.endsWith('/api/accounts/profile/')) {
      return Response.json({
        display_name: 'Jordan Lee',
        user_display_name: 'Jordan Lee',
        user_phone_number: '',
        member_since: '2026-11-25T20:40:24.364Z',
        avatar: 'http://api.karboard.fpna.ir/api/accounts/profile/avatar/file/',
        bio: '',
        skills: '',
        resume: null,
        theme: 'theme_1',
        theme_mode: 'light',
      });
    }
    if (path.includes('/api/accounts/profile/avatar/file/')) {
      return new Response(new Blob(['avatar'], { type: 'image/png' }), {
        headers: { 'Content-Type': 'image/png' },
      });
    }
    return Response.json({ detail: 'Not found.' }, { status: 404 });
  });
  vi.stubGlobal('fetch', fetch);
  renderWithQuery(<MemberAvatar userId={42} name="Jordan Lee" />);

  const link = screen.getByRole('link', { name: 'Jordan Lee' });
  expect(link).toHaveAttribute('href', '/profile');
  await waitFor(() =>
    expect(within(link).getByAltText('')).toHaveAttribute('src', expect.stringMatching(/^blob:/)),
  );
  expect(
    fetch.mock.calls.some(([input]) => String(input).includes('/api/accounts/profile/members/')),
  ).toBe(false);
});
