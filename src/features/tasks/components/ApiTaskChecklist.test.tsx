import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ApiTaskChecklist } from './ApiTaskChecklist';
import { mapCard } from '../../boards/api/board-adapters';
import { testCard } from '../../boards/api/board-test-fixtures';
const task = {
  ...mapCard(testCard, 6),
  checklistId: 15,
  checklistTitle: 'Steps',
  checklist: [{ id: '21', label: 'Verify', completed: false }],
};

test('member toggle denial leaves saved completion unchanged and reports the error', async () => {
  const onChange = vi.fn().mockRejectedValue(new Error('Permission changed'));
  render(
    <ApiTaskChecklist task={task} canManage={false} canToggle locale="en" onChange={onChange} />,
  );
  fireEvent.click(screen.getByRole('checkbox', { name: 'Verify' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Permission changed');
  expect(screen.getByRole('checkbox', { name: 'Verify' })).not.toBeChecked();
  expect(screen.getByRole('button', { name: 'Edit item: Verify' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Rename checklist' })).toBeNull();
  expect(onChange).toHaveBeenCalledExactlyOnceWith({
    type: 'update-item',
    id: 21,
    is_completed: true,
  });
});

test('checklist content denial preserves the manager draft for retry', async () => {
  const onChange = vi.fn().mockRejectedValue(new Error('Denied'));
  render(<ApiTaskChecklist task={task} canManage canToggle locale="en" onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit item: Verify' }));
  fireEvent.change(screen.getByLabelText('Checklist text'), {
    target: { value: 'Keep the draft' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save checklist text' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Denied');
  expect(screen.getByLabelText('Checklist text')).toHaveValue('Keep the draft');
});
