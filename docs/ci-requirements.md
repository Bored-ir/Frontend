# Frontend CI

[The workflow](../.github/workflows/frontend.yml) runs on pull requests, pushes to `develop` or
`main`, and merge queues. The stable job name for branch rules is **Frontend checks**. It is
implemented and has hosted runs. The latest inspected
[develop run](https://github.com/Bored-ir/Frontend/actions/runs/43309887499) failed at formatting;
hosted verification of the stabilization diff requires a subsequent human-authorized push/run.
The origin is [Bored-ir/Frontend](https://github.com/Bored-ir/Frontend).

## Required job

The Ubuntu 24.04 runner uses read-only repository permissions, no persisted checkout credentials,
a 15-minute timeout, and actions pinned to full commit IDs. It performs:

1. A full-history checkout of the candidate, including the pull-request merge candidate.
2. Node setup from `.node-version` and Bun setup from `package.json`: currently Node 26.13.0 and
   Bun 1.4.4. The aggregate rejects runtime mismatches. Bun owns package installation.
3. `bun install --frozen-lockfile`.
4. `bun run test:e2e:install --with-deps` for the locked Playwright Chromium, video helper and
   supported Linux system libraries. Failed provisioning fails the job; no browser override or
   test skipping is configured in CI.
5. `bun run check`: format, lint, unit/tooling tests, strict types/build, browser tests, dependency
   and artifact hygiene, plus required integration history validation.
6. On failure, retention of only `playwright-report/` and `test-results/` for seven days. Tests
   use synthetic fixtures. Do not introduce private accounts/data into retained artifacts. No
   workspace archive, `.local/`, env files or toolchains are uploaded.

No dependency/browser cache is configured initially. Add one only with runtime/OS/lockfile or
Playwright identity and appropriate isolation. Deployment/backend infrastructure is outside this job.

## Candidate and history safeguards

The job always sets `HYGIENE_REQUIRE_HISTORY=1`, `HYGIENE_HEAD=github.sha` and `HYGIENE_BASE` to:

| Event            | Base                                               |
| ---------------- | -------------------------------------------------- |
| Pull request     | Actual target commit from `pull_request.base.sha`. |
| Merge queue      | `merge_group.base_sha`.                            |
| Integration push | The event's `before` commit.                       |

Values are environment variables, never interpolated into shell code. The guard resolves both
refs as commits, requires common history, and checks the candidate tree and every new commit,
including merge parents, for local handoffs. Add-then-delete handoff history fails. Missing refs
or an all-zero initial-push base fail instead of skipping history. A true initial import needs
separate human review; this repository already has a base commit. The frontend prefix is derived
from the Git root for nested-package correctness.

```text
bun run check:hygiene --base origin/develop --head HEAD --require-history
```

Uncommitted changes receive working-tree checks but are outside commit-history evidence. Direct
package records must match the manifest, competing lockfiles fail, and generated/local files are
excluded. Filename checks do not detect every secret.

## Maintainer activation and remaining integration

After a human submits and verifies the fixes, require `Frontend checks` for `develop`, `main`
and other integration/release branches. Require teammate approval and the team's bypass/push
restrictions. A read-only recheck on 2026-11-13 returned `protected: false` for `develop`, with no
required status contexts. The protection endpoint returned 403 (integration administration access
unavailable); ruleset listing returned 403 requiring a plan upgrade or public repository. Effective
rules could not be fully verified. A maintainer must resolve hosting/plan eligibility as necessary,
require this job plus at least one teammate approval, and verify enforcement. No settings were changed.
Humans retain submission,
approval, integration and release decisions.

Current browser tests cover UI-kit flows and intercepted, mocked auth requests. The three real
login → action → result flows still need
approved product/design inputs, an API/authentication contract and an isolated authorized backend.
Make those flows required integration checks with their services when available. Gallery success
cannot establish backend compatibility or server permissions.

## Action provenance

Official release/commit identities were checked on 2026-10-30. These are CI tools, with no additions
to the application dependency graph. Actions use the hosted runner's Node 24 action runtime;
application tools use the repository's exact Node/Bun pins.

| Action                    | Official release/commit                                                                                        | Responsibility                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `actions/checkout`        | [v7.0.1 / 3d3c42e](https://github.com/actions/checkout/commit/3d3c42e5aac5ba805825da76410c181273ba90b1)        | Candidate/history checkout, credentials not persisted. |
| `actions/setup-node`      | [v7.1.0 / 949feb2](https://github.com/actions/setup-node/commit/949feb2413d6458794dcd2491c4babbbce0c15c1)      | Exact Node; package-manager caching disabled.          |
| `oven-sh/setup-bun`       | [v2.2.0 / 0c5077e](https://github.com/oven-sh/setup-bun/commit/0c5077e51419868618aeaa5fe8019c62421857d6)       | Exact Bun from the manifest.                           |
| `actions/upload-artifact` | [v7.0.2 / cf430e0](https://github.com/actions/upload-artifact/commit/cf430e030ddbb5b0abf93d22962f4752f3646cd9) | Limited browser failure evidence.                      |

Review action pin changes against official sources and an actual workflow run. Local YAML checks
do not prove hosted execution, remote protection or supply-chain safety.
