import { afterEach, expect, test, vi } from 'vitest';

import * as http from '../../../shared/api/http';
import { clearSession, establishSession } from '../../../shared/api/session';
import {
  mapProfile,
  mapSharedMemberProfile,
  profileApi,
  ProfileContractError,
} from './profile-api';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearSession();
});

const profileDto = {
  display_name: 'Current user',
  user_display_name: 'Fallback name',
  user_phone_number: '09123456789',
  member_since: '2026-11-25T20:40:24.364Z',
  avatar: 'https://api.example.test/media/avatar.png',
  bio: 'A short bio',
  skills: 'React, TypeScript, ,',
  resume: 'https://api.example.test/media/current-resume.pdf?download=1',
  theme: 'theme_1' as const,
  theme_mode: 'light' as const,
};

const memberProfileResponse = {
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

test('requests and validates the authenticated current-user profile', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(profileDto);
  const controller = new AbortController();

  await expect(profileApi.current(controller.signal)).resolves.toEqual(profileDto);
  expect(request).toHaveBeenCalledWith('/api/accounts/profile/', {
    auth: 'protected',
    signal: controller.signal,
  });
});

test('patches and validates the current user theme preferences', async () => {
  const preferences = { theme: 'theme_2', theme_mode: 'dark' } as const;
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(preferences);

  await expect(profileApi.updateTheme(preferences.theme, preferences.theme_mode)).resolves.toEqual(
    preferences,
  );
  expect(request).toHaveBeenCalledWith('/api/accounts/profile/template/', {
    method: 'PATCH',
    body: preferences,
    auth: 'protected',
  });
});

test('requests and validates a shared member profile and maps its boards and icons', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(memberProfileResponse);
  const controller = new AbortController();

  const response = await profileApi.member('42', controller.signal);

  expect(response.profile.user_phone_number).toBe('');
  expect(request).toHaveBeenCalledWith('/api/accounts/profile/members/42/', {
    auth: 'protected',
    signal: controller.signal,
  });
  expect(mapSharedMemberProfile(response)).toEqual({
    profile: expect.objectContaining({
      fullName: 'Jordan Lee',
      phoneNumber: '',
      avatarUrl: memberProfileResponse.profile.avatar,
      resume: expect.objectContaining({
        downloadUrl: memberProfileResponse.profile.resume,
      }),
    }),
    sharedBoards: [{ id: '8', name: 'Research Board', iconId: 2, sprintNumber: 4 }],
    publicBoards: [],
  });
});

test('rejects invalid member IDs and malformed shared member responses', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue({
    ...memberProfileResponse,
    shared_boards: [{ id: 8, name: 'Research Board', current_sprint_number: 4 }],
  });

  await expect(profileApi.member('42/other')).rejects.toBeInstanceOf(ProfileContractError);
  expect(request).not.toHaveBeenCalled();

  await expect(profileApi.member('42')).rejects.toBeInstanceOf(ProfileContractError);
});

test('maps optional media URLs, comma-separated skills and API names for the profile view', () => {
  const profile = mapProfile({
    ...profileDto,
    display_name: '',
    avatar: null,
    resume: null,
  });

  expect(profile).toMatchObject({
    fullName: 'Fallback name',
    bio: 'A short bio',
    skills: ['React', 'TypeScript'],
    phoneNumber: '09123456789',
    resume: null,
  });
  expect(profile).not.toHaveProperty('avatarUrl');
  expect(profile.memberSince).toBe(profileDto.member_since);
});

test('maps the resume URL to a display filename and download URL', () => {
  expect(mapProfile(profileDto).resume).toEqual({
    fileName: 'current-resume.pdf',
    uploaded: true,
    downloadUrl: profileDto.resume,
  });
});

test('rejects malformed API profiles and unsafe media protocols', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue({
    ...profileDto,
    avatar: 'javascript:alert(1)',
  });

  await expect(profileApi.current()).rejects.toBeInstanceOf(ProfileContractError);

  request.mockResolvedValue({ ...profileDto, member_since: 'not-a-date' });
  await expect(profileApi.current()).rejects.toBeInstanceOf(ProfileContractError);

  request.mockResolvedValue({ ...profileDto, theme: undefined });
  await expect(profileApi.current()).rejects.toBeInstanceOf(ProfileContractError);
});

test('patches profile details using the supported endpoint fields', async () => {
  const request = vi.spyOn(http, 'apiRequest').mockResolvedValue(profileDto);
  const changes = { display_name: 'Updated name', bio: '' };

  await expect(profileApi.updateDetails(changes)).resolves.toEqual(profileDto);
  expect(request).toHaveBeenCalledWith('/api/accounts/profile/update/', {
    method: 'PATCH',
    body: changes,
    auth: 'protected',
  });
});

test('uploads avatar and resume as authenticated multipart requests', async () => {
  establishSession('synthetic-access');
  const fetch = vi.fn<typeof globalThis.fetch>(async () =>
    Response.json({ detail: 'Uploaded', filename: 'file.bin' }),
  );
  vi.stubGlobal('fetch', fetch);
  const file = new File(['file contents'], 'profile.webp', { type: 'image/webp' });

  await profileApi.updateAvatar(file);
  await profileApi.updateResume(file);

  expect(fetch).toHaveBeenCalledTimes(2);
  const expectedRequests = [
    { path: '/api/accounts/profile/avatar/', field: 'image' },
    { path: '/api/accounts/profile/resume/', field: 'resume' },
  ];
  expectedRequests.forEach(({ path, field }, index) => {
    const [url, init] = fetch.mock.calls[index] ?? [];
    const headers = new Headers(init?.headers);
    expect(url).toBe(path);
    expect(init?.method).toBe('PUT');
    expect(init?.credentials).toBe('include');
    expect(headers.get('Authorization')).toBe('Bearer synthetic-access');
    expect(headers.has('Content-Type')).toBe(false);
    expect(init?.body).toBeInstanceOf(FormData);
    if (!(init?.body instanceof FormData)) throw new Error('Expected multipart form data.');
    expect(init.body.get(field)).toBe(file);
  });
});

test('deletes saved avatar and resume with authenticated bodyless DELETE requests', async () => {
  establishSession('synthetic-access');
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetch);

  await profileApi.deleteAvatar();
  await profileApi.deleteResume();

  expect(fetch).toHaveBeenCalledTimes(2);
  const expectedRequests = ['/api/accounts/profile/avatar/', '/api/accounts/profile/resume/'];
  expectedRequests.forEach((path, index) => {
    const [url, init] = fetch.mock.calls[index] ?? [];
    expect(String(url)).toBe(path);
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBeUndefined();
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer synthetic-access');
  });
});

test('surfaces server errors when deleting saved profile files fails', async () => {
  establishSession('synthetic-access');
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof globalThis.fetch>(async () =>
      Response.json({ detail: 'Profile not found.' }, { status: 404 }),
    ),
  );

  await expect(profileApi.deleteAvatar()).rejects.toMatchObject({
    status: 404,
    message: 'Profile not found.',
  });
});

test('preserves upload validation errors from the server', async () => {
  establishSession('synthetic-access');
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof globalThis.fetch>(async () =>
      Response.json({ detail: 'Invalid image file.' }, { status: 400 }),
    ),
  );

  await expect(
    profileApi.updateAvatar(new File(['invalid'], 'profile.txt', { type: 'text/plain' })),
  ).rejects.toMatchObject({
    status: 400,
    message: 'Invalid image file.',
  });
});

test('downloads protected profile files through the authenticated binary API path', async () => {
  establishSession('synthetic-access');
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () =>
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { 'Content-Type': 'image/png' },
      }),
  );
  vi.stubGlobal('fetch', fetch);

  const result = await profileApi.file(
    'http://api.karboard.fpna.ir/api/accounts/profile/avatar/file/',
  );

  expect(result.type).toBe('image/png');
  const [url, init] = fetch.mock.calls[0] ?? [];
  const headers = new Headers(init?.headers);
  expect(String(url)).toMatch(/\/api\/accounts\/profile\/avatar\/file\/$/);
  expect(headers.get('Authorization')).toBe('Bearer synthetic-access');
  expect(headers.get('Accept')).toBe('*/*');
});

test('downloads shared member files through their authenticated binary endpoints', async () => {
  establishSession('synthetic-access');
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () =>
      new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } }),
  );
  vi.stubGlobal('fetch', fetch);

  await profileApi.file(memberProfileResponse.profile.avatar);

  const [url, init] = fetch.mock.calls[0] ?? [];
  expect(String(url)).toMatch(/\/api\/accounts\/profile\/members\/42\/avatar\/$/);
  expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer synthetic-access');
});

test('downloads a shared board member avatar by member id', async () => {
  establishSession('synthetic-access');
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () =>
      new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/webp' } }),
  );
  vi.stubGlobal('fetch', fetch);

  const result = await profileApi.memberAvatar(42);

  expect(result.type).toBe('image/webp');
  const [url, init] = fetch.mock.calls[0] ?? [];
  expect(String(url)).toMatch(/\/api\/accounts\/profile\/members\/42\/avatar\/$/);
  expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer synthetic-access');
  expect(new Headers(init?.headers).get('Accept')).toBe('*/*');
});

test('rejects an invalid shared member avatar id without fetching', async () => {
  establishSession('synthetic-access');
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal('fetch', fetch);

  await expect(profileApi.memberAvatar('not-a-number')).rejects.toBeInstanceOf(
    ProfileContractError,
  );
  expect(fetch).not.toHaveBeenCalled();
});

test('rejects file URLs outside the documented profile endpoints', async () => {
  await expect(profileApi.file('https://elsewhere.example/private/file/')).rejects.toBeInstanceOf(
    ProfileContractError,
  );
});
