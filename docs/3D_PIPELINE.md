# 3D pipeline and tools

| Need | Tool | Used here |
|---|---|---|
| Interactive web campus | Three.js 0.170 + N8AO (ambient occlusion) | `src/campus/engine.js` |
| Interchange / cinematic | glTF/GLB → Blender (free) → Unreal Engine 5 or Twinmotion | `Gnanamani Campus Model.glb` (delivered separately, 9 MB) |
| Accurate reconstruction | Drone photogrammetry (RealityCapture / Metashape) or a CAD site plan; 360° camera for rooms | Not yet available |

## Quality tiers
- **High** (desktop GPU): HDRI image lighting, 4K shadows, ambient occlusion, bloom, full vegetation.
- **Low** (mobile / weak GPU / `?quality=low`): no post-processing, 1K shadows, reduced vegetation, pixel ratio 1.
- **Fallback** (no WebGL or init error): poster image + link to the promotional video. The rest of the site is unaffected.

## Replacing approximate geometry
Each building is created through `addBuilding(id, …)` in `engine.js`, keyed by the same `id` as the `buildings` table. When surveyed data arrives, update position/size/floors there (or swap in a GLB per building via `campus_3d_assets`) without touching the viewer UI.
