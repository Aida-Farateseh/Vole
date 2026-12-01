$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$failures = [System.Collections.Generic.List[string]]::new()

$stagedPaths = @(& git -C $repoRoot diff --cached --name-only --diff-filter=ACMR)
if ($LASTEXITCODE -ne 0) {
    Write-Error "Could not inspect staged paths."
    exit 1
}

$blockedPathPattern = '(?i)(^|/)(\.git|\.idea|\.vscode|__pycache__|node_modules|\.env(?:\..*)?|secrets?|credentials?|private[-_]?keys?)(/|$)|(^|/)[^/]*\.(pem|key|pfx|p12|jks|keystore|pyc|log|bak|tmp)$|(^|/)\.DS_Store$'
$textExtensions = @(
    '.md', '.txt', '.json', '.jsonc', '.yaml', '.yml', '.xml', '.properties',
    '.ps1', '.psm1', '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.html',
    '.css', '.scss', '.sh', '.toml', '.ini', '.cfg', '.sql', '.gitignore'
)
$secretPatterns = @(
    '(?i)(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*["'']?[A-Za-z0-9._~+/-]{12,}',
    '(?i)-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
    '(?i)gh[pousr]_[A-Za-z0-9]{20,}',
    '(?i)(?:AKIA|ASIA)[A-Z0-9]{16}'
)

foreach ($path in $stagedPaths) {
    $normalizedPath = $path.Replace('\', '/')
    if ($normalizedPath -match $blockedPathPattern) {
        $failures.Add("Blocked metadata, generated output or secret-like path: $normalizedPath")
        continue
    }

    $extension = [System.IO.Path]::GetExtension($normalizedPath).ToLowerInvariant()
    if ($extension -notin $textExtensions -and $normalizedPath -ne '.gitignore') {
        continue
    }

    $content = @(& git -C $repoRoot show ":$normalizedPath" 2>$null) -join "`n"
    if ($LASTEXITCODE -ne 0) {
        $failures.Add("Could not inspect staged content: $normalizedPath")
        continue
    }

    foreach ($pattern in $secretPatterns) {
        if ($content -match $pattern) {
            $failures.Add("Secret-like content detected in staged file: $normalizedPath")
            break
        }
    }
}

if ($failures.Count -gt 0) {
    Write-Host "Commit blocked by repository pre-commit checks:" -ForegroundColor Red
    $failures | Select-Object -Unique | ForEach-Object {
        Write-Host "- $_" -ForegroundColor Red
    }
    exit 1
}

Write-Host "Pre-commit checks passed for $($stagedPaths.Count) staged file(s)." -ForegroundColor Green
