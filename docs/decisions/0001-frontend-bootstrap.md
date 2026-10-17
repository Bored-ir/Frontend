# ADR 0001: Minimal frontend foundation

- Date: 2026-10-17
- Status: Accepted for the requested scaffold; product integration remains pending.

## Context

The target directory contained no frontend files or initialized Git repository. The user supplied the
frontend policy and bootstrap prompt, authorized this root and requested a reviewable initial import.
FS, rubric originals, Figma, API contract and CI provider were not available.

## Decision

Use a standalone React/strict TypeScript/Vite frontend with Bun owning dependencies and an authoritative
text lockfile. Run Vite explicitly with Bun; use pinned Node for the testing/lint/type tools. Use the
Tailwind v4 Vite plugin and CSS import instead of legacy Tailwind/PostCSS configuration. Pin compatible
stable direct packages; TypeScript 6.0.3 satisfies typescript-eslint's supported peer range, while the
latest TypeScript 7 does not. Pin Node types to its selected major.

Render one semantic Persian/RTL readiness shell with neutral system typography. Reserve the exact
nine feature domains and 67 leaves in a manifest; populate only actual infrastructure. Avoid optional
router/cache/forms/chart/drag/icon libraries. Keep tests small: shell semantics, production browser
behavior and meaningful Git safeguard regressions. Use portable Bun scripts and built-in filesystem,
process and Git APIs for orchestration/hygiene.

## Consequences

The repository is ready for design/contract-led feature work once external inputs arrive. Reservations
are not implementations. Browser provisioning, supported browser OS, real product E2E, client error
reporting and the provider-specific CI adapter remain explicit prerequisites. No backend or deployment
architecture is selected, and no service account is created. The maintainer owns Git initialization,
review and initial commit. The supplied policy remains byte-identical.
