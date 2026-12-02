[CmdletBinding()]
param(
    [switch]$SkipDefenderCheck
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if ($SkipDefenderCheck) {
    if ($env:GITHUB_ACTIONS -ne "true" -or $env:RUNNER_ENVIRONMENT -ne "github-hosted") {
        Write-Error "Defender preflight can only be skipped on a GitHub-hosted Actions runner."
        exit 1
    }
    Write-Host "Security preflight skipped explicitly on the GitHub-hosted runner."
} else {
    try {
        $defenderStatus = Get-MpComputerStatus -ErrorAction Stop
    } catch {
        Write-Error "Security preflight blocked: Microsoft Defender status cannot be verified."
        exit 1
    }
    if (-not $defenderStatus.RealTimeProtectionEnabled -or
        -not $defenderStatus.AntivirusEnabled -or
        $defenderStatus.AntivirusSignatureAge -gt 7) {
        Write-Error "Security preflight blocked: Defender is disabled or signatures are stale."
        exit 1
    }
    Write-Host "Security preflight passed: Defender is enabled and signatures are current."
}

function Invoke-ProjectCommand {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][string]$Executable,
        [Parameter(Mandatory = $true)][string[]]$Arguments
    )

    Write-Host "`n== $Name ==" -ForegroundColor Cyan
    & $Executable @Arguments
    $code = $LASTEXITCODE
    if ($code -ne 0) {
        Write-Host "$Name failed with exit code $code." -ForegroundColor Red
        return $false
    }
    Write-Host "$Name passed." -ForegroundColor Green
    return $true
}

Set-Location $root

$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) {
    Write-Error "Documentation gate requires Python 3 (python docs/check.py)."
    exit 1
}
if (-not (Invoke-ProjectCommand -Name "Documentation" -Executable $python.Source -Arguments @("docs/check.py"))) {
    exit 1
}
if (-not (Invoke-ProjectCommand -Name "Compatibility tests" -Executable $python.Source -Arguments @("-m", "unittest", "discover", "-s", "tests", "-p", "test_*.py"))) {
    exit 1
}
if (Test-Path -LiteralPath (Join-Path $root "pom.xml") -PathType Leaf) {
    if (-not (Invoke-ProjectCommand -Name "Java setup compatibility" -Executable $python.Source -Arguments @("scripts/compatibility-check.py"))) {
        exit 1
    }
}

$previewScript = Join-Path $root "templates\preview\preview.js"
if (Test-Path -LiteralPath $previewScript -PathType Leaf) {
    $node = Get-Command node -ErrorAction SilentlyContinue
    if (-not $node) {
        Write-Error "Preview checks require Node.js."
        exit 1
    }
    if (-not (Invoke-ProjectCommand -Name "Preview interactions" -Executable $node.Source -Arguments @("scripts/check-preview.mjs"))) {
        exit 1
    }
}

$pom = Join-Path $root "pom.xml"
if (Test-Path -LiteralPath $pom -PathType Leaf) {
    $wrapper = Join-Path $root "mvnw.cmd"
    if (-not (Test-Path -LiteralPath $wrapper -PathType Leaf)) {
        Write-Error "Maven project requires the checked-in Windows Maven wrapper (mvnw.cmd)."
        exit 1
    }

    $wrapperProperties = Join-Path $root ".mvn\wrapper\maven-wrapper.properties"
    if (-not (Test-Path -LiteralPath $wrapperProperties -PathType Leaf)) {
        Write-Error "Maven project requires .mvn/wrapper/maven-wrapper.properties."
        exit 1
    }
    $wrapperConfig = Get-Content -LiteralPath $wrapperProperties -Raw
    if ($wrapperConfig -notmatch '(?m)^distributionSha256Sum=[A-Fa-f0-9]{64}\s*$') {
        Write-Error "Maven wrapper must pin distributionSha256Sum to a 64-character SHA-256."
        exit 1
    }

    if (-not (Invoke-ProjectCommand -Name "Maven verify (compile + tests)" -Executable $wrapper -Arguments @("verify"))) {
        exit 1
    }

    $reports = @(
        Get-ChildItem (Join-Path $root "target") -Recurse -File -Filter "TEST-*.xml" -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match '[\\/]target[\\/](surefire|failsafe)-reports[\\/]' }
    )
    $testCount = 0
    $failureCount = 0
    $errorCount = 0
    $skippedCount = 0

    foreach ($report in $reports) {
        [xml]$xml = Get-Content -LiteralPath $report.FullName -Raw
        $suites = @()
        if ($xml.testsuites) {
            $suites = @($xml.testsuites.testsuite)
        } elseif ($xml.testsuite) {
            $suites = @($xml.testsuite)
        }
        foreach ($suite in $suites) {
            $testCount += [int]$suite.tests
            $failureCount += [int]$suite.failures
            $errorCount += [int]$suite.errors
            $skippedCount += [int]$suite.skipped
        }
    }

    $testSources = @(Get-ChildItem (Join-Path $root "src\test") -Recurse -File -ErrorAction SilentlyContinue)
    if ($testSources.Count -gt 0 -and $reports.Count -eq 0) {
        Write-Error "Test sources exist but Maven produced no Surefire/Failsafe XML reports."
        exit 1
    }
    if ($testSources.Count -gt 0 -and $testCount -eq 0) {
        Write-Error "Maven project has test sources but ran zero tests."
        exit 1
    }
    if ($failureCount -gt 0 -or $errorCount -gt 0) {
        Write-Error "Maven test gate failed: tests=$testCount failures=$failureCount errors=$errorCount skipped=$skippedCount."
        exit 1
    }
    Write-Host "Maven test counters: tests=$testCount failures=$failureCount errors=$errorCount skipped=$skippedCount."

    $pomText = Get-Content -LiteralPath $pom -Raw
    if ($pomText -match 'spring-boot') {
        $runtimeCheck = Join-Path $root "scripts\runtime-check.ps1"
        if (-not (Test-Path -LiteralPath $runtimeCheck -PathType Leaf)) {
            Write-Error "Spring Boot project requires scripts/runtime-check.ps1 for runtime smoke tests."
            exit 1
        }
        & $runtimeCheck
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Runtime smoke test failed with exit code $LASTEXITCODE."
            exit $LASTEXITCODE
        }
        Write-Host "Runtime smoke test passed."
    }
} else {
    Write-Host "Maven verify: not applicable (no pom.xml)."
}

$runtimeCheck = Join-Path $root "scripts\runtime-check.ps1"
if ((Test-Path -LiteralPath $runtimeCheck -PathType Leaf) -and -not (Test-Path -LiteralPath $pom -PathType Leaf)) {
    & $runtimeCheck
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Runtime check failed with exit code $LASTEXITCODE."
        exit $LASTEXITCODE
    }
    Write-Host "Runtime check passed."
}

Write-Host "`nAll configured project gates passed." -ForegroundColor Green
