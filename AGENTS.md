# AGENTS.md

## Project Overview
This repository (`GEMINIAITESTS`) hosts `vault_lint.py`, a stdlib-only Python 3 CLI linter for Obsidian `AI-Memory` vaults (default path: `C:\Users\matia\Oxygen\AI-Memory`).

### What `vault_lint.py` Checks
1. **Broken `[[wikilinks]]`** — flags wikilinks pointing to non-existent notes (ignoring fenced/inline code blocks and supporting aliases, `#heading` anchors, and `AI-Memory/`-prefixed paths).
2. **Unreferenced notes** — flags `.md` files inside the scanned vault (other than the root `_index.md`) that are not linked from any `_index.md` file.
3. **Frontmatter & length** — flags notes missing YAML frontmatter (`tags` and `updated` fields) or exceeding 120 lines (configurable via `--max-lines`).

## Repository Layout
- `vault_lint.py` — CLI entrypoint and lint logic.
- `tests/test_vault_lint.py` — `pytest` unit tests using temporary `tmp_path` vault fixtures.

## Commands
- **Run tests:** `python -m pytest -v`
- **Lint default vault:** `python vault_lint.py`
- **Lint custom vault:** `python vault_lint.py --vault <path>`
