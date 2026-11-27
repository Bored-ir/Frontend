import { useState } from 'react';
import { initialColumns } from '../lib/mock-data';
import type {
  DeveloperAccessMode,
  RetrospectiveCard,
  RetrospectiveColumn,
  RetrospectiveRole,
  Reaction,
} from '../types/retrospective';

const sampleColumns = initialColumns.map((column) => ({
  ...column,
  cards: column.cards.map((card) => ({
    ...card,
    ...(card.approval !== 'accepted' ? { likes: 0, dislikes: 0 } : {}),
    reactions: { ...card.reactions },
  })),
}));
const emptyColumns: RetrospectiveColumn[] = [];

export function useRetrospectiveBoard(startEmpty = false, scope = 'preview') {
  const [columnsBySprint, setColumnsBySprint] = useState<Record<string, RetrospectiveColumn[]>>({});
  const [accessBySprint, setAccessBySprint] = useState<Record<string, DeveloperAccessMode>>({});
  const initial = startEmpty ? emptyColumns : sampleColumns;
  const columns = columnsBySprint[scope] ?? initial;
  const accessMode = accessBySprint[scope] ?? 'edit';

  function setColumns(update: (current: RetrospectiveColumn[]) => RetrospectiveColumn[]) {
    setColumnsBySprint((current) => ({ ...current, [scope]: update(current[scope] ?? initial) }));
  }

  function setAccessMode(mode: DeveloperAccessMode) {
    setAccessBySprint((current) => ({ ...current, [scope]: mode }));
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
          return {
            ...card,
            likes: card.likes + (next === 'like' ? 1 : 0) - (previous === 'like' ? 1 : 0),
            dislikes:
              card.dislikes + (next === 'dislike' ? 1 : 0) - (previous === 'dislike' ? 1 : 0),
            reactions: { ...card.reactions, [role]: next },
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
