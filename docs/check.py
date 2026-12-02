"""Validate Markdown fences and local links without third-party dependencies."""

from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
LINK_PATTERN = re.compile(r"!?\[[^\]]*\]\((?:<([^>]+)>|([^\s)]+))(?:\s+[^)]*)?\)")
FENCE_PATTERN = re.compile(r"^\s*(```+|~~~+)")
EXCLUDED_DIRS = {".git", ".idea", ".githooks", "node_modules", "target", "build", "dist"}


def markdown_files() -> list[Path]:
    return [
        path
        for path in ROOT.rglob("*.md")
        if not any(part in EXCLUDED_DIRS for part in path.relative_to(ROOT).parts)
    ]


def validate_markdown(path: Path) -> list[str]:
    errors: list[str] = []
    text = path.read_text(encoding="utf-8")
    relative = path.relative_to(ROOT)
    open_fence: str | None = None

    for line_number, line in enumerate(text.splitlines(), start=1):
        fence = FENCE_PATTERN.match(line)
        if fence:
            marker = fence.group(1)
            if open_fence is None:
                open_fence = marker[0]
            elif marker[0] == open_fence:
                open_fence = None
            continue

        if open_fence is not None:
            continue

        for match in LINK_PATTERN.finditer(line):
            target = match.group(1) or match.group(2) or ""
            parsed = urlsplit(target)
            if parsed.scheme or target.startswith("#"):
                continue

            target_path = unquote(parsed.path)
            if not target_path:
                continue

            resolved = (path.parent / target_path).resolve()
            if target_path.startswith("/"):
                resolved = (ROOT / target_path.lstrip("/")).resolve()
            if not resolved.exists():
                errors.append(f"{relative}:{line_number}: broken local link: {target}")

    if open_fence is not None:
        errors.append(f"{relative}: unclosed Markdown code fence")
    return errors


def main() -> int:
    files = markdown_files()
    errors = [error for path in files for error in validate_markdown(path)]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"Documentation check passed: {len(files)} Markdown file(s), 0 broken links.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
