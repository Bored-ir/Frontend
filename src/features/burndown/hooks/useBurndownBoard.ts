import { useState } from 'react';

import { burndownSprints, initialEfforts } from '../lib/mock-data';
import { getDailyEffortPointValues, sprintDayDate } from '../lib/burndown-model';
import type { BurndownAccessMode, DailyEffortForm, DailyEffortRecord } from '../types/burndown';

const currentMemberId = 'sarah';
const initialSprintId = 'sprint-09';
const noEfforts: DailyEffortRecord[] = [];

function blankForm(date: string): DailyEffortForm {
  return { date, actualPoints: '', estimatedPoints: '', description: '' };
}

function formForDate(date: string, efforts: readonly DailyEffortRecord[]): DailyEffortForm {
  const existing = efforts.find(
    (effort) => effort.date === date && effort.memberId === currentMemberId,
  );
  return existing
    ? {
        date,
        actualPoints: String(existing.actualPoints),
        estimatedPoints: String(existing.estimatedPoints),
        description: existing.description,
      }
    : blankForm(date);
}

export function useBurndownBoard(emptyMode = false, selectedSprintId?: string) {
  const [sprintId, setSprintId] = useState(initialSprintId);
  const [selectedDate, setSelectedDate] = useState(() => {
    const sprint = burndownSprints.find((item) => item.id === initialSprintId);
    if (!sprint) throw new Error('The default preview sprint is missing.');
    return sprintDayDate(sprint, sprint.selectedDay);
  });
  const [effortsBySprint, setEffortsBySprint] = useState<Record<string, DailyEffortRecord[]>>(() =>
    Object.fromEntries(
      Object.entries(initialEfforts).map(([id, efforts]) => [
        id,
        efforts.map((effort) => ({ ...effort })),
      ]),
    ),
  );
  const [emptyEffortsBySprint, setEmptyEffortsBySprint] = useState<
    Record<string, DailyEffortRecord[]>
  >({});
  const [memberFilter, setMemberFilter] = useState('');
  const [accessMode, setAccessMode] = useState<BurndownAccessMode>('edit');
  const [form, setForm] = useState(() => {
    const efforts = initialEfforts[initialSprintId] ?? [];
    return emptyMode ? blankForm(selectedDate) : formForDate(selectedDate, efforts);
  });
  const activeSprint = burndownSprints.find((sprint) => sprint.id === sprintId);
  if (!activeSprint) throw new Error('The selected preview sprint is missing.');
  const selectedSprint = activeSprint;
  const activeEffortsBySprint = emptyMode ? emptyEffortsBySprint : effortsBySprint;
  const setActiveEffortsBySprint = emptyMode ? setEmptyEffortsBySprint : setEffortsBySprint;
  const efforts = activeEffortsBySprint[sprintId] ?? noEfforts;
  const canSubmitEffort = getDailyEffortPointValues(form) !== null;

  function changeSprint(nextSprintId: string) {
    const nextSprint = burndownSprints.find((sprint) => sprint.id === nextSprintId);
    if (!nextSprint) return;
    const date = sprintDayDate(nextSprint, nextSprint.selectedDay);
    setSprintId(nextSprint.id);
    setSelectedDate(date);
    setMemberFilter('');
    setForm(formForDate(date, activeEffortsBySprint[nextSprint.id] ?? noEfforts));
  }

  if (selectedSprintId !== undefined && selectedSprintId !== sprintId) {
    changeSprint(selectedSprintId);
  }

  function changeDate(date: string) {
    if (
      date < selectedSprint.startDate ||
      date > sprintDayDate(selectedSprint, selectedSprint.durationDays)
    )
      return;
    setSelectedDate(date);
    setForm(formForDate(date, efforts));
  }

  function updateForm<K extends keyof DailyEffortForm>(key: K, value: DailyEffortForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function saveEffort(canEdit: boolean) {
    if (!canEdit) return 'values';
    const pointValues = getDailyEffortPointValues(form);
    if (!pointValues) return 'values';
    const { actualPoints, estimatedPoints } = pointValues;
    if (!form.description.trim()) return 'description';

    const existing = efforts.find(
      (effort) => effort.date === selectedDate && effort.memberId === currentMemberId,
    );
    const record: DailyEffortRecord = {
      id: existing?.id ?? `effort-${crypto.randomUUID()}`,
      date: selectedDate,
      memberId: currentMemberId,
      actualPoints,
      estimatedPoints,
      completedTasks: existing?.completedTasks ?? 0,
      description: form.description.trim(),
    };

    setActiveEffortsBySprint((current) => {
      const sprintEfforts = current[sprintId] ?? [];
      const updated = existing
        ? sprintEfforts.map((effort) => (effort.id === existing.id ? record : effort))
        : [...sprintEfforts, record];
      return { ...current, [sprintId]: updated };
    });
    setForm({
      date: selectedDate,
      actualPoints: String(actualPoints),
      estimatedPoints: String(estimatedPoints),
      description: record.description,
    });
    return 'saved';
  }

  function changeAccessMode() {
    setAccessMode((current) =>
      current === 'disable' ? 'view' : current === 'view' ? 'edit' : 'disable',
    );
  }

  return {
    sprintId,
    activeSprint,
    selectedDate,
    efforts,
    memberFilter,
    accessMode,
    form,
    canSubmitEffort,
    setMemberFilter,
    changeSprint,
    changeDate,
    updateForm,
    saveEffort,
    changeAccessMode,
  };
}
