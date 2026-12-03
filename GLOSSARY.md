# Glossary

- **Quality gate:** The repository's required check, `scripts/check-project.ps1`,
  which runs documentation checks, preview interaction checks when applicable,
  and Maven verification when the project uses Maven.
- **Device preview:** The browser-based responsive preview in `templates/preview/`.
- **Maven wrapper:** The checked-in `mvnw` / `mvnw.cmd` scripts and pinned Maven
  distribution configuration in `.mvn/wrapper`, used to run Maven without a
  separate Maven installation.
- **Runtime check:** A bounded startup, readiness, and shutdown smoke test for
  application behavior not covered by unit or integration tests. See
  `scripts/runtime-check.ps1` and `docs/project-workflow.md`.
- **Surefire / Failsafe reports:** XML test reports used by the quality gate to
  count tests, failures, errors, and skipped tests.
