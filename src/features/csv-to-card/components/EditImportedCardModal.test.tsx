import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { ImportedCard } from '../api/csv-to-card-schemas';
import { EditImportedCardModal } from './EditImportedCardModal';

const card: ImportedCard = {
  id: 3,
  board_id: 7,
  title: 'Imported task',
  description: 'A short description',
  priority: 'medium',
  story_point: 2,
  due_date: null,
  label_names: [],
  labels: [],
  checklist_items: ['First item', 'Second item'],
  assignees: [{ id: 10, display_name: 'Sam Example' }],
  position: 0,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
};

test('description and checklist start compact and labels can be added and selected with Enter', () => {
  const onSave = vi.fn();
  render(
    <EditImportedCardModal
      card={card}
      labels={[{ id: 4, name: 'Existing' }]}
      members={[]}
      memberStatus="ready"
      onRetryMembers={vi.fn()}
      locale="en"
      busy={false}
      error=""
      onClose={vi.fn()}
      onSave={onSave}
    />,
  );

  const description = screen.getByLabelText('Description') as HTMLTextAreaElement;
  const checklist = screen.getByLabelText('Checklist items') as HTMLTextAreaElement;
  expect(description.rows).toBe(1);
  expect(checklist.rows).toBe(1);
  expect(checklist.value).toBe('First item, Second item');
  expect(document.querySelector('.task-assignees-value')).toHaveTextContent('Sam Example');
  expect(document.querySelector('.task-assignees-value img')).toBeNull();
  expect(document.querySelector('.task-assignees-value')).toHaveClass(
    'whitespace-normal',
    'break-words',
  );
  const existingLabel = screen.getByRole('button', { name: 'Existing' });
  expect(existingLabel).toHaveClass('csv-imported-label-chip');
  expect(existingLabel.parentElement).toHaveClass('flex', 'flex-wrap', 'items-center');
  const addLabelButton = screen.getByRole('button', { name: 'Add label' });
  expect(addLabelButton).toHaveClass('csv-imported-label-add');
  expect(addLabelButton.parentElement).toBe(existingLabel.parentElement);
  expect(screen.getByRole('button', { name: 'Due date-time' })).toHaveClass('h-field');
  expect(screen.getByLabelText('Story points').parentElement).toHaveClass('h-field');
  const assigneeTrigger = screen.getByRole('button', { name: 'View assignees' });
  expect(assigneeTrigger).toHaveClass('!h-auto', '!min-h-field', 'w-full');
  fireEvent.click(assigneeTrigger);
  expect(screen.getByRole('dialog', { name: 'Board members' })).toHaveClass(
    'csv-imported-assignees-panel',
  );
  Object.defineProperty(description, 'scrollHeight', { configurable: true, value: 56 });
  fireEvent.change(description, { target: { value: 'First line\nSecond line' } });
  expect(description.style.height).toBe('56px');
  Object.defineProperty(checklist, 'scrollHeight', { configurable: true, value: 48 });
  fireEvent.change(checklist, { target: { value: 'First item, Second item, Third item' } });
  expect(checklist.style.height).toBe('48px');

  fireEvent.click(screen.getByRole('button', { name: 'Add label' }));
  const input = screen.getByRole('textbox', { name: 'New label name' });
  fireEvent.change(input, { target: { value: '  New label  ' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.getByRole('button', { name: 'New label' })).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ label_names: ['New label'] }));
});

test('typing an existing board label selects its ID instead of adding a duplicate name', () => {
  const onSave = vi.fn();
  render(
    <EditImportedCardModal
      card={card}
      labels={[{ id: 4, name: 'Existing' }]}
      members={[]}
      memberStatus="ready"
      onRetryMembers={vi.fn()}
      locale="en"
      busy={false}
      error=""
      onClose={vi.fn()}
      onSave={onSave}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Add label' }));
  const input = screen.getByRole('textbox', { name: 'New label name' });
  fireEvent.change(input, { target: { value: ' existing ' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).toHaveBeenCalledWith({ label_ids: [4] });
});

test('new labels ignore whitespace and duplicate names', () => {
  const onSave = vi.fn();
  render(
    <EditImportedCardModal
      card={{ ...card, label_names: ['Already here'] }}
      labels={[]}
      members={[]}
      memberStatus="ready"
      onRetryMembers={vi.fn()}
      locale="en"
      busy={false}
      error=""
      onClose={vi.fn()}
      onSave={onSave}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Add label' }));
  const input = screen.getByRole('textbox', { name: 'New label name' });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.queryByRole('button', { name: 'New label name' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add label' }));
  const secondInput = screen.getByRole('textbox', { name: 'New label name' });
  fireEvent.change(secondInput, { target: { value: ' already here ' } });
  fireEvent.keyDown(secondInput, { key: 'Enter' });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSave).not.toHaveBeenCalled();
});
