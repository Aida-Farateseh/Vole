# Vole

The agent tools will create and update required repository files.

## CLI tests

Run the metadata-cleaning pre-commit tests with PowerShell:

```powershell
pwsh -NoProfile -File ./tests/test-pre-commit.ps1
```

The test creates isolated temporary Git repositories and verifies that:

- normal staged text passes;
- secret-like paths such as `.env` and private-key files are blocked;
- secret-like staged content is blocked.
