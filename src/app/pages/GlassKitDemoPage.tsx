import { useState, type ReactNode } from 'react';
import { AdvancedKitExamples } from './AdvancedKitExamples';
import { DatePickerExamples } from './DatePickerExamples';

import {
  graphiteSunset,
  paletteSwatches,
  warmStone,
  type PaletteTokenKey,
} from '../../shared/config/palettes';
import { cn } from '../../shared/lib/cn';
import { useTheme } from '../../shared/hooks/useTheme';
import { glassPanelClass } from '../../shared/ui/glass';
import { ToastProvider } from '../../shared/ui/feedback/Toast';
import { useToast } from '../../shared/ui/feedback/toast-context';
import { DatePickerPopover } from '../../shared/ui/overlays/DatePickerPopover';
import { DropdownMenu } from '../../shared/ui/overlays/DropdownMenu';
import { Modal } from '../../shared/ui/overlays/Modal';
import { AssignPopover } from '../../shared/ui/overlays/Popover';
import { Tooltip } from '../../shared/ui/overlays/Tooltip';
import { AvatarGroup } from '../../shared/ui/primitives/Avatar';
import { Badge, PriorityChip } from '../../shared/ui/primitives/Badge';
import { Button } from '../../shared/ui/primitives/Button';
import { Checkbox } from '../../shared/ui/primitives/Checkbox';
import {
  FileUpload,
  PasswordInput,
  PhoneInput,
  SearchInput,
  SelectField,
  Textarea,
  TextInput,
} from '../../shared/ui/primitives/Input';
import { OtpInput } from '../../shared/ui/primitives/OtpInput';
import { ProjectCard } from '../../shared/ui/primitives/ProjectCard';
import { Radio } from '../../shared/ui/primitives/Radio';
import { Switch } from '../../shared/ui/primitives/Switch';
import { Tabs } from '../../shared/ui/primitives/Tabs';
import { TaskCard } from '../../shared/ui/primitives/TaskCard';
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  InfoIcon,
  MoreIcon,
  PlusIcon,
  QuestionIcon,
  TrashIcon,
} from '../../shared/ui/primitives/icons';

function GlassSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={cn(glassPanelClass, 'space-y-4 rounded-glass p-4 sm:p-6')}>
      <header className="space-y-1">
        <h2 className="text-lg font-semibold text-text">{title}</h2>
        <p className="text-sm text-text-muted">{description}</p>
      </header>
      {children}
    </section>
  );
}

function ColorSwatch({ name, hex, className }: { name: string; hex?: string; className: string }) {
  return (
    <div className="space-y-1.5">
      <div className={cn('h-14 rounded-lg border border-glass-border', className)} />
      <p className="text-xs font-medium text-text">{name}</p>
      {hex ? <p className="font-mono text-[0.65rem] text-text-muted">{hex}</p> : null}
    </div>
  );
}

function GlassBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh bg-bg text-text" lang="en" dir="ltr">
      <div aria-hidden className="glass-showcase-backdrop pointer-events-none fixed inset-0" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function GlassKitContent() {
  const { theme, toggleTheme } = useTheme();
  const { push } = useToast();
  const [tab, setTab] = useState('all');
  const [otp, setOtp] = useState('');
  const [notifications, setNotifications] = useState(true);
  const [taskDone, setTaskDone] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [assignee, setAssignee] = useState('Unassigned');

  return (
    <GlassBackdrop>
      <a
        href="#glass-kit-main"
        className="absolute start-4 top-4 z-50 -translate-y-16 rounded-control bg-primary px-3 py-2 text-sm text-on-primary transition focus:translate-y-0"
      >
        Skip to content
      </a>

      <header
        className={cn(glassPanelClass, 'sticky top-0 z-30 rounded-none border-x-0 border-t-0')}
      >
        <div className="mx-auto flex w-full max-w-showcase flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="text-xs font-medium uppercase tracking-wide text-primary-foreground">
            KarBoard glass kit
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/sprint-board"
              className="inline-flex h-button-sm items-center rounded-control border border-glass-border bg-glass-field px-3 text-xs font-medium text-text hover:bg-glass-strong"
            >
              Sprint Board
            </a>
            <a
              href="/ui-kit"
              className={cn(
                'inline-flex h-button-sm items-center justify-center rounded-control border border-glass-border',
                'bg-glass-field px-3 text-xs font-medium text-text shadow-sm backdrop-blur-glass hover:bg-glass-strong',
              )}
            >
              Solid UI kit
            </a>
            <Button
              variant="outline"
              size="sm"
              surface="glass"
              onClick={toggleTheme}
              aria-pressed={theme === 'dark'}
            >
              {theme === 'light' ? 'Dark mode' : 'Light mode'}
            </Button>
            <Button
              size="sm"
              onClick={() =>
                push({
                  tone: 'success',
                  title: 'Project created',
                  description: 'Toast messages expand with their content.',
                })
              }
            >
              Toast
            </Button>
          </div>
        </div>
      </header>

      <main
        id="glass-kit-main"
        className="mx-auto w-full max-w-showcase space-y-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-text sm:text-3xl">Glass UI showcase</h1>
          <p className="max-w-3xl text-sm text-text sm:text-base">
            Same kit as{' '}
            <code className="rounded bg-glass-field px-1.5 py-0.5 text-xs">/ui-kit</code>, rendered
            with frosted surfaces. Pass{' '}
            <code className="rounded bg-glass-field px-1.5 py-0.5 text-xs">
              surface=&quot;glass&quot;
            </code>{' '}
            on shared controls.
          </p>
        </div>

        <GlassSection
          title="1. Color tokens"
          description={`${theme === 'light' ? warmStone.name : graphiteSunset.name} — palette on glass panels.`}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {paletteSwatches.map((swatch) => {
              const palette = theme === 'light' ? warmStone : graphiteSunset;
              const hex = palette[swatch.key as PaletteTokenKey];
              return (
                <ColorSwatch
                  key={swatch.key}
                  name={swatch.label}
                  hex={hex}
                  className={swatch.className}
                />
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ColorSwatch name="Success" className="bg-success" />
            <ColorSwatch name="Danger" className="bg-danger" />
            <ColorSwatch name="Warning" className="bg-warning" />
            <ColorSwatch name="Info" className="bg-info" />
          </div>
        </GlassSection>

        <GlassSection
          title="2. Buttons and variants"
          description="Primary / success / danger stay solid. Outline, ghost, secondary, and soft use glass fills."
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" surface="glass" variant="outline">
              Small
            </Button>
            <Button surface="glass" variant="outline">
              Kit standard
            </Button>
            <Button size="lg" surface="glass" variant="outline">
              Large
            </Button>
            <Button size="icon" variant="outline" surface="glass" aria-label="Add">
              <PlusIcon className="size-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary" surface="glass">
              Secondary
            </Button>
            <Button variant="outline" surface="glass">
              Outline
            </Button>
            <Button variant="ghost" surface="glass">
              Ghost
            </Button>
            <Button variant="soft" surface="glass">
              Soft / Tinted
            </Button>
            <Button variant="success">Success</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Loading</Button>
            <Button disabled surface="glass" variant="outline">
              Disabled
            </Button>
          </div>
          <div className="w-full max-w-auth-column">
            <Button type="button" size="auth" trailingIcon={<ArrowRightIcon className="size-4" />}>
              Log in
            </Button>
          </div>
        </GlassSection>

        <GlassSection
          title="3. Form components"
          description="Glass fields are 398×44. Phone has no country selector. OTP is six digits."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <TextInput surface="glass" label="Project name (kit)" placeholder="Website redesign" />
            <TextInput
              surface="glass"
              label="Email (auth density)"
              density="auth"
              placeholder="you@example.com"
              type="email"
            />
            <PasswordInput
              surface="glass"
              label="Password"
              placeholder="Enter password"
              autoComplete="new-password"
            />
            <PhoneInput
              surface="glass"
              label="Phone number"
              placeholder="09121234567"
              error="Please enter a valid phone number. Long validation text must wrap without overlapping the next field."
            />
            <SearchInput surface="glass" label="Search" placeholder="Search tasks" />
            <SelectField
              surface="glass"
              label="Status"
              options={[
                { value: 'todo', label: 'To Do' },
                { value: 'doing', label: 'In Progress' },
                { value: 'review', label: 'In Review' },
                { value: 'done', label: 'Completed' },
              ]}
              defaultValue="doing"
            />
            <Textarea surface="glass" label="Description" placeholder="Add project details" />
            <TextInput
              surface="glass"
              label="Success example"
              defaultValue="Valid value"
              tone="success"
            />
            <TextInput surface="glass" label="Disabled" defaultValue="Read only" disabled />
            <FileUpload surface="glass" label="Attachment" hint="PNG, PDF up to 5MB" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Checkbox label="Notify me" defaultChecked />
            <Radio name="glass-priority" label="High" defaultChecked />
            <Radio name="glass-priority" label="Medium" />
            <Switch
              label="Email notifications"
              checked={notifications}
              onCheckedChange={setNotifications}
            />
          </div>
          <OtpInput surface="glass" value={otp} onChange={setOtp} />
        </GlassSection>

        <GlassSection
          title="4. Modals and overlays"
          description="Glass modals — max widths small 400 / standard 480 / large 720. Height is content-driven."
        >
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setCreateOpen(true)}>Create project</Button>
            <Button variant="outline" surface="glass" onClick={() => setConfirmOpen(true)}>
              Confirm
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
            <Button variant="success" onClick={() => setSuccessOpen(true)}>
              Success
            </Button>
            <Button variant="soft" surface="glass" onClick={() => setInfoOpen(true)}>
              Info
            </Button>
            <Button variant="secondary" surface="glass" onClick={() => setSettingsOpen(true)}>
              Large settings
            </Button>
            <AssignPopover
              label="Assign to"
              people={[
                { id: '1', name: 'Jordan Lee' },
                { id: '2', name: 'Ava Kim' },
                { id: '3', name: 'Priya Shah' },
              ]}
              onSelect={(person) => {
                setAssignee(person.name);
                push({ tone: 'info', title: `Assigned to ${person.name}` });
              }}
              trigger={
                <Button variant="outline" surface="glass">
                  Assign ({assignee})
                </Button>
              }
            />
            <DatePickerPopover
              surface="glass"
              value={selectedDate}
              onChange={setSelectedDate}
              trigger={
                <Button
                  variant="outline"
                  surface="glass"
                  leadingIcon={<CalendarIcon className="size-4" />}
                >
                  {selectedDate
                    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(selectedDate)
                    : 'Date picker'}
                </Button>
              }
            />
            <Tooltip content="Keyboard and pointer friendly">
              <Button variant="ghost" surface="glass">
                Tooltip
              </Button>
            </Tooltip>
          </div>
        </GlassSection>

        <GlassSection
          title="5. Feedback and toasts"
          description="Same toast stack as the solid kit — height auto; long copy wraps."
        >
          <div className="flex flex-wrap gap-2">
            <Button
              variant="success"
              onClick={() =>
                push({ tone: 'success', title: 'Project created', description: 'Board is ready.' })
              }
            >
              Success
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                push({
                  tone: 'error',
                  title: 'Failed to save changes to the sprint board',
                  description:
                    'The server rejected the request because another teammate updated the same cards. Reopen the board, refresh, and try again without losing local drafts.',
                  action: { label: 'Retry', onClick: () => undefined },
                })
              }
            >
              Long error
            </Button>
            <Button
              variant="outline"
              surface="glass"
              onClick={() =>
                push({
                  tone: 'warning',
                  title: 'Action required',
                  description: 'Review pending changes.',
                })
              }
            >
              Warning
            </Button>
            <Button
              variant="soft"
              surface="glass"
              onClick={() =>
                push({
                  tone: 'info',
                  title: 'New update available',
                  description: 'Refresh when convenient.',
                })
              }
            >
              Info
            </Button>
          </div>
        </GlassSection>

        <GlassSection
          title="6. Project management components"
          description="Task and project cards on frosted glass. Task cards are 280px wide."
        >
          <Tabs
            aria-label="Board views"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'all', label: 'All', panel: 'All task types are shown below.' },
              { id: 'board', label: 'Board', panel: 'Board view groups tasks by status.' },
              { id: 'list', label: 'List', panel: 'List view presents tasks in a sequence.' },
              { id: 'calendar', label: 'Calendar', panel: 'Calendar view organizes dated tasks.' },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Badge tone="todo">To Do</Badge>
            <Badge tone="doing">In Progress</Badge>
            <Badge tone="review">In Review</Badge>
            <Badge tone="done">Completed</Badge>
            <Badge tone="blocked">Blocked</Badge>
            <PriorityChip priority="urgent" label="Urgent" />
            <PriorityChip priority="high" label="High" />
            <PriorityChip priority="medium" label="Medium" />
            <PriorityChip priority="low" label="Low" />
          </div>
          <AvatarGroup
            people={[
              { name: 'Jordan Lee' },
              { name: 'Ava Kim' },
              { name: 'Priya Shah' },
              { name: 'Sam Ortiz' },
            ]}
            onAdd={() => push({ tone: 'info', title: 'Invite flow pending API' })}
          />
          <div className="flex flex-wrap gap-4">
            <TaskCard
              surface="glass"
              title="Design homepage"
              description="Finalize hero layout and spacing tokens."
              taskId="#KAR-123"
              completed={taskDone}
              onCompletedChange={setTaskDone}
              status={{ tone: 'doing', label: 'In Progress' }}
              tags={[
                { label: 'Design' },
                { label: 'High', className: 'bg-danger-soft text-danger' },
              ]}
              people={[{ name: 'Jordan Lee' }, { name: 'Ava Kim' }]}
              commentCount={3}
              attachmentCount={2}
              dueLabel="Due Apr 12"
            />
            <TaskCard
              surface="glass"
              title="Fix login validation"
              compact
              status={{ tone: 'review', label: 'In Review' }}
              tags={[{ label: 'Bug', className: 'bg-danger-soft text-danger' }]}
              people={[{ name: 'Priya Shah' }]}
              commentCount={1}
            />
            <ProjectCard
              surface="glass"
              className="w-full max-w-task-card"
              title="Website Redesign"
              description="Public site refresh board."
              taskCountLabel="12 tasks"
              memberCountLabel="5 members"
              dateLabel="Apr 2024"
              people={[{ name: 'Jordan Lee' }, { name: 'Ava Kim' }, { name: 'Priya Shah' }]}
              menuSlot={
                <DropdownMenu
                  label="Project actions"
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      surface="glass"
                      aria-label="Project actions"
                    >
                      <MoreIcon className="size-4" />
                    </Button>
                  }
                  items={[
                    { id: 'view', label: 'View details' },
                    { id: 'duplicate', label: 'Duplicate' },
                    { id: 'move', label: 'Move to' },
                    { id: 'archive', label: 'Archive' },
                    {
                      id: 'delete',
                      label: 'Delete',
                      danger: true,
                      onSelect: () => setDeleteOpen(true),
                    },
                  ]}
                />
              }
            />
          </div>
        </GlassSection>
        <AdvancedKitExamples surface="glass" />
        <DatePickerExamples surface="glass" />
      </main>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        surface="glass"
        size="standard"
        title="Create Project"
        description="Name your board to get started."
        footer={
          <>
            <Button variant="outline" surface="glass" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setCreateOpen(false);
                setSuccessOpen(true);
              }}
              disabled={!projectName.trim()}
            >
              Create
            </Button>
          </>
        }
      >
        <TextInput
          surface="glass"
          label="Project name"
          value={projectName}
          onChange={(event) => setProjectName(event.target.value)}
          placeholder="Website Redesign"
        />
        <Textarea
          surface="glass"
          label="Description"
          value={projectDescription}
          onChange={(event) => setProjectDescription(event.target.value)}
          placeholder="Optional details"
        />
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        surface="glass"
        size="small"
        title="Are you sure?"
        description="This action can be reviewed again before it becomes permanent."
        icon={<QuestionIcon className="size-5" />}
        footer={
          <>
            <Button variant="outline" surface="glass" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setConfirmOpen(false)}>Continue</Button>
          </>
        }
      />

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        surface="glass"
        size="small"
        title="Delete this project?"
        description="The board and its tasks will be removed for everyone."
        tone="danger"
        icon={<TrashIcon className="size-5" />}
        footer={
          <>
            <Button variant="outline" surface="glass" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDeleteOpen(false);
                push({ tone: 'error', title: 'Project deleted' });
              }}
            >
              Delete
            </Button>
          </>
        }
      />

      <Modal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        surface="glass"
        size="small"
        title="Project created!"
        description="You can invite teammates whenever you are ready."
        tone="success"
        icon={<CheckIcon className="size-5" />}
        footer={
          <Button
            onClick={() => {
              setSuccessOpen(false);
              setProjectName('');
              setProjectDescription('');
            }}
          >
            Done
          </Button>
        }
      />

      <Modal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        surface="glass"
        size="small"
        title="Invite your team"
        description="Share the board link after authentication is connected."
        tone="info"
        icon={<InfoIcon className="size-5" />}
        footer={<Button onClick={() => setInfoOpen(false)}>Got it</Button>}
      />

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        surface="glass"
        size="large"
        title="Board settings"
        description="Large glass settings modal (720px) for denser configuration."
        footer={
          <>
            <Button variant="outline" surface="glass" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setSettingsOpen(false)}>Save changes</Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            surface="glass"
            label="Board name"
            defaultValue="Website Redesign"
            density="auth"
          />
          <SelectField
            surface="glass"
            label="Visibility"
            density="auth"
            options={[
              { value: 'private', label: 'Private' },
              { value: 'team', label: 'Team' },
            ]}
            defaultValue="team"
          />
          <Textarea
            surface="glass"
            label="Working agreements"
            defaultValue="Ship small, review in Review column, no silent scope changes."
            containerClassName="md:col-span-2"
          />
          <Switch
            label="Allow member invitations"
            checked={notifications}
            onCheckedChange={setNotifications}
          />
          <p className="md:col-span-2 text-sm text-text-muted [overflow-wrap:anywhere]">
            Long configuration notes expand this dialog vertically. When content exceeds the
            viewport, only the body scrolls while title and footer stay reachable.
          </p>
        </div>
      </Modal>
    </GlassBackdrop>
  );
}

/** Dedicated /ui-kit-glass showcase — full kit mirrored with frosted surfaces. */
export function GlassKitDemoPage() {
  return (
    <ToastProvider>
      <GlassKitContent />
    </ToastProvider>
  );
}
