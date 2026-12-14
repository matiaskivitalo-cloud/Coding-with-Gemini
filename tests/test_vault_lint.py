from __future__ import annotations

from pathlib import Path
import pytest

import vault_lint


def write_note(path: Path, content: str) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return path


def make_clean_vault(tmp_path: Path) -> Path:
    vault = tmp_path / "AI-Memory"
    write_note(
        vault / "_index.md",
        "---\n"
        "tags: [ai-memory, index]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "# Root Index\n"
        "- [[AI-Memory/projects/_index|Projects]]\n"
        "- `[[AI-Memory/example/ignored-inline]]`\n"
        "```markdown\n"
        "[[AI-Memory/example/ignored-fenced]]\n"
        "```\n",
    )
    write_note(
        vault / "projects" / "_index.md",
        "---\n"
        "tags:\n"
        "  - ai-memory\n"
        "  - projects\n"
        "updated: 2026-12-14\n"
        "---\n"
        "Root: [[AI-Memory/_index|Root]]\n"
        "- [[AI-Memory/projects/demo#Overview|Demo Project]]\n",
    )
    write_note(
        vault / "projects" / "demo.md",
        "---\n"
        "tags: [ai-memory, project]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "Index: [[projects/_index|Projects]] | Local: [[#Overview]]\n"
        "## Overview\n"
        "- Clean project note.\n",
    )
    return vault


def test_clean_vault_passes(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    vault = make_clean_vault(tmp_path)
    report = vault_lint.lint_vault(vault)

    assert report.scanned_files == 3
    assert report.total_issues == 0
    assert report.broken_links == []
    assert report.unreferenced_files == []
    assert report.frontmatter_issues == []
    assert report.line_limit_issues == []

    exit_code = vault_lint.main(["--vault", str(vault)])
    captured = capsys.readouterr()
    assert exit_code == 0
    assert "OK: No issues found." in captured.out


def test_broken_wikilinks_detected(tmp_path: Path) -> None:
    vault = make_clean_vault(tmp_path)
    write_note(
        vault / "projects" / "demo.md",
        "---\n"
        "tags: [ai-memory, project]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "- Valid bare link: [[_index]]\n"
        "- Broken link: [[AI-Memory/projects/does-not-exist|Missing]]\n"
        "- Broken escaped alias: [[missing-note\\|Alias]]\n",
    )

    report = vault_lint.lint_vault(vault)
    targets = {item.target for item in report.broken_links}
    assert targets == {"AI-Memory/projects/does-not-exist", "missing-note"}


def test_unreferenced_notes_detected(tmp_path: Path) -> None:
    vault = make_clean_vault(tmp_path)
    orphan = write_note(
        vault / "projects" / "orphan.md",
        "---\n"
        "tags: [ai-memory]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "# Orphan\n",
    )
    unlinked_subindex = write_note(
        vault / "archive" / "_index.md",
        "---\n"
        "tags: [ai-memory, index]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "# Archive\n",
    )

    report = vault_lint.lint_vault(vault)
    assert set(report.unreferenced_files) == {orphan.resolve(), unlinked_subindex.resolve()}


def test_frontmatter_validation(tmp_path: Path) -> None:
    vault = make_clean_vault(tmp_path)
    no_fm = write_note(vault / "projects" / "no-fm.md", "# No Frontmatter\n")
    missing_updated = write_note(
        vault / "projects" / "missing-updated.md",
        "---\n"
        "tags: [ai-memory]\n"
        "---\n"
        "# Missing updated\n",
    )
    empty_tags = write_note(
        vault / "projects" / "empty-tags.md",
        "---\n"
        "tags: []\n"
        "updated: 2026-12-14\n"
        "---\n"
        "# Empty tags\n",
    )
    write_note(
        vault / "projects" / "_index.md",
        "---\n"
        "tags: [ai-memory, index]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "- [[AI-Memory/projects/demo]]\n"
        "- [[AI-Memory/projects/no-fm]]\n"
        "- [[AI-Memory/projects/missing-updated]]\n"
        "- [[AI-Memory/projects/empty-tags]]\n",
    )

    report = vault_lint.lint_vault(vault)
    issues_by_path = {issue.path: issue.reason for issue in report.frontmatter_issues}
    assert issues_by_path[no_fm.resolve()] == "missing YAML frontmatter"
    assert "updated" in issues_by_path[missing_updated.resolve()]
    assert "tags" in issues_by_path[empty_tags.resolve()]


def test_line_limit_validation(tmp_path: Path) -> None:
    vault = make_clean_vault(tmp_path)
    exact_120_body = "\n".join(f"- line {i}" for i in range(116))
    over_120_body = "\n".join(f"- line {i}" for i in range(117))

    exact = write_note(
        vault / "projects" / "exact.md",
        f"---\ntags: [ai-memory]\nupdated: 2026-12-14\n---\n{exact_120_body}\n",
    )
    too_long = write_note(
        vault / "projects" / "too-long.md",
        f"---\ntags: [ai-memory]\nupdated: 2026-12-14\n---\n{over_120_body}\n",
    )
    write_note(
        vault / "projects" / "_index.md",
        "---\n"
        "tags: [ai-memory, index]\n"
        "updated: 2026-12-14\n"
        "---\n"
        "- [[AI-Memory/projects/demo]]\n"
        "- [[AI-Memory/projects/exact]]\n"
        "- [[AI-Memory/projects/too-long]]\n",
    )

    report = vault_lint.lint_vault(vault)
    assert len(exact.read_text(encoding="utf-8").splitlines()) == 120
    assert len(report.line_limit_issues) == 1
    assert report.line_limit_issues[0].path == too_long.resolve()
    assert report.line_limit_issues[0].line_count == 121


def test_cli_exit_codes_for_issues_and_missing_vault(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    missing = tmp_path / "does-not-exist"
    assert vault_lint.main(["--vault", str(missing)]) == 2
    assert "Vault directory not found" in capsys.readouterr().err

    vault = make_clean_vault(tmp_path)
    write_note(
        vault / "projects" / "orphan.md",
        "---\ntags: [ai-memory]\nupdated: 2026-12-14\n---\n# Orphan\n",
    )
    assert vault_lint.main(["--vault", str(vault)]) == 1
    output = capsys.readouterr().out
    assert "Unreferenced notes" in output
    assert "projects/orphan.md" in output
