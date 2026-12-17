# Custom 3D Anatomical Models (.glb)

Drop any `.glb` anatomical model exported from **Z-Anatomy**, **BodyParts3D**, or Blender into this folder (`public/models/`).

## Quick Setup
1. Name your file `anatomy.glb` (loaded automatically when you switch the viewport to **GLB Model** mode) or load any `.glb` file directly via the top-bar **Load .GLB** picker.
2. Name individual meshes in Blender/Z-Anatomy to match `meshName` entries in `src/data/anatomyData.ts` (e.g. `brain`, `heart`, `lungs`, `liver`, `kidneys`, `knee_joint`, `skull`, `femur`, `pectoralis_major`, `biceps_brachii`, `quadriceps_femoris`). Partial/case-insensitive name matching (e.g. `Cor_Heart`, `Pulmo_Lungs`, `Femur_L`) is also supported automatically.
3. If no `public/models/anatomy.glb` file is present, the app automatically renders the built-in layered procedural 3D human rig so all systems, dissection layers, cross-section planes, and pop-up cards work immediately out of the box.
