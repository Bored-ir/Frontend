param([int]$Port = 5173)
. (Join-Path $PSScriptRoot 'use-toolchain.ps1')
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
  & bun run dev --port $Port
  if ($LASTEXITCODE -ne 0) { throw 'Vite exited unsuccessfully.' }
} finally { Pop-Location }
