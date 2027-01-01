# Performance and indexing evidence

Measured 2026-12-26 for [Frontend Performance Optimization](https://trello.com/c/1NdIJzZX)
and [Lighthouse and SEO Audit](https://trello.com/c/1VOAPIVW). The baseline is the unchanged
production build of `a037273` on develop, including the landing page and CSV import.
The production branch at `2091310` differed only in its deployment poller.

## Reproduction

Use the pinned toolchain from the frontend root. The following uses a new detached worktree
for the original build so the current audit harness and fixtures measure both versions.
Use fresh paths and keep both runs free of concurrent browser workloads.

```sh
bun install --frozen-lockfile
bun run test:e2e:install
git worktree add --detach ../karboard-audit-base a037273774faa81aeea23dd36206889aa992adad
cd ../karboard-audit-base
bun install --frozen-lockfile
bun run build
cd -
node -e "require('node:fs').cpSync('../karboard-audit-base/dist','.local/baseline-dist',{recursive:true})"
bun run build
bun run check:performance --baseline
bun run check:performance
```

On PowerShell replace `cd -` with the path back to the candidate checkout.
Run Playwright before these measurements since it clears test-results.
The local reports are under `test-results/lighthouse/` and the optional comparison under
its `baseline/` subdirectory. CI runs the candidate only after the required checks and
retains 18 reports plus summary.json as `frontend-lighthouse` for seven days. Inspect the
named audit IDs in each JSON report, especially network-requests, errors-in-console,
lcp-breakdown-insight and final-screenshot. Scores warn below 95 or SEO below 100.
Invalid reports, redirects, missing fixtures, failed commands and bundle overruns fail the check.

### Conditions

Windows x64, Bun 1.4.4, Node 26.13.0, Vite 8.3.5 preview on loopback with compression,
Playwright 1.64.1 headless Chromium 156.0.8078.4, Lighthouse 13.9.0 navigation,
English LTR and light theme. Mobile simulation uses 412 by 823, DPR 1.75, 150 ms RTT,
1,638.4 Kbps throughput and 4x CPU slowdown. Each column is an independent median
of three serial cold profiles, rounded for display. Timing results are synthetic.
TBT measures blocking during loading. Field INP, real device percentiles and production
Core Web Vitals remain unmeasured.

The first four routes use an anonymous session with a 401 for cookie refresh when requested.
Signup uses a static local CAPTCHA. The last two use the existing catalog and board
fixtures through a loopback-only mock API, with a synthetic login, two dashboard entries
and a sprint containing one list and one card. Larger real boards, network latency and
backend permissions require separate verification. The original performance-only script
also ran first and returned 100 on login and 96 on demo. Comparisons below use the
expanded categories on both builds.

## Mobile lab comparison

Each cell shows before / after. LCP and TBT are in milliseconds. CLS is unitless.

| Route                     | Performance | Accessibility | Best practices |      SEO |         LCP |             CLS |      TBT |
| ------------------------- | ----------: | ------------: | -------------: | -------: | ----------: | --------------: | -------: |
| `/`                       |    85 / 100 |      96 / 100 |       96 / 100 | 92 / 100 |  4220 / 904 |           0 / 0 | 122 / 44 |
| `/login`                  |   100 / 100 |     100 / 100 |        96 / 96 |      n/a |   903 / 902 |           0 / 0 |    0 / 0 |
| `/signup`                 |     98 / 98 |     100 / 100 |        96 / 96 |      n/a | 2282 / 2283 | 0.0141 / 0.0141 |    0 / 0 |
| `/sprint-board?mode=demo` |     95 / 95 |     100 / 100 |        96 / 96 |      n/a | 2864 / 3007 |           0 / 0 |  15 / 13 |
| `/boards/21?sprint=3`     |     91 / 90 |     100 / 100 |      100 / 100 |      n/a | 3472 / 3613 |           0 / 0 |  21 / 22 |
| `/home`                   |     96 / 96 |      95 / 100 |      100 / 100 |      n/a | 2752 / 2818 | 0.0471 / 0.0471 |    0 / 0 |

HTTP transfers from the Lighthouse network log include response overhead. Asset bytes cover /assets/ only. Request counts exclude inline data URLs.

| Route                     |       All bytes |     Asset bytes | HTTP requests |
| ------------------------- | --------------: | --------------: | ------------: |
| `/`                       | 477577 / 237707 | 475263 / 235348 |       48 / 22 |
| `/login`                  | 202521 / 202586 | 200207 / 200164 |       14 / 14 |
| `/signup`                 | 209944 / 210005 | 207101 / 207054 |       19 / 19 |
| `/sprint-board?mode=demo` | 262873 / 270641 | 260559 / 268219 |       28 / 37 |
| `/boards/21?sprint=3`     | 299521 / 307300 | 291272 / 298943 |       50 / 59 |
| `/home`                   | 211060 / 215672 | 206174 / 210678 |       37 / 43 |

### Interpreting the results

Landing transferred 239,870 fewer bytes (50.2%) in 26 fewer HTTP requests.
Its median Lighthouse LCP of 904 ms has no attributed element. Do not interpret
it as the time at which the hero became readable. A separate browser check
observed the loading status as the last LCP candidate on the new build and
the hero paragraph on the old one. The Lighthouse final screenshot did show
the interactive board and hero.

For an independent check, three fresh Playwright Chromium processes per build
used 412 by 823, DPR 1.75, mobile touch, CDP network latency 150 ms, download
1,638.4 and upload 675 Kbps, 4x CPU throttling and loopback preview with anonymous
401 responses. Before navigation, install a MutationObserver on the document
(subtree and childList). On the first nonzero height for .landing-lead, record
performance.now() after two requestAnimationFrame callbacks. This hero readiness
proxy dropped from 3,101 to 1,888 ms. It is a custom rendering estimate.
A buffered largest-contentful-paint observer sampled 1.2 seconds after network idle
measured the demo status text at 1,964 then 2,144 ms. Neither check substitutes
for production measurements.

Both board routes fetched nine more small shared
resources after separating the landing examples. The demo loaded about 7.8 KB
more, with simulated LCP up 143 ms and TBT down 2 ms. Authenticated board
LCP rose by 141 ms. Home added six requests. The 2.5 s LCP proposal is still
missed on all three, and authenticated board performance is below 95.
These are warning targets. Do not infer field regression size from three runs.

The baseline landing entry was 63.54 KB of JS (18.47 KB gzip). Its eager graph
included task dialogs and the report examples. The final entry is 46.82 KB
(13.77 KB gzip). The separately emitted drag dependency remains 37.86 KB gzip.
It is needed by both the hero and the demo. The retained board preloads request static
dependencies early, while the authenticated route must also restore the session and
fetch board data. Further profiling should separate the drag and shared sidebar cost
from the authenticated request waterfall on representative larger boards. Test any
chunk regrouping against login and first interaction before adoption.

## Gzip budgets

| Output   | Before (bytes) | After (bytes) | Limit (bytes) | Headroom (bytes) |
| -------- | -------------: | ------------: | ------------: | ---------------: |
| HTML JS  |        119,536 |       119,493 |       150,000 |           30,507 |
| HTML CSS |         15,547 |        15,547 |        21,000 |            5,453 |
| All JS   |        424,809 |       433,155 |       445,000 |           11,845 |
| All CSS  |         43,545 |        43,935 |        46,000 |            2,065 |

Bun gzip per file, summed by scripts/bundle-budget.ts. No limits changed here. PR 79
already set the two total limits in `9fbc12a`. The older suggested totals of 385,000 JS
and 39,000 CSS would be exceeded by 48,155 and 4,935 bytes respectively. Conditional
preloads and dynamic requests are excluded from HTML budgets. Splitting six examples
introduces more small chunks and less cross-module compression. Total emitted JS rose
8,346 bytes and CSS rose 390 bytes. Review the small CSS margin before adding new styles.

The All CSS limit was later raised to 46,000 bytes: the Trello theme family and the
retrospective UI merged into `develop` added roughly 950 bytes of gzip CSS, which pushed
the combined total past the old 45,000 limit even before this branch's changes.

The Trello theme variant is the largest CSS addition after those numbers. Its
`light-dark()` token block in `app/styles/global.css` plus `app/styles/trello-surfaces.css`
put the build at **44,985 bytes** of All CSS (15,597 HTML CSS, 440,180 All JS) with the
limits unchanged. Collapsing two palette blocks into one `light-dark()` block and dropping
decorative font/shadow declarations brought it back under the limit; only **15 bytes** of
CSS headroom remain, so further palette work must trim what it adds. The cost is paid once
in the shared bundle: Trello rules are scoped to `[data-profile-theme='trello']` and do not
change what the other three palettes render.

PR 87 (`csv-to-card`) then merged into develop and added its own CSS to the shared bundle.
GitHub builds the PR merge with develop, so the same branch reached 45,053 bytes of All CSS,
53 over the limit, while the branch alone still built at 44,985. Removing duplicate and
no-op Trello declarations and shortening two Trello selectors, without changing the rendered
theme, brought the merged build to **44,979 bytes** of All CSS (16,516 HTML CSS, 441,483 All
JS), leaving **21 bytes** of headroom. Any further shared CSS addition still needs a trim.

## Findings and decisions

- Landing originally fetched editors, drag and drop, reports, the sidebar and offscreen
  examples together. Keep the interactive hero and all marketing headings, links and
  descriptions in the initial route. Start the route's static imports early, load editors
  on first use and mount each later example within 500 px of the viewport. Keep it mounted
  on subsequent scrolls. The English footer's Persian switch no longer needs a 111 KB
  font on first paint. The public page no longer makes a session request. Its links into
  the application are full navigations.
- Splitting login itself raised its simulated LCP from 903 to 2,259 ms and requests from
  14 to 24 in an intermediate build. The final version keeps the original login entry
  and background worker. Anonymous app routes retain session restore. The expected 401
  produces the console finding on login, signup and demo. Do not mask the response.
- The task preview now uses the next heading level, the pinned retrospective icon has
  a valid accessible name and home actions use the foreground token. The board search row
  wraps regardless of shared stylesheet order. The mobile trace showed the AI control
  outside the viewport before this fix. Tests exercise the actual click and viewport bounds.
- Only the marketing root has canonical and social URLs. The generated private shell has
  noindex and no sharing metadata. Nginx supplies the matching header, redirects index.html
  and serves unknown paths with 404. The board document title uses the translated section
  name without the board name. The root's English metadata is available before JS.
  Persian copy updates on language selection. The application body still requires JavaScript.
  See [deployment configuration](../deploy/README.md#public-origin-and-crawler-policy).

## Verification and follow-up

[PR 74](https://github.com/Bored-ir/Frontend/pull/74) introduced the original budgets,
preloads and performance workflow. [Run 51624863354](https://github.com/Bored-ir/Frontend/actions/runs/51624863354)
failed on an undefined component in LandingKanbanPreviewBoard. PR 81 corrected stale task imports.
[Run 51664329138](https://github.com/Bored-ir/Frontend/actions/runs/51664329138)
passed the app checks and then failed reading DevToolsActivePort with ENOENT. The runner now
waits for a complete port line and retries transient profile cleanup locks on Windows.
[Develop](https://github.com/Bored-ir/Frontend/actions/runs/51762025815) and
[production](https://github.com/Bored-ir/Frontend/actions/runs/51843090421) were green
on the inspected base revisions. The [develop artifact](https://github.com/Bored-ir/Frontend/actions/runs/51762025815/artifacts/17839169081)
covers the previous two-route audit only and expires under the workflow retention policy.

Locally the frozen install, formatting, ESLint, TypeScript, build, four budgets and
hygiene passed. The final bun run test:unit had 505 passes and one existing skip
in 10.58 seconds. The final bun run test:e2e --workers=5 had 373 passes and five
device-specific skips in 4.4 minutes, across desktop Chromium and Pixel 7 emulation.
The 18 candidate audits completed sequentially.
The candidate CI result and image smoke test are tracked on the PR.
Docker was unavailable locally.

[PR 83 run 194](https://github.com/Bored-ir/Frontend/actions/runs/51899189205)
passed the required checks on Ubuntu, including 505 unit and 373 browser passes with
the same skips, and reproduced the exact gzip sizes. Its
[retained Lighthouse reports](https://github.com/Bored-ir/Frontend/actions/runs/51899189205/artifacts/17892798467)
show performance 100, 100, 98, 94, 89 and 95 in table order. The landing page scored
100 in all categories. The subsequent container health probe failed with curl 56
(connection reset) before the HTTP assertions ran. The workflow now retries startup
resets as well as refusals, logs container diagnostics on failure and keeps every
HTTP assertion. See the latest [PR checks](https://github.com/Bored-ir/Frontend/pull/83/checks)
for the result.

Unit tests initially exposed delayed transformation of a lazy
showcase under concurrent load. Preloading the test modules in setup keeps Vite
transformation outside DOM assertion timing. Browser tests verify the real import
boundaries. The first full browser passes uncovered the mobile wrapping bug and
a non-deterministic font request under tracing. Both had focused retests without
changing timeouts. Standalone Chromium checks at widths 390, 768 and 1440 by 844
confirmed English/light and Persian/dark switching, no document overflow and
zero initial font requests before approaching the English footer.

Production verification is pending. On 2026-12-26 an anonymous GET of
https://karboard.fpna.ir/ returned HTTP 200 and the old index-BdOMLEmh.js.
No deployment or production account access was performed. After deployment, confirm
the asset hash matches the release, then run from the provisioned frontend checkout.

```sh
curl -fsS https://karboard.fpna.ir/
node scripts/check-indexing.ts
bun run check:performance --public
```

The first script checks public HTTP responses without credentials, including the
private route shells and a missing path. The second audits only the public root,
with fresh profiles and no mocked responses. Keep its public-summary.json separate
from local preview results. The CI container check uses the repository image and
loopback responses. Local Vite preview alone cannot prove Nginx status codes.
