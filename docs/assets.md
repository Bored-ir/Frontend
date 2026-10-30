# Assets and licensing

No downloaded images, logos, fonts or third-party visual assets are installed. The kit uses
system fonts, locally authored inline SVG and semantic tokens. There are no remote font/CDN requests, starter logos,
raw Figma exports or invented branding. An empty icon data URL suppresses the implicit favicon request;
no favicon image or logo is shipped. Reserved asset folders contain only directory markers.

The shared kit uses locally authored inline SVG icons and chart geometry, system fonts and
initial-based avatars. No image/font/icon package or runtime CDN dependency was added for the
audit extension. Routine browser evidence is PNG under ignored `test-results/`; it is not shipped.

Future raster UI assets default to optimized WebP; icons/logos/vector diagrams to reviewed SVG; and
licensed self-hosted fonts to WOFF2 with required Persian/Latin glyphs and minimal weights. Record
source, license, attribution, dimensions, byte size and transformation evidence for each addition.
Review SVG scripts, event handlers and external references before shipping. Convert actual bytes,
preserve transparency and inspect visual quality.

Documentation screenshots may use PNG for text clarity; original references remain byte-preserved.
Platform metadata formats, user previews and substantial video may need documented exceptions under
`AGENTS.md`. Prefer build-managed assets; `public/` is public and unoptimized. Supply useful alt text,
dimensions/aspect ratios, and responsive/lazy-loading behavior where appropriate. Review contextual
UI assets exceeding 200 KB. No exception or asset license has been claimed for a future asset.
