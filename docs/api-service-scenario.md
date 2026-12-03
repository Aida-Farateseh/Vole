# API service scenario for Vole

Use this guide when helping someone configure API resources or run an API as a
service from VS Code on Windows. It describes an assistance workflow; it does
not prescribe an API framework or deployment tool. Follow the repository's
actual implementation and instructions rather than assuming this starter
project already contains an API.

## Scope and instruction precedence

This guide is global default guidance for how Vole assists with API services;
it is not a fixed project specification. Apply instruction precedence in
[`GLOBAL_INSTRUCTIONS.md`](../GLOBAL_INSTRUCTIONS.md): the current user's
request takes precedence, then the active project's own instructions and
defaults, then this guide. Adapt examples and steps to the active project's
framework, conventions, required commands, and deployment policy. If a
project-specific rule changes the expected workflow, follow it and identify
the difference when it matters.

## Terms and scope

- **API resources** are the data or domain objects exposed by the API, together
  with their routes and operations.
- **Service resources** are the host and runtime settings needed to operate
  the API, such as ports, memory, CPU, storage, connection limits, and logging.
- **Local run** means starting the app for development, for example from VS
  Code's integrated terminal. A **Windows Service** is an installed,
  background service managed by Windows. VS Code is an editor, not a service
  host.

First establish which outcome is requested: design or implement API endpoints,
configure local development, or deploy as a Windows Service. Ask one focused
question when a missing decision changes the solution.

## Assistance workflow

### 1. Inspect before proposing changes

- Read `AGENTS.md`, `README.md`, `GLOSSARY.md`, and the applicable workflow
  documentation.
- Inspect the current source, build files, tests, configuration, and existing
  runtime checks. Identify the actual language, framework, entry point, and
  supported commands.
- If no API implementation exists, say so. Do not invent endpoints, frameworks,
  service scripts, or configuration files as if they were already present.
- Clarify the API consumers, resource behavior, persistence needs, security
  requirements, local-versus-service deployment target, and any required
  capacity or availability targets.

### 2. Define API resources and behavior

For each requested resource, agree on its fields and ownership, routes and HTTP
methods, validation, response and error shapes, and expected status codes.
Consider pagination and filtering for collections, idempotency for retryable
operations, and compatibility/versioning when clients depend on the API.

Review authentication and authorization, input handling, data exposure, and
logging before implementing endpoints. Do not expose secrets or sensitive data
in responses, errors, sample payloads, or logs. If a change requires a
migration or access-control decision, follow project instructions and obtain
the required user direction before editing.

### 3. Configure runtime and service resources

- Keep configuration external to source code where the existing application
  supports it. Document required settings, safe development defaults, and
  startup behavior when a required value is missing.
- Never put credentials or production secrets in source, checked-in
  configuration, launch settings, or examples. Use invented values in
  documentation and tests.
- Establish resource limits from user or environment requirements instead of
  guessing: CPU and memory, request and connection limits, timeouts, storage,
  and log retention. Explain the effect of each configured limit.
- Bind local development to loopback unless wider access is explicitly
  required. Explain any firewall, network binding, or CORS change and its
  security impact.
- Provide suitable health/readiness behavior and graceful shutdown where the
  application framework supports them. Do not treat a successful process start
  as proof that the service is ready.

### 4. Plan backups and restore

- Identify what must be recoverable: persistent API data, uploaded files, and
  the configuration needed to rebuild the service. Keep secrets out of
  repository backups; document how authorized operators recover them from the
  approved secret store.
- Ask for recovery point and recovery time objectives, retention period, and
  backup destination before choosing schedules or capacity. Do not invent
  retention or availability guarantees.
- Use a backup method supported by the actual storage engine and application.
  Ensure backups are consistent with in-flight writes, encrypted, access
  controlled, and stored separately from the service host when required.
- Document backup ownership, schedule, retention, integrity checks, and
  failure alerts. On Windows, verify service-account permissions for the
  configured backup and log locations without granting broader access than
  needed.
- Define a restore procedure for the matching application and schema versions.
  Test it against an isolated, non-production target and verify data integrity,
  application readiness, and any required follow-up migrations.
- Never overwrite or delete live data as part of a restore without explicit
  user confirmation. Do not restore an untrusted backup into a production
  service. Record the restore result and any data loss or downtime.
- Prefer a project-owned command that writes to a temporary file and renames it
  only after a successful, non-empty backup. Store the result outside source
  control and container build contexts; verify the ignore rules. For sensitive
  data, use the approved encrypted storage process.
- For a restore-check command, confirm it uses a new isolated target and refuses
  to drop a pre-existing database. It may clean up only the temporary database
  it created. Compare schema and data as appropriate, then verify application
  readiness; row counts alone do not prove data equivalence.

#### Conditional PostgreSQL in Docker Compose example

Use these commands only when the target project actually has a PostgreSQL
container named `db`, an application service named `app`, and the documented
scripts shown below. The example runbook uses a POSIX shell; on Windows, run
these commands from Git Bash. These scripts are not present in this starter
repository.

Run a backup and then test that it restores:

```sh
sh scripts/backup.sh
DUMP=backups/REPLACE_WITH_THE_FILENAME_PRINTED_BY_BACKUP.dump
sh scripts/restore-check.sh "$DUMP"
```

The backup script should invoke a `pg_dump` version compatible with the server,
write PostgreSQL's custom format to a timestamped file, and leave no
success-looking partial file on failure. The restore check must use a separate
temporary database. Inspect it before use: a script that runs
`DROP DATABASE IF EXISTS` against a fixed check-database name could destroy
unrelated existing data. It must refuse that case or use a unique target and
only clean up the database it created. Run the row-count comparison promptly;
concurrent writes to the live database can make counts differ even when the
dump is valid.

For an authorized recovery that replaces an existing database, stop writers
first and verify the target and dump path. The following `--clean --if-exists`
restore removes existing database objects before recreating them; do not run it
without explicit confirmation:

```sh
DUMP=backups/REPLACE_WITH_THE_VERIFIED_DUMP.dump
docker compose stop app
docker compose exec -T db sh -c 'exec pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --exit-on-error' < "$DUMP"
```

Only after the restore succeeds, start the application and verify its readiness:

```sh
docker compose start app
```

If the database is newly created and empty, omit `--clean --if-exists`; do not
use that variation as a substitute for confirming the restore target. If
restore fails, keep writers stopped and follow the project's recovery plan
rather than automatically starting the app against uncertain data.

The example does not set backup schedules, retention, or off-site storage.
Those require an approved policy and storage destination; do not infer them
from the sample commands.

#### Windows PowerShell example for ordinary files

These commands archive files only; they are not database backup commands and
do not create an encrypted archive. Use them only for non-sensitive development
files after confirming the source is consistent and the destination is
approved. For production or sensitive data, use the storage engine's
consistency-aware, encrypted backup tooling and its documented restore command.

Create the backup directory in advance and replace the sample paths. The
destination must be access-controlled and separate from the source:

```powershell
$source = 'C:\Vole\data'
$backupDirectory = 'D:\VoleBackups'
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$archive = Join-Path $backupDirectory "vole-data-$timestamp.zip"

if (-not (Test-Path -LiteralPath $source -PathType Container)) {
    throw "Source directory does not exist: $source"
}
if (-not (Test-Path -LiteralPath $backupDirectory -PathType Container)) {
    throw "Backup directory does not exist: $backupDirectory"
}
if (Test-Path -LiteralPath $archive) {
    throw "Refusing to overwrite existing archive: $archive"
}
Get-Command tar.exe -ErrorAction Stop | Out-Null

& tar.exe -a -c -f $archive -C $source .
if ($LASTEXITCODE -ne 0) {
    throw "Backup command failed with exit code $LASTEXITCODE"
}
```

Restore to a new, isolated directory. The guard prevents extraction over an
existing directory; do not change it to force an overwrite:

```powershell
$archive = 'D:\VoleBackups\vole-data-20261203-120000.zip'
$restoreDirectory = 'C:\Vole\restore-test'

if (-not (Test-Path -LiteralPath $archive -PathType Leaf)) {
    throw "Backup archive does not exist: $archive"
}
if (Test-Path -LiteralPath $restoreDirectory) {
    throw "Refusing to restore over an existing directory: $restoreDirectory"
}
Get-Command tar.exe -ErrorAction Stop | Out-Null
New-Item -ItemType Directory -Path $restoreDirectory | Out-Null

& tar.exe -x -f $archive -C $restoreDirectory
if ($LASTEXITCODE -ne 0) {
    throw "Restore command failed with exit code $LASTEXITCODE"
}
```

Verify restored contents and application behavior before using them. If
extraction fails, inspect the isolated restore directory and handle cleanup
deliberately; do not automatically delete it. These examples do not preserve
Windows service registration or prove that a live database backup is
consistent.

### 5. Use VS Code and Windows accurately

- Use the VS Code integrated PowerShell terminal and Windows path/command
  conventions when documenting local steps.
- Match the installed JDK to the Java version declared by the project. This
  repository uses its checked-in Maven wrapper; on Windows, use
  `.\mvnw.cmd` rather than assuming a separate Maven installation.
- Prefer commands and launch configurations already present in the repository.
  Do not suggest a framework-specific Maven goal unless the project actually
  configures and supports it.
- Distinguish launching a development process in VS Code from installing a
  Windows Service. VS Code alone does not install or supervise a Windows
  Service.

### 6. Treat Windows Service deployment as a separate operation

Before giving deployment steps, confirm that a Windows Service is the intended
target and establish the approved service manager, service account, install
location, configuration source, log location, startup policy, and rollback
approach. Do not silently select or download a service wrapper.

Use least privilege for the service identity and file permissions. Document
working directory, environment/configuration, bounded startup and readiness
checks, graceful stop, restart behavior, and log handling. Do not run elevated
installation commands, change firewall rules, or install software without
explicit authorization. Never use production credentials in local validation.

### 7. Verify and report

- Add or run focused tests for resource contracts, success and error paths,
  invalid input, authorization, and configuration as applicable.
- Verify startup, readiness, and shutdown using the project's documented
  runtime-check approach. A runtime check must be bounded and stop only the
  process it started.
- When backup or restore behavior changes, verify the documented recovery
  procedure and perform restore tests only against an isolated target unless
  the user explicitly authorizes otherwise.
- Run `.\scripts\check-project.ps1` and any relevant focused checks. Report
  the exact commands and results, including the number of tests actually run.
  A successful build with zero tests is not test evidence.
- Summarize changed files, configuration and run commands, assumptions, and
  decisions that still need the user's input. Do not claim a Windows Service
  was installed or tested unless that operation was authorized and verified.

For this repository, `docs/project-workflow.md` defines the required quality
gate and runtime-check policy. The current Maven starter has no API framework
or Windows Service installer configured, so any future implementation must
first establish those project choices.

## Framework-neutral example files

These are illustrative starting points, not files consumed by this repository.
The OpenAPI document uses a standard API description format; the service YAML
is a sample shape only, not a universal configuration schema. Neither file
defines an implemented API or runtime defaults. Adapt or replace them only
after inspecting the target application and agreeing on requirements. Keep
secrets in an approved secret store rather than adding them to either example.

- [Example API resource contract](examples/api-resource.openapi.yaml)
- [Example service configuration](examples/api-service.example.yaml)
