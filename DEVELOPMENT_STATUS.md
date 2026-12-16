# Development status

_Last updated: 15 Dec 2026_

## Completed and tested
| Area | Notes |
|---|---|
| Phase 0 docs | `docs/ARCHITECTURE.md`, `DATABASE.md`, `ROADMAP.md`, `DATA_SOURCES.md`, `3D_PIPELINE.md` |
| Database | All entities in the brief + facts table, 10 roles / 22 permissions, RLS on every table, publish guard, audit log, enquiry workflow, proposal workflow, dedupe, rate limit, dashboard RPC |
| Verified seed | 15 departments, 14 programmes, 72 named labs, placement stats, accreditations, 11 buildings, 13 facilities (2 pending) |
| Public website | Home (all requested sections), departments + detail, facilities, placements, admissions (enquiry, comparison), 3D tour page, sitemap, robots, JSON-LD, security headers |
| Admissions | Enquiry form → API → `submit_enquiry()`; admin list/filter/search, detail, status pipeline, assign, follow-ups, counselling/visit booking, CSV export |
| Management dashboard | Overview metrics from `dashboard_summary()` (role-aware) |
| 3D campus | Orbit/zoom/pan, 6 required views + ground walk, click/keyboard building selection with info cards, 5 illustrative interiors with walk-around, guided 13-stop tour, day/evening, auto low-quality mode, WebGL fallback to video |
| Motion & visual design | Four switchable 3-colour themes (header picker, remembered per device; default Midnight Magenta): Midnight Magenta (midnight blue · black · hot magenta), Graphite Red (light gray · charcoal · hidden red #c1121f), Mint Violet (mint · black · electric violet), Classic (navy · gold · cream). Every utility colour is remapped to mixes of the active theme's three; WebGL/canvas effects recolour live. Effects: glass-shatter intro (once per session), silk WebGL background, flashlight mode, pour-scroll text, pond-ripple WebGL water, photo trail, sunset scroll scene, follow-text cursor ribbon, department book flip, liquid-glass header/cards, scroll reveal + count-up numbers. All respect prefers-reduced-motion and pause off-screen. |
| Tests | 22 unit/DB, 13 e2e (incl. effects and themes), typecheck, build |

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
- Site plan / satellite image, floor counts, building-to-department mapping → 3D accuracy
- Real interior photos or 360° captures → replace illustrative interiors
- Vision, mission, principal's and management's messages, logo files
- Approved fees, intake, eligibility, admission dates, scholarships, brochure
- Faculty profiles with consent; highest/average package; department-wise placements
- Admissions phone, email, WhatsApp number
