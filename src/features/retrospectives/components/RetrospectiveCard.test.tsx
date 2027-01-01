import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RetrospectiveCard } from './RetrospectiveCard';
import { translations } from '../lib/translations';
import { useRetrospectiveBoard } from '../hooks/useRetrospectiveBoard';
import { createQueryClient } from '../../../shared/api/query-client';
import { clearSession, establishSession } from '../../../shared/api/session';
import type { RetrospectiveCard as CardModel } from '../types/retrospective';
import { testCard, testColumns } from '../test-utils/fixtures';

vi.mock('../../../shared/ui/overlays/useAnchoredPanel', () => ({
  useAnchoredPanel: () => ({ position: 'fixed', top: 12, left: 12 }),
}));

const sampleCard = testCard;
const cardWithDislikes = { ...testCard, id: 'entry-dislike' };

function renderCard(card: CardModel = sampleCard, owner = true, canReact = true) {
  const onReaction = vi.fn();
  render(
    <RetrospectiveCard
      card={card}
      role={owner ? 'owner' : 'developer'}
      currentUserId="sarah"
      isOwner={owner}
      canReact={canReact}
      copy={translations.en}
      language="en"
      onApproval={vi.fn()}
      onReaction={onReaction}
      onVisibilityChange={vi.fn()}
      onDelete={vi.fn()}
    />,
  );
  return onReaction;
}

async function advanceTimers(milliseconds: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
}

describe('Retrospective reaction users', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('opens the Owner reaction-user popover after a three-second hover delay', async () => {
    renderCard();
    const like = screen.getByRole('button', { name: 'Like: 3' });

    fireEvent.mouseEnter(like);
    await advanceTimers(2999);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await advanceTimers(1);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Liked by');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Casey Member');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Morgan Member');
    expect(within(screen.getByRole('tooltip')).getAllByRole('listitem')).toHaveLength(3);
  });

  it('shows the matching Dislike users and omits the popover for empty reactions', async () => {
    renderCard(cardWithDislikes);
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Dislike: 1' }));
    await advanceTimers(3000);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Disliked by');
    expect(within(screen.getByRole('tooltip')).getAllByRole('listitem')).toHaveLength(1);
    cleanup();

    renderCard({
      ...sampleCard,
      likes: 0,
      dislikes: 0,
      reactionUsers: { like: [], dislike: [] },
    });
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Like: 0' }));
    await advanceTimers(3000);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('cancels the delayed popover when the pointer leaves early', async () => {
    renderCard();
    const like = screen.getByRole('button', { name: 'Like: 3' });

    fireEvent.mouseEnter(like);
    await advanceTimers(2500);
    fireEvent.mouseLeave(like, { relatedTarget: document.body });
    await advanceTimers(3000);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('keeps the popover open while moving from its trigger into the portal', async () => {
    renderCard();
    const like = screen.getByRole('button', { name: 'Like: 3' });
    fireEvent.mouseEnter(like);
    await advanceTimers(3000);
    const popover = screen.getByRole('tooltip');

    fireEvent.mouseLeave(like, { relatedTarget: popover });
    fireEvent.mouseEnter(popover);
    await advanceTimers(200);

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.mouseLeave(popover, { relatedTarget: document.body });
    await advanceTimers(180);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('keeps Developer reaction buttons private and preserves their active state and click behavior', () => {
    const developerCard = {
      ...sampleCard,
      reactions: { developer: 'like' as const },
    };
    const onReaction = renderCard(developerCard, false);
    const like = screen.getByRole('button', { name: 'Like: 3' });

    expect(like).toHaveAttribute('aria-pressed', 'true');
    fireEvent.mouseEnter(like);
    fireEvent.click(like);

    expect(onReaction).toHaveBeenCalledWith('like');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('outlines inactive reactions and fills the selected Like or Dislike icon', () => {
    renderCard({ ...sampleCard, reactions: {} });
    const like = screen.getByRole('button', { name: 'Like: 3' }).querySelector('svg');
    const dislike = screen.getByRole('button', { name: 'Dislike: 1' }).querySelector('svg');

    expect(like).toHaveAttribute('fill', 'none');
    expect(like).toHaveAttribute('stroke', 'currentColor');
    expect(dislike).toHaveAttribute('fill', 'none');
    expect(dislike).toHaveAttribute('stroke', 'currentColor');
    expect(dislike?.querySelector('path')?.getAttribute('d')).toBe(
      like?.querySelector('path')?.getAttribute('d'),
    );
    expect(dislike?.querySelector('path')).toHaveAttribute('transform', 'rotate(180 12 12)');

    cleanup();
    renderCard({ ...sampleCard, reactions: { owner: 'like' } });
    const selectedLike = screen.getByRole('button', { name: 'Like: 3' }).querySelector('svg');
    const inactiveDislike = screen.getByRole('button', { name: 'Dislike: 1' }).querySelector('svg');

    expect(selectedLike).toHaveAttribute('fill', 'currentColor');
    expect(selectedLike).toHaveAttribute('stroke', 'currentColor');
    expect(inactiveDislike).toHaveAttribute('fill', 'none');

    cleanup();
    renderCard({ ...sampleCard, reactions: { owner: 'dislike' } });
    const inactiveLike = screen.getByRole('button', { name: 'Like: 3' }).querySelector('svg');
    const selectedDislike = screen.getByRole('button', { name: 'Dislike: 1' }).querySelector('svg');

    expect(inactiveLike).toHaveAttribute('fill', 'none');
    expect(selectedDislike).toHaveAttribute('fill', 'currentColor');
    expect(selectedDislike).toHaveAttribute('stroke', 'currentColor');
  });

  it('renders moderation only for an Owner and keeps pending and rejected entries hidden from Developers', () => {
    const pending = { ...sampleCard, approval: 'pending' as const, visibleToDevelopers: false };
    const onApproval = vi.fn();
    render(
      <RetrospectiveCard
        card={pending}
        role="owner"
        currentUserId="owner-id"
        isOwner
        canReact
        copy={translations.en}
        language="en"
        onApproval={onApproval}
        onReaction={vi.fn()}
        onVisibilityChange={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
    expect(onApproval).toHaveBeenCalledOnce();
    expect(onApproval).toHaveBeenCalledWith('accepted');
    cleanup();

    const reject = vi.fn();
    render(
      <RetrospectiveCard
        card={pending}
        role="owner"
        currentUserId="owner-id"
        isOwner
        canReact
        copy={translations.en}
        language="en"
        onApproval={reject}
        onReaction={vi.fn()}
        onVisibilityChange={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(reject).toHaveBeenCalledOnce();
    expect(reject).toHaveBeenCalledWith('rejected');
    cleanup();

    renderCard(pending, false);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
  });

  it('exposes visibility controls only to the Owner for accepted, non-pinned entries', () => {
    const onVisibilityChange = vi.fn();
    render(
      <RetrospectiveCard
        card={sampleCard}
        role="owner"
        currentUserId="owner-id"
        isOwner
        canReact
        copy={translations.en}
        language="en"
        onApproval={vi.fn()}
        onReaction={vi.fn()}
        onVisibilityChange={onVisibilityChange}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Hide from developers' }));
    expect(onVisibilityChange).toHaveBeenCalledWith(false);
    cleanup();

    renderCard(sampleCard, false);
    expect(screen.queryByRole('button', { name: 'Hide from developers' })).not.toBeInTheDocument();
  });

  it('disables reaction controls when the caller does not grant reaction capability', () => {
    renderCard(sampleCard, false, false);
    expect(screen.getByRole('button', { name: 'Like: 3' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Dislike: 1' })).toBeDisabled();
  });

  it('offers deletion only for the current author and invokes it once', () => {
    const onDelete = vi.fn();
    const authoredCard = { ...sampleCard, author: { ...sampleCard.author, id: 'sarah' } };
    render(
      <RetrospectiveCard
        card={authoredCard}
        role="developer"
        currentUserId="sarah"
        isOwner={false}
        canReact
        copy={translations.en}
        language="en"
        onApproval={vi.fn()}
        onReaction={vi.fn()}
        onVisibilityChange={vi.fn()}
        onDelete={onDelete}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete comment' }));
    expect(onDelete).toHaveBeenCalledOnce();
    cleanup();

    renderCard(sampleCard, false);
    expect(screen.queryByRole('button', { name: 'Delete comment' })).not.toBeInTheDocument();
  });

  it('keeps mock counts synchronized with reaction users as the current Developer reacts', () => {
    const { result } = renderHookForBoard();
    const card = result.current.columns[0]!.cards[0]!;

    act(() => result.current.toggleReaction(card.id, 'developer', 'like'));
    const unliked = result.current.columns[0]!.cards[0]!;
    expect(unliked.likes).toBe(unliked.reactionUsers.like.length);
    expect(unliked.reactions.developer).toBeNull();

    act(() => result.current.toggleReaction(card.id, 'developer', 'like'));
    const liked = result.current.columns[0]!.cards[0]!;
    expect(liked.likes).toBe(liked.reactionUsers.like.length);
    expect(liked.dislikes).toBe(liked.reactionUsers.dislike.length);
    expect(liked.reactions.developer).toBe('like');

    act(() => result.current.toggleReaction(card.id, 'developer', 'dislike'));
    const switched = result.current.columns[0]!.cards[0]!;
    expect(switched.reactions.developer).toBe('dislike');
    expect(switched.likes).toBe(switched.reactionUsers.like.length);
    expect(switched.dislikes).toBe(switched.reactionUsers.dislike.length);
  });

  it('also opens from keyboard focus and dismisses with Escape', async () => {
    renderCard();
    fireEvent.focus(screen.getByRole('button', { name: 'Like: 3' }));
    await advanceTimers(3000);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('starts fixture reaction-user lists with counts that match their buttons', () => {
    for (const card of testColumns.flatMap((column) => column.cards)) {
      expect(card.likes).toBe(card.reactionUsers.like.length);
      expect(card.dislikes).toBe(card.reactionUsers.dislike.length);
    }
  });
});

function renderHookForBoard() {
  return renderHook(() =>
    useRetrospectiveBoard({
      initialColumns: testColumns,
      reactionActors: {
        owner: { id: 'test-owner', name: 'Taylor Owner' },
        developer: { id: 'test-developer', name: 'Jordan Developer' },
      },
    }),
  );
}

describe('Retrospective author avatar', () => {
  afterEach(() => {
    cleanup();
    clearSession();
    vi.unstubAllGlobals();
  });

  it('links the author avatar to their profile and applies roster colors to the initials', async () => {
    establishSession('synthetic-access');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ detail: 'Not found.' }, { status: 404 })),
    );
    render(
      <QueryClientProvider client={createQueryClient()}>
        <RetrospectiveCard
          card={sampleCard}
          authorId="12"
          authorColors={{ avatarColor: '#7DD3FC', avatarTextColor: '#000000' }}
          role="developer"
          currentUserId="sarah"
          isOwner={false}
          canReact
          copy={translations.en}
          language="en"
          onApproval={vi.fn()}
          onReaction={vi.fn()}
          onVisibilityChange={vi.fn()}
          onDelete={vi.fn()}
        />
      </QueryClientProvider>,
    );

    const link = screen.getByRole('link', { name: sampleCard.author.name });
    expect(link).toHaveAttribute('href', '/users/12');
    await waitFor(() =>
      expect(within(link).getByTitle(sampleCard.author.name)).toHaveStyle({
        backgroundColor: '#7DD3FC',
        color: '#000000',
      }),
    );
  });
});
