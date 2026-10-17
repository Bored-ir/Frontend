# Provider-neutral CI requirements

The repository has a GitHub origin at [Bored-ir/Frontend](https://github.com/Bored-ir/Frontend).
No frontend workflow is included yet; required remote checks and branch protections need maintainer
verification/configuration. Add one frontend workflow with minimal permissions and pinned setup
actions/images. Deployment and backend infrastructure are outside this task.

Required job sequence from this standalone root (or an explicitly mapped frontend package):

1. Check out the candidate plus the complete integration base/head history needed below. Provision
   Bun 1.4.3 and Node 22.23.2, matching `package.json` and runtime files.
2. Run `bun install --frozen-lockfile`. Cache using runtime/OS/lockfile identity, without secrets.
3. Provision Playwright 1.64.1 Chromium and video helper with `bun run test:e2e:install`. Install required
   system libraries on an officially supported browser OS/image. Cache binaries by Playwright version.
4. Run `bun run check`: formatting, ESLint, unit/tooling regressions, typecheck/build, production E2E,
   then tree/artifact/dependency hygiene. Missing browsers or failed tests fail the required job.
5. Run the integration history guard with explicit fetched refs and `--require-history`, or use
   `HYGIENE_BASE`, `HYGIENE_HEAD` and `HYGIENE_REQUIRE_HISTORY=1` in the aggregate job environment.
6. Retain sanitized `playwright-report/` and `test-results/` on failure (screenshots, video, trace), with
   short artifact retention. Publish only `dist/` if build artifact retention is required. Never upload
   `.local/`, environment files, browser caches, handoffs or the entire working directory.

Example CLI for the history stage, replacing the placeholders with actual fetched refs:

```text
bun run check:hygiene --base <integration-base-ref> --head <candidate-head-ref> --require-history
```

The guard resolves refs as commits, rejects missing/inaccessible refs or absent history, checks the
candidate tree, and examines each new commit (including merge parents) for introduced/modified local
handoff paths. Add-then-delete history is rejected; deletion in the final tree is insufficient. It
calculates the frontend prefix from the Git root to avoid treating sibling workspace paths as owned.
The CI adapter must supply the actual integration base, fetch enough history and propagate failures.
A clean local tree without a requested range does not establish history cleanliness. Initial import
has no previous commit and must be reviewed as an initial import, without assuming `HEAD~1`.

Dependency records must match direct packages and versions; lockfiles may not compete. Run the agreed
advisory checks with network access and review actual findings; `bun audit` was used at bootstrap,
but it is not a substitute for license or code review. Artifact gates prohibit directory markers and
handoffs. Filename checks are a limited hygiene measure, not comprehensive secret detection.

Humans configure enforceable required status checks, protected integration/release branches, teammate
approval, issue/PR links and release decisions. Handoff retention, if separately requested, uses only
the dedicated branch/worktree workflow in `AGENTS.md`; no mergeable feature branch should contain
those notes. The bootstrap creates no branch, PR, merge, deployment or protection settings.
