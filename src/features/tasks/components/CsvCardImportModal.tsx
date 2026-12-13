import { useRef, useState } from 'react';
import { z } from 'zod/mini';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { CheckIcon, FileTextIcon, UploadIcon, XIcon } from '../../../shared/ui/primitives/icons';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import type { TaskInput } from '../types/task-types';
import { csvCardFixture, type CsvCardRecord } from '../lib/csv-card-fixture';
import { csvCardCopy } from '../lib/csv-card-copy';
import templateUrl from '../assets/csv-to-card-template.csv?url';

type Locale = 'en' | 'fa';
type NamedId = { id: string; name: string };
type ResolvedRecord = { input: TaskInput; errors: string[] };

function normalizeName(name: string) {
  return name.trim().normalize('NFC').toLocaleLowerCase();
}

export function CsvCardImportModal({
  open,
  onClose,
  locale,
  columns,
  members,
  labels,
  canCreateColumns,
  onCreateColumn,
  onRefreshColumns,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  columns: NamedId[];
  members: NamedId[];
  labels: NamedId[];
  canCreateColumns: boolean;
  onCreateColumn: (name: string) => string | Promise<string>;
  onRefreshColumns?: () => Promise<NamedId[]>;
  onCreate: (input: TaskInput) => void | Promise<void>;
}) {
  const copy = csvCardCopy[locale];
  const fa = locale === 'fa';
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const createdColumns = useRef(new Map<string, string>());
  const [records, setRecords] = useState<CsvCardRecord[]>([]);
  const [hasUploaded, setHasUploaded] = useState(false);
  const [confirmed, setConfirmed] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState('');
  const [columnErrors, setColumnErrors] = useState<Map<string, string>>(() => new Map());
  const [busy, setBusy] = useState(false);
  const canCreate =
    records.length > 0 &&
    records.every((record) => confirmed.has(record.id) && !resolveRecord(record).errors.length);

  function resetAndClose() {
    runId.current += 1;
    setRecords([]);
    setHasUploaded(false);
    setConfirmed(new Set());
    setError('');
    setColumnErrors(new Map());
    createdColumns.current.clear();
    setColumnErrors(new Map());
    createdColumns.current.clear();
    setBusy(false);
    onClose();
  }

  function selectFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError(copy.fileType);
      return;
    }
    setError('');
    setRecords(csvCardFixture.map((record) => ({ ...record })));
    setHasUploaded(true);
    setConfirmed(new Set());
    setColumnErrors(new Map());
    createdColumns.current.clear();
  }

  function downloadTemplate() {
    const link = document.createElement('a');
    link.href = templateUrl;
    link.download = 'csv-to-card-template.csv';
    document.body.append(link);
    link.click();
    link.remove();
  }

  function resolveNames(
    value: string,
    source: NamedId[],
    missing: (name: string) => string,
    ambiguous: (name: string) => string,
    errors: string[],
  ) {
    if (!value.trim()) return [];
    return value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .flatMap((name) => {
        const matches = source.filter((entry) => normalizeName(entry.name) === normalizeName(name));
        if (!matches.length) {
          errors.push(missing(name));
          return [];
        }
        if (matches.length > 1) {
          errors.push(ambiguous(name));
          return [];
        }
        const match = matches[0];
        return match ? [match.id] : [];
      });
  }

  function resolveRecord(record: CsvCardRecord): ResolvedRecord {
    const errors: string[] = [];
    if (!record.title.trim() || record.title.trim().length > 255) errors.push(copy.errors.title);
    const priority = record.priority.trim().toLowerCase();
    if (priority && !['high', 'medium', 'low'].includes(priority))
      errors.push(copy.errors.priority);
    const pointsText = record.storyPoints.trim();
    const points = pointsText ? Number(pointsText) : null;
    if (pointsText && (!Number.isSafeInteger(points) || (points ?? 0) <= 0))
      errors.push(copy.errors.points);
    if (record.dueDate && !z.iso.datetime({ offset: true }).safeParse(record.dueDate).success)
      errors.push(copy.errors.date);
    const columnMatches = [
      ...new Map(
        columns
          .filter((column) => normalizeName(column.name) === normalizeName(record.column))
          .map((column) => [column.id, column]),
      ).values(),
    ];
    if (!record.column.trim()) errors.push(copy.errors.columnRequired);
    else if (record.column.length > 255) errors.push(copy.errors.columnTooLong);
    else if (!columnMatches.length && !canCreateColumns) errors.push(copy.errors.columnPermission);
    else if (columnMatches.length > 1)
      errors.push(copy.errors.columnAmbiguous(record.column.trim()));
    const assigneeIds = resolveNames(
      record.assignees,
      members,
      copy.errors.assigneeMissing,
      copy.errors.assigneeAmbiguous,
      errors,
    );
    const labelIds = resolveNames(
      record.labels,
      labels,
      copy.errors.labelMissing,
      copy.errors.labelAmbiguous,
      errors,
    );
    return {
      errors,
      input: {
        title: record.title.trim(),
        description: record.description.trim(),
        priority: (priority || 'medium') as TaskInput['priority'],
        columnId: columnMatches.length === 1 ? (columnMatches[0]?.id ?? '') : '',
        assigneeId: assigneeIds[0] ?? '',
        assigneeIds,
        labelIds,
        dueDate: record.dueDate || null,
        category: '',
        points,
        checklist: [],
      },
    };
  }

  async function createConfirmed() {
    if (!canCreate || busy) return;
    const currentRun = ++runId.current;
    setBusy(true);
    setError('');
    setColumnErrors(new Map());
    const failed: CsvCardRecord[] = [];
    const failedColumns = new Map<string, string>();
    const requestedColumns = new Map<string, string>();
    for (const record of records) {
      const name = record.column.trim();
      if (name.trim()) requestedColumns.set(normalizeName(name), record.column);
    }
    for (const [key, name] of requestedColumns) {
      if (currentRun !== runId.current) return;
      const existing = columns.find((column) => normalizeName(column.name) === key);
      if (existing || createdColumns.current.has(key)) continue;
      try {
        const id = await onCreateColumn(name);
        if (currentRun !== runId.current) return;
        createdColumns.current.set(key, id);
      } catch {
        let reconciledId: string | undefined;
        try {
          const refreshed = await onRefreshColumns?.();
          const matches = [
            ...new Map(
              (refreshed ?? [])
                .filter((column) => normalizeName(column.name) === key)
                .map((column) => [column.id, column]),
            ).values(),
          ];
          if (matches.length === 1) reconciledId = matches[0]?.id;
        } catch {
          // Keep the create error; the user can retry after the board query is available.
        }
        if (currentRun !== runId.current) return;
        if (reconciledId) createdColumns.current.set(key, reconciledId);
        else failedColumns.set(key, copy.errors.columnCreateFailed(name));
      }
    }
    for (const record of records) {
      if (currentRun !== runId.current) break;
      const resolved = resolveRecord(record);
      if (resolved.errors.length) {
        failed.push(record);
        continue;
      }
      const key = normalizeName(record.column);
      const columnFailure = failedColumns.get(key);
      if (columnFailure) {
        failed.push(record);
        continue;
      }
      const columnId =
        resolved.input.columnId ||
        createdColumns.current.get(key) ||
        columns.find((column) => normalizeName(column.name) === key)?.id;
      if (!columnId) {
        failed.push(record);
        failedColumns.set(key, copy.errors.columnCreateFailed(record.column.trim()));
        continue;
      }
      try {
        await onCreate({ ...resolved.input, columnId });
      } catch {
        failed.push(record);
      }
    }
    if (currentRun !== runId.current) return;
    if (!failed.length) {
      setBusy(false);
      toast.push({ title: copy.created, tone: 'success' });
      resetAndClose();
      return;
    }
    setRecords(failed);
    setConfirmed(new Set());
    setColumnErrors(
      new Map(
        failed.map((record) => [record.id, failedColumns.get(normalizeName(record.column)) ?? '']),
      ),
    );
    setError(copy.failureCount(failed.length));
    setBusy(false);
  }

  const columnLabels = [
    copy.actions,
    'Issues',
    copy.titleColumn,
    copy.descriptionColumn,
    copy.priorityColumn,
    copy.assigneesColumn,
    copy.labelsColumn,
    copy.columnColumn,
    copy.pointsColumn,
    copy.dueDateColumn,
  ];
  const recordValues = (record: CsvCardRecord) => [
    record.title,
    record.description,
    record.priority,
    record.assignees,
    record.labels,
    record.column,
    record.storyPoints,
    record.dueDate,
  ];

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={copy.title}
      description={copy.context}
      size="xl"
      surface="glass"
      className="h-[min(88dvh,52rem)]"
      classNames={{ body: 'flex min-h-0 flex-col' }}
      closeLabel={copy.close}
      footer={
        <>
          <Button variant="outline" onClick={resetAndClose}>
            {copy.cancel}
          </Button>
          {hasUploaded && (
            <Button
              disabled={!canCreate || busy}
              loading={busy}
              onClick={() => void createConfirmed()}
            >
              {copy.create}
            </Button>
          )}
        </>
      }
    >
      {records.length === 0 && hasUploaded ? (
        <p role="status" className="text-sm text-text-muted" dir={fa ? 'rtl' : 'ltr'}>
          {copy.noRecords}
        </p>
      ) : records.length === 0 ? (
        <div className="space-y-4" dir={fa ? 'rtl' : 'ltr'}>
          <h3 className="text-sm font-semibold text-text">{copy.instructionsTitle}</h3>
          <ul className="list-inside list-disc space-y-1 text-sm leading-6 text-text-muted">
            {copy.instructions.map((instruction) => (
              <li key={instruction}>{instruction}</li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <Button
              className="w-full"
              variant="outline"
              leadingIcon={<FileTextIcon className="size-4" />}
              onClick={downloadTemplate}
            >
              {copy.download}
            </Button>
            <Button
              className="w-full"
              variant="outline"
              leadingIcon={<UploadIcon className="size-4" />}
              onClick={() => fileRef.current?.click()}
            >
              {copy.upload}
            </Button>
            <input
              ref={fileRef}
              type="file"
              aria-label={copy.upload}
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                selectFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger-foreground">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3" dir={fa ? 'rtl' : 'ltr'}>
          {error && (
            <p role="alert" className="text-sm text-danger-foreground">
              {error}
            </p>
          )}
          <div
            className="min-h-0 flex-1 overflow-auto rounded-control border border-border"
            role="region"
            aria-label={copy.title}
            tabIndex={0}
          >
            <table className="min-w-287.5 border-collapse text-start text-xs">
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr>
                  {columnLabels.map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className="whitespace-nowrap border-b border-border px-3 py-2 text-start font-semibold"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((record) => {
                  const resolved = resolveRecord(record);
                  return (
                    <tr key={record.id} className="border-b border-border last:border-0">
                      <td className="whitespace-nowrap px-2 py-2">
                        {confirmed.has(record.id) ? (
                          <span role="status" className="text-success-foreground">
                            {copy.confirmed}
                          </span>
                        ) : (
                          <div className="notification-invitation-actions">
                            <Button
                              size="sm"
                              variant="success"
                              className="notification-invitation-action"
                              disabled={busy || resolved.errors.length > 0}
                              aria-label={copy.confirm}
                              title={copy.confirm}
                              onClick={() =>
                                setConfirmed((current) => new Set(current).add(record.id))
                              }
                            >
                              <CheckIcon className="notification-invitation-action__icon size-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              className="notification-invitation-action"
                              disabled={busy}
                              aria-label={copy.reject}
                              title={copy.reject}
                              onClick={() => {
                                setRecords((current) =>
                                  current.filter((entry) => entry.id !== record.id),
                                );
                                setConfirmed((current) => {
                                  const next = new Set(current);
                                  next.delete(record.id);
                                  return next;
                                });
                              }}
                            >
                              <XIcon className="notification-invitation-action__icon size-3.5" />
                            </Button>
                          </div>
                        )}
                      </td>
                      <td className="max-w-72 whitespace-pre-wrap px-3 py-2 align-top text-danger-foreground">
                        {[...resolved.errors, columnErrors.get(record.id)]
                          .filter(Boolean)
                          .join(' ') || '—'}
                      </td>
                      {recordValues(record).map((value, index) => (
                        <td
                          key={`${record.id}-${index}`}
                          className="max-w-64 whitespace-pre-wrap wrap-break-word px-3 py-2 align-top"
                        >
                          {value || '—'}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {busy && (
            <p role="status" className="text-sm text-text-muted">
              {copy.progress}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
