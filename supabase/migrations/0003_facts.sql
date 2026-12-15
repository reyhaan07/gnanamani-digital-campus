-- Headline figures shown on the public site (each with its source)
create table institution_facts (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references institutions(id) on delete cascade,
  key text not null, label text not null, value text not null,
  as_of text, group_name text not null default 'general', sort_order int not null default 100,
  publish_status publish_status not null default 'draft',
  source text, verified_by uuid references auth.users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (institution_id, key)
);
create trigger trg_institution_facts_updated before update on institution_facts for each row execute function set_updated_at();
alter table institution_facts enable row level security;
create policy facts_public_read on institution_facts for select to anon, authenticated using (publish_status = 'published');
create policy facts_staff_read on institution_facts for select to authenticated using (is_staff());
create policy facts_edit on institution_facts for all to authenticated using (has_permission('content.edit') or has_permission('content.publish')) with check (has_permission('content.edit') or has_permission('content.publish'));
create trigger trg_facts_publish before insert or update on institution_facts for each row execute function guard_publish();
create trigger trg_facts_audit after insert or update or delete on institution_facts for each row execute function audit_row();
