"""CLI linter for Obsidian AI-Memory markdown vaults.

Checks:
1. Broken [[wikilinks]] pointing to non-existent notes.
2. Markdown files not referenced by any _index.md file.
3. Missing YAML frontmatter (`tags` and `updated` fields) or notes exceeding 120 lines.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from pathlib import Path
import re
import sys
from typing import Sequence

DEFAULT_VAULT_PATH = Path(r"C:\Users\matia\Oxygen\AI-Memory")
DEFAULT_MAX_LINES = 120
REQUIRED_FRONTMATTER_FIELDS = ("tags", "updated")

FENCED_CODE_RE = re.compile(r"(^|\n)(`{3,}|~{3,})[^\n]*\n.*?(\n\2[ \t]*(?=\n|$)|$)", re.DOTALL)
INLINE_CODE_RE = re.compile(r"`[^`\n]+`")
WIKILINK_RE = re.compile(r"\[\[([^\[\]\n]+)\]\]")
FRONTMATTER_KEY_RE = re.compile(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$")


@dataclass(frozen=True)
class BrokenLink:
    source: Path
    raw_link: str
    target: str


@dataclass(frozen=True)
class FrontmatterIssue:
    path: Path
    reason: str


@dataclass(frozen=True)
class LineLimitIssue:
    path: Path
    line_count: int
    max_lines: int


@dataclass
class LintReport:
    vault_root: Path
    scanned_files: int = 0
    broken_links: list[BrokenLink] = field(default_factory=list)
    unreferenced_files: list[Path] = field(default_factory=list)
    frontmatter_issues: list[FrontmatterIssue] = field(default_factory=list)
    line_limit_issues: list[LineLimitIssue] = field(default_factory=list)

    @property
    def total_issues(self) -> int:
        return (
            len(self.broken_links)
            + len(self.unreferenced_files)
            + len(self.frontmatter_issues)
            + len(self.line_limit_issues)
        )


def strip_code_segments(text: str) -> str:
    """Remove fenced and inline code spans so example wikilinks are not linted."""
    without_fences = FENCED_CODE_RE.sub("\n", text)
    return INLINE_CODE_RE.sub("", without_fences)


def extract_wikilinks(text: str) -> list[tuple[str, str]]:
    """Return a list of (raw_inner, normalized_target) pairs from markdown text."""
    cleaned = strip_code_segments(text)
    links: list[tuple[str, str]] = []
    for match in WIKILINK_RE.finditer(cleaned):
        raw = match.group(1).strip()
        if not raw:
            continue
        # Handle both standard |alias and table-escaped \|alias.
        target_part = re.split(r"\\?\|", raw, maxsplit=1)[0]
        # Strip #heading or #^block references.
        target_part = target_part.split("#", maxsplit=1)[0].strip()
        links.append((raw, target_part))
    return links


def parse_frontmatter(text: str) -> tuple[bool, dict[str, str]]:
    """Parse top-of-file YAML frontmatter into a flat key -> value mapping.

    Supports scalar values, inline lists (`tags: [a, b]`), and indented block lists
    under a key (`tags:\n  - a`).
    """
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return False, {}

    end_index: int | None = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() in ("---", "..."):
            end_index = idx
            break

    if end_index is None:
        return False, {}

    fields: dict[str, str] = {}
    current_key: str | None = None
    for raw_line in lines[1:end_index]:
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if raw_line[:1].isspace() and current_key is not None:
            # Continuation / block list item for the previous key.
            item = stripped.lstrip("-").strip()
            if item:
                existing = fields[current_key]
                fields[current_key] = f"{existing}, {item}" if existing else item
            continue
        match = FRONTMATTER_KEY_RE.match(raw_line)
        if match:
            key = match.group(1).strip()
            value = match.group(2).strip()
            fields[key] = value
            current_key = key
        else:
            current_key = None

    return True, fields


def is_empty_yaml_value(value: str) -> bool:
    """Return True if a parsed frontmatter value represents an empty scalar or list."""
    normalized = value.strip()
    return normalized in ("", "[]", "{}", "null", "~", '""', "''")


def build_note_lookup(
    vault_root: Path, md_files: Sequence[Path]
) -> tuple[dict[str, Path], dict[str, list[Path]]]:
    """Build case-insensitive lookup tables for relative paths and bare note stems."""
    by_rel_path: dict[str, Path] = {}
    by_stem: dict[str, list[Path]] = {}
    vault_name = vault_root.name.lower()

    for path in md_files:
        rel_posix = path.relative_to(vault_root).as_posix()
        rel_no_ext = rel_posix[:-3] if rel_posix.lower().endswith(".md") else rel_posix
        keys = (
            rel_posix.lower(),
            rel_no_ext.lower(),
            f"{vault_name}/{rel_posix.lower()}",
            f"{vault_name}/{rel_no_ext.lower()}",
        )
        for key in keys:
            by_rel_path[key] = path
        by_stem.setdefault(path.stem.lower(), []).append(path)

    return by_rel_path, by_stem


def resolve_wikilink(
    target: str,
    source_file: Path,
    vault_root: Path,
    by_rel_path: dict[str, Path],
    by_stem: dict[str, list[Path]],
) -> Path | None:
    """Resolve a wikilink target to an existing note path, or None if broken."""
    if not target:
        # Same-file heading/block link such as [[#Section]].
        return source_file

    normalized = target.replace("\\", "/").lstrip("/")
    norm_lower = normalized.lower()

    if norm_lower in by_rel_path:
        return by_rel_path[norm_lower]

    if not norm_lower.endswith(".md") and f"{norm_lower}.md" in by_rel_path:
        return by_rel_path[f"{norm_lower}.md"]

    # Bare filename / shortest-path resolution within the scanned vault.
    if "/" not in normalized:
        stem_key = norm_lower[:-3] if norm_lower.endswith(".md") else norm_lower
        matches = by_stem.get(stem_key)
        if matches:
            return matches[0]

    # Fallback: direct file existence relative to vault_root or its parent Obsidian vault.
    candidates = [vault_root / normalized, vault_root.parent / normalized]
    if not Path(normalized).suffix:
        candidates.extend(
            [vault_root / f"{normalized}.md", vault_root.parent / f"{normalized}.md"]
        )
    for candidate in candidates:
        if candidate.is_file():
            return candidate.resolve()

    return None


def lint_vault(vault_root: Path, max_lines: int = DEFAULT_MAX_LINES) -> LintReport:
    """Run all lint checks against the given vault directory."""
    resolved_root = vault_root.resolve()
    if not resolved_root.is_dir():
        raise FileNotFoundError(f"Vault directory not found: {resolved_root}")

    md_files = sorted(
        p.resolve() for p in resolved_root.rglob("*.md") if p.is_file()
    )
    report = LintReport(vault_root=resolved_root, scanned_files=len(md_files))
    by_rel_path, by_stem = build_note_lookup(resolved_root, md_files)

    referenced_by_indexes: set[Path] = set()
    root_index = (resolved_root / "_index.md").resolve()

    for md_file in md_files:
        text = md_file.read_text(encoding="utf-8-sig")
        line_count = len(text.splitlines())

        # Check 3a: line count
        if line_count > max_lines:
            report.line_limit_issues.append(
                LineLimitIssue(path=md_file, line_count=line_count, max_lines=max_lines)
            )

        # Check 3b: YAML frontmatter
        has_fm, fields = parse_frontmatter(text)
        if not has_fm:
            report.frontmatter_issues.append(
                FrontmatterIssue(path=md_file, reason="missing YAML frontmatter")
            )
        else:
            missing_fields = [
                req
                for req in REQUIRED_FRONTMATTER_FIELDS
                if req not in fields or is_empty_yaml_value(fields[req])
            ]
            if missing_fields:
                joined = ", ".join(missing_fields)
                report.frontmatter_issues.append(
                    FrontmatterIssue(
                        path=md_file, reason=f"missing required frontmatter field(s): {joined}"
                    )
                )

        # Check 1 & collect Check 2 references: wikilinks
        is_index_file = md_file.name.lower() == "_index.md"
        for raw_link, target in extract_wikilinks(text):
            resolved_target = resolve_wikilink(
                target=target,
                source_file=md_file,
                vault_root=resolved_root,
                by_rel_path=by_rel_path,
                by_stem=by_stem,
            )
            if resolved_target is None:
                report.broken_links.append(
                    BrokenLink(source=md_file, raw_link=raw_link, target=target)
                )
            elif is_index_file:
                referenced_by_indexes.add(resolved_target.resolve())

    # Check 2: unreferenced markdown files (root _index.md is the entry point)
    for md_file in md_files:
        if md_file == root_index:
            continue
        if md_file not in referenced_by_indexes:
            report.unreferenced_files.append(md_file)

    return report


def format_report(report: LintReport) -> str:
    """Format a LintReport into a human-readable CLI summary."""
    lines: list[str] = [
        f"Vault: {report.vault_root}",
        f"Scanned {report.scanned_files} markdown file(s).",
    ]

    def rel(path: Path) -> str:
        try:
            return path.relative_to(report.vault_root).as_posix()
        except ValueError:
            return str(path)

    if report.broken_links:
        lines.append(f"\nBroken wikilinks ({len(report.broken_links)}):")
        for item in report.broken_links:
            lines.append(f"  - {rel(item.source)}: [[{item.raw_link}]] -> target not found")

    if report.unreferenced_files:
        lines.append(
            f"\nUnreferenced notes not linked in any _index.md ({len(report.unreferenced_files)}):"
        )
        for path in report.unreferenced_files:
            lines.append(f"  - {rel(path)}")

    if report.frontmatter_issues:
        lines.append(f"\nFrontmatter issues ({len(report.frontmatter_issues)}):")
        for item in report.frontmatter_issues:
            lines.append(f"  - {rel(item.path)}: {item.reason}")

    if report.line_limit_issues:
        lines.append(f"\nLine-limit violations ({len(report.line_limit_issues)}):")
        for item in report.line_limit_issues:
            lines.append(
                f"  - {rel(item.path)}: {item.line_count} lines (max {item.max_lines})"
            )

    if report.total_issues == 0:
        lines.append("\nOK: No issues found.")
    else:
        lines.append(f"\nFound {report.total_issues} issue(s).")

    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Lint an Obsidian AI-Memory vault for broken wikilinks, unindexed notes, frontmatter, and length."
    )
    parser.add_argument(
        "--vault",
        type=Path,
        default=DEFAULT_VAULT_PATH,
        help=f"Path to the AI-Memory directory to scan (default: {DEFAULT_VAULT_PATH}).",
    )
    parser.add_argument(
        "--max-lines",
        type=int,
        default=DEFAULT_MAX_LINES,
        help=f"Maximum allowed lines per note (default: {DEFAULT_MAX_LINES}).",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        report = lint_vault(args.vault, max_lines=args.max_lines)
    except FileNotFoundError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    print(format_report(report))
    return 0 if report.total_issues == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
