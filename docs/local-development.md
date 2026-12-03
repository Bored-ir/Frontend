# Local development

From the frontend repository root on Windows x64:

```powershell
./scripts/setup.ps1
. ./scripts/use-toolchain.ps1
node --version
npm --version
bun --version
bun run dev
```

Expected versions: Node 26.13.0, npm 12.2.1 and Bun 1.4.4. The setup uses verified official
downloads in `.local/toolchain/` and a frozen dependency installation. It does not change the system
Node installation or global PATH. Re-running setup reuses the pinned runtimes.

In a new terminal, dot-source `use-toolchain.ps1` again. Alternatively, `./scripts/dev.ps1` activates
the toolchain and starts Vite in one command; `-Port 5174` selects another strict port.

Open <http://127.0.0.1:5173/ui-kit> or <http://127.0.0.1:5173/ui-kit-glass>. Keep the terminal running;
press Ctrl+C to stop. Root opens login; the UI-kit routes need no backend or environment file.
For the authenticated home/workspace/board walkthrough, see [presentation](presentation.md).
Local Vite rewrites upstream auth `Set-Cookie` headers (strips `Secure`/`Domain`, keeps
`SameSite=Lax`) so the HttpOnly refresh cookie works on `http://127.0.0.1` through the `/api` proxy.

Before full checks:

```powershell
bun run test:e2e:install
bun run check
```

E2E checks use their own production preview on port 4173. The Bun wrapper starts Vite directly and
closes it after success/failure; use `bun run test:e2e`, not the bare Playwright CLI. Stop any preview
occupying that port first; tests never reuse it.
To use an installed supported browser explicitly, set `$env:PLAYWRIGHT_CHROMIUM_CHANNEL='msedge'`
or `'chrome'`; unset it with `Remove-Item Env:PLAYWRIGHT_CHROMIUM_CHANNEL` for pinned Chromium.
The standard setup does not download browsers automatically.

During an intentional dependency upgrade only, `./scripts/setup.ps1 -SkipInstall` can provision the
new runtimes before regenerating `bun.lock` with pinned Bun. Normal setup must use the frozen lock.
See [README](../README.md) for platform alternatives, all scripts and branch context.
