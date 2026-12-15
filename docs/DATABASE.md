# Database schema plan

The migrations in `supabase/migrations/` are the source of truth. This file explains the design.

## Conventions
- UUID primary keys (`gen_random_uuid()`), `created_at`/`updated_at` timestamps (trigger-maintained).
- Content tables share `publish_status` + `source` + `verified_by`/`verified_at` columns.
- Money in `numeric(12,2)` INR. Packages in lakhs per annum (`numeric(6,2)`).
- Indexes on every FK and on the filter columns the UI uses (status, department, year).

## Entity groups
| Group | Tables |
|---|---|
| Institution | `institutions`, `departments`, `programmes`, `courses`, `faculty`, `achievements`, `accreditation_records` |
| Placement | `companies`, `placement_stats` (year × programme level, distinguishes **offers**, **unique students placed**, **internships**), `placement_offers`, `internships`, `alumni`, `testimonials` |
| Infrastructure | `buildings` → `floors` → `rooms`; `laboratories` (→ department, room), `equipment`, `facilities`, `campus_media`, `campus_3d_assets`, `maintenance_requests` |
| Admissions | `admission_enquiries`, `enquiry_followups`, `counselling_appointments`, `admission_applications` |
| Growth | `improvement_proposals` (PROPOSED → UNDER_REVIEW → APPROVED → IN_PROGRESS → COMPLETED), `development_projects` |
| Marketing | `marketing_campaigns`, `website_analytics` (aggregated daily counts only, no personal data) |
| Documents | `institutional_documents` + `document_versions` (version history, approval) |
| Access | `roles`, `permissions`, `role_permissions`, `user_roles`, `audit_logs`; `students` kept minimal (enrolled-student records belong in the college ERP, not here) |

## Key rules enforced in SQL
1. Enquiry status transitions follow `NEW → CONTACTED → COUNSELLING → APPLICATION_STARTED → ADMITTED → CLOSED` (a trigger rejects backwards moves except to CLOSED).
2. Duplicate enquiry = same normalised phone **or** same email within 30 days. A duplicate is stored but linked through `duplicate_of`, so no data is lost and reports count unique people.
3. Placement rows must state `students_placed ≤ students_eligible`.
4. Improvement proposals can only become `APPROVED` by a user holding `proposals.approve`. AI output is stored in a separate `ai_recommendations` table that has no approval rights.
