import { z } from 'zod/mini';
import { ApiError, apiRequest } from '../../../shared/api/http';
import { invitationToken } from '../../../shared/hooks/usePathname';
import { dateTime, integerId } from './board-schemas';

const created = z.object({ url: z.string(), expires_at: dateTime });
const accepted = z.object({
  detail: z.string().check(z.minLength(1)),
  board_id: z.int().check(z.positive()),
});
export class InvitationOriginError extends Error {}

function invalidResponse() {
  return new ApiError('Invalid invitation response.', 502, 'invalid-response');
}

const post = { method: 'POST', auth: 'protected' } as const;

export async function createInviteLink(boardId: number) {
  const result = created.safeParse(
    await apiRequest(`/api/boards/${integerId.parse(boardId)}/invite-link/`, post),
  );
  if (!result.success) throw invalidResponse();
  const { url } = result.data;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw invalidResponse();
  }
  if (!invitationToken(parsed.pathname) || url !== parsed.origin + parsed.pathname)
    throw invalidResponse();
  if (parsed.origin !== window.location.origin) throw new InvitationOriginError();
  return result.data;
}

export async function acceptInviteLink(path: string, signal: AbortSignal) {
  const token = invitationToken(path);
  if (!token) throw new ApiError('Invalid invitation.', 404);
  const result = accepted.safeParse(
    await apiRequest(`/api/boards/invite-links/${token}/accept/`, { ...post, signal }),
  );
  if (!result.success) throw invalidResponse();
  return result.data.board_id;
}
