$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$toolchain = Join-Path $projectRoot '.local/toolchain'
$manifest = Get-Content (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json
$nodeDirectory = Join-Path $toolchain "node-v$($manifest.engines.node)-win-x64"
$npmDirectory = Join-Path $toolchain "npm-$($manifest.engines.npm)/shims"
$bunDirectory = Join-Path $toolchain "bun-$($manifest.engines.bun)/bin"
foreach ($directory in @($nodeDirectory, $npmDirectory, $bunDirectory)) {
  if (-not (Test-Path -LiteralPath $directory -PathType Container)) {
    throw 'Local toolchain is missing. Run ./scripts/setup.ps1 first.'
  }
}
$env:PATH = "$bunDirectory;$npmDirectory;$nodeDirectory;$env:PATH"
foreach ($runtime in @('node', 'npm', 'bun')) {
  $versionOutput = & $runtime --version
  if ($LASTEXITCODE -ne 0 -or -not $versionOutput) { throw "Could not run $runtime." }
  $actual = $versionOutput.Trim().TrimStart('v')
  if ($actual -ne $manifest.engines.$runtime) {
    throw "Expected $runtime $($manifest.engines.$runtime); found $actual. Run ./scripts/setup.ps1."
  }
}
