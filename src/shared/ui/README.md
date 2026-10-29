# Shared UI kit

Reusable KarBoard controls. Import them into feature/pages — **do not copy** or fork styles for each screen.

Live demos:

- Solid kit: `/ui-kit`
- Glass kit: `/ui-kit-glass`

## Rule: customize via props, not by editing bases

Change labels, titles, and body content **where you use** the component. Leave files under `src/shared/ui/` alone unless you are fixing or extending the kit itself.

```tsx
// Page A
<Button>Log in</Button>
<Modal open={open} onClose={onClose} title="Welcome back">
  <p>Session expired. Sign in again.</p>
</Modal>

// Page B — same components, different content
<Button>Create board</Button>
<Modal open={open} onClose={onClose} title="Delete task?">
  <p>This cannot be undone.</p>
</Modal>
```

## Folder map

| Path | Responsibility |
| --- | --- |
| `primitives/` | Buttons, inputs, cards, badges, tabs, icons, … |
| `overlays/` | Modal, dropdown, assign popover, date picker, tooltip |
| `feedback/` | Toasts |
| `glass.ts` | Glass panel class helpers + `UiSurface` type |

## Import pattern

Import from the concrete module (no broad barrels):

```tsx
import { Button } from '../../shared/ui/primitives/Button';
import { TextInput, PasswordInput, SelectField } from '../../shared/ui/primitives/Input';
import { Modal } from '../../shared/ui/overlays/Modal';
import { glassPanelStrongClass } from '../../shared/ui/glass';
```

Adjust the relative path for your file location (`features/...` vs `app/pages/...`).

## Solid vs glass

| Look | How |
| --- | --- |
| Solid (default) | Omit `surface`, or `surface="solid"` |
| Glass (frosted) | `surface="glass"` on supported components |

Supported: `Button` (outline / ghost / secondary / soft), inputs / select / textarea / file upload / OTP, `Modal`, `TaskCard`, `ProjectCard`.

Primary, success, and danger buttons stay solid on purpose (auth CTA contrast).

Glass page shells:

```tsx
import { cn } from '../../shared/lib/cn';
import { glassPanelClass, glassPanelStrongClass } from '../../shared/ui/glass';

<section className={cn(glassPanelClass, 'rounded-glass p-6')}>...</section>
<div className={cn(glassPanelStrongClass, 'rounded-glass p-8')}>...</div>
```

## Buttons

```tsx
<Button>Save</Button>
<Button variant="outline">Cancel</Button>
<Button variant="danger">Delete</Button>
<Button size="sm">Small</Button>
<Button size="auth" type="submit">Log in</Button>
<Button variant="outline" surface="glass">Frosted</Button>
<Button loading>Saving…</Button>
<Button leadingIcon={<PlusIcon />} trailingIcon={<ArrowRightIcon />}>
  Continue
</Button>
```

- `variant`: `primary` \| `secondary` \| `outline` \| `ghost` \| `soft` \| `success` \| `danger`
- `size`: `sm` \| `md` \| `lg` \| `icon` \| `auth` (auth ≈ 398×44 pill)
- Children = visible label. Change children per page; do not hardcode page text inside `Button.tsx`.

## Inputs

```tsx
<TextInput label="Board name" placeholder="Website redesign" />
<PasswordInput label="Password" error="Too short" />
<PhoneInput label="Phone number" />
<SearchInput label="Search" placeholder="Search tasks" />
<SelectField
  label="Status"
  options={[
    { value: 'todo', label: 'To Do' },
    { value: 'doing', label: 'In Progress' },
  ]}
  defaultValue="todo"
/>
<Textarea label="Description" placeholder="Optional notes" />
<TextInput surface="glass" label="Email" type="email" />
```

Field geometry: single-line controls target **398×44**. Pass `label`, `hint`, `error`, `tone`, `surface`, and value handlers from the page.

## Modals

```tsx
<Modal
  open={open}
  onClose={() => setOpen(false)}
  title="Create project"                 // page-specific
  description="Name your board."         // page-specific
  size="standard"                        // small | standard | large
  surface="glass"                        // optional
  footer={
    <>
      <Button variant="outline" onClick={() => setOpen(false)}>
        Cancel
      </Button>
      <Button onClick={onCreate}>Create</Button>
    </>
  }
>
  {/* page-specific body */}
  <TextInput label="Project name" value={name} onChange={...} />
</Modal>
```

`title`, `description`, `children`, and `footer` are all supplied by the caller.

## Other overlays

```tsx
<AssignPopover
  label="Assign to"
  people={[{ id: '1', name: 'Jordan Lee' }]}
  onSelect={(person) => ...}
  trigger={<Button variant="outline">Assign</Button>}
/>

<DatePickerPopover
  value={date}
  onChange={setDate}
  trigger={<Button variant="outline">Pick date</Button>}
/>

<DropdownMenu
  label="Project actions"
  trigger={<Button size="icon" aria-label="Actions">…</Button>}
  items={[
    { id: 'view', label: 'View details' },
    { id: 'delete', label: 'Delete', danger: true, onSelect: onDelete },
  ]}
/>
```

Swap `trigger`, `items`, `people`, and callbacks per screen.

## Toasts

Wrap the app (or page tree) once with `ToastProvider`, then:

```tsx
const { push } = useToast();

push({
  tone: 'success',
  title: 'Project created',
  description: 'Board is ready.',
});
```

## Cards

```tsx
<TaskCard
  title="Design homepage"
  description="Finalize spacing tokens."
  status={{ tone: 'doing', label: 'In Progress' }}
  surface="glass"
/>

<ProjectCard
  title="Website Redesign"
  description="Public site board."
  taskCountLabel="12 tasks"
/>
```

## Theme

Light / dark tokens live in `src/app/styles/global.css` (`data-theme`). Toggle with:

```tsx
import { useTheme } from '../../shared/hooks/useTheme';

const { theme, toggleTheme } = useTheme();
```

## Checklist for a new screen

1. Create the page under `src/app/pages/` or `src/features/<feature>/`.
2. Import shared components; pass page-specific text via props/children.
3. Use `surface="glass"` only where the design calls for frosted UI.
4. Register the route in `src/app/App.tsx`.
5. Prefer `/ui-kit` or `/ui-kit-glass` as a visual reference, not as a dependency.
