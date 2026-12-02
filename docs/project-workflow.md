# Required project quality gates

Every local commit and CI build must pass `scripts/check-project.ps1`. The gate runs
`python docs/check.py`, the preview interaction checks when the preview exists,
and, when the project is Maven-based, the checked-in `mvnw.cmd verify` wrapper.
A Maven verify run performs compilation and tests.

## Required Maven policy

- Commit the Maven wrapper and pin its distribution in `.mvn/wrapper`.
- Require a valid `distributionSha256Sum` in wrapper properties before execution.
- Keep test sources under `src/test`.
- Test sources must produce Surefire or Failsafe XML reports and run at least
  one test.
- The gate reports total tests, failures, errors and skipped tests; any failure
  or error blocks the commit.
- Spring Boot projects must provide `scripts/runtime-check.ps1` for an explicit
  startup/readiness/shutdown smoke test.

## Runtime checks

Use `scripts/runtime-check.ps1` for runtime behavior not covered by unit or
integration tests. It must start the app with a bounded timeout, verify a
documented health/readiness condition, and stop only the process it started.
Never disable security controls or use production credentials in a local check.

## Documentation checks

`docs/check.py` validates local Markdown links and fenced code blocks without
third-party packages. Add project-specific documentation assertions there when
needed. Missing required tooling is a failure; unrelated checks are reported as
not applicable rather than as successful.

## Clone compatibility checks

`python scripts/compatibility-check.py --write-report` writes five default
compatibility cases to `occured.md`, including a difference tag, cause, and
resolution for each. The report keeps repository source (`git`,
`archive`, or `unknown`), device system (`windows`, `macos`, `linux`, `android`,
`ios`, or `unknown`), and environment (`local`, `ci`, or `unknown`) as separate
tags so differences are not collapsed into a generic desktop/mobile label.
Compatibility cases and default resources are covered by
`python -m unittest discover -s tests -p "test_*.py"`.
To use VS Code Test Explorer, install the Python extension, select a Python
interpreter, then run **Python: Discover Tests** from the Command Palette.
For Maven projects, `scripts/check-project.ps1` also checks the JDK root before
building; an invalid `JAVA_HOME`, a JRE without `javac`, or a missing JDK on
`PATH` reports the cause and the Windows/IntelliJ setup steps to resolve it.
The source, device-system, environment tags, default cases, and JDK diagnostics
are defined in `templates/compatibility/defaults.json` and checked by the tests.

## Local commands

```powershell
git config core.hooksPath .githooks
python docs/check.py
python scripts/compatibility-check.py --write-report
python -m unittest discover -s tests -p "test_*.py"
.\mvnw.cmd verify
.\scripts\check-project.ps1
```

Run the Git configuration command once per clone to enable the local pre-commit
gate. GitHub Actions provides the required `lint`, `testes`, and `build` check
contexts for pull requests and pushes, independently of local hook configuration.
Workflow actions are pinned to verified immutable commit SHAs; release tags are
recorded beside each pin. The preview check uses Node.js built-ins only and does
not add project dependencies.

The Maven command is only applicable when `pom.xml` exists. Use the wrapper for
the current OS (`mvnw.cmd` on Windows, `./mvnw` on Unix-like systems).
The local security preflight fails closed if Defender is unavailable, real-time
protection is off, or signatures are more than seven days old. The GitHub-hosted
CI runner explicitly skips only this local Defender check; the skip flag is
rejected outside GitHub-hosted Actions. CI derives its JDK version from the
project's declared Maven compiler property.
