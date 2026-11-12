import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';

import { FloatingSidebar } from './FloatingSidebar';
import type { FloatingSidebarProps } from './sidebar-types';

const props: FloatingSidebarProps = {
  variant: 'minimal',
  brand: { name: 'KarBoard', icon: null },
  activeId: 'board',
  groups: [
    {
      id: 'project',
      label: 'Project',
      items: [
        { id: 'board', label: 'Trello Board', href: '/board', icon: null },
        { id: 'sprints', label: 'Sprints', href: '/sprints', icon: null },
      ],
    },
  ],
  workspace: { name: 'Core Team', label: 'Workspace', icon: null, items: [] },
  profile: {
    name: 'Sarah Chen',
    description: 'Lead Engineer',
    menuLabel: 'Account menu',
    items: [],
  },
  labels: {
    navigation: 'Workspace navigation',
    expand: 'Expand navigation',
    collapse: 'Collapse navigation',
  },
};

test('navigation uses caller routes, announces the active page and preserves modified clicks', () => {
  const onNavigate = vi.fn();
  render(<FloatingSidebar {...props} onNavigate={onNavigate} />);
  const link = screen.getByRole('link', { name: 'Trello Board' });
  expect(link).toHaveAttribute('href', '/board');
  expect(link).toHaveAttribute('aria-current', 'page');
  fireEvent.click(link);
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith('board');
  // The browser owns new-tab navigation, even when the caller handles ordinary clicks.
  const preventDocumentNavigation = (event: MouseEvent) => {
    expect(event.defaultPrevented).toBe(false);
    event.preventDefault();
  };
  document.addEventListener('click', preventDocumentNavigation);
  try {
    fireEvent.click(link, { ctrlKey: true });
    fireEvent.click(link, { metaKey: true });
  } finally {
    document.removeEventListener('click', preventDocumentNavigation);
  }
  expect(onNavigate).toHaveBeenCalledTimes(1);
});

test('compact labels stay accessible and the expansion control retains focus in both directions', () => {
  function Example() {
    const [expanded, setExpanded] = useState(false);
    return (
      <FloatingSidebar
        {...props}
        variant="compact"
        expanded={expanded}
        onExpandedChange={setExpanded}
      />
    );
  }
  render(<Example />);
  const link = screen.getByRole('link', { name: 'Trello Board' });
  fireEvent.focus(link);
  expect(link).toHaveAccessibleDescription('Trello Board');
  const toggle = screen.getByRole('button', { name: 'Expand navigation' });
  toggle.focus();
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(toggle).toHaveAccessibleName('Collapse navigation');
  expect(toggle).toHaveFocus();
  expect(screen.getByText('KarBoard')).toBeVisible();
  fireEvent.click(toggle);
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText('KarBoard')).not.toBeInTheDocument();
});
