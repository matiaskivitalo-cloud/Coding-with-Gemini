# 3D Anatomia · Interaktiivinen Lääkisopas (Interactive 3D Local Anatomy Explorer)

Bilingual (**Finnish / English + Latin**) dark-mode glassmorphic 3D medical anatomy atlas built with React, TypeScript, Vite, Three.js (`@react-three/fiber` & `@react-three/drei`), Tailwind CSS, and Zustand.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Runs completely locally with zero external API keys or backend dependencies.

## Key Features
- **825 Interactive 3D Structures:** Full coverage of all **206 individual bones** (`+ knee_joint`), **600 skeletal muscles**, and **18 core nervous, cardiovascular, respiratory, digestive, urinary, and lymphatic structures**, each with bilingual Finnish/English + Latin terminology, origin/insertion/action/innervation/blood supply/articulations, and clinical notes.
- **Dual 3D Pipeline:** Works immediately out of the box with a sculpted procedural human rig (including articulated skeleton and layered musculature) and supports loading external `.glb` models (e.g., Z-Anatomy or BodyParts3D) from `public/models/` or via the top-bar `.GLB` uploader.
- **Free-Moving Camera & Presets:** Smooth orbit, pan, zoom, and free-fly `WASD` / `Q` / `E` navigation (`Shift` boost), plus `Anterior`, `Posterior`, `Lateral`, and `Superior` camera presets.
- **Dissection & Cross-Section Controls:** Independently toggle all 8 anatomical systems, adjust outer-layer opacity, peel dissection layers (`Level 1–4`), and slice through the model live using a `THREE.Plane` cross-section (`Axial / Sagittal / Coronal`).
- **Floating Draggable Pop-Up Cards:** Click any 3D structure or search result to spawn multiple simultaneous glassmorphic info cards tethered to 3D hotspots by 60fps SVG leader lines.
- **Study Tools (`localStorage`):** 3D Click-to-Identify **Quiz Mode** with score/streak tracking, system-filterable **Flashcards**, and structure-linked **Notes & Bookmarks**.

---

*Co-authored by Gemini.*
