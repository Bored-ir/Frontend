# Frontend verification

## PR #11 Chromium geometry follow-up (2026-11-13)

Continued `fix/develop-ci-stability` at `89543a6cdd7adaf07d10f145dd57605c36fd63cb`.
Fetched refs and [PR #11](https://github.com/Bored-ir/Frontend/pull/11) still identify that head,
base `01071e020a28adbc7ce7a603e9eeb9f8a5669853`, and merge candidate
`cf10353e1355b67859e879b6a12c6a88f6b9a222`. The latest
[hosted run](https://github.com/Bored-ir/Frontend/actions/runs/43402845267) passes the preceding
gates and 83 unit tests, then fails two of 44 browser cases; final hygiene is not reached.

The [retained artifact](https://github.com/Bored-ir/Frontend/actions/runs/43402845267/artifacts/14025862670)
was downloaded and both screenshots, traces and error contexts inspected. Both glass-gallery
failures immediately follow **393 → 768px** resizing at **768×900**, with the RTL switch checked.
Desktop fails in light theme; Pixel 7 emulation fails in dark theme, not at its initial mobile width.
The traces identify Linux and Chromium **156.0.8078.4** (Playwright 1.64.1).

The assertion sampled the track and thumb through separate `boundingBox()` calls. It compared
track left **691** from an earlier layout with thumb left **678** from the updated one. A controlled
Windows/Edge browser diagnostic isolates the responsive ancestor padding: `main` and the example
panel each change from 16px to 24px at `sm`. At 768px, the old padding gives track **691–735** and
thumb **694–714**; current padding gives track **675–719** and thumb **678–698**. Each coherent
layout contains its thumb. Together with the trace's separate calls and the contained thumb in
the failure screenshot, this supports a responsive layout sampling race. The precise Chromium
scheduling/compositor behavior was not reproduced locally and is not claimed as an engine defect.

Native LTR/RTL switch measurements on both galleries at 320/393/768/1440px confirm a 44×24 track,
20×20 thumb, 1px track border, zero track padding, and correct checked/unchecked
positions. Computed thumb translations are ±20px checked and ±2px unchecked; `transform` is none.
Track `flex-shrink` is 0; the thumb's default 1 does not shrink its measured size in this layout.
Reduced motion still has a nonzero 0.01ms transition duration. The glass ancestor has
`blur(24px) saturate(1.5)`; the solid ancestor has no backdrop filter. Scroll changes vertical
coordinates, while the demonstrated horizontal change comes from responsive padding.

`expectSwitchGeometry` now reads both DOM rectangles synchronously in one browser evaluation and
uses `expect.poll` for the observed state, direction, containment, dimensions and logical side.
Both horizontal and vertical edges are checked with zero overflow tolerance. No sleep, test retry,
animation override or CI/browser configuration change was added. `Switch.tsx` and all auth fixes
remain unchanged. New browser regressions cover both galleries/themes, native LTR/RTL, checked and
unchecked states, Space/Enter operation and focus through forward/reverse breakpoint changes.

Verification uses Windows x64, Bun 1.4.4, Node 26.13.0, Playwright 1.64.1 and installed Edge
157.0.4341.46. The documented Windows toolchain also verifies npm 12.2.1; npm is not used to install.

- Frozen installation and production build passed without manifest/lockfile changes.
- `bun run test:e2e:install` is **blocked**: Chromium v1248 download returns HTTP 403 location denial.
  The requested focused Chromium command cannot launch its missing executable. Final default
  `bun run check` passes format, lint, 83/83 unit tests (23 files), strict types and build, then is
  **blocked** at browser launch. Its 48 launch errors are environment failures, not failed UI assertions;
  hygiene is not reached by that invocation.
- Baseline Edge comparison of the original solid/glass evidence cases: **4/4 passed**, 9.2s.
- Repaired evidence cases plus new switch regressions, both projects, with `--repeat-each 3`:
  **24/24 passed**, 1.1 minutes, using Edge explicitly. This is a targeted repeat run, not test retries.
  Command: `bun run test:e2e tests/e2e/ui-kit-extension.spec.ts tests/e2e/switch.spec.ts
--grep 'theme, RTL, glass and responsive visual evidence|switch thumbs' --repeat-each 3`
  with `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge`.
- Final full `bun run check` with `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge`,
  `HYGIENE_BASE=origin/develop`, `HYGIENE_HEAD=HEAD`, `HYGIENE_REQUIRE_HISTORY=1`: **passed**.
  Formatting, zero-warning lint, **83/83 tests in 23 files** (1.89s), strict types, production build,
  **48/48 browser cases** (1.1 minutes, no skips/retries) and hygiene all passed. E2E reused that
  aggregate's production output. This is Edge/Windows evidence, not pinned Chromium/Linux evidence.
- Hygiene passed for 241 candidate files, ignores, dependency records, reservations and artifacts;
  committed history checks cover the existing one-commit PR. Pending follow-up edits receive
  working-tree checks and remain outside committed-history evidence. `git diff --check` passed.
- Main JS remains 533.37 kB / 157.85 kB gzip; the existing nonfatal warning is unchanged.

Logs, downloaded hosted artifacts and controlled diagnostic output remain ignored under
`.local/evidence/pr11-chromium/`. Temporary diagnostic scripts were removed. Pinned Chromium/Linux
verification of this repair and hosted CI confirmation remain pending; Edge results do not establish
that the hosted Chromium failure was a flake. No commit, push, PR mutation or repository-settings
change was performed for this follow-up.

## Develop CI stabilization (2026-11-13)

Starting `origin/develop`: `01071e020a28adbc7ce7a603e9eeb9f8a5669853`; working branch
`fix/develop-ci-stability` in an isolated Windows x64 worktree. Bun 1.4.4, Node 26.13.0,
Prettier 3.9.10, ESLint 10.13.0, React 19.3.1 / hooks plugin 7.1.1, Vitest 5.0.5,
Playwright 1.64.1. Original-checkout untracked files were preserved.

Before editing, independent checks reproduced all 20 formatting failures and eight hooks lint
errors. Types/build and 61 tests in 21 files passed. A preliminary test attempt during installation
was invalid because a native binding had not finished provisioning; the completed frozen install
and subsequent baseline tests passed. Hosted job logs confirm formatting stopped
[run 43309887499](https://github.com/Bored-ir/Frontend/actions/runs/43309887499) after successful
browser provisioning. The baseline browser suite on installed Edge passed 42/44: both login cases
failed because `getByLabel('PASSWORD')` also matched the Show password button.

Fixes move callback-ref updates to commit effects, remove render-time toast refs, initialize
CAPTCHA loading in state, apply fetched results with obsolete-response cleanup, derive OTP seconds
from deadline/clock observations, and clean up countdown/navigation timers. Retry notifications
and late mutation responses after unmount have focused regressions. The login browser locator
now matches the exact field label. Other changes in the original formatting-failure list are
Prettier-only, except the auth lifecycle files and API documentation. No policy, dependencies,
lockfile, rules, ignores, browser configuration, assertions or timeout thresholds were weakened.

- `bun install --frozen-lockfile`: passed, 256 packages; manifest/lockfile unchanged.
- `bun run format:check`, `bun run lint`, `bun run typecheck`, `bun run test:unit`,
  `bun run build`: passed. Final aggregate unit result: **83/83 across 23 files**, 1.95s.
- `bun run test:e2e:install`: **blocked** by the Chromium CDN's HTTP 403 location denial.
  Default `bun run test:e2e` could not launch its missing browser; no application assertions ran.
  `bun scripts/playwright.ts install ffmpeg` provisioned the pinned video helper and Winldd.
- Final `bun run check` with `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge`,
  `HYGIENE_BASE=origin/develop`, `HYGIENE_HEAD=HEAD`, `HYGIENE_REQUIRE_HISTORY=1`: **passed**.
  All **44/44** browser cases passed in 52.6s on Edge **157.0.4341.46**, using desktop and Pixel 7
  projects. No skipped cases. E2E reused the aggregate's production build. Suites exercise mocked
  login/signup/reset, themes, keyboard/focus, RTL, overlays, charts and responsive galleries at
  320/393/768/1440px. These are browser-emulated viewports, not physical-device evidence.
- `bun run check:hygiene --base origin/develop --head HEAD --require-history`: passed for
  239 candidate files, ignores, dependency inventory, reservations and production artifacts.
  This branch has no new commits, so the range has zero commits; uncommitted edits receive
  working-tree checks only. A separate check from `81768fa81077deeb02977c5c5d825ca9b6c48030`
  to `HEAD` passed for the four commits in the latest develop push. The real index is unchanged.
  Policy preservation was independently checked against HEAD; no local bootstrap hash exists.
- `git diff --check`, source/config conflict-marker scan and formatting-only diff review passed.
  Routine reports, baseline failure screenshots/video/traces and logs stay ignored under `.local/`,
  `test-results/` and `playwright-report/`; none ship in `dist/` or integration changes.
- Main JS: **533.37 kB / 157.85 kB gzip**, versus baseline 532.61 / 157.69 kB. The nonfatal
  500 kB warning remains; no threshold was raised. CSS remains 81.45 / 14.75 kB gzip.

Pinned Chromium, Linux execution of this diff, other engines/platforms, hosted CI confirmation,
full visual/accessibility certification and real backend integration remain unverified. E2E alone
exceeds the full-suite under-30-second target. No real SMS, accounts or passwords were used.
See [API dependencies](api-contract.md#read-only-schema-recheck-2026-11-13) for the reset CAPTCHA,
schema drift and absent post-login route, and [maintainer activation](ci-requirements.md#maintainer-activation-and-remaining-integration)
for branch-protection access limits. Humans must submit/review the diff and verify hosted checks.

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
production E2E → hygiene, stopping on the first failure. Build and type checking execute once each.
Run `bun run check:hygiene` separately if an earlier aggregate stage fails. Standalone
`bun run test:e2e` requires a current `dist/`; it never quietly rebuilds or substitutes a mock server.
The Bun wrapper starts Vite preview directly on 127.0.0.1:4173, rejects an occupied port and closes
it in `finally` after success/failure. SIGINT/SIGTERM abort the owned runner before cleanup. Use
`bun run test:e2e`; the bare Playwright CLI no longer starts preview. This avoids Windows shell-tree
termination and accidental validation of a stale app.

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
