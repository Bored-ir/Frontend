param([switch]$SkipInstall)

# Windows x64 bootstrap; all runtimes stay inside the ignored .local directory.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($env:OS -ne 'Windows_NT' -or [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne 'X64') {
  throw 'This portable installer supports Windows x64. See README.md for other platforms.'
}
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$projectRoot = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json
$toolchain = Join-Path $projectRoot '.local/toolchain'
$downloads = Join-Path $toolchain 'downloads'
New-Item -ItemType Directory -Force -Path $downloads | Out-Null

function Install-RegistryArchive([string]$PackageName, [string]$Version, [string]$Destination) {
  $encodedName = [uri]::EscapeDataString($PackageName)
  $metadata = Invoke-RestMethod -Uri "https://registry.npmjs.org/$encodedName/$Version" -TimeoutSec 30
  if ($metadata.name -ne $PackageName -or $metadata.version -ne $Version) {
    throw "Unexpected registry identity for $PackageName@$Version."
  }
  if (([uri]$metadata.dist.tarball).Host -ne 'registry.npmjs.org') {
    throw 'Expected the official npm registry archive host.'
  }
  $archive = Join-Path $downloads "$($PackageName.Replace('/', '-').Replace('@', ''))-$Version.tgz"
  Invoke-WebRequest -UseBasicParsing -Uri $metadata.dist.tarball -OutFile $archive -TimeoutSec 120
  $digest = (Get-FileHash -LiteralPath $archive -Algorithm SHA512).Hash
  $digestBytes = for ($index = 0; $index -lt $digest.Length; $index += 2) {
    [Convert]::ToByte($digest.Substring($index, 2), 16)
  }
  $integrity = 'sha512-' + [Convert]::ToBase64String([byte[]]$digestBytes)
  if ($integrity -cne $metadata.dist.integrity) { throw "Integrity mismatch: $PackageName@$Version" }
  New-Item -ItemType Directory -Force -Path $Destination | Out-Null
  & tar.exe -xzf $archive --strip-components=1 -C $Destination
  if ($LASTEXITCODE -ne 0) { throw "Could not extract $PackageName@$Version." }
}

$nodeName = "node-v$($manifest.engines.node)-win-x64"
$nodeDirectory = Join-Path $toolchain $nodeName
$nodeExecutable = Join-Path $nodeDirectory 'node.exe'
if (-not (Test-Path -LiteralPath $nodeExecutable)) {
  $baseUrl = "https://nodejs.org/dist/v$($manifest.engines.node)"
  $archiveName = "$nodeName.zip"
  $archive = Join-Path $downloads $archiveName
  Write-Host "Installing Node.js $($manifest.engines.node)..."
  $checksums = (Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl/SHASUMS256.txt" -TimeoutSec 30).Content
  $checksumLine = @($checksums -split "`n" | Where-Object { $_.Trim().EndsWith(" $archiveName") })
  if ($checksumLine.Count -ne 1) { throw 'Node archive is absent from official checksums.' }
  $expected = ($checksumLine[0].Trim() -split '\s+')[0]
  Invoke-WebRequest -UseBasicParsing -Uri "$baseUrl/$archiveName" -OutFile $archive -TimeoutSec 120
  if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $expected) {
    throw 'Node.js archive checksum mismatch.'
  }
  Expand-Archive -LiteralPath $archive -DestinationPath $toolchain -Force
}
$npmDirectory = Join-Path $toolchain "npm-$($manifest.engines.npm)"
if (-not (Test-Path -LiteralPath (Join-Path $npmDirectory 'bin/npm-cli.js'))) {
  Write-Host "Installing npm $($manifest.engines.npm)..."
  Install-RegistryArchive 'npm' $manifest.engines.npm $npmDirectory
}
# The registry package's Windows launchers expect a global installation layout.
# Local shims invoke its verified CLI directly with the activated Node executable.
$shimDirectory = Join-Path $npmDirectory 'shims'
New-Item -ItemType Directory -Force -Path $shimDirectory | Out-Null
foreach ($cli in @('npm', 'npx')) {
  $shim = "@ECHO OFF`r`nnode `"%~dp0..\bin\$cli-cli.js`" %*`r`n"
  [IO.File]::WriteAllText((Join-Path $shimDirectory "$cli.cmd"), $shim, [Text.Encoding]::ASCII)
}
$bunDirectory = Join-Path $toolchain "bun-$($manifest.engines.bun)"
if (-not (Test-Path -LiteralPath (Join-Path $bunDirectory 'bin/bun.exe'))) {
  Write-Host "Installing Bun $($manifest.engines.bun)..."
  Install-RegistryArchive '@oven/bun-windows-x64' $manifest.engines.bun $bunDirectory
}
. (Join-Path $PSScriptRoot 'use-toolchain.ps1')
if (-not $SkipInstall) {
  Push-Location $projectRoot
  try {
    & bun install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw 'Frozen dependency installation failed.' }
  } finally { Pop-Location }
}
Write-Host 'Ready. In each new terminal: . ./scripts/use-toolchain.ps1; bun run dev'
