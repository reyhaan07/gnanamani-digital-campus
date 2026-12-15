-- Gnanamani Digital Campus – core schema
-- Requires Supabase (auth schema, anon/authenticated roles). Tests stub these (tests/db/setup.ts).

-- gen_random_uuid() is built into Postgres 13+ (Supabase runs 15+)

-- ---------- enums ----------
create type publish_status as enum ('draft','pending_verification','approved','published','archived');
create type enquiry_status as enum ('NEW','CONTACTED','COUNSELLING','APPLICATION_STARTED','ADMITTED','CLOSED');
create type proposal_status as enum ('PROPOSED','UNDER_REVIEW','APPROVED','IN_PROGRESS','COMPLETED','REJECTED');
create type priority_level as enum ('low','medium','high','critical');
create type contact_method as enum ('phone','whatsapp','email');
create type programme_level as enum ('UG','PG','PhD','Diploma');
create type maintenance_status as enum ('OPEN','IN_PROGRESS','RESOLVED','CLOSED');
create type app_role as enum ('super_admin','management','principal','admission_admin','hod','faculty',
                              'placement_officer','infrastructure_admin','marketing_admin','content_editor');

-- ---------- helpers ----------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- Every institutional content table gets these columns (approval + provenance).
-- publish_status, source, verified_by, verified_at, created_at, updated_at

-- ---------- institution & academics ----------
create table institutions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,                 -- 'GCT', 'GCE'
  name text not null,
  established_year int check (established_year between 1800 and 2100),
  affiliation text,
  address text,
  campus_area_acres numeric(7,2),
  website text,
  vision text, mission text, principal_message text, management_message text,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references institutions(id) on delete restrict,
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  short_name text,
  overview text, vision text, mission text,
  faculty_count int check (faculty_count >= 0),
  lab_count int check (lab_count >= 0),
  nba_accredited boolean not null default false,
  contact_email text, contact_phone text,
  sort_order int not null default 100,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on departments(institution_id);
create index on departments(publish_status);

create table programmes (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references departments(id) on delete cascade,
  name text not null,
  degree text not null,                       -- B.E., B.Tech., MBA, MCA, M.E.
  level programme_level not null,
  duration_years numeric(3,1) check (duration_years > 0),
  intake int check (intake >= 0),
  eligibility text,
  annual_fee_inr numeric(12,2) check (annual_fee_inr >= 0),
  fee_approved boolean not null default false,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (department_id, degree, name)
);
create index on programmes(department_id);

create table courses (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references programmes(id) on delete cascade,
  code text not null, title text not null,
  semester int check (semester between 1 and 12),
  credits numeric(4,1),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (programme_id, code)
);

create table faculty (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references departments(id) on delete restrict,
  full_name text not null,
  designation text, qualification text,
  experience_years numeric(4,1) check (experience_years >= 0),
  email text, research_interests text, photo_path text,
  publications_count int check (publications_count >= 0),
  consent_to_publish boolean not null default false,
  user_id uuid references auth.users(id),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint faculty_publish_needs_consent check (publish_status <> 'published' or consent_to_publish)
);
create index on faculty(department_id);

create table students (                      -- minimal; full student records live in the college ERP
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references institutions(id),
  roll_no text unique not null,
  full_name text not null,
  department_id uuid references departments(id),
  admission_year int,
  user_id uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table achievements (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references departments(id) on delete set null,
  title text not null, description text, category text, achieved_on date,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ---------- placements ----------
create table companies (
  id uuid primary key default gen_random_uuid(),
  name text unique not null, website text,
  logo_path text, logo_verified boolean not null default false,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- One row per academic year × level (× department, optional). Offers, unique placed and internships are separate columns.
create table placement_stats (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references institutions(id),
  department_id uuid references departments(id),
  academic_year text not null check (academic_year ~ '^[0-9]{4}-[0-9]{2}$'),
  level programme_level not null,
  students_graduated int check (students_graduated >= 0),
  students_eligible int check (students_eligible >= 0),
  unique_students_placed int check (unique_students_placed >= 0),
  total_offers int check (total_offers >= 0),
  internships int check (internships >= 0),
  higher_studies int check (higher_studies >= 0),
  highest_lpa numeric(6,2), average_lpa numeric(6,2), median_lpa numeric(6,2),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint placed_le_pool check (unique_students_placed is null
     or unique_students_placed <= coalesce(students_eligible, students_graduated, unique_students_placed)),
  constraint offers_ge_placed check (total_offers is null or unique_students_placed is null or total_offers >= unique_students_placed)
);
create unique index placement_stats_uniq on placement_stats(institution_id, academic_year, level, coalesce(department_id,'00000000-0000-0000-0000-000000000000'::uuid));

create table placement_offers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id),
  department_id uuid references departments(id),
  academic_year text not null,
  offer_type text not null check (offer_type in ('full_time','internship','ppo')),
  offers int not null check (offers > 0),
  package_lpa numeric(6,2),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on placement_offers(company_id);

create table internships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id),
  department_id uuid references departments(id),
  academic_year text, students int check (students >= 0),
  stipend_inr numeric(12,2), duration_weeks int,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table alumni (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, graduation_year int, department_id uuid references departments(id),
  job_title text, organisation text, story text,
  consent_to_publish boolean not null default false,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint alumni_publish_needs_consent check (publish_status <> 'published' or consent_to_publish)
);

create table testimonials (
  id uuid primary key default gen_random_uuid(),
  person_name text not null, person_role text, quote text not null, photo_path text,
  consent_to_publish boolean not null default false,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint testimonial_publish_needs_consent check (publish_status <> 'published' or consent_to_publish)
);

-- ---------- infrastructure ----------
create table buildings (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,                  -- matches the 3D engine id
  institution_id uuid references institutions(id),
  name text not null, building_type text,
  floors int check (floors >= 0), floors_verified boolean not null default false,
  accessibility text,
  model_transform jsonb,                      -- {x,z,rot,w,d} used by the 3D engine; approximate until surveyed
  position_verified boolean not null default false,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table building_departments (
  building_id uuid not null references buildings(id) on delete cascade,
  department_id uuid not null references departments(id) on delete cascade,
  verified boolean not null default false,
  primary key (building_id, department_id)
);

create table floors (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references buildings(id) on delete cascade,
  level int not null, name text,
  unique (building_id, level)
);

create table rooms (
  id uuid primary key default gen_random_uuid(),
  floor_id uuid not null references floors(id) on delete cascade,
  room_no text not null, room_type text, capacity int check (capacity >= 0),
  department_id uuid references departments(id), accessibility text,
  unique (floor_id, room_no)
);
create index on rooms(department_id);

create table laboratories (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references departments(id) on delete cascade,
  room_id uuid references rooms(id) on delete set null,
  name text not null, description text, equipment_summary text,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (department_id, name)
);

create table equipment (
  id uuid primary key default gen_random_uuid(),
  laboratory_id uuid references laboratories(id) on delete set null,
  room_id uuid references rooms(id) on delete set null,
  name text not null, asset_tag text unique, quantity int not null default 1 check (quantity > 0),
  status text not null default 'working' check (status in ('working','needs_repair','condemned')),
  purchased_on date, value_inr numeric(12,2),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table facilities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name text not null, category text not null,
  description text, building_id uuid references buildings(id),
  capacity int, capacity_verified boolean not null default false,
  timings text, rules text, contact text,
  metrics jsonb not null default '[]'::jsonb,   -- [{label, value}] verified figures only
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table campus_media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo','video','pano360')),
  storage_path text not null, caption text, credit text,
  is_actual_campus boolean not null,          -- must be stated; stock/illustrative media can never pass as real
  building_id uuid references buildings(id), facility_id uuid references facilities(id), department_id uuid references departments(id),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table campus_3d_assets (
  id uuid primary key default gen_random_uuid(),
  building_id uuid references buildings(id),
  kind text not null check (kind in ('campus_glb','building_glb','interior','texture')),
  storage_path text not null, lod text check (lod in ('high','low')), size_bytes bigint,
  is_illustrative boolean not null default true,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  building_id uuid references buildings(id), room_id uuid references rooms(id),
  title text not null, description text,
  priority priority_level not null default 'medium',
  status maintenance_status not null default 'OPEN',
  reported_by uuid references auth.users(id) default auth.uid(),
  assigned_to uuid references auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on maintenance_requests(status);

create table development_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, building_id uuid references buildings(id),
  budget_inr numeric(14,2), spent_inr numeric(14,2) default 0,
  status text not null default 'planned' check (status in ('planned','approved','in_progress','completed','on_hold')),
  start_date date, target_date date, completed_date date,
  owner uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ---------- admissions ----------
create table admission_enquiries (
  id uuid primary key default gen_random_uuid(),
  student_name text not null check (char_length(student_name) between 2 and 120),
  phone text not null, phone_norm text not null,
  email text, email_norm text,
  preferred_programme_id uuid references programmes(id),
  preferred_course_text text,
  current_qualification text,
  preferred_contact contact_method not null default 'phone',
  request_type text not null default 'information' check (request_type in ('information','callback','counselling','campus_visit')),
  consent boolean not null check (consent),
  consent_at timestamptz not null default now(),
  source text,                                -- utm/referrer
  status enquiry_status not null default 'NEW',
  assigned_to uuid references auth.users(id),
  duplicate_of uuid references admission_enquiries(id),
  ip_hash text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on admission_enquiries(phone_norm);
create index on admission_enquiries(email_norm);
create index on admission_enquiries(status);
create index on admission_enquiries(assigned_to);
create index on admission_enquiries(created_at);

create table enquiry_followups (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references admission_enquiries(id) on delete cascade,
  author uuid references auth.users(id) default auth.uid(),
  channel contact_method, note text not null, next_action_at timestamptz,
  created_at timestamptz not null default now()
);
create index on enquiry_followups(enquiry_id);

create table counselling_appointments (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references admission_enquiries(id) on delete cascade,
  counsellor uuid references auth.users(id),
  scheduled_at timestamptz not null,
  mode text not null check (mode in ('in_person','phone','video','campus_visit')),
  status text not null default 'scheduled' check (status in ('scheduled','completed','no_show','cancelled')),
  notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table admission_applications (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references admission_enquiries(id),
  programme_id uuid references programmes(id),
  application_no text unique,
  stage text not null default 'started' check (stage in ('started','submitted','verified','offered','admitted','withdrawn')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ---------- events, accreditation, documents ----------
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, starts_at timestamptz not null, ends_at timestamptz,
  venue text, department_id uuid references departments(id),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table institutional_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('accreditation','academic','placement','infrastructure','faculty','achievement','brochure','other')),
  confidential boolean not null default true,
  approval_status text not null default 'draft' check (approval_status in ('draft','submitted','approved','rejected')),
  current_version int not null default 0,
  owner uuid references auth.users(id) default auth.uid(),
  approved_by uuid references auth.users(id), approved_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references institutional_documents(id) on delete cascade,
  version int not null, storage_path text not null, notes text,
  uploaded_by uuid references auth.users(id) default auth.uid(),
  uploaded_at timestamptz not null default now(),
  unique (document_id, version)
);

create table accreditation_records (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references institutions(id),
  body text not null,                         -- NAAC, NBA, AICTE, UGC, Anna University, IIC
  scope text,                                 -- e.g. 'Institution', 'B.E. CSE'
  grade text, score text, valid_from date, valid_to date,
  document_id uuid references institutional_documents(id),
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ---------- growth & development ----------
create table improvement_proposals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department_id uuid references departments(id),
  category text not null check (category in ('academic_quality','faculty_development','student_employability','research_innovation',
    'infrastructure','industry_partnerships','student_satisfaction','admission_marketing','alumni_engagement','accreditation_readiness')),
  problem text not null, evidence text, proposed_solution text not null,
  estimated_budget_inr numeric(14,2) check (estimated_budget_inr >= 0),
  priority priority_level not null default 'medium',
  responsible_person uuid references auth.users(id),
  status proposal_status not null default 'PROPOSED',
  expected_completion date, actual_completion date,
  progress int not null default 0 check (progress between 0 and 100),
  outcome text,
  created_by uuid references auth.users(id) default auth.uid(),
  approved_by uuid references auth.users(id), approved_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table ai_recommendations (               -- advisory only: no column here can approve or publish anything
  id uuid primary key default gen_random_uuid(),
  category text not null, summary text not null,
  supporting_data jsonb not null, limitations text not null,
  model text, generated_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id), review_note text
);

-- ---------- marketing & analytics ----------
create table marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null, channel text not null, utm_campaign text unique not null,
  starts_on date, ends_on date, budget_inr numeric(12,2),
  status text not null default 'planned' check (status in ('planned','live','ended')),
  owner uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table website_analytics (                 -- aggregated counters only, no personal data
  day date not null, path text not null,
  metric text not null check (metric in ('visit','page_view','brochure_download','tour_visit','enquiry','counselling_booking')),
  campaign text not null default '',
  count int not null default 0,
  primary key (day, path, metric, campaign)
);

-- ---------- access control ----------
create table roles (key app_role primary key, name text not null, description text);
create table permissions (key text primary key, description text not null);
create table role_permissions (role app_role references roles(key) on delete cascade, permission text references permissions(key) on delete cascade, primary key (role, permission));
create table user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null references roles(key),
  department_id uuid references departments(id),        -- scope for HOD / faculty
  granted_by uuid references auth.users(id), granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table audit_logs (
  id bigint generated always as identity primary key,
  actor uuid, action text not null, table_name text not null, record_id text,
  old_data jsonb, new_data jsonb, at timestamptz not null default now()
);
create index on audit_logs(table_name, at desc);

-- updated_at triggers
do $$ declare t text; begin
  for t in select c.table_name from information_schema.columns c
           where c.table_schema='public' and c.column_name='updated_at' loop
    execute format('create trigger trg_%s_updated before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
end $$;
