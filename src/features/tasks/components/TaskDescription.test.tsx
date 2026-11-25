import { useState, type ComponentProps } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { TaskDescription } from './TaskDescription';
import type { SprintTask } from '../types/task-types';

function DescriptionExample(
  props: Omit<ComponentProps<typeof TaskDescription>, 'drafts' | 'onDraftsChange'>,
) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  return <TaskDescription {...props} drafts={drafts} onDraftsChange={setDrafts} />;
}

const first: SprintTask = {
  id: 'first',
  backendId: 1,
  title: 'First task',
  description: 'Original\nmultiline description',
  columnId: 'todo',
  order: 100,
  priority: 'low',
  assigneeId: '',
  memberIds: [],
  labelIds: [],
  startDate: null,
  dueDate: null,
  category: '',
  points: null,
  checklist: [],
  checklists: [],
  attachments: [],
  coverAttachmentId: null,
  completed: false,
  comments: [],
  activity: [],
};
const second = { ...first, id: 'second', description: 'Second description' };

test('keeps drafts with their task and saves only the selected task, including empty descriptions', async () => {
  const save = vi.fn();
  const props = { locale: 'en' as const, dossier: false, onSave: save };
  const view = render(<DescriptionExample {...props} task={first} />);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit description' }));
  expect(screen.getByRole('textbox', { name: 'Task description' })).toHaveValue(first.description);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'First draft' } });
  view.rerender(<DescriptionExample {...props} task={second} />);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit description' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save description' }));
  expect(save).toHaveBeenLastCalledWith('second', '');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Description saved.'));
  view.rerender(<DescriptionExample {...props} task={first} />);
  expect(screen.getByRole('textbox')).toHaveValue('First draft');
  fireEvent.click(screen.getByRole('button', { name: 'Save description' }));
  expect(save).toHaveBeenLastCalledWith('first', 'First draft');
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Description saved.'));
});

test('cancel discards the draft and returns to the unchanged description', () => {
  const save = vi.fn();
  render(<DescriptionExample task={first} locale="en" dossier={false} onSave={save} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit description' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Discard this' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel description' }));
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByRole('status')).toHaveTextContent('discarded');
  fireEvent.click(screen.getByRole('button', { name: 'Edit description' }));
  expect(screen.getByRole('textbox')).toHaveValue(first.description);
});

test('failed remote save preserves the description draft without success feedback', async () => {
  render(
    <DescriptionExample
      task={first}
      locale="en"
      dossier={false}
      onSave={async () => {
        throw new Error('Permission changed');
      }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Edit description' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Keep this draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save description' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Permission changed'));
  expect(screen.getByRole('textbox')).toHaveValue('Keep this draft');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
