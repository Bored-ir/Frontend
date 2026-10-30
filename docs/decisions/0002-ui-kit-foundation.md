# ADR 0002: KarBoard UI kit foundation

- Date: 2026-10-29
- Status: Accepted for shared UI foundation; product screens remain pending FS/API work.

## Context

Peer-review work requires shared colors, typography, spacing, buttons, form fields, cards, modals,
dropdowns and feedback before feature screens. The designer supplied a Figma file
(`Karboard_frontend`) and light/dark kit artboards (Warm Stone / Graphite Sunset). No icon/font
packages were required for the first kit pass.

## Decision

- Encode semantic tokens in `src/app/styles/global.css` with `data-theme="light|dark"`.
- Lock Figma-aligned geometry in `src/shared/config/ui-kit-sizes.ts` (kit button ~38px, kit input
  ~36px, auth field ~44px, modal max 400/480/720 with content-driven height and scrollable body,
  toasts with auto height/wrapping, showcase content ~1024px).
- Place reusable controls under `src/shared/ui/{primitives,overlays,feedback}` only. Feature pages
  import those modules directly (e.g. login imports `Button`); they must not fork kit styles.
- Prefer native HTML elements, logical CSS where practical, kit focus rings, Escape-to-close overlays
  and modal focus return without adding a second UI framework.
- Keep a single temporary demo at `src/app/pages/UiKitDemoPage.tsx` for demonstration/testing. It is
  not a product screen. Product routing stays reserved until real screens arrive.
- Keep system font stack tokens for now; self-hosted WOFF2 with Persian/Latin glyphs remains a later
  asset decision once product typography is finalized.

## Audit extension (2026-10-30)

The user authorized the repair-and-extension plan in `docs/product/ui-kit-audit.md`. The kit now
also has `charts/` and `compositions/`, two shared-example galleries and a CSS/TypeScript geometry
check. Single-line fields consistently use 398×44 nominal geometry. Semantic text/fill colors are
separate, glass tokens have opaque fallbacks, and contrast repairs adjust the dark primary fill
and danger fill without introducing another brand palette. Dialogs use native modal interaction
scope with shared nested popup placement. No package, product route or API contract was added.
