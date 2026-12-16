# Testing report – 15 Dec 2026

All suites run in CI-equivalent conditions (Node 22, headless Chromium with software WebGL).

| Suite | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | Pass |
| Unit: enquiry validation & error mapping | `npm test` (tests/unit) | 8 / 8 pass |
| Database: schema, RLS, functions on real Postgres (PGlite) with Supabase auth stubbed | `npm test` (tests/db) | 14 / 14 pass |
| End-to-end: public site, enquiry, admin guard, 3D campus, WebGL fallback, animation effects | `npm run test:e2e` | 14 / 14 pass (desktop + mobile) |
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
