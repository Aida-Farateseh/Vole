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

## Required pre-merge review

Before recommending or performing a merge, inspect the complete change against
its target branch, including generated files, assets, metadata, and relevant
call sites. Do not rely only on the pull request description or automated
checks. Report concrete findings and unresolved checks; do not claim a check
passed unless it was run.

- **Secrets and sensitive data:** Check added and changed content for
  credentials, tokens, private keys, personal data, and internal-only
  information. Include configuration, fixtures, logs, images, and generated
  files; do not copy any discovered secret into reports.
- **Hidden or deceptive content:** Look for Unicode confusables, bidirectional
  or zero-width characters, control characters, concealed HTML/CSS, comments,
  embedded payloads, and file metadata (including image or document metadata).
  Check that visible labels and actual link or command destinations agree.
- **Commands and execution:** Read every changed shell command, script, hook,
  workflow, and documented command. Check quoting and input handling, path and
  working-directory assumptions, destructive or network side effects,
  downloaded code, and use of credentials or environment variables.
- **Security boundaries:** Review changes to permissions, authentication,
  input validation, DOM/HTML rendering, URL handling, and file or network
  access. Check that untrusted content is not interpreted as executable markup
  or commands and that workflow permissions remain least-privilege.
- **Dependencies and automation:** Review dependency and lockfile changes,
  install/build hooks, and CI action changes. Keep workflow actions pinned to
  verified immutable commit SHAs, following the repository's existing policy.
- **Behavior and accessibility:** Trace changed behavior through its callers
  and relevant edge cases. For preview changes, check mobile, tablet, and
  desktop layouts; portrait and landscape; invalid input; keyboard operation;
  and accessible names and state when applicable. Use rendered-browser
  inspection when available, in addition to `scripts/check-preview.mjs`.
- **Verification:** Run `.\scripts\check-project.ps1` and any focused checks
  for the change. Confirm the tests actually ran and report their counts; a
  successful build with zero tests is not evidence that behavior was tested.

Do not approve or merge while a confirmed secret exposure, unsafe execution
path, failing required check, or unresolved high-impact risk remains. State
limitations plainly when a review item cannot be verified.
