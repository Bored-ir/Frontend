# Bootstrap verification

## Running checks

Install Bun 1.4.3 and Node 22.23.2, then run `bun install --frozen-lockfile`. Provision the browser with
`bun run test:e2e:install`. The wrapper stores browser/video binaries in ignored `.local/browsers/`
unless `PLAYWRIGHT_BROWSERS_PATH` explicitly overrides it. Playwright's supported Linux distributions
also require browser system libraries; provision those through the documented
[Playwright system setup](https://playwright.dev/docs/browsers#install-system-dependencies) on a
supported machine/image. This scaffold does not silently install OS packages or change servers.

`bun run check` runs format → lint → unit/tooling tests → build (which owns strict type checking) →
production E2E → hygiene, stopping on the first failure. Build and type checking execute once each.
Run `bun run check:hygiene` separately if an earlier aggregate stage fails. Standalone
`bun run test:e2e` requires a current `dist/`; it never quietly rebuilds or substitutes a mock server.
Preview runs on 127.0.0.1:4173 with no reused server, avoiding accidental validation of a stale app.

Individual commands are listed in the root README. Initial browser/package provisioning and an
advisory check need network access. After provisioning, the shell and its tests use local services
only. Git safeguard tests require Git on PATH, use synthetic identities/history in disposable temp
repositories, and never touch the workspace index, branches or identity. Some restricted execution
sandboxes prevent Node child-process inspection; run checks with normal local process permissions.

## Test scope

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
