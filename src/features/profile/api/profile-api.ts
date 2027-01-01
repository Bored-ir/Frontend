import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod/mini';
import { getApiBaseUrl } from '../../../shared/config/env';
import {
  applyProfileTheme,
  cacheProfilePreferences,
  readTrelloPreference,
  storeTrelloPreference,
  type ProfileTheme,
  type ServerProfileTheme,
  type Theme,
} from '../../../shared/config/theme';
import {
  ApiError,
  apiRequest,
  messageFromApiBody,
  type ApiErrorBody,
} from '../../../shared/api/http';
import { getAccessToken, getSession, privateKey, useSession } from '../../../shared/api/session';
import type { ProfileEditValues, SharedBoard, UserProfile } from '../types/profile';

const profileThemeSchema = z.object({
  theme: z.enum(['theme_1', 'theme_2', 'theme_3']),
  theme_mode: z.enum(['light', 'dark']),
});

const profileSchema = z.object({
  display_name: z.string(),
  user_display_name: z.string(),
  user_phone_number: z.string(),
  member_since: z.iso.datetime({ offset: true }),
  avatar: z.nullable(z.url({ protocol: /^https?$/ })),
  bio: z.string(),
  skills: z.string(),
  resume: z.nullable(z.url({ protocol: /^https?$/ })),
  theme: z.enum(['theme_1', 'theme_2', 'theme_3']),
  theme_mode: z.enum(['light', 'dark']),
});
const memberProfileSchema = z.extend(profileSchema, {
  user_phone_number: z._default(z.optional(z.string()), ''),
  theme: z._default(z.optional(z.enum(['theme_1', 'theme_2', 'theme_3'])), 'theme_1'),
  theme_mode: z._default(z.optional(z.enum(['light', 'dark'])), 'light'),
});
const memberBoardSchema = z.object({
  id: z.int().check(z.nonnegative()),
  name: z.string(),
  icon_id: z.int(),
  current_sprint_number: z.int().check(z.nonnegative()),
});
const memberProfileResponseSchema = z.object({
  profile: memberProfileSchema,
  shared_boards: z.array(memberBoardSchema),
  public_boards: z._default(z.optional(z.array(memberBoardSchema)), []),
});
const memberIdSchema = z.pipe(
  z.string().check(z.regex(/^\d+$/)),
  z.pipe(z.transform(Number), z.int().check(z.positive())),
);
const profileUpdateSchema = z.object({
  display_name: z.optional(z.string().check(z.trim(), z.minLength(1))),
  bio: z.optional(z.string()),
  skills: z.optional(z.string()),
});
const uploadResponseSchema = z.object({
  detail: z.string(),
  filename: z.string(),
});

export type ProfileDto = z.infer<typeof profileSchema>;
export type MemberProfileDto = z.infer<typeof memberProfileResponseSchema>;
type ProfileDetailsUpdate = z.infer<typeof profileUpdateSchema>;
type ProfileSaveVariables = {
  values: ProfileEditValues;
  profile: UserProfile;
  revision: number;
};
type BlobUrlStore = {
  url: string;
  listeners: Set<() => void>;
};

const blobUrlStores = new WeakMap<Blob, BlobUrlStore>();

function subscribeToBlobUrl(blob: Blob, listener: () => void) {
  let store = blobUrlStores.get(blob);
  if (!store) {
    store = { url: URL.createObjectURL(blob), listeners: new Set() };
    blobUrlStores.set(blob, store);
  }
  store.listeners.add(listener);
  listener();

  return () => {
    const currentStore = blobUrlStores.get(blob);
    if (!currentStore) return;
    currentStore.listeners.delete(listener);
    if (currentStore.listeners.size === 0) {
      URL.revokeObjectURL(currentStore.url);
      blobUrlStores.delete(blob);
    }
  };
}

function parseMemberProfile(value: unknown): MemberProfileDto {
  const result = memberProfileResponseSchema.safeParse(value);
  if (!result.success) throw new ProfileContractError();
  return result.data;
}

function getBlobUrl(blob: Blob) {
  return blobUrlStores.get(blob)?.url ?? null;
}

function decodeFileName(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function profileQueryKey(revision: number) {
  return [...privateKey(revision), 'profile'] as const;
}

function profileFileQueryKey(revision: number, url: string | undefined) {
  return [...privateKey(revision), 'profile-file', url] as const;
}

function memberAvatarQueryKey(revision: number, userId: string | undefined) {
  return [...privateKey(revision), 'member-avatar', userId] as const;
}

function parseProfile(value: unknown): ProfileDto {
  const result = profileSchema.safeParse(value);
  if (!result.success) throw new ProfileContractError();
  return result.data;
}

function parseUploadResponse(value: unknown) {
  const result = uploadResponseSchema.safeParse(value);
  if (!result.success) throw new ProfileContractError();
  return result.data;
}

function profileFilePath(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ProfileContractError();
  }

  const allowedPath =
    url.pathname === '/api/accounts/profile/avatar/file/' ||
    url.pathname === '/api/accounts/profile/resume/file/' ||
    /^\/api\/accounts\/profile\/members\/\d+\/(?:avatar|resume)\/$/.test(url.pathname);
  const apiBaseUrl = getApiBaseUrl();
  const apiBase = apiBaseUrl ? new URL(apiBaseUrl) : null;
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    (apiBase && (url.hostname !== apiBase.hostname || url.port !== apiBase.port)) ||
    !allowedPath
  ) {
    throw new ProfileContractError();
  }

  return `${url.pathname}${url.search}`;
}

export function mapProfile(dto: ProfileDto): UserProfile {
  const resumePath = dto.resume ? new URL(dto.resume).pathname : '';
  const encodedFileName = resumePath.split('/').pop() ?? '';
  const decodedFileName = decodeFileName(encodedFileName);
  const fileName = /\.(pdf|doc|docx)$/i.test(decodedFileName) ? decodedFileName : 'Resume.pdf';

  return {
    fullName: dto.display_name.trim() || dto.user_display_name.trim() || 'Account',
    ...(dto.avatar ? { avatarUrl: dto.avatar } : {}),
    bio: dto.bio,
    skills: dto.skills
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean),
    memberSince: dto.member_since,
    phoneNumber: dto.user_phone_number,
    resume: dto.resume
      ? {
          fileName,
          uploaded: true,
          downloadUrl: dto.resume,
        }
      : null,
  };
}

export function mapSharedMemberProfile(dto: MemberProfileDto): {
  profile: UserProfile;
  sharedBoards: SharedBoard[];
  publicBoards: SharedBoard[];
} {
  const mapBoard = (board: MemberProfileDto['shared_boards'][number]): SharedBoard => ({
    id: String(board.id),
    name: board.name,
    iconId: board.icon_id,
    sprintNumber: board.current_sprint_number,
  });

  return {
    profile: mapProfile({ ...dto.profile, user_phone_number: '' }),
    sharedBoards: dto.shared_boards.map(mapBoard),
    publicBoards: dto.public_boards.map(mapBoard),
  };
}

export class ProfileContractError extends Error {
  constructor() {
    super('The profile response does not match the API contract.');
    this.name = 'ProfileContractError';
  }
}

/**
 * Protected binary reads (profile avatar/resume and shared member avatars) share the same
 * bearer-authenticated, session-scoped fetch. The browser cannot attach the token to an <img>.
 */
async function fetchProfileBlob(path: string, signal?: AbortSignal): Promise<Blob> {
  const token = getAccessToken();
  if (!token) throw new ApiError('Please log in to continue.', 401);

  const revision = getSession().revision;
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    credentials: 'include',
    cache: 'no-store',
    headers: { Accept: '*/*', Authorization: `Bearer ${token}` },
    ...(signal ? { signal } : {}),
  });
  if (getSession().revision !== revision) throw new DOMException('Session changed', 'AbortError');

  if (!response.ok) {
    const raw = await response.text();
    let body: ApiErrorBody | null = null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
        body = parsed as ApiErrorBody;
    } catch {
      // Keep the status-based message when the API returns a non-JSON error body.
    }
    throw new ApiError(
      messageFromApiBody(body, `Request failed (${response.status}).`),
      response.status,
      'http',
      body,
    );
  }

  const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!contentType || contentType === 'application/json' || contentType.endsWith('+json'))
    throw new ApiError(
      'The server returned an invalid file response.',
      response.status,
      'invalid-response',
    );

  return response.blob();
}

export const profileApi = {
  async current(signal?: AbortSignal): Promise<ProfileDto> {
    return parseProfile(
      await apiRequest('/api/accounts/profile/', {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    );
  },
  async updateTheme(theme: ServerProfileTheme, theme_mode: Theme) {
    const body = profileThemeSchema.parse({ theme, theme_mode });
    const result = profileThemeSchema.safeParse(
      await apiRequest('/api/accounts/profile/template/', {
        method: 'PATCH',
        body,
        auth: 'protected',
      }),
    );
    if (!result.success) throw new ProfileContractError();
    return result.data;
  },
  async member(userId: string, signal?: AbortSignal): Promise<MemberProfileDto> {
    const parsedId = memberIdSchema.safeParse(userId);
    if (!parsedId.success) throw new ProfileContractError();
    return parseMemberProfile(
      await apiRequest(`/api/accounts/profile/members/${parsedId.data}/`, {
        auth: 'protected',
        ...(signal ? { signal } : {}),
      }),
    );
  },
  async updateDetails(changes: ProfileDetailsUpdate): Promise<ProfileDto> {
    const body = profileUpdateSchema.parse(changes);
    if (Object.keys(body).length === 0) throw new ProfileContractError();
    return parseProfile(
      await apiRequest('/api/accounts/profile/update/', {
        method: 'PATCH',
        body,
        auth: 'protected',
      }),
    );
  },
  async updateAvatar(file: File) {
    const body = new FormData();
    body.append('image', file);
    return parseUploadResponse(
      await apiRequest('/api/accounts/profile/avatar/', {
        method: 'PUT',
        body,
        auth: 'protected',
      }),
    );
  },
  async deleteAvatar(): Promise<void> {
    await apiRequest('/api/accounts/profile/avatar/', {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  async updateResume(file: File) {
    const body = new FormData();
    body.append('resume', file);
    return parseUploadResponse(
      await apiRequest('/api/accounts/profile/resume/', {
        method: 'PUT',
        body,
        auth: 'protected',
      }),
    );
  },
  async deleteResume(): Promise<void> {
    await apiRequest('/api/accounts/profile/resume/', {
      method: 'DELETE',
      auth: 'protected',
    });
  },
  async file(url: string, signal?: AbortSignal): Promise<Blob> {
    return fetchProfileBlob(profileFilePath(url), signal);
  },
  async memberAvatar(userId: string | number, signal?: AbortSignal): Promise<Blob> {
    const parsedId = memberIdSchema.safeParse(String(userId));
    if (!parsedId.success) throw new ProfileContractError();
    return fetchProfileBlob(`/api/accounts/profile/members/${parsedId.data}/avatar/`, signal);
  },
};

function useProfileQuery(enabled: boolean) {
  const session = useSession();
  return useQuery({
    queryKey: profileQueryKey(session.revision),
    queryFn: ({ signal }) => profileApi.current(signal),
    enabled: enabled && session.status === 'authenticated',
  });
}

export function useProfile() {
  return useProfileQuery(true);
}

export function useProfileTemplate() {
  const session = useSession();
  const [localTheme, setLocalTheme] = useState<{ accountId: string; trello: boolean }>();
  const trello =
    localTheme && localTheme.accountId === session.accountId
      ? localTheme.trello
      : readTrelloPreference(session.accountId);
  const queryClient = useQueryClient();
  const profile = useProfile();
  const queryKey = profileQueryKey(session.revision);
  const mutation = useMutation({
    mutationFn: ({
      theme,
      theme_mode,
      revision,
    }: {
      theme: ServerProfileTheme;
      theme_mode: Theme;
      revision: number;
    }) => {
      const currentSession = getSession();
      if (currentSession.revision !== revision || currentSession.status !== 'authenticated')
        throw new DOMException('Session changed', 'AbortError');
      return profileApi.updateTheme(theme, theme_mode);
    },
    onMutate: async (preferences) => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      const previous = queryClient.getQueryData<ProfileDto>(queryKey);
      if (previous) queryClient.setQueryData(queryKey, { ...previous, ...preferences });
      return { previous, revision: session.revision };
    },
    onError: (_error, _preferences, context) => {
      if (!context || getSession().revision !== context.revision || !context.previous) return;
      queryClient.setQueryData(queryKey, context.previous);
    },
    onSuccess: (preferences, _variables, context) => {
      if (!context || getSession().revision !== context.revision) return;
      queryClient.setQueryData<ProfileDto>(queryKey, (current) =>
        current ? { ...current, ...preferences } : current,
      );
    },
  });
  const profileTheme: ProfileTheme = trello ? 'trello' : (profile.data?.theme ?? 'theme_1');

  function selectTrello(accountId: string, selected: boolean) {
    storeTrelloPreference(accountId, selected);
    setLocalTheme({ accountId, trello: selected });
  }

  useEffect(() => {
    applyProfileTheme(profileTheme);
    if (profile.data)
      cacheProfilePreferences(session.accountId, profile.data.theme, profile.data.theme_mode);
    return () => {
      if (getSession().status !== 'authenticated') applyProfileTheme('theme_1');
    };
  }, [profileTheme, profile.data, session.accountId, session.revision]);

  return {
    profileTheme,
    themeMode: profile.data?.theme_mode,
    isReady: Boolean(profile.data),
    isLoading: profile.isPending,
    isError: profile.isError,
    error: profile.error,
    isUpdating: mutation.isPending,
    update: async (theme: ProfileTheme, theme_mode: Theme) => {
      const { accountId, revision } = session;
      if (!profile.data || !accountId) throw new Error('Profile preferences are unavailable.');
      if (theme === 'trello') {
        if (theme_mode !== profile.data.theme_mode) {
          await mutation.mutateAsync({ theme: profile.data.theme, theme_mode, revision });
        }
        if (getSession().revision === revision) selectTrello(accountId, true);
        return;
      }
      if (trello && theme === profile.data.theme && theme_mode === profile.data.theme_mode) {
        selectTrello(accountId, false);
        return;
      }
      await mutation.mutateAsync({ theme, theme_mode, revision });
      if (trello && getSession().revision === revision) selectTrello(accountId, false);
    },
  };
}

export function useSharedMemberProfile(userId: string) {
  const session = useSession();
  return useQuery({
    queryKey: [...privateKey(session.revision), 'member-profile', userId],
    queryFn: ({ signal }) => profileApi.member(userId, signal),
    enabled: session.status === 'authenticated',
  });
}

function useBlobUrl(blob: Blob | undefined) {
  const subscribe = useCallback(
    (listener: () => void) => (blob ? subscribeToBlobUrl(blob, listener) : () => {}),
    [blob],
  );
  const getSnapshot = useCallback(() => (blob ? getBlobUrl(blob) : null), [blob]);
  return useSyncExternalStore(subscribe, getSnapshot, () => null) ?? undefined;
}

export function useProfileFile(value: string | null | undefined) {
  const session = useSession();
  const url = value ?? undefined;
  const query = useQuery({
    queryKey: profileFileQueryKey(session.revision, url),
    queryFn: ({ signal }) => {
      if (!url) throw new ProfileContractError();
      return profileApi.file(url, signal);
    },
    enabled: session.status === 'authenticated' && Boolean(url),
  });
  return {
    ...query,
    fileUrl: useBlobUrl(session.status === 'authenticated' ? query.data : undefined),
  };
}

/**
 * Board member avatar. When the member is the signed-in user, it uses the user's own profile
 * avatar instead of the shared-member endpoint. A 403/404 response means the member has no shared
 * avatar, so the caller falls back to the default initials avatar instead of surfacing an error.
 */
export function useMemberAvatar(userId: string | number | undefined) {
  const session = useSession();
  const id = userId?.toString();
  const isSelf = id === session.accountId;
  const profile = useProfileQuery(isSelf);
  const selfAvatar = useProfileFile(isSelf ? profile.data?.avatar : undefined);
  const query = useQuery({
    queryKey: memberAvatarQueryKey(session.revision, id),
    queryFn: ({ signal }) => {
      if (!id) throw new ProfileContractError();
      return profileApi.memberAvatar(id, signal);
    },
    enabled: session.status === 'authenticated' && Boolean(id) && !isSelf,
  });
  const memberUrl = useBlobUrl(session.status === 'authenticated' ? query.data : undefined);
  return { avatarUrl: isSelf ? selfAvatar.fileUrl : memberUrl };
}

export function useUpdateProfile(profile: UserProfile) {
  const session = useSession();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({ values, profile: originalProfile, revision }: ProfileSaveVariables) => {
      function ensureSameSession() {
        const currentSession = getSession();
        if (currentSession.revision !== revision || currentSession.status !== 'authenticated') {
          throw new DOMException('Session changed', 'AbortError');
        }
      }

      ensureSameSession();
      const skills = values.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean)
        .join(', ');
      const changes: ProfileDetailsUpdate = {};

      if (values.fullName.trim() !== originalProfile.fullName.trim())
        changes.display_name = values.fullName.trim();
      if (values.bio.trim() !== originalProfile.bio.trim()) changes.bio = values.bio.trim();
      if (skills !== originalProfile.skills.join(', ')) changes.skills = skills;

      if (Object.keys(changes).length > 0) {
        ensureSameSession();
        await profileApi.updateDetails(changes);
      }
      if (values.avatarFile) {
        ensureSameSession();
        await profileApi.updateAvatar(values.avatarFile);
      } else if (values.avatarRemoved && originalProfile.avatarUrl) {
        ensureSameSession();
        await profileApi.deleteAvatar();
      }
      if (values.resumeFile) {
        ensureSameSession();
        await profileApi.updateResume(values.resumeFile);
      } else if (values.resumeRemoved && originalProfile.resume) {
        ensureSameSession();
        await profileApi.deleteResume();
      }
      ensureSameSession();
    },
    onSettled: async (_data, error, variables) => {
      const { revision, profile: previous, values } = variables;
      if (getSession().revision !== revision) return;
      const profileKey = profileQueryKey(revision);
      await queryClient.invalidateQueries(
        { queryKey: profileKey, exact: true },
        { throwOnError: !error },
      );
      if (getSession().revision !== revision) return;
      const current = queryClient.getQueryData<ProfileDto>(profileKey);
      const changedFiles = [
        ...(values.avatarFile || values.avatarRemoved
          ? [{ previousUrl: previous.avatarUrl, currentUrl: current?.avatar }]
          : []),
        ...(values.resumeFile || values.resumeRemoved
          ? [{ previousUrl: previous.resume?.downloadUrl, currentUrl: current?.resume }]
          : []),
      ];
      await Promise.all(
        changedFiles.map(async ({ previousUrl, currentUrl }) => {
          if (!previousUrl) return;
          const filter = { queryKey: profileFileQueryKey(revision, previousUrl), exact: true };
          // New URLs fetch on subscription. Replacements can keep the existing file URL.
          if (previousUrl === currentUrl) {
            await queryClient.invalidateQueries(filter, { throwOnError: !error });
          } else {
            queryClient.removeQueries(filter);
          }
        }),
      );
    },
  });

  function save(values: ProfileEditValues) {
    return mutation.mutateAsync({ values, profile, revision: session.revision });
  }

  return { save };
}
