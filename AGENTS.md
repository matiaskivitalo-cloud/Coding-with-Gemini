# AGENTS.md

## Project Overview
This repository (`GEMINIAITESTS` / `Coding-with-Gemini`) hosts stdlib-only Python 3 CLI utilities built with AI assistance:

1. **`vault_lint.py`** — Linter for Obsidian `AI-Memory` vaults (default path: `C:\Users\matia\Oxygen\AI-Memory`).
   - Checks broken `[[wikilinks]]`, unreferenced `.md` files not linked in any `_index.md`, missing YAML frontmatter (`tags` and `updated`), and notes exceeding 120 lines (`--max-lines`).
2. **`sys_snap.py`** — Windows hardware and network snapshot CLI tool.
   - Collects CPU model/cores/threads/load, GPU name/driver/VRAM (with 64-bit registry lookup for >4 GB GPUs), total/used/free RAM, fixed drive free space (`C:\` + data drives), and active network adapter IPv4, gateway, and ping latency to `1.1.1.1`.
   - Supports `--json`, `--markdown`, and plain-text output (plus `--ping-target`).

## Repository Layout
- `vault_lint.py` — Obsidian `AI-Memory` vault linter CLI.
- `sys_snap.py` — Windows hardware and network snapshot CLI.
- `garmin-drink-tracker/` — Sub-project for **Garmin Drink Tracker** (minimal scaffold).
- `tests/test_vault_lint.py` — `pytest` unit tests using `tmp_path` fixtures.
- `tests/test_sys_snap.py` — `pytest` unit tests mocking PowerShell CIM and `ping` outputs.

## Commands
- **Run all tests:** `python -m pytest -v`
- **Lint default vault:** `python vault_lint.py`
- **Lint custom vault:** `python vault_lint.py --vault <path>`
- **Run system snapshot (Markdown):** `python sys_snap.py --markdown`
- **Run system snapshot (JSON):** `python sys_snap.py --json`
