import { useId, useRef, useState } from 'react';
import { tr, type Language } from '../../shared/config/locale';
import { Badge } from '../../shared/ui/primitives/Badge';
import { SelectField } from '../../shared/ui/primitives/Input';
import { ActivityAccessState } from './ActivityAccessState';
import { ActivityLogsTimeline } from './ActivityLogsTimeline';
import type { TimelineEntry } from './activity-presentation';

const sampleEvents: TimelineEntry[] = [
  {
    id: 12,
    actor: 'Aria Chen',
    action: 'card.updated.priority',
    description: "Changed priority of card 'Launch checklist' from 'Medium' to 'High'.",
    field: 'priority',
    oldValue: 'Medium',
    newValue: 'High',
    createdAt: '2026-11-25T10:30:00Z',
  },
  {
    id: 11,
    actor: 'سارا احمدی',
    action: 'card.moved',
    description: "Moved card 'بازبینی طراحی API' from 'In review' to 'Done'.",
    field: 'board_list',
    oldValue: 'In review',
    newValue: 'Done',
    createdAt: '2026-11-25T09:10:00Z',
  },
  {
    id: 10,
    actor: 'Jordan Lee',
    action: 'card.updated.is_completed',
    description: "Changed is_completed of card 'Accessibility review' from 'False' to 'True'.",
    oldValue: 'False',
    newValue: 'True',
    createdAt: '2026-11-25T08:40:00Z',
  },
  {
    id: 9,
    actor: 'Nadia Hosseini',
    action: 'card.updated.due_date',
    description: "Changed due_date of card 'Release notes' from '' to '2026-11-28'.",
    oldValue: '',
    newValue: '2026-11-28',
    createdAt: '2026-11-24T14:20:00Z',
  },
  {
    id: 8,
    actor: null,
    action: 'card.deleted',
    description: "Deleted card 'Duplicate release task'.",
    createdAt: '2026-11-24T12:05:00Z',
  },
  {
    id: 7,
    actor: 'Aria Chen',
    action: 'card.updated.description',
    description:
      "Changed description of card 'Release notes' from 'Draft' to 'Include rollout steps'.",
    createdAt: '2026-11-24T09:15:00Z',
  },
  {
    id: 6,
    actor: 'Jordan Lee',
    action: 'card.moved',
    oldValue: 'To do',
    newValue: 'In progress',
    createdAt: '2026-11-23T14:30:00Z',
  },
  {
    id: 5,
    actor: 'سارا احمدی',
    action: 'card.updated.story_points',
    description: "Changed story_points of card 'آماده‌سازی نسخهٔ آزمایشی' from '2' to '3'.",
    oldValue: '2',
    newValue: '3',
    createdAt: '2026-11-23T10:30:00Z',
  },
  {
    id: 4,
    actor: 'Aria Chen',
    action: 'card.created',
    description: "Created card 'Add follow-up notes for the sprint review'.",
    createdAt: '2026-11-23T09:30:00Z',
  },
  {
    id: 3,
    actor: 'Nadia Hosseini',
    action: 'card.updated.description',
    description: 'Clarified the acceptance criteria.',
    createdAt: '2026-11-22T14:00:00Z',
  },
  { id: 2, actor: 'Jordan Lee', action: 'card.deleted', createdAt: '2026-11-22T10:30:00Z' },
  {
    id: 1,
    actor: 'Aria Chen',
    action: 'list.created',
    description: 'Created the release planning list.',
    createdAt: '2026-11-21T08:30:00Z',
  },
];

const states = [
  { value: 'activity', en: 'Sample activity', fa: 'فعالیت‌های نمونه' },
  { value: 'loading', en: 'Loading timeline', fa: 'بارگذاری گاه‌شمار' },
  { value: 'empty', en: 'Empty timeline', fa: 'گاه‌شمار خالی' },
  { value: 'request-error', en: 'Initial request error', fa: 'خطای درخواست اولیه' },
  { value: 'pagination-error', en: 'Load more error', fa: 'خطای بارگذاری موارد بیشتر' },
  { value: 'checking-access', en: 'Checking access', fa: 'بررسی دسترسی' },
  { value: 'access-error', en: 'Access check error', fa: 'خطای بررسی دسترسی' },
  { value: 'restricted', en: 'Restricted access', fa: 'دسترسی محدود' },
] as const;

type DemoState = (typeof states)[number]['value'];

function wait(delay: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, delay);
    function abort() {
      window.clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', abort, { once: true });
  });
}

function SampleTimeline({
  boardName,
  locale,
  state,
}: {
  boardName: string;
  locale: Language;
  state: DemoState;
}) {
  const demoId = useId();
  const failed = useRef(false);
  return (
    <ActivityLogsTimeline
      queryKey={['demo-activities', demoId, state]}
      boardName={boardName}
      locale={locale}
      pageSize={6}
      loadPage={async (limit, offset, signal) => {
        await wait(state === 'loading' && offset === 0 ? 2400 : 450, signal);
        if (
          !failed.current &&
          ((state === 'request-error' && offset === 0) ||
            (state === 'pagination-error' && offset > 0))
        ) {
          failed.current = true;
          throw new Error('Simulated activity request failure');
        }
        const results = state === 'empty' ? [] : sampleEvents;
        return { count: results.length, results: results.slice(offset, offset + limit) };
      }}
    />
  );
}

export function DemoActivityLogs({ boardName, locale }: { boardName: string; locale: Language }) {
  const [state, setState] = useState<DemoState>('activity');
  const accessPreview =
    state === 'restricted' || state === 'checking-access' || state === 'access-error';
  return (
    <>
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-end justify-between gap-3 px-4 pt-4 sm:px-6 lg:px-8">
        <Badge>{tr(locale, 'Demo · Sample data', 'نسخهٔ نمایشی · داده‌های نمونه')}</Badge>
        <SelectField
          label={tr(locale, 'Demo state', 'وضعیت نمایشی')}
          surface="glass"
          containerClassName="max-w-60"
          value={state}
          options={states.map((item) => ({ value: item.value, label: item[locale] }))}
          onValueChange={(value) => {
            const item = states.find((entry) => entry.value === value);
            if (item) setState(item.value);
          }}
        />
      </div>
      {accessPreview ? (
        <ActivityAccessState
          locale={locale}
          pending={state === 'checking-access'}
          error={state === 'access-error'}
          onRetry={() => setState('activity')}
        />
      ) : (
        <SampleTimeline key={state} boardName={boardName} locale={locale} state={state} />
      )}
    </>
  );
}
