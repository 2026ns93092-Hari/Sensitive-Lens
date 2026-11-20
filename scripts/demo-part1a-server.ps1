$ErrorActionPreference = 'Stop'
function global:prompt {
  'PS Sensitive Lens Demo: '
}
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$env:AI_ENABLED = 'false'
$env:PART_1B_QWEN_ENABLED = 'false'
$env:PORT = '3000'
Write-Host 'Starting Part 1A backend and frontend. Press Ctrl+C here to stop both.'
& npm.cmd run dev
if ($LASTEXITCODE -ne 0) {
  Write-Error "Part 1A server stopped with exit code $LASTEXITCODE."
}
