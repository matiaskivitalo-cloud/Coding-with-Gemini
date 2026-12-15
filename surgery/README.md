# Pocket Surgeon: Trauma Shift

A fast-paced 2D arcade surgery game built with HTML5 Canvas, CSS, and modular ES6 JavaScript. Step into the operating theater across **4 escalating trauma cases**, manage active bleeders under pressure, chain clean surgical actions for high combos, and earn an **S-Rank** before the timer expires.

## Key Features (v2 — Trauma Shift)

- **4 Escalating Surgical Cases (`C1`–`C4`)** — Progress from routine foreign-body extraction to complex multi-hazard trauma operations, with per-case star tracking in the top telemetry HUD.
- **4-Step Surgical Pipeline**:
  1. **Disinfect (`Swab`)** — Wipe away all germ clusters around the surgical site.
  2. **Incise (`Scalpel`)** — Trace cleanly along the guided incision path to open the surgical field.
  3. **Extract (`Tweezers`)** — Grip and maneuver embedded shards/fragments out through the extraction zone without hitting tissue walls.
  4. **Close (`Suture`)** — Stitch all incision anchor points in sequence to close the wound.
- **Active Bleeders & Emergency `Bio-Gel`** — Mistakes or ruptured vessels trigger active hemorrhages (`BLEED!`) that continuously drain patient **Stability** and spike heart rate (**BPM**). Deploy limited **Bio-Gel** charges to seal bleeders and stabilize vitals.
- **Arcade Scoring, Combos & Surgical Grades** — Build combo multipliers (`x2`, `x3`, …) through rapid, mistake-free precision to maximize score, earn up to **3 Stars (★★★)**, and achieve surgical rank grades from **S** down to **F**.
- **Live Surgical Telemetry** — Real-time ECG waveform monitor, dynamic BPM heart readout, stability bar, and procedural Web Audio sound effects.

## Controls

- **Mouse / Pointer**: Aim the active surgical instrument; click/hold and drag to operate.
- **`1`**: Select **Swab** (Disinfect)
- **`2`**: Select **Scalpel** (Incise)
- **`3`**: Select **Tweezers** (Extract)
- **`4`**: Select **Suture** (Stitch)
- **`5`**: Select **Bio-Gel** (Seal active bleeders / stabilize patient)
- **`M`**: Toggle sound effects on/off (or click **🔊** in the top HUD)

## Project Structure

```text
surgery/
├── index.html      # App shell, telemetry HUD, canvas stage, grade modal, and 5-tool tray
├── styles.css      # Immersive operating-theater UI, responsive stage sizing, and animations
├── README.md       # Project overview, controls, and local run instructions
└── js/
    ├── main.js     # Game loop, pointer/keyboard input, case switching, and HUD bindings
    ├── game.js     # Surgical case definitions, 4-step state machine, bleeders, and scoring
    ├── renderer.js # 2D Canvas rendering for anatomy, tools, particles, and ECG waveform
    └── audio.js    # Procedural Web Audio synthesizer for surgical cues and vitals
```

## Running Locally

Because the game uses ES modules (`<script type="module">`), serve the directory over a local HTTP server rather than opening `index.html` directly via `file://`:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.
