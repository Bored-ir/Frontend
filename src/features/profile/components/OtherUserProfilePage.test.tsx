import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { clearSession, establishSession } from '../../../shared/api/session';
import { OtherUserProfilePage } from './OtherUserProfilePage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

afterEach(() => {
  queryClient.clear();
  vi.unstubAllGlobals();
  clearSession();
  window.history.replaceState({}, '', '/');
});

beforeEach(() => {
  establishSession({ access: 'synthetic-access', refresh: '' });
});

test('loads member profile, protected files and shared board icons from the API', async () => {
  const memberResponse = {
    profile: {
      display_name: 'Jordan Lee',
      user_display_name: 'Jordan Lee',
      member_since: '2026-11-25T20:40:24.364Z',
      avatar: 'http://api.karboard.fpna.ir/api/accounts/profile/members/42/avatar/',
      bio: 'A member bio',
      skills: 'React, TypeScript',
      resume: 'http://api.karboard.fpna.ir/api/accounts/profile/members/42/resume/',
    },
    shared_boards: [{ id: 8, name: 'Research Board', icon_id: 2, current_sprint_number: 4 }],
  };
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const path = String(input);
    if (path.endsWith('/api/boards/notifications/')) return Response.json([]);
    if (path.endsWith('/members/42/avatar/'))
      return new Response(new Blob(['avatar'], { type: 'image/png' }));
    if (path.endsWith('/members/42/resume/'))
      return new Response(new Blob(['resume'], { type: 'application/pdf' }));
    if (path.endsWith('/members/42/')) return Response.json(memberResponse);
    return Response.json({ detail: 'Not found.' }, { status: 404 });
  });
  vi.stubGlobal('fetch', fetch);

  render(
    <QueryClientProvider client={queryClient}>
      <OtherUserProfilePage userId="42" />
    </QueryClientProvider>,
  );

  expect(await screen.findByRole('heading', { name: 'Jordan Lee' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
  expect(await screen.findByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
  expect(await screen.findByText("You're all caught up!")).toBeInTheDocument();
  expect(screen.getByRole('banner')).toBeInTheDocument();
  const sidebar = screen.getByRole('complementary', { name: 'Main navigation' });
  expect(sidebar).toHaveAttribute('data-variant', 'glass');
  expect(sidebar).toHaveClass('profile-page-sidebar');
  expect(sidebar.parentElement).toHaveClass('profile-page-sidebar-shell');
  for (const label of ['Overview', 'My Boards', 'Workspaces', 'Profile']) {
    expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
  }
  for (const label of ['Reports', 'Team', 'Calendar']) {
    expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
  }

  expect(screen.getByText('A member bio')).toBeInTheDocument();
  expect(screen.queryByText('Phone Number')).not.toBeInTheDocument();
  const boardName = screen.getByText('Research Board');
  expect(boardName.parentElement?.querySelector('svg path')).toHaveAttribute(
    'd',
    'm9 7-5 5 5 5m6-10 5 5-5 5',
  );
  const avatar = await screen.findByTitle('Jordan Lee');
  expect(avatar.querySelector('img')?.src).toMatch(/^blob:/);
  expect((await screen.findByRole('link', { name: 'View Resume' })).getAttribute('href')).toMatch(
    /^blob:/,
  );

  const avatarRequest = fetch.mock.calls.find(([input]) =>
    String(input).endsWith('/members/42/avatar/'),
  );
  const resumeRequest = fetch.mock.calls.find(([input]) =>
    String(input).endsWith('/members/42/resume/'),
  );
  expect(new Headers(avatarRequest?.[1]?.headers).get('Authorization')).toBe(
    'Bearer synthetic-access',
  );
  expect(new Headers(resumeRequest?.[1]?.headers).get('Authorization')).toBe(
    'Bearer synthetic-access',
  );
});

test('shows the server access-denied message when the member does not share a board', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () =>
    Response.json({ detail: 'You do not share a board with this member.' }, { status: 403 }),
  );
  vi.stubGlobal('fetch', fetch);

  render(
    <QueryClientProvider client={queryClient}>
      <OtherUserProfilePage userId="42" />
    </QueryClientProvider>,
  );

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Access denied');
  expect(alert).toHaveTextContent('You do not share a board with this member.');
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
});
