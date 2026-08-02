# build-zip.ps1 — produces the ZIP to upload to the Chrome Web Store.
#
# Run from this folder:   powershell -ExecutionPolicy Bypass -File .\build-zip.ps1
# Produces:               logger-helper-<version>.zip
#
# The file list below is an ALLOWLIST: only these files go into the package.
# That is deliberate. Zipping the whole folder would sweep in the README, the
# dev-assets folder and the .git directory, and a stray file in an extension
# package is a documented rejection reason ("Yellow Magnesium" / packaging).
# If you add a genuinely new extension file, add it here too.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

$files = @(
  'manifest.json',
  'popup.html',
  'index.css',
  'a-lists.js',
  'merge-custom.js',
  'index.js',
  'update-info.html',
  'update-info.js',
  'privacy-policy.html',
  'favicon/favicon-16x16.png',
  'favicon/favicon-32x32.png',
  'favicon/icon-48.png',
  'favicon/store-icon-128.png'
)

# Fail loudly rather than shipping a package with a missing file.
$missing = $files | Where-Object { -not (Test-Path (Join-Path $root $_)) }
if ($missing) {
  Write-Host "MISSING FILES - not building:" -ForegroundColor Red
  $missing | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
  exit 1
}

$version = (Get-Content (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json).version
$stage   = Join-Path $env:TEMP "logger-helper-build-$version"
$zip     = Join-Path $root "logger-helper-$version.zip"

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
if (Test-Path $zip)   { Remove-Item $zip -Force }
New-Item -ItemType Directory -Path $stage | Out-Null

foreach ($f in $files) {
  $dest = Join-Path $stage $f
  New-Item -ItemType Directory -Path (Split-Path $dest -Parent) -Force | Out-Null
  Copy-Item (Join-Path $root $f) $dest
}

Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip
Remove-Item $stage -Recurse -Force

Write-Host ""
Write-Host "Built $zip" -ForegroundColor Green
Write-Host "Version $version - $($files.Count) files"
Write-Host ""
Write-Host "Before uploading, confirm this version is higher than the one live in the store."
