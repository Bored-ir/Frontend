# Direct dependency register

Reviewed 2026-10-30. Owner for every entry: frontend maintainers; main/toolchain/UI-kit preparation
(no issue ID supplied). The foundation supplies the baseline package choices; Sprint Board additions
were reviewed on 2026-11-06 and are documented below. All 28 direct packages below are exact pins from the official npm
registry, with upstream identity/license/engine/peer metadata reviewed. The table is machine-checked by
`check:hygiene`; transitive inventory belongs to `bun.lock`.
Reviewed 2026-11-04. Owner for every entry: frontend maintainers; main/toolchain/UI-kit preparation
plus login-page motion (no issue ID supplied). All 28 direct packages below are exact pins from the
official npm registry, with upstream identity/license/engine/peer metadata reviewed. The table is
machine-checked by `check:hygiene`; transitive inventory belongs to `bun.lock`.

## Package decisions

| Package                       | Version | Kind    | Use / missing capability and alternative                                                                                                                                                                                            | License    | Costs / removal                                                                  | Official metadata                                                                           |
| ----------------------------- | ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `motion`                      | 14.9.1  | runtime | `src/features/auth/components/login/*`. Login page wave/board/form motion with reduced-motion support; CSS alone would duplicate layout animation/orchestration. Official Motion for React (`motion/react`); peers accept React 19. | MIT        | Shipped animation runtime; remove with login marketing animations if unused.     | [Identity, peers and license](https://registry.npmjs.org/motion/14.9.1)                     |
| `react`                       | 19.3.1  | runtime | `src/app/App.tsx`. Component rendering required by the baseline; native DOM alone would abandon the chosen stack.                                                                                                                   | MIT        | Shipped runtime; remove only with a renderer migration.                          | [Identity, peers and license](https://registry.npmjs.org/react/19.3.1)                      |
| `react-dom`                   | 19.3.1  | runtime | `src/main.tsx`. React browser mounting; no second renderer is needed.                                                                                                                                                               | MIT        | Shipped runtime; tied to React and its exact peer.                               | [Identity, peers and license](https://registry.npmjs.org/react-dom/19.3.1)                  |
| `@eslint/js`                  | 10.0.1  | dev     | `eslint.config.js`. Official recommended JS rules used directly; copying rule lists would drift.                                                                                                                                    | MIT        | Dev-only rule configuration, paired with ESLint 10.                              | [Identity, peers and license](https://registry.npmjs.org/@eslint/js/10.0.1)                 |
| `@playwright/test`            | 1.64.1  | dev     | `playwright.config.ts`, `tests/e2e/bootstrap.spec.ts`. Required browser runner with artifacts; Bun wrapper owns Vite lifecycle; jsdom cannot verify production CSS/RTL.                                                             | Apache-2.0 | Dev-only; browser/video downloads are large, ignored and provisioned separately. | [Identity, peers and license](https://registry.npmjs.org/@playwright/test/1.64.1)           |
| `@tailwindcss/vite`           | 4.3.3   | dev     | `vite.config.ts`. Official v4 integration; separate PostCSS/CLI pipeline would overlap.                                                                                                                                             | MIT        | Dev-only CSS processing; native Tailwind/Oxide and Lightning CSS transitives.    | [Identity, peers and license](https://registry.npmjs.org/@tailwindcss/vite/4.3.3)           |
| `@testing-library/dom`        | 10.4.2  | dev     | Testing Library React peer and accessible queries. Required nonoptional peer of React Testing Library; not a second component framework.                                                                                            | MIT        | Dev-only accessible DOM query implementation.                                    | [Identity, peers and license](https://registry.npmjs.org/@testing-library/dom/10.4.2)       |
| `@testing-library/jest-dom`   | 7.0.1   | dev     | `tests/setup.ts`, component assertions. Actually used visible/accessibility matchers; raw assertions would duplicate DOM semantics.                                                                                                 | MIT        | Dev-only matchers via Vitest integration; Jest itself is not installed.          | [Identity, peers and license](https://registry.npmjs.org/@testing-library/jest-dom/7.0.1)   |
| `@testing-library/react`      | 16.3.3  | dev     | `src/app/App.test.tsx`, `tests/setup.ts`. Accessible React rendering assertions; hand-written DOM mounting/cleanup would duplicate it.                                                                                              | MIT        | Dev-only helpers; no interaction helper needed for a static shell.               | [Identity, peers and license](https://registry.npmjs.org/@testing-library/react/16.3.3)     |
| `@types/bun`                  | 1.4.4   | dev     | Portable Bun orchestration scripts. Types for Bun.spawn/version and runtime APIs; Node types alone are insufficient.                                                                                                                | MIT        | Dev-only declarations matching Bun 1.4.4.                                        | [Identity, peers and license](https://registry.npmjs.org/@types/bun/1.4.4)                  |
| `@types/node`                 | 26.6.6  | dev     | Tooling TS project. Node APIs used by scripts and tests; aligned with the selected Node 26 LTS runtime.                                                                                                                             | MIT        | Dev-only declarations; no runtime implementation.                                | [Identity, peers and license](https://registry.npmjs.org/@types/node/26.6.6)                |
| `@types/react`                | 19.3.0  | dev     | Application TS project. React component/JSX type declarations; no casts or local declarations replace this safely.                                                                                                                  | MIT        | Dev-only declarations matching React 19.                                         | [Identity, peers and license](https://registry.npmjs.org/@types/react/19.3.0)               |
| `@types/react-dom`            | 19.3.0  | dev     | `src/main.tsx` type checking. Browser renderer declarations and required React type peer.                                                                                                                                           | MIT        | Dev-only declarations matching React DOM 19.                                     | [Identity, peers and license](https://registry.npmjs.org/@types/react-dom/19.3.0)           |
| `@vitejs/plugin-react`        | 6.1.2   | dev     | `vite.config.ts`, `vitest.config.ts`. React JSX and Fast Refresh integration; manual transforms would duplicate Vite integration.                                                                                                   | MIT        | Dev-only transforms; optional compiler/Babel peers are not selected.             | [Identity, peers and license](https://registry.npmjs.org/@vitejs/plugin-react/6.1.2)        |
| `eslint`                      | 10.13.0 | dev     | `eslint.config.js`, lint script. Required code correctness checks; formatting belongs to Prettier.                                                                                                                                  | MIT        | Dev-only AST analysis; no runtime payload.                                       | [Identity, peers and license](https://registry.npmjs.org/eslint/10.13.0)                    |
| `eslint-config-prettier`      | 10.1.8  | dev     | `eslint.config.js`. Disables competing formatting rules; avoids maintaining conflicting rule exceptions.                                                                                                                            | MIT        | Dev-only config; no formatter duplication.                                       | [Identity, peers and license](https://registry.npmjs.org/eslint-config-prettier/10.1.8)     |
| `eslint-plugin-react-hooks`   | 7.1.1   | dev     | `eslint.config.js`. React hook correctness for authorized React foundation/future components; core ESLint lacks these rules.                                                                                                        | MIT        | Dev-only rules; removing weakens React correctness checks.                       | [Identity, peers and license](https://registry.npmjs.org/eslint-plugin-react-hooks/7.1.1)   |
| `eslint-plugin-react-refresh` | 0.5.7   | dev     | `eslint.config.js`. Checks safe component exports for Vite Fast Refresh; core ESLint does not know HMR boundaries.                                                                                                                  | MIT        | Dev-only rules; tied to React development workflow.                              | [Identity, peers and license](https://registry.npmjs.org/eslint-plugin-react-refresh/0.5.7) |
| `globals`                     | 17.13.0 | dev     | `eslint.config.js`. Canonical browser/Node globals consumed by flat config; avoids hand-maintained environment lists.                                                                                                               | MIT        | Dev-only data; no runtime bundle.                                                | [Identity, peers and license](https://registry.npmjs.org/globals/17.13.0)                   |
| `jsdom`                       | 30.1.3  | dev     | `vitest.config.ts`. DOM environment for component semantics; browser E2E is a separate responsibility.                                                                                                                              | MIT        | Dev-only DOM emulation; optional native canvas is unused.                        | [Identity, peers and license](https://registry.npmjs.org/jsdom/30.1.3)                      |
| `prettier`                    | 3.9.10  | dev     | `.prettierrc.json`, format scripts. Required deterministic formatting; ESLint owns correctness only.                                                                                                                                | MIT        | Dev-only formatter; excludes only generated/local content and supplied policy.   | [Identity, peers and license](https://registry.npmjs.org/prettier/3.9.10)                   |
| `tailwindcss`                 | 4.3.3   | dev     | `src/app/styles/global.css`. Required utility CSS and source detection; no second CSS framework.                                                                                                                                    | MIT        | Generated CSS ships; package code is build-only.                                 | [Identity, peers and license](https://registry.npmjs.org/tailwindcss/4.3.3)                 |
| `typescript`                  | 6.0.3   | dev     | `tsconfig.*.json`, `scripts/typecheck.ts`. Required strict static checking; 6.0.3 fits the linter peer range (<6.1).                                                                                                                | Apache-2.0 | Dev-only compiler; removing loses the strict gate.                               | [Identity, peers and license](https://registry.npmjs.org/typescript/6.0.3)                  |
| `typescript-eslint`           | 8.72.1  | dev     | `eslint.config.js`. TS-aware parser/recommended checks; JS parsing alone cannot lint TypeScript.                                                                                                                                    | MIT        | Dev-only parser/rules; no competing TS parser package declared.                  | [Identity, peers and license](https://registry.npmjs.org/typescript-eslint/8.72.1)          |
| `vite`                        | 8.3.5   | dev     | Development, build and preview scripts. Required dev server/HMR/bundler; replacing it with Bun bundling would violate the baseline.                                                                                                 | MIT        | Dev-only; native Rolldown/Oxc platform packages, no hosting service.             | [Identity, peers and license](https://registry.npmjs.org/vite/8.3.5)                        |
| `vitest`                      | 5.0.5   | dev     | `vitest.config.ts`, component and hygiene tests. Required runner with Vite-compatible transforms; Bun test would substitute the specified runner.                                                                                   | MIT        | Dev-only runner; no coverage/UI plugin installed.                                | [Identity, peers and license](https://registry.npmjs.org/vitest/5.0.5)                      |

## Directory dependencies — 2026-11-14

Owner: frontend maintainers / KarBoard directory request (no issue number supplied). Two runtime
packages are added; existing motion/React/UI-kit tools are retained. No second HTTP, state, form,
date or UI library is introduced.

| Package                 | Version | Kind    | Use / justification and alternatives                                                                                                                                                                                                          | License | Costs / removal                                                                                                                                                     | Official metadata                                                                          |
| ----------------------- | ------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `@tanstack/react-query` | 5.107.1 | runtime | `app/providers/ApiProvider.tsx`, catalog/profile/home queries: account-scoped server caching, cancellation and mutation invalidation. Native fetch alone would require a complex cache; Redux/Zustand and another query client would overlap. | MIT     | Ships query runtime plus query-core 5.107.1; no service, native binary or install lifecycle scripts. Removing requires replacing hooks/provider and cache behavior. | [Identity and React 18/19 peers](https://registry.npmjs.org/@tanstack/react-query/5.107.1) |
| `zod`                   | 4.6.7   | runtime | Catalog/home/profile/auth adapter schemas and create payload validation. TypeScript casts cannot validate runtime data; manual validators would duplicate a schema system. No additional form library.                                        | MIT     | No runtime dependencies, native binaries or install lifecycle scripts. Replacing requires rewriting schemas and boundary tests.                                     | [Identity and license](https://registry.npmjs.org/zod/4.6.7)                               |

Official registry identity/license/peers/scripts and resolved transitive changes were reviewed on
2026-11-14. React Query supports React 18/19; Zod 4 is stable and documents TS >=5.5 with strict mode.
See [TanStack installation](https://tanstack.com/query/latest/docs/framework/react/installation),
[cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation),
and [Zod requirements](https://zod.dev/). Both fit the existing React 19 / TypeScript 6 / Vite 8 / Bun
1.4.4 setup. Actual build/test measurements are in [testing](testing.md).

`bun audit --json` on 2026-11-14 reported the existing moderate transitive minimatch advisory
[GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249). It is in the existing tooling
graph and outside these two new packages; no broad/forced update or override is applied. This is a
known advisory, not a completed clean audit. Windows/macOS execution of the new feature is unverified.

## Sprint Board drag and drop — 2026-11-06

Owner: frontend maintainers / user-authorized Sprint Board refinement (no issue ID supplied).
There was no installed drag solution. Native HTML drag alone does not cover touch, keyboard,
activation thresholds, announcements and scroll management; implementing these from scratch would
add substantial interaction code. Legacy dnd-kit needs several packages and is superseded by the
current React adapter. Pragmatic drag and drop would need additional touch/keyboard integration.
The current dnd-kit adapter supplies those behaviors together.

| Package              | Version | Kind    | Using files / justification                                                                                                                                                                                                                                    | License | Costs / removal                                                                          | Official metadata                                               |
| -------------------- | ------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `@dnd-kit/react`     | 0.5.3   | runtime | `BoardDragProvider.tsx`, `BoardDragTargets.tsx`: one drag context and sortable/droppable hooks for cards, desktop columns and mobile status tabs.                                                                                                              | MIT     | Lazy board runtime only; remove the adapter/targets plus manifest/lock entries together. | [Registry](https://registry.npmjs.org/@dnd-kit/react/0.5.3)     |
| `@dnd-kit/dom`       | 0.5.3   | runtime | The same files directly configure pointer activation, keyboard sorting, feedback and accessibility; declare this import explicitly even though the React adapter also depends on it.                                                                           | MIT     | Shares the adapter's dependency graph; no additional framework or service.               | [Registry](https://registry.npmjs.org/@dnd-kit/dom/0.5.3)       |
| `@dnd-kit/collision` | 0.5.3   | runtime | `BoardDragTargets.tsx`: pointer intersection ensures empty lists accept a card under the pointer even when its preview overlaps a neighboring card. Direct declaration of an already shared transitive module; keyboard target navigation stays library-owned. | MIT     | Same resolved graph; no extra transitive packages or service.                            | [Registry](https://registry.npmjs.org/@dnd-kit/collision/0.5.3) |

- Official registry identity/repository, MIT licenses and publication date (2026-10-31) checked on
  2026-11-06. React peer range is `^18.0.0 || ^19.0.0` for both React and React DOM, covering the
  installed 19.3.1. Packages contain typed ESM/CJS exports, no install/postinstall hooks or native
  binaries. No trusted lifecycle scripts were added. Bun 1.4.4 installation and Vite/strict TS/browser
  verification use the existing stack. Windows/macOS execution and non-Chromium browsers are unverified.
- Lockfile adds six dnd-kit modules at 0.5.3, `@preact/signals-core` 1.14.5 and `tslib` 2.8.1; there is
  no overlapping drag library. The signals package is internal state, not another UI renderer.
- [Official sortable guidance](https://dndkit.com/react/hooks/use-sortable/),
  [multi-list guidance](https://dndkit.com/react/guides/multiple-sortable-lists/) and
  [sensor guidance](https://dndkit.com/react/guides/sensors/) informed the integration. React retains
  DOM ownership: the adapter's DOM-reparenting optimistic plugin is omitted, keyboard sorting remains,
  and the reducer writes explicit order only after a successful drop. The library owns drag feedback,
  sensors, collisions, scroll and announcements. No helper package or custom sensor is required.
- `bun audit --json` on 2026-11-06 reported existing dev-tool transitive `minimatch` 10.2.6,
  [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), moderate. `bun why minimatch`
  locates it under ESLint/typescript-eslint; its lock entry predates these additions. No dnd-kit
  advisory was reported by this registry audit. Independent OSV queries succeeded for four internal
  dnd-kit modules but failed for the React and DOM modules; a complete independent OSV check is unavailable.
  No unrelated tooling upgrade or forced override was applied.
- Actual bundle sizes and verification are recorded in [testing](testing.md). The interaction capability
  adds runtime payload; no performance gain or performance score is claimed. No account, paid service,
  network transport or persistence is introduced.

## Compatibility and supply-chain review

- [Vite requirements](https://vite.dev/guide/) and registry peers support the pinned Node/Vite/React plugin combination. Vite is explicitly invoked with Bun, as described in [Bun’s Vite guide](https://bun.com/docs/guides/ecosystem/vite).
- [Tailwind’s v4 Vite integration](https://tailwindcss.com/docs/installation/using-vite) uses `@tailwindcss/vite` plus the CSS import. The selected plugin declares Vite 8 support. No PostCSS/autoprefixer/legacy config is installed.
- typescript-eslint 8.72.1 declares TypeScript >=4.8.4 <6.1.0 and ESLint 8/9/10. TypeScript 7.0.2 was deliberately rejected; 6.0.3 satisfies the peer range. React hooks/refresh rules declare ESLint 10 support. [Official linter setup](https://typescript-eslint.io/getting-started/) informs the flat config.
- [Vitest](https://vitest.dev/guide/) and jsdom metadata explicitly accept Node >=26 and Vite 8. Node 26.13.0 is selected from the official LTS release index; Node 27 is an alpha and was excluded. Node type declarations now match the Node 26 line. Testing Library peers accept React/DOM 19 and DOM Testing Library 10. Optional canvas, UI, coverage and user-event packages remain unnecessary.
- [Playwright prerequisites](https://playwright.dev/docs/intro) require browser/system binaries. The current setup targets Windows x64; browser evidence must name the actual browser. The config supports pinned Chromium by default or an explicit installed Chrome/Edge channel.
- All direct license identifiers (MIT or Apache-2.0 as listed) were rechecked from registry metadata on 2026-10-30. This is metadata review, not a full transitive license/legal audit. Native/transitive code still needs normal review; lockfile resolution does not prove supply-chain safety.
- `trustedDependencies: []` opts out of implicit lifecycle-script trust. No package install script was required during this installation. Platform-specific Rolldown/Oxc, Tailwind Oxide and Lightning CSS are resolved through official registry optional packages; inspect lock changes when changing OS/architecture. No global package or paid service is added.
- `bun audit --json` completed with exit 0 and `{}` on 2026-10-30: no known registry advisories reported for this resolved graph at that time. This is not a guarantee against undisclosed vulnerabilities. Local audit evidence is excluded from the commit candidate.

## Actual verification

Current installation, check results and production sizes are recorded in [testing](testing.md).
The earlier Linux bootstrap evidence there is historical; consult the dated Windows preparation
entry for this update. macOS execution remains unverified. Browser assets and Node/npm/Bun toolchains
are local development costs, excluded from the runtime bundle. No service/account cost is introduced.
Changes/removals must update code/config, manifest, lockfile and this register together.

## 2026-10-30 toolchain update

The selected stable updates are Bun 1.4.4, Vite 8.3.5, typescript-eslint 8.72.1 and matching Bun/Node
types. Other direct packages already match their stable registry tags. TypeScript 7.0.2 is available
but incompatible with the linter's `<6.1` peer range; retain 6.0.3 rather than overriding the peer.
The existing Bun lockfile is updated in place with the pinned package manager.

Node 26.13.0 LTS and npm 12.2.1 are pinned in the runtime manifest. npm is installed as a portable
toolchain utility, not a project dependency or a second dependency manager. The Windows bootstrap
verifies the official Node archive checksum and registry integrity for npm and the official
`@oven/bun-windows-x64` binary package. These files stay in ignored `.local/toolchain/`.

## Sprint Board API integration — 2026-11-12

Owner: frontend maintainers / user-requested Sprint Board integration (no issue ID supplied).
The previous dependency graph had no server-state cache or runtime schema library. TanStack Query v5
and Zod are explicitly required for this task. Native Fetch supplies HTTP; no HTTP package is added.
No additional state, schema, generation or mocking library is installed.

| Package                 | Version | Kind    | Using files / justification                                                                          | Alternatives / overlap                                                                                        | License | Costs / removal                                                                                                                   | Official compatibility / identity                                                                                                                                                                         |
| ----------------------- | ------- | ------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@tanstack/react-query` | 5.107.1 | runtime | `ApiProvider`, `query-client`, `useBoardQueries`: server cache, cancellation, mutations/invalidation | Reducer remains demo-only; handwritten caching would duplicate complex behavior; SWR/Redux/Zustand prohibited | MIT     | Query core transitive; app provider and board runtime. Remove provider/hooks and package together. No paid service/native binary. | [Registry](https://registry.npmjs.org/@tanstack/react-query/5.107.1), [v5 docs](https://tanstack.com/query/v5/docs/framework/react/overview); React and types peers `^18` or `^19` include installed 19.3 |
| `zod`                   | 4.6.7   | runtime | `board-schemas`, request validation, ISO date-time form validation                                   | TS alone cannot validate network data; another validator prohibited; no overlapping validator                 | MIT     | Runtime validation on consumed endpoints only. Remove schemas/parsing/form checks together; no paid service/native binary         | [Registry](https://registry.npmjs.org/zod/4.6.7), [official docs](https://zod.dev/api)                                                                                                                    |

Registry identities, licenses, peers, scripts and latest stable metadata checked 2026-11-12. Neither
new package has an install/postinstall script; trustedDependencies remains empty. Direct versions
are exact and Bun owns the manifest/lock change. Frozen installation succeeds on Bun 1.4.4, Node
26.13.0, Linux. Type/build/browser results and bundle measurements are recorded in testing.md;
Windows/macOS and other engines are unverified. No broad upgrades or overrides were made.

`bun audit` on 2026-11-12 reports one existing moderate advisory for minimatch 10.2.6 through ESLint /
typescript-eslint ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)). No new
package was named in that result. This is a failed advisory check, not a clean audit. Fixing that
existing tooling path requires a focused compatibility update outside this API integration diff.

## Sprint Board stability and bundle follow-up — 2026-11-12

Owner: frontend maintainers / user-requested Sprint Board improvements (no issue ID supplied).
This review supersedes the integration entry's suggestion of a routine lint-chain update.
`bun audit --json` still reports **GHSA-g3hv-75wg-m249**, moderate, for minimatch 10.2.6.
The [reviewed advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) affects
`>=7.0.0 <11.0.1`; the first patched release is **11.0.1**. It describes glob-pattern amplification
at optimization level 2, resulting in excessive CPU/memory use. The installed paths from
`bun why minimatch` are all development tooling:

| Consumer                                                         | Installed version | Allowed minimatch |
| ---------------------------------------------------------------- | ----------------- | ----------------- |
| ESLint                                                           | 10.13.0           | `^10.2.5`         |
| `@eslint/config-array` through ESLint                            | 0.23.5            | `^10.2.4`         |
| `@typescript-eslint/typescript-estree` through typescript-eslint | 8.72.1            | `^10.2.2`         |

Official npm registry metadata checked 2026-11-12 also shows
[ESLint 10.14.0](https://registry.npmjs.org/eslint/10.14.0) using `^10.2.6`,
[config-array 0.23.5](https://registry.npmjs.org/@eslint/config-array/0.23.5) using `^10.2.4`, and
[typescript-estree 8.72.2](https://registry.npmjs.org/@typescript-eslint/typescript-estree/8.72.2)
using `^10.2.2`. Latest stable typescript-eslint is 8.72.2. None permits the patched major.
A patch/minor update of those parents therefore cannot remove the advisory. A transitive update
within the existing ranges also cannot reach the fix. No ineffective parent update, direct
minimatch dependency, prerelease, downgrade, forced override or broad upgrade was introduced.

**Blocker:** upstream compatible dependency ranges/backport, or a separately reviewed major-version
override/toolchain decision with glob-behavior compatibility evidence. The advisory remains open;
passing lint does not resolve it. Direct pins and the API integration's manifest/text lockfile changes
are preserved exactly. No dependency was added or upgraded during this follow-up. Frozen installation
passes with Bun 1.4.4; advisory verification remains failed and must not be called a clean audit.

Zod 4.6.7 now uses its supported `zod/mini` export in board schemas/adapters and task date validation.
The [official Mini documentation](https://zod.dev/packages/mini) describes the functional,
tree-shakable API. This reuses the same package, owner, MIT license and runtime role; no parallel
validator or dependency graph is introduced. Constraints, strict write objects, response parsing,
error field paths, integer checks, offsets and localized form copy are retained. Mini's generic
internal issue messages are not displayed as form feedback. Removing this optimization means
switching those imports/schema constructors back together. No install scripts, native binaries,
service cost or platform requirements change. Actual production and route-loaded byte reductions,
unit/schema/browser verification and remaining integration limits are in [testing](testing.md).
