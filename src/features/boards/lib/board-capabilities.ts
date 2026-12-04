import type { BoardMemberDto } from '../api/board-schemas';

export function isBoardAdmin(
  accountId: number | null,
  ownerId: number | undefined,
  roster: BoardMemberDto[] | undefined,
) {
  return (
    accountId !== null &&
    (accountId === ownerId ||
      (roster?.some((member) => member.member_id === accountId && member.role === 'admin') ??
        false))
  );
}

export function boardCapabilities(mode: 'api' | 'demo', manageable = false, archived = false) {
  const management = mode === 'demo' || (manageable && !archived);
  return {
    inviteMembers: mode === 'api' && management,
    taskWrites: management,
    taskCompletion: management,
    listWrites: management,
    checklistManagement: management,
    // Member toggles approved by the maintainer on 2026-11-21; see product/sprint-board.md.
    checklistToggle: true,
    comments: true,
    commentModeration: management,
  };
}
export type BoardCapabilities = ReturnType<typeof boardCapabilities>;
