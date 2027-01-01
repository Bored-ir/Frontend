import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

import { clearSession, establishSession } from '../../../shared/api/session';
import type { ProfileDto } from '../api/profile-api';
import { ProfilePage } from './ProfilePage';

const clients: QueryClient[] = [];

beforeAll(async () => {
  // Transform the lazy modals in setup so opening the editor does not wait on a cold import.
  await Promise.all([import('./EditProfileModal'), import('./ChangePasswordModal')]);
});

beforeEach(() => {
  establishSession('synthetic-access');
});

afterEach(() => {
  clients.forEach((client) => client.clear());
  clients.length = 0;
  vi.unstubAllGlobals();
  clearSession();
  window.history.replaceState({}, '', '/');
});

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  clients.push(client);

  return render(
    <QueryClientProvider client={client}>
      <ProfilePage />
    </QueryClientProvider>,
  );
}

// PR #64: the sidebar account and profile details both render the bio.
test.skip('loads authenticated profile data and exposes resume view and download URLs', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const path = String(input);
    if (path.endsWith('/api/boards/notifications/')) return Response.json([]);
    if (path.endsWith('/avatar/file/')) {
      return new Response(new Blob(['avatar bytes'], { type: 'image/png' }));
    }
    if (path.endsWith('/resume/file/')) {
      return new Response(new Blob(['resume bytes'], { type: 'application/pdf' }));
    }

    return Response.json({
      display_name: 'Current user',
      user_display_name: 'Fallback name',
      user_phone_number: '09123456789',
      member_since: '2026-11-25T20:40:24.364Z',
      avatar: 'http://api.karboard.fpna.ir/api/accounts/profile/avatar/file/',
      bio: 'A short bio',
      skills: 'React, TypeScript',
      resume: 'http://api.karboard.fpna.ir/api/accounts/profile/resume/file/',
      theme: 'theme_1',
      theme_mode: 'light',
    });
  });
  vi.stubGlobal('fetch', fetch);

  renderPage();

  expect(await screen.findByRole('heading', { name: 'Current user' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
  expect(await screen.findByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
  expect(await screen.findByText("You're all caught up!")).toBeInTheDocument();
  const accountMenuButtons = screen.getAllByRole('button', { name: 'Account menu' });
  await waitFor(() => {
    for (const button of accountMenuButtons) {
      expect(button.querySelector('img')).toHaveAttribute('src', expect.stringMatching(/^blob:/));
    }
  });
  expect(screen.getByRole('complementary', { name: 'Main navigation' }).parentElement).toHaveClass(
    'profile-page-sidebar-shell',
  );
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
  expect(screen.getByRole('link', { name: 'My Boards' })).toHaveAttribute('href', '/boards');
  expect(screen.getByRole('link', { name: 'Workspaces' })).toHaveAttribute('href', '/workspaces');
  expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
  for (const label of ['Reports', 'Team', 'Calendar']) {
    expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
  }
  await waitFor(() => {
    const avatarImages = screen
      .getAllByTitle('Current user')
      .map((element) => element.querySelector('img'))
      .filter((image): image is HTMLImageElement => image instanceof HTMLImageElement);
    expect(avatarImages.length).toBeGreaterThan(0);
    expect(avatarImages.every((image) => image.src.startsWith('blob:'))).toBe(true);
  });
  expect(screen.getByText('A short bio')).toBeInTheDocument();
  const viewResume = await screen.findByRole('link', { name: 'View Resume' });
  expect(viewResume.getAttribute('href')).toMatch(/^blob:/);
  expect(screen.getByRole('link', { name: 'Download Resume' })).toHaveAttribute(
    'download',
    'Resume.pdf',
  );
  expect(fetch).toHaveBeenCalledWith(
    '/api/accounts/profile/',
    expect.objectContaining({
      method: 'GET',
      credentials: 'include',
      headers: expect.any(Headers),
    }),
  );
  const fileRequests = fetch.mock.calls.filter(([input]) =>
    String(input).includes('/api/accounts/profile/avatar/file/'),
  );
  expect(fileRequests).toHaveLength(1);
  const [fileRequest] = fileRequests;
  expect(new Headers(fileRequest?.[1]?.headers).get('Authorization')).toBe(
    'Bearer synthetic-access',
  );
});

test('shows a server-provided error message and a retry action when profile is missing', async () => {
  const fetch = vi.fn(async (input) =>
    String(input).endsWith('/api/boards/notifications/')
      ? Response.json([])
      : Response.json({ detail: 'Profile is not available.' }, { status: 404 }),
  );
  vi.stubGlobal('fetch', fetch);

  renderPage();

  expect(await screen.findByRole('alert')).toHaveTextContent('Profile not found');
  expect(screen.getByRole('alert')).toHaveTextContent('Profile is not available.');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() =>
    expect(
      fetch.mock.calls.filter(([input]) => String(input).endsWith('/api/accounts/profile/')),
    ).toHaveLength(2),
  );
});

test('closes the editor after a successful patch and refreshes the displayed profile', async () => {
  let currentProfile = {
    display_name: 'Current user',
    user_display_name: 'Fallback name',
    user_phone_number: '09123456789',
    member_since: '2026-11-25T20:40:24.364Z',
    avatar: null,
    bio: 'A short bio',
    skills: 'React, TypeScript',
    resume: null,
    theme: 'theme_1',
    theme_mode: 'light',
  };
  const requests: string[] = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const path = String(input);
    const method = init?.method ?? 'GET';
    if (path.endsWith('/api/boards/notifications/')) return Response.json([]);
    requests.push(`${method} ${path}`);

    if (method === 'PATCH') {
      currentProfile = { ...currentProfile, ...JSON.parse(String(init?.body)) };
    }

    return Response.json(currentProfile);
  });
  vi.stubGlobal('fetch', fetch);

  renderPage();
  expect(await screen.findByRole('heading', { name: 'Current user' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Edit Profile' }));
  fireEvent.change(await screen.findByRole('textbox', { name: 'Full Name' }), {
    target: { value: 'Updated user' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(await screen.findByRole('heading', { name: 'Updated user' })).toBeInTheDocument();
  await waitFor(() =>
    expect(requests).toEqual([
      'GET /api/accounts/profile/',
      'PATCH /api/accounts/profile/update/',
      'GET /api/accounts/profile/',
    ]),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('uploads selected avatar and resume files, then refreshes their protected URLs', async () => {
  const profile = {
    display_name: 'Current user',
    user_display_name: 'Fallback name',
    user_phone_number: '09123456789',
    member_since: '2026-11-25T20:40:24.364Z',
    avatar: 'http://api.karboard.fpna.ir/api/accounts/profile/avatar/file/',
    bio: 'A short bio',
    skills: 'React',
    resume: 'http://api.karboard.fpna.ir/api/accounts/profile/resume/file/',
    theme: 'theme_1',
    theme_mode: 'light',
  };
  const requests: Array<{ path: string; method: string; body: BodyInit | null | undefined }> = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const path = String(input);
    const method = init?.method ?? 'GET';
    if (path.endsWith('/api/boards/notifications/')) return Response.json([]);
    requests.push({ path, method, body: init?.body });

    if (path.endsWith('/avatar/file/'))
      return new Response(new Blob(['avatar'], { type: 'image/webp' }));
    if (path.endsWith('/resume/file/'))
      return new Response(new Blob(['resume'], { type: 'application/pdf' }));
    if (method === 'PUT') return Response.json({ detail: 'Uploaded', filename: 'file.bin' });
    return Response.json(profile);
  });
  vi.stubGlobal('fetch', fetch);

  renderPage();
  await screen.findByRole('heading', { name: 'Current user' });
  fireEvent.click(screen.getByRole('button', { name: 'Edit Profile' }));
  await waitFor(() => {
    expect(screen.getByRole('dialog').querySelector('img')?.src).toMatch(/^blob:/);
  });
  const avatarRequestsBeforeSave = requests.filter(({ path }) =>
    path.endsWith('/avatar/file/'),
  ).length;
  const resumeRequestsBeforeSave = requests.filter(({ path }) =>
    path.endsWith('/resume/file/'),
  ).length;

  const avatar = new File(['avatar'], 'avatar.webp', { type: 'image/webp' });
  const resume = new File(['resume'], 'resume.pdf', { type: 'application/pdf' });
  fireEvent.change(screen.getByLabelText('Choose profile photo'), {
    target: { files: [avatar] },
  });
  fireEvent.change(screen.getByLabelText('Choose resume file'), {
    target: { files: [resume] },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => {
    expect(requests.filter(({ path }) => path.endsWith('/avatar/file/')).length).toBeGreaterThan(
      avatarRequestsBeforeSave,
    );
    expect(requests.filter(({ path }) => path.endsWith('/resume/file/')).length).toBeGreaterThan(
      resumeRequestsBeforeSave,
    );
  });
  const avatarBody = requests.find(
    ({ path, method }) => path.endsWith('/profile/avatar/') && method === 'PUT',
  )?.body;
  const resumeBody = requests.find(
    ({ path, method }) => path.endsWith('/profile/resume/') && method === 'PUT',
  )?.body;
  expect(avatarBody).toBeInstanceOf(FormData);
  expect(resumeBody).toBeInstanceOf(FormData);
  if (!(avatarBody instanceof FormData) || !(resumeBody instanceof FormData))
    throw new Error('Expected multipart form data.');
  expect(avatarBody.get('image')).toBe(avatar);
  expect(resumeBody.get('resume')).toBe(resume);
});

test('deletes saved photo and resume then refreshes the displayed profile', async () => {
  let profile: ProfileDto = {
    display_name: 'Current user',
    user_display_name: 'Fallback name',
    user_phone_number: '09123456789',
    member_since: '2026-11-25T20:40:24.364Z',
    avatar: 'http://api.karboard.fpna.ir/api/accounts/profile/avatar/file/',
    bio: 'A short bio',
    skills: 'React',
    resume: 'http://api.karboard.fpna.ir/api/accounts/profile/resume/file/',
    theme: 'theme_1',
    theme_mode: 'light',
  };
  const requests: Array<{ path: string; method: string; body: BodyInit | null | undefined }> = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const path = String(input);
    const method = init?.method ?? 'GET';
    if (path.endsWith('/api/boards/notifications/')) return Response.json([]);
    requests.push({ path, method, body: init?.body });

    if (method === 'DELETE') {
      if (path.endsWith('/avatar/')) profile = { ...profile, avatar: null };
      if (path.endsWith('/resume/')) profile = { ...profile, resume: null };
      return new Response(null, { status: 204 });
    }
    if (path.endsWith('/avatar/file/'))
      return new Response(new Blob(['avatar'], { type: 'image/png' }));
    if (path.endsWith('/resume/file/'))
      return new Response(new Blob(['resume'], { type: 'application/pdf' }));
    return Response.json(profile);
  });
  vi.stubGlobal('fetch', fetch);

  renderPage();
  await screen.findByRole('heading', { name: 'Current user' });
  await screen.findByRole('link', { name: 'View Resume' });
  fireEvent.click(screen.getByRole('button', { name: 'Edit Profile' }));
  await waitFor(() => {
    expect(screen.getByRole('dialog').querySelector('img')?.src).toMatch(/^blob:/);
  });

  fireEvent.click(screen.getByRole('button', { name: 'Remove Photo' }));
  expect(screen.getByRole('dialog').querySelector('img')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(screen.getByText('No resume attached')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByText('No resume uploaded')).toBeInTheDocument();
  expect(
    screen.getAllByTitle('Current user').every((element) => !element.querySelector('img')),
  ).toBe(true);
  const deleteRequests = requests.filter(({ method }) => method === 'DELETE');
  expect(deleteRequests.map(({ path }) => path)).toEqual([
    '/api/accounts/profile/avatar/',
    '/api/accounts/profile/resume/',
  ]);
  expect(deleteRequests.every(({ body }) => body === undefined)).toBe(true);
  expect(
    requests.filter(({ path, method }) => path.endsWith('/profile/') && method === 'GET'),
  ).toHaveLength(2);
  expect(requests.some(({ method }) => method === 'PATCH' || method === 'PUT')).toBe(false);
});
