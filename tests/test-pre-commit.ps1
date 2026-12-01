$ErrorActionPreference = "Stop"

$repositoryRoot = Split-Path -Parent $PSScriptRoot
if ($PSScriptRoot -like "*/tests" -or $PSScriptRoot -like '*\tests') {
    $repositoryRoot = Split-Path -Parent $PSScriptRoot
} else {
    $repositoryRoot = (Get-Location).Path
}

$hookSource = Join-Path $repositoryRoot ".githooks/pre-commit.ps1"
if (-not (Test-Path $hookSource)) {
    throw "Could not find $hookSource"
}

function Invoke-Git([string]$Path, [string[]]$Arguments) {
    $output = & git -C $Path @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "git $($Arguments -join ' ') failed: $output"
    }
    return $output
}

function New-TestRepository {
    $temp = Join-Path ([System.IO.Path]::GetTempPath()) ("vole-hook-test-" + [System.Guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $temp | Out-Null
    Invoke-Git $temp @("init", "-q")
    Invoke-Git $temp @("config", "user.email", "test@example.invalid")
    Invoke-Git $temp @("config", "user.name", "Vole Tests")
    New-Item -ItemType Directory -Path (Join-Path $temp ".githooks") | Out-Null
    Copy-Item $hookSource (Join-Path $temp ".githooks/pre-commit.ps1")
    return $temp
}

function Invoke-Hook([string]$Repository) {
    $hook = Join-Path $Repository ".githooks/pre-commit.ps1"
    & pwsh -NoProfile -File $hook *> $null
    return $LASTEXITCODE
}

function Assert-Equal([object]$Actual, [object]$Expected, [string]$Message) {
    if ($Actual -ne $Expected) {
        throw "$Message. Expected $Expected, got $Actual"
    }
}

$testsPassed = 0

$cleanRepo = New-TestRepository
Set-Content -Path (Join-Path $cleanRepo "README.md") -Value "# Clean project"
Invoke-Git $cleanRepo @("add", "README.md")
Assert-Equal (Invoke-Hook $cleanRepo) 0 "Clean staged file should pass"
$testsPassed++

$secretPathRepo = New-TestRepository
Set-Content -Path (Join-Path $secretPathRepo ".env") -Value "SAFE_SETTING=true"
Invoke-Git $secretPathRepo @("add", "--", ".env")
Assert-Equal (Invoke-Hook $secretPathRepo) 1 "Secret-like .env path should be blocked"
$testsPassed++

$secretContentRepo = New-TestRepository
$secretLabel = "api" + "_key"
Set-Content -Path (Join-Path $secretContentRepo "config.txt") -Value ("${secretLabel}: " + "ABCDEF1234567890")
Invoke-Git $secretContentRepo @("add", "--", "config.txt")
Assert-Equal (Invoke-Hook $secretContentRepo) 1 "Secret-like staged content should be blocked"
$testsPassed++

$keyRepo = New-TestRepository
Set-Content -Path (Join-Path $keyRepo "private-key.pem") -Value "test fixture"
Invoke-Git $keyRepo @("add", "--", "private-key.pem")
Assert-Equal (Invoke-Hook $keyRepo) 1 "Private key file should be blocked"
$testsPassed++

Remove-Item -Recurse -Force $cleanRepo, $secretPathRepo, $secretContentRepo, $keyRepo

Write-Host "Pre-commit CLI tests passed: $testsPassed" -ForegroundColor Green
