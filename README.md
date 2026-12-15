# Gnanamani Digital Campus

Public website, interactive 3D campus, admission enquiry system and management portal for **Gnanamani College of Technology, Namakkal**.

- **Stack:** Next.js 15 (App Router, TypeScript, Tailwind 4) · Supabase (Postgres + RLS, Auth, Storage) · Three.js 0.170 + N8AO
- **Status:** see [`DEVELOPMENT_STATUS.md`](DEVELOPMENT_STATUS.md). **Data rules:** see [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md). Nothing is published without a source; unknowns show "Pending verification".

## Quick start
```bash
npm install
npm run dev            # http://localhost:3000 – works without a database using bundled verified data
npm test               # unit + database (embedded Postgres) tests
npm run build && npm run test:e2e
```
To connect a database, follow [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Layout
```
src/app/(site)/        public pages: /, /departments, /facilities, /placements, /admissions, /campus-tour
src/app/admin/         staff portal (login, overview, enquiries)
src/app/api/enquiries  enquiry endpoint → submit_enquiry() RPC
src/campus/engine.js   procedural 3D campus engine (approximate layout, illustrative interiors)
src/components/        UI, enquiry form, 3D viewer
src/lib/               data access (RLS-respecting), validation, Supabase clients
supabase/              migrations, seed-data.json (single source of verified content), generated seed.sql
tests/                 unit, db (PGlite), e2e (Playwright)
docs/                  architecture, database, roadmap, data sources, 3D pipeline, deployment, testing report
```
