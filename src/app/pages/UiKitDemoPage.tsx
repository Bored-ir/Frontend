import { useLayoutEffect, useState, type ReactNode } from 'react';
import { AdvancedKitExamples } from './AdvancedKitExamples';
import { DatePickerExamples } from './DatePickerExamples';

import { nexumThemePalettes, paletteSwatches } from '../../shared/config/palettes';
import {
  applyProfileTheme,
  applyTheme,
  readInitialTheme,
  type Theme,
} from '../../shared/config/theme';
import { useTheme } from '../../shared/hooks/useTheme';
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
  SidebarIcon,
  TrashIcon,
} from '../../shared/ui/primitives/icons';

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-card border border-border bg-surface p-4 shadow-sm sm:p-6">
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
      <div
        className={`h-14 rounded-lg border border-border ${className}`}
        {...(hex ? { style: { backgroundColor: hex } } : {})}
      />
      <p className="text-xs font-medium text-text">{name}</p>
      {hex ? <p className="font-mono text-[0.65rem] text-text-muted">{hex}</p> : null}
    </div>
  );
}

function UiKitContent({
  theme,
  toggleTheme,
  trello = false,
}: {
  theme: Theme;
  toggleTheme: () => void;
  trello?: boolean;
}) {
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
    <div
      className={trello ? 'trello-showcase min-h-dvh bg-bg text-text' : 'min-h-dvh bg-bg text-text'}
      lang="en"
      dir="ltr"
    >
      <a
        href="#ui-kit-main"
        className="absolute start-4 top-4 z-50 -translate-y-16 rounded-control bg-primary px-3 py-2 text-sm text-on-primary transition focus:translate-y-0"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-showcase flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            KarBoard UI Kit
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/sprint-board"
              className="inline-flex h-button-sm items-center rounded-control border border-border px-3 text-xs font-medium text-text hover:bg-surface-2"
            >
              Sprint Board
            </a>
            <a
              href="/ui-kit-sidebars"
              className="inline-flex h-button-sm items-center justify-center gap-1.5 rounded-control border border-border px-3 text-xs font-medium text-text transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <SidebarIcon className="size-3.5" />
              Sidebar designs
            </a>
            <Button
              variant="outline"
              size="sm"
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
        id="ui-kit-main"
        className="mx-auto w-full max-w-showcase space-y-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-text sm:text-3xl">
            {trello ? 'Trello theme showcase' : 'UI kit showcase'}
          </h1>
          <p className="max-w-3xl text-sm text-text-muted sm:text-base">
            English LTR demo at /ui-kit. Product pages import shared components from src/shared/ui/.
            Auth CTAs use size=&quot;auth&quot; (fill × 44px, pill). Kit buttons keep their own
            sizes.
          </p>
        </div>

        <Section
          title="1. Color tokens"
          description="Each account theme has a light and dark palette; select a mode above to preview the UI."
        >
          <div className="space-y-5">
            {(trello ? [] : nexumThemePalettes).map(({ id, name, light, dark }) => (
              <article
                key={id}
                className="space-y-4 rounded-control border border-border bg-bg p-4"
              >
                <h3 className="font-semibold text-text">{name.en}</h3>
                {[dark, light].map((palette) => (
                  <section key={palette.name} className="space-y-2">
                    <h4 className="text-sm font-medium text-text-muted">
                      {palette.name} · {palette.mode}
                    </h4>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {paletteSwatches.map((swatch) => (
                        <ColorSwatch
                          key={swatch.key}
                          name={swatch.label}
                          hex={palette[swatch.key]}
                          className={swatch.className}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </article>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ColorSwatch name="Success" className="bg-success" />
            <ColorSwatch name="Danger" className="bg-danger" />
            <ColorSwatch name="Warning" className="bg-warning" />
            <ColorSwatch name="Info" className="bg-info" />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            {[4, 8, 12, 16, 24, 32].map((space) => (
              <div key={space} className="space-y-1">
                <div
                  className="rounded-sm bg-primary"
                  style={{ width: `${space}px`, height: '24px' }}
                />
                <p className="text-[0.65rem] text-text-muted">{space}px</p>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="2. Buttons and variants"
          description="Kit controls (sm/md/lg/icon) stay separate from auth CTAs. Auth Log in: 398×44, pill, soft shadow."
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Small</Button>
            <Button>Kit standard</Button>
            <Button size="lg">Large</Button>
            <Button size="icon" aria-label="Add">
              <PlusIcon className="size-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="soft">Soft / Tinted</Button>
            <Button variant="success">Success</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>

          <div className="w-full max-w-auth-column">
            <Button type="button" size="auth" trailingIcon={<ArrowRightIcon className="size-4" />}>
              Log in
            </Button>
          </div>
        </Section>

        <Section
          title="3. Form components"
          description="Fields are 398×44. Phone has no country/flag selector. OTP is six digits."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <TextInput label="Project name (kit)" placeholder="Website redesign" />
            <TextInput
              label="Email (auth density)"
              density="auth"
              placeholder="you@example.com"
              type="email"
            />
            <PasswordInput
              label="Password"
              placeholder="Enter password"
              autoComplete="new-password"
            />
            <PhoneInput
              label="Phone number"
              placeholder="09121234567"
              error="Please enter a valid phone number. Long validation text must wrap without overlapping the next field."
            />
            <SearchInput label="Search" placeholder="Search tasks" />
            <SelectField
              label="Status"
              options={[
                { value: 'todo', label: 'To Do' },
                { value: 'doing', label: 'In Progress' },
                { value: 'review', label: 'In Review' },
                { value: 'done', label: 'Completed' },
              ]}
              defaultValue="doing"
            />
            <Textarea label="Description" placeholder="Add project details" />
            <TextInput label="Success example" defaultValue="Valid value" tone="success" />
            <TextInput label="Disabled" defaultValue="Read only" disabled />
            <FileUpload label="Attachment" hint="PNG, PDF up to 5MB" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Checkbox label="Notify me" defaultChecked />
            <Radio name="priority" label="High" defaultChecked />
            <Radio name="priority" label="Medium" />
            <Switch
              label="Email notifications"
              checked={notifications}
              onCheckedChange={setNotifications}
            />
          </div>
          <OtpInput value={otp} onChange={setOtp} />
        </Section>

        <Section
          title="4. Modals and overlays"
          description="Max widths small 400 / standard 480 / large 720. Height is content-driven; long bodies scroll."
        >
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setCreateOpen(true)}>Create project</Button>
            <Button variant="outline" onClick={() => setConfirmOpen(true)}>
              Confirm
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
            <Button variant="success" onClick={() => setSuccessOpen(true)}>
              Success
            </Button>
            <Button variant="soft" onClick={() => setInfoOpen(true)}>
              Info
            </Button>
            <Button variant="secondary" onClick={() => setSettingsOpen(true)}>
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
              trigger={<Button variant="outline">Assign ({assignee})</Button>}
            />
            <DatePickerPopover
              value={selectedDate}
              onChange={setSelectedDate}
              trigger={
                <Button variant="outline" leadingIcon={<CalendarIcon className="size-4" />}>
                  {selectedDate
                    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(selectedDate)
                    : 'Date picker'}
                </Button>
              }
            />
            <Tooltip content="Keyboard and pointer friendly">
              <Button variant="ghost">Tooltip</Button>
            </Tooltip>
          </div>
        </Section>

        <Section
          title="5. Feedback and toasts"
          description="Height auto; long copy wraps. Optional action button. Stacked toasts stay in viewport."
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
        </Section>

        <Section
          title="6. Project management components"
          description="Task cards are 280px wide. Sample KarBoard data for peer review."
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
              title="Fix login validation"
              compact
              status={{ tone: 'review', label: 'In Review' }}
              tags={[{ label: 'Bug', className: 'bg-danger-soft text-danger' }]}
              people={[{ name: 'Priya Shah' }]}
              commentCount={1}
            />
            <ProjectCard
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
                    <Button variant="ghost" size="icon" aria-label="Project actions">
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
        </Section>
        <AdvancedKitExamples />
        <DatePickerExamples />
      </main>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="standard"
        title="Create Project"
        description="Name your board to get started."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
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
          label="Project name"
          value={projectName}
          onChange={(event) => setProjectName(event.target.value)}
          placeholder="Website Redesign"
        />
        <Textarea
          label="Description"
          value={projectDescription}
          onChange={(event) => setProjectDescription(event.target.value)}
          placeholder="Optional details"
        />
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        size="small"
        title="Are you sure?"
        description="This action can be reviewed again before it becomes permanent."
        icon={<QuestionIcon className="size-5" />}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setConfirmOpen(false)}>Continue</Button>
          </>
        }
      />

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        size="small"
        title="Delete this project?"
        description="The board and its tasks will be removed for everyone."
        tone="danger"
        icon={<TrashIcon className="size-5" />}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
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
        size="small"
        title="Invite your team"
        description="Share the board link after authentication is connected. Extra guidance can grow the dialog height without a fixed frame."
        tone="info"
        icon={<InfoIcon className="size-5" />}
        footer={<Button onClick={() => setInfoOpen(false)}>Got it</Button>}
      />

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        size="large"
        title="Board settings"
        description="Large settings modal (720px) for denser configuration."
        footer={
          <>
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setSettingsOpen(false)}>Save changes</Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput label="Board name" defaultValue="Website Redesign" density="auth" />
          <SelectField
            label="Visibility"
            density="auth"
            options={[
              { value: 'private', label: 'Private' },
              { value: 'team', label: 'Team' },
            ]}
            defaultValue="team"
          />
          <Textarea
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
            Long configuration notes and validation copy expand this dialog vertically. When the
            content exceeds the viewport, only this body region scrolls while the title and footer
            actions stay reachable. This paragraph is intentional filler for that behavior: sprint
            baselines, timezone notes, invitation policies, and chart defaults can all live here
            without clipping buttons or forcing a fixed modal height.
          </p>
        </div>
      </Modal>
    </div>
  );
}

/** Dedicated /ui-kit showcase — not a product feature screen. */
export function UiKitDemoPage() {
  const { theme, toggleTheme } = useTheme();
  return (
    <ToastProvider>
      <UiKitContent theme={theme} toggleTheme={toggleTheme} />
    </ToastProvider>
  );
}

export function TrelloThemeShowcase() {
  const [theme, setTheme] = useState(readInitialTheme);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const { profileTheme, theme: previousTheme } = root.dataset;
    const colorScheme = root.style.colorScheme;
    applyProfileTheme('trello');
    return () => {
      if (profileTheme === undefined) delete root.dataset.profileTheme;
      else root.dataset.profileTheme = profileTheme;
      if (previousTheme === undefined) delete root.dataset.theme;
      else root.dataset.theme = previousTheme;
      root.style.colorScheme = colorScheme;
    };
  }, []);
  useLayoutEffect(() => applyTheme(theme), [theme]);

  return (
    <ToastProvider>
      <UiKitContent
        theme={theme}
        toggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        trello
      />
    </ToastProvider>
  );
}
