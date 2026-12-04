# Full-height sidebar design exploration

This user-requested design gallery lives at `/ui-kit-sidebars`, alongside `/ui-kit` and
`/ui-kit-glass`. Start it with `bun run dev`, open `/ui-kit` and select **Sidebar designs** in
the header. The default `/` experience remains `/ui-kit`.
No dependency, backend endpoint, product route or production navigation was added or replaced.

## Reference and scope

All six supplied `Design-references/` images were inspected before implementation. They contain
different brands and navigation sets. `original 3.png` matches the repository's KarBoard kit,
so its purple board mark, Core Team workspace, Dashboard, Sprints, Trello Board, Burndown Chart,
Retrospective, Settings and Sarah Chen profile anchor the exploration. The kit's Graphite Sunset
palette, typography and inline icon conventions remain the foundation. The glass/compact
inspirations inform surface treatment and layout rather than introducing their different brands.

This checkout has no production sidebar, product destinations, account actions, billing flow or
agreed API contract. The gallery supplies explicitly isolated sample data and local interactions;
it does not claim backend integration or approved Figma presentation. Choosing a variation and
obtaining product/Figma/API approval remain human work before product integration. No upgrade or
promotion flow is invented from another reference's billing section.

## Five configurations

| Configuration                 | Geometry     | Distinct treatment                                                                                           |
| ----------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| Minimal Sidebar (`minimal`)   | 264px        | Full-height surface, muted purple selection, integrated profile.                                             |
| Layered Surfaces (`layered`)  | 264px        | Outer shell, raised workspace tile, inset navigation well, separate profile card.                            |
| Glass Sidebar (`glass`)       | 264px        | Shared glass-kit panel, 24px blur, reflective edges, frosted controls and a gradient scene; opaque fallback. |
| Compact Rail (`compact`)      | 76px / 272px | Icon rail, focus/hover tooltips and explicit expansion; stable toggle retains keyboard focus.                |
| Workspace Context (`context`) | 280px        | Named groups, accent selection rail, current sprint and caller-supplied task-completion summary.             |

All versions run from the top to the bottom of the preview workspace, with no outer inset,
rounded shell or floating shadow, following the attached sidebar on `feature/sprint-board`
(the board reference available in this checkout). A logical end border separates navigation from
content; Persian/RTL places the sidebar on the right. Sidebar height follows its container;
navigation scrolls if space is constrained. The showcase uses a 736px-high workspace scene.
Desktop preview uses available width. Mobile preview caps it at 390px; below 720px the read-only
board canvas is hidden and the sidebar stays attached to the starting edge at its actual width.

## Interaction and accessibility

- Switch designs without losing workspace, active destination or theme. The header's **Light mode** /
  **Dark mode** button previews both palettes across all five designs, menus and profile dialogs.
  The initial theme follows the saved UI-kit preference or system color scheme; `?theme=light`
  and `?theme=dark` override it. URL parameters retain variant, theme, view, workspace, direction
  and preview viewport; reload and Back/Forward restore these options.
- Workspace menus use the existing `DropdownMenu`: arrows, Home/End, Enter, Escape and focus return.
  Switching between the two sample workspaces replaces their sprint name and completion values.
- Account menus open a read-only sample profile using the kit `Modal` or select Settings locally.
  Sign out is explicitly disabled because no authentication contract exists.
- Compact links retain accessible names and native href behavior, including modified clicks.
  Use the panel button with pointer, Enter or Space to expand/collapse. Navigation hierarchy,
  workspace and account actions remain available in both states.
- The Persian/RTL switch translates the sidebar and scene, sets `lang`/`dir`, aligns portaled menus
  and isolates English identities/sprint labels. The gallery controls remain English/LTR.
- Visible focus, a skip link, `aria-current`, named groups, an accessible progress bar and reduced
  motion support complement native links/buttons and the kit's overlay behavior.

The selected theme is temporarily applied at the document root so kit utility aliases and body-portaled
dialogs resolve consistently. The previous theme is restored on unmount; the stored user preference
is never overwritten. All sidebar configuration and sample state remain caller-owned.

## Reuse and review

Shared code is in `src/shared/ui/navigation/`. `FloatingSidebar` takes typed groups/links, active ID,
brand, localized labels, workspace/profile menus, optional context and controlled compact state.
It contains no routes, sample users, API calls, permission assumptions, persistence or calculations
of burndown history. Production consumers must supply those decisions through the agreed contracts.

The gallery composition and sample fixtures live under `src/app/pages/sidebar-preview/`. It reuses
the kit's Button, DropdownMenu, Tooltip, Modal, Avatar/AvatarGroup, Badge, ProgressBar and TaskCard,
and extends its existing SVG set. Scoped CSS controls new navigation/frame layouts without altering
the kit's internal component DOM. The route and its styles are lazy-loaded.

The glass variant uses the same `glassPanelClass` as `/ui-kit-glass`: 42% white in light mode,
48% graphite in dark mode, 24px blur, 150% saturation and a diagonal sheen. Glass controls retain
their inset shadows. The outer shell uses the same square corners and single divider as the other
variants. Workspace/profile buttons use `surface="glass"`, and the sample profile opens a glass
modal. Its preview reuses the kit's gradient-and-orb backdrop so color remains visible through
the sidebar. Without backdrop-filter support, existing glass tokens supply opaque fallback fills.

See [verification](../testing.md), [architecture](../frontend-architecture.md) and
[asset provenance](../assets.md). These local gallery checks do not establish integrated login,
server authorization, screen-reader certification or product design approval.
