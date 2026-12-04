# Docker and Compose

Vole does not currently have an application entry point or server to run.
Instead, the root [`Dockerfile`](../Dockerfile) and [`compose.yaml`](../compose.yaml)
define a one-shot verification job: the container runs the checked-in Maven
wrapper with `verify`. This checks the Java build; it does not run the full
project quality gate, preview checks, or an application server.

## Prerequisites

- Docker Desktop (Linux containers) or a working Docker Engine.
- Docker Compose v2 (`docker compose`).
- Network access on the first run so the Maven wrapper and Maven dependencies
  can be downloaded.

Run commands in PowerShell from the repository root.

## Ports and service networking

Compose gives services a shared network and DNS names matching their service
keys. Containers can listen on the same internal port without conflicts; for
example, two web services can both listen on `8080`, and another service can
reach one at `http://api:8080`. `localhost` inside a container refers to that
same container, not another service.

The `ports` setting publishes a container port on the host. Its short syntax
is `HOST_PORT:CONTAINER_PORT`, and host ports must not conflict on the same
host address. Publish a port only when a host user needs direct access. For
multiple web services, publish a reverse proxy on host ports `80`/`443` and
route requests to each service over the Compose network. Databases and
internal-only mail services generally do not need published ports.

If a host port is omitted (for example, `ports: ["8080"]`), Docker assigns an
available ephemeral host port; inspect it with `docker compose ps`. Vole's
current `verify` service is a one-shot Maven job, not a server, so it has no
ports to publish.

## Build, run, and stop

Validate the Compose file and build the verification image:

```powershell
docker compose config --quiet
docker compose build
```

Run the verification job and return its exit code. This is a foreground,
one-shot job; it exits when Maven verification finishes:

```powershell
docker compose up --build --abort-on-container-exit --exit-code-from verify
```

If verification fails, inspect the container output before removing it:

```powershell
docker compose logs verify
```

Remove the stopped container and Compose network:

```powershell
docker compose down --remove-orphans
```

There are no Compose volumes or application data to delete. `docker compose build`
only builds the image; Maven runs during `docker compose up`. Maven verification
may report zero tests because this starter currently has no test sources.

## Troubleshooting

For a configuration error, start with:

```powershell
docker compose config
```

For a daemon connection error, ensure Docker Desktop is running and configured
for Linux containers, then check:

```powershell
docker info
```

For Buildx errors, inspect the reported cause first. Pruning cache is
destructive to reusable build cache (later builds may be slower); it does not
fix a stopped daemon or invalid Compose configuration. These commands target
different builder interfaces; use the one named by the error, not both
automatically:

```powershell
docker buildx prune -f
```

```powershell
docker builder prune -f
```

Only if the error specifically says the Buildx operation requires experimental
features, you can temporarily set `BUILDX_EXPERIMENTAL`. This PowerShell
snippet restores the previous value even if the command fails:

```powershell
$previousBuildxExperimental = $env:BUILDX_EXPERIMENTAL
try {
    $env:BUILDX_EXPERIMENTAL = "1"
    docker buildx prune
    if ($LASTEXITCODE -ne 0) {
        throw "docker buildx prune failed with exit code $LASTEXITCODE."
    }
}
finally {
    if ($null -eq $previousBuildxExperimental) {
        Remove-Item Env:BUILDX_EXPERIMENTAL -ErrorAction SilentlyContinue
    }
    else {
        $env:BUILDX_EXPERIMENTAL = $previousBuildxExperimental
    }
}
```

Do not enable experimental features as a general troubleshooting step; use
them only when the specific error calls for it.
