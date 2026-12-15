# Deployment

## 1. Supabase
1. Create a project at supabase.com (Region: Mumbai `ap-south-1`).
2. Apply the schema **in order**: with the CLI, `supabase link` then `supabase db push`. Without the CLI, paste `supabase/migrations/0001_core.sql`, `0002_security.sql` and `0003_facts.sql` into the SQL editor and run them in that order.
3. Load verified content: run `supabase/seed.sql`. After changing `supabase/seed-data.json`, regenerate it with `node scripts/build-seed.mjs`.
4. Auth → Providers: keep Email enabled and **disable sign-ups** (staff accounts are invited only).
5. Create the first Super Admin: Auth → Users → Invite user. Then in the SQL editor:
   ```sql
   insert into user_roles(user_id, role) select id, 'super_admin' from auth.users where email = 'it-admin@college.example';
   ```
   Assign the other roles the same way (`principal`, `admission_admin`, `hod` with `department_id`, …).
6. Storage (next phase): create a private `documents` bucket and a public `campus-media` bucket.

## 2. Environment variables
Copy `.env.example` to `.env.local` (local) or set them in your host:

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API. The anon key is public by design; RLS protects data. |
| `ENQUIRY_IP_SALT` | Long random string. Visitor IPs are only stored as salted hashes for rate limiting. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_ADMISSIONS_PHONE`, `NEXT_PUBLIC_ADMISSIONS_EMAIL` | Leave empty until the college confirms them; the site then shows "pending verification". |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for the sitemap and metadata. |

**Never** put the Supabase `service_role` key in this app.

## 3. Hosting
- **Vercel** (simplest): import the repo, set the env vars, deploy. Node 20+.
- **Any Node host**: `npm ci && npm run build && npm start` (port 3000), behind HTTPS.
- Move `public/media/campus-tour-720p.mp4` (20 MB) to Supabase Storage or a CDN before launch, and update the `src` in `src/app/(site)/campus-tour/page.tsx`.

## 4. Backups and recovery
- Supabase Pro includes daily backups. Enable Point-in-Time Recovery for the admissions data.
- Monthly: `supabase db dump -f backup.sql` to the college's own storage. Test a restore into a scratch project each term.
- The content source of truth is the database. `seed-data.json` is only the initial load.

## 5. Go-live checklist
- [ ] College has approved every published figure (see `docs/DATA_SOURCES.md`)
- [ ] Contact numbers, vision/mission and messages entered and published
- [ ] Privacy notice for the enquiry form approved by management
- [ ] Super Admin has 2 people; MFA enabled in Supabase Auth
- [ ] `npm test` and `npm run test:e2e` green against staging
