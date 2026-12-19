import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { useEffect, useMemo, useState } from 'react';

import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { Avatar, AvatarGroup } from '../../../../shared/ui/primitives/Avatar';
import { Badge } from '../../../../shared/ui/primitives/Badge';
import { CheckIcon, ChecklistIcon } from '../../../../shared/ui/primitives/icons';
import { authCopy } from '../../lib/auth-copy';

type ColumnId = 'todo' | 'doing' | 'done';

type DemoTask = {
  id: string;
  column: ColumnId;
  tagKey: 'tagDesign' | 'tagCoreApi' | 'tagAuth';
  tagClass: string;
  meta: 'due' | 'checks' | 'shipped';
  metaLabel: string;
  people: Array<{ name: string; className?: string }>;
  accent?: 'bolt' | 'shipped';
};

const INITIAL_TASKS: DemoTask[] = [
  {
    id: 'design',
    column: 'todo',
    tagKey: 'tagDesign',
    tagClass: 'bg-accent/35 text-text',
    meta: 'due',
    metaLabel: '2d',
    people: [
      { name: 'Alex Lee', className: 'border-primary/30 bg-primary-soft text-primary-foreground' },
    ],
  },
  {
    id: 'core-api',
    column: 'doing',
    tagKey: 'tagCoreApi',
    tagClass: 'bg-primary-soft text-primary-foreground',
    meta: 'checks',
    metaLabel: '7/8',
    people: [
      { name: 'Jordan Reyes', className: 'border-accent/40 bg-accent/30 text-text' },
      { name: 'Mina Kim', className: 'border-primary/30 bg-primary-soft text-primary-foreground' },
    ],
    accent: 'bolt',
  },
  {
    id: 'auth',
    column: 'done',
    tagKey: 'tagAuth',
    tagClass: 'bg-surface-2 text-text-muted',
    meta: 'shipped',
    metaLabel: 'Shipped',
    people: [{ name: 'Sam Kline', className: 'border-accent/50 bg-accent/40 text-text' }],
    accent: 'shipped',
  },
];

const COLUMN_META: Array<{
  id: ColumnId;
  count: number;
  dotClass: string;
  ghosts: number;
}> = [
  { id: 'todo', count: 3, dotClass: 'bg-text-muted/50', ghosts: 1 },
  { id: 'doing', count: 4, dotClass: 'bg-primary', ghosts: 2 },
  { id: 'done', count: 2, dotClass: 'bg-accent', ghosts: 1 },
];

const NEXT_COLUMN: Record<ColumnId, ColumnId> = {
  todo: 'doing',
  doing: 'done',
  done: 'todo',
};

function ClockGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.75" />
      <path d="M12 8v4.5l3 1.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function ChartGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path
        d="M5 19V11M12 19V5M19 19v-7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SkeletonLines() {
  return (
    <div className="space-y-1.5" aria-hidden>
      <span className="login-sprint-shimmer block h-1.5 w-[88%] rounded-full bg-surface-2" />
      <span className="login-sprint-shimmer block h-1.5 w-[62%] rounded-full bg-surface-2" />
    </div>
  );
}

function GhostSlot({ done = false }: { done?: boolean }) {
  return (
    <div
      className="flex items-center gap-2 rounded-lg border border-dashed border-border/50 bg-surface/40 px-2.5 py-2"
      aria-hidden
    >
      {done ? (
        <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckIcon className="size-2.5" />
        </span>
      ) : null}
      <span className="h-1.5 flex-1 rounded-full bg-surface-2/80" />
    </div>
  );
}

function TaskCard({
  task,
  active,
  tagLabel,
  shippedLabel,
}: {
  task: DemoTask;
  active?: boolean;
  tagLabel: string;
  shippedLabel: string;
}) {
  return (
    <article
      className={cn(
        'login-sprint-card rounded-xl border border-glass-border bg-surface p-2.5 shadow-sm sm:p-3',
        'transition-[transform,box-shadow] duration-300',
        active ? 'login-sprint-card-active shadow-md' : 'hover:-translate-y-0.5 hover:shadow-md',
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <span
          className={cn(
            'login-sprint-tag inline-flex items-center rounded-md px-1.5 text-[0.62rem] font-semibold leading-none tracking-wide',
            task.tagClass,
          )}
        >
          {tagLabel}
        </span>
        {task.accent === 'bolt' ? (
          <span className="text-primary" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-3.5 fill-current">
              <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
            </svg>
          </span>
        ) : null}
        {task.accent === 'shipped' ? (
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-on-primary">
            <CheckIcon className="size-3" />
          </span>
        ) : null}
      </div>

      <SkeletonLines />

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[0.68rem] font-medium leading-none text-text-muted">
          {task.meta === 'due' ? <ClockGlyph className="size-3.5" /> : null}
          {task.meta === 'checks' ? <ChecklistIcon className="size-3.5" /> : null}
          <span className="login-sprint-meta-label">
            {task.meta === 'shipped' ? shippedLabel : task.metaLabel}
          </span>
        </span>
        {task.people.length > 1 ? (
          <AvatarGroup people={task.people.map((person) => ({ name: person.name }))} max={2} />
        ) : (
          <Avatar
            name={task.people[0]?.name ?? 'Member'}
            size="sm"
            className={task.people[0]?.className}
          />
        )}
      </div>
    </article>
  );
}

/** Reference-style sprint board with live card motion; footprint stays fixed. */
export function AnimatedSprintBoard({ language }: { language: Language }) {
  const copy = authCopy(language);
  const reduceMotion = usePrefersReducedMotion();
  const [frame, setFrame] = useState<{
    tasks: DemoTask[];
    previous: DemoTask[];
    pulseId: string | undefined;
  }>({ tasks: INITIAL_TASKS, previous: [], pulseId: INITIAL_TASKS[1]?.id });
  const { tasks, previous, pulseId } = frame;
  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setFrame(({ tasks }) => {
        const moving = tasks.find((task) => task.column === 'todo') ?? tasks[0];
        if (!moving) return { tasks, previous: [], pulseId: undefined };
        return {
          previous: tasks,
          pulseId: moving.id,
          tasks: tasks.map((task) =>
            task.id === moving.id ? { ...task, column: NEXT_COLUMN[moving.column] } : task,
          ),
        };
      });
    }, 3800);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const columns = useMemo(() => {
    const titles: Record<ColumnId, { title: string; shortTitle: string }> = {
      todo: { title: copy.columnTodo, shortTitle: copy.columnTodo },
      doing: { title: copy.columnDoing, shortTitle: copy.columnDoingShort },
      done: { title: copy.columnDone, shortTitle: copy.columnDone },
    };
    return COLUMN_META.map((column) => ({
      ...column,
      ...titles[column.id],
      previousTask: previous.find((task) => task.column === column.id),
      task: tasks.find((task) => task.column === column.id) ?? null,
    }));
  }, [copy.columnDoing, copy.columnDoingShort, copy.columnDone, copy.columnTodo, previous, tasks]);

  return (
    <section
      aria-label={copy.boardAria}
      className={cn(
        'login-sprint-board login-float-delayed w-full rounded-[1.25rem] border border-glass-border',
        'bg-glass shadow-md backdrop-blur-sm',
        'p-3 min-[400px]:p-4 sm:p-5',
      )}
    >
      <header className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary shadow-sm">
            <ChartGlyph className="size-3.5" />
          </span>
          <h2 className="truncate text-sm font-semibold text-text sm:text-base">
            {copy.boardTitle}
          </h2>
          <Badge className="hidden h-5 bg-surface/80 px-2 text-[0.65rem] text-text-muted sm:inline-flex">
            {copy.boardComplete}
          </Badge>
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-accent" />
          <span className="size-2 rounded-full bg-secondary" />
          <span className="size-2 rounded-full bg-primary/50" />
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {columns.map((column) => (
          <div key={column.id} className="min-w-0">
            <div className="mb-2 flex h-5 items-center gap-1.5 px-0.5">
              <span className={cn('size-1.5 shrink-0 rounded-full', column.dotClass)} aria-hidden />
              <h3 className="min-w-0 truncate text-[0.65rem] font-semibold text-text-muted sm:text-xs">
                <span className="sm:hidden">{column.shortTitle}</span>
                <span className="hidden sm:inline">{column.title}</span>
              </h3>
              <span className="ms-auto inline-flex size-5 items-center justify-center rounded-full bg-surface/90 text-[0.65rem] font-semibold text-text-muted">
                {column.count}
              </span>
            </div>

            {/* Fixed column body: live card slot + ghost rows keep height stable */}
            <div className="flex h-[11rem] flex-col gap-2 min-[400px]:h-[11.5rem] sm:h-[12.25rem]">
              <div className="relative h-[7.25rem] shrink-0 min-[400px]:h-[7.5rem] sm:h-[8rem]">
                {!reduceMotion &&
                  column.previousTask &&
                  column.previousTask.id !== column.task?.id && (
                    <div
                      key={column.previousTask.id}
                      aria-hidden
                      className="absolute inset-0 pointer-events-none login-card-leave"
                    >
                      <TaskCard
                        task={column.previousTask}
                        tagLabel={copy[column.previousTask.tagKey]}
                        shippedLabel={copy.metaShipped}
                      />
                    </div>
                  )}
                {column.task && (
                  <div
                    key={column.task.id}
                    className={cn(
                      'absolute inset-0',
                      !reduceMotion &&
                        previous.length > 0 &&
                        column.task.id !== column.previousTask?.id &&
                        'login-card-enter',
                    )}
                  >
                    <TaskCard
                      task={column.task}
                      active={!reduceMotion && pulseId === column.task.id}
                      tagLabel={copy[column.task.tagKey]}
                      shippedLabel={copy.metaShipped}
                    />
                  </div>
                )}
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-1.5">
                {Array.from({ length: column.ghosts }, (_, index) => (
                  <GhostSlot key={`${column.id}-ghost-${index}`} done={column.id === 'done'} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
