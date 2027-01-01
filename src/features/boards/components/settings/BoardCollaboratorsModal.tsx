import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../../../../shared/api/http';
import { getSession } from '../../../../shared/api/session';
import { tr, type Language } from '../../../../shared/config/locale';
import { InlineAlert } from '../../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../../shared/ui/feedback/toast-context';
import { DropdownMenu } from '../../../../shared/ui/overlays/DropdownMenu';
import { Modal } from '../../../../shared/ui/overlays/Modal';
import { MemberAvatar, rosterAvatarColors } from '../../../profile/profile';
import { Badge } from '../../../../shared/ui/primitives/Badge';
import { Button } from '../../../../shared/ui/primitives/Button';
import { ChevronDownIcon } from '../../../../shared/ui/primitives/icons';
import { boardApi } from '../../api/board-api';
import type { BoardMemberDto, EditableMemberRole } from '../../api/board-schemas';
import { boardKeys } from '../../hooks/useBoardQueries';

type CollaboratorRole = 'owner' | 'admin' | 'member';

function resolveRole(member: BoardMemberDto, ownerId: number | undefined): CollaboratorRole {
  if (ownerId !== undefined && member.member_id === ownerId) return 'owner';
  if (member.role === 'owner') return 'owner';
  if (member.role === 'admin') return 'admin';
  return 'member';
}

function roleLabel(role: CollaboratorRole, language: Language) {
  switch (role) {
    case 'owner':
      return tr(language, 'Owner', 'مالک');
    case 'admin':
      return tr(language, 'Admin', 'مدیر');
    case 'member':
      return tr(language, 'Member', 'عضو');
  }
}

function roleError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 403:
      return tr(
        language,
        'Only the board owner can change collaborator permissions.',
        'فقط مالک برد می‌تواند دسترسی همکاران را تغییر دهد.',
      );
    case 404:
      return tr(
        language,
        'This collaborator could not be found on the board.',
        'این همکار در برد پیدا نشد.',
      );
    default:
      return tr(
        language,
        'Could not update collaborator role. Please try again.',
        'تغییر نقش همکار ممکن نبود. دوباره تلاش کنید.',
      );
  }
}

export function BoardCollaboratorsModal({
  boardId,
  ownerId,
  isOwner,
  apiMode,
  isArchived,
  roster,
  language,
  onClose,
}: {
  boardId: number;
  ownerId: number | undefined;
  isOwner: boolean;
  apiMode: boolean;
  isArchived: boolean;
  roster: {
    data: BoardMemberDto[] | undefined;
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
  };
  language: Language;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const toast = useToast();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>();

  const roleMutation = useMutation({
    mutationFn: ({ memberId, role }: { memberId: number; role: EditableMemberRole }) =>
      boardApi.updateMemberRole(boardId, memberId, role),
  });

  const canEditRoles = apiMode && isOwner && !isArchived;

  async function handleRoleChange(memberId: number, role: EditableMemberRole) {
    const { revision } = getSession();
    setUpdatingId(memberId);
    setErrorMessage(undefined);
    try {
      await roleMutation.mutateAsync({ memberId, role });
      if (getSession().revision !== revision) return;
      toast.push({
        title: tr(language, 'Collaborator role updated', 'نقش همکار به‌روزرسانی شد'),
        tone: 'success',
      });
      const scope = String(getSession().revision);
      await Promise.all([
        client.invalidateQueries({ queryKey: [...boardKeys.detail(scope, boardId), 'members'] }),
        client.invalidateQueries({ queryKey: ['private', scope, 'activities', boardId] }),
      ]);
      void roster.refetch();
    } catch (error) {
      if (getSession().revision !== revision) return;
      setErrorMessage(roleError(error, language));
    } finally {
      setUpdatingId(null);
    }
  }

  const members = roster.data ?? [];

  return (
    <Modal
      open
      onClose={onClose}
      title={tr(language, 'Collaborators', 'همکاران برد')}
      description={
        canEditRoles
          ? tr(
              language,
              'View board members and update collaborator roles.',
              'اعضای برد را ببینید و نقش همکاران را ویرایش کنید.',
            )
          : tr(
              language,
              'Only the board owner can edit roles.',
              'فقط مالک برد می‌تواند نقش‌ها را تغییر دهد.',
            )
      }
      footer={
        <Button variant="primary" onClick={onClose}>
          {tr(language, 'Close', 'بستن')}
        </Button>
      }
    >
      <div className="space-y-4">
        {errorMessage && <InlineAlert tone="error" title={errorMessage} />}

        {roster.isPending && members.length === 0 ? (
          <p role="status" className="py-4 text-sm text-text-muted">
            {tr(language, 'Loading collaborators…', 'در حال بارگذاری همکاران…')}
          </p>
        ) : roster.isError && members.length === 0 ? (
          <div className="flex flex-col items-start gap-2 py-2">
            <InlineAlert
              tone="error"
              title={tr(language, 'Could not load collaborators.', 'بارگذاری همکاران ممکن نبود.')}
            />
            <Button size="sm" variant="outline" onClick={() => void roster.refetch()}>
              {tr(language, 'Retry', 'تلاش دوباره')}
            </Button>
          </div>
        ) : members.length === 0 ? (
          <p className="py-4 text-sm text-text-muted">
            {tr(language, 'No collaborators found.', 'همکاری پیدا نشد.')}
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {members.map((member) => {
              const resolved = resolveRole(member, ownerId);
              const editable = canEditRoles && resolved !== 'owner';
              const busy = updatingId === member.member_id;
              return (
                <li
                  key={member.member_id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MemberAvatar
                      userId={member.member_id}
                      name={member.display_name}
                      size="sm"
                      {...rosterAvatarColors(member)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text" dir="auto">
                        {member.display_name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {editable ? (
                      <DropdownMenu
                        label={tr(
                          language,
                          `Role for ${member.display_name}`,
                          `نقش ${member.display_name}`,
                        )}
                        trigger={
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy || updatingId !== null}
                            aria-label={tr(
                              language,
                              `Role for ${member.display_name}`,
                              `نقش ${member.display_name}`,
                            )}
                          >
                            {roleLabel(resolved, language)}
                            <ChevronDownIcon />
                          </Button>
                        }
                        items={[
                          {
                            id: 'admin',
                            label: tr(language, 'Admin', 'مدیر'),
                            checked: resolved === 'admin',
                            disabled: busy || updatingId !== null,
                            onSelect: () => {
                              if (resolved !== 'admin') {
                                void handleRoleChange(member.member_id, 'admin');
                              }
                            },
                          },
                          {
                            id: 'observer',
                            label: tr(language, 'Member', 'عضو'),
                            checked: resolved !== 'admin',
                            disabled: busy || updatingId !== null,
                            onSelect: () => {
                              if (resolved === 'admin') {
                                void handleRoleChange(member.member_id, 'observer');
                              }
                            },
                          },
                        ]}
                      />
                    ) : (
                      <Badge tone={resolved === 'owner' ? 'primary' : 'neutral'}>
                        {roleLabel(resolved, language)}
                      </Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
