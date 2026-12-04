# Advanced UI-kit audit and extension plan

Reviewed 2026-10-30. Scope: the original `/ui-kit` and `/ui-kit-glass`, their shared components,
and gaps revealed by the two user-supplied reference collages. This is an audit and implementation
plan. No UI component, application route, stylesheet or dependency was changed during the audit.

The user clarified that the references identify missing reusable UI-kit components. Their screen
layouts are not an implementation target. The earlier `/karboard` full-screen preview exceeded
that scope; it remains in the working tree and is not counted as UI-kit component coverage.

## Assessment

The kit is a useful foundation: it has shared semantic colors, light/dark themes, typed controls,
cards, dialogs, feedback and separate solid/glass showcases. It needs interaction, accessibility
and token repairs before adding more complex components. Passing the current checks does not
establish that those behaviors work.

The next implementation should repair existing controls, add the missing reusable components to
the showcases, and preserve the kit's visual language. It should not reproduce the screenshot
navigation, workspaces, page arrangements, exact sizing, content or product workflows.

## Existing coverage versus reference gaps

| Reference element                                                  | Original kit                                 | Recommended treatment                                                                                                                       |
| ------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Buttons, text/password/phone/search inputs, textarea, choices, OTP | Present                                      | Reuse and repair. Do not create replacements to fit a screenshot.                                                                           |
| Status badges, priority chips, avatars and avatar groups           | Present                                      | Reuse `Badge`, `PriorityChip`, `Avatar` and `AvatarGroup`; avoid parallel CSS variants.                                                     |
| Select, assignee picker, menus, date picker, tooltip               | Present, interaction defects below           | Repair their common interaction/layering behavior first.                                                                                    |
| Task and project cards                                             | Present                                      | Add deliberate props or documented variants only for missing card behavior; avoid styling their internal DOM from consumers.                |
| Create-task form and validation fields                             | Basic parts present                          | A composed example using existing `Modal`, inputs, choices and selection controls; not a new modal implementation or full screen.           |
| Inline form error summary                                          | Missing reusable alert                       | Add an `InlineAlert` with appropriate title/body/tone and announcement semantics. Existing toast and field errors serve different purposes. |
| Burndown chart                                                     | Missing                                      | Add a data-driven chart with ideal/actual series, point inspection, legend and accessible source table. Highest-priority new component.     |
| Linear progress and progress ring                                  | Missing                                      | Add accessible progress primitives, then demonstrate their use in a goal row.                                                               |
| Sprint summary metrics                                             | Missing generic metric card                  | Add a small `StatCard` accepting a label, value, unit, supporting text and optional icon.                                                   |
| Retrospective note and vote controls                               | Missing composition                          | Add a reusable feedback card/reaction control, composed from existing avatar/button primitives.                                             |
| Checklist editor and completion summary                            | Checkbox exists; group/editor missing        | Add a checklist composition that receives items and callbacks. Reuse `Checkbox` and progress.                                               |
| Comment/activity items                                             | Basic pieces exist; composition missing      | Add an activity/comment item or a documented composition example.                                                                           |
| Contribution log                                                   | No table component/example                   | Add semantic table examples and only the reusable styling primitives needed; no automatic table-framework dependency.                       |
| Kanban column and add-item footer                                  | Task card exists; column composition missing | Demonstrate a column with `TaskCard` children, count, empty state and add action. Do not rebuild an entire sprint board.                    |
| Task detail side panel                                             | Modal exists; side-panel behavior missing    | Consider a reusable `SidePanel` after overlay repairs; show task details as an example composition.                                         |
| Loading, empty and error data states                               | Inconsistent coverage                        | Include these states in the new component examples; add small shared primitives only where useful.                                          |

Domain-independent primitives belong under `src/shared/ui/`. Sprint-specific compositions can
remain in their feature directories and be demonstrated by the showcase. Shared components must
not import feature data, APIs, users or business rules.

## Verified findings

Priority describes implementation order: **P1** repairs should precede kit expansion; **P2** repairs
should accompany the affected component work. This is not a production security severity score.
Browser findings below use the original components, not the earlier full-screen preview.

### A01 — P1: portaled selects are unusable inside a modal

- Reproduction: open **Large settings**, then **Visibility** in the solid kit.
- The listbox is rendered at z-index 40, below the modal layer at 50. Hit-testing its option area
  returns modal content rather than an option; the popup is hidden behind the modal. One Escape
  closes both the popup and the parent modal instead of only the top layer.
- Source: `src/shared/ui/overlays/useAnchoredPanel.ts:28`,
  `src/shared/ui/overlays/Modal.tsx:76`, `src/shared/ui/primitives/Input.tsx:509`.
- Plan: establish one overlay layer/portal and dismissal policy. A nested popup must remain inside
  the active modal's interaction scope, be above its content and dismiss before the parent dialog.
  Do not fix this by raising every popup's z-index without addressing focus and Escape handling.

### A02 — P1: popovers do not avoid viewport edges

- At 393×727, placing **Date picker** at the viewport bottom opens its 288px-wide dialog at
  x=203.42, y=734.66. It starts below the viewport and extends past its right edge.
- Source: `src/shared/ui/overlays/useAnchoredPanel.ts:20`. Positioning always uses the trigger's
  bottom plus 8px; it does not inspect panel size, flip upward or constrain the opposite edge.
- Plan: implement or adopt tested collision-aware placement, viewport padding and logical
  start/end alignment. Cover small screens, scrolling containers and virtual-keyboard constraints.

### A03 — P1: select/menu keyboard entry and focus return are incomplete

- Focusing **Status** and pressing ArrowDown does not open it. After Enter opens it, ArrowDown
  leaves focus on the trigger. Choosing an option with the pointer leaves focus on `BODY`.
- **Project actions** similarly keeps focus on its trigger after opening and after ArrowDown.
  Menu arrow handling exists, but only runs after focus has already entered the portaled menu.
- Source: `src/shared/ui/primitives/Input.tsx:441–475` and
  `src/shared/ui/overlays/DropdownMenu.tsx:76–104`.
- Plan: choose a complete documented select/menu interaction model; support keyboard entry,
  option navigation, selection, Escape and focus restoration. Preserve native form behavior or
  explicitly document differences. See the [WAI combobox guidance](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

### A04 — P1: tabs change selection without moving keyboard focus

- Reproduction: focus **All**, press ArrowRight. **Board** becomes selected, but focus stays on
  **All**, which now has `tabIndex=-1`. The showcase has no associated tab panels.
- Source: `src/shared/ui/primitives/Tabs.tsx:21–36` and
  `src/app/pages/UiKitDemoPage.tsx:375`.
- Plan: move focus with the active tab and define panel relationships; if these controls are only
  filters, use a suitable filter-control model instead. Horizontal tabs should preserve vertical
  page scrolling. This follows the [WAI tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).

### A05 — P1: several enabled text colors have insufficient contrast

Measured from rendered opaque foreground/background colors after transitions completed:

| Component / theme              | Text size | Measured contrast |
| ------------------------------ | --------- | ----------------- |
| Success button, light and dark | 14px      | 2.28:1            |
| Danger button, light           | 14px      | 3.76:1            |
| Danger button, dark            | 14px      | 2.77:1            |
| Primary button, dark           | 14px      | 4.23:1            |
| In Progress badge, light       | 12px      | 3.02:1            |
| In Review badge, light         | 12px      | 1.93:1            |
| Completed badge, light         | 12px      | 2.07:1            |
| Blocked badge, light           | 12px      | 3.08:1            |

These enabled, normal-size text examples are below the 4.5:1 threshold described in
[WCAG text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
Disabled controls were excluded. Icon-only samples were not treated as text failures.

- Source: `src/shared/ui/primitives/Button.tsx:19–30`,
  `src/shared/ui/primitives/Badge.tsx:8–21`, `src/app/styles/global.css:73–144`.
- Plan: distinguish semantic foreground colors from fill colors. Keep the existing brand palette,
  but provide readable on-color text and stronger text tones for pale badges. Verify hover,
  active, focus and translucent surfaces separately; this measurement does not certify glass contrast.

### A06 — P1: the advertised glass foundation is absent

- The helpers reference `bg-glass`, `bg-glass-field`, `bg-glass-strong`, `border-glass-border`,
  `shadow-glass`, `backdrop-blur-glass` and `rounded-glass`; their theme tokens are not defined.
- In both themes the first glass section computes to transparent background, `backdrop-filter:
none`, 0px radius and no shadow. The backdrop gradient is visible, but the advertised frosted
  panel styling is missing.
- Source: `src/shared/ui/glass.ts:4–20`, `src/app/styles/global.css:3–69` and
  `src/app/pages/GlassKitDemoPage.tsx:58`.
- Plan: define and verify the missing semantic glass tokens, including a readable fallback when
  backdrop filtering is unavailable. Do not count the glass showcase as complete until verified.

### A07 — P1: loading removes a button's accessible name

- Isolated probe: `<Button loading>Save task</Button>` renders an aria-busy disabled button with
  no text and no aria-label. The spinner is decorative, so the original visible label is lost.
- Source: `src/shared/ui/primitives/Button.tsx:96–103`.
- Plan: retain the label, visually or as accessible text, while showing the spinner. The current
  test supplies a separate aria-label and therefore does not exercise this ordinary usage.

### A08 — P2: externally updated date values can be overwritten by stale drafts

- Isolated probe: initialize November 1, then change the parent's value to November 12. The parent
  shows 12 while the calendar still selects 1. Pressing **Apply** sends 1 back to the parent.
- Source: `src/shared/ui/overlays/DatePicker.tsx:28–29,117`.
- Plan: define controlled value versus draft behavior, including external updates, cancellation,
  reopening and month changes. An external committed value must not silently become stale.

### A09 — P2: date-grid semantics and navigation are incomplete

- Source-confirmed: days are direct `gridcell` buttons without rows, every day is a tab stop,
  and no day-arrow navigation or full-date accessible label is defined. Month and weekday copy
  is hardcoded to English. See `src/shared/ui/overlays/DatePicker.tsx:13,44,82–104`.
- Plan: choose a complete calendar interaction pattern with roving focus, meaningful date names,
  locale/week-start inputs and a deliberate calendar-system decision. Do not infer a Persian
  calendar requirement solely from RTL; record that decision explicitly.

### A10 — P2: disabled and validation contracts are inconsistent

- A disabled `SelectField name="status"` still contributes `status=todo` to `FormData`, because
  its hidden input is not disabled. Its error text is not linked to the trigger by
  `aria-describedby`.
- A disabled `PasswordInput` leaves **Show password** enabled and allows it to change the input
  type. That makes the compound control's disabled state inconsistent.
- Source: `src/shared/ui/primitives/Input.tsx:198–205,492–505`.
- Plan: define disabled, read-only, required and error behavior for each compound field. Use a
  truthful value callback rather than casting a fabricated object to a native ChangeEvent.

### A11 — P2: tooltip description and dismissal are incomplete

- The focused Tooltip button has no `aria-describedby`; the attribute is placed on a wrapping
  span instead. Pressing Escape leaves the tooltip visible.
- Source: `src/shared/ui/overlays/Tooltip.tsx:14–23`.
- Plan: associate the description with the actual focusable trigger, support dismissal and
  viewport-aware placement, and keep essential instructions available without hover. Screen-reader
  output itself was not tested, so this is not a claim about every assistive-technology combination.

### A12 — P2: file-upload presentation and API promise more than they implement

- Isolated probe: choose `audit-note.txt`, then clear the parent's `value`. The parent's value is
  empty but the filename remains displayed. `value` is declared in props but never consumed.
- The copy advertises dropping files, but there are no drag/drop handlers. Error copy has no
  associated description on the file input. The displayed size/type hint is not validation.
- Source: `src/shared/ui/primitives/Input.tsx:334–400`.
- Plan: define controlled/reset behavior; either implement drag/drop or change the copy. Clearly
  distinguish accepted types, client validation and server validation. Preserve the native input.

### A13 — P2: OTP editing shifts digits and rejects localized numeric input

- Reproduction: enter `123456`, clear digit 3. The cells become `12456_`, rather than preserving
  the positions as `12_456`. A fresh field discards Persian digit `۱`.
- Source: `src/shared/ui/primitives/OtpInput.tsx:28–33,52,78`.
- Plan: define slot-editing behavior and normalized numeric input, with paste, deletion, selection,
  leading zeros and complete/incomplete value cases. The current test only counts six cells.

### A14 — P2: RTL behavior is not verified and a switch visibly breaks

- Forcing RTL on the original showcase causes the checked switch thumb to extend beyond its
  track: track x=864.80, width=44; thumb x=907.80, width=20. The physical positive X translation
  is wrong when the flex starting edge changes.
- Source: `src/shared/ui/primitives/Switch.tsx:44–46`. Anchored panel positioning also uses
  physical left/right, and both showcases explicitly set English/LTR.
- Plan: add dedicated long-Persian/RTL component examples and tests, logical placements and
  direction-aware keyboard handling. A forced-RTL probe is evidence of this defect, not RTL acceptance.

## Maintainability and showcase issues

- `density="kit"` and `density="auth"` are accepted but do not change field geometry; this is
  documented in source. Do not assume they supply the compact controls in the references. Add
  an explicit supported density only if needed, instead of consumer selectors reaching inside fields.
- Sizes are represented in both `ui-kit-sizes.ts` and CSS tokens. Establish one source or a
  verification method so they cannot drift silently; no immediate geometry change is required.
- Toasts always expire after a timer, including those with actions; there is no hover/focus pause
  or persistent option. Review that contract before using them for important actions. This is a
  source-review observation, not a reproduced screen-reader timing result.
- Repeated showcase code can drift between solid and glass. Share example data and state/demo
  compositions where useful while leaving the two presentations explicit.
- The earlier preview imports existing Button/Input/TaskCard/Modal/Avatar/Checkbox/Toast
  components, but also adds native selects, custom priority/tag styles and selectors into shared
  card internals. Importing kit components alone did not make that preview a faithful extension
  of the kit's APIs. None of these screen-specific overrides should be promoted unchanged.

## Implementation plan

1. **Align the change with the corrected scope.** Prepare removal of the earlier standalone
   `/karboard` routes, full-screen layouts and their screen-specific styles/tests from the proposed
   UI-kit change. Preserve unrelated preparation work. Reuse useful code only after reviewing its
   component contract; do not move the entire preview into the gallery.
2. **Repair the foundation.** Address A01–A07 with targeted regression tests, then the affected P2
   contracts. Resolve glass tokens and readable semantic foregrounds before defining new variants.
3. **Add missing primitives.** Implement `BurndownChart`, `ProgressBar`/`ProgressRing`, `StatCard`
   and `InlineAlert` using the existing tokens and controls. No backend, router, chart library or
   additional styling framework is automatically required.
4. **Add focused compositions.** Demonstrate feedback/voting, checklist, activity, a contribution
   table, a Kanban column and a detail panel. Keep data/callbacks external and business permissions
   outside shared presentation components. Create-task is an example built from existing parts.
5. **Extend both showcases.** Add missing examples to `/ui-kit` and `/ui-kit-glass`, with light/dark,
   compact/comfortable where supported, RTL, long content and relevant empty/loading/error states.
   Match the established kit's design language; screenshots guide component coverage.
6. **Verify reusable behavior.** Test interactions and state boundaries, capture representative
   visuals and update the component guide. Review the final diff to exclude full product screens.

The chart should receive explicit ideal/actual observations, labels and units through props. Missing
actual values must remain missing; it must not invent historical points from current task cards.
Include keyboard-accessible inspection, a text/table alternative, readable responsive axes and
separate loading/empty/error states. Neither chart-point editing nor API persistence belongs in
the shared chart. Its gallery example should be deterministic and clearly synthetic.

## Verification performed and limits

- Reviewed the original exported components, tokens, examples, tests and source boundaries.
- Ran 16 base-page combinations: solid/glass × light/dark × 320/393/768/1440px width. None had
  page-level horizontal overflow. Popup edge cases are separate and fail as documented above.
- Ran interaction and isolated-prop probes with installed Microsoft Edge through the already
  installed Playwright. No package was installed and no product code was modified.
- Existing unit suite: **11 passed** (923ms). Only four of these are shared-component tests:
  Button has two, Modal one and OTP one. The remainder cover app rendering and hygiene.
- Original showcase browser cases: **6 passed** (5.2s), against Vite development serving using
  an ignored audit-only config. The production Playwright configuration was not changed.
- Existing smoke cases cover themes, pointer selection, basic overflow and modal Escape/focus
  return. They do not cover the failures above. The earlier eight full-screen preview cases are
  not treated as original UI-kit coverage.
- Measured opaque text contrast after color transitions completed, excluding disabled controls.
  Glass compositing, every interaction state and non-text contrast were not exhaustively audited.
- Inspected representative screenshots, including the hidden modal select and mobile glass view.
  This is not a formal WCAG certification. No screen-reader, Safari/WebKit, Firefox, mobile Safari,
  pinned Chromium or real Persian product-flow acceptance was performed.
- Audit evidence/scripts are ignored under `.local/ui-kit-audit/`, including `evidence.json`,
  screenshots, `audit.mjs`, isolated original-component probes and the audit-only browser config.
  Re-run with the pinned local toolchain while the Vite server is running at port 5173.

The audit above describes the original components before implementation. The following record
documents the authorized repair and extension.

## Implementation record (2026-10-30)

Both original galleries now include the extension. Standalone `/karboard` routes, full-screen
source/styles and their browser tests were removed; the prior uncommitted preview was preserved
under ignored `.local/prior-karboard-preview/`. Existing setup/toolchain work was preserved.

| Finding | Implemented behavior                                                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A01     | Native modal interaction scope, explicit Tab wrapping, nested portals inside the dialog but outside the frosted panel, and popup-first Escape dismissal.            |
| A02     | Measured panel placement with viewport clamping, upward flipping, logical alignment, resize/scroll observation and visual-viewport constraints.                     |
| A03     | Select/menu keyboard entry, arrows, Home/End, single-character typeahead, selection and focus return. Assignee results use ordinary buttons.                        |
| A04     | Tab focus and selection move together; every item supplies a labeled panel. Horizontal navigation follows RTL; Up/Down retain page scrolling.                       |
| A05     | Separate semantic foreground/fill tokens, readable on-success/on-danger text, darker dark-theme primary fills and stronger secondary/status text.                   |
| A06     | Complete glass background/border/shadow/blur/radius tokens and opaque fallback when backdrop filtering is unsupported.                                              |
| A07     | Loading buttons retain their visible label and accessible name.                                                                                                     |
| A08     | External date commits reset the date draft and visible month; closing/reopening discards drafts. Apply/Clear have explicit commit behavior.                         |
| A09     | Calendar rows/gridcells, one roving day tab stop, full-date names, arrow/Home/End/Page navigation, localized copy/formatting and configurable week start.           |
| A10     | Disabled named selects are excluded from FormData; disabled password reveal and select options cannot act. Errors describe triggers. Select emits a value callback. |
| A11     | Tooltip describes the focusable child, supports Escape, pointer transfer and shared collision-aware placement.                                                      |
| A12     | Controlled file display/reset and associated error/hint text; copy accurately advertises native file selection.                                                     |
| A13     | Positional OTP slots, Persian/Arabic digit normalization, leading-zero preservation, paste, selection and deletion/navigation.                                      |
| A14     | Direction-aware switch translation and keyboard/overlay behavior, with long Persian/mixed-direction fixtures in both galleries.                                     |

New shared modules provide `BurndownChart`, `ProgressBar`, `ProgressRing`, `StatCard`, `InlineAlert`
and `SidePanel`. Controlled compositions provide `FeedbackCard`/`VoteControl`, `Checklist`,
`ActivityItem`, `ContributionTable` and `KanbanColumn`. The example creation form composes the
existing Modal, fields and alert; it does not define a product workflow. Both galleries reuse
`AdvancedKitExamples` and deterministic fixtures, with supported density and data-state controls.

The chart accepts explicit observations and display labels/units. Missing/invalid actual values
remain missing, including line breaks across gaps; zero remains a valid observation. Keyboard
inspection and a semantic source table accompany readable HTML axes. Loading/empty/error and retry
are separate states. No point editing, inferred task history, backend or chart package was added.

Additional maintainability repairs include a CSS/TypeScript geometry regression check and toast
hover/focus pause, explicit persistence and action toasts that persist by default. The component
guide documents changed APIs and their form/draft/disabled contracts.

### Explicit decisions and limits

- The calendar remains **Gregorian local date-only**, with Persian formatting and configurable
  week start. A Jalali product calendar and API timezone semantics require a product decision.
- SelectField uses `onValueChange(string)`. It submits a hidden named value, excludes disabled
  values and preserves read-only values. Required is described accessibly; caller validation and
  form-reset handling are explicit differences from native select validity/autofill behavior.
- FileUpload uses native selection, not drag/drop. `accept` and descriptive hints do not provide
  file validation; callers supply validation errors and server rules.
- OTP represents interior holes with spaces, e.g. `12 456`. Callers must not compact incomplete
  values. StatCard supports compact/comfortable density; field density remains compatibility-only.
- No new dependency, product screen, endpoint, persisted mutation or permission rule was added.
  Gallery interactions are synthetic and reset on reload.

### Final verification

- `bun run check` exited **0** with `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge`: formatting, ESLint,
  **31 unit tests** across 11 files, strict application/tooling types, production build,
  **18 browser tests** and repository hygiene (177 candidates). `git diff --check` also passed.
- Browser: installed Edge 156.0.4314.50, desktop and Pixel 7 emulation. Both galleries were
  exercised in light/dark themes at 320/393/768/1440px widths, including long Persian content,
  RTL tabs/switch/calendar, portal language/direction, popup collisions and modal Tab/Escape/focus.
- Enabled primary/secondary/success/danger text was measured at rest, hover, active and focus;
  status badges were measured in both themes. These targeted computed contrast checks pass
  4.5:1. Arbitrary consumer backdrops and every possible glass composition are not certified.
- Representative 393px and 1440px captures in both themes/surfaces are under ignored
  `test-results/`. Solid-light mobile and glass-dark desktop captures were visually inspected.
  Source tables, absent values, loading/empty/error/retry, voting, checklist edits and synthetic
  task creation/detail interactions have assertions beyond screenshots.
- Final production assets: CSS **39.86 kB / 8.00 kB gzip**, JS **321.29 kB / 93.02 kB gzip**.
  Before the extension, the original kit was 33.03 kB CSS and 291.16 kB JS. The full-screen
  preview's separate bundles are no longer emitted. No dependency was added.
- Unit runner: 1.16s; browser runner: 46.2s including Windows teardown. The task-owned Bun
  preview process needed an explicit stop after all browser cases completed, as in earlier
  Windows verification. The aggregate then exited 0; no assertion or gate was disabled. The
  complete pipeline exceeds the project's under-30-second target in this environment.
- Pinned Chromium was unavailable in the existing environment; Edge is an explicit override.
  Screen-reader output, Firefox/WebKit, real touch devices and production product/API/permission
  flows remain unverified. Calendar-system/product approval remains separate from gallery checks.

### Glassmorphism visual follow-up (2026-10-30)

At the user's request, the glass treatment now has visibly translucent surfaces: panels use
42%/48% opacity, fields use 32%, and stronger overlay panels use 76%/80% in light/dark themes.
Shared helpers apply 24px backdrop blur and saturation, reflective gradient highlights, bright
edge borders and inset shadows. The glass gallery uses a fixed purple/peach scene with decorative
circles; the backdrop remains visible as the long gallery scrolls. Muted text uses stronger tones
on glass, and the unfiltered fallback remains opaque.

Validation: production build and strict types, lint, 31 unit tests and all 18 existing Edge browser
cases passed. Existing theme/RTL/responsive/overlay behavior remains covered. Additional screenshot
sampling checked 24 representative text regions over their actual rendered backgrounds at 393px
and 1440px in both themes; the lowest measured contrast was 5.60:1. These samples do not certify
arbitrary consumer backdrops. Evidence and the sampling script are ignored under
`.local/evidence/glassmorphism/` and `.local/glass-visual-review.mjs`.

Final assets: CSS 42.41 kB (8.50 kB gzip), JS 321.08 kB (92.90 kB gzip). No dependency, asset
download, new product workflow or interaction API was introduced for this visual change.

### Sprint date picker follow-up (2026-11-16)

The user explicitly requested Solar Hijri calendar support, inclusive sprint date limits and
light/dark glass date pickers. The earlier Gregorian-only limitation is superseded by
[ADR 0004](../decisions/0004-date-picker-calendars.md). Both galleries now demonstrate an exact
14-day Gregorian window and a custom Persian sprint crossing Nowruz, inline and in popovers.
The default Gregorian calendar remains compatible; date values remain local JavaScript Date
objects. Consumer details are in the [UI kit contract](../../src/shared/ui/README.md), with actual
verification results in [testing evidence](../testing.md).
