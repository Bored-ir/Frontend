# Shared UI kit

The Sprint Board consumes these same components. `Button` accepts an optional React 19 ref for native
drag handles; its default styles and other consumers are preserved. `FloatingSidebar` accepts a
controlled collapsed state and an optional footer without changing its five gallery variants.
The board reuses the gallery's glass variant directly; application geometry lives in scoped board CSS.
`SidebarLink.disabled` represents
unavailable destinations without fake navigation. The shared `TaskCard` owns its gallery layout;
the board's `SprintTaskCard` and stylesheet live in `features/boards/components/`.
`KanbanColumn` accepts indicator/headerActions/className and optional `classNames` for header,
titleGroup, title, count, body, empty and addButton. Consumers can style those slots without depending
on element positions. `ProgressBar` accepts
fillClassName for semantic gradients. `SidePanel presentation="docked"` is an inert-when-closed,
non-modal aside with slide/opacity and focus lifecycle. It honors `surface="glass"`, while its
default surface remains solid. Checklist fields also accept the optional shared `surface` prop;
existing gallery defaults are preserved. SidePanel's default presentation remains a native modal.
`presentation="centered"` reuses Modal for expanded task details. Modal's optional custom header and
close label preserve its accessible title and existing consumer defaults.
Modal and SidePanel accept optional `classNames` for header, body and closeButton. SelectField accepts
controlClassName/valueClassName in addition to its existing button/container classes. TextInput,
SearchInput and Textarea accept native React refs. StatCard supportingText accepts a React node,
allowing callers to isolate numeric ratios with `bdi` while retaining the surrounding language.

The gallery creation form is extracted to `features/tasks/components/CreateTaskModal.tsx`, reused
in example, sprint and dossier presentations. It is a feature composition of existing shared
controls, not a second modal infrastructure. Shared UI never imports it or other feature modules.

Reusable presentation components for Tak-Ray. Import concrete modules; keep values, callbacks,
permissions, API calls and persistence in the caller. The galleries at `/ui-kit` and
`/ui-kit-glass` share synthetic examples; they are not product screens.

## Modules

| Location                                                           | Exports                                                                                                                                   |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `primitives/Button`                                                | Button: primary, secondary, outline, ghost, soft, success, danger; sm/md/lg/icon/auth. Loading preserves the visible/accessibility label. |
| `primitives/Input`                                                 | TextInput, PasswordInput, PhoneInput, SearchInput, Textarea, SelectField, FileUpload.                                                     |
| `primitives/OtpInput`                                              | Controlled positional OTP, including Persian/Arabic digit normalization.                                                                  |
| `primitives/Badge`, `Avatar`, `Checkbox`, `Radio`, `Switch`        | Existing choices, status/priority chips and identities.                                                                                   |
| `primitives/Tabs`                                                  | Controlled tabs with required panel content, roving focus and RTL arrows.                                                                 |
| `primitives/TaskCard`, `ProjectCard`                               | Existing task/project cards. Use props rather than selectors into their DOM.                                                              |
| `primitives/Progress`                                              | ProgressBar, ProgressRing; determinate or indeterminate.                                                                                  |
| `primitives/StatCard`                                              | Label, value, unit, supporting text, icon; compact/comfortable density.                                                                   |
| `charts/BurndownChart`                                             | Explicit observations, legend, keyboard inspection, source table and data states.                                                         |
| `feedback/InlineAlert`                                             | Info, success, warning, error; optional announcement and caller action.                                                                   |
| `feedback/Toast`                                                   | ToastProvider; useToast is in `feedback/toast-context`.                                                                                   |
| `overlays/Modal`, `SidePanel`                                      | Native modal interaction scope, focus return, Tab wrapping, Escape and scroll containment.                                                |
| `overlays/DropdownMenu`, `Popover`, `DatePickerPopover`, `Tooltip` | Menu, assignee picker, date popup and description.                                                                                        |
| `compositions/`                                                    | FeedbackCard/VoteControl, Checklist, ActivityItem, ContributionTable, KanbanColumn.                                                       |

## Surfaces, sizing and tokens

`navigation/FloatingSidebar` provides five controlled full-height navigation configurations:
`minimal`, `layered`, `glass`, `compact` and `context`. Import types from
`navigation/sidebar-types`. Callers provide the brand, grouped links, active ID, workspace menu,
profile menu, localized labels and optional context/progress. `onNavigate` handles ordinary
clicks while modified clicks retain the supplied href. Compact mode uses `expanded` and
`onExpandedChange`; its persistent toggle preserves keyboard focus. It is disabled without a
callback. Long labels wrap; workspace/profile identities truncate visually with accessible names.
Navigation scrolls within constrained heights. Place the component in a sized flex container;
it fills the container height with square outer corners and a logical end divider, flush against
the starting edge. The [isolated design gallery](../../../docs/product/sidebar-designs.md)
demonstrates all configurations without API calls or production workflow changes.
The `glass` variant reuses `glassPanelClass` and glass workspace/profile buttons; place it over
visual content to reveal the same frosted depth as the glass UI kit.

Use `surface="glass"` on buttons, fields, OTP, cards, Modal/SidePanel, date pickers, chart, StatCard,
FeedbackCard and KanbanColumn. Filled primary/success/danger buttons intentionally remain opaque;
semantic alert fills and progress colors stay consistent on both surfaces.

`glassPanelClass`, `glassPanelStrongClass`, `glassFieldClass` and `glassControlClass` are exported
from `glass.ts`. Glass tokens fall back to opaque surfaces without backdrop-filter support.
Glass uses 24px blur, saturation, a diagonal reflective sheen, bright edge borders and inset
highlights. Panel opacity is 42% in light mode and 48% in dark mode; fields use 32%, while strong
overlay surfaces use 76%/80% for readability. The glass gallery has a fixed purple/peach backdrop
and decorative circles so the frost stays visible throughout scrolling. Muted text on glass uses
stronger foreground tones; opaque fallback surfaces remain available without backdrop filtering.
Use semantic `*-foreground` tokens for text on pale status surfaces; fill colors are separate.
Dark primary fill and danger fills have documented contrast adjustments.

Fields remain 398×44 at the nominal 16px design root. `density="kit" | "auth"` is retained for
compatibility and does not alter geometry. Only StatCard currently supports a compact density.
`scripts/ui-kit-sizes.test.ts` checks published geometry against CSS tokens to prevent drift.

## Field contracts

```tsx
import { SelectField, TextInput } from '../../shared/ui/primitives/Input';

<TextInput label="Task title" value={title} onChange={event => setTitle(event.target.value)} />
<SelectField
  label="Status"
  name="status"
  value={status}
  onValueChange={setStatus}
  options={[{ value: 'todo', label: 'To Do' }, { value: 'doing', label: 'In Progress' }]}
  error={error}
/>
```

SelectField emits a string through **onValueChange**, replacing the old fabricated ChangeEvent.
ArrowDown/ArrowUp open it; arrows/Home/End/typeahead move among options; Enter/Space select;
Escape restores trigger focus. Tab closes it and resumes the surrounding form order.
Uncontrolled mode uses defaultValue or the first option. A named select submits a hidden value;
disabled excludes it, while readOnly preserves the value and prevents opening. Required is
announced through an accessible description (localized with requiredLabel); **the caller must
validate custom selects and handle form resets**.
It does not provide a native select's browser validation/autofill behavior.

Native text/textarea fields retain native required/readOnly/disabled behavior. Disabled password
fields also disable the reveal button. Label/hint/error relationships belong to the real control.

FileUpload retains a native file input. Omit value for internal display state, or pass
`FileList | null` with onChange for controlled display; clear the parent value to null to reset
the filename and native selection. Browsers do not allow code to populate a native file input from
an external FileList. The copy advertises choosing a file only. accept is a browser picker filter;
hint text does not validate size/type. Consumers handle client errors and server validation.

OTP values contain ASCII digits and **spaces for empty interior slots**, with trailing empty
slots omitted. For example, clearing slot 3 of `123456` emits `12 456`. Do not trim or compact
interior slots in the caller. Paste starts at the focused slot; localized digits normalize,
leading zeros survive, Delete/Backspace preserve positions, and arrow/Home/End move focus.
The numeric sequence stays LTR within RTL forms. Complete codes match `/^\\d{6}$/` at default length.

## Overlays, tabs and dates

Nested overlays use OverlayPortal to remain inside the active dialog and outside any frosted
panel's containing block. Placement flips above when useful, clamps to viewport edges, respects
logical start/end alignment and follows scrolling/resize/visual-viewport changes. Native dialog
modality makes the background inert; Escape dismisses the active popup before its parent.
Outside dismissal allows the new pointer/focus target to receive focus.

Menu triggers enter the first enabled item (ArrowUp enters the last). Arrows, Home/End,
single-character typeahead, Enter/Space and Escape work without a mouse. Assignee popups use a
search field and ordinary person buttons rather than an incomplete listbox pattern.
Tooltip requires one focusable React element that forwards DOM attributes. It describes that
element, supports Escape and pointer transfer, and must not contain essential instructions.

Tabs require `items: { id, label, panel }[]`. Horizontal arrows move selection and focus together
in the document direction; Home/End jump to boundaries. Up/Down preserve page scrolling. Panels
receive IDs and labels from their tabs. Use another control for filters that do not have panels.

DatePicker and DatePickerPopover default to a **local date-only Gregorian** calendar.
`calendar="persian"` selects the Solar Hijri (هجری شمسی / Jalali) calendar, including its actual
month boundaries and leap years. `PersianDatePicker` and `PersianDatePickerPopover` are convenient
typed versions with that calendar fixed; they default to `fa-IR`, Persian labels/numerals, RTL
and Saturday-first weeks. `locale`, `dir`, `weekStartsOn` and partial `labels` overrides remain
available. `locale="fa-IR"` alone still formats a Gregorian calendar in Persian.

All four components accept `surface="solid" | "glass"`. Glass uses the existing strong overlay,
field and focus tokens in both light and dark mode, with an opaque fallback when blur is unavailable.

`minDate` and `maxDate` restrict selection to an **inclusive** sprint window in either calendar.
For exactly 14 days, set the end to 13 calendar days after the start. Omit either bound for an
open-ended range, or both for an unrestricted picker. Boundary times are ignored; reversed or
invalid bounds enable no dates. Out-of-range values cannot be applied. Opening outside the range
shows the nearest boundary without silently selecting it. Navigation buttons stop at the boundary
months, and keyboard movements clamp to selectable dates.

```tsx
import { PersianDatePickerPopover } from '../../shared/ui/overlays/PersianDatePickerPopover';

// Date objects always identify local days, even when the UI displays Solar Hijri dates.
const sprintStart = new Date(2026, 10, 23);
const sprintEnd = new Date(sprintStart);
sprintEnd.setDate(sprintEnd.getDate() + 13);

<PersianDatePickerPopover
  surface="glass"
  value={dueDate}
  onChange={setDueDate}
  minDate={sprintStart}
  maxDate={sprintEnd}
  trigger={
    <Button variant="outline" surface="glass">
      انتخاب تاریخ
    </Button>
  }
/>;
```

Arrow/Home/End/PageUp/PageDown navigation uses one enabled day tab stop, grid rows/cells and
full-date names. RTL arrows follow visual direction. Day selection edits a draft; Apply commits,
Clear commits null, external date/calendar/bound changes replace the draft/month, and reopening a
popup discards cancelled drafts. Use a board/sprint key when context changes but its dates coincide.
The gallery's **11. Sprint date pickers** section demonstrates a 14-day Gregorian range and a
custom Persian sprint across Nowruz, both inline and in popovers.

Optional `children` add related controls below the grid. `applyDisabled` can require those controls,
and `disabled` gates calendar navigation, selection, and actions. `DatePickerPopover` also accepts
`onOpenChange` and async `onChange` callbacks. While saving, it disables the picker controls. A
rejected Apply keeps the draft and shows an error for retry. A successful save closes the popup
and returns focus when the trigger is enabled. Tall popups can overlap the trigger to fit the viewport.

Input/output dates remain local JavaScript Date objects; no Persian strings, UTC conversion,
millisecond-based day arithmetic or API serialization are introduced. Consumers must map backend
date-only fields explicitly and agree on timezone/serialization semantics. Calendar arithmetic
uses native [Intl calendar formatting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#calendar),
with no additional dependency. See [ADR 0004](../../../docs/decisions/0004-date-picker-calendars.md).

The task deadline field adds a time control and maps local dates to offset ISO timestamps,
preserving existing offsets and precision.

SidePanel takes the same content/footer/surface props as Modal and opens at the logical end.
Use its shared behavior for detail examples rather than creating another focus trap.

## Charts and progress

```tsx
import { BurndownChart } from '../../shared/ui/charts/BurndownChart';

<BurndownChart
  title="Sprint burndown"
  unit="points"
  data={{
    state: 'ready',
    observations: [
      { id: 'd1', label: 'Day 1', ideal: 10, actual: 10, estimated: 10 },
      { id: 'd2', label: 'Day 2', ideal: 5, actual: null, estimated: 6 },
      { id: 'd3', label: 'Day 3', ideal: 0, actual: null, estimated: 2 },
    ],
  }}
/>;
```

Provide unique observation IDs and explicit ideal/actual/estimated values in display order. Ideal
is dashed, actual solid and estimated dotted; each has a matching legend swatch and source-table
column. The vertical scale includes all supplied series. For compatibility, `estimated` is optional:
omitting it everywhere retains the two-series chart. Supply `estimated: null` to show an unavailable
estimate; null on every observation still displays the estimated legend and missing table values.
Omitting an estimate within an enabled series leaves a gap.

The horizontal axis uses equally spaced observations; callers align their observation intervals.
Null, negative or non-finite values are shown as missing, and missing observations split each plotted
series. Zero is valid. No historical values, estimates, completion semantics or date calculations
are inferred.
Use `loading`, `empty` with message, or `error` with message/optional onRetry for other states.
`labels` accepts partial overrides merged with English defaults; `locale` formats numbers only.
Set `lang` and `dir` on the containing page for its language and direction. Chart time order stays
LTR while surrounding copy, controls and tables follow the inherited direction.

Inspection buttons support arrows/Home/End with a roving tab stop and announce the selected
observation. Pointer hover can inspect markers from any series, including estimated values where
actual observations are missing. The expandable semantic table contains every source observation;
chart points are never editable.

Other pages can import this module and its exported `BurndownObservation`, `BurndownData` and
`BurndownChartProps` types directly. It requires no provider, route, storage, API client or gallery
import. The caller maps validated API data to observations, supplies loading/error/retry state and
owns board/sprint scope. Use a React `key` that changes with board/sprint context to reset inspection
when observation IDs overlap across contexts. Layout is fluid with optional `className` (for example,
`className="md:col-span-2"`); `surface="glass"` reuses the shared glass treatment. Titles, descriptions,
units and every UI label are caller-controlled. Example Persian overrides:

```tsx
<BurndownChart
  key={`${boardId}:${sprintId}`}
  title="نمودار اسپرینت"
  unit="امتیاز"
  locale="fa-IR"
  labels={{
    ideal: 'ایده‌آل',
    actual: 'واقعی',
    estimated: 'برآوردی',
    missing: 'ثبت نشده',
    table: 'مشاهده داده‌ها',
    observation: 'روز',
    loading: 'در حال بارگذاری…',
    empty: 'داده‌ای ثبت نشده است.',
    retry: 'تلاش دوباره',
  }}
  data={chartData}
/>
```

`boardId`, `sprintId` and `chartData` above belong to the consuming page. Fetching data and defining
estimate/baseline/timezone semantics remain feature/API responsibilities. Gallery values are synthetic.

ProgressBar/ProgressRing accept label, value, max, valueText and className. Omit value for
indeterminate progress. Values clamp to the valid range; invalid/non-positive max defaults to 100.
Animations respect reduced motion. StatCard receives already formatted metrics; it does no analytics.

## Compositions and feedback

FeedbackCard receives author/category/content and a controlled vote contract; VoteControl exposes
aria-pressed and disabled. Checklist receives stable IDs, labels/completion, onToggle and optional
onAdd; the caller owns item state. ActivityItem receives authored copy and an explicit datetime and
display time. ContributionTable is a semantic table with localized headings and an empty state.
KanbanColumn receives title/count/children, empty copy and an optional add action. None determines
permissions, manages drag/reordering, fetches data or saves changes.

InlineAlert defaults to a static region. Opt into `announcement="polite"` for new status feedback
or `"assertive"` for an actionable error; do not announce all static gallery examples.

Wrap a tree in ToastProvider and call useToast().push with title, optional description/tone/action.
Timed toasts pause while hovered or focused and resume with a full duration. Use durationMs: null
for persistence. Toasts with actions persist by default until acted on or dismissed.

## Examples and verification

`src/app/pages/AdvancedKitExamples.tsx` shares gallery compositions and state across the two
presentations. The create-task example uses the existing Modal, fields, SelectField and InlineAlert.
The detail example uses SidePanel, Checklist and ActivityItem. Fixtures are explicitly synthetic.
Persian/RTL examples exercise long titles, mixed-direction text, selection, tabs, switch and dates.

See [the audit record](../../../docs/product/ui-kit-audit.md) and
[verification guide](../../../docs/testing.md). Gallery checks do not establish product design
approval, screen-reader certification, backend persistence or permission enforcement.
