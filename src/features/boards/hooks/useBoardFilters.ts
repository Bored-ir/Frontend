import { useState } from 'react';
import { taskPriorityConfig, type TaskPriority } from '../../../shared/lib/task-priority';
import { formatTaskKey, type SprintTask, type TaskPerson } from '../../tasks/public-api';
import type { BoardLocale } from '../types/board-types';

export function useBoardFilters() {
  const [query, setQuery] = useState('');
  const [useEmbedding, setUseEmbedding] = useState(false);
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [category, setCategory] = useState('');
  const [storyPoint, setStoryPoint] = useState<number | null>(null);
  const [label, setLabel] = useState('');
  const [sort, setSort] = useState<'manual' | 'priority' | 'title'>('manual');
  const [myWork, setMyWork] = useState(false);
  return {
    query,
    setQuery,
    useEmbedding,
    setUseEmbedding,
    priority,
    setPriority,
    category,
    setCategory,
    label,
    setLabel,
    storyPoint,
    setStoryPoint,
    sort,
    setSort,
    myWork,
    setMyWork,
    request: {
      search: query.trim(),
      use_embedding: useEmbedding,
      priority,
      label,
      story_point: storyPoint,
    },
    manualOrder:
      sort === 'manual' &&
      !query &&
      !priority &&
      !category &&
      !label &&
      storyPoint === null &&
      !myWork,
    clearFilters() {
      setQuery('');
      setUseEmbedding(false);
      setPriority('');
      setCategory('');
      setLabel('');
      setStoryPoint(null);
      setMyWork(false);
    },
  };
}
export type BoardFilterState = ReturnType<typeof useBoardFilters>;
export function selectBoardTasks(
  allTasks: SprintTask[],
  people: TaskPerson[],
  locale: BoardLocale,
  filters: BoardFilterState,
  serverFiltered: boolean,
) {
  return allTasks
    .filter((task) => {
      if (serverFiltered) return true;
      const assignee = people.find((person) => person.id === task.assigneeId);
      return (
        (!filters.priority || task.priority === filters.priority) &&
        (!filters.category || task.category === filters.category) &&
        (filters.storyPoint === null || task.points === filters.storyPoint) &&
        (!filters.myWork || task.assigneeId === '1') &&
        `${formatTaskKey(task.backendId)} ${task.title} ${task.category} ${assignee?.name ?? ''}`
          .toLocaleLowerCase()
          .includes(filters.query.trim().toLocaleLowerCase())
      );
    })
    .sort((a, b) =>
      filters.sort === 'priority'
        ? taskPriorityConfig[a.priority].order - taskPriorityConfig[b.priority].order ||
          a.order - b.order
        : filters.sort === 'title'
          ? a.title.localeCompare(b.title, locale)
          : a.order - b.order,
    );
}
