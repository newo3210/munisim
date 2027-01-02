# Build the harness with build output inside ../client.
$ErrorActionPreference = 'Stop'
$client = Join-Path (Split-Path $PSScriptRoot) 'client'
$env:CARGO_TARGET_DIR = Join-Path $client 'target'
if (Test-Path (Join-Path $client 'rustup')) {
    $env:RUSTUP_HOME = Join-Path $client 'rustup'
    $env:CARGO_HOME = Join-Path $client 'cargo'
}
Push-Location $PSScriptRoot
cmd /c "cargo build --release -j 3 2>&1"
$code = $LASTEXITCODE
Pop-Location
exit $code
