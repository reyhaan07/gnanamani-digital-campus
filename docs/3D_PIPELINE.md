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

## Runtime model (Dec 2026)
- Static scene, render-on-demand: frames are drawn only when the camera or state changes; a resting view triggers one refined frame with N8AO ambient occlusion (high quality only).
- Sun shadow map is rendered once (`renderer.shadowMap.autoUpdate = false`) and refreshed only on day/evening switch or entering/leaving an interior.
- Static meshes are merged per material inside each building group (picking still works) and globally for scenery.
- Interiors are constructed on first entry.
- Main Block geometry follows the aerial photograph supplied by the college; other blocks are still approximate until photographs or plans arrive.

## Geographic frame and data (17 Dec 2026)
- **Frame** (`src/campus/geo.js`): origin at the Google Maps pin "Gnyanamani Educational Institutions – Main Block", 11.42024 N, 78.15765 E. 1 unit = 1 m, +x east, +z south, +y up. `toLocal(lat, lon)` / `toLatLon(x, z)` use WGS84 metres-per-degree at the origin (error < 1 m within 10 km).
- **Campus layout** (`engine.js`, section "campus buildings"): positions and orientations read from the Google satellite view at zoom 18–20 (as a visual reference only; no imagery is copied into the model). Six footprints come from OpenStreetMap and are shifted +12 m east / +10 m south onto the imagery (`OFF`). Campus roads (`CROADS`) are approximate. Replace both with the college's site plan when it arrives.
- **Surroundings** (`public/campus/osm-context.json`, built by `src/campus/context.js`): OpenStreetMap extract (bbox 78.1350,11.3990 – 78.1800,11.4420), © OpenStreetMap contributors, ODbL 1.0 – attribution is shown in the viewer. Field patchwork, plantation rows and village houses are procedural and placed only where the map shows farmland or a village.
- **Sun** (`geo.js → sunPosition`): NOAA/Meeus equations with refraction, checked against solstice noon elevations and sunrise/sunset azimuths (tests/unit/geo.test.ts). The viewer follows the real IST clock by default; `setSunTime(date)` fixes it.
- **Shadows**: one 4096 px (high) shadow map over the campus (±345 m around 100 E, 62 S), re-rendered only when the sun moves (≤ once a minute in live mode).
- **Satellite imagery ground** (`src/campus/satellite.js`, optional): Web-Mercator tiles in three rings (z13 ±6 km, z15 ±2.4 km, z17 ±520 m, ~50 tiles per visit) on the flat ground, mostly self-lit so the imagery's own light is kept. Providers: **Esri World Imagery** via a free ArcGIS Location Platform key (`NEXT_PUBLIC_ARCGIS_API_KEY`; 2M basemap tiles/month free; attribution "Powered by Esri · Source: …" from the service) or **Google Map Tiles API** (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`; billing required; Google logo + attribution from `tile/v1/viewport`). Google wins if both keys are set. Photorealistic 3D Tiles were not used because Google has no 3D buildings here (checked in Google Earth).

## Navigation
Map mode uses three's `MapControls` (pan with left drag, rotate/tilt with right drag or Ctrl/Shift + drag, zoom to cursor, arrow keys when the canvas has focus) plus compass, 2D/3D and zoom buttons. Street level drops the camera to 1.7 m at the centre of the view; drag to look, click the ground to walk there, W A S D to move.

## Realism layer (`src/campus/realism.js`)
Soft PCSS shadows, sky-derived PMREM environment, pond water with reflections, procedural detail normals, particles, god-ray pass and colour-grade pass (composer: N8AO → god rays → Output → grade on settled frames; RenderPass → Output → grade while moving), and an on-demand path-traced photo mode. All procedural: no downloaded HDRI or textures.
