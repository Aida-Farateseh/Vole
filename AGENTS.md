# Vole project instructions

Read `README.md`, `GLOSSARY.md`, and `docs/project-workflow.md` before making
project changes.

## Verification

- Run `.\scripts\check-project.ps1` before completing a change. It runs the
  documentation checks, preview interaction checks when applicable, and Maven
  verification when `pom.xml` exists.
- Follow `docs/project-workflow.md` for test, runtime-check, and security
  requirements.
- Do not report a Maven verification as having run tests unless its reports
  confirm at least one test ran.

## Scope and conventions

- Keep changes focused on the requested task and follow existing project
  patterns.
- Use the checked-in Maven wrapper rather than requiring a separate Maven
  installation.
- Keep project documentation links local and valid; `python docs/check.py`
  validates Markdown links and fenced code blocks.
