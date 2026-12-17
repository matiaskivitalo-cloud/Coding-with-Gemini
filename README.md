# Coding with Gemini

A collection of small, AI-assisted and AI-built projects created while learning how to work with Gemini and agentic coding workflows.

## Projects

### `vault_lint.py`
A stdlib-only Python 3 CLI linter for Obsidian `AI-Memory` markdown vaults.

**Checks:**
- Broken `[[wikilinks]]` pointing to non-existent notes (ignoring code blocks/inline code and handling aliases, `#heading` anchors, and `AI-Memory/`-prefixed paths).
- `.md` files not referenced by any `_index.md` file.
- Missing YAML frontmatter (`tags` and `updated` fields) or notes exceeding 120 lines.

**Usage:**
```bash
# Lint the default vault (C:\Users\matia\Oxygen\AI-Memory)
python vault_lint.py

# Lint a custom vault path
python vault_lint.py --vault /path/to/AI-Memory

# Run unit tests
python -m pytest -v
```

### `sys_snap.py`
A stdlib-only Python 3 CLI tool that collects a Windows hardware and network snapshot (CPU, GPU with 64-bit VRAM detection, RAM, local drives, and active network adapter + `1.1.1.1` ping latency).

**Usage:**
```bash
# Markdown snapshot
python sys_snap.py --markdown

# JSON snapshot
python sys_snap.py --json
```

### `surgery/` — Pocket Surgeon: Trauma Shift
A zero-dependency 2D arcade surgery game built with HTML5 Canvas, CSS, modular ES6 JavaScript, and procedural Web Audio across 4 escalating trauma cases (`Swab`, `Scalpel`, `Tweezers`, `Suture`, and emergency `Bio-Gel`).

**Usage:**
```bash
cd surgery
python -m http.server 8000
```
Open `http://localhost:8000` in your browser. See [`surgery/README.md`](surgery/README.md) for controls and details.

### `ANATOMY/` — 3D Anatomia (Interactive 3D Local Anatomy Explorer)
A bilingual (**Finnish / English + Latin**) dark-mode 3D medical anatomy atlas covering 825 interactive structures (206 bones, 600 muscles, and 18 core organ/vessel structures), built with React, TypeScript, Vite, Three.js, Tailwind CSS, and Zustand.

**Usage:**
```bash
cd ANATOMY
npm install
npm run dev
```
Open `http://localhost:5173`. See [`ANATOMY/README.md`](ANATOMY/README.md) for full feature documentation.

### `garmin-drink-tracker/`
Sub-project scaffold for **Garmin Drink Tracker** (see [`garmin-drink-tracker/README.md`](garmin-drink-tracker/README.md)).

## Notes
- Code, tests, and documentation in this repository are built with AI assistance as part of hands-on learning and experimentation.
