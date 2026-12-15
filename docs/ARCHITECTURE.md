# Architecture – Gnanamani Digital Campus

## Phase 0 audit (15 Dec 2026)

| Item | Finding |
|---|---|
| Existing repository | None. This is a new project, so no existing features needed preserving. |
| Existing assets | 3D campus produced in this engagement (procedural Three.js scene + `Gnanamani Campus Model.glb`), promotional videos (`Gnanamani Campus Full Tour.mp4`). |
| Campus layout reference | **Approximate.** Only one place pin (GCE, 11.41949 N, 78.15708 E) and one street-view photo of a highway-front block are available. No satellite image, site plan, floor counts or interior photos have been supplied. |
| Institutional data | Collected from official sources only (NIRF 2025 data file, AQAR 2023-24, gct.org.in department and facility pages). See `DATA_SOURCES.md`. Everything else is a placeholder marked `pending_verification`. |

## System overview

```
                ┌───────────────────────────── Next.js 15 (App Router, TypeScript) ─────────────────────────────┐
 Visitors ───▶  │ Public site (SSR/ISR)       3D campus (/campus-tour, client-only Three.js)    Enquiry API     │
                │   /, /departments, ...        engine: src/campus/engine.js                   POST /api/enquiries│
 Staff ──────▶  │ Admin portal /admin/* (protected by middleware + Supabase Auth + role checks)                │
                └──────────────┬───────────────────────────────────────────────────────────┬─────────────────┘
                               │ @supabase/ssr (anon key + user JWT; RLS enforced)          │ service role (server only)
                        ┌──────▼──────────────────────────────────────────────────────────▼─────┐
                        │ Supabase: Postgres + Row Level Security, Auth, Storage (documents/media) │
                        └──────────────────────────────────────────────────────────────────────────┘
```

### Why this stack
- **Next.js App Router:** the public pages are server-rendered for SEO and speed, and the 3D viewer loads lazily on the client only. A failed 3D load therefore never breaks the site (Phase 13 requirement).
- **Supabase Postgres + RLS:** access rules live in the database, not just in UI code. Even a leaked anon key cannot read enquiries or confidential records. Auth, Storage and Postgres come in one managed service.
- **Three.js (procedural engine):** the campus is generated in the browser from about 100 KB of code instead of a 9 MB+ asset download. This is the low-bandwidth path. The same engine exports GLB for Blender/UE5 cinematic work.

## Modules → code

| Module (brief) | Location | Status |
|---|---|---|
| 1. Interactive 3D campus | `src/campus/*`, `src/components/campus/CampusViewer.tsx`, `/campus-tour` | Implemented (see DEVELOPMENT_STATUS) |
| 2. Academics & departments | `/departments`, `/departments/[slug]`, tables `departments`, `programmes`, `laboratories` | Public pages implemented; admin editing pending |
| 3. Placements | `/placements`, tables `placement_stats`, `companies` | Public page implemented (NIRF data); upload workflow pending |
| 4. Student life | `/facilities`, table `facilities` | Implemented (verified facilities) |
| 5. Infrastructure | tables `buildings`, `floors`, `rooms`, `equipment`, `maintenance_requests` | Schema only |
| 6. Admissions | `/admissions`, `POST /api/enquiries`, `/admin/enquiries` | Implemented |
| 7. Management dashboard | `/admin` | Overview + enquiries implemented; other panels pending |
| 8. Growth & development | tables `improvement_proposals`, `development_projects` | Schema only |

## Data publishing model
Every institutional table carries `status ∈ {draft, pending_verification, approved, published, archived}` plus `source` and `verified_by/verified_at`. The public anon role can only `SELECT … WHERE status = 'published'`. Placeholders are rows with `status = 'pending_verification'`. Public pages render them as "Pending verification" and never as fact.

## Security
- Supabase Auth (email + password / magic link) for staff. No public sign-up.
- `user_roles` (10 roles from the brief) → `role_permissions` → checked by SQL helpers `has_role()` / `has_permission()` used inside RLS policies.
- Enquiries: the anon role may **only insert** through the `submit_enquiry()` security-definer function. It validates input, requires consent, rate-limits by phone/IP hash and flags duplicates. Nobody can read enquiries except admission staff.
- `audit_logs` written by triggers on all mutable admin tables.
- Middleware blocks `/admin/*` without a session. RLS still applies if middleware is bypassed.
