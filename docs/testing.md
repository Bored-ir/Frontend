# Frontend verification

## Error delivery

`src/app/monitoring.test.tsx` exercises the real SDK serializer against mocked fetch,
React recovery, environment isolation, terminal retries and drop rules. Keep the existing
RTL boundary, authentication and session tests in the required suite. Candidate CI builds
use reserved .invalid hosts. `tests/e2e/monitoring.spec.ts` serves local preview responses
through Playwright routing on the synthetic HTTPS origin and intercepts ingestion.
Outside this configuration preview checks disabled delivery. Neither test verifies a live
project. See [staging verification and budget evidence](error-monitoring.md).

## Production performance checks

`bun run build` checks the emitted files with `scripts/bundle-budget.ts`. It sums per-file gzip
sizes in decimal bytes using the pinned Bun runtime. The initial limits are 150,000 JS and 21,000
CSS bytes for scripts, module preloads and stylesheets referenced by Vite's production HTML.
All emitted JS and CSS under `dist/assets` have separate totals of 445,000 and 45,000 bytes.
These limits allow small changes against the measured production build, including the public
landing page and demo workspace. A missing category or an overrun fails the build. Investigate
imports and inspect the generated HTML before changing budgets, Vite asset paths or preloading
behavior.

The HTML budget covers unconditional script and stylesheet links. It excludes conditional
route hints, dynamic route requests, worker scripts loaded on demand, images, fonts and API responses. Check the
network panel on a cold navigation, including lazy routes and their first interactions.
`tests/e2e/lazy-loading.spec.ts` checks deferred board dialogs, editor reuse, and the auth
illustration with and without motion. The development gallery has a separate build.

For browser comparisons use the same local server, compression, synthetic session responses
and browser version for both builds. Run performance samples separately from the test suite.
Record viewport, throttling, route, theme and number of cold loads. Lighthouse performance
scores and total blocking time are lab diagnostics. Real-user assessment requires 75th
percentile LCP, INP and CLS by device class from approved field data.

### Repeatable Lighthouse run

After `bun run build` and `bun run test:e2e:install`, run `bun run check:performance` without
other browser workloads. Playwright launches a fresh headless Chromium profile for each audit.
The pinned Lighthouse CLI connects to the loopback port Chromium records in that profile's
`DevToolsActivePort` file. The browser and profile are cleaned up after each audit, including
on failure. A bounded wait handles delayed publication of the Chromium port file.
Vite preview uses anonymous or authenticated local fixtures. Each route gets three cold loads.
Performance, accessibility and best practices apply to all six routes. Only the marketing
root receives an SEO score. CI retains the raw reports and summary.json for seven days.
Audit errors fail CI. Category targets produce warnings. Size limits remain enforced at build time.
See [measurement details and deployment checks](performance-seo.md).

### Second optimization pass on 2026-12-19

The second pass starts from the first working tree below. Bun 1.4.4 measured individual
gzip responses from the production build on Windows. The static HTML budget counts unconditional
links. The per-route observations below also include conditionally preloaded board resources.

| Output in bytes  | First pass | Second pass |
| ---------------- | ---------: | ----------: |
| Initial JS gzip  |    142,314 |     130,184 |
| Initial CSS gzip |     19,340 |      15,306 |
| All JS gzip      |    375,607 |     382,310 |
| All CSS gzip     |     36,664 |      37,875 |

Moving report styles out of the initial stylesheet improves the first load. Independent CSS
responses compress less efficiently in aggregate. The worker and main-thread fallback both
include renderer code. The resulting build stays within all four budgets.

At 1440 × 900 with Playwright catalog mocks, direct navigation to `/boards/21` transferred
231,012 JS bytes and 24,986 CSS bytes, down from 240,120 and 29,020. The board used 21 scripts
instead of 20. Home transferred 172,877 JS bytes and 18,970 CSS bytes. These measurements
use Node gzip and Chromium Resource Timing. The mock session does not measure production latency.

The three-run mobile Lighthouse medians on Vite preview with Chromium 156 cleared the
95 target. Login scored 100 with 904 ms LCP and zero blocking time. The demo board scored
96 with 2,856 ms LCP and 28 ms blocking time. Both recorded zero CLS. Board LCP still
exceeded 2.5 seconds. The earlier Lighthouse run used a different local server, so the
score changes cannot be attributed entirely to the frontend.

Under the same direct mobile throttling as the first pass, median LCP across three cold
loads was 1.18 s for login, 1.47 s for signup and 1.86 s for the demo board. All nine loads
recorded zero CLS. These local tests provide no field INP or live API measurements.

The final four-worker Chromium run passed 335 tests with five skips in 4.5 minutes.
An earlier run timed out opening the mobile rename dialog in `sprint-materials.spec.ts`.
The unchanged case passed eight isolated repeats and the full rerun. The cause remains unknown.

### First optimization pass on 2026-12-19

Windows, Bun 1.4.4, production builds against `develop` at `0d33372`. The table uses Bun gzip
for direct comparison with the build gate. Splitting feature styles reduces the board's initial
CSS transfer but adds compression overhead across all CSS files.

| Output in bytes          |  Baseline |   Updated |
| ------------------------ | --------: | --------: |
| Minified JS              | 1,246,938 | 1,128,921 |
| HTML-referenced JS gzip  |   190,750 |   142,314 |
| All JS gzip              |   390,261 |   375,607 |
| HTML-referenced CSS gzip |    19,170 |    19,340 |
| All CSS gzip             |    34,696 |    36,664 |

Lighthouse 13.9.0 ran independently of the project dependencies with Chromium 156 and its
default mobile performance simulation. Medians of three cold runs per build on a local gzip
server with a synthetic anonymous session follow. Both routes recorded zero CLS. Login's
simulated LCP rose even as blocking time fell. The board remains above 2.5 seconds in this
simulation. Neither route reached the proposed 95 point target.

| Route                     | Performance before / after | LCP before / after | Total blocking time before / after |
| ------------------------- | -------------------------: | -----------------: | ---------------------------------: |
| `/login`                  |                    74 / 88 |      0.91 / 1.52 s |                      1479 / 443 ms |
| `/sprint-board?mode=demo` |                    88 / 93 |      3.77 / 3.18 s |                        101 / 56 ms |

Separate Chromium cold navigations used a 390 × 844 light viewport, 4× CPU slowdown,
100 ms latency and 1.6 Mbps download. Measured median LCP over three loads changed from
1.69 to 1.37 s on login, 1.66 to 1.65 s on signup and 2.97 to 2.32 s on the demo board.
These timings use direct throttling and differ from Lighthouse's simulation. With reduced
motion, form and illustration bounds matched the baseline at 390 × 844 and 1440 × 900 in
Persian RTL and 768 × 1024 in English. No horizontal overflow occurred. Only the Persian
cases requested the font.

The following JS sizes use browser Resource Timing encoded body bytes with Node 26 gzip.
Authenticated routes used the repository's catalog mocks at 1440 × 900 with cache disabled.
Smaller transfers can involve more requests. For example, the authenticated board went
from 14 scripts to 20. Production caching, API latency and real-user vitals remain unverified.

| Route                     |  Before |   After |
| ------------------------- | ------: | ------: |
| Login                     | 189,072 | 143,612 |
| Signup                    | 189,072 | 147,604 |
| Demo board                | 323,926 | 229,155 |
| Home                      | 243,441 | 178,125 |
| Workspaces                | 243,441 | 176,117 |
| Board with mocked session | 331,230 | 240,120 |
| Profile                   | 243,441 | 181,138 |
| Notifications             | 243,441 | 174,783 |

## Consolidated repair verification (2026-11-16)

The existing presentation fixes, stashed list-save repairs and overlapping signup fixes are
consolidated on `fix/presentation-readiness`. Shared memory authentication, token refresh and
private-cache clearing are retained. List creation sends only its name. Regression coverage checks
optional board/list presentation fields, missing category filters, login-to-chooser keyboard and
history navigation, exact list payloads, failed-save drafts and replacement/clearing of credentials.

The initial full run passed 159 unit/component tests and 149 of 150 browser cases. The remaining
mobile glass-chart case exceeded its 30-second budget: four evidence screenshots consumed 19.7
seconds, while its interaction assertions completed. Chart captures now use CSS-pixel resolution,
and light/dark coverage runs as independent cases with the same assertions and timeout.

Final verification from the single checkout on Linux, Bun 1.4.4, Node 26.13.0 and installed Chrome
154.0.8037.97:

- `bun install --frozen-lockfile` passed without package or lockfile changes.
- `bun run check` passed formatting, zero-warning lint, 159 unit/component/tooling tests across
  40 files in 28.07 seconds, both strict TypeScript projects, production build, all 154 browser
  cases in 9.0 minutes and repository/dependency/reservation/history hygiene.
- Command: `HYGIENE_BASE=origin/develop HYGIENE_HEAD=HEAD HYGIENE_REQUIRE_HISTORY=1 PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run check`.
  `PLAYWRIGHT_BROWSERS_PATH` pointed to the existing local cache with FFmpeg; normal setup uses
  the documented browser installation command. Both desktop and Pixel 7 projects ran with no
  retries or skips.
- The four additional browser cases isolate existing light/dark chart coverage. Focused chart
  verification passed all eight route/theme/project cases in 52.8 seconds before the full rerun.
- Build warnings remain for the unresolved retrospective font URL and entry chunk size:
  665.49 kB / 196.55 kB gzip. Full-suite under-30-second evidence remains unmet.

Browser API flows use deterministic intercepted responses; these results do not verify the new
API contract, pinned Chromium or live backend compatibility. Existing card DTO migration and real
integrated flows remain pending. Local logs and original timeout evidence are ignored under
`.local/consolidation/2026-11-16/`; browser reports and screenshots remain ignored.

## Glass details, lists and readable status labels (2026-11-12)

The follow-up found a solid docked details panel, a separate 64% list fill and a status selector
sharing half of a narrow metadata row. Earlier overflow checks inspected the button box, missing
the truncated label inside it. Docked SidePanel now honors its existing optional surface contract;
the board opts into shared glass panels/fields for details and columns, including mobile. Status
and due date span full rows, and status text wraps without overlapping its dropdown arrow.
The selector popup also had conflicting solid/glass background utilities. It now selects exactly
one surface bundle, using the existing stronger glass material for an open options menu.

The creation form identifies subtasks as optional checklist steps within the same card. Its add
button now stays inside the section flow, avoiding the floating-border/legend overlap. Checklist
data and behavior are unchanged. Shared solid defaults and existing staged develop/board work are
preserved; no dependencies, lockfile, policy, API or backend changes.

- Production build, strict application/tooling types, lint, full formatting and source/artifact
  hygiene passed on Bun 1.4.4 / Node 26.13.0, Linux. Unit/tooling suite: **51/51**, 19 files,
  **18.84 seconds** in the final run. Hygiene inspected 238 candidate files; no new history check
  was requested.
- Final command: `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-materials.spec.ts tests/e2e/ui-kit-extension.spec.ts --grep 'details and lists|long custom|chart, voting' --output .local/evidence/sprint-materials/final`.
  **10/10 in 1.3 minutes**, desktop/Pixel 7. New regressions check actual label bounds, no
  ellipsis/arrow collision, 320/768/1440 px, English/Persian, both themes, matching 42%/48% panel
  fills and 24 px blur, actual translucent popup colors, menu focus return and changing a long
  custom status to Review without losing the task. Both original gallery interaction cases also pass.
- Existing affected board/refinement/solid-and-glass gallery flows: **20/20 in 2.7 minutes**.
  Covers creation/subtask validation and checklist use, details/status/comment updates, per-task
  drafts, list/card movement, all target widths, assignee/deadline edits, centered expansion and
  default shared-gallery interactions. This run preceded the final selector-popup utility fix.
  The filter and full command are retained in the local handoff.
- Final bundles: board JS **152.55 kB / 49.55 kB gzip**, CSS **37.62 kB / 6.32 kB gzip**;
  main JS **370.91 kB / 107.46 kB gzip**, CSS **71.80 kB / 13.30 kB gzip**. No runtime performance
  improvement or full-suite pass is claimed. Routine evidence: `.local/evidence/sprint-materials/`.
- Visually reviewed light/dark desktop details and lists, centered dossier, 320 px Persian details
  and creation forms. A development-browser probe measured a 242 px status control with complete
  “In Progress” text and shared glass fill/blur in both themes; screenshots remain ignored.

The previous resolved develop merge remains uncommitted. These are synthetic frontend checks;
unrelated full browser suites, other engines, backend authentication and server permissions were
not rerun or established by this styling follow-up.

## Develop alignment and Sprint Board glass refinement (2026-11-12)

Started from clean `feature/sprint-board` at `8e7ca82`. Fetched `origin/develop` at `f08edf1` and
prepared a local merge without committing. Conflicts in `src/app/App.tsx` and this verification
record preserve both the sprint/header routes and both sets of prior evidence. Header formatting
was corrected with a one-line whitespace change. No dependencies, lockfile or policy changes.

The board now reuses the gallery's gradient/circle backdrop and glass sidebar directly. Board-only
sidebar geometry lives in a scoped stylesheet; the obsolete shared board variant was removed.
The 76 px rail has centered 44 px controls, larger icons, no overlapping selection dot, and a
keyboard-accessible reopen action with focus return. Fonts use a 12/14/16 px scale, including
forms and portaled details. Done titles share the normal semantic text color.

- Bun 1.4.4 / Node 26.13.0, Linux. Frozen installation passed: 263 installs / 311 packages,
  unchanged. Strict application/tooling types and production build, zero-warning lint, full
  formatting, source/artifact/dependency hygiene and whitespace checks passed.
- Unit/tooling tests: **51/51**, 19 files, **21.96 seconds**.
- Production browser command:
  `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-board.spec.ts tests/e2e/sprint-layout.spec.ts tests/e2e/sprint-refinement.spec.ts tests/e2e/sidebar-preview.spec.ts --output .local/evidence/sprint-glass/browser`.
  **56/56 passed in 5.7 minutes**, installed Chrome, desktop and Pixel 7 projects. Covers both
  palettes, English/Persian, narrow layouts, rail centering/reopening/focus, consistent Done text,
  larger type, forms/validation, task details/drafts, column geometry, pointer/touch/keyboard
  movement, cancellation, autoscroll and all five sidebar gallery configurations.
- Browser measurements confirm 16 px card titles, 14 px column/navigation labels, matching
  unfinished/Done title colors in both themes, 42%/48% glass fills and 24 px blur. Visually reviewed
  light/dark desktop, the collapsed rail and mobile Persian screenshots. Local evidence:
  `.local/evidence/sprint-glass/`; screenshots/probes remain ignored.
- A final development-browser probe checked eight Persian layouts at 320/393/768/1440 px across
  both themes, the decorative/non-interactive circles, 14 px form inputs and the 320 px modal fit.
  Header/sidebar/original gallery routes all render after the merge. Drawer/form screenshots were
  also reviewed; no page overflow was measured.
- Final build: board JS **152.53 kB / 49.54 kB gzip**, CSS **37.82 kB / 6.31 kB gzip**;
  main JS **370.50 kB / 107.35 kB gzip**, CSS **71.70 kB / 13.29 kB gzip**. The merged header
  gallery eagerly shares navigation assets, affecting chunk boundaries. No performance score claimed.

The resolved merge and implementation remain uncommitted for human review. No publication or
integration-branch write was performed. No new history validation was claimed for the uncommitted
merge; the optional local policy hash is absent, and `AGENTS.md` independently matches HEAD.
These are local fixture checks. Unrelated gallery/browser suites, other engines, real backend
login/permissions and full-suite timing were not verified for this change.

## Sidebar and flexible columns follow-up (2026-11-07)

The user requested consistent initial/reopened desktop navigation, the sidebar gallery's collapsed
icon rail, and cards that fill available space while keeping a minimum size. Desktop navigation now
stays inline with a 76 px collapsed rail; mobile retains its modal drawer. Columns grow equally from
their existing 216 px minimum and keep overflow inside the board. No dependency or API changes.

- `bun install --frozen-lockfile`: passed, no changes. `bun run lint`: passed with zero warnings.
  `bun run test:unit`: **51/51**, 19 files, **18.11 s**.
- `bun run build`: passed both strict TypeScript projects and the production Vite build under Bun;
  **113 modules / 1.21 s** bundling. Board JS: **152.10 kB / 49.49 kB gzip**; board CSS:
  **34.73 kB / 6.10 kB gzip**. These are build measurements, not performance scores.
- New browser regressions compare initial/reopened desktop position, width, height, glass surface,
  link geometry and typography after repeated keyboard toggles. They exercise the collapsed rail's
  named links/tooltips and workspace/profile menus in both themes and English/Persian, then verify
  mobile dismissal/focus return and breakpoint changes.
- Geometry checks cover **768/1024/1440/1920 px**, English and Persian, with task details open and
  closed: columns fill available space equally, cards fill their column content area, narrow boards
  scroll locally, and no page overflow occurs. Existing checks cover **320/393 px** mobile layouts,
  reduced motion, pointer/touch/keyboard movement, list creation and the original sidebar gallery.
- Initial affected browser run: **44/46 passed in 4.9 minutes**. One account-menu selector still
  assumed the old desktop drawer; one combined theme/language test exceeded 30 seconds in mobile
  emulation. The selector now follows the menu portal, and all four combinations run as separate
  parameterized cases under the unchanged timeout. Final focused run: **14/14 passed in 1.3 minutes**,
  covering every new layout case and the corrected navigation test in both browser projects.
  Command: `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-layout.spec.ts tests/e2e/sprint-refinement.spec.ts --grep 'desktop navigation restores|columns and cards fill|mobile drawer dismissal|navigation expansion reuses' --output .local/evidence/sidebar-layout/final`.
- Final lint/types and formatting passed. Working-tree/artifact hygiene and `git diff --check`
  passed; `AGENTS.md`, the manifest and lockfile remain unchanged. Screenshots of the light collapsed
  rail and dark expanded board were visually inspected. No new commits or history changes.

Evidence lives under `.local/evidence/sidebar-layout/`. Installed Chrome is selected explicitly with
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`; this does not verify the unavailable pinned Chromium binary,
other browser engines, physical mobile devices or backend integration. The full unrelated gallery
suite was not rerun; its previously recorded glass screenshot timeout remains unverified here.

## AGENTS audit for feature publication (2026-11-06)

The user subsequently authorized committing and pushing `feature/sprint-board` with `develop` as its
integration base. Freshly fetched `origin/develop` is `919a2fa128d670b69eacd5cb8594cf53855dcd64`,
which contains the original UI-kit base and has its identical source tree. The feature branch was
advanced to that commit without a merge commit or rebase; file hashes, index bytes and the UI-kit
pointer were compared before/after and remained unchanged. Earlier uncommitted inventories below
describe the pre-publication sessions.

- Reviewed frontend scope, dependency/lock discipline, feature boundaries, stable IDs/explicit order,
  shared-component defaults, local-only disclosures, accessibility/RTL evidence and Git exclusions
  against the unchanged `AGENTS.md`. Two generic drag-state CSS selectors were narrowed to the board
  workspace and its portaled preview, so their opacity/shadow rules cannot style unrelated elements.
- Fresh `bun install --frozen-lockfile`: **263 installs / 311 packages**, no changes. Formatting and
  zero-warning lint passed. Unit/tooling tests: **51/51**, 19 files, **19.85 s**. Final production
  build passed both strict TypeScript projects; bundling transformed **113 modules in 573 ms**.
  Lazy board JS: **152.10 kB / 49.44 kB gzip**; CSS: **35.03 kB / 6.14 kB gzip**.
- Fresh full browser run: **59/60 passed in 5.2 minutes**, including all **26 board cases**. This run
  used the stable production output before the CSS isolation adjustment. The only failure remains
  the unchanged mobile glass-gallery visual case's original **30-second** timeout, this time at
  line 123 while clicking Dark mode. Its trace records two advanced-gallery screenshots taking
  **12.35 s and 14.38 s** before that action. The independently reproduced baseline and environment
  limitations below still apply; neither the test nor its gates were changed. The full suite is red.
- A direct production-browser style probe after the CSS adjustment passed in both themes: unrelated
  elements with the same data attributes retain opacity **1** and no shadow, board drag sources use
  **0.55**, and the portaled preview uses **0.96**. The final production build was held stable while
  rerunning affected movement cases: **10/10 passed in 1.1 minutes**, covering desktop/mobile list
  and card reordering, empty destinations, keyboard alternatives/cancel, touch and autoscroll.
  Command: `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-refinement.spec.ts --grep 'fixed columns|cards drop|keyboard handles|touch handles|board autoscroll'`.
- Repository/index hygiene and dependency inventory passed with required history checking against
  fetched `origin/develop`. The absent historical local policy hash remains reported by the tool;
  `AGENTS.md` was separately verified unchanged against Git. The staged inventory contains **67**
  intended paths: **25 modified**, **35 added**, **7 replaced empty markers**. The reference PNG,
  ignored handoffs, browser evidence and build/dependency directories are excluded. The reference
  SHA-256 and local/remote `feature/ui-kit` pointer are unchanged.

Evidence is kept under `.local/evidence/sprint-refinement/publication-audit/`. The existing moderate
dev-tool advisory remains documented in [dependencies](dependencies.md); no unrelated upgrade or
clean advisory result is claimed. Real API/login/authorization integration and approved clickable
Figma evidence remain external requirements. No PR submission, integration merge or release is part
of this publication; CI currently runs on pull requests and integration-branch pushes.

## Centered task-details expansion follow-up (2026-11-06)

The user clarified that the diagonal-arrow control in the **right task-details sidebar** should open
that task in the middle of the screen, like the existing creation modal. Left navigation is unchanged.

- `SidePanel presentation="centered"` uses the existing native Modal, with the same task header,
  controls and content. Optional header/close-label props preserve the Modal's accessible title and
  existing consumer defaults. The expanded body is bounded and scrollable; both axes remain centered
  on desktop and mobile. Scoped borders use the document theme even outside the board's DOM tree.
- Escape, backdrop dismissal and close/collapse controls return to the docked task and focus its
  expand button. Description/comment drafts are owned by TaskDetailsPanel and partitioned by task ID,
  preserving unsaved input when the presentation changes. Saving still updates the actual local task.
- Production build (including both strict TypeScript projects) passed; zero-warning lint and
  formatting passed. Unit/tooling suite: **51/51**, 19 files, **14.88 s**.
- Targeted desktop/mobile overlay, task/sidebar and both gallery interaction checks: **14/14 passed
  in 1.1 minutes**. The new browser regression verifies centered geometry, description/comment draft
  preservation, nested-popup Escape, focus return and backdrop dismissal.
- Final full browser suite: **59/60 passed in 5.0 minutes**, including all **26 board cases** and
  the final expanded-view Save/close-control checks. The sole failure is the unchanged mobile glass
  visual case exceeding its existing 30-second limit at line 127 (`scrollIntoViewIfNeeded`), consistent
  with the independently reproduced baseline timing problem documented below. No gates were changed.
  Full suite remains red; no new board failure was observed.
- Fresh visual/geometry checks cover **320 / 393 / 768 / 1024 / 1440 px** in both themes, with Persian
  RTL at 320/768. No document overflow or page errors; dialog margins remain at least 16 px. Expanded
  desktop bounds at 1440×900: **576×736 px**, x=432, y=82. Mobile at 393×900: **361×736 px**, x=16, y=82.
  Screenshots and observations: `.local/evidence/sprint-refinement/centered-task-details/`.
- No dependency/API/storage change, commit, push or branch switch. Work remains uncommitted and
  unstaged on `feature/sprint-board`; `feature/ui-kit` and reference assets are preserved. Current
  inventory: 25 modified tracked files, 7 replaced empty markers, 36 untracked paths (35 source/docs/
  tests plus the original reference PNG). The new tracked modification is `src/shared/ui/overlays/Modal.tsx`.

## Sprint Board branch correction, acceptance and refinement (2026-11-06)

Git ownership is `feature/sprint-board`, based on `996a5fa27aa23ca0baf2c227ceb8bc4747362822`.
Before switching, all tracked/untracked changes were inspected; no staged or unrelated user changes
were found. A SHA-256 inventory of all 54 modified/deleted/untracked paths was compared after
`git switch -c feature/sprint-board`: every file and index status survived unchanged, and
`feature/ui-kit` retained its original pointer. No stash/reset/clean/commit/push/merge/rebase occurred.
The supplied reference PNG remains byte-preserved and untracked. See the full
[working-tree inventory and behavior](product/sprint-board.md).

### Acceptance before refinement

- Fresh production build (including both strict TS projects) passed; **45/45** unit/tooling tests
  passed across 17 files in **12.91 s**. Existing scripts and both Playwright projects were inspected.
- Fresh full browser run: **39/40 passed in 3.1 minutes**. All original Sprint Board local flows,
  creation destinations/validation, checklist/comment/selection, status changes, sidebar controls,
  both palettes, RTL/reduced motion, gallery interactions and sidebar exploration cases passed.
- The unchanged mobile glass visual case timed out at its original **30-second** limit. The current
  run reached a later RTL tab action; the independently rebuilt preserved pre-board copy also failed
  the same limit while waiting for a button scroll. Its test file and original TaskCard match the
  UI-kit HEAD byte-for-byte. This preserved copy predates the sidebar gallery and differs from that
  HEAD in six sidebar/theme/documentation files; it is not claimed to be an exact checkout of HEAD.
- Both traces show large advanced-gallery screenshots consuming about **7–12 seconds each**.
  An isolated current run with one worker also failed the original limit, with transient calendar
  geometry at timeout. Timing varies by action. These observations support a pre-existing,
  environment-sensitive timing problem; they do not prove a single GPU/browser root cause or that
  every intermediate timing symptom is identical. No existing gallery test/assertion/timeout was
  changed. Baseline and initial-current traces/video live in ignored evidence directories.
- Before-fix screenshots were inspected against the collage for desktop dark/light, details
  open/closed, filled/error creation, mobile dark/light, details and navigation. Measured defects:
  original columns shrank **274 → 217 → 180 px** as lists were appended; metadata buttons had **0 px**
  padding; descriptions lacked editing; drag behavior was absent; Warm Stone omitted completed points;
  and reopening navigation had no backdrop/focus containment. The board/list background lacked the
  material layering visible in the sidebar. Regression risks were shared form/sidebar consumers,
  drag versus click, task draft isolation and clipped controls at tablet/mobile widths.

### Refinement verification

The refinement implements description Save/Cancel/empty/per-task draft behavior, padded/wrapping
metadata controls, fixed-width scrolling columns, complete modal navigation, card/list drag with
keyboard/menu alternatives, subdued glass layers and all existing mobile metrics. The new tests use
local fixture state only; none establish login, server authorization or remote persistence.

- `bun install --frozen-lockfile`: passed, **263 installs / 311 packages checked**, no lock changes.
  Bun **1.4.4**, Node **26.13.0**, Linux and installed Chrome (`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`).
- `bun run build`: passed, including strict app and tooling TypeScript projects. Final production
  bundling transformed **113 modules** in **434 ms** (this duration excludes type checking).
- `bun run lint`: passed with zero warnings. `bun run format:check`, whitespace and repository hygiene
  passed. The unchanged hygiene command reports the absent historical local policy baseline and that
  CI history checking was not requested; policy preservation was independently verified against Git.
- `bun run test:unit`: **51/51 passed**, 19 files, **17.23 s**. Added behavior tests cover explicit
  list/card ordering, cross-list and empty transfers, immutable identity/content preservation,
  description Save/Cancel/empty content and per-task draft isolation. No threshold was weakened.
- Affected board browser command:
  `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-refinement.spec.ts tests/e2e/sprint-board.spec.ts`:
  **24/24 passed in 3.2 minutes**. New checks use real browser interactions and Chromium touch events.
- Final full command: `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e`:
  **57/58 passed in 4.1 minutes**. All **24 board cases** passed again on the final frozen production
  build, including mouse/touch card/list movement, empty destinations, native horizontal wheel input,
  drag autoscroll, keyboard cancel/reorder/menu transfers, title/assignee/deadline edits, description
  save/cancel/drafts, forms, sidebar/profile/focus, checklists/comments, themes and mobile metrics.
  Both galleries' creation/overlay/chart/checklist interactions and all five sidebar exploration
  designs passed. The single unchanged **mobile glass visual case** again exceeded its original
  30-second limit, this time during `Success` button hover at line 129. The full suite remains red;
  the baseline reproduction and timing investigation above apply. Final trace/video are preserved
  under `.local/evidence/sprint-refinement/final-full-suite-glass-failure/`.
- Existing board assertions were adapted for the required modal navigation contract and distinct
  drag-handle labels. The existing gallery test file, assertions, timeouts, retries and gates are
  unchanged. An interim browser run accidentally overlapped a rebuild and hit missing assets; it was
  rejected as verification and the affected/full runs were repeated against stable production output.
- Visual comparison reviewed the original collage and fresh desktop dark/open/closed, light,
  creation/validation, multiple/scrolled columns, card/list drag, description editing, expanded
  sidebar, mobile dark/light metrics, task details and mobile navigation. Scoped fixes preserve the
  quieter glass/solid distinction, both palettes and original form/gallery consumers. Exact source
  font/photo identity remains limited by the raster reference and unavailable originals.
- Responsive matrix: **320 / 393 / 768 / 1024 / 1440 px**, both palettes and Persian/RTL; additional
  English/RTL screenshots and geometry show **no document horizontal overflow or page errors**.
  All seven sampled desktop columns remained **216 px** wide, including new empty lists; the local
  viewport measured **1192 px** with **1644 px** scroll content and a **452 px** scroll offset.
  Creation title/validation/footer controls were checked inside all five viewports. Simulated long
  Persian assignee names wrap with **8 px** inline padding and no control overflow at 320 px.
- Accessibility/interaction evidence: native modal focus containment, Escape/backdrop dismissal,
  exact opener/profile focus return, real keyboard reorder/cancel and menu alternatives, labeled
  text areas/controls, per-task feedback, RTL and reduced motion. Normal hover measured **−3 px**
  lift, **0 px** sibling/width change and a visible shadow. Normal-motion selected-card dragging and
  canceling preserve the open task panel; its slot measures **320 px open / 0 px closed**, with
  column widths unchanged. A supplemental probe waits for the normal drop animation to finish before
  starting the next gesture. No automated WCAG certification, physical phone/virtual keyboard,
  screen-reader session, Firefox/Safari or Windows/macOS result is claimed.
- Final output: lazy board JS **152.10 kB / 49.44 kB gzip**, CSS **34.33 kB / 6.01 kB gzip**;
  shared main JS **348.00 kB / 101.10 kB gzip**, CSS **51.85 kB / 10.31 kB gzip**. The new interaction
  capability adds **40.26 kB gzip** to the board JS relative to the initial **9.18 kB gzip**; the
  drag solution is lazy with the board. These measurements do not establish a performance score or
  performance gain. The full frontend suite does not meet the under-30-second project target.
- Dependency registry audit reported a pre-existing moderate dev-tool minimatch advisory; details
  and partial independent OSV network limitations are in [dependencies](dependencies.md). No unrelated
  upgrade/override was applied and no clean advisory audit is claimed.

Fresh screenshots and JSON observations are under `.local/evidence/sprint-refinement/final/`, with
normal Playwright artifacts under `test-results/` and `playwright-report/`. All are ignored and excluded
from production. The original reference PNG is unchanged. No backend/login/capability enforcement,
remote persistence or synchronization is connected. The aggregate `bun run check` was not rerun after
its individual stages; no aggregate or full-browser success is claimed.

Final Git inventory: **24 modified tracked files**, **7 removed empty reservation markers**, and
**36 untracked files** (**35 implementation/docs/tests plus the preserved reference PNG**). No staged
files or commits; `feature/sprint-board` remains checked out, while `feature/ui-kit` stays at `996a5fa`.

## Earlier Sprint Board implementation report (2026-11-06)

Historical implementation report for the user-authorized local prototype at `/sprint-board`.
That uncommitted work was originally on `feature/ui-kit` and has since moved to `feature/sprint-board`.
The acceptance/refinement record above supersedes branch ownership, current package and test status.
At the time of this earlier report, the reference directory, policy, manifest and lockfile were unchanged.
No commit, push or deployment was performed. Bun 1.4.4, Node 26.13.0 and installed Chrome were used.

- Frozen install: 255 installs / 304 packages checked in 35 ms, no changes.
- Strict app/tooling types and production build passed. Zero-warning lint passed.
- Full unit/tooling suite: **45/45 passed in 15.14 s**, 17 files. New regression cases cover list
  identity/order/completion, task/comment updates, creation validation, dynamic destinations,
  localized points, duplicate-submit prevention, retained failed drafts, retained cancelled gallery
  drafts, successful draft reset and non-modal/inert detail behavior.
- Sprint Board browser cases: **6/6 passed** on desktop and Pixel 7 Chrome emulation, including
  real list/task state changes, invalid creation, different destination lists, reload reset, selection,
  checklist/comments, movement through status, both sidebar controls, both palettes, task dossiers,
  Persian/RTL and reduced motion. These are explicitly local fixture flows, not authenticated E2E.
- After the final gallery draft/default-geometry compatibility repairs, the affected board and
  solid/glass gallery interaction cases were rerun together: **10/10 passed in 42.8 s**. This includes
  all six board cases and all four existing gallery creation/checklist/detail interaction cases.
- Full browser suite: **39/40 passed in 3.2 minutes**. All board, sidebar and gallery interaction
  cases passed. The mobile `/ui-kit-glass` visual-evidence case timed out waiting for a stable
  screenshot at `ui-kit-extension.spec.ts:184`. It also timed out when run alone with one worker.
  No test, assertion, timeout or gate was weakened.
- The same glass visual test was run from the preserved pre-change `.local/baseline-sidebar-check`
  with the existing browser/video provisioning and outputs redirected to `/tmp`. It also failed its
  unchanged 30-second limit, this time waiting for button hover stability at line 129. Its original
  TaskCard was verified byte-identical to the current branch's pre-change TaskCard. This establishes
  a baseline timeout as well; it does not prove that every underlying timing cause is identical.
  Original current-suite failure artifacts are preserved in
  `.local/evidence/sprint-board/full-suite-glass-failure/`.
- Browser visual review inspected desktop light/dark with details open/closed, populated/error
  creation, the narrower dossier form, mobile light ring summary, dark metric grid, status navigation
  and shared mobile details. The source collage was inspected alongside generated captures.
- Widths 320/393/768/1440 px were checked in both browser projects, including long Persian titles.
  No document-level horizontal overflow was observed. Testing uses emulation, not a physical phone
  or a real mobile virtual keyboard. The form body scrolls within a dynamic-viewport-sized dialog.
- Additional normal-motion measurements: hover lifts a card **3 px**, with **0 px** neighboring-card
  movement and **0 px** width change. Selection persists after pointer exit. The desktop details
  slot measures **320 px open / 0 px closed**. Reduced-motion tests assert no hover transform.
  The touch menu action was moved away from priority labels after screenshot review.
- Theme changes apply document tokens before paint; review caught and fixed an intermediate mixed
  palette frame. Header/bottom-navigation direction and automatic navigation collapse at mobile
  breakpoint transitions were verified by the browser regressions.
- Routine screenshots and interaction measurements live in ignored `.local/evidence/sprint-board/`;
  browser failure video, screenshots and traces also use the normal test artifact paths. No routine
  evidence is committed. Font/photo identity is limited by the raster reference and available assets.
- Production output: lazy board JS **27.37 kB / 9.18 kB gzip**, board CSS **25.90 kB / 4.67 kB gzip**;
  shared main JS **346.12 kB / 100.59 kB gzip**, main CSS **51.83 kB / 10.30 kB gzip**. These are Vite
  measurements, not a performance score or claimed gain. No dependency was added.
- Format and whitespace checks passed; source/dependency/reservation hygiene passed. Local history
  checking was not requested; the missing prior policy-baseline file is reported by the existing
  hygiene command. `AGENTS.md` was independently checked unchanged against Git.

The complete frontend suite is not green because of the glass visual timeout, and its total timing
does not meet the under-30-second project target. The aggregate command was not rerun after its
individual stages; no aggregate success is claimed. Backend/API/authentication/capability enforcement,
real login flows, remote concurrency and real persistence remain unimplemented integration work.

## Three-series burndown and consumer reuse (2026-11-13)

On `feature/ui-kit` based on `9c5c979`, the shared chart accepts optional estimated values alongside
ideal/actual observations. Both synthetic galleries show the third series, matching legend, source
table and inspection values. Existing two-series callers remain compatible. Partial label overrides
and a layout class support direct reuse; see the [consumer examples](../src/shared/ui/README.md#charts-and-progress).

- Linux, Bun 1.4.4, Node 26.13.0. Frozen install passed without dependency or lockfile changes.
- `bun run test:unit`: 41/41 across 14 files passed in 9.47 seconds. Chart coverage includes estimated
  scale, missing/invalid values, preserved actual gaps, zero, pointer/keyboard inspection, explicit
  null estimates, Persian numbers, partial labels, data replacement and existing states/retry.
- Lint, strict application/tooling types, production build, focused formatting, hygiene and
  `git diff --check` passed. Full formatting still fails in unchanged `src/app/App.tsx` and
  `src/shared/ui/navigation/Header.tsx`; the aggregate gate is not reported as passed.
- `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/ui-kit-extension.spec.ts
--grep 'chart, voting|three chart series' --output .local/evidence/burndown-estimated/passing`:
  8/8 selected cases passed in 1.1 minutes on installed Chrome with desktop and Pixel 7 projects.
  Both surfaces, light/dark themes, 320/768/1440px widths, inherited RTL/LTR, keyboard focus,
  native pointer inspection, distinct stroke patterns/colors, estimated legend contrast, source
  data, missing actuals, state/retry interactions, overflow and page errors were checked.
- Visually reviewed solid desktop light and 320px dark solid/glass chart captures. Evidence is
  ignored under `.local/evidence/burndown-estimated/`. Initial pointer probes were corrected to
  target the center of a point's visible stroke; zero-length SVG geometry prevents locator hover.
- Production main assets: JS 348.07 kB (101.05 kB gzip), CSS 62.69 kB (11.73 kB gzip).
  No packages or external assets were added. Policy, manifests and lockfile match HEAD.

These are synthetic UI checks. Backend estimate semantics, authenticated integration, other browser
engines and the unrelated browser suites were not tested. The full-project timing target is unproven.

## Full-height sidebar designs (2026-11-12)

On `feature/ui-kit` at `996a5fa`, all five sidebar designs now fill the preview workspace height
and attach to its starting edge, following the available `feature/sprint-board` reference.
The outer inset, shell rounding and floating shadow were removed; a logical end divider follows
LTR/RTL. Existing surfaces, menus, compact expansion and constrained-height scrolling remain.

- Bun 1.4.4 / Node 26.13.0 on Linux. `bun install --frozen-lockfile` passed without changes.
- `bun run format:check`, `bun run lint`, `bun run build` (including strict application/tooling
  types), `bun run check:hygiene` and `git diff --check` passed. Hygiene checked 198 candidate
  files and artifact exclusions; no history check was requested. The optional local policy
  baseline is absent; `AGENTS.md` independently matches HEAD.
- `bun run test:unit`: 38/38 tests across 14 files passed in 20.29 seconds.
- `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sidebar-preview.spec.ts
--output .local/evidence/full-height-sidebars/browser`: 14/14 passed in 54.7 seconds using
  installed Chrome with desktop and Pixel 7 projects. Covers five variants, both themes,
  320/393/768/1440px widths, Persian/RTL, keyboard menus, focus return, compact expansion,
  constrained heights, URL/history and profile dialogs.
- An ignored production-preview probe measured 24 layouts (five variants plus compact expansion
  at four viewport/theme/direction combinations) and the 390px mobile preview. Each sidebar
  reaches the workspace top/bottom and starting edge, has square corners, no outer shadow,
  a 1px logical end divider and no page overflow. Visually inspected desktop minimal/glass and
  mobile Persian context screenshots. Evidence: `.local/evidence/full-height-sidebars/`.
- Production sidebar chunk: JS 18.40 kB (5.90 kB gzip), CSS 18.51 kB (3.38 kB gzip). Main JS
  326.05 kB (94.91 kB gzip), CSS 42.84 kB (8.58 kB gzip). No dependency or asset changes.

These are isolated gallery checks. Unrelated browser suites, authenticated integration and
other browser engines were not run for this layout change.

Before publication, the branch was fast-forwarded to the existing remote header commit `e820faa`.
Production build (including types) and lint passed again. Full formatting now reports existing
issues in `src/app/App.tsx` and `src/shared/ui/navigation/Header.tsx`; both files are unchanged by
the sidebar patch. The sidebar's changed files pass focused formatting. On the combined tree,
main JS is 347.62 kB (100.87 kB gzip), CSS 62.55 kB (11.71 kB gzip); lazy sidebar JS is 6.22 kB
(2.15 kB gzip), CSS 6.23 kB (1.50 kB gzip). The header route eagerly shares navigation assets,
so these chunk boundaries differ from the preceding sidebar-only measurements.

## AGENTS.md audit of the sidebar changes (2026-11-02)

Reviewed the current day-mode/glass patch against `AGENTS.md` on `feature/ui-kit`, based on
`3777007`. This is a review of the current frontend changes; it does not certify the remaining
product, integration or release obligations. Removed the theme action button's misleading
`aria-pressed` state (its label describes the next action) and the unused preview `data-glass`
attribute, then formatted the affected component.

| Policy area                              | Audit result                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scope, architecture and types (§§1–5, 9) | Frontend-only changes; shared code has no reverse app/feature imports. Strict types and named exports are retained. URL theme values are validated; preview preference ownership and effect cleanup remain intact. No API/authentication behavior, credentials, raw HTML, type suppressions or production fallbacks were introduced.                                                                                      |
| Shared design and accessibility (§6)     | Reused kit controls, glass materials and semantic tokens. Static classes, wrapping header actions, Persian/RTL, logical layout, native menus/dialogs, keyboard interactions and reduced-motion support are retained. Long declarative components were reviewed without unrelated restructuring. Rendered contrast, glass appearance and responsive browser checks remain unverified because browser execution is blocked. |
| Toolchain and dependencies (§§3, 8)      | Bun 1.4.4 / Node 26.13.0 used. `bun install --frozen-lockfile` checked 255 installs without changes. Manifest, authoritative `bun.lock`, scripts and dependency records are unchanged. No competing lockfile or new package was introduced.                                                                                                                                                                               |
| Assets and build (§7)                    | No new raster/font/icon dependency or runtime CDN request. Original design references remain untracked and unshipped. Production output contains no local handoff artifacts. Lazy sidebar output is 18.41 kB JS (5.90 kB gzip) and 18.69 kB CSS (3.41 kB gzip); these are bundle measurements, not runtime performance claims.                                                                                            |
| Git, policy and handoff (§§11–13)        | `AGENTS.md` is byte-unchanged against HEAD, independently checked because the local bootstrap hash is absent. No staging, commit, push, PR submission, merge or deployment. `.local/` notes/probes, dependencies and build output remain ignored and untracked. History hygiene checked the one feature commit and 198 candidate files.                                                                                   |

Current checks:

- `bun run check`: formatting and zero-warning lint passed, then the unit gate failed with
  33 passing tests and five existing Git-tooling failures (`spawnSync git EPERM`, 10.21s).
  The aggregate correctly remained nonzero; no required tests or assertions were weakened.
- `bun run build`: strict app/tooling types and production build passed independently after
  the aggregate stopped. History/artifact/dependency hygiene and `git diff --check` passed.
- `bun run dev -- --host 127.0.0.1 --port 5173 --strictPort` and the full
  `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e` both failed to bind their server sockets
  (`EPERM: operation not permitted, listen`). Dev/HMR and browser E2E are blocked, not passed.
  The earlier Chrome launch restriction also prevents the server-free visual probe.

The full verification gate is not green. Approved Figma/product integration, agreed API/auth
contracts and authenticated integration flows remain prerequisites for production use; this
explicitly requested gallery remains an isolated design exploration with sample data.

## Sidebar glass-kit styling (2026-11-02)

The glass sidebar now reuses `glassPanelClass`, glass workspace/profile buttons and a glass
profile dialog. Its preview uses the same gradient/orb backdrop as `/ui-kit-glass`. The previous
80% opaque fill and 16px blur were replaced by the kit's 42%/48% translucent fills, 24px blur,
saturation, diagonal sheen, edge highlights and inset shadows. Day-mode changes remain intact.

- The production build (including strict app/tooling types), zero-warning lint, formatting and
  whitespace checks passed with Bun 1.4.4 and Node 26.13.0. The five existing sidebar/gallery
  component tests passed in 5.24s. No dependencies, lockfile or permanent tests were added.
- A local production-build probe was prepared at `.local/verify-sidebar-glass.mjs` to compare
  computed panel styling directly against the glass UI kit, exercise workspace/profile controls
  and check light/dark RTL layouts at 320/393/768px. It fulfills built assets through Playwright
  routing without a preview server. Chrome itself could not launch: its crash handler reported
  `setsockopt: Operation not permitted`, followed by `SIGTRAP`. No new screenshots or browser
  comparisons were produced, so the visual result remains unverified here.
- Final lazy sidebar output: JS 18.47 kB (5.91 kB gzip), CSS 18.69 kB (3.41 kB gzip).

## Sidebar day mode (2026-11-02)

The sidebar gallery now follows the saved UI-kit/system theme and exposes a **Light mode** /
**Dark mode** header button. The selection is retained in the preview URL across design changes,
reload and browser history. Existing light/dark tokens cover all five sidebar designs, menus,
profile dialogs and theme-specific shadows without overwriting the saved UI-kit preference.

- Formatting, zero-warning lint, strict app/tooling types, production build, repository hygiene
  with history checks and `git diff --check` passed using Bun 1.4.4 and Node 26.13.0.
- Unit/tooling run: 33 passed, 5 failed (14.88s). All application/component cases passed, including
  the updated theme validation, switching, URL preservation and document restoration checks.
  The five failures remain the existing `scripts/hygiene-git.test.ts` cases blocked by
  `spawnSync git EPERM` in this sandbox.
- Browser regressions now cover theme switching, reload/history, light profile dialogs and both
  palettes across all five designs with Persian/RTL at 320/393/768/1440px. The scoped command
  `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sidebar-preview.spec.ts`
  could not bind its preview server (`EPERM: operation not permitted, listen`). These browser
  checks and visual inspection remain unverified in this environment; earlier evidence below
  does not verify the new day-mode changes.
- The lazy sidebar bundle is 18.06 kB JS (5.78 kB gzip) and 19.25 kB CSS (3.51 kB gzip).
  No dependencies or lockfile changes were needed.

## UI-kit sidebar access and commit preparation (2026-11-02)

The `/ui-kit` header now includes a keyboard-accessible **Sidebar designs** link to
`/ui-kit-sidebars`. The default `/` redirect still opens `/ui-kit`. The sidebar gallery and
access link are prepared on `feature/ui-kit`, based on `develop` at `96dcbb6`.

- Formatting, zero-warning lint, strict app/tooling types, production build, repository hygiene
  with history checks and whitespace checks passed. Build used the installed Node 26.13.0 and
  Bun 1.4.4; the shell initially selected Node 22.23.2.
- The current unit run passed 33 of 38 tests across 13 passing files. Five Git tooling cases in
  `scripts/hygiene-git.test.ts` failed with `spawnSync git EPERM` in this sandbox, including
  after selecting the pinned Node runtime. No tests or required assertions were weakened.
- The current sidebar browser run could not start its preview server: socket binding failed
  with `EPERM: operation not permitted, listen`. Browser navigation, keyboard activation and
  responsive inspection of the new access link remain unverified here. The prior sidebar
  verification below is retained as earlier evidence, rather than a new passing run.
- Staging includes the sidebar source, tests, documentation and header access link. Original
  `Design-references/` inputs and ignored local evidence/handoffs remain outside the commit.

## Floating sidebar exploration (2026-11-02)

Environment: Linux x64, Bun 1.4.4, Node 26.13.0, installed Chrome 154.0.8037.97 and the pinned
Playwright 1.64.1. These are local design-gallery checks with synthetic context, not authenticated
product E2E. The five configurations are available at `/ui-kit-sidebars`.

- Frozen install, repository formatting, zero-warning lint, strict app/tooling types, production
  build and hygiene passed. `AGENTS.md`, package manifest and lockfile remain unchanged.
- All 38 unit/tooling tests passed (14 files; last complete run 11.76s). New regressions cover native
  modified-link behavior, compact toggle focus, URL option validation, replacing workspace/sprint
  data and restoring the temporary theme without changing the saved preference.
- The initial full browser run passed 26 of 28 cases in 3.0 minutes; two existing glass-gallery
  visual-evidence cases exceeded their 30-second timeout. A one-worker full rerun had the same
  26/28 outcome (4.4 minutes). Both failing cases also timed out on untouched base commit
  `96dcbb6`, built with the same provisioned dependencies in ignored `.local/baseline-sidebar-check/`.
  No assertion, timeout, required case or default browser configuration was weakened.
- Pinned Chromium provisioning failed with the provider's location-denied HTTP 403. Explicit
  installed-Chrome runs use `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`; they do not establish pinned
  Chromium, Firefox/WebKit or physical-device compatibility. The aggregate is not green, and
  the full-suite under-30-second target remains unmet.

The sidebar browser suite (`tests/e2e/sidebar-preview.spec.ts`) exercises five-design switching,
navigation persistence, keyboard menus, tooltips, compact expansion/focus, profile-dialog focus
return, disabled sign-out, workspace-context replacement, reload/history and Persian/RTL. Its
viewport sweep covers 320, 393, 768 and 1440px. Additional constrained-height cases verify that
navigation scrolls and account controls stay reachable in a 420px scene. The final scoped command
is `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sidebar-preview.spec.ts`.
The final rebuilt preview passed all 10 sidebar browser cases across desktop/mobile projects
in 45.2 seconds.

Browser screenshots were inspected for every variant at 1440px, expanded compact mode, and RTL at
320/393/768px. Long Persian navigation copy wraps without horizontal sidebar overflow. At the
standard scene height, context navigation exposes all groups without scrolling. Reduced-motion
inspection confirmed 0.00001s transitions. Computed text/background samples for the four expanded
variants ranged from a minimum 6.15:1 upward; these samples do not certify glass gradients or all
interaction states. Compact rail names/tooltips and visible keyboard focus are separately checked.
Routine captures and the visual probe remain ignored under `.local/evidence/sidebars/` and
`.local/sidebars-visual.mjs`.

Production output after the final sidebar adjustment: primary JS 325.69 kB (94.82 kB gzip), primary
CSS 42.63 kB (8.54 kB gzip), lazy preview JS 17.75 kB (5.67 kB gzip), lazy preview CSS 19.16 kB
(3.52 kB gzip). For comparison, the same-environment untouched base build produced JS 322.52 kB
(93.47 kB gzip) and CSS 42.49 kB (8.52 kB gzip). Preview code/styles are loaded only for its route;
these bundle measurements do not claim runtime performance improvements.

## UI-kit commit preparation (2026-10-30)

The verified source tree is now prepared on `feature/ui-kit`, preserving the existing upstream
commit `b3cdc62`. Its integration target is `develop`; `main` has a separate root history.
The standalone foundation is included as ordinary file changes, without merging unrelated
histories. All 175 reviewed source/config/test/doc files were copied back byte-for-byte from a
local snapshot before updating these branch references. Safety snapshots and stashes stay local.
`AGENTS.md` is unchanged from `origin/main`, rather than from this branch's older HEAD, which
did not contain it. The compliance timing below was measured on the prior preparation branch.

Current history verification uses `origin/develop` → `HEAD`; the pending staged commit is outside
commit-history evidence until the human creates it. Generated output, dependencies, local
handoffs and reports are excluded from the selected commit paths.

The full aggregate was rerun successfully on `feature/ui-kit` with explicit installed Edge and
required `origin/develop` → `HEAD` history: format, lint, 33 unit tests (1.05s), strict types/build,
20 browser cases (17.9s) and hygiene (175 candidates, three existing feature commits). The reviewed
index contains 162 changed paths, with no remaining unstaged or untracked source. No feature
commit or push was created during preparation. History for the pending commit requires verification
after the human creates it.

## Compliance safeguards (2026-10-30)

Latest local evidence supersedes the historical preparation entries below. Environment: Windows
x64, Node 26.13.0, Bun 1.4.4, Vite 8.3.5 and installed Edge 156.0.4314.50. All observations use
provisioned local dependencies and synthetic gallery data, with no backend services.

- `bun install --frozen-lockfile`: passed, 251 installs checked across 304 packages, no changes.
- Full `bun run check` with `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge`, `HYGIENE_BASE=main`,
  `HYGIENE_HEAD=HEAD`, `HYGIENE_REQUIRE_HISTORY=1`: passed unattended in **26.58 seconds**.
  This includes formatting, ESLint, 33 unit tests across 12 files (1.18s), strict types/build,
  20 browser cases with two workers (19.7s), and tree/artifact/dependency/history hygiene.
- Each browser case owns its context and evidence paths. Two workers reduce the measured
  sequential browser bottleneck without removing assertions, screenshots, viewports or projects.
  The first lifecycle run with one worker passed all 20 cases in 28.8s, 29.26s for the command.
- `scripts/playwright.ts` owns Vite preview inside Bun and closes it in `finally`. Success and
  deliberately failing runner invocations both exit and release port 4173. An occupied-port probe
  fails without reusing or closing the existing listener. Local probe: `.local/verify-preview-lifecycle.ts`.
  OS signal delivery/interruption was not independently exercised on Windows.
- New boundary regressions verify generic fallback, focus, repeated failure, successful retry,
  Persian RTL and no sensitive error text in the UI. Browser fault injection verifies the real
  production root wiring, focus, retry and absence of raw caught-error console output on both
  desktop and Pixel 7 emulation. This does not demonstrate a remote reporting service.
- Production output: HTML 0.55 kB (0.34 gzip), CSS **42.49 kB (8.52 gzip)** and JavaScript
  **322.52 kB (93.47 gzip)**. Before this change: CSS 42.41/8.50 and JavaScript 321.08/92.90.
  The boundary adds no dependency. No performance score is claimed.
- Workflow YAML parsed with Bun's built-in YAML parser; action release/commit pins and setup
  inputs were checked against official upstream sources. GitHub-hosted execution, pinned Chromium,
  remote branch rules, other OS/browser engines, screen readers and real product integration
  remain unverified. See [CI details](ci-requirements.md).
- History hygiene passed for 181 working-tree candidates and zero new commits (`main` equals
  `HEAD` on this uncommitted preparation branch). New source is not yet commit-history evidence.
  `AGENTS.md` still matches HEAD's Git blob; no policy amendment.

The current provisioned frontend aggregate is below 30 seconds in this measurement. The full
project target still needs backend and real integration suites; provisioning/network time is not
included. Earlier manually stopped preview runs are historical, not current gate evidence.

## UI-kit audit extension (2026-10-30)

The earlier full-screen workspace preview and its tests were removed from the implementation.
The UI-kit suites cover shared behavior and synthetic gallery interactions only. See the
[audit implementation record](product/ui-kit-audit.md#implementation-record-2026-10-30) for final
checks, browser evidence, bundle measurements and remaining verification limits.

Regression coverage includes nested popup dismissal and focus, viewport collisions, menu/select
keyboard entry, tab/panel relationships, date commits and drafts, positional/localized OTP input,
compound disabled states, file resets, persistent/paused toasts, progress semantics, chart gaps
and data replacement, voting, checklist edits and synthetic creation/detail examples. A geometry
check verifies published TypeScript sizes against CSS tokens at the 16px design root.

Browser cases run both galleries on desktop and Pixel 7 emulation with installed Edge. Theme/RTL
checks exercise 320, 393, 768 and 1440px widths. Representative PNGs are generated in `test-results/`.
The computed contrast probe covers enabled semantic button states and badges. It does not certify
every arbitrary consumer-provided backdrop. Native dialog layout/modality and collision behavior
are verified in the browser; jsdom only shims the absent dialog/ResizeObserver APIs.

## Historical Windows preparation (2026-10-30)

Environment: Windows x64, Node 26.13.0, npm 12.2.1, Bun 1.4.4, Vite 8.3.5 and installed Microsoft
Edge 156.0.4314.50. The foundation is from `main` and UI-kit sources from `feature/ui-kit` at
`b3cdc62`. The earlier Linux bootstrap results below describe the old shell and package versions.

| Check                                    | Current result                                                                                                                                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `./scripts/setup.ps1`                    | Passed with verified portable runtime downloads and frozen Bun installation; repeated setup reused the runtime files.                                                                                                                                                    |
| `bun install --frozen-lockfile`          | Passed; 251 installs checked across 304 resolved packages with no changes. This check reused the existing install.                                                                                                                                                       |
| Format / lint / strict types / build     | Passed. Vite builds explicitly under Bun; the Node pin matches the runtime.                                                                                                                                                                                              |
| `bun run test:unit`                      | 11 passed across five files, including the original kit component tests and Git hygiene regressions.                                                                                                                                                                     |
| `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge` E2E | Six passed in 5.0 seconds across desktop 1280x720 and Pixel 7 emulation 393x727. Both routes, theme toggles, select interaction, panel width, modal Escape/focus return, root redirect, unknown routes, horizontal overflow and application/console errors were checked. |
| `bun run check:hygiene`                  | Passed for dependency records, 67 reservations, candidate files, ignores and built artifacts.                                                                                                                                                                            |
| `bun audit --json`                       | Exit 0 and `{}` on 2026-10-30. No known registry advisories reported.                                                                                                                                                                                                    |
| `bun outdated`                           | TypeScript 7.0.2 is the sole newer direct release; 6.0.3 stays within the linter's required `<6.1` peer range.                                                                                                                                                           |
| Policy preservation                      | `AGENTS.md` has the same Git blob hash as `origin/main:AGENTS.md`; no policy amendments.                                                                                                                                                                                 |

The final full `bun run check` passed every stage with the explicit installed-Edge channel on
2026-10-30. Standalone checks and the complete orchestration both passed; the default pinned browser
remains subject to the provisioning limitation below.

Development and HMR passed in Edge: both routes rendered at 1440x1000 and 393x727, with eight local
light/dark screenshots. Desktop solid and mobile dark-glass captures were inspected. A temporary
heading change appeared through HMR without navigation or loss of a selected status, then the source
was restored byte-for-byte and the original heading reappeared. Routine captures stay ignored.

Review of all 39 original UI-kit source files after equivalent formatting found content changes only
in App route registration and the two files that move select width measurement out of render.
Other source changes are formatting required by the foundation's existing gate.

Production output: HTML 0.55 kB (0.34 kB gzip), CSS 33.03 kB (6.92 kB gzip), JavaScript 291.16 kB
(84.05 kB gzip), as reported by Vite. Both demo pages are included. These are measurements, not
performance scores. Production output excludes reservation markers and local toolchains/notes.

Pinned Chromium provisioning returned location-denied HTTP 403 from its download provider. The
explicit installed-Edge run passed; default pinned Chromium remains unverified. FFmpeg 1013 and
Winldd 1007 provisioned successfully. Browser failure screenshots/video/traces were captured during
an initial assertion capitalization mismatch, then the assertion was corrected and all cases passed.
The kit's English/LTR demos do not prove Persian/RTL product acceptance, integrated authentication,
backend compatibility, Firefox/WebKit, macOS or physical-device behavior.

## Running checks

Install Bun 1.4.4 and Node 26.13.0 (see the README for portable Windows setup), then run
`bun install --frozen-lockfile`. Provision the browser with
`bun run test:e2e:install`. The wrapper stores browser/video binaries in ignored `.local/browsers/`
unless `PLAYWRIGHT_BROWSERS_PATH` explicitly overrides it. Playwright's supported Linux distributions
also require browser system libraries; provision those through the documented
[Playwright system setup](https://playwright.dev/docs/browsers#install-system-dependencies) on a
supported machine/image. This scaffold does not silently install OS packages or change servers.

`bun run check` runs format → lint → unit/tooling tests → build (which owns strict type checking) →
browser E2E → hygiene, stopping on the first failure. The production build owns its type check.
Run `bun run check:hygiene` separately if an earlier aggregate stage fails. Standalone
`bun run test:e2e` requires a current `dist/` for the product browser suites.
The Bun wrapper serves production preview on 127.0.0.1:4173 and a temporary build with the internal
UI kit galleries enabled on 127.0.0.1:4174. It rejects occupied ports, closes both servers, and
removes the temporary gallery build when Playwright finishes. SIGINT and SIGTERM abort the runner
before cleanup. Use `bun run test:e2e` to start both servers with the test suite.

Individual commands are listed in the root README. Initial browser/package provisioning and an
advisory check need network access. After provisioning, the shell and its tests use local services
only. Git safeguard tests require Git on PATH, use synthetic identities/history in disposable temp
repositories, and never touch the workspace index, branches or identity. Some restricted execution
sandboxes prevent Node child-process inspection; run checks with normal local process permissions.

## Historical bootstrap test scope

- One component test verifies the Persian readiness heading and explanation inside a semantic main
  landmark with React Testing Library and jsdom. Setup registers actual matchers and cleanup.
- Six tooling tests cover required history refs, absent repositories, unborn HEAD, filenames with
  newlines, add-then-delete handoffs, candidate-tree leftovers and correct nested frontend ownership.
- One production browser behavior runs in two Chromium projects: desktop (1280×720) and Pixel 7
  emulation (393×727). It verifies successful page load, Persian/RTL metadata, semantic heading,
  generated Tailwind styling, no horizontal overflow and no page/console errors.

Failure screenshots, retained videos, traces and HTML reports go to ignored `test-results/` and
`playwright-report/`. These artifacts are diagnostic evidence; they do not establish full visual or
accessibility compliance. There is no interactive product UI to exercise for keyboard/drag/focus.
Mobile emulation is not a physical Android device test. Firefox/WebKit and Windows/macOS have not
been validated by this Linux session.

The pinned Chromium download and its headless-shell alternative returned provider HTTP 403 with a
location-denied response. The execution OS is also outside Playwright's officially supported list.
An optional explicit installed-Chrome check uses `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`; it does not
silently replace the default pinned browser. Provision the video helper using
`bun scripts/playwright.ts install ffmpeg` if testing installed Chrome without downloaded Chromium.
For example, POSIX shells can run `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e`; PowerShell can
set `$env:PLAYWRIGHT_CHROMIUM_CHANNEL='chrome'` before the same command and remove it afterward with
`Remove-Item Env:PLAYWRIGHT_CHROMIUM_CHANNEL`. The default CI gate still requires its provisioned
pinned browser unless a separate browser choice is deliberately documented.

## Session evidence (2026-10-17)

Environment: Linux x64, Bun 1.4.3, Node 22.23.2. Actual final results:

| Check                                  | Result                                                                                                                                                                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clean `bun install --frozen-lockfile`  | Passed after removing only task-generated dependencies; 255 packages installed from provisioned cache. Manifest and lock bytes unchanged.                                                                                           |
| `bun run format:check`, `bun run lint` | Passed. Supplied policy remained excluded from formatting.                                                                                                                                                                          |
| `bun run typecheck`, `bun run build`   | Passed strict app/tooling checking and Vite production build under Bun.                                                                                                                                                             |
| `bun run test:unit`                    | Seven tests passed across two files; final observed duration 1.47 seconds.                                                                                                                                                          |
| Development + HMR                      | Passed in installed Chrome 154.0.8037.97; heading updated without a document reload, then source restored byte-for-byte. No page errors. Desktop/mobile screenshots were inspected locally.                                         |
| Default `bun run check`                | Failed at E2E because pinned Chromium is unavailable; earlier stages passed. Both full Chromium and headless-only downloads returned location-denied HTTP 403.                                                                      |
| Explicit installed-Chrome aggregate    | `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run check` passed every stage. Both desktop/mobile browser tests passed in 4.4 seconds, including RTL, generated styles, overflow and console/page errors.                                  |
| `bun run check:hygiene`                | Passed: 111 candidate files, 67 reserved leaves, 64 zero-byte markers, exact dependency register and clean build artifact names. Actual Git candidate/ignore checks also pass after repository setup; no commit history exists yet. |
| Disposable Git candidate inspection    | Actual Git ignore/candidate rules checked using temporary metadata: all 64 markers plus safe env/lock/policy included, local/generated files excluded. No staging or workspace initialization.                                      |
| `bun audit --json`                     | Exit 0, `{}`: no known registry advisories reported on this date.                                                                                                                                                                   |
| Policy preservation                    | Root `AGENTS.md` equals supplied source bytes and local SHA-256 baseline.                                                                                                                                                           |

The final production output was HTML 0.57 kB, CSS 5.51 kB (1.86 kB gzip), JS 220.04 kB (68.99 kB
gzip), as reported by Vite. Build output contains only the HTML and its generated CSS/JS, without
markers or local notes. These are baseline measurements, not performance improvements or rubric
scores. No production source maps, external assets or service dependencies are configured.

The installed-Chrome result is real browser evidence, but does not establish compatibility with the
blocked pinned Chromium 156 build. Its default gate is still pending browser provisioning on a
supported machine/location. The official FFmpeg 1013 helper was downloaded successfully and copied
into the ignored workspace-local browser cache. Failure-video, screenshot and trace capture were
also exercised during the initial browser test failure. That test exposed an implicit favicon 404;
an empty icon data URL now prevents that request without adding a branded asset or weakening checks.

## Hygiene and preservation

Repository setup follow-up: the existing empty clone metadata was moved to the frontend root,
retaining `main` and its GitHub origin. `git status` now works here. No files were staged, committed
or pushed. Hygiene passed against the real repository, including marker visibility and ignore rules.

`check:hygiene` checks the manifest/lockfile, exact direct-package register, competing lockfiles,
all 67 reserved leaves and correct zero-byte marker lifecycle. In Git it lists tracked and untracked
candidate files without staging, verifies ignore rules and confirms markers are candidate files.
Before Git exists it reports filesystem checks separately; it cannot claim index/history evidence.
Filename checks reject known local/generated/credential patterns, but cannot detect every secret.

An initial policy SHA-256 baseline is stored only in `.local/bootstrap/agents.sha256`. This session
checks the policy against it. Fresh checkouts have no local baseline and explicitly report that
session-specific comparison as unavailable; do not commit a mutable permanent policy checksum.
Build removes copied markers from `dist/`, then hygiene checks for markers, local notes and symlinks.
When no build exists, hygiene explicitly reports artifact inspection as pending.

History is an additional required integration check once a host exists. Supply explicit fetched base
and head refs with `--require-history`; absent refs/history must fail CI. See
[CI requirements](ci-requirements.md). Working-tree checks alone cannot prove history cleanliness.

## Later feature evidence

The scaffold is backend-independent. Approved Figma, a real authentication/API contract and isolated
authorized test services are needed for at least three complete login → action → result product E2E
flows. Add behavior/failure coverage for permissions, malformed input, async races, cache reset and
optimistic rollback as those behaviors are implemented. Do not invent backend coverage quotas or
count these smoke tests as real integration. Full-project under-30-second evidence is still pending;
the unit timing alone is insufficient. Client reporting/error capture also awaits an agreed service.

## Sprint date pickers and Solar Hijri calendar (2026-11-16)

Branch: `feature/ui-kit`, based on `e52a4e0`. Linux, Bun 1.4.4, Node 26.13.0 and installed
Chrome through the existing `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` override. These are local UI kit
gallery checks with fixed synthetic sprint dates, not authenticated product/API integration.

- `bun install --frozen-lockfile` passed without manifest or lockfile changes.
- `bun run test:unit`: **54/54 passed**, 15 files, 21.56 seconds. Date-picker regressions cover
  exact inclusive 14-day counts across Gregorian months, disabled dates, all supported keyboard
  boundaries, changed-sprint drafts, invalid/reversed bounds, one-day ranges, Esfand leap years,
  Nowruz, 31-to-30-day Persian navigation, Gregorian Persian-language compatibility and popup
  forwarding/focus restoration.
- The 13 date-picker cases also passed separately under `TZ=Asia/Tehran` and
  `TZ=America/New_York`. Persian month calculations include the New York spring DST transition.
- `bun run lint` and strict app/tooling `bun run typecheck` passed. `bun run build` passed;
  main JS is 352.07 kB (102.15 kB gzip), main CSS 63.09 kB (11.80 kB gzip), compared with the
  prior recorded branch assets of 348.07/101.05 kB JS and 62.69/11.73 kB CSS.
- Final targeted browser run: **12/12 passed in 1.7 minutes**, desktop Chrome and Pixel 7
  emulation. Eight new cases cover both surfaces and themes; four existing nested-overlay cases
  retain keyboard entry, Escape, focus return and viewport collision coverage. New assertions
  cover exact enabled-day counts, Persian RTL arrows across Nowruz, real disabled controls,
  draft/apply/clear, localized portal language, focus restoration and 320/768/1440px overflow.
  Glass checks verify 24px blur, saturation, strong surface opacity (76%/80%), sheen/shadow and
  at least 4.5:1 computed selected-day/action text contrast. Popup bounds/focus are also checked
  explicitly at 320px. Default timeouts/assertions were retained.
- Visually reviewed light/dark glass examples, desktop Persian popup and mobile/320px Persian
  popup screenshots. Routine images remain ignored under `test-results/date-picker-*/`.
- Changed-file formatting, whitespace and dependency/artifact hygiene passed. Full
  `bun run format:check` still fails on two unchanged baseline files: `src/app/App.tsx` and
  `src/shared/ui/navigation/Header.tsx`. Both match HEAD; no unrelated formatting was performed.
  Aggregate/full-browser-suite success is not claimed. Other engines, physical devices and
  screen-reader output remain unverified.

Reproduce the targeted browser checks after building:

```sh
PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/date-picker.spec.ts tests/e2e/ui-kit-extension.spec.ts --grep 'sprint limits|nested overlays'
```

The existing Persian-format Gregorian popup assertion now expects the explicit `fa-IR` locale
on its portal. Production consumers supply their sprint bounds and agreed date-only API mapping;
the UI kit does not infer sprint duration or change backend contracts. See
[ADR 0004](decisions/0004-date-picker-calendars.md) and the
[component contract](../src/shared/ui/README.md).

## 2026-11-14 — API-backed home and directories

Scope: the six supplied KarBoard reference panels, shared authenticated shell, home integration,
create workspace/board persistence and a minimal live board landing route. Normal routes do not
import fixtures. Tests use synthetic data under `tests/fixtures/catalog.ts`; no live production
records or credentials were used.

Environment: Linux, Bun 1.4.4, Node 26.13.0, Google Chrome 154.0.8037.97 via the existing
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` option. Pinned Chromium 156 download failed with regional CDN
403; installed Chrome is a documented fallback, not pinned-Chromium evidence. Existing local FFmpeg
was reused for failure video capture. Windows/macOS and live backend integration remain unverified.

| Check                                                 | Actual result                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun install --frozen-lockfile`                       | Passed; 262 installs / 310 packages, no changes after the intentional two-package update.                                                                                                                                                                                                                                                                        |
| `bun run typecheck`                                   | Passed through the final production build, covering app and tooling projects.                                                                                                                                                                                                                                                                                    |
| `bun run test:unit`                                   | 93 tests in 30 files passed. Runs measured 19.91s in isolation and 42.95s alongside browser work. Two subsequently added session identity/rotation tests were typechecked, but their execution was deferred at the user's request.                                                                                                                               |
| `bun run build`                                       | Passed after final source changes; Vite 1.37s, with the existing >500kB chunk warning still visible.                                                                                                                                                                                                                                                             |
| `bun run check:hygiene`                               | Passed before final documentation additions; no local paths, credentials or competing lockfile in the candidate files.                                                                                                                                                                                                                                           |
| `bun run format:check`                                | Failed on baseline files and two then-unformatted edited docs. Edited/new files were subsequently formatted. Unrelated baseline formatting remains (16 files); no mass-format or exclusion was applied.                                                                                                                                                          |
| `bun run lint`                                        | Failed on eight existing signup/reset ref/effect violations, plus a temporary unused test parameter which was corrected. Baseline violations were left intact.                                                                                                                                                                                                   |
| `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e` | Initial full run: 38 passed / 16 failed in 5.8m. Twelve new-flow failures came from an ambiguous password selector, corrected afterward; four existing mobile gallery cases timed out at the existing 30s limit.                                                                                                                                                 |
| Targeted mocked directory/login E2E rerun             | 7 passed / 5 failed in 1.6m. Workspace creation, starring and partial metrics passed; remaining failures were locator ambiguity, early mobile navigation selection and differing existing Persian dialog copy. Those test selectors/readiness checks were corrected, but the final rerun and three new edge-case scenarios were explicitly deferred by the user. |
| `bun run check`                                       | Not completed: the user requested stopping remaining checks and pushing. Format/lint baseline failures prevent a clean aggregate gate. No check was weakened or skipped inside the scripts.                                                                                                                                                                      |
| `bun audit --json`                                    | Reported the existing moderate tooling minimatch advisory; see the dependency record. No unrelated upgrade/override.                                                                                                                                                                                                                                             |

Focused regressions cover DTO mapping (workspace versus workspace_id and ID-less dashboard groups),
malformed statistics, create limits/defaults and unsupported fields, search cancellation/races,
mutation invalidation, denied writes, local favorite/account isolation, auth response validation,
coordinated refresh, session expiry versus permission denial and logout clearing. Browser coverage
is explicitly mocked: login → workspace creation; login → board creation and actual destination;
My Boards → star/unstar → starred results/empty; history/query filters, keyboard dialogs,
English/Persian RTL, themes and 390/768/1440px layouts. Added edge cases cover the no-workspace path,
forbidden/expired states, unavailable saved IDs and 404 resources; final execution remains pending.

Separate visual inspection captured all six target states plus home in dark mode at 1440px,
workspace light/RTL at 1440px and light/RTL at 390/768px. Actual browser output was inspected for navy
surfaces, purple accents, grouped rows/cards, summary/activity hierarchy, modal layout and mobile
stacking; the visual script reported no page errors or document overflow at the inspected widths.
Routine screenshots remain ignored in `.local/evidence/`; they are synthetic review evidence, not
live integration proof. A mixed-direction progress fraction found during inspection was isolated
with `bdi`. The full suite under-30-second objective is not met or redefined as unit-only timing.

Bundle measurement against an archived source-only build of base `043909f`, using the same toolchain:
base main JS 558.60kB / 164.78kB gzip; current main JS 647.58kB / 190.80kB gzip. The lazy directory
chunk adds 78.43kB / 23.23kB gzip plus 3.13kB CSS / 0.93kB gzip. Main CSS is 84.25kB / 15.24kB gzip
versus base 85.35kB / 15.46kB. The main chunk already exceeded Vite's warning threshold before this
feature; this work adds query/validation runtime and does not claim a performance improvement.

Before merge: rerun final changed tests and the full required gates, address the existing baseline
lint/format failures through the agreed review process, and obtain authorized live API evidence.
The user's request to push does not turn failed, deferred or mocked checks into passed integration.

## Sprint board coupling and visual review — 2026-11-12

The sprint-only card and its stylesheet now belong to the board feature; task-detail styling belongs
to the task feature. Shared columns/panels/selects expose named styling slots, and task/search/
navigation/drag focus uses registered native refs. Display filtering and mobile navigation are
extracted from the page. The local reducer, fixtures, completion flags and explicit ordering remain
the data boundary. No API, package, lockfile or policy change was made.

New browser coverage exercises initial-body search shortcuts, focus after closing details and moving
a card between lists, visible overview text containment with navigation/details open at 768 px,
single-line assignee initials, and full priority labels in a 320 px dossier. The overview test measures
visible text ranges and excludes intentional screen-reader-only labels. Existing assertions and
30-second browser timeouts are retained.

Verification on Linux, Bun 1.4.4 / Node 26.13.0, installed Chrome:

- Production build and both strict TypeScript projects passed; ESLint passed with zero warnings.
  Formatting, source/artifact/dependency hygiene and staged/unstaged whitespace checks passed.
- Unit/tooling suite: **51/51**, 19 files, **15.80 seconds**. This is not full-project timing evidence.
- Final focused browser run: **22/22 in 2.9 minutes**, one worker, both desktop and Pixel 7 projects.
  It covers both palettes, search/focus, tablet overview, glass surfaces/status labels/avatars/dossier
  priority, empty-list drops, keyboard/touch movement, RTL metrics, metadata edits and expansion.
  Command:
  `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-focus.spec.ts tests/e2e/sprint-materials.spec.ts tests/e2e/sprint-layout.spec.ts tests/e2e/sprint-board.spec.ts tests/e2e/sprint-refinement.spec.ts --grep 'search and task focus|details and lists|tablet overview|both palettes|both themes retain|keyboard handles|touch handles|cards drop|task title|task details expand' --workers 1 --output .local/evidence/sprint-coupling/verified`
- Broader two-worker assessment before the final adjustments: **72/78 in 7.5 minutes**. Two failures
  came from the new overview test's ambiguous unnamed complementary-role selector; naming the task
  panel corrected it and the final focused run passes both projects. Four failures were screenshot
  timeouts: both glass-gallery visual cases and two mobile board visual/metric cases. The board cases
  pass in the final one-worker run. A separately built, isolated copy of the initial source reproduces
  the mobile glass-gallery timeout with the original 30-second limit: desktop passed in 24.5 seconds,
  mobile timed out, **1 passed / 1 failed in 1.0 minute**. Concurrent screenshot timing remains
  unresolved; the broader run is not a full-suite pass. No retry, timeout or required gate was relaxed.
- A production-browser matrix checked **16 combinations**: light/dark, English/Persian and
  **320/393/768/1440 px**, with reduced motion. It checks page/panel overflow, overview text bounds,
  topbar overlap, status alignment, avatar initials, desktop column minimums, dossier/create views,
  and collapsed/drawer navigation. No page errors were observed. Screenshots were visually reviewed
  for desktop/tablet/mobile boards, task details, expanded dossiers, creation and navigation.
- Visual fixes include tablet overview wrapping, one-line assignee initials, narrow priority-label
  wrapping and numeric ratio isolation in RTL. The status-selector alignment remains unchanged.
  The initial-body Ctrl/Cmd+K shortcut now works and respects active dialogs and drag operations.
- Static import analysis: **91 non-test source modules, 366 local module edges**, no detected import
  cycles and no shared-to-feature/app imports. Import checks do not detect CSS/DOM/runtime coupling.

Final production output: board JS **155.66 kB / 51.00 gzip**, board CSS **32.83 kB / 5.78 gzip**;
main JS **370.41 kB / 107.41 gzip**, main CSS **77.29 kB / 14.05 gzip**. The initial-source baseline
was board JS 152.55 / 49.55 gzip, CSS 37.62 / 6.32 gzip; main JS 370.91 / 107.46 gzip, CSS 71.80 /
13.30 gzip. Style ownership shifts CSS between chunks; these measurements do not establish a
performance-score improvement.

Ignored evidence: `.local/evidence/sprint-coupling/`, including initial screenshots/source snapshot,
final visual measurements, browser reports/traces, focused-run log and isolated baseline. The
original 42 staged paths/index contents were preserved throughout verification and then committed
separately as `e46a582` when publication was authorized. Coupling changes belong to the subsequent
feature commit. Publication targets `feature/sprint-board` only. Other browser engines, physical
devices, actual login/backend capabilities and hosted
CI/history gates were not verified. These fixture flows establish frontend prototype behavior only.

## Sprint Board API integration — 2026-11-12

Environment: Linux, Bun 1.4.4, Node 26.13.0, installed Chrome through the repository's documented
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` option. The checkout has FFmpeg but lacks Playwright's pinned
Chromium headless shell; an initial default-browser run could not launch. No browser flags, retries,
timeouts, strictness or assertions were weakened. Browser fixtures use `page.route()`, not a new
network library. These are mocked frontend tests, not proof of server permissions or real login flows.

Final static/unit verification:

| Check                           | Result                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `bun install --frozen-lockfile` | Passed; pinned graph reproduced without changes                                                                     |
| `bun run format:check`          | Passed; README and AGENTS.md unchanged                                                                              |
| `bun run lint`                  | Passed with zero warnings                                                                                           |
| `bun run typecheck`             | Passed for app and tooling; also included by final build                                                            |
| `bun run test:unit`             | Final isolated run: **90/90**, 22 files, **19.07 s**                                                                |
| `bun run build`                 | Passed; Vite explicitly under Bun                                                                                   |
| `bun run check:hygiene`         | Passed; populated reservation markers removed; ignored local evidence/handoffs excluded                             |
| `git diff --check`              | Passed; nothing staged or committed                                                                                 |
| `bun audit`                     | Failed: one preexisting moderate minimatch advisory via ESLint/typescript-eslint; no broad upgrade/override applied |

A concurrent lint/format/unit attempt timed out in the existing App gallery render test (89/90).
The same final source passed all 90 when the unit command ran alone, with the unchanged 5-second
per-test timeout. This resource-sensitive failure is recorded rather than hidden by a gate change.
The 19.07-second unit result does not establish the full-suite under-30-second project target;
including browser tests, that target is not met.

Browser runs and limits:

- `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run check`: checkpoint aggregate **98/104 passed**, six
  30-second visual/drag timeouts, **10.5 minutes**. This was before the final workspace/read-error
  hardening. Static gates passed; the aggregate stopped at failed E2E, so hygiene was then run
  independently. This is not a passing aggregate check.
- A subsequent final-feature rerun with one worker: **40/42 passed**, **6.3 minutes**. All API cases,
  demo creation/details/checklist/comments, keyboard/touch movement, list ordering, focus and deadline
  editing passed. Remaining failures were mobile sprint-metrics multi-viewport screenshots and the
  mobile glass-gallery visual case. Assertions/timeouts were unchanged. Routine failed artifacts were
  preserved under ignored `.local/evidence/sprint-api-final42/` before the next run.
- To compare the failures, built the unchanged `0917a30` source in an ignored isolated archive using
  the same installed toolchain/dependencies. Mobile metrics and solid-gallery checks passed; the
  mobile glass-gallery screenshot timeout reproduced: **2/3 passed**, **1.5 minutes**. This establishes
  the gallery timeout on baseline; the metrics case was close to the time budget and remained under
  investigation. No baseline source or production branch was changed.
- Final delivery browser run after restoring compact card-date presentation is recorded below.

The new mocked API cases cover all nine consumers, real integer-derived keys, raw due timestamps,
server status, actual assignee names, workspace names, empty boards/lists, Persian RTL, search,
category/point parameters, selected-task retention, failed list drafts, create/name/position/delete
operations with explicit cascade confirmation, authentication/permission/not-found/server errors,
unsupported task actions and failed-filter cache labels without losing an open list draft.

Visual inspection of the final production output used 1440 px English light/dark, 393 px Persian
dark, 320 px Persian light and 768 px Persian dark, each with selected details. All five combinations
had no page runtime errors or document overflow. Inspected desktop dark and 320 px Persian light
screenshots, including both category and story-point controls and the complete LTR timestamp field.
Board-local scrolling remains intentional. These checks are not an accessibility audit, performance
score, other-engine certification or physical-device validation. Existing focus/keyboard/RTL behavior
is covered by the browser cases above.

Live versus mocked verification:

- Live OpenAPI parsed equal to supplied YAML (59 operations), checked 2026-11-12.
- Unauthenticated live GET `/api/boards/` and GET `/api/boards/1/lists/`: **401**, as documented.
- Started `bun run dev --port 5179` explicitly under Bun and verified same-origin `/api/boards/`
  forwarding: **401**. The development proxy and startup were checked; browser HMR was not re-tested.
- No authorized session or isolated backend was supplied. Authenticated reads, cookie/CSRF behavior,
  persistent list writes and real login → action → result flows remain **not live-verified / blocked**.
  No destructive production testing, fabricated success or automatic fixture fallback occurred.

Production size measurements (Vite gzip estimates; same Linux/toolchain, baseline built from 0917a30):

| Entry                        | Baseline raw / gzip kB | Final raw / gzip kB |
| ---------------------------- | ---------------------- | ------------------- |
| Main JavaScript              | 370.41 / 107.41        | 485.39 / 141.29     |
| Lazy Sprint Board JavaScript | 155.66 / 51.00         | 187.93 / 61.34      |
| Main CSS                     | 77.29 / 14.05          | 77.40 / 14.08       |
| Sprint Board CSS             | 32.83 / 5.78           | 32.83 / 5.78        |

The integration adds measured bundle cost; no performance gain is claimed. No images/fonts were
added. Query and Zod are the only new direct packages. Routine logs, baseline archive, screenshots,
video and local PR draft remain ignored under `.local/` or standard Playwright artifact directories.

Final delivery browser result:

```text
PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- \
  tests/e2e/sprint-api.spec.ts tests/e2e/sprint-board.spec.ts \
  tests/e2e/sprint-refinement.spec.ts \
  --grep 'mocked|local prototype|docked details|both palettes|both themes retain|task title, assignee' \
  --workers=1 --output=.local/evidence/sprint-api-final
```

**29/30 passed in 3.1 minutes** on the final production build. All **20/20 mocked API cases** passed
across desktop and mobile, as did demo creation/details/comments/checklists, light/dark/RTL layouts,
selected/hover states and the timestamp-compatible metadata edits. The remaining failure is the
mobile `both themes retain every sprint metric and controls fit all target widths in RTL` case:
its ten navigations and screenshots exceed the unchanged 30-second case budget. It passed on the
isolated baseline close to that budget; therefore its regression status is **unresolved**, not labelled
as a proved baseline failure. Desktop passes. No functional assertion was removed or weakened.
The full aggregate remains failed and should block release until browser stability is resolved.

The final source also passed 90/90 unit tests in the isolated 19.07-second run, final zero-warning
lint, final format check and the typechecking production build. The endpoint matrix was checked
against parsed YAML: **59 expected, 59 documented, zero missing or extra method/path pairs**.
Final logs: ignored `.local/sprint-api-browser-delivery.log`, `.local/sprint-api-unit-final-isolated.log`,
`.local/sprint-api-build-final.log`, `.local/sprint-api-lint-final.log`, `.local/sprint-api-visual-final.log`.

## Sprint Board stability, bundle and failure-path follow-up — 2026-11-12

This entry reports new measurements from `feature/sprint-board` at `0917a30` plus the preserved,
unstaged API integration. Earlier results above are historical. Environment: Linux x64, Bun 1.4.4,
Node 26.13.0, Vite 8.3.5, Playwright 1.64.1, installed Chrome 154.0.8037.97; Desktop Chrome and
Pixel 7 emulation. Pinned Playwright Chromium remains unavailable locally. Resource-heavy build,
unit and browser suites ran sequentially. No real authenticated backend writes were attempted.

### Browser timing diagnosis

Before edits, the mobile metrics case passed in **28.0 s** (29.1 s runner). Its trace records
**15.54 s** in four screenshots (3.23, 5.70, 3.04, 3.56 s), about **1.2 s** in ten navigations,
and about **3.9 s** in teardown. Assertions/details readiness also contribute; no long network/font
wait was observed. The previously reported metrics timeout itself did not reproduce in this isolated
run, but the near-budget behavior did. The unchanged-source mobile glass-gallery case **failed**
the 30-second budget: its first three screenshots consumed **6.58, 7.52 and 6.89 s** before a later
RTL-tab click timed out. The timeout location was a symptom of the accumulated scenario cost.

A same-page, alternating capture probe at 1440×900 with the Pixel 7's 2.625 DPR measured device-scale
screenshots at **3.27 / 2.90 s**, versus CSS-scale at **0.43 / 0.42 s**. The original image was
3780×2363; CSS capture is 1440×900, preserving the complete viewport and all design effects.
CDP recorded **zero layouts** and negligible script time during capture; repeat device capture had
about 0.011 s of main-thread task time. Navigation took 123 ms; fonts were already loaded, with no
font resource requests. Evidence points to the screenshot capture/raster/encoding pipeline rather
than application JS, navigation or font loading. The exact split among compositor/rasterization,
image encoding and transfer was not instrumented; no GPU/OS/environment defect is claimed.

Only the expensive metrics/gallery evidence captures now use `scale: 'css'`. Device emulation/DPR,
all themes/viewports/interactions/assertions and full-page mobile coverage remain. Effects and
animations are unchanged. Named metrics steps identify the theme/width in a failed report. That
capture-only comparison kept the original case structure, timeouts, retries and assertions. On the **same pre-optimization
production build**, mobile metrics passed in **14.2 s**, gallery in **16.7 s**, 2/2 in 32.7 s.
Representative Persian light mobile and dark desktop screenshots were visually inspected: glass,
complete metrics, task details, source-offset timestamp, RTL ratios and local column scrolling remain.

Reproduction/comparison commands (all with `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`):

```text
bun run test:e2e -- tests/e2e/sprint-refinement.spec.ts \
  --grep 'both themes retain' --project=chromium-mobile --workers=1 --trace=on \
  --output=.local/evidence/sprint-improvements/before-metrics
bun run test:e2e -- tests/e2e/ui-kit-extension.spec.ts \
  --grep '/ui-kit-glass theme' --project=chromium-mobile --workers=1 --trace=on \
  --output=.local/evidence/sprint-improvements/before-gallery
bun run test:e2e -- tests/e2e/sprint-refinement.spec.ts tests/e2e/ui-kit-extension.spec.ts \
  --grep 'both themes retain|/ui-kit-glass theme' --project=chromium-mobile \
  --workers=1 --trace=on --output=.local/evidence/sprint-improvements/css-capture
```

### Bundle measurements

Both builds used the existing pinned tooling. Before means this session's original API integration,
not the older fixture-only commit. No validation, forms, QueryClient or effects were removed.
Schemas now use the existing package's `zod/mini` export; explicit mode boundaries load API adapters
and fixtures independently. No manual chunk configuration was added.

| JavaScript chunk              | Before raw / Vite gzip kB | After raw / Vite gzip kB |
| ----------------------------- | ------------------------- | ------------------------ |
| Main                          | 485.39 / 141.29           | 415.21 / 121.40          |
| Shared JSX runtime            | included in main          | 8.78 / 3.33              |
| Sprint Board route            | 187.93 / 61.34            | 1.18 / 0.61              |
| Shared Sprint Board view      | included in route         | 160.86 / 52.72           |
| API composition and schemas   | included in route         | 20.61 / 7.32             |
| Demo composition and fixtures | included in route         | 6.34 / 2.52              |
| Sidebar preview               | 6.23 / 2.16               | 6.27 / 2.18              |

Main CSS remains **77.40 / 14.08 kB**; board CSS **32.83 / 5.78 kB**.
The main chunk alone is not the route cost. A production browser resource probe with a new context
per route recorded these complete requested-script totals (decimal kB):

| Route                              | Before raw / gzip kB | After raw / gzip kB | Raw reduction    |
| ---------------------------------- | -------------------- | ------------------- | ---------------- |
| `/ui-kit`                          | 485.40 / 140.05      | 424.00 / 123.57     | 61.40 kB (12.6%) |
| `/sprint-board?mode=demo&task=101` | 673.34 / 200.87      | 592.40 / 179.00     | 80.94 kB (12.0%) |
| `/sprint-board?board=42`           | 673.34 / 200.87      | 606.67 / 183.77     | 66.67 kB (9.9%)  |

Totals include shared runtime, route facade and every imported script actually requested by the
browser, not just the named entry. Gzip totals use Node zlib's default compression for each requested
file; they are compressed equivalents, not measured network bytes (preview serves uncompressed JS).
Vite ran under Bun and its gzip estimates differ slightly; do not compare those two gzip algorithms.
Demo did not request the API chunk; API did not request the demo chunk; UI-kit requested neither.
These are byte reductions, not a measured loading-speed or performance-score claim. No API schema
was pulled into UI-kit; the avoidable shared-entry cost came from full Zod imports in task date forms.

### Failure-path and UX regressions

The unit suite adds five query regressions: delayed out-of-order search even when Fetch completes
after abort; board/account switch isolation; late mutation completion after account change; canonical
server positions differing from both the request and immediate response; confirmed write followed by
failed refetch while retaining cached card subsets. One component regression covers clearing a date
error by restoring its already-saved offset timestamp without a redundant write. Existing schema,
priority, timestamp, form-draft, transport and demo regressions remain.

Five new mocked browser scenarios run in both projects: delayed search with previous rows visible;
permission revocation after successful load; remote deletion of selected task; confirmed mutation
with failed refresh/retry without replaying POST; unsupported API pointer/keyboard/menu/drag writes.
Existing 400 create failure and failed-search tests already cover useful list drafts and were retained.
No network mocking library was added; browser mocks use `page.route()`. They do not prove backend
permissions, cookie/CSRF behavior or authenticated integration.

The API subtree now resets transient state on session scope changes as well as board changes.
Forbidden feedback names the denied action, and failed refresh copy covers both filter and mutation
refetch failures. Date validation no longer leaves an obsolete error after correction. Existing full
browser scenarios exercise English/Persian, LTR/RTL, both themes, 320/393/768/1024/1440 widths,
keyboard/touch movement, reduced motion, nested menus, modal focus return and draft preservation.
Other engines, physical devices and a full accessibility audit remain unverified.

### Verification and remaining blockers

Initial `bun install --frozen-lockfile` passed (265 installs / 313 packages checked, 11 ms), preserving
manifest/lock intent. Standalone lint, strict typecheck and build passed. First new unit run was
94/96: two new tests inspected Query observers before their scheduled notifications; condition-based
`waitFor` corrected those test assumptions. The next run passed **96/96 in 23 files, 12.38 s**.

The first `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run check` passed formatting/lint, **96/96 unit
in 8.00 s**, strict typechecking and build; browser stage was **114/116 in 5.3 min**, so that aggregate
**failed** and did not reach its final hygiene stage. Both expensive mobile screenshot scenarios
passed (metrics 17.5 s, gallery 21.1 s). Two failures were investigated from traces/snapshots:

- The keyboard test sent drop immediately after asynchronous target navigation; it now verifies
  pickup, target change and cancellation state before the next gesture/drop. Every ordering,
  cancel, focus and menu assertion remains.
- The new failed-refresh test assumed the original card remained visible on mobile after adding
  a list. Mobile correctly activates the new list; the test now selects In progress before asserting
  retained cards. It still asserts the confirmed new list and only one POST.

Focused correction command:
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/sprint-api.spec.ts tests/e2e/sprint-refinement.spec.ts --grep 'keyboard handles|confirmed list save' --workers=2 --trace=on --output=.local/evidence/sprint-improvements/interaction-fixes`:
**4/4 in 16.7 s**. This result alone is not a clean aggregate.

`bun audit --json` still reports the existing moderate minimatch advisory. The patched major is
excluded by all current upstream ranges; see the concrete compatibility blocker in
[dependencies](dependencies.md). No ineffective upgrade or override was applied. Authenticated backend
success/mutations, current-user capabilities, missing task writes, member/notification schemas and
cookie/CSRF agreement remain external blockers. No login-branch merge, backend change or live write.
Routine traces, screenshots, logs, route probes and the preserved before-build remain ignored under
`.local/evidence/sprint-improvements/`, `.local/sprint-improvements-*`, or Playwright artifact paths.

The second aggregate, after the two interaction-test corrections, was **115/116 in 9.0 min**;
unit tests were **96/96 in 22.30 s**, bundling 664 ms. Desktop glass-gallery still exceeded the
30-second case budget (35.9 s including cleanup); mobile gallery passed in 26.2 s, mobile metrics
in 19.3 s. This is a failed aggregate, not proof that CSS capture alone fully resolved stability.
The desktop trace shows 12.62 s across four screenshots, about 5.9 s in cleanup, and continued
completion of the final navigation/assertion after the case deadline. No font/network bottleneck
or production rendering defect was demonstrated by that failure.

That trace also emitted 40 Canvas2D repeated-read warnings from the contrast helper. An alternating
32-call before/after probe measured **2.11 / 2.93 s** before and **1.98 / 1.53 s** with
`willReadFrequently: true`; all 128 computed ratios were identical (4.635239861974281), with
32 warnings per old round and none per new round. The hint matches the helper's repeated pixel-read
workload ([HTML canvas settings](https://html.spec.whatwg.org/multipage/canvas.html#concept-canvas-will-read-frequently)).
This modest helper improvement does not establish the cause of the whole gallery timeout.

The gallery now isolates **theme/interactive text contrast** from **RTL/responsive/glass evidence**
in separate fresh page contexts. The original case combined unrelated button hover/active/focus
state, badge contrast, calendar/tab state and capture geometry, carrying scroll/focus/viewport state
between those scenarios. Isolation gives each failure its own behavior-specific report/artifacts and
prevents contrast interactions from influencing RTL widget evidence. Every contrast calculation and
threshold, both theme-control interactions, all four responsive widths, RTL keys/calendar geometry,
glass computed-style checks, four captures and missing-route assertion remain. The dark contrast
check explicitly retains the original 1440×900 viewport. Each scenario owns its state and teardown;
there are now 120 total browser cases. No runtime gain is attributed to allocating those independent
scenarios separate case budgets. Timeouts, retries, workers, production animations and effects remain
unchanged. Final aggregate evidence is reported separately below.

The third aggregate (isolated gallery scenarios) passed **96/96 unit tests in 15.53 s** and the
production build (503 ms bundling). Its browser result is recorded in the final summary below.
The mobile column-reorder case exposed another device-scale capture: `horizontal-columns.png`
took **11.35 s** before pointer movement exceeded the case deadline (35.6 s including cleanup).
The same test's CSS-scale drag capture took 1.77 s. This extends the earlier demonstrated evidence
resolution problem to another expanded mobile viewport. All manual Sprint Board captures now use
CSS resolution consistently, preserving their full content and emulated device properties. The
pointer movements, gesture steps, themes, widths and assertions are unchanged. No production visual
effect or test deadline was changed.

The route-byte probe was also repeated against both preserved before-build and final build with
mocked **successful** API reads and open details, plus both UI-kit routes. It confirmed exactly the
same totals above; `/ui-kit-glass` matches `/ui-kit`. This is mocked integration, not a live session.

### Final delivery verification — completed 2026-11-12, recorded 2026-11-13

`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run check` passed end to end on the final executable
source, with the original two workers and no retries:

| Check                           | Actual result                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `bun install --frozen-lockfile` | Passed; 265 installs / 313 packages checked without changes                                      |
| `bun run format:check`          | Passed                                                                                           |
| `bun run lint`                  | Passed, zero warnings                                                                            |
| `bun run test:unit`             | **96/96**, 23 files, **11.78 s**                                                                 |
| `bun run typecheck`             | Both strict projects passed, invoked by build                                                    |
| `bun run build`                 | Passed under Bun; 285 modules, **601 ms** bundling                                               |
| `bun run test:e2e`              | **120/120 in 5.7 min**, installed Chrome desktop / Pixel 7, including **30/30 mocked API cases** |
| `bun run check:hygiene`         | Passed; 277 candidates, dependency inventory and artifact checks                                 |
| `bun audit`                     | **Failed**, exit 1: one moderate minimatch 10.2.6 advisory; no compatible upstream fix           |

The third aggregate above was **119/120 in 8.7 min**, with only the mobile column-reorder timeout.
After consistently using CSS-resolution board artifacts, that case passed in **17.6 s**. Final mobile
metrics passed in **16.2 s**; glass-gallery contrast in **10.7 s** and responsive evidence in **15.0 s**.
No browser failure remains in the final aggregate. Earlier red aggregates remain recorded above.
Some prior cases approached their time limit; one successful local run is not a guarantee against
future resource-sensitive timing failures. The full-suite under-30-second target remains unmet.

The aggregate's final log is `.local/sprint-improvements-check-delivery.log`. The final advisory log
is `.local/sprint-improvements-audit-delivery.log`. Earlier aggregate evidence is preserved under
`.local/evidence/sprint-improvements/aggregate-first/` and `aggregate-second/`; final routine artifacts
remain in ignored Playwright paths. No hosted CI/history gate was claimed: the local hygiene tool
reports that history was not requested and its historical policy hash is absent. README/AGENTS.md
were independently verified unchanged against Git. No commit, push, PR, merge or deployment occurred.

The only post-aggregate changes are documentation/handoff results; final formatting, frozen install,
hygiene and whitespace verification are recorded in the handoff. Backend authentication/CSRF and
missing API capabilities remain unverified external prerequisites; mocks do not establish them.

## Sprint Board publication review — 2026-11-13

Reviewed the staged feature changes against fetched `origin/develop` at `d146c96`, with common
baseline `f08edf1`. The branches remain separate. The merge preview reports conflicts in the
environment example, dependency manifests/lockfile, API/asset/dependency records, shared HTTP/env,
icons and Vite configuration. Login's HTTP interface and in-memory token state also need deliberate
reconciliation; see the [develop review](sprint-board-api-report.md#j-develop-compatibility-review-2026-11-13).
The preview does not establish that the resolved combination builds or authenticates successfully.

`bun install --frozen-lockfile` passed without changes (265 installs / 313 packages). A fresh
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run check` passed formatting, zero-warning lint,
**96/96 unit tests in 23 files (11.31 s)**, both strict TypeScript projects, the Bun/Vite production
build (**473 ms** bundling), **120/120 browser cases (5.9 min)** and artifact/candidate hygiene.
This includes **30/30 mocked API cases**, with desktop Chrome and Pixel 7 emulation. Persian mobile
light and desktop dark screenshots from this run were visually reviewed. Mobile metrics completed
in 16.1 s, column/card reordering in 17.9 s and glass responsive evidence in 15.8 s. No executable
source changed during this publication review; subsequent edits only clarify documentation.

Fresh `bun audit` failed with the existing moderate minimatch 10.2.6 advisory
GHSA-g3hv-75wg-m249 in lint tooling. No audit suppression or dependency override was applied.
Real authenticated login/board integration, cookie/CSRF and missing API capabilities remain pending.
The full-suite under-30-second target remains unmet. Logs and merge-preview output are ignored
under `.local/sprint-board-publication-*` and `.local/sprint-board-develop-merge-preview.txt`.

## Direct board routes (2026-11-17)

`/boards/:id` now opens the existing API Kanban view with an explicit path ID. The obsolete catalog
summary destination was removed. The path ID overrides legacy query IDs and demo mode; board changes
reset local state. Signed-out visits retain their destination through login, including trailing slashes.

- `bun run lint`: passed. Targeted Vitest (`App.test.tsx`, `useBoardQueries.test.tsx`,
  `usePathname.test.ts`): 15/15 passed in 4.07s.
- `bun run build`: strict app/tooling types and production build passed. Vite still warns about the
  unresolved Vazirmatn font reference and the large main chunk (669.62 kB / 197.61 kB gzip).
- Changed-file Prettier, `git diff --check` and `bun run check:hygiene`: passed; history hygiene was
  not requested. No dependencies changed.
- Installed Chrome, Desktop Chrome and Pixel 7 projects: all 22 existing catalog/login cases passed.
  The combined run was 31/32 because the new mobile routing test initially addressed its closed
  search input. After opening it through the existing Toggle search button, the final routing-only
  run passed 10/10 in 24.7s, covering direct URL → login → Kanban, directory links, filter reset,
  back/forward history, path/query precedence and distinct 403/404 states.
- Commands: `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e --
tests/e2e/board-routing.spec.ts tests/e2e/catalog.spec.ts tests/e2e/flows/login.spec.ts
--output .local/evidence/board-routing/verified`, then `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome
bun run test:e2e -- tests/e2e/board-routing.spec.ts
--output .local/evidence/board-routing/final-routing`.

These browser flows mock the API and do not establish live backend compatibility or permissions.
No new visual design or standalone accessibility audit was performed; the existing board view is reused.

## Latest Sprint Board contract correction — 2026-11-21

Source: supplied `KarBoard API (3).yaml`, SHA-256
`5f02003f6534083c5fba0f3521786593c5eab4d61a37d976ade2fef216f44863`.
All browser API behavior in this section uses deterministic mocks. No authorized isolated backend
was supplied; no live authenticated reads/writes or server permission/persistence claims are made.

Regression coverage now exercises explicit complete/reopen boolean PATCHes and canonical timestamps;
movement and list rename without completion changes; full roster reads independent of filters/cards;
preservation of multiple assignees and omitted PATCH fields, explicit [] clearing, and rejection of
guessed membership IDs. Ordinary-member item toggling is tested separately from content/task/list
management, with backend denials and preserved checklist/task drafts. Async detail/comment arrivals
and pending transitions retain one checklist/activity region. Roster/task caches isolate boards/accounts,
late old-account mutations cannot reconcile new state, and even unobserved mutation-created detail
entries are cleared on logout. A delayed logout cannot clear a newer account.

The maintainer approved member item toggling and accepted gating assignment additions pending an
explicit member_id/user-ID mapping in this session. Full roster display is connected; assigning new
members remains blocked by that mapping. Markdown remains safely escaped plain text.

- `bun install --frozen-lockfile`: passed, 269 installs / 317 packages checked, no changes.
- `bun run test:unit`: **182/182 in 45 files, 26.27 s**. The complete suite including browser checks still
  exceeds the 30-second target. Earlier 181-test run was 35.61 s under concurrent checks; an earlier
  175-test run passed in 26.56 s. No target was redefined as unit tests alone.
- `bun run lint`: passed with zero warnings.
- `bun run build`: both strict type projects and Bun/Vite production build passed; bundling 736 ms.
  Main JS **695.04 kB / 205.00 kB gzip**, versus relocation evidence 692.59 / 204.33 kB.
  Existing unresolved Vazirmatn reference and >500 kB chunk warnings remain visible.
- `bun run check:hygiene`: passed, 400 candidate paths; removed two obsolete empty-directory markers
  after their task API/hooks directories gained implementation. History checking was not requested;
  the worktree has no local policy-hash baseline. AGENTS.md was independently unchanged in Git.

Browser verification uses installed Chrome desktop and Pixel 7 emulation, the existing two workers,
zero retries and unchanged deadlines/video/screenshots. The first run could not create pages because
this linked worktree lacked the pinned FFmpeg cache; `bun scripts/playwright.ts install ffmpeg`
provisioned it under ignored `.local/browsers` without changing packages or video capture. That run
was interrupted by a daemon restart. The next run was **60/82**, exposing missing card-label fixtures,
shared sibling keys duplicating checklist regions, and stale assertions for expired-session UI/copy.
A correction run was **25/28**: controlled checkboxes require waiting for the canonical async result,
and mobile profile access uses its visible sidebar menu. Those assertions now use actual controls
and wait for saved state, with no change to runtime permission checks or test gates.

Delivery browser results and visual inspection are recorded below. Routine evidence
and logs stay ignored under `.local/evidence/latest-contract/` and `.local/latest-contract-*`.

The final executable source passed the complete **182-test** unit run above, including a regression
for omitted optional card metadata versus explicit null clears. A subsequent
cache-isolation assertion was strengthened to check every board under the old account prefix;
the focused task-cache suite passed **3/3 in 2.59 s**. No coverage gates, timeouts, retries or workers
were changed. Form/roster screenshots are written at CSS resolution for desktop/mobile review.

The broader shared-demo run reported **106 passed and three stale description-copy failures**
before the process ended with exit 143, after case 109 of 110 and without a final summary. It is
not a passed aggregate. The two affected description/dossier assertions were updated to the existing
neutral “Description saved.” message; a clean rerun covers them in both projects below. Other
reported demo cases passed pointer/keyboard/menu/touch movement, cancellation/autoscroll, focus,
RTL responsive widths and themes. This is frontend synthetic behavior, not server integration.
The roster gate copy was shortened to user-facing temporary-unavailability text; exact identity
ambiguity stays in the contract/gap records. No additional design, dependency or feature scope added.

Delivery API command:
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/task-api.spec.ts tests/e2e/sprint-api.spec.ts --output=.local/evidence/latest-contract/delivery-api`:
**46/46 passed in 1.8 minutes** on the final build. Final desktop/mobile roster-create screenshots
were visually inspected, as was the earlier Persian mobile light board/metrics/details capture.
These were layout/readability checks, not a full accessibility audit or new Figma approval.

Delivery navigation/auth/catalog plus corrected description/dossier command:
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/board-routing.spec.ts tests/e2e/catalog.spec.ts tests/e2e/flows/login.spec.ts tests/e2e/sprint-refinement.spec.ts --grep 'mocked|Catalog|description save, cancel|task details expand' --output=.local/evidence/latest-contract/delivery-navigation`:
**40/40 passed in 1.4 minutes**. This includes 36 mocked app cases and four local-demo description
cases. Together the two clean delivery groups passed **86/86 affected cases**; this is not a claim
that the interrupted 110-case run or the entire browser suite passed. Login chooser fixtures now
explicitly mock the profile read too.

Final permission review retained the existing archived-board management gate while removing an
inferred restriction on comments/item toggles that is absent from the YAML. Participation follows
the documented member rules and server denials; the focused capability/controller suite passed 5/5.
Active-board capabilities are identical to those used in both clean browser groups. Real archived-board
server behavior remains unverified. A fresh full unit/build run after this review is recorded in the
contributor handoff alongside final format/lint/hygiene results. No test gates were weakened.

## Sprint Board reference alignment and kit date/time — 2026-11-21

Scope: the supplied screenshot collage, whole-board/task-dialog alignment, with the existing glass
materials and both themes retained. This is a reference-based correction, not evidence of a newly
approved clickable Figma revision. No packages, manifest/lockfile, policy or sibling worktree changed.
All API browser flows here are **mocked**; the demo flows use synthetic local data.

New regressions cover the shared calendar/time composition in create and task details, explicit new
deadline time, source offsets and subminute precision, unchanged/cancelled values without writes,
null clearing, denial/retry drafts, canonical results and restored focus. Full roster popovers retain
the identity gate and clear semantics. Column sizing/overflow tests now use the reference's 160 px
minimum; extra-list drag/autoscroll cases still create real overflow rather than passing without it.

- Full `bun run test:unit`: **189/189 in 46 files, 32.83 s**. After final calendar placement changes,
  focused deadline suites passed **8/8 in 3.85 s** and shared calendar interactions **6/6 in 2.97 s**.
  The earlier concurrent full run passed in 43.15 s. The full-suite under-30-second target remains unmet.
- `bun run lint`, `bun run format:check`, strict typecheck through `bun run build`, and
  `bun run check:hygiene`: passed. Hygiene checked 403 candidate files; local policy baseline/history
  checks were unavailable/not requested. `git diff --check` passed. No gates were weakened.
- Final Bun/Vite build: **1.03 s**, main JS **699.10 kB / 206.24 kB gzip**, versus the previous contract
  delivery's 695.04 / 205.00 kB. Existing unresolved Vazirmatn reference and >500 kB chunk warnings
  remain visible. No bundle performance gain is claimed.

Installed Chrome desktop and Pixel 7 projects, existing two workers/zero retries/deadlines:

- `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/task-api.spec.ts
tests/e2e/sprint-api.spec.ts --output=.local/evidence/board-visual/api`:
  **52/52 passed in 2.5 minutes**. An earlier focused run passed 10/12 and exposed async save focus
  restoration before a disabled trigger was re-enabled. The runtime focus correction passed both
  failing cases in this clean group.
- The same convention with `sprint-layout.spec.ts sprint-materials.spec.ts sprint-focus.spec.ts`
  and output `.local/evidence/board-visual/layout`: **26/26 passed in 2.3 minutes**. Glass opacity,
  blur/saturation, readable labels, responsive geometry and focus assertions remain intact.
- With `sprint-refinement.spec.ts sprint-board.spec.ts` and output
  `.local/evidence/board-visual/refinement`: **24/26 passed in 2.7 minutes**. Both projects caught the
  last metadata polish reducing date-button padding below the existing 8 px requirement. Padding was
  restored in code; the test was retained. Pointer/keyboard/touch movement, cancellation/autoscroll,
  task edits, navigation, centered details and preserved drafts passed in this run.

Visual inspection of desktop/mobile task dialogs and Gregorian/RTL calendars exposed unnecessary
scrolling in the taller popup. DatePickerPopover now permits anchor overlap when neither side has
room, using the visual viewport before falling back to scrolling. Smaller popups retain their anchor
placement. New browser assertions require the whole calendar grid and Apply to be in the viewport
at the tested sizes. Final correction/kit-regression results follow below.

Artifacts/logs are ignored under `.local/evidence/board-visual/` and `.local/board-visual-*`.
Screenshots supplement interaction assertions; this is not a full accessibility audit. Real backend
permission/persistence, production font resolution and an explicit member_id/user-ID mapping remain
external dependencies. Assignment additions remain gated; accepted member checklist toggling and
independent task completion from the preceding contract correction remain in effect.

Final correction command:
`PLAYWRIGHT_CHROMIUM_CHANNEL=chrome bun run test:e2e -- tests/e2e/task-api.spec.ts tests/e2e/ui-kit-extension.spec.ts tests/e2e/sprint-layout.spec.ts tests/e2e/sprint-refinement.spec.ts --grep 'mocked kit calendar|nested overlays|columns and cards fill|both themes retain every sprint metric' --output=.local/evidence/board-visual/delivery`:
**14/14 passed in 1.1 minutes** on the final build. This includes both corrected RTL metric/padding
cases, calendar/time creation and denied-save retries, whole-grid/Apply viewport assertions, four
existing solid/glass UI-kit nested-overlay cases, and the updated column geometry in both projects.
Final desktop English dark board, Persian light calendar, mobile glass create/calendar, and centered
edit/details captures were visually inspected for readability/materials/placement. Tested responsive
widths include 320, 393, 768, 1024, 1440 and 1920 px; kit tests also inspect viewport collisions.
The earlier 24/26 run is not relabeled as a clean aggregate; its two failures passed in this correction.

## Sprint Board feature branch verification — 2026-11-23

`bun install --frozen-lockfile` reproduced the pinned graph. Format, zero-warning lint, 189 unit
tests across 46 files, strict TypeScript and the production build passed. The unit run took 47.25 s.
The existing Vazirmatn reference and large-chunk build warnings remain.

The installed Chrome aggregate reported 181 passes and five failures before exit 143 stopped it with
four mobile gallery cases outstanding. Traces identified browser deadlines in the combined pointer
drag, RTL metrics and glass gallery cases. The mobile keyboard trace showed a reordered preview
after the drop-target highlight cleared.

The board cases now exercise horizontal overflow, pointer card movement, pointer list reordering
and each RTL theme in independent scenarios. The keyboard test checks the highlighted destination or
the reordered preview during dragging, then checks exact order after cancellation and drop.
The revised pointer, scrolling and RTL cases passed 10/10 using the configured two workers.
The final focused run passed 7/7 using one worker, covering keyboard movement on both desktop and
Pixel 7 emulation, the desktop gallery timeout and all four outstanding mobile gallery cases.

These runs cover the current browser cases across multiple invocations. A single passing aggregate
run remains unverified. The API flows use mocks and live backend behavior remains unverified. Logs
and routine browser artifacts stay under ignored `.local/board-publication-*.log`,
`.local/evidence/board-publication/` and the standard Playwright artifact directories.
