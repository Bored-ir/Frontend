import { useState } from 'react';
import { initialColumns, mockReactionActors } from '../lib/mock-data';
import type {
  DeveloperAccessMode,
  RetrospectiveCard,
  RetrospectiveColumn,
  RetrospectiveRole,
  Reaction,
  RetrospectiveReactionUser,
} from '../types/retrospective';

type RetrospectiveBoardOptions = {
  startEmpty?: boolean;
  initialColumns?: RetrospectiveColumn[];
  reactionActors?: Record<RetrospectiveRole, RetrospectiveReactionUser>;
};

function cloneColumns(sourceColumns: RetrospectiveColumn[]) {
  return sourceColumns.map((column) => ({
    ...column,
    cards: column.cards.map((card) => ({
      ...card,
      ...(card.approval !== 'accepted' ? { likes: 0, dislikes: 0 } : {}),
      reactions: { ...card.reactions },
      reactionUsers: {
        like: [...card.reactionUsers.like],
        dislike: [...card.reactionUsers.dislike],
      },
    })),
  }));
}

export function useRetrospectiveBoard(
  {
    startEmpty = false,
    initialColumns: sourceColumns = initialColumns,
    reactionActors = mockReactionActors,
  }: RetrospectiveBoardOptions = {},
  scope = 'preview',
) {
  const [columnsBySprint, setColumnsBySprint] = useState<Record<string, RetrospectiveColumn[]>>({});
  const [accessBySprint, setAccessBySprint] = useState<Record<string, DeveloperAccessMode>>({});

  const initial = startEmpty ? [] : cloneColumns(sourceColumns);
  const columns = columnsBySprint[scope] ?? initial;
  const accessMode = accessBySprint[scope] ?? 'edit';

  function setColumns(update: (current: RetrospectiveColumn[]) => RetrospectiveColumn[]) {
    setColumnsBySprint((current) => ({
      ...current,
      [scope]: update(current[scope] ?? initial),
    }));
  }

  function setAccessMode(mode: DeveloperAccessMode) {
    setAccessBySprint((current) => ({
      ...current,
      [scope]: mode,
    }));
  }

  function addColumn(title: string, firstComment: string, role: RetrospectiveRole) {
    const columnId = `column-${crypto.randomUUID()}`;
    const card: RetrospectiveCard = {
      id: `thought-${crypto.randomUUID()}`,
      author: {
        id: 'sarah',
        name: 'Sarah Chen',
        role,
        jobTitle: role === 'owner' ? 'Product Owner' : 'Frontend Developer',
      },
      content: firstComment.trim(),
      createdLabel: 'justNow',
      isListCreatorComment: true,
      likes: 0,
      dislikes: 0,
      // The list creator's pinned comment is part of the list itself, not the
      // moderation or visibility workflow.
      approval: 'accepted',
      visibleToDevelopers: true,
      reactions: {},
      reactionUsers: { like: [], dislike: [] },
    };
    setColumns((current) => [...current, { id: columnId, title: title.trim(), cards: [card] }]);
  }

  function deleteColumn(columnId: string) {
    setColumns((current) => current.filter((column) => column.id !== columnId));
  }

  function renameColumn(columnId: string, title: string) {
    setColumns((current) =>
      current.map((column) =>
        column.id === columnId ? { ...column, title: title.trim() } : column,
      ),
    );
  }

  function deleteComment(columnId: string, cardId: string, currentUserId: string) {
    setColumns((current) =>
      current.map((column) =>
        column.id === columnId
          ? {
              ...column,
              cards: column.cards.filter(
                (card) =>
                  card.id !== cardId ||
                  card.author.id !== currentUserId ||
                  card.isListCreatorComment,
              ),
            }
          : column,
      ),
    );
  }

  function addComment(
    columnId: string,
    content: string,
    role: RetrospectiveRole,
    anonymous = false,
  ) {
    const card: RetrospectiveCard = {
      id: `thought-${crypto.randomUUID()}`,
      author: {
        id: 'sarah',
        name: 'Sarah Chen',
        role,
        jobTitle: role === 'owner' ? 'Product Owner' : 'Frontend Developer',
      },
      content: content.trim(),
      anonymous,
      createdLabel: 'justNow',
      likes: 0,
      dislikes: 0,
      approval: role === 'owner' ? 'accepted' : 'pending',
      visibleToDevelopers: role === 'owner',
      reactions: {},
      reactionUsers: { like: [], dislike: [] },
    };
    setColumns((current) =>
      current.map((column) =>
        column.id === columnId ? { ...column, cards: [...column.cards, card] } : column,
      ),
    );
  }

  function setApproval(cardId: string, approval: 'accepted' | 'rejected') {
    setColumns((current) =>
      current.map((column) => ({
        ...column,
        cards: column.cards.map((card) => {
          if (
            card.id !== cardId ||
            card.isListCreatorComment ||
            card.author.role !== 'developer' ||
            card.approval !== 'pending'
          ) {
            return card;
          }
          return {
            ...card,
            approval,
            visibleToDevelopers: approval === 'accepted',
          };
        }),
      })),
    );
  }

  function setCommentVisibility(cardId: string, visibleToDevelopers: boolean) {
    setColumns((current) =>
      current.map((column) => ({
        ...column,
        cards: column.cards.map((card) =>
          card.id === cardId && !card.isListCreatorComment && card.approval === 'accepted'
            ? { ...card, visibleToDevelopers }
            : card,
        ),
      })),
    );
  }

  function toggleReaction(
    cardId: string,
    role: RetrospectiveRole,
    reaction: Exclude<Reaction, null>,
  ) {
    setColumns((current) =>
      current.map((column) => ({
        ...column,
        cards: column.cards.map((card) => {
          if (card.id !== cardId) return card;
          const previous = card.reactions[role] ?? null;
          const next: Reaction = previous === reaction ? null : reaction;
          const actor = reactionActors[role];
          const nextReactionUsers = {
            like: card.reactionUsers.like.filter((user) => user.id !== actor.id),
            dislike: card.reactionUsers.dislike.filter((user) => user.id !== actor.id),
          };
          if (next) nextReactionUsers[next].push(actor);
          return {
            ...card,
            likes: nextReactionUsers.like.length,
            dislikes: nextReactionUsers.dislike.length,
            reactions: { ...card.reactions, [role]: next },
            reactionUsers: nextReactionUsers,
          };
        }),
      })),
    );
  }

  return {
    columns,
    accessMode,
    setAccessMode,
    addColumn,
    deleteColumn,
    renameColumn,
    deleteComment,
    addComment,
    setApproval,
    setCommentVisibility,
    toggleReaction,
  };
}
