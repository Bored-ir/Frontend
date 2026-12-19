import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { SprintTaskCard } from './SprintTaskCard';

test('opening, completing and using actions are independent, including while saving and read-only', () => {
  const onOpen = vi.fn();
  const onComplete = vi.fn();
  const menu = vi.fn();
  const props = {
    title: 'بررسی Release',
    taskId: 'KB-101',
    completed: false,
    completionLabel: 'Complete task',
    completionPending: false,
    selected: false,
    onOpen,
    openRef: null,
    priority: { value: 'high' as const, label: 'High' },
    tags: [{ label: 'QA' }, { label: 'Release' }],
    people: [{ name: 'Sara' }, { name: 'Ali' }, { name: 'Jane' }],
    commentCount: 4,
    actions: <button onClick={menu}>Actions</button>,
    metadata: <span>5 points</span>,
  };
  const view = render(<SprintTaskCard {...props} onCompletedChange={onComplete} />);
  expect(screen.getByText('KB-101')).toBeVisible();
  expect(screen.getByText('QA')).toBeVisible();
  expect(screen.getByText('5 points')).toBeVisible();
  const checkbox = screen.getByRole('checkbox', { name: 'Complete task' });
  fireEvent.click(checkbox);
  expect(onComplete).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
  expect(menu).toHaveBeenCalledOnce();
  expect(onOpen).not.toHaveBeenCalled();
  view.rerender(
    <SprintTaskCard {...props} completed completionPending onCompletedChange={onComplete} />,
  );
  expect(checkbox).toBeChecked();
  expect(checkbox).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(checkbox);
  expect(onComplete).toHaveBeenCalledOnce();
  view.rerender(<SprintTaskCard {...props} completed />);
  expect(checkbox).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: props.title }));
  expect(onOpen).toHaveBeenCalledOnce();
});
