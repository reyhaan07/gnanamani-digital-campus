# Development roadmap

| Phase | Scope | State |
|---|---|---|
| 0 | Audit, architecture, schema plan, roadmap, tooling | Done |
| 1 | Public website: home, departments, facilities, placements, admissions, contact | Done (content pending verification where marked) |
| 2 | Interactive 3D campus: views, selection, info cards, walk mode, guided tour, day/evening, illustrative interiors, low-quality mode | Done (layout approximate, blocked on site survey) |
| 3 | Department pages + admin editing UI | Public pages done; admin CRUD next |
| 4 | Placement portal + report upload | Public stats done; upload workflow next |
| 5 | Student-life pages per facility with media | Facility index done; per-facility pages need photos |
| 6 | Admissions: enquiry, dedupe, pipeline, counselling | Enquiry + pipeline done; counselling booking UI next |
| 7 | Management dashboard panels | Overview + enquiries done; infra/faculty/doc panels next |
| 8 | Growth dashboard + AI recommendations (read-only, evidence-linked) | Schema done |
| 9 | Marketing module + analytics ingestion | Schema done |
| 10 | RBAC (10 roles) | Done in DB; role-management UI next |
| 11 | Database & API docs | Done (this folder) |
| 12–13 | Design system, accessibility, SEO, low-bandwidth | Base done; audit with real content next |
| 14 | Tests, deployment | Unit + DB + e2e suites done; CI config next |

## Blocked on the college (cannot be built accurately without it)
1. Site plan or satellite image, floor counts, building-to-department mapping (3D accuracy).
2. Real photos and 360° captures of rooms (replace illustrative interiors).
3. Vision/mission, principal's and management's messages, logo files.
4. Approved fee structure, intake per programme, eligibility notes.
5. Faculty profiles (consent needed before publishing).
6. Highest/average package and department-wise placement records.
