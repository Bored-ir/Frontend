# Assets and licensing

## Google Material Symbols migration — 2026-12-16

UI icons use Google Material Symbols Outlined through the shared `MaterialSymbol` component and
the `Material Symbols Outlined` variable font served by Google Fonts. The stylesheet requests only
the glyph names used by the app. It uses FILL 0/1, weight 400, grade 0 and optical size 20 for a
consistent outline and selected filled states. This is an explicit runtime font CDN exception for
the requested Google icon system; the font is not self-hosted, so icon rendering requires access to
Google Fonts. Product controls carry their own localized accessible labels; decorative glyphs are
hidden from assistive technology. Directional controls use RTL-aware rotation where their meaning
changes with reading direction. Source: Google Fonts Material Symbols; Google licenses the icons
under Apache-2.0. The CSS API subsets by a sorted `icon_names` list to reduce the font response.

Replaced icons include the shared action/status/navigation set, home shortcuts and dynamic home
icons, workspace and board accent icons, favorites, calendar, burndown summary/access/export, retro
reaction/access/pin icons, header controls and auth feature icons. The KarBoard brand mark, avatar
initials, chart geometry, CAPTCHA artwork, and decorative illustrations are not icon glyphs and
remain as authored assets.

The Sprint Board uses the user-supplied `Design-references/board-page/sprint board collage.png`
as its visual specification. It remains byte-preserved, untracked and excluded from the bundle.
No photographic avatar, font, image or icon package was downloaded. Board avatars retain the kit's
initials fallback. Seven small locally authored navigation/action glyphs extend the existing SVG set.
Existing semantic palette tokens supply all new gradients, glass surfaces and state colors. The
reference's tiny raster text and unavailable font/photo originals limit exact asset matching.

No downloaded images, logos, fonts or third-party visual assets are installed. The kit uses
system fonts, locally authored inline SVG and semantic tokens. There are no remote font/CDN requests, starter logos,
raw Figma exports or invented branding. The KarBoard mark and favicon use the same user-supplied
artwork in a build-managed PNG.

## KarBoard mark

The supplied `Three ascending gradient glass steps.png` is the source for
`src/assets/images/karboard-mark.png`. The 128 × 128 transparent PNG trims empty padding and
preserves the gradient artwork. The auth wordmarks, navigation brand marks, and browser favicon
share this file. The original remains outside the build.

## Shipped raster assets

| File                                       | Role                         | Source                                                                                                | Format / size | Notes                                                                                                                                                                                                              |
| ------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/assets/images/login-marble-waves.jpg` | Light auth animated backdrop | User-supplied KarBoard login background reference (`screen-51091bf8-70de-4674-bcba-f69567fe3f2a.jpg`) | JPEG, ~44 KB  | Decorative only (`alt=""`). WebP conversion deferred (no local converter in toolchain); under the 200 KB review budget. Continuous RTL drift with feathered slide masks over a blurred base (join not hard-edged). |
| `src/assets/images/auth-dark-waves.jpg`    | Dark auth animated backdrop  | User-supplied dark topographic/glow reference (`screen-8348df56-58a7-4069-8d9e-373b4c09045d.jpg`)     | JPEG, ~74 KB  | Decorative only (`alt=""`). Same moving dual-slide treatment as light waves. Used first on reset-password when `data-theme="dark"`. WebP deferred (no local converter).                                            |

These assets are included in the app build and served from its own origin.

## Board appearance presets — 2026-12-12

User-supplied board covers live in `src/assets/images/board-backgrounds/`.
`board-theme.ts` glob-imports `*.{jpg,jpeg,jfif,png,webp}` as `bg-1`… in filename order (plus the Default swatch).
Originals were resized to a 1920px long edge, converted to WebP with Pillow (quality 72–80), and given kebab-case names. All files are under the 200 KB review budget. Licenses were not independently verified.

| File                           | Display size | Bytes  | Notes                                                       |
| ------------------------------ | ------------ | ------ | ----------------------------------------------------------- |
| `grayscale-layered-waves.webp` | 1920×1067    | ~14 KB | Abstract grayscale waves                                    |
| `lavender-hills.webp`          | 1500×1026    | ~91 KB | Purple grass / hills illustration                           |
| `pale-blue-path.webp`          | 1920×1280    | ~10 KB | Geometric path and arc                                      |
| `purple-layered-waves.webp`    | 1920×1080    | ~12 KB | Layered purple curves                                       |
| `sage-layered-shapes.webp`     | 1920×1082    | ~21 KB | Sage layered organic shapes                                 |
| `snow-night-tree.webp`         | 1920×1080    | ~16 KB | Night snow hills and tree                                   |
| `steel-blue-hills.webp`        | 1920×1280    | ~21 KB | Light steel-blue watercolor hills                           |
| `totoro-field.webp`            | 1920×1080    | ~21 KB | User-supplied character illustration; decorative cover only |

The shared kit uses locally authored inline SVG icons and chart geometry, system fonts and
initial-based avatars. No image/font/icon package or runtime CDN dependency was added for the
UI kit. Routine browser evidence is PNG under ignored `test-results/`; it is not shipped.

Future raster UI assets default to optimized WebP; icons/logos/vector diagrams to reviewed SVG; and
licensed self-hosted fonts to WOFF2 with required Persian/Latin glyphs and minimal weights. Record
source, license, attribution, dimensions, byte size and transformation evidence for each addition.
Review SVG scripts, event handlers and external references before shipping. Convert actual bytes,
preserve transparency and inspect visual quality.

The floating-sidebar exploration uses the user-provided `Design-references/original 3.png` as the
KarBoard identity/navigation reference, retaining the kit's Graphite Sunset tokens and system font.
The six supplied PNG references were inspected and remain byte-preserved, untracked user inputs;
they are not imported or shipped. Six small navigation glyphs extend the kit's existing locally
authored inline SVG set (same 24px view box, 1.75px stroke, no scripts or external references).
The original exploration used a board glyph for the reference's purple mark. Avatars use the kit's initials
fallback rather than extracting reference photos without provenance. No raster/font download,
new icon library, external license claim or remote request is introduced. Browser evidence stays
under ignored `.local/evidence/sidebars/`.

Documentation screenshots may use PNG for text clarity; original references remain byte-preserved.
Platform metadata formats, user previews and substantial video may need documented exceptions under
`AGENTS.md`. Prefer build-managed assets; `public/` is public and unoptimized. Supply useful alt text,
dimensions/aspect ratios, and responsive/lazy-loading behavior where appropriate. Review contextual
UI assets exceeding 200 KB.

## Sprint Board visual reference — 2026-11-21

The user-supplied conversation collage guides layout alignment while preserving the existing glass
materials/themes. Its private source copy is `.local/references/sprint-board-reference-20261121.png`;
it is not bundled or committed as UI artwork. Existing kit icons/initials and dynamic API avatars
remain in use; no new shipped image, font, license exception or asset download was introduced.
