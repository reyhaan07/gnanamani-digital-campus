# Testing report – 15 Dec 2026

All suites run in CI-equivalent conditions (Node 22, headless Chromium with software WebGL).

| Suite | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | Pass |
| Unit: enquiry validation & error mapping, sun position & geo frame | `npm test` (tests/unit) | 15 / 15 pass |
| Database: schema, RLS, functions on real Postgres (PGlite) with Supabase auth stubbed | `npm test` (tests/db) | 14 / 14 pass |
| End-to-end: public site, enquiry, admin guard, 3D campus, WebGL fallback, animation effects | `npm run test:e2e` | 17 / 17 pass (desktop + mobile, 17 Dec) |
| Production build | `npm run build` | Pass (29 routes) |

## What the database tests prove
- Anonymous visitors see only `published` rows; pending buildings and facilities stay hidden.
- Anonymous visitors cannot read enquiries, audit logs, documents or role assignments, and cannot write content.
- `submit_enquiry()` enforces consent, Indian mobile format, email format and request type; normalises `+91`/`0` prefixes; links duplicates (same phone or email within 30 days); rate-limits 5/hour per IP hash.
- Admission admins can progress an enquiry but cannot move it backwards or edit submitted personal details.
- Faculty, content editors and unassigned users cannot read enquiries.
- Content editors can draft but not publish; the principal can publish and is stamped as verifier; changes are audit-logged.
- Faculty profiles cannot be published without consent.
- Improvement proposals follow PROPOSED → UNDER_REVIEW → APPROVED → IN_PROGRESS → COMPLETED; only `proposals.approve` holders approve.
- `dashboard_summary()` returns only what each role may see; faculty are refused.
- Only `users.manage` (Super Admin) can grant roles.

## What the end-to-end tests prove
- Home page shows sourced figures and renders unverified sections as "Awaiting approved text".
- Department pages show programmes and labs, and show fees as pending rather than inventing them.
- Placements table separates unique students placed from total offers.
- The enquiry form validates on the client. Without a database it reports that enquiries are not connected and never fakes success.
- `/admin` is guarded.
- 3D campus loads (≈13–17 s on software rendering; a real GPU is much faster). It covers clicking a building to open its card, entering an illustrative interior and exiting, all six required views plus ground walk, the evening toggle, the guided tour, and the keyboard-accessible building list, with no page errors.
- Without WebGL the viewer falls back to the poster and video.

## Not yet tested (needs a live Supabase project)
- Real sign-in, session refresh and server actions against Supabase Auth (the logic is covered at SQL level by the RLS tests).
- CSV export with real data.
- Storage uploads and document versioning UI (UI not built yet; SQL rules exist).
- Performance on low-end Android phones and real GPUs; screen-reader audit (NVDA/TalkBack).

## Animation effects (16 Dec 2026)
- Intro is visual only (pointer-events off), plays once per session and is skipped on other pages and for reduced motion.
- Book flip turns by button and arrow keys; flashlight toggles on and Esc exits.
- With `prefers-reduced-motion: reduce` there's no intro and all reveal content is fully visible.
- Visual check on desktop and mobile screenshots of every effect. WebGL effects (silk, ripple) were checked on software rendering; real GPUs are smoother.
- Colour themes: switching recolours the site, persists across reloads; header fits from 360 px to 1440 px without overflow; sunset text picks the higher-contrast ink per theme.

## 3D performance (16 Dec 2026, software renderer, 1280×720)
| Metric | Before | After |
|---|---|---|
| Draw calls per frame | 1,378 (+ shadow pass every frame) | ~215 (shadow baked once) |
| Triangles per frame (high) | 1.40 M | 0.60 M |
| Frames rendered while the view is still | continuous (60/s target, with AO + bloom) | 0 |
| Page frame rate while idle on the 3D page | ~1 fps (software) | 60 fps |
| Environment step at load | 220–330 ms (HDRI download + decode) | ~50 ms (generated) |
| Full 3D e2e test duration | 3.1 min | 53 s |

## 3D campus on the real map (17 Dec 2026)
| Check | Result |
|---|---|
| Sun position unit tests (solstice noon elevation/azimuth, sunrise/sunset azimuth and time, night, IST conversions, frame round-trip) | 7 / 7 pass |
| e2e: views, building card, interior, compass north-up, zoom, sun panel (Sunset → fixed, Now → live), 9-stop tour, street level in/out, building list, OSM attribution link | pass |
| e2e: real surroundings and sun (NH 44 and village labels present; 21 Dec solar noon → azimuth 180 ± 1°, elevation 54.5–55.8°; night < −30°) | pass |
| e2e: idle view renders 0 frames; draw calls < 400; triangles < 700 k (low quality) | pass (130 calls, 0.38 M triangles) |
| e2e: Google satellite ground with the Map Tiles API **mocked** (createSession → session, all tiles requested and loaded, attribution text and Google logo shown, OSM layer hidden) | pass – the real API is untested until a key exists |
| e2e: Esri World Imagery ground with the ArcGIS service **mocked** (service metadata → attribution "Powered by Esri · …", every tile requested with the key and loaded, OSM layer hidden) | pass – untested against the real service until a free key exists |
| Visual check (screenshots, software rendering): aerial, Main Block front, top view vs the satellite map, street level at the gate, morning 07:00, dusk 18:30, night 21:00, phone layout with sun panel | done |
