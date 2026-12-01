import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { testColumns, testReactionActors } from '../test-utils/fixtures';
import { useRetrospectiveBoard } from './useRetrospectiveBoard';

describe('useRetrospectiveBoard state transitions', () => {
  it('starts from supplied domain records without mutating the fixture', () => {
    const { result } = renderBoard();

    expect(result.current.columns).toEqual(testColumns);
    expect(result.current.columns).not.toBe(testColumns);
    expect(result.current.columns[0]?.cards[0]?.reactionUsers.like).not.toBe(
      testColumns[0]?.cards[0]?.reactionUsers.like,
    );
  });

  it('creates owner comments as visible and Developer comments as pending and hidden', () => {
    const { result } = renderBoard();

    act(() => {
      result.current.addComment('list-1', 'Owner reflection', 'owner');
      result.current.addComment('list-1', 'Member reflection', 'developer');
    });

    const cards = result.current.columns[0]!.cards;
    expect(cards.at(-2)).toMatchObject({
      content: 'Owner reflection',
      approval: 'accepted',
      visibleToDevelopers: true,
    });
    expect(cards.at(-1)).toMatchObject({
      content: 'Member reflection',
      approval: 'pending',
      visibleToDevelopers: false,
    });
  });

  it('accepting a pending Developer comment initializes visibility and rejection stays hidden', () => {
    const { result } = renderBoard();
    act(() => {
      result.current.addComment('list-1', 'Accept me', 'developer');
      result.current.addComment('list-1', 'Reject me', 'developer');
    });
    const [accepted, rejected] = result.current.columns[0]!.cards.slice(-2);

    act(() => {
      result.current.setApproval(accepted!.id, 'accepted');
      result.current.setApproval(rejected!.id, 'rejected');
    });

    expect(result.current.columns[0]!.cards.at(-2)).toMatchObject({
      approval: 'accepted',
      visibleToDevelopers: true,
    });
    expect(result.current.columns[0]!.cards.at(-1)).toMatchObject({
      approval: 'rejected',
      visibleToDevelopers: false,
    });
  });

  it('changes visibility only for accepted non-pinned comments and preserves approval', () => {
    const { result } = renderBoard();
    act(() => result.current.addComment('list-1', 'Accepted reflection', 'owner'));
    const accepted = result.current.columns[0]!.cards.at(-1)!;

    act(() => result.current.setCommentVisibility(accepted.id, false));
    expect(result.current.columns[0]!.cards.at(-1)).toMatchObject({
      approval: 'accepted',
      visibleToDevelopers: false,
    });

    act(() => result.current.setCommentVisibility(testColumns[0]!.cards[0]!.id, false));
    expect(result.current.columns[0]!.cards[0]).toMatchObject({
      approval: 'accepted',
      visibleToDevelopers: false,
    });

    act(() => result.current.addColumn('Pinned', 'List introduction', 'owner'));
    const pinned = result.current.columns.at(-1)!.cards[0]!;
    act(() => result.current.setCommentVisibility(pinned.id, false));
    expect(result.current.columns.at(-1)!.cards[0]!.visibleToDevelopers).toBe(true);
  });

  it('limits deletion to the selected author’s non-pinned comment', () => {
    const { result } = renderBoard();
    act(() => result.current.addComment('list-1', 'Authored here', 'developer'));
    const owned = result.current.columns[0]!.cards.at(-1)!;

    act(() => result.current.deleteComment('list-1', owned.id, 'sarah'));
    expect(result.current.columns[0]!.cards.some((card) => card.id === owned.id)).toBe(false);

    act(() => result.current.deleteComment('list-1', 'entry-1', 'someone-else'));
    expect(result.current.columns[0]!.cards[0]?.id).toBe('entry-1');
  });

  it('keeps reaction identities, counts, and the current role state synchronized', () => {
    const { result } = renderBoard();
    const id = testColumns[0]!.cards[0]!.id;

    act(() => result.current.toggleReaction(id, 'developer', 'like'));
    let card = result.current.columns[0]!.cards[0]!;
    expect(card.reactions.developer).toBeNull();
    expect(card.reactionUsers.like).not.toContainEqual(testReactionActors.developer);
    expect(card.likes).toBe(card.reactionUsers.like.length);

    act(() => result.current.toggleReaction(id, 'developer', 'like'));
    card = result.current.columns[0]!.cards[0]!;
    expect(card.reactions.developer).toBe('like');
    expect(card.reactionUsers.like).toContainEqual(testReactionActors.developer);

    act(() => result.current.toggleReaction(id, 'developer', 'dislike'));
    card = result.current.columns[0]!.cards[0]!;
    expect(card.reactions.developer).toBe('dislike');
    expect(card.reactionUsers.dislike).toContainEqual(testReactionActors.developer);
    expect(card.reactionUsers.like).not.toContainEqual(testReactionActors.developer);
    expect(card.dislikes).toBe(card.reactionUsers.dislike.length);
  });

  it('adds, renames, and deletes a list and exposes the selected access mode', () => {
    const { result } = renderHook(() => useRetrospectiveBoard());
    act(() => {
      result.current.addColumn('  Improvements  ', 'Starting thought', 'owner');
      result.current.setAccessMode('view');
    });
    const newId = result.current.columns.at(-1)!.id;
    expect(result.current.columns.at(-1)).toMatchObject({
      id: newId,
      title: 'Improvements',
      cards: [{ content: 'Starting thought', isListCreatorComment: true }],
    });
    expect(result.current.accessMode).toBe('view');

    act(() => result.current.renameColumn(newId, '  Experiments  '));
    expect(result.current.columns.at(-1)?.title).toBe('Experiments');
    act(() => result.current.deleteColumn(newId));
    expect(result.current.columns.some((column) => column.id === newId)).toBe(false);
  });
});

function renderBoard() {
  return renderHook(() =>
    useRetrospectiveBoard({
      initialColumns: testColumns,
      reactionActors: testReactionActors,
    }),
  );
}
