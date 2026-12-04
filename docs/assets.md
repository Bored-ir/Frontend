# Assets and licensing

## Shipped raster assets

| File                                       | Role                         | Source                                                                                                | Format / size | Notes                                                                                                                                                                                                              |
| ------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/assets/images/login-marble-waves.jpg` | Light auth animated backdrop | User-supplied KarBoard login background reference (`screen-51091bf8-70de-4674-bcba-f69567fe3f2a.jpg`) | JPEG, ~44 KB  | Decorative only (`alt=""`). WebP conversion deferred (no local converter in toolchain); under the 200 KB review budget. Continuous RTL drift with feathered slide masks over a blurred base (join not hard-edged). |
| `src/assets/images/auth-dark-waves.jpg`    | Dark auth animated backdrop  | User-supplied dark topographic/glow reference (`screen-8348df56-58a7-4069-8d9e-373b4c09045d.jpg`)     | JPEG, ~74 KB  | Decorative only (`alt=""`). Same moving dual-slide treatment as light waves. Used first on reset-password when `data-theme="dark"`. WebP deferred (no local converter).                                            |

No remote font/CDN requests, starter logos, or invented branding beyond this login artwork.
An empty icon data URL suppresses the implicit favicon request; no favicon image or logo is shipped.

The shared kit uses locally authored inline SVG icons and chart geometry, system fonts and
initial-based avatars. No image/font/icon package or runtime CDN dependency was added for the
UI kit. Routine browser evidence is PNG under ignored `test-results/`; it is not shipped.

Future raster UI assets default to optimized WebP; icons/logos/vector diagrams to reviewed SVG; and
licensed self-hosted fonts to WOFF2 with required Persian/Latin glyphs and minimal weights. Record
source, license, attribution, dimensions, byte size and transformation evidence for each addition.
Review SVG scripts, event handlers and external references before shipping. Convert actual bytes,
preserve transparency and inspect visual quality.

Documentation screenshots may use PNG for text clarity; original references remain byte-preserved.
Platform metadata formats, user previews and substantial video may need documented exceptions under
`AGENTS.md`. Prefer build-managed assets; `public/` is public and unoptimized. Supply useful alt text,
dimensions/aspect ratios, and responsive/lazy-loading behavior where appropriate. Review contextual
UI assets exceeding 200 KB.
