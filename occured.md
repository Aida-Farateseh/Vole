# Default compatibility cases

| Reported source | Device system | Environment | Difference tag | Cause | Resolution | Default resource |
| --- | --- | --- | --- | --- | --- | --- |
| git | windows | local | git-hooks-disabled | Git hooks are not enabled for this fresh clone. | Run git config core.hooksPath .githooks. | `.githooks/pre-commit` |
| git | linux | ci | ci-local-gates-differ | The CI workflow runs checks that may not have been run locally. | Run scripts/check-project.ps1 before pushing. | `.github/workflows/project-quality.yml` |
| archive | macos | local | archive-missing-git-metadata | An archive does not include Git metadata or configured hooks. | Clone the repository with Git, then enable its hooks. | `templates/compatibility/defaults.json` |
| unknown | unknown | unknown | unknown-source | The reported source is not one of the supported source tags. | Use a Git clone or supported source archive and report its source tag. | `Run scripts/compatibility-check.py` |
| git | android | unknown | mobile-runtime-unsupported | This project does not configure a native mobile runtime. | Use the responsive preview template as the mobile fallback. | `templates/preview/` |
