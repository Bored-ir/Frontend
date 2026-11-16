import { useId, useState, type ReactNode } from 'react';
import { cn } from '../../shared/lib/cn';
import { glassPanelClass, type UiSurface } from '../../shared/ui/glass';
import { BurndownChart, type BurndownData } from '../../shared/ui/charts/BurndownChart';
import { ActivityItem } from '../../shared/ui/compositions/ActivityItem';
import { Checklist } from '../../shared/ui/compositions/Checklist';
import { ContributionTable } from '../../shared/ui/compositions/ContributionTable';
import { FeedbackCard } from '../../shared/ui/compositions/FeedbackCard';
import { KanbanColumn } from '../../shared/ui/compositions/KanbanColumn';
import { InlineAlert } from '../../shared/ui/feedback/InlineAlert';
import { DatePickerPopover } from '../../shared/ui/overlays/DatePickerPopover';
import { Modal } from '../../shared/ui/overlays/Modal';
import { SidePanel } from '../../shared/ui/overlays/SidePanel';
import { Button } from '../../shared/ui/primitives/Button';
import { SelectField, TextInput } from '../../shared/ui/primitives/Input';
import { ProgressBar, ProgressRing } from '../../shared/ui/primitives/Progress';
import { StatCard } from '../../shared/ui/primitives/StatCard';
import { Switch } from '../../shared/ui/primitives/Switch';
import { Tabs } from '../../shared/ui/primitives/Tabs';
import { TaskCard } from '../../shared/ui/primitives/TaskCard';
import { exampleChecklist, syntheticObservations } from './kit-examples';

function ExampleSection({
  title,
  description,
  surface,
  children,
}: {
  title: string;
  description: string;
  surface: UiSurface;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'min-w-0 space-y-5 rounded-card p-4 sm:p-6',
        surface === 'glass' ? glassPanelClass : 'border border-border bg-surface shadow-sm',
      )}
    >
      <header className="space-y-1">
        <h2 className="text-lg font-semibold text-text">{title}</h2>
        <p className="text-sm text-text-muted">{description}</p>
      </header>
      {children}
    </section>
  );
}

export function AdvancedKitExamples({ surface = 'solid' }: { surface?: UiSurface }) {
  const [dataState, setDataState] = useState<BurndownData['state']>('ready');
  const [density, setDensity] = useState<'compact' | 'comfortable'>('comfortable');
  const [voted, setVoted] = useState(false);
  const [items, setItems] = useState(exampleChecklist);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('todo');
  const [error, setError] = useState('');
  const [tasks, setTasks] = useState([
    { id: 'example', title: 'Review the reusable UI kit', status: 'todo' },
  ]);
  const [rtlTab, setRtlTab] = useState('overview');
  const [rtlSwitch, setRtlSwitch] = useState(true);
  const [date, setDate] = useState<Date | null>(new Date(2026, 10, 12));
  const formId = useId();
  const toggleItem = (id: string, completed: boolean) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, completed } : item)));
  const data: BurndownData =
    dataState === 'ready'
      ? { state: 'ready', observations: syntheticObservations }
      : dataState === 'empty'
        ? { state: 'empty', message: 'This example has no observations yet.' }
        : dataState === 'error'
          ? {
              state: 'error',
              message: 'Example observations could not be loaded.',
              onRetry: () => setDataState('ready'),
            }
          : { state: 'loading' };

  return (
    <div className="space-y-6" data-advanced-kit>
      <ExampleSection
        title="7. Metrics, progress and burndown"
        description="Deterministic synthetic observations. Missing actual values remain missing. Use arrows to inspect observations; source data is available below the chart."
        surface={surface}
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Metric density">
          {(['compact', 'comfortable'] as const).map((option) => (
            <Button
              key={option}
              variant="outline"
              size="sm"
              surface={surface}
              aria-pressed={density === option}
              onClick={() => setDensity(option)}
            >
              {option === 'compact' ? 'Compact metrics' : 'Comfortable metrics'}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Remaining work"
            value="12"
            unit="points"
            supportingText="Latest observed value · Day 6"
            surface={surface}
            density={density}
          />
          <StatCard
            label="Completed checklist"
            value={items.filter((item) => item.completed).length}
            unit={'of ' + items.length}
            supportingText="Derived from the example below"
            surface={surface}
            density={density}
          />
          <StatCard
            label="Observation status"
            value="5 / 9"
            supportingText="Five actual values; gaps stay missing"
            surface={surface}
            density={density}
          />
        </div>
        <div className="flex items-center gap-5 rounded-control border border-border p-4">
          <ProgressRing label="Example sprint goal" value={62.5} />
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="text-sm font-semibold">Example sprint goal</h3>
            <p className="text-xs text-text-muted">20 of 32 points completed</p>
            <ProgressBar label="Example goal progress" value={20} max={32} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chart data state">
          {(['ready', 'loading', 'empty', 'error'] as const).map((state) => (
            <Button
              key={state}
              variant="outline"
              size="sm"
              surface={surface}
              aria-pressed={dataState === state}
              onClick={() => setDataState(state)}
            >
              {state[0]?.toUpperCase() + state.slice(1)}
            </Button>
          ))}
        </div>
        <BurndownChart
          title="Sprint burndown"
          description="Synthetic example · ideal, actual and estimated daily values in display order"
          unit="points"
          data={data}
          surface={surface}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs text-text-muted">Indeterminate progress</p>
            <ProgressBar label="Loading goal" />
            <ProgressRing label="Loading summary" />
          </div>
          <InlineAlert tone="info" title="Observation gaps are preserved">
            Day 4 and future actual values are absent. The chart does not connect a line across a
            missing observation.
          </InlineAlert>
        </div>
      </ExampleSection>

      <ExampleSection
        title="8. Feedback, checklist and activity"
        description="Controlled presentation components. The caller owns values, callbacks and permissions; these examples reset on reload."
        surface={surface}
      >
        <div className="grid items-start gap-6 md:grid-cols-2">
          <FeedbackCard
            author="Jordan Lee"
            category="What went well"
            surface={surface}
            vote={{
              count: 4 + Number(voted),
              pressed: voted,
              onPressedChange: setVoted,
              label: 'Vote for clearer review feedback',
            }}
          >
            Smaller review batches helped us give clearer feedback and kept long-running tasks
            visible.
          </FeedbackCard>
          <Checklist
            title="Review checklist"
            items={items}
            onToggle={toggleItem}
            onAdd={(label) =>
              setItems((current) => [
                ...current,
                { id: crypto.randomUUID(), label, completed: false },
              ])
            }
          />
          <div className="space-y-4">
            <h3 className="font-semibold">Activity</h3>
            <ActivityItem
              author="Ava Kim"
              dateTime="2026-10-30T09:30:00+03:30"
              timeLabel="30 Oct · 09:30 Tehran"
            >
              The keyboard review is ready. Please include the mobile and RTL examples.
            </ActivityItem>
            <ActivityItem
              author="Jordan Lee"
              dateTime="2026-10-30T10:15:00+03:30"
              timeLabel="30 Oct · 10:15 Tehran"
            >
              Added a source-data alternative for chart observations.
            </ActivityItem>
          </div>
          <InlineAlert tone="success" title="Review feedback recorded">
            Static success example. Dynamic alerts can opt into polite or assertive announcements.
          </InlineAlert>
        </div>
        <ContributionTable
          caption="Synthetic contribution log"
          rows={[
            {
              id: 'a',
              member: 'Ava Kim',
              activity: 'Reviewed field interactions',
              amount: '3 items',
              dateLabel: '30 Oct 2026',
            },
            {
              id: 'b',
              member: 'Jordan Lee',
              activity: 'Documented missing observations',
              amount: '1 note',
              dateLabel: '30 Oct 2026',
            },
          ]}
        />
        <details className="space-y-3 text-sm">
          <summary className="cursor-pointer text-primary-foreground">
            Empty and disabled examples
          </summary>
          <Checklist title="Empty checklist" items={[]} onToggle={() => undefined} />
          <Checklist
            title="Read-only checklist example"
            items={exampleChecklist}
            onToggle={() => undefined}
            disabled
          />
          <FeedbackCard
            author="Ava Kim"
            category="How to improve"
            surface={surface}
            vote={{
              count: 0,
              pressed: false,
              onPressedChange: () => undefined,
              label: 'Voting unavailable',
              disabled: true,
            }}
          >
            Voting can be disabled by the caller.
          </FeedbackCard>
          <ContributionTable caption="Empty contribution log" rows={[]} />
        </details>
      </ExampleSection>

      <ExampleSection
        title="9. Column, creation and detail panel"
        description="A focused column composition and example form, built with existing kit controls. All changes stay in memory."
        surface={surface}
      >
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <KanbanColumn
            title="Example tasks"
            count={tasks.length}
            emptyMessage="No tasks in this example."
            onAdd={() => {
              setError('');
              setCreateOpen(true);
            }}
            addLabel="Create example task"
            surface={surface}
          >
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                title={task.title}
                status={{
                  tone: task.status === 'doing' ? 'doing' : 'todo',
                  label: task.status === 'doing' ? 'In Progress' : 'To Do',
                }}
                surface={surface}
                description="An isolated component example with no board or API behavior."
                footer={
                  <Button
                    size="sm"
                    variant="ghost"
                    surface={surface}
                    onClick={() => setDetailOpen(true)}
                  >
                    Inspect example
                  </Button>
                }
              />
            ))}
          </KanbanColumn>
          <div className="space-y-4">
            <KanbanColumn
              title="Empty column"
              count={0}
              emptyMessage="New example tasks will appear here when provided by the caller."
              surface={surface}
            />
            <InlineAlert tone="warning" title="Permission-dependent actions">
              Callers can omit add actions or disable controls. The kit does not assign business
              permissions.
            </InlineAlert>
          </div>
        </div>
      </ExampleSection>

      <ExampleSection
        title="10. Persian and RTL"
        description="Long-content and mixed-direction examples. This Gregorian picker uses Persian formatting; the sprint date picker section also demonstrates the Solar Hijri calendar."
        surface={surface}
      >
        <div lang="fa" dir="rtl" className="space-y-4">
          <Tabs
            aria-label="نمونه زبانه‌ها"
            value={rtlTab}
            onChange={setRtlTab}
            items={[
              {
                id: 'overview',
                label: 'نمای کلی',
                panel:
                  'نمونهٔ آزمایشی برای بررسی نمایش متن فارسی و حرکت صفحه‌کلید در رابط راست‌به‌چپ.',
              },
              {
                id: 'details',
                label: 'جزئیات',
                panel: 'برای جابه‌جایی میان زبانه‌ها از کلیدهای جهت استفاده کنید.',
              },
            ]}
          />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <TextInput
              label="عنوان طولانی برای بررسی خوانایی و نمایش در اندازه‌های مختلف"
              defaultValue="بررسی دسترس‌پذیری کنترل‌های مشترک"
              surface={surface}
            />
            <SelectField
              label="وضعیت نمونه"
              surface={surface}
              options={[
                { value: 'todo', label: 'برای انجام' },
                { value: 'doing', label: 'در دست انجام' },
                { value: 'review', label: 'برای بررسی' },
              ]}
            />
            <Switch
              label="اعلان‌های نمونه فعال هستند"
              checked={rtlSwitch}
              onCheckedChange={setRtlSwitch}
            />
            <DatePickerPopover
              surface={surface}
              value={date}
              onChange={setDate}
              locale="fa-IR"
              weekStartsOn={6}
              label="تاریخ میلادی"
              labels={{ previous: 'ماه قبل', next: 'ماه بعد', clear: 'پاک کردن', apply: 'انتخاب' }}
              trigger={
                <Button variant="outline" surface={surface}>
                  تاریخ میلادی
                </Button>
              }
            />
          </div>
          <TaskCard
            title="بررسی یک عنوان طولانی فارسی برای جلوگیری از بیرون‌زدگی متن در کارت و حفظ خوانایی در نمایشگر کوچک"
            description="ایمیل نمونه: "
            footer={<bdi dir="ltr">review@example.test</bdi>}
            surface={surface}
            compact
          />
        </div>
      </ExampleSection>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create example task"
        description="Synthetic gallery data only."
        surface={surface}
        footer={
          <>
            <Button variant="outline" surface={surface} onClick={() => setCreateOpen(false)}>
              Cancel example
            </Button>
            <Button type="submit" form={formId}>
              Add example
            </Button>
          </>
        }
      >
        <form
          id={formId}
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) {
              setError('Enter an example task title.');
              return;
            }
            setTasks((current) => [
              ...current,
              { id: crypto.randomUUID(), title: title.trim(), status },
            ]);
            setTitle('');
            setStatus('todo');
            setError('');
            setCreateOpen(false);
          }}
        >
          {error ? (
            <InlineAlert title="Check the example form" tone="error" announcement="assertive">
              {error}
            </InlineAlert>
          ) : null}
          <TextInput
            label="Example task title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            error={error}
            surface={surface}
            required
          />
          <SelectField
            label="Example task status"
            value={status}
            onValueChange={setStatus}
            surface={surface}
            options={[
              { value: 'todo', label: 'To Do' },
              { value: 'doing', label: 'In Progress' },
            ]}
            required
          />
        </form>
      </Modal>
      <SidePanel
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="Task detail example"
        description="Reusable side-panel behavior with nested fields."
        surface={surface}
      >
        <InlineAlert title="Synthetic detail content">
          This panel demonstrates focus, scrolling and dismissal.
        </InlineAlert>
        <SelectField
          label="Detail status"
          options={[
            { value: 'todo', label: 'To Do' },
            { value: 'review', label: 'In Review' },
          ]}
          surface={surface}
        />
        <Checklist title="Detail checklist" items={items} onToggle={toggleItem} />
        <ActivityItem
          author="Ava Kim"
          dateTime="2026-10-30T09:30:00+03:30"
          timeLabel="30 Oct · 09:30 Tehran"
        >
          Check the same components in both surface styles.
        </ActivityItem>
      </SidePanel>
    </div>
  );
}
