import { useState } from 'react';
import type { PriorityTone } from '../../../shared/ui/primitives/Badge';
import type { SprintTask, TaskPerson } from '../../tasks/public-api';
import type { BoardLocale } from '../types/board-types';

const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };

/** Display filters never change board membership, manual ordering or sprint-wide totals. */
export function useBoardFilters(allTasks: SprintTask[], people: TaskPerson[], locale: BoardLocale) {
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState<PriorityTone | ''>('');
  const [sort, setSort] = useState<'manual' | 'priority' | 'title'>('manual');
  const [myWork, setMyWork] = useState(false);
  const tasks = allTasks
    .filter((task) => {
      const assignee = people.find((person) => person.id === task.assigneeId);
      return (
        (!priority || task.priority === priority) &&
        (!myWork || task.assigneeId === 'aria') &&
        `${task.key} ${task.title} ${task.categories.join(' ')} ${assignee?.name ?? ''}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase())
      );
    })
    .sort((a, b) =>
      sort === 'priority'
        ? priorityOrder[a.priority] - priorityOrder[b.priority] || a.order - b.order
        : sort === 'title'
          ? a.title.localeCompare(b.title, locale)
          : a.order - b.order,
    );
  return {
    query,
    setQuery,
    priority,
    setPriority,
    sort,
    setSort,
    myWork,
    setMyWork,
    tasks,
    manualOrder: sort === 'manual' && !query && !priority && !myWork,
    clearFilters() {
      setQuery('');
      setPriority('');
      setMyWork(false);
    },
  };
}
