# Development status

_Last updated: 17 Dec 2026_

## Completed and tested
| Area | Notes |
|---|---|
| Phase 0 docs | `docs/ARCHITECTURE.md`, `DATABASE.md`, `ROADMAP.md`, `DATA_SOURCES.md`, `3D_PIPELINE.md` |
| Database | All entities in the brief + facts table, 10 roles / 22 permissions, RLS on every table, publish guard, audit log, enquiry workflow, proposal workflow, dedupe, rate limit, dashboard RPC |
| Verified seed | 15 departments, 14 programmes, 72 named labs, placement stats, accreditations, 11 buildings, 13 facilities (2 pending) |
| Public website | Home (all requested sections), departments + detail, facilities, placements, admissions (enquiry, comparison), 3D tour page, sitemap, robots, JSON-LD, security headers |
| Admissions | Enquiry form → API → `submit_enquiry()`; admin list/filter/search, detail, status pipeline, assign, follow-ups, counselling/visit booking, CSV export |
| Management dashboard | Overview metrics from `dashboard_summary()` (role-aware) |
| 3D performance & realism (16 Dec) | Main Block rebuilt from the college's aerial photograph (G+3 quadrangle, column verandas with pale-yellow bands, semicircular central bay, slit stair drums, rear block with rooftop pavilions, open-frame staircase tower). Static model: moving people, traffic, buses, flag and fans removed. Render-on-demand (0 frames while still), static baked sun shadow, ambient occlusion only on the resting frame, no bloom, draw calls 1,378 → ~215, triangles 1.4M → ~0.6M, interiors built on first entry, neutral generated environment (no HDRI download), overcast daylight with neutral tone mapping. Hosting moved to Railway Singapore. |
| 3D campus on the real map (17 Dec) | **Geography:** scene registered to the Google Maps pin of the Main Block (11.42024 N, 78.15765 E), metres east/south. **Campus layout re-placed from the satellite map:** NH 44 runs north–south along the west side, main gate from NH 44 near the ATMs, Main Block is a three-wing chevron facing north onto the lawns (bay, stair drums and rooftop solar where the satellite image shows them), College of Engineering beside the highway, Mother Teresa Hostel to the north, canteen, playground, sports ground (oval), sheds, ponds; 6 footprints are OpenStreetMap outlines shifted onto the imagery, the rest are hand-placed. **Surroundings (OpenStreetMap, ODbL):** 226 roads incl. both NH 44 carriageways, 40 buildings (Paavai institutions, Rasipuram GH…), villages and landmarks with names, railway; field patchwork, coconut plantations east of the campus, village houses only where OSM maps a village/residential area (procedural filler); Kolli Hills on the SE horizon. **Real sun:** NOAA solar position for the campus and IST time, live by default (re-checked every minute), time slider/date picker/presets; sky, fog, light colour, shadows, window and street lights follow sun elevation incl. twilight and night. **Google-Maps-style navigation:** drag pan, right/Ctrl-drag rotate & tilt, wheel/pinch zoom to cursor, double-click zoom, arrow keys, compass (north up), 2D/3D, zoom buttons, street level ("pegman") with click-to-walk, map labels with occlusion. **Optional satellite imagery ground:** free Esri World Imagery (`NEXT_PUBLIC_ARCGIS_API_KEY`, free ArcGIS Location Platform account) or Google Map Tiles (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, needs billing), with the provider's attribution; both tested only against mocked services (no key yet). |
| 3D campus | Views (Aerial, Main Block, From NH 44, East, South, Top) + street level, click/keyboard building selection with info cards, 5 illustrative interiors with walk-around, guided 9-stop tour, real-time sun, auto low-quality mode, WebGL fallback to video. Load ≈ 3.5 s (low) / 5.6 s (high) on software rendering; 130 draw calls, 0.38 M triangles (low); 0 frames while still |
| Motion & visual design | Four switchable 3-colour themes (header picker, remembered per device; default Translucent Blue): Translucent Blue (deep sapphire · azure · ice blue), Graphite Red (light gray · charcoal · hidden red #c1121f), Mint Violet (mint · black · electric violet), Classic (navy · gold · cream). Every utility colour is remapped to mixes of the active theme's three; WebGL/canvas effects recolour live. Effects: glass-shatter intro (once per session), silk WebGL background, flashlight mode, pour-scroll text, pond-ripple WebGL water, photo trail, sunset scroll scene, follow-text cursor ribbon, department book flip, liquid-glass header/cards, scroll reveal + count-up numbers. All respect prefers-reduced-motion and pause off-screen. |
| Typography & photos | IBM Plex Sans throughout, semibold headings; real aerial photo of the Main Block (supplied by the user) in the hero, photo trail and ripple section, labelled as a photograph |
| Tests | 29 unit/DB (incl. 7 sun/geo checks), 17 e2e runs (15 desktop + 2 mobile; incl. effects, themes, no-render-while-idle guard, real sun and surroundings, mocked Google and Esri imagery), typecheck, build |

## Pending (next phases, in order)
1. Admin CRUD for departments, programmes, labs, facilities, facts with draft → publish workflow UI (SQL rules already enforce it)
2. Placement report upload (Storage) and department-wise placement entry
3. Infrastructure registry UI (buildings → floors → rooms → equipment) and maintenance requests
4. Document management UI with versions and approvals
5. Improvement proposals board and growth dashboard; AI recommendations job (read-only, evidence-linked)
6. Marketing campaigns + analytics capture (`track_event` RPC exists)
7. Users & roles UI for Super Admin
8. News/events, achievements, testimonials, alumni pages
9. Floor navigation inside buildings in the 3D viewer (needs floor plans)

## Blocked on the college
- **Satellite imagery under the model (optional):** free route – create a free ArcGIS Location Platform account (no card), make an API key with the basemap privilege restricted to the site's addresses, set `NEXT_PUBLIC_ARCGIS_API_KEY` on Railway and rebuild (2M tiles/month free, ~50 per visit; with pay-as-you-go off it stops instead of billing). Paid route – Google Map Tiles API with billing (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`). Until then the ground is drawn from OpenStreetMap data. Neither provider has 3D buildings for this campus.
- **Site plan (CAD/PDF):** exact outlines, heights and floor counts; current shapes are traced by eye from the map (positions within a few metres, shapes approximate)
- **Names and use of 14 unnamed buildings** (listed by position in the 3D viewer, e.g. "Block east of the Main Block"); only Main Block, College of Engineering, Mother Teresa Hostel and the canteen are named on the public map. The old invented placement of EEE/Mech/Civil/ECE/PG blocks, library and hostels was removed; those records stay in the database without a 3D position until the college maps them
- Floor counts, building-to-department mapping → 3D accuracy
- Real interior photos or 360° captures → replace illustrative interiors
- More real photographs (other blocks, labs, library, sports, events): the workspace cannot download from gct.org.in or Google; attach them or allow the domain
- Aerial/drone photos of the other blocks → rebuild them the way the Main Block was rebuilt
- Vision, mission, principal's and management's messages, logo files
- Approved fees, intake, eligibility, admission dates, scholarships, brochure
- Faculty profiles with consent; highest/average package; department-wise placements
- Admissions phone, email, WhatsApp number

## Realism pass (30 Dec 2026) — implemented and tested
High quality only unless noted. Verified: tsc clean, vitest 29/29, Playwright 19/19 (new realism test + directions test).
- Soft shadows: PCSS-style contact-hardening filter patched into three's PCF-soft shadow chunk (sun 0.53°, exaggerated ×3).
- Environment map / "HDRI sky": generated from the live, sun-driven sky (PMREM, both qualities). Not a photographed HDRI: a photo would fix the sun in one place.
- Water shader + planar reflections: three Water (mirror render) on the two ponds north of the hostels; positions/sizes approximate from imagery. Ripples move while the camera moves (render-on-demand keeps idle at 0 frames).
- Textures / normal maps: existing facade PBR maps plus a procedural detail normal map on materials that had none.
- Ambient occlusion: N8AO on the settled frame (existing).
- Particles: sunlit dust by day, fireflies at night (illustrative, not observed).
- Volumetric light: screen-space light shafts from an occlusion mask, settled frame only, when the sun is low and in view.
- Colour grade: saturation/contrast/warmth/vignette pass after tone mapping, tuned by time of day.
- Path tracing: "📷 Photo mode" (three-gpu-pathtracer 0.0.23) progressively path-traces the campus core around the view; any camera move ends it. Slow on integrated GPUs; not real-time. Sky in photo mode is a gradient from the live sky colours.

## Digital-twin groundwork (30 Dec 2026) — implemented and tested (Playwright 19/19)
- `src/campus/assets.js`: 12 branded college buses (≈11 × 2.55 × 3.25 m, tyres, mirrors, lamps, glass; text "GNANAMANI COLLEGE OF TECHNOLOGY"; yellow livery is PENDING the college's bus photos; logo slot empty until the official file is supplied), SUVs, motorcycles, scooters, bicycles, 56 streetlights (lit at night), zebra crossings, parking bay lines, front-drive sidewalk, ~196 walking/standing students (high quality only; toggle `setPeople`).
- Placements: `public/campus/placements.json` (admin-editable). Bus bay/parking = PENDING VERIFICATION (frontage parking from imagery) until the user marks them.
- Photogrammetry / Gaussian splat: `public/campus/twin.json` {url, position, rotation, scale} loads a georeferenced .splat/.ply/.ksplat via @mkkellogg/gaussian-splats-3d. Loader tested with a synthetic file only; NO real reconstruction exists yet (needs the drone capture).
