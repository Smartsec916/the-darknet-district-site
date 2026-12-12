param(
    [Parameter(Mandatory)][ValidateSet('backup','verify','restore')][string]$Action,
    [Parameter(Mandatory)][string]$Path,
    [Parameter(Mandatory)][ValidateSet('test','live')][string]$Mode,
    [string]$Python = 'python'
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$helper = Join-Path $PSScriptRoot 'firestore_snapshot.py'
$env:COMMERCE_MODE = $Mode
if ($Action -eq 'backup') {
    if (Test-Path -LiteralPath $Path) { throw 'Choose a new backup filename.' }
    $json = & $Python $helper backup
    if ($LASTEXITCODE -ne 0) { throw 'Firestore backup failed.' }
    $plain = [Text.Encoding]::UTF8.GetBytes(($json -join "`n"))
    $cipher = [Security.Cryptography.ProtectedData]::Protect($plain, $null, 'CurrentUser')
    $stream = [IO.File]::Open($Path, [IO.FileMode]::CreateNew)
    try { $stream.Write($cipher, 0, $cipher.Length) } finally { $stream.Dispose() }
}
$cipher = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Path))
$plain = [Security.Cryptography.ProtectedData]::Unprotect($cipher, $null, 'CurrentUser')
$snapshot = [Text.Encoding]::UTF8.GetString($plain) | ConvertFrom-Json
if ($snapshot.project -ne 'the-darknet-district-71873' -or $snapshot.mode -ne $Mode -or $snapshot.version -ne 1) {
    throw 'Snapshot project, store mode or format mismatch.'
}
if ($Action -eq 'restore') {
    # Base64 keeps Windows PowerShell console encoding from altering customer names.
    [Convert]::ToBase64String($plain) | & $Python $helper restore
    if ($LASTEXITCODE -ne 0) { throw 'Restore stopped. Existing documents were preserved.' }
}
Write-Output "$Action verified for $Mode merchant records."
