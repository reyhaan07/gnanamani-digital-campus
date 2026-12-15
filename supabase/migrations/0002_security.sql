-- Roles, permissions, RLS policies, guards, public functions

-- ---------- roles & permissions ----------
insert into roles(key,name,description) values
 ('super_admin','Super Admin','Full access including user and role management'),
 ('management','College Management','Institution-wide oversight and approvals'),
 ('principal','Principal','Academic leadership and approvals'),
 ('admission_admin','Admission Administrator','Admissions pipeline and counselling'),
 ('hod','Department HOD','Department content, faculty and proposals'),
 ('faculty','Faculty','Own profile, proposals and maintenance reports'),
 ('placement_officer','Placement Officer','Placement records and company data'),
 ('infrastructure_admin','Infrastructure Administrator','Buildings, rooms, equipment and maintenance'),
 ('marketing_admin','Marketing Administrator','Campaigns, analytics and promotional content'),
 ('content_editor','Content Editor','Drafts public content for approval');

insert into permissions(key,description) values
 ('dashboard.view','View management dashboard'),
 ('content.edit','Create and edit public content drafts'),
 ('content.publish','Approve and publish public content'),
 ('academics.manage','Manage departments, programmes and courses'),
 ('faculty.view','View faculty records'),
 ('faculty.manage','Edit faculty records'),
 ('placements.view','View placement records'),
 ('placements.manage','Edit placement records'),
 ('admissions.view','View admission enquiries'),
 ('admissions.manage','Update, assign and follow up enquiries'),
 ('students.view','View student records'),
 ('infrastructure.view','View infrastructure registry'),
 ('infrastructure.manage','Edit infrastructure registry and maintenance'),
 ('maintenance.report','Report maintenance issues'),
 ('documents.view','View confidential documents'),
 ('documents.manage','Upload and approve documents'),
 ('proposals.create','Create improvement proposals'),
 ('proposals.manage','Edit any improvement proposal'),
 ('proposals.approve','Approve improvement proposals'),
 ('marketing.manage','Manage campaigns'),
 ('analytics.view','View analytics and AI recommendations'),
 ('users.manage','Assign roles');

insert into role_permissions(role,permission)
select 'super_admin', key from permissions;
insert into role_permissions(role,permission) values
 ('management','dashboard.view'),('management','content.publish'),('management','faculty.view'),('management','placements.view'),
 ('management','admissions.view'),('management','infrastructure.view'),('management','documents.view'),('management','proposals.manage'),
 ('management','proposals.approve'),('management','proposals.create'),('management','analytics.view'),('management','maintenance.report'),
 ('principal','dashboard.view'),('principal','content.publish'),('principal','content.edit'),('principal','academics.manage'),('principal','faculty.view'),
 ('principal','faculty.manage'),('principal','placements.view'),('principal','admissions.view'),('principal','infrastructure.view'),
 ('principal','documents.view'),('principal','documents.manage'),('principal','proposals.manage'),('principal','proposals.approve'),
 ('principal','proposals.create'),('principal','analytics.view'),('principal','students.view'),('principal','maintenance.report'),
 ('admission_admin','dashboard.view'),('admission_admin','admissions.view'),('admission_admin','admissions.manage'),('admission_admin','analytics.view'),('admission_admin','maintenance.report'),
 ('hod','dashboard.view'),('hod','content.edit'),('hod','faculty.view'),('hod','proposals.create'),('hod','placements.view'),('hod','maintenance.report'),
 ('faculty','proposals.create'),('faculty','maintenance.report'),
 ('placement_officer','dashboard.view'),('placement_officer','placements.view'),('placement_officer','placements.manage'),('placement_officer','content.edit'),('placement_officer','maintenance.report'),
 ('infrastructure_admin','dashboard.view'),('infrastructure_admin','infrastructure.view'),('infrastructure_admin','infrastructure.manage'),('infrastructure_admin','maintenance.report'),('infrastructure_admin','proposals.create'),
 ('marketing_admin','dashboard.view'),('marketing_admin','marketing.manage'),('marketing_admin','analytics.view'),('marketing_admin','content.edit'),('marketing_admin','maintenance.report'),
 ('content_editor','content.edit'),('content_editor','maintenance.report');

-- ---------- helper functions (security definer so RLS on user_roles doesn't recurse) ----------
create or replace function has_permission(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles ur join role_permissions rp on rp.role = ur.role
                 where ur.user_id = auth.uid() and rp.permission = p)
$$;
create or replace function has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = r)
$$;
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid())
$$;
create or replace function my_department_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select department_id from user_roles where user_id = auth.uid() and department_id is not null
$$;

create or replace function normalize_phone(p text) returns text language sql immutable as $$
  select case when length(d) = 12 and left(d,2) = '91' then right(d,10)
              when length(d) = 11 and left(d,1) = '0' then right(d,10)
              else d end
  from (select regexp_replace(coalesce(p,''), '\D', '', 'g') as d) s
$$;

-- ---------- publishing guard: only content.publish may approve/publish; stamps verifier ----------
create or replace function guard_publish() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;        -- service role / migrations / seed
  if new.publish_status in ('approved','published')
     and (tg_op = 'INSERT' or old.publish_status is distinct from new.publish_status) then
    if not has_permission('content.publish') then
      raise exception 'Publishing requires the content.publish permission' using errcode = '42501';
    end if;
    new.verified_by := auth.uid(); new.verified_at := now();
  end if;
  return new;
end $$;

-- ---------- audit trigger ----------
create or replace function audit_row() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs(actor, action, table_name, record_id, old_data, new_data)
  values (auth.uid(), tg_op, tg_table_name,
          coalesce((case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'id', null),
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

-- ---------- content tables: public reads published rows; editors write; publish is guarded ----------
do $$
declare t text; perm text;
begin
  for t, perm in select * from (values
      ('institutions','academics.manage'),('departments','academics.manage'),('programmes','academics.manage'),('courses','academics.manage'),
      ('faculty','faculty.manage'),('achievements','content.edit'),('companies','placements.manage'),('placement_stats','placements.manage'),
      ('placement_offers','placements.manage'),('internships','placements.manage'),('alumni','content.edit'),('testimonials','content.edit'),
      ('buildings','infrastructure.manage'),('laboratories','academics.manage'),('facilities','content.edit'),('campus_media','content.edit'),
      ('campus_3d_assets','infrastructure.manage'),('events','content.edit'),('accreditation_records','documents.manage')) v(t, perm)
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "%s_public_read" on %I for select to anon, authenticated using (publish_status = ''published'')', t, t);
    execute format('create policy "%s_staff_read" on %I for select to authenticated using (is_staff())', t, t);
    execute format('create policy "%s_edit_ins" on %I for insert to authenticated with check (has_permission(%L) or has_permission(''content.edit'') or has_permission(''content.publish''))', t, t, perm);
    execute format('create policy "%s_edit_upd" on %I for update to authenticated using (has_permission(%L) or has_permission(''content.edit'') or has_permission(''content.publish'')) with check (true)', t, t, perm);
    execute format('create policy "%s_delete" on %I for delete to authenticated using (has_permission(%L) and has_permission(''content.publish''))', t, t, perm);
    execute format('create trigger trg_%s_publish before insert or update on %I for each row execute function guard_publish()', t, t);
    execute format('create trigger trg_%s_audit after insert or update or delete on %I for each row execute function audit_row()', t, t);
  end loop;
end $$;

-- HOD/content editors may only edit their own department's rows where a department_id exists
create policy departments_hod_scope on departments as restrictive for update to authenticated
  using (not has_role('hod') or has_permission('academics.manage') or id in (select my_department_ids()));

-- building_departments / floors / rooms: public read when the building is published
alter table building_departments enable row level security;
alter table floors enable row level security;
alter table rooms enable row level security;
create policy bd_read on building_departments for select to anon, authenticated using (exists (select 1 from buildings b where b.id = building_id and (b.publish_status='published' or is_staff())));
create policy bd_write on building_departments for all to authenticated using (has_permission('infrastructure.manage')) with check (has_permission('infrastructure.manage'));
create policy floors_read on floors for select to anon, authenticated using (exists (select 1 from buildings b where b.id = building_id and (b.publish_status='published' or is_staff())));
create policy floors_write on floors for all to authenticated using (has_permission('infrastructure.manage')) with check (has_permission('infrastructure.manage'));
create policy rooms_read on rooms for select to anon, authenticated using (exists (select 1 from floors f join buildings b on b.id=f.building_id where f.id = floor_id and (b.publish_status='published' or is_staff())));
create policy rooms_write on rooms for all to authenticated using (has_permission('infrastructure.manage')) with check (has_permission('infrastructure.manage'));

-- staff-only tables
alter table equipment enable row level security;
create policy equipment_read on equipment for select to authenticated using (has_permission('infrastructure.view') or has_permission('infrastructure.manage'));
create policy equipment_write on equipment for all to authenticated using (has_permission('infrastructure.manage')) with check (has_permission('infrastructure.manage'));

alter table students enable row level security;
create policy students_read on students for select to authenticated using (has_permission('students.view') or user_id = auth.uid());

alter table maintenance_requests enable row level security;
create policy mr_read on maintenance_requests for select to authenticated using (has_permission('infrastructure.view') or has_permission('infrastructure.manage') or reported_by = auth.uid());
create policy mr_insert on maintenance_requests for insert to authenticated with check (has_permission('maintenance.report') and reported_by = auth.uid());
create policy mr_update on maintenance_requests for update to authenticated using (has_permission('infrastructure.manage'));

alter table development_projects enable row level security;
create policy dp_read on development_projects for select to authenticated using (has_permission('dashboard.view'));
create policy dp_write on development_projects for all to authenticated using (has_permission('infrastructure.manage') or has_permission('proposals.approve')) with check (has_permission('infrastructure.manage') or has_permission('proposals.approve'));

-- admissions: no anonymous table access at all; anon submits through submit_enquiry()
alter table admission_enquiries enable row level security;
alter table enquiry_followups enable row level security;
alter table counselling_appointments enable row level security;
alter table admission_applications enable row level security;
create policy enq_read on admission_enquiries for select to authenticated using (has_permission('admissions.view'));
create policy enq_update on admission_enquiries for update to authenticated using (has_permission('admissions.manage')) with check (has_permission('admissions.manage'));
create policy fu_read on enquiry_followups for select to authenticated using (has_permission('admissions.view'));
create policy fu_insert on enquiry_followups for insert to authenticated with check (has_permission('admissions.manage') and author = auth.uid());
create policy ca_all on counselling_appointments for all to authenticated using (has_permission('admissions.manage')) with check (has_permission('admissions.manage'));
create policy ca_read on counselling_appointments for select to authenticated using (has_permission('admissions.view'));
create policy aa_all on admission_applications for all to authenticated using (has_permission('admissions.manage')) with check (has_permission('admissions.manage'));
create policy aa_read on admission_applications for select to authenticated using (has_permission('admissions.view'));
create trigger trg_enq_audit after update or delete on admission_enquiries for each row execute function audit_row();

-- documents
alter table institutional_documents enable row level security;
alter table document_versions enable row level security;
create policy doc_read on institutional_documents for select to authenticated using (has_permission('documents.view') or has_permission('documents.manage') or (not confidential and is_staff()));
create policy doc_write on institutional_documents for all to authenticated using (has_permission('documents.manage')) with check (has_permission('documents.manage'));
create policy docv_read on document_versions for select to authenticated using (exists (select 1 from institutional_documents d where d.id = document_id));
create policy docv_insert on document_versions for insert to authenticated with check (has_permission('documents.manage') and uploaded_by = auth.uid());
create trigger trg_doc_audit after insert or update or delete on institutional_documents for each row execute function audit_row();
create trigger trg_docv_audit after insert on document_versions for each row execute function audit_row();

create or replace function bump_document_version() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.version <> (select current_version + 1 from institutional_documents where id = new.document_id) then
    raise exception 'Document versions must be sequential';
  end if;
  update institutional_documents set current_version = new.version, approval_status = 'submitted' where id = new.document_id;
  return new;
end $$;
create trigger trg_docv_bump before insert on document_versions for each row execute function bump_document_version();

-- growth & development
alter table improvement_proposals enable row level security;
create policy ip_read on improvement_proposals for select to authenticated using (is_staff());
create policy ip_insert on improvement_proposals for insert to authenticated with check (has_permission('proposals.create') and created_by = auth.uid() and status = 'PROPOSED');
create policy ip_update on improvement_proposals for update to authenticated using (has_permission('proposals.manage') or created_by = auth.uid() or responsible_person = auth.uid());
create trigger trg_ip_audit after insert or update or delete on improvement_proposals for each row execute function audit_row();

create or replace function guard_proposal() returns trigger language plpgsql security definer set search_path = public as $$
declare ord constant text[] := array['PROPOSED','UNDER_REVIEW','APPROVED','IN_PROGRESS','COMPLETED'];
begin
  if new.status is distinct from old.status then
    if new.status = 'REJECTED' then
      if not (has_permission('proposals.approve') or auth.uid() is null) then raise exception 'Only approvers can reject proposals' using errcode='42501'; end if;
    elsif old.status = 'REJECTED' or array_position(ord, new.status::text) <> array_position(ord, old.status::text) + 1 then
      raise exception 'Invalid proposal transition % -> %', old.status, new.status;
    end if;
    if new.status = 'APPROVED' then
      if not (has_permission('proposals.approve') or auth.uid() is null) then
        raise exception 'Approval requires the proposals.approve permission' using errcode='42501';
      end if;
      new.approved_by := auth.uid(); new.approved_at := now();
    end if;
    if new.status = 'COMPLETED' then new.progress := 100; new.actual_completion := coalesce(new.actual_completion, current_date); end if;
  end if;
  return new;
end $$;
create trigger trg_ip_guard before update on improvement_proposals for each row execute function guard_proposal();

alter table ai_recommendations enable row level security;
create policy ai_read on ai_recommendations for select to authenticated using (has_permission('analytics.view'));
create policy ai_review on ai_recommendations for update to authenticated using (has_permission('analytics.view')) with check (reviewed_by = auth.uid());
-- inserts only via service role (analytics job); no policy for authenticated/anon

-- marketing & analytics
alter table marketing_campaigns enable row level security;
create policy mc_all on marketing_campaigns for all to authenticated using (has_permission('marketing.manage')) with check (has_permission('marketing.manage'));
create policy mc_read on marketing_campaigns for select to authenticated using (has_permission('analytics.view'));
alter table website_analytics enable row level security;
create policy wa_read on website_analytics for select to authenticated using (has_permission('analytics.view'));

-- access control tables
alter table roles enable row level security;
alter table permissions enable row level security;
alter table role_permissions enable row level security;
alter table user_roles enable row level security;
alter table audit_logs enable row level security;
create policy roles_read on roles for select to authenticated using (true);
create policy perms_read on permissions for select to authenticated using (true);
create policy rp_read on role_permissions for select to authenticated using (true);
create policy ur_read on user_roles for select to authenticated using (user_id = auth.uid() or has_permission('users.manage'));
create policy ur_write on user_roles for all to authenticated using (has_permission('users.manage')) with check (has_permission('users.manage'));
create policy audit_read on audit_logs for select to authenticated using (has_role('super_admin') or has_role('management'));
create trigger trg_ur_audit after insert or update or delete on user_roles for each row execute function audit_row();

-- ---------- enquiry status workflow ----------
create or replace function guard_enquiry_status() returns trigger language plpgsql as $$
declare ord constant text[] := array['NEW','CONTACTED','COUNSELLING','APPLICATION_STARTED','ADMITTED','CLOSED'];
begin
  if new.status is distinct from old.status and new.status <> 'CLOSED'
     and array_position(ord, new.status::text) < array_position(ord, old.status::text) then
    raise exception 'Enquiry status cannot move backwards (% -> %)', old.status, new.status;
  end if;
  if old.status = 'CLOSED' and new.status <> 'CLOSED' then
    raise exception 'Closed enquiries cannot be reopened; create a new enquiry';
  end if;
  -- personal fields are immutable after submission
  if new.student_name <> old.student_name or new.phone <> old.phone or new.email is distinct from old.email or new.consent <> old.consent then
    raise exception 'Submitted personal details cannot be edited';
  end if;
  return new;
end $$;
create trigger trg_enq_status before update on admission_enquiries for each row execute function guard_enquiry_status();

-- ---------- public: submit an enquiry (validation, consent, rate limit, duplicate detection) ----------
create or replace function submit_enquiry(
  p_name text, p_phone text, p_email text, p_programme_id uuid, p_course_text text,
  p_qualification text, p_contact contact_method, p_consent boolean, p_source text, p_ip_hash text,
  p_request text default 'information'
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_phone text := normalize_phone(p_phone);
        v_email text := nullif(lower(trim(coalesce(p_email,''))),'');
        v_dup uuid; v_id uuid; v_recent int;
begin
  if p_consent is not true then raise exception 'consent_required' using errcode='22023'; end if;
  if char_length(trim(coalesce(p_name,''))) not between 2 and 120 then raise exception 'invalid_name' using errcode='22023'; end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then raise exception 'invalid_phone' using errcode='22023'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email' using errcode='22023'; end if;
  if p_programme_id is null and nullif(trim(coalesce(p_course_text,'')),'') is null then raise exception 'course_required' using errcode='22023'; end if;
  if coalesce(p_request,'information') not in ('information','callback','counselling','campus_visit') then raise exception 'invalid_request' using errcode='22023'; end if;
  if p_programme_id is not null and not exists (select 1 from programmes where id = p_programme_id) then raise exception 'invalid_programme' using errcode='22023'; end if;

  -- rate limits: 5 per hour per IP hash, 3 per 10 minutes per phone
  if p_ip_hash is not null then
    select count(*) into v_recent from admission_enquiries where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
    if v_recent >= 5 then raise exception 'rate_limited' using errcode='P0001'; end if;
  end if;
  select count(*) into v_recent from admission_enquiries where phone_norm = v_phone and created_at > now() - interval '10 minutes';
  if v_recent >= 3 then raise exception 'rate_limited' using errcode='P0001'; end if;

  -- duplicates: same phone or email within 30 days -> link to the original
  select id into v_dup from admission_enquiries
   where (phone_norm = v_phone or (v_email is not null and email_norm = v_email))
     and created_at > now() - interval '30 days' and duplicate_of is null
   order by created_at asc limit 1;

  insert into admission_enquiries(student_name, phone, phone_norm, email, email_norm, preferred_programme_id, preferred_course_text,
                                  current_qualification, preferred_contact, request_type, consent, source, duplicate_of, ip_hash)
  values (trim(p_name), p_phone, v_phone, nullif(trim(coalesce(p_email,'')),''), v_email, p_programme_id, nullif(trim(coalesce(p_course_text,'')),''),
          nullif(trim(coalesce(p_qualification,'')),''), coalesce(p_contact,'phone'), coalesce(p_request,'information'), true, left(p_source, 200), v_dup, p_ip_hash)
  returning id into v_id;

  insert into website_analytics(day, path, metric, campaign, count) values (current_date, '/admissions', 'enquiry', coalesce(left(p_source,80),''), 1)
  on conflict (day, path, metric, campaign) do update set count = website_analytics.count + 1;

  return jsonb_build_object('id', v_id, 'duplicate', v_dup is not null);
end $$;
revoke all on function submit_enquiry(text,text,text,uuid,text,text,contact_method,boolean,text,text,text) from public;
grant execute on function submit_enquiry(text,text,text,uuid,text,text,contact_method,boolean,text,text,text) to anon, authenticated;

-- ---------- public: anonymous aggregated analytics ----------
create or replace function track_event(p_path text, p_metric text, p_campaign text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_metric not in ('visit','page_view','brochure_download','tour_visit','counselling_booking') then raise exception 'invalid_metric'; end if;
  insert into website_analytics(day, path, metric, campaign, count) values (current_date, left(p_path,200), p_metric, coalesce(left(p_campaign,80),''), 1)
  on conflict (day, path, metric, campaign) do update set count = website_analytics.count + 1;
end $$;
revoke all on function track_event(text,text,text) from public;
grant execute on function track_event(text,text,text) to anon, authenticated;

-- ---------- dashboard summary (one round trip; respects permissions) ----------
create or replace function dashboard_summary() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb := '{}'::jsonb;
begin
  if not has_permission('dashboard.view') then raise exception 'forbidden' using errcode='42501'; end if;
  r := r || jsonb_build_object(
    'departments', (select count(*) from departments where publish_status='published'),
    'programmes', (select count(*) from programmes where publish_status='published'),
    'pending_verification', (select count(*) from departments where publish_status='pending_verification')
                          + (select count(*) from programmes where publish_status='pending_verification')
                          + (select count(*) from facilities where publish_status='pending_verification'),
    'open_maintenance', (select count(*) from maintenance_requests where status in ('OPEN','IN_PROGRESS')),
    'proposals_under_review', (select count(*) from improvement_proposals where status in ('PROPOSED','UNDER_REVIEW')),
    'accreditations', (select coalesce(jsonb_agg(jsonb_build_object('body',body,'scope',scope,'grade',grade,'valid_to',valid_to,'status',publish_status) order by body), '[]'::jsonb) from accreditation_records)
  );
  if has_permission('admissions.view') then
    r := r || jsonb_build_object(
      'enquiries_total', (select count(*) from admission_enquiries where duplicate_of is null),
      'enquiries_duplicates', (select count(*) from admission_enquiries where duplicate_of is not null),
      'enquiries_by_status', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from admission_enquiries where duplicate_of is null group by status) s),
      'enquiries_by_programme', (select coalesce(jsonb_agg(jsonb_build_object('label', label, 'n', n) order by n desc), '[]'::jsonb) from (
          select coalesce(d.short_name, e.preferred_course_text, 'Unspecified') label, count(*) n
          from admission_enquiries e left join programmes p on p.id = e.preferred_programme_id left join departments d on d.id = p.department_id
          where e.duplicate_of is null group by 1) s),
      'conversion_rate', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where status='ADMITTED') / count(*), 1) end
                          from admission_enquiries where duplicate_of is null)
    );
  end if;
  if has_permission('placements.view') then
    r := r || jsonb_build_object('placements', (select coalesce(jsonb_agg(to_jsonb(p) order by academic_year desc, level), '[]'::jsonb)
        from (select academic_year, level, students_graduated, unique_students_placed, total_offers, median_lpa, publish_status from placement_stats where department_id is null) p));
  end if;
  return r;
end $$;
grant execute on function dashboard_summary() to authenticated;
