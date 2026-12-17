import type { ReactElement } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { CreateTaskModal } from './CreateTaskModal';
import { makeTaskDraft, validateTaskDraft, taskInputFromDraft } from '../lib/task-form';

function renderModal(ui: ReactElement) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

const columns = [
  { id: 'todo', name: 'To Do' },
  { id: 'custom', name: 'Release' },
];

test('the extracted gallery form retains a cancelled draft and resets a successful draft', async () => {
  const create = vi.fn();
  const close = vi.fn();
  const props = {
    presentation: 'example' as const,
    columns,
    initialColumnId: 'todo',
    onCreate: create,
    onClose: close,
  };
  const { rerender } = renderModal(<CreateTaskModal {...props} open />);
  fireEvent.change(screen.getByLabelText('Example task title'), {
    target: { value: 'Keep cancelled draft' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel example' }));
  rerender(
    <ToastProvider>
      <CreateTaskModal {...props} open={false} />
    </ToastProvider>,
  );
  rerender(
    <ToastProvider>
      <CreateTaskModal {...props} open />
    </ToastProvider>,
  );
  expect(screen.getByLabelText('Example task title')).toHaveValue('Keep cancelled draft');
  fireEvent.click(screen.getByRole('button', { name: 'Add example' }));
  await waitFor(() => expect(create).toHaveBeenCalledOnce());
  await waitFor(() => expect(screen.getByLabelText('Example task title')).toHaveValue(''));
});

test('retains gallery validation and uses the same submission contract', async () => {
  const create = vi.fn();
  const close = vi.fn();
  renderModal(
    <CreateTaskModal
      open
      presentation="example"
      columns={columns}
      initialColumnId="todo"
      onCreate={create}
      onClose={close}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Add example' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter an example task title.');
  expect(create).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Example task title'), {
    target: { value: '  Review keyboard flow  ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Add example' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Review keyboard flow', columnId: 'todo' }),
  );
});

test('preselects a dynamic destination, prevents duplicate writes and preserves failed drafts', async () => {
  let rejectSubmission: ((reason: Error) => void) | undefined;
  const create = vi.fn(
    () =>
      new Promise<void>((_resolve, reject) => {
        rejectSubmission = reject;
      }),
  );
  const close = vi.fn();
  renderModal(
    <CreateTaskModal
      open
      columns={columns}
      initialColumnId="custom"
      onCreate={create}
      onClose={close}
    />,
  );
  expect(screen.getByRole('button', { name: 'Column / status' })).toHaveTextContent('Release');
  expect(screen.queryByLabelText('Estimate / points')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add subtask' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Task summary'), {
    target: { value: 'Draft survives failure' },
  });
  fireEvent.change(screen.getByLabelText('Description'), {
    target: { value: 'Kept with the title' },
  });
  const submit = screen.getByRole('button', { name: 'Create Task' });
  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(create).toHaveBeenCalledOnce();
  expect(submit).toBeDisabled();
  rejectSubmission?.(new Error('Synthetic failure'));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('Your draft is preserved.'),
  );
  expect(screen.getByLabelText('Task summary')).toHaveValue('Draft survives failure');
  expect(close).not.toHaveBeenCalled();
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      points: null,
      columnId: 'custom',
      description: 'Kept with the title',
      priority: 'medium',
    }),
  );
});

test('validates malformed points, missing destinations and blank subtasks without losing input', () => {
  const draft = {
    ...makeTaskDraft('missing'),
    title: 'Keep this title',
    points: 'Infinity',
    checklist: [{ id: 'a', label: ' ', completed: false }],
  };
  expect(validateTaskDraft(draft, columns, 'en', false)).toMatchObject({
    columnId: expect.any(String),
    points: expect.any(String),
    checklist: expect.any(String),
  });
  expect(draft.title).toBe('Keep this title');
  expect(
    taskInputFromDraft({ ...makeTaskDraft('todo'), title: 'Localized points', points: '۰' }).points,
  ).toBe(0);
});

test('submits one category, an exact backend priority and the unchanged offset timestamp', async () => {
  const create = vi.fn();
  renderModal(
    <CreateTaskModal
      open
      columns={columns}
      initialColumnId="todo"
      initialTask={taskInputFromDraft({
        ...makeTaskDraft('todo'),
        dueDate: '2026-11-12T00:15:00+03:30',
      })}
      onCreate={create}
      onClose={() => {}}
    />,
  );
  expect(screen.queryByRole('button', { name: 'Frontend' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Task summary'), {
    target: { value: 'API-shaped demo task' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Priority' }));
  expect(screen.getAllByRole('option')).toHaveLength(6);
  fireEvent.click(screen.getByRole('option', { name: 'Very High' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create Task' }));
  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        category: '',
        priority: 'very_high',
        dueDate: '2026-11-12T00:15:00+03:30',
      }),
    ),
  );
});

test('a column add keeps that list and hides the list control', async () => {
  const create = vi.fn();
  renderModal(
    <CreateTaskModal
      open
      showColumn={false}
      columns={columns}
      initialColumnId="custom"
      onCreate={create}
      onClose={() => {}}
    />,
  );
  expect(screen.queryByRole('button', { name: 'Column / status' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Task summary'), { target: { value: 'In Release' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create Task' }));
  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'custom' })),
  );
});
