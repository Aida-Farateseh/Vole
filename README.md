# Vole

Vole is a starter repository for building projects with repeatable local and CI
quality checks. It includes a Maven-based Java setup, project validation
scripts, and a standalone device-preview template.

## What is included

- **Project quality gate:** `scripts/check-project.ps1` runs documentation
  checks, available preview checks, and Maven verification when `pom.xml` is
  present.
- **CI checks:** GitHub Actions runs the repository's configured quality
  checks for pushes and pull requests.
- **Device preview:** `templates/preview/` contains a browser-based responsive
  device preview. See its [README](templates/preview/README.md).
- **Workflow guidance:** See [project quality gates](docs/project-workflow.md)
  for required checks, local setup, and runtime-check expectations.
- **Docker guidance:** See [Docker and Compose](docs/docker.md) for the
  containerized Maven verification workflow and cache troubleshooting.
- **API service scenario:** See [API service guidance for Vole](docs/api-service-scenario.md)
  for the assistant workflow covering API resources and Windows service setup
  from VS Code.
- **Mailing workflow:** See [the mailing and AI-assisted email blueprint](docs/mailing-workflow.md)
  for a proposed event contract, provider boundary, and lifecycle from seed
  data through production operations.

## Getting started

Install JDK 25 and Python, then run the checks from the repository root:

```powershell
python docs/check.py
.\mvnw.cmd verify
.\scripts\check-project.ps1
```

To enable the local pre-commit quality gate in this clone, configure Git once:

```powershell
git config core.hooksPath .githooks
```

The Maven wrapper is checked in, so a separate Maven installation is not
required. See [docs/project-workflow.md](docs/project-workflow.md) for platform
notes and the complete quality-gate policy.
