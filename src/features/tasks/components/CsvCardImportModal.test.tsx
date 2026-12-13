import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ToastProvider } from '../../../shared/ui/feedback/Toast';
import { CsvCardImportModal } from './CsvCardImportModal';
import { csvCardFixture } from '../lib/csv-card-fixture';
import templateCsv from '../assets/csv-to-card-template.csv?raw';

const columns = ['To Do', 'In Progress', 'Review', 'Done'].map((name, index) => ({
  id: String(index + 1),
  name,
}));
const sprintMembers = [
  'Alireza Pooyan',
  'Admin',
  'Amin Shiravani',
  'Mahya Moeini',
  'Narges Tayefi',
  'zeinab Fallahi',
].map((name, index) => ({ id: String(101 + index), name }));
const sprintLabels = ['Kasrta', 'backend', 'frontend'].map((name, index) => ({
  id: String(201 + index),
  name,
}));
const members = sprintMembers;
const labels = sprintLabels;

function renderImport(
  onCreate = vi.fn(),
  locale: 'en' | 'fa' = 'en',
  memberList = members,
  labelList = labels,
  columnList = columns,
  onCreateColumn: (name: string) => string | Promise<string> = vi.fn(
    async (name: string) => name || '99',
  ),
  onRefreshColumns?: () => Promise<Array<{ id: string; name: string }>>,
) {
  const close = vi.fn();
  const view = render(
    <ToastProvider>
      <CsvCardImportModal
        open
        locale={locale}
        columns={columnList}
        members={memberList}
        labels={labelList}
        canCreateColumns
        onCreateColumn={onCreateColumn}
        {...(onRefreshColumns ? { onRefreshColumns } : {})}
        onClose={close}
        onCreate={onCreate}
      />
    </ToastProvider>,
  );
  return { ...view, close, onCreate, onCreateColumn };
}
function uploadCsv(name = 'cards.csv') {
  fireEvent.change(document.querySelector('input[type="file"]')!, {
    target: { files: [new File(['ignored input'], name, { type: 'text/csv' })] },
  });
}
async function confirmAllRows() {
  for (const action of screen.getAllByRole('button', { name: 'Confirm row' }))
    fireEvent.click(action);
}

test('template has only supported ordered fields and upload shows the fixed 15 row fixture', () => {
  expect(templateCsv.replace(/^\uFEFF/, '').split(/\r?\n/)[0]).toBe(
    'Title,Description,Priority,Assignees,Labels,Column,Story Points,Due Date',
  );
  expect(templateCsv).not.toMatch(/Sprint Number|Position|Archive/);
  renderImport();
  uploadCsv();
  expect(screen.getAllByRole('row')).toHaveLength(16);
  expect(screen.getByText(csvCardFixture[0]!.title)).toBeInTheDocument();
  expect(screen.getAllByText('To Do').length).toBeGreaterThan(0);
});

test('rejects a non-CSV extension and localizes instructions and the file error', () => {
  const { rerender } = renderImport();
  uploadCsv('cards.xlsx');
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a .csv file.');
  rerender(
    <ToastProvider>
      <CsvCardImportModal
        open
        locale="fa"
        columns={columns}
        members={members}
        labels={labels}
        canCreateColumns
        onCreateColumn={vi.fn(async () => '99')}
        onClose={vi.fn()}
        onCreate={vi.fn()}
      />
    </ToastProvider>,
  );
  uploadCsv('cards.pdf');
  expect(screen.getByRole('alert')).toHaveTextContent('یک فایل با پسوند .csv انتخاب کنید.');
  expect(screen.getByText('پیش از بارگذاری')).toBeInTheDocument();
});

test('row confirmation and removal control creation eligibility', () => {
  renderImport();
  uploadCsv();
  expect(screen.getByRole('button', { name: 'Create Tasks' })).toBeDisabled();
  fireEvent.click(screen.getAllByRole('button', { name: 'Confirm row' })[0]!);
  expect(screen.getByText('Confirmed')).toBeInTheDocument();
  while (screen.queryAllByRole('button', { name: 'Remove row' }).length)
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove row' })[0]!);
  expect(screen.getByRole('button', { name: 'Create Tasks' })).toBeEnabled();
  expect(screen.getByText('Confirmed')).toBeInTheDocument();
});

test('Create Tasks stays disabled after every unconfirmed row is removed', () => {
  renderImport();
  uploadCsv();
  while (screen.queryAllByRole('button', { name: 'Remove row' }).length)
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove row' })[0]!);
  expect(screen.getByRole('button', { name: 'Create Tasks' })).toBeDisabled();
});

test('resolves member, label and per-row column names to existing IDs', async () => {
  const create = vi.fn(async () => {
    throw new Error('keep preview');
  });
  const first = csvCardFixture[0]!;
  const originalAssignees = first.assignees;
  const originalLabels = first.labels;
  first.assignees = ' Alireza Pooyan , Admin ';
  first.labels = 'Kasrta, backend';
  const { onCreateColumn } = renderImport(create);
  uploadCsv();
  first.assignees = originalAssignees;
  first.labels = originalLabels;
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(create).toHaveBeenCalledTimes(15));
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      columnId: '1',
      assigneeIds: ['101', '102'],
      labelIds: ['201', '202'],
    }),
  );
  expect(onCreateColumn).not.toHaveBeenCalled();
});

test('resolves all Sprint fixture names to their synthetic board IDs in task requests', async () => {
  const create = vi.fn();
  renderImport(create, 'en', sprintMembers, sprintLabels);
  uploadCsv();
  expect(screen.getAllByText('Alireza Pooyan').length).toBeGreaterThan(0);
  expect(screen.getByText('Kasrta, backend, frontend')).toBeInTheDocument();
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(create).toHaveBeenCalledTimes(15));

  const byTitle = new Map(create.mock.calls.map(([input]) => [input.title, input]));
  expect(byTitle.get('Review onboarding flow')).toMatchObject({
    assigneeIds: ['101'],
    labelIds: ['201'],
  });
  expect(byTitle.get('Update Persian empty state')).toMatchObject({
    assigneeIds: ['102', '103'],
    labelIds: ['202', '203'],
  });
  expect(byTitle.get('Document API error states')).toMatchObject({
    assigneeIds: ['104'],
    labelIds: ['202'],
  });
  expect(byTitle.get('Improve mobile board scrolling')).toMatchObject({
    assigneeIds: [],
    labelIds: ['203'],
  });
  expect(byTitle.get('Audit keyboard navigation')).toMatchObject({
    assigneeIds: ['105', '106'],
    labelIds: ['201', '202'],
  });
  expect(byTitle.get('Refresh workspace icons')).toMatchObject({
    assigneeIds: ['101'],
    labelIds: [],
  });
  expect(byTitle.get('Test empty board behavior')).toMatchObject({
    assigneeIds: ['103'],
    labelIds: ['203', '201'],
  });
  expect(byTitle.get('Archive old discovery card')).toMatchObject({
    assigneeIds: ['104', '105'],
    labelIds: [],
  });
  expect(byTitle.get('Polish task detail panel')).toMatchObject({
    assigneeIds: ['106'],
    labelIds: ['202'],
  });
  expect(byTitle.get('Add regression notes')).toMatchObject({ assigneeIds: [], labelIds: ['201'] });
  expect(byTitle.get('Review label color contrast')).toMatchObject({
    assigneeIds: ['102'],
    labelIds: ['203'],
  });
  expect(byTitle.get('Retire duplicate draft')).toMatchObject({
    assigneeIds: ['101', '104'],
    labelIds: ['202', '203'],
  });
  expect(byTitle.get('Improve board loading feedback')).toMatchObject({
    assigneeIds: ['105'],
    labelIds: ['201'],
  });
  expect(byTitle.get('Check long Persian titles')).toMatchObject({
    assigneeIds: ['103', '106'],
    labelIds: [],
  });
  expect(byTitle.get('Review import follow-up contract')).toMatchObject({
    assigneeIds: ['102', '104'],
    labelIds: ['201', '202', '203'],
  });
});

test('reuses existing columns and creates each distinct missing English or Persian column once', async () => {
  const original = csvCardFixture.map((record) => record.column);
  csvCardFixture[0]!.column = 'New English';
  csvCardFixture[1]!.column = 'New English';
  csvCardFixture[2]!.column = 'ستون تازه';
  csvCardFixture[3]!.column = 'برای انجام';
  const createColumn = vi.fn(async (name: string) => (name === 'New English' ? '501' : '502'));
  const create = vi.fn();
  const aliases = [...columns, { id: '1', name: 'برای انجام' }];
  const { close } = renderImport(create, 'en', members, labels, aliases, createColumn);
  uploadCsv();
  csvCardFixture.forEach((record, index) => {
    record.column = original[index]!;
  });
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(createColumn.mock.calls.map(([name]) => name)).toEqual(['New English', 'ستون تازه']);
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Review onboarding flow', columnId: '501' }),
  );
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Update Persian empty state', columnId: '501' }),
  );
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Document API error states', columnId: '502' }),
  );
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Improve mobile board scrolling', columnId: '1' }),
  );
});

test('failed column creation blocks dependent tasks and retry reuses successful columns', async () => {
  const original = csvCardFixture.map((record) => record.column);
  csvCardFixture[0]!.column = 'Fresh';
  csvCardFixture[1]!.column = 'Fresh';
  csvCardFixture[2]!.column = 'Broken';
  let brokenAttempts = 0;
  const createColumn = vi.fn(async (name: string) => {
    if (name === 'Broken' && ++brokenAttempts === 1) throw new Error('temporary');
    return name === 'Fresh' ? '601' : '602';
  });
  let firstFreshTaskAttempt = true;
  const create = vi.fn(async (input: { title: string }) => {
    if (input.title === 'Review onboarding flow' && firstFreshTaskAttempt) {
      firstFreshTaskAttempt = false;
      throw new Error('temporary task failure');
    }
  });
  const { close } = renderImport(create, 'en', members, labels, columns, createColumn);
  uploadCsv();
  csvCardFixture.forEach((record, index) => {
    record.column = original[index]!;
  });
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('2 card(s) failed'));
  expect(screen.getByText(/Could not create the “Broken” column/)).toBeInTheDocument();
  expect(create).not.toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Document API error states' }),
  );
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(createColumn.mock.calls.filter(([name]) => name === 'Fresh')).toHaveLength(1);
  expect(createColumn.mock.calls.filter(([name]) => name === 'Broken')).toHaveLength(2);
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Review onboarding flow', columnId: '601' }),
  );
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Document API error states', columnId: '602' }),
  );
});

test('refreshes the board list query after an uncertain create response', async () => {
  const original = csvCardFixture[0]!.column;
  csvCardFixture[0]!.column = 'Committed column';
  const createColumn = vi.fn(async () => {
    throw new Error('response lost');
  });
  const refreshColumns = vi.fn(async () => [{ id: '777', name: 'Committed column' }]);
  const create = vi.fn();
  const { close } = renderImport(
    create,
    'en',
    members,
    labels,
    columns,
    createColumn,
    refreshColumns,
  );
  uploadCsv();
  csvCardFixture[0]!.column = original;
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(createColumn).toHaveBeenCalledOnce();
  expect(refreshColumns).toHaveBeenCalledOnce();
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Review onboarding flow', columnId: '777' }),
  );
});

test('shows missing and ambiguous references and prevents confirmation', () => {
  const fixture = csvCardFixture[0]!;
  const originalAssignees = fixture.assignees;
  const originalLabels = fixture.labels;
  fixture.assignees = 'Nobody';
  fixture.labels = 'Bug';
  renderImport(vi.fn(), 'en', [
    ...members,
    { id: '12', name: 'Nobody' },
    { id: '13', name: 'Nobody' },
  ]);
  uploadCsv();
  const row = screen.getByText(fixture.title).closest('tr')!;
  expect(row).toHaveTextContent('More than one board member is named “Nobody”.');
  expect(within(row).getByRole('button', { name: 'Confirm row' })).toBeDisabled();
  fixture.assignees = originalAssignees;
  fixture.labels = originalLabels;
});

test('partial failures retain only failed rows and retry does not resubmit successful cards', async () => {
  let failedOnce = false;
  const create = vi.fn(async (input: { title: string }) => {
    if (input.title === 'Update Persian empty state' && !failedOnce) {
      failedOnce = true;
      throw new Error('temporary');
    }
  });
  const { close } = renderImport(create);
  uploadCsv();
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('1 card(s) failed'));
  expect(screen.getAllByRole('row')).toHaveLength(2);
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(create).toHaveBeenCalledTimes(16);
  expect(create.mock.calls.at(-1)?.[0]).toMatchObject({
    title: 'Update Persian empty state',
    columnId: '2',
    points: 2,
  });
});

test('Cancel stops dispatching rows after the active create settles', async () => {
  let finish: (() => void) | undefined;
  const create = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const { close } = renderImport(create);
  uploadCsv();
  await confirmAllRows();
  fireEvent.click(screen.getByRole('button', { name: 'Create Tasks' }));
  await waitFor(() => expect(create).toHaveBeenCalledOnce());
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  finish?.();
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(create).toHaveBeenCalledOnce();
});
