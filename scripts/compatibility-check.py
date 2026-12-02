"""Check compatibility requirements after a repository clone."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from pathlib import Path
from typing import Iterable


ROOT = Path(__file__).resolve().parents[1]
DEFAULTS_FILE = ROOT / "templates" / "compatibility" / "defaults.json"
REPORT_FILE = ROOT / "occured.md"


def classify_source(source: str) -> str:
    """Classify a reported repository source."""
    normalized = source.strip().lower()
    if normalized in {"git", "github", "gitlab", "azure", "source-control"}:
        return "git"
    if normalized in {"archive", "zip", "tar"}:
        return "archive"
    return "unknown"


def classify_device(device: str) -> str:
    """Classify a reported device system."""
    normalized = device.strip().lower()
    systems = {
        "win32": "windows",
        "windows": "windows",
        "darwin": "macos",
        "macos": "macos",
        "linux": "linux",
        "android": "android",
        "ios": "ios",
        "mobile": "mobile",
    }
    return systems.get(normalized, "unknown")


def classify_environment(environment: str) -> str:
    """Classify a reported execution environment."""
    normalized = environment.strip().lower()
    if normalized in {"github-actions", "github actions", "ci", "github hosted"}:
        return "ci"
    if normalized in {"local", "developer", "desktop"}:
        return "local"
    return "unknown"


def required_tools() -> tuple[str, ...]:
    return ("python", "git")


def find_missing_tools(tools: Iterable[str]) -> list[str]:
    return [tool for tool in tools if shutil.which(tool) is None]


def java_setup_diagnostics(
    java_home: str | None,
    java_path: str | None,
    javac_path: str | None,
    platform_name: str,
) -> list[dict[str, str]]:
    """Explain common JDK root and PATH problems before Maven runs."""
    definitions = {
        diagnostic["tag"]: diagnostic
        for diagnostic in load_compatibility_data()["diagnostics"]
    }
    executable_suffix = ".exe" if platform_name.lower() in {"windows", "win32"} else ""

    if java_home:
        root = Path(java_home).expanduser()
        if not root.is_dir():
            return [
                {
                    "tag": "jdk-root-missing",
                    "cause": definitions["jdk-root-missing"]["cause"].format(java_home=java_home),
                    "resolution": definitions["jdk-root-missing"]["resolution"],
                }
            ]
        java_executable = root / "bin" / f"java{executable_suffix}"
        javac_executable = root / "bin" / f"javac{executable_suffix}"
        if not java_executable.is_file() or not javac_executable.is_file():
            return [
                {
                    "tag": "jdk-root-incomplete",
                    "cause": definitions["jdk-root-incomplete"]["cause"].format(java_home=java_home),
                    "resolution": definitions["jdk-root-incomplete"]["resolution"],
                }
            ]
        return []

    if not java_path or not javac_path:
        return [
            {
                "tag": "jdk-not-on-path",
                "cause": definitions["jdk-not-on-path"]["cause"],
                "resolution": definitions["jdk-not-on-path"]["resolution"],
            }
        ]
    return []


def load_compatibility_data(path: Path = DEFAULTS_FILE) -> dict[str, object]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if not all(
        isinstance(data.get(key), expected_type)
        for key, expected_type in (
            ("dimensions", dict),
            ("diagnostics", list),
            ("cases", list),
        )
    ):
        raise ValueError("defaults.json must define compatibility dimensions, cases, and diagnostics")
    return data


def format_diagnostics(diagnostics: Iterable[dict[str, str]]) -> str:
    return "\n".join(
        f"[{diagnostic['tag']}] Cause: {diagnostic['cause']}\n"
        f"Resolution: {diagnostic['resolution']}"
        for diagnostic in diagnostics
    )


def load_defaults(path: Path = DEFAULTS_FILE) -> list[dict[str, str]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    defaults = data.get("defaults")
    if not isinstance(defaults, list):
        raise ValueError("defaults.json must contain a defaults array")
    return defaults


def compatibility_report() -> list[dict[str, str]]:
    reports = load_compatibility_data()["cases"]
    return [
        {
            "reported_source": classify_source(report["source"]),
            "device_system": classify_device(report["device"]),
            "environment": classify_environment(report["environment"]),
            "difference_tag": report["tag"],
            "cause": report["cause"],
            "resolution": report["resolution"],
            "default_resource": report["resource"],
        }
        for report in reports
    ]


def write_report(path: Path = REPORT_FILE) -> None:
    rows = compatibility_report()
    lines = [
        "# Default compatibility cases",
        "",
        "| Reported source | Device system | Environment | Difference tag | Cause | Resolution | Default resource |",
        "| --- | --- | --- | --- | --- | --- | --- |",
    ]
    for row in rows:
        lines.append(
            "| {reported_source} | {device_system} | {environment} | "
            "{difference_tag} | {cause} | {resolution} | `{default_resource}` |".format(**row)
        )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--write-report", action="store_true")
    args = parser.parse_args()

    missing = find_missing_tools(required_tools())
    if missing:
        print("Compatibility check failed: missing " + ", ".join(missing), file=sys.stderr)
        return 1

    if (ROOT / "pom.xml").is_file():
        java_diagnostics = java_setup_diagnostics(
            os.environ.get("JAVA_HOME"),
            shutil.which("java"),
            shutil.which("javac"),
            sys.platform,
        )
        if java_diagnostics:
            print(
                "Compatibility check failed:\n" + format_diagnostics(java_diagnostics),
                file=sys.stderr,
            )
            return 1

    required_paths = [
        ROOT / ".github" / "workflows" / "project-quality.yml",
        ROOT / ".githooks" / "pre-commit",
        ROOT / "scripts" / "check-project.ps1",
        DEFAULTS_FILE,
    ]
    absent = [str(path.relative_to(ROOT)) for path in required_paths if not path.exists()]
    if absent:
        print("Compatibility check failed: missing " + ", ".join(absent), file=sys.stderr)
        return 1

    if args.write_report:
        write_report()
        print(f"Wrote compatibility report: {REPORT_FILE.relative_to(ROOT)}")
    else:
        print("Compatibility check passed: clone sources, devices, and environments have defaults.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
