import type {
  RetrospectiveCard,
  RetrospectiveColumn,
  RetrospectiveReactionUser,
  RetrospectiveRole,
} from '../types/retrospective';

export const testReactionActors: Record<RetrospectiveRole, RetrospectiveReactionUser> = {
  owner: { id: 'test-owner', name: 'Taylor Owner' },
  developer: { id: 'test-developer', name: 'Jordan Developer' },
};

export const testCard: RetrospectiveCard = {
  id: 'entry-1',
  author: {
    id: 'author-1',
    name: 'Riley Author',
    role: 'developer',
    jobTitle: 'Frontend Developer',
  },
  content: 'A fixture entry for behavior tests.',
  createdLabel: 'justNow',
  likes: 3,
  dislikes: 1,
  approval: 'accepted',
  visibleToDevelopers: true,
  reactions: { developer: 'like' },
  reactionUsers: {
    like: [
      { id: 'reader-1', name: 'Casey Member' },
      { id: 'reader-2', name: 'Morgan Member' },
      testReactionActors.developer,
    ],
    dislike: [{ id: 'reader-3', name: 'Avery Member' }],
  },
};

export const testColumns: RetrospectiveColumn[] = [
  { id: 'list-1', title: 'Learning', cards: [testCard] },
];
