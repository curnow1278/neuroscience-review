$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:PI_ENTRY=Join-Path (npm root -g) '@earendil-works/pi-coding-agent/dist/cli.js'
if (!(Test-Path $env:PI_ENTRY)) { throw 'Pi CLI not installed' }
$env:GRADER_TOKEN=[IO.File]::ReadAllText((Join-Path $env:LOCALAPPDATA 'NeuroReview/grader.local')).Trim()
try { node grader.mjs --run } finally { Remove-Item Env:GRADER_TOKEN }
