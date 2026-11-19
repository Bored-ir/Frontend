import type { RetrospectiveColumn, Sprint } from '../types/retrospective';

export const previewSprints: Sprint[] = [
  {
    id: 'sprint-09',
    name: 'Sprint 09',
    dateLabel: 'Nov 01 – Nov 14, 2026 · Day 9 of 14',
    status: 'active',
  },
  {
    id: 'sprint-08',
    name: 'Sprint 08',
    dateLabel: 'Oct 18 – Oct 31, 2026 · Completed',
    status: 'completed',
  },
  {
    id: 'sprint-07',
    name: 'Sprint 07',
    dateLabel: 'Oct 04 – Oct 17, 2026 · Completed',
    status: 'completed',
  },
];

export const initialColumns: RetrospectiveColumn[] = [
  {
    id: 'went-well',
    title: 'What went well',
    cards: [
      {
        id: 'thought-1',
        author: {
          id: 'sarah',
          name: 'Sarah Chen',
          role: 'developer',
          jobTitle: 'Frontend Developer',
        },
        content:
          'The team collaboration was excellent during this sprint. Everyone was proactive and supportive.',
        createdLabel: 'twoHoursAgo',
        isListCreatorComment: true,
        likes: 5,
        dislikes: 0,
        approval: 'accepted',
        visibleToDevelopers: true,
        reactions: {},
      },
      {
        id: 'thought-2',
        author: { id: 'alex', name: 'Alex Morgan', role: 'owner', jobTitle: 'Product Owner' },
        content: 'We delivered the new dashboard ahead of schedule. Great work from everyone!',
        createdLabel: 'oneDayAgo',
        likes: 8,
        dislikes: 1,
        approval: 'accepted',
        visibleToDevelopers: true,
        reactions: {},
      },
      {
        id: 'thought-3',
        author: {
          id: 'jordan',
          name: 'Jordan Lee',
          role: 'developer',
          jobTitle: 'Backend Developer',
        },
        content: 'Daily standups stayed focused and helped us catch blockers early.',
        createdLabel: 'oneDayAgo',
        likes: 0,
        dislikes: 0,
        approval: 'pending',
        visibleToDevelopers: false,
        reactions: {},
      },
    ],
  },
  {
    id: 'could-improve',
    title: 'What went wrong',
    cards: [
      {
        id: 'thought-4',
        author: {
          id: 'maria',
          name: 'Maria Garcia',
          role: 'developer',
          jobTitle: 'UI/UX Designer',
        },
        content:
          'Some requirements changed late in the sprint. Earlier alignment would help us plan with more confidence.',
        createdLabel: 'threeHoursAgo',
        isListCreatorComment: true,
        likes: 2,
        dislikes: 0,
        approval: 'accepted',
        visibleToDevelopers: true,
        reactions: {},
      },
      {
        id: 'thought-5',
        author: {
          id: 'sarah',
          name: 'Sarah Chen',
          role: 'developer',
          jobTitle: 'Frontend Developer',
        },
        anonymous: true,
        content: 'We could leave more time for code review before the last day.',
        createdLabel: 'oneDayAgo',
        likes: 4,
        dislikes: 1,
        approval: 'accepted',
        visibleToDevelopers: true,
        reactions: {},
      },
      {
        id: 'thought-6',
        author: {
          id: 'jordan',
          name: 'Jordan Lee',
          role: 'developer',
          jobTitle: 'Backend Developer',
        },
        content: 'A clearer handoff between design and engineering would reduce rework.',
        createdLabel: 'twoDaysAgo',
        likes: 0,
        dislikes: 0,
        approval: 'rejected',
        visibleToDevelopers: false,
        reactions: {},
      },
    ],
  },
  {
    id: 'action-items',
    title: 'How to improve',
    cards: [
      {
        id: 'thought-7',
        author: { id: 'alex', name: 'Alex Morgan', role: 'owner', jobTitle: 'Product Owner' },
        content:
          'Add a short refinement session mid-sprint to confirm scope and unblock open questions.',
        createdLabel: 'fourHoursAgo',
        isListCreatorComment: true,
        likes: 6,
        dislikes: 0,
        approval: 'accepted',
        visibleToDevelopers: true,
        reactions: {},
      },
      {
        id: 'thought-8',
        author: {
          id: 'maria',
          name: 'Maria Garcia',
          role: 'developer',
          jobTitle: 'UI/UX Designer',
        },
        content: 'Share review ownership earlier so pull requests do not queue at the end.',
        createdLabel: 'oneDayAgo',
        likes: 2,
        dislikes: 0,
        approval: 'accepted',
        visibleToDevelopers: true,
        reactions: {},
      },
    ],
  },
];
