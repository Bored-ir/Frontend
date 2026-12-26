# Frontend error monitoring

[Trello b5DueLQf](https://trello.com/c/b5DueLQf) · [ADR 0003](decisions/0003-local-compliance.md)

## Ownership and delivery

The entry point installs capture before session restoration and rendering. React 19 owns
caught renders and uncaught root failures. The existing boundary owns focus, localized
recovery and retry. Recoverable React diagnostics are excluded. Window error events with
an exception and unhandled rejections cover failures outside React. Resource failures
without an exception and pre-entry module failures are outside coverage.

TanStack Query and MutationCache callbacks observe final failures after existing retries.
The HTTP request loop never reports attempts. Session restoration and authentication
mapping report failures they consume, including invalid login and final captcha responses.
Direct operations that handle errors entirely outside these paths remain local.
The same thrown object is reported once per page lifetime, even across capture paths.
Known operations, 5xx and invalid responses have a ten-second cooldown per fingerprint
per document. Different operations and fatal root versus ordinary render failures have
different fingerprints. Separate generic runtime errors are delivered individually.
They can still group together. Counts are lower bounds and a spike alert can fire later
than the underlying failures.

Authentication uses auth.login, auth.captcha and auth.session-restore. Board reads and
edits use board.load and board.update. Task detail uses task.load. The shared task
mutation uses task.write for all writes, including moves, since it shares a single
mutation configuration. Keep new labels in the static list in shared/monitoring/report.ts.
Use monitoringMeta at the query or mutation definition and preserve existing private
flags. Cache hooks read only the allowlisted label, never keys or mutation variables.
Unknown metadata falls back to the generic fingerprint.

- Report unexpected exceptions, unhandled operations, contract violations and 500–599.
  Invalid-response takes precedence over synthetic 502. ServerError identifies upstream
  failures. Only uncaught React root failures are fatal. Other reports use error severity.
- Drop ordinary 4xx including auth, validation, conflicts and rate limits, local captcha
  fallback, cancellation, validation exceptions and transport network/timeout errors.
  Offline TypeErrors from queries, mutations and rejections are suppressed. There is no
  network outage counter or persistent retry queue. Recognize TanStack cancellation,
  native AbortError and TimeoutError DOM exceptions and cancellation errors across
  windows. Plain objects with a matching name remain reportable.

The [React SDK](https://www.npmjs.com/package/@sentry/react) supports React 19 but adds
React helpers to the browser stack. Existing root callbacks already cover those duties.
Use the [browser SDK transport](https://docs.sentry.io/platforms/javascript/configuration/transports/)
and core public DSN, endpoint, ID and event envelope APIs directly. This avoids a
handwritten protocol and an instrumented global client. The first accepted diagnostic
loads the [tree-shaken SDK](https://docs.sentry.io/platforms/javascript/configuration/tree-shaking/)
asynchronously. No capture waits for SDK initialization to start. Navigation before load,
a blocked chunk, rate limits or transport errors may lose delivery. Failures are contained.
To remove, disconnect the entry point and reporting calls, remove shared/monitoring,
tests and build settings, then remove both packages and update the register.

## Privacy and activation gate

Only freshly constructed events reach the SDK. No original errors, stacks, request data,
URLs, raw messages, identities or route values enter it. The exception type and value
are fixed category and source labels. Tags add service, optional operation and numeric HTTP status.
Fingerprint uses source, category, status and optional operation. Other fields are environment, revision,
platform, severity, timestamp and a generated event ID. The SDK adds sent time, event ID
and one event item header. No automatic integrations, context, PII collection, sessions,
breadcrumbs, client reports, attachments, tracing, replay, feedback or console hooks.
There is no general event pipeline needing beforeSend or beforeBreadcrumb cleanup.

Fetch omits credentials and referrer and rejects redirects. The browser can still expose
origin, user agent and network IP to ingestion. Before enabling, have an administrator
approve processing region, consent/legal basis, access and the shortest approved retention,
enable **Prevent Storing of IP Addresses** and default server-side data scrubbing in
project/organization security settings, restrict allowed origins and verify stored events.
Confirm proxy log retention separately. If controls are unavailable, keep delivery disabled.
Review [Sentry scrubbing guidance](https://docs.sentry.io/security-legal-pii/scrubbing/).

Build once per target with these public settings. Empty or invalid values disable reporting.

| Setting                 | Value                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| VITE_SENTRY_DSN         | Dedicated frontend HTTPS public DSN with 32 lowercase hex key, hostname and numeric project path. No password, port, prefix or query. |
| VITE_SENTRY_ENVIRONMENT | staging or production, explicitly selected by deployment                                                                              |
| VITE_SENTRY_ORIGIN      | Exact HTTPS deployment origin without trailing slash. A production artifact at another origin stays silent.                           |
| VITE_SENTRY_RELEASE     | Full lowercase 40-character Git SHA of the built revision                                                                             |

Development and test modes stay off. Production Actions uses public repository variables
FRONTEND_SENTRY_DSN and FRONTEND_SENTRY_ORIGIN and the push SHA. Candidate builds use
reserved .invalid hosts. For staging, supply the four build values separately on the
approved staging build, with the SHA from git rev-parse HEAD on the clean checkout.
Do not promote a staging build to production. Restrict connect-src to the approved ingest
origin if needed. Never use an admin token in Vite, Docker, source or public artifacts.

Maps and uploads remain off. No frames are sent, so maps alone would provide no resolution.
Future work needs approved static frame locations and a trusted release-only
[private upload](https://docs.sentry.io/platforms/javascript/sourcemaps/uploading/vite/)
with matching artifacts, restricted secret, and map removal before packaging. Never upload
from PR jobs or serve maps publicly.

## Administrator checklist and staging proof

Ask Nargess to confirm the organization, dedicated frontend project, environment names,
on-call recipients, retention and severity thresholds. In Alerts or Monitors select the
frontend project and production environment, filter service=frontend and route to the
approved team integration. Create these proposed rules only with approval and within
existing plan capabilities.

| Rule       | Condition                                                                      | Delivery limit                |
| ---------- | ------------------------------------------------------------------------------ | ----------------------------- |
| New        | Issue first seen, error level                                                  | Once per issue per hour       |
| Regression | Resolved issue returns, error level                                            | Once per issue per hour       |
| Spike      | At least 20 error events in 5 minutes and twice the previous comparable window | Once per 30 minutes           |
| Critical   | One fatal root failure                                                         | Once per issue per 15 minutes |

Use a separate staging-only test recipient. If combined thresholds are unavailable,
agree on a volume threshold with Nargess before activation. Avoid duplicate notifications
and review first-seen behavior if environments share issue history.

1. Build the reviewed SHA for the approved staging origin with synthetic accounts only.
   Confirm project, IP controls and a temporary staging-only alert for one runtime
   event in five minutes. Record the test window and enable the Network panel.
2. On staging only, in DevTools run
   `setTimeout(() => { throw new RangeError('synthetic staging check') }, 0)`.
   No debug entry point ships. Confirm one accepted envelope and inspect every field.
3. Open the event in the frontend project. Verify staging, SHA, runtime, RangeError and
   the allowlist above. Check absence of the synthetic message, URL, stack, user, IP
   and secrets. Verify the test notification with its recipient.
4. Remove the temporary rule. Record sanitized evidence, event reference, time and
   reviewer. Stop and disable delivery on any discrepancy. Live evidence is pending.

## Evidence and open dependencies

Actions measured the production output on Ubuntu 24.04 with Bun 1.4.4 and Node 26.13.0.
The [#84 build](https://github.com/Bored-ir/Frontend/actions/runs/51934787273/job/160571777213)
finished before that run was superseded. The [combined build](https://github.com/Bored-ir/Frontend/actions/runs/51935009662/job/160572544947)
used a temporary Git merge tree of the same application code at 45f1c6b and
[#83 at 19f5e75](https://github.com/Bored-ir/Frontend/actions/runs/51927751284).
Both monitoring builds used synthetic staging settings. All values are gzip bytes from
scripts/bundle-budget.ts, including deferred chunks.

| Category    |    #83 |    #84 | Combined |  Limit | Combined remaining |
| ----------- | -----: | -----: | -------: | -----: | -----------------: |
| Initial JS  | 119493 | 121083 |   121036 | 150000 |              28964 |
| Initial CSS |  15547 |  15547 |    15547 |  21000 |               5453 |
| Total JS    | 433155 | 431653 |   439951 | 445000 |               5049 |
| Total CSS   |  43935 |  43545 |    43935 |  45000 |               1065 |

Against #83 the monitoring integration added 1543 initial and 6796 total JS bytes.
CSS was unchanged. The combined check measured assets only. Recheck after integration
if either application revision changes.

Backend develop 17c11d5 has JSON logging (PRs #21 and #52). No Sentry wiring was evident
in config/settings.py, config/test_settings.py, requirements.txt, .env.example or the
deployment script. A read-only scan of all advertised branch tips found no Sentry references
in Python, Markdown, text requirements, YAML workflows, shell scripts or example files.
No Sentry PR surfaced in the repository search. Private deployment
settings and actual delivery could not be verified. Ask the backend owner for a deployed
revision, redacted configuration evidence and test event before accepting the card status.
No project, recipient or shared backend DSN has been assumed.
