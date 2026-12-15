// Spins up an in-memory Postgres (PGlite), stubs Supabase's auth schema and roles, applies migrations + seed.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
export const USERS = {
  superAdmin: '00000000-0000-0000-0000-00000000000a',
  principal: '00000000-0000-0000-0000-00000000000b',
  admissions: '00000000-0000-0000-0000-00000000000c',
  editor: '00000000-0000-0000-0000-00000000000d',
  faculty: '00000000-0000-0000-0000-00000000000e',
  outsider: '00000000-0000-0000-0000-00000000000f',
} as const;

export async function makeDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `);
  for (const f of fs.readdirSync(path.join(root, 'supabase/migrations')).sort())
    await db.exec(fs.readFileSync(path.join(root, 'supabase/migrations', f), 'utf8'));
  await db.exec(fs.readFileSync(path.join(root, 'supabase/seed.sql'), 'utf8'));
  // Supabase grants table privileges to anon/authenticated by default; RLS does the filtering.
  await db.exec(`
    grant usage on schema public to anon, authenticated;
    grant select, insert, update, delete on all tables in schema public to anon, authenticated;
    grant usage on all sequences in schema public to anon, authenticated;
  `);
  const roleOf: Record<string, string> = { superAdmin: 'super_admin', principal: 'principal', admissions: 'admission_admin', editor: 'content_editor', faculty: 'faculty' };
  for (const [k, id] of Object.entries(USERS)) {
    await db.query('insert into auth.users(id, email) values ($1, $2)', [id, `${k}@example.test`]);
    if (roleOf[k]) await db.query('insert into user_roles(user_id, role) values ($1, $2)', [id, roleOf[k]]);
  }
  return db;
}

/** Run fn as the anon role or as an authenticated user, then reset to the owner. */
export async function as<T>(db: PGlite, who: 'anon' | string, fn: () => Promise<T>): Promise<T> {
  if (who === 'anon') await db.exec(`set role anon; select set_config('request.jwt.claim.sub', '', false);`);
  else await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${who}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
}
