import 'server-only';
import { redirect } from 'next/navigation';
import { serverClient } from './supabase/server';

export async function requireStaff() {
  const db = await serverClient();
  if (!db) return { db: null, user: null, roles: [] as string[], perms: new Set<string>() };
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: roles } = await db.from('user_roles').select('role').eq('user_id', user.id);
  const roleList = (roles ?? []).map(r => r.role as string);
  const { data: rp } = roleList.length ? await db.from('role_permissions').select('permission').in('role', roleList) : { data: [] };
  return { db, user, roles: roleList, perms: new Set((rp ?? []).map(r => r.permission as string)) };
}
export const STATUSES = ['NEW', 'CONTACTED', 'COUNSELLING', 'APPLICATION_STARTED', 'ADMITTED', 'CLOSED'] as const;
