import { describe, it, expect, beforeAll } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { makeDb, as, USERS } from './harness';

let db: PGlite;
beforeAll(async () => { db = await makeDb(); }, 60_000);

const submit = (o: Partial<Record<string, unknown>> = {}) => db.query<{ r: { id: string; duplicate: boolean } }>(
  `select submit_enquiry($1,$2,$3,$4,$5,$6,$7::contact_method,$8,$9,$10,$11) as r`,
  [o.name ?? 'Priya S', o.phone ?? '+91 98765 43210', o.email ?? 'priya@example.com', o.programme ?? null, o.course ?? 'B.E. CSE',
   o.qual ?? 'Class XII', o.contact ?? 'whatsapp', o.consent ?? true, o.source ?? 'test', o.ip ?? 'ip-a', o.request ?? 'callback']);

describe('seed and public read access', () => {
  it('seeds verified departments, labs and placement stats', async () => {
    const d = await db.query<{ n: number }>('select count(*)::int n from departments');
    expect(d.rows[0].n).toBe(15);
    const p = await db.query<{ level: string; unique_students_placed: number }>('select level::text as level, unique_students_placed from placement_stats order by level::text');
    expect(p.rows).toEqual([{ level: 'PG', unique_students_placed: 31 }, { level: 'UG', unique_students_placed: 384 }]);
  });
  it('anon sees published rows only', async () => {
    const pub = await as(db, 'anon', () => db.query<{ code: string }>('select code from buildings order by code'));
    expect(pub.rows.map(r => r.code)).not.toContain('gce_main');           // pending_verification
    expect(pub.rows.map(r => r.code)).toContain('main_building');
    const fac = await as(db, 'anon', () => db.query<{ slug: string }>('select slug from facilities'));
    expect(fac.rows.map(r => r.slug)).not.toContain('canteen');
  });
  it('anon cannot read enquiries, audit logs or documents', async () => {
    await submit({ phone: '9000000001', email: 'a1@example.com' });
    for (const t of ['admission_enquiries', 'audit_logs', 'institutional_documents', 'user_roles']) {
      const r = await as(db, 'anon', () => db.query(`select * from ${t}`));
      expect(r.rows.length, t).toBe(0);
    }
  });
  it('anon cannot insert into enquiries directly or publish content', async () => {
    await expect(as(db, 'anon', () => db.query(`insert into admission_enquiries(student_name,phone,phone_norm,consent) values ('X','9','9',true)`))).rejects.toThrow();
    await expect(as(db, 'anon', () => db.query(`update departments set name='Hacked' where slug='cse' returning id`))).resolves.toMatchObject({ rows: [] });
  });
});

describe('submit_enquiry()', () => {
  it('rejects missing consent, bad phone and bad email', async () => {
    await expect(as(db, 'anon', () => submit({ consent: false, phone: '9000000002' }))).rejects.toThrow(/consent_required/);
    await expect(as(db, 'anon', () => submit({ phone: '12345' }))).rejects.toThrow(/invalid_phone/);
    await expect(as(db, 'anon', () => submit({ phone: '9000000003', email: 'not-an-email' }))).rejects.toThrow(/invalid_email/);
    await expect(as(db, 'anon', () => submit({ phone: '9000000004', request: 'free_laptop' }))).rejects.toThrow(/invalid_request/);
  });
  it('normalises +91 numbers and flags duplicates by phone or email within 30 days', async () => {
    const a = await as(db, 'anon', () => submit({ phone: '+91-91234-56789', email: 'dup@example.com', ip: 'ip-dup1' }));
    const b = await as(db, 'anon', () => submit({ phone: '09123456789', email: 'other@example.com', ip: 'ip-dup2' }));
    const c = await as(db, 'anon', () => submit({ phone: '9811111111', email: 'DUP@example.com', ip: 'ip-dup3' }));
    expect(a.rows[0].r.duplicate).toBe(false);
    expect(b.rows[0].r.duplicate).toBe(true);
    expect(c.rows[0].r.duplicate).toBe(true);
    const linked = await db.query<{ duplicate_of: string }>('select duplicate_of from admission_enquiries where id = $1', [b.rows[0].r.id]);
    expect(linked.rows[0].duplicate_of).toBe(a.rows[0].r.id);
  });
  it('rate-limits a single IP to 5 enquiries per hour', async () => {
    for (let i = 0; i < 5; i++) await as(db, 'anon', () => submit({ phone: `970000000${i}`, email: `rl${i}@example.com`, ip: 'ip-flood' }));
    await expect(as(db, 'anon', () => submit({ phone: '9700000009', email: 'rl9@example.com', ip: 'ip-flood' }))).rejects.toThrow(/rate_limited/);
  });
});

describe('role-based access', () => {
  it('admission admin can read and progress enquiries, but not backwards', async () => {
    const rows = await as(db, USERS.admissions, () => db.query<{ id: string }>('select id from admission_enquiries limit 1'));
    expect(rows.rows.length).toBe(1);
    const id = rows.rows[0].id;
    await as(db, USERS.admissions, () => db.query(`update admission_enquiries set status='COUNSELLING' where id=$1`, [id]));
    await expect(as(db, USERS.admissions, () => db.query(`update admission_enquiries set status='CONTACTED' where id=$1`, [id]))).rejects.toThrow(/backwards/);
    await expect(as(db, USERS.admissions, () => db.query(`update admission_enquiries set phone='9999999999' where id=$1`, [id]))).rejects.toThrow(/cannot be edited/);
  });
  it('faculty and content editors cannot read enquiries', async () => {
    for (const u of [USERS.faculty, USERS.editor, USERS.outsider]) {
      const r = await as(db, u, () => db.query('select id from admission_enquiries'));
      expect(r.rows.length).toBe(0);
    }
  });
  it('content editor can draft but not publish; principal can publish and is stamped as verifier', async () => {
    const ins = await as(db, USERS.editor, () => db.query<{ id: string }>(`insert into achievements(title, publish_status) values ('Hackathon win', 'pending_verification') returning id`));
    const id = ins.rows[0].id;
    await expect(as(db, USERS.editor, () => db.query(`update achievements set publish_status='published' where id=$1`, [id]))).rejects.toThrow(/content.publish/);
    await as(db, USERS.principal, () => db.query(`update achievements set publish_status='published' where id=$1`, [id]));
    const r = await db.query<{ verified_by: string }>('select verified_by from achievements where id=$1', [id]);
    expect(r.rows[0].verified_by).toBe(USERS.principal);
    const log = await db.query<{ n: number }>(`select count(*)::int n from audit_logs where table_name='achievements' and record_id=$1`, [id]);
    expect(log.rows[0].n).toBeGreaterThanOrEqual(2);
  });
  it('faculty consent is required before a profile can be published', async () => {
    await expect(db.query(`insert into faculty(department_id, full_name, publish_status) select id, 'Dr. Test', 'published' from departments where slug='cse'`)).rejects.toThrow(/consent/);
  });
  it('improvement proposals follow the workflow and only approvers can approve', async () => {
    const p = await as(db, USERS.faculty, () => db.query<{ id: string }>(
      `insert into improvement_proposals(title, category, problem, proposed_solution, created_by) values ('Lab UPS','infrastructure','Power cuts','Add UPS', $1) returning id`, [USERS.faculty]));
    const id = p.rows[0].id;
    await as(db, USERS.faculty, () => db.query(`update improvement_proposals set status='UNDER_REVIEW' where id=$1`, [id]));
    await expect(as(db, USERS.faculty, () => db.query(`update improvement_proposals set status='APPROVED' where id=$1`, [id]))).rejects.toThrow(/proposals.approve/);
    await expect(as(db, USERS.principal, () => db.query(`update improvement_proposals set status='COMPLETED' where id=$1`, [id]))).rejects.toThrow(/Invalid proposal transition/);
    await as(db, USERS.principal, () => db.query(`update improvement_proposals set status='APPROVED' where id=$1`, [id]));
    const r = await db.query<{ approved_by: string }>('select approved_by from improvement_proposals where id=$1', [id]);
    expect(r.rows[0].approved_by).toBe(USERS.principal);
  });
  it('dashboard_summary respects permissions', async () => {
    const s = await as(db, USERS.admissions, () => db.query<{ s: Record<string, unknown> }>('select dashboard_summary() s'));
    expect(s.rows[0].s.departments).toBe(15);
    expect(Number(s.rows[0].s.enquiries_total)).toBeGreaterThan(0);
    expect(s.rows[0].s).not.toHaveProperty('placements');
    const p = await as(db, USERS.principal, () => db.query<{ s: Record<string, unknown> }>('select dashboard_summary() s'));
    expect(p.rows[0].s).toHaveProperty('placements');
    await expect(as(db, USERS.faculty, () => db.query('select dashboard_summary()'))).rejects.toThrow(/forbidden/);
  });
  it('only users.manage can grant roles', async () => {
    await expect(as(db, USERS.principal, () => db.query(`insert into user_roles(user_id, role) values ($1, 'super_admin')`, [USERS.outsider]))).rejects.toThrow();
    await as(db, USERS.superAdmin, () => db.query(`insert into user_roles(user_id, role) values ($1, 'faculty')`, [USERS.outsider]));
  });
});
