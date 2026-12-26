import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';

import { LandingPage } from './LandingPage';

// Transform the lazy modules before timed DOM assertions. Browser tests cover actual network deferral.
beforeAll(async () => {
  await Promise.all([
    import('./components/LandingBurndownShowcase'),
    import('./components/LandingCollaborationShowcase'),
    import('./components/LandingRetrospectiveShowcase'),
    import('./components/LandingSprintShowcase'),
    import('./components/LandingTaskShowcase'),
    import('./components/LandingWorkspaceShowcase'),
    import('../tasks/components/CreateTaskModal'),
    import('../tasks/components/TaskDetailsPanel'),
  ]);
});

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
});

function heroPreview() {
  return screen.getByRole('figure', { name: 'KarBoard product preview' });
}

test('renders the Phase 1 hero, preview, and real authentication links', () => {
  render(<LandingPage />);

  expect(screen.getByRole('heading', { level: 1, name: /Move forward\./ })).toBeVisible();
  expect(
    screen.getByText(
      'Plan projects, organize tasks, and follow progress in one workspace. KarBoard keeps boards, sprints, and team updates together so everyone can see what matters next.',
    ),
  ).toBeVisible();
  const preview = heroPreview();
  expect(preview).toBeVisible();
  expect(
    screen.queryByText('Product preview with sample data. This is not a live workspace.'),
  ).toBeNull();
  expect(within(preview).getByRole('heading', { name: 'To Do' })).toBeVisible();
  expect(within(preview).getByRole('heading', { name: 'In Progress' })).toBeVisible();
  expect(within(preview).getByRole('heading', { name: 'Done' })).toBeVisible();
  expect(within(preview).queryByRole('heading', { name: 'Review' })).toBeNull();
  expect(within(preview).getByRole('button', { name: 'Design onboarding flow' })).toBeVisible();
  expect(
    within(preview).getByRole('button', { name: 'Implement real-time updates' }),
  ).toBeVisible();
  expect(within(preview).getByRole('button', { name: 'Set up CI pipeline' })).toBeVisible();
  expect(within(preview).queryByRole('button', { name: 'Write integration tests' })).toBeNull();
  expect(
    within(preview).queryByRole('button', { name: 'API rate limiting middleware' }),
  ).toBeNull();
  expect(preview.querySelectorAll('.sprint-task-card')).toHaveLength(3);
  expect(document.querySelector('.landing-preview-card')).toBeNull();

  const siteHeader = document.querySelector('.landing-nav');
  if (!(siteHeader instanceof HTMLElement)) throw new Error('Landing header was not found');
  const banner = within(siteHeader);
  expect(banner.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  expect(banner.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/signup');
  expect(screen.getAllByRole('link', { name: 'Explore demo' })[0]).toHaveAttribute(
    'href',
    '/sprint-board?mode=demo',
  );
});

test('keeps upcoming section anchors without placeholder showcase content', () => {
  render(<LandingPage />);

  for (const id of [
    'product',
    'workspace',
    'tasks',
    'sprints',
    'burndown',
    'collaboration',
    'retrospective',
    'faq',
  ]) {
    expect(document.getElementById(id)).not.toBeNull();
  }

  const siteHeader = document.querySelector('.landing-nav');
  if (!(siteHeader instanceof HTMLElement)) throw new Error('Landing header was not found');
  const banner = within(siteHeader);
  expect(banner.getByRole('link', { name: 'Product' })).toHaveAttribute('href', '#product');
  expect(banner.getByRole('link', { name: 'Features' })).toHaveAttribute('href', '#tasks');
  expect(banner.getByRole('link', { name: 'Solutions' })).toHaveAttribute('href', '#workspace');
});

test('keeps a moved preview card visible in the destination list', () => {
  render(<LandingPage />);
  const preview = heroPreview();

  fireEvent.click(within(preview).getByRole('button', { name: 'Actions for KB-104' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Move to In Progress' }));

  const inProgress = within(preview).getByRole('region', { name: 'In Progress' });
  expect(within(inProgress).getByRole('button', { name: 'Design onboarding flow' })).toBeVisible();
  expect(
    within(inProgress).getByRole('button', { name: 'Implement real-time updates' }),
  ).toBeVisible();
  expect(preview.querySelectorAll('.sprint-task-card')).toHaveLength(3);
});

test('adds a preview task to the selected list', async () => {
  render(<LandingPage />);
  const preview = heroPreview();

  const addTask = within(preview).getAllByRole('button', { name: '+ Add task' })[0];
  if (!addTask) throw new Error('Add task button was not found');
  fireEvent.click(addTask);
  fireEvent.change(await screen.findByRole('textbox', { name: 'Task summary' }), {
    target: { value: 'Preview task' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Create Task' }));

  const todo = within(preview).getByRole('region', { name: 'To Do' });
  expect(await within(todo).findByRole('button', { name: 'Preview task' })).toBeVisible();
  expect(preview.querySelectorAll('.sprint-task-card')).toHaveLength(4);
});

test('opens the production task details panel from a preview card', async () => {
  render(<LandingPage />);
  const preview = heroPreview();

  fireEvent.click(within(preview).getByRole('button', { name: 'Implement real-time updates' }));

  const details = await screen.findByRole('dialog', { name: 'Card details' });
  expect(details).toBeVisible();
  expect(
    within(details).getByRole('button', { name: 'Implement real-time updates' }),
  ).toBeVisible();
});

test('switches the landing page to Persian and restores document direction on unmount', () => {
  const { unmount } = render(<LandingPage />);

  fireEvent.click(screen.getByRole('button', { name: 'Switch language to Persian' }));

  expect(screen.getByRole('heading', { level: 1, name: /به جلو بروید\./ })).toBeVisible();
  expect(document.documentElement.dir).toBe('rtl');
  const siteHeader = document.querySelector('.landing-nav');
  if (!(siteHeader instanceof HTMLElement)) throw new Error('Landing header was not found');
  expect(within(siteHeader).getByRole('link', { name: 'ورود' })).toHaveAttribute('href', '/login');

  unmount();
  expect(document.documentElement.dir).toBe('ltr');
});

test('renders Phase 2 production showcases', async () => {
  render(<LandingPage />);

  expect(screen.getByRole('heading', { name: 'Keep every project in one place.' })).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'See the bigger picture of your work.' }),
  ).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Move work across the board.' })).toBeNull();
  expect(screen.queryByText('Kanban and tasks')).toBeNull();
  expect(
    screen.getByRole('heading', { name: 'Plan a focused sprint, then follow it through.' }),
  ).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Track remaining work as the sprint moves.' }),
  ).toBeVisible();
  expect(await screen.findByRole('figure', { name: 'KarBoard workspace preview' })).toBeVisible();
  expect(await screen.findByRole('figure', { name: 'KarBoard task preview' })).toBeVisible();
  expect(screen.queryByRole('figure', { name: 'KarBoard Kanban preview' })).toBeNull();
  expect(await screen.findByRole('figure', { name: 'KarBoard sprint preview' })).toBeVisible();
  expect(await screen.findByRole('figure', { name: 'KarBoard burndown preview' })).toBeVisible();
  expect(
    screen.queryByText('Workspace preview with sample data. This is not a live account.'),
  ).toBeNull();
  expect(screen.getAllByRole('figure', { name: 'KarBoard product preview' })).toHaveLength(1);
});

test('shows the production home workspace surface without changing views', async () => {
  render(<LandingPage />);
  const workspace = await screen.findByRole('figure', { name: 'KarBoard workspace preview' });

  expect(
    within(workspace).getByRole('heading', { name: 'Good afternoon, Aria Chen' }),
  ).toBeVisible();
  expect(within(workspace).getByRole('heading', { name: 'Recent Workspaces' })).toBeVisible();
  expect(within(workspace).getAllByText('Acme Core Engine').length).toBeGreaterThan(0);
  expect(within(workspace).getAllByText('Sprint 9 Board').length).toBeGreaterThan(0);
  expect(workspace.querySelector('.landing-workspace-stage')).toHaveAttribute('inert');
});

test('shows production sprint metrics and the burndown chart', async () => {
  render(<LandingPage />);
  const sprint = await screen.findByRole('figure', { name: 'KarBoard sprint preview' });
  const burndown = await screen.findByRole('figure', { name: 'KarBoard burndown preview' });

  expect(within(sprint).getByText('Acme Core Engine')).toBeVisible();
  expect(within(sprint).getByText('14 days')).toBeVisible();
  expect(within(sprint).getByRole('region', { name: 'Sprint statistics' })).toBeVisible();
  expect(within(burndown).getByRole('heading', { name: 'Sprint Burndown Chart' })).toBeVisible();
  expect(within(burndown).getAllByText('Ideal Guideline').length).toBeGreaterThan(0);
});

test('renders Phase 3 collaboration and retrospective production showcases', async () => {
  render(<LandingPage />);

  expect(screen.getByRole('heading', { name: 'Keep everyone in the loop.' })).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Every sprint is a chance to improve.' }),
  ).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Questions teams ask first.' })).toBeVisible();
  expect(
    screen.queryByRole('heading', { name: 'Work in the language and theme that fit your team.' }),
  ).toBeNull();
  expect(screen.getByRole('heading', { name: "Bring your team's work together." })).toBeVisible();
  expect(
    await screen.findByRole('figure', { name: 'KarBoard collaboration preview' }),
  ).toBeVisible();
  expect(
    await screen.findByRole('figure', { name: 'KarBoard retrospective preview' }),
  ).toBeVisible();
  expect(screen.getByText('Activity logs require board owner or admin access.')).toBeVisible();
  expect(
    screen.queryByText(
      'Shown in a demo manager context so review and access controls stay visible.',
    ),
  ).toBeNull();
  expect(
    screen.queryByText(
      'Retrospective preview with sample feedback. This is not a live sprint review.',
    ),
  ).toBeNull();
});

test('keeps collaboration demo actions local and updates isolated notification state', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  render(<LandingPage />);
  const collaboration = await screen.findByRole('figure', {
    name: 'KarBoard collaboration preview',
  });

  expect(within(collaboration).queryByRole('heading', { name: 'Notifications' })).toBeNull();
  fireEvent.click(within(collaboration).getByRole('button', { name: 'Notifications' }));
  const popover = within(screen.getByRole('dialog', { name: 'Notifications' }));
  expect(popover.getByText('Invitation to Sprint 9 Board')).toBeVisible();
  fireEvent.click(popover.getByRole('button', { name: /assigned you Implement/ }));
  expect(popover.getByText(/unread/)).toBeVisible();

  fireEvent.click(popover.getByRole('button', { name: 'Accept invitation' }));
  expect(await popover.findByText('Accepted')).toBeVisible();

  fireEvent.click(popover.getByRole('button', { name: 'View all notifications' }));
  expect(popover.getByText('Sarah Kim is now an admin on Sprint 9 Board.')).toBeVisible();
  fireEvent.click(within(collaboration).getByRole('button', { name: 'Notifications' }));

  fireEvent.click(within(collaboration).getByRole('button', { name: 'Invite' }));
  const invite = within(screen.getByRole('dialog', { name: 'Invite to board' }));
  fireEvent.change(invite.getByLabelText('Phone number'), { target: { value: '09123456789' } });
  fireEvent.click(invite.getByRole('button', { name: 'Send invitation' }));
  expect(await screen.findByText('Invitation sent')).toBeVisible();

  fireEvent.click(within(collaboration).getByRole('button', { name: 'Collaborators' }));
  const collaborators = within(screen.getByRole('dialog', { name: 'Collaborators' }));
  expect(collaborators.getAllByText('Aria Chen').length).toBeGreaterThan(0);
  expect(collaborators.getByText('Owner')).toBeVisible();
  expect(collaborators.getByText('Admin')).toBeVisible();
  expect(collaborators.getAllByText('Member').length).toBeGreaterThan(0);

  expect(within(collaboration).getByText('Write integration tests')).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

test('opens a sample task and answers an FAQ without leaving the landing page', async () => {
  render(<LandingPage />);
  const tasks = await screen.findByRole('figure', { name: 'KarBoard task preview' });

  fireEvent.click(within(tasks).getByRole('button', { name: 'Implement real-time updates' }));
  const details = screen.getByRole('dialog', { name: 'Card details' });
  expect(
    within(details).getByRole('button', { name: 'Implement real-time updates' }),
  ).toBeVisible();
  fireEvent.click(within(details).getByRole('button', { name: 'Close card details' }));

  fireEvent.click(screen.getByRole('button', { name: 'Can I track sprint progress?' }));
  expect(
    screen.getByText(
      'Yes. Sprint metrics show completed and remaining points, and the burndown chart tracks remaining work by day.',
    ),
  ).toBeVisible();
  expect(screen.getAllByRole('link', { name: 'Explore demo' })[0]).toHaveAttribute(
    'href',
    '/sprint-board?mode=demo',
  );
});

test('closes preview dropdowns and the notification menu when the page scrolls', async () => {
  render(<LandingPage />);
  const burndown = await screen.findByRole('figure', { name: 'KarBoard burndown preview' });
  fireEvent.click(within(burndown).getByRole('button', { name: 'Sprint' }));
  expect(screen.getByRole('listbox')).toBeVisible();
  fireEvent.scroll(window);
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

  const collaboration = await screen.findByRole('figure', {
    name: 'KarBoard collaboration preview',
  });
  fireEvent.click(within(collaboration).getByRole('button', { name: 'Notifications' }));
  const popover = screen.getByRole('dialog', { name: 'Notifications' });
  expect(popover).toBeVisible();
  const list = popover.querySelector('.overflow-y-auto');
  if (!list) throw new Error('Notification list was not found');
  fireEvent.scroll(list);
  expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
  fireEvent.scroll(window);
  expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
});

test('lets visitors react to retrospective feedback in the demo manager context', async () => {
  render(<LandingPage />);
  const retrospective = await screen.findByRole('figure', {
    name: 'KarBoard retrospective preview',
  });

  expect(within(retrospective).getByRole('region', { name: 'What went well' })).toBeVisible();
  expect(within(retrospective).getAllByText('Anonymous').length).toBeGreaterThan(0);
  expect(within(retrospective).getByRole('button', { name: 'Accept' })).toBeVisible();
  expect(within(retrospective).getByRole('button', { name: 'Reject' })).toBeVisible();

  const like = within(retrospective).getAllByRole('button', { name: /Like:/ })[0];
  if (!like) throw new Error('Retrospective like button was not found');
  const before = like.getAttribute('aria-label');
  fireEvent.click(like);
  expect(like.getAttribute('aria-pressed')).toBe('true');
  expect(like.getAttribute('aria-label')).not.toBe(before);
});
