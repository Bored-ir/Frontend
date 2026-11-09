import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { HomePage } from './HomePage';
import { HomeIcon } from './home-icons';

test('renders the four shortcut cards and sends destination actions to the caller', () => {
  const onAction = vi.fn();
  render(<HomePage onAction={onAction} />);

  expect(screen.getByRole('heading', { name: 'Good morning, Alex' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /All Workspaces/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /My Boards/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Starred Boards/ })).toHaveTextContent('3 Starred');
  fireEvent.click(screen.getByRole('button', { name: /Create Workspace/ }));

  expect(onAction).toHaveBeenCalledWith({ type: 'create-workspace' });
});

test('toggling a board star updates its accessible state and shortcut count', () => {
  render(<HomePage />);

  const star = screen.getByRole('button', { name: 'Add to starred boards: Website Redesign' });
  expect(star).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(star);

  expect(
    screen.getByRole('button', { name: 'Remove from starred boards: Website Redesign' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: /Starred Boards/ })).toHaveTextContent('4 Starred');
});

test('shows today as static text', () => {
  render(<HomePage />);

  const date = screen.getByLabelText(/, /);
  expect(date.tagName).toBe('DIV');
});

test('uses a stable folder glyph when the icon code is unknown', () => {
  const { container } = render(<HomeIcon code="not-in-registry" />);
  expect(container.querySelector('path')).toHaveAttribute(
    'd',
    'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  );
});
