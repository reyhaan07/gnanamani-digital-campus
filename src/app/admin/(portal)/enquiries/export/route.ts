import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase/server';

const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };

export async function GET(req: Request) {
  const db = await serverClient();
  if (!db) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  const status = new URL(req.url).searchParams.get('status');
  let q = db.from('admission_enquiries').select('created_at,student_name,phone,email,preferred_course_text,current_qualification,request_type,preferred_contact,status,duplicate_of,source').order('created_at', { ascending: false }).limit(10000);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;                         // RLS returns nothing to roles without admissions.view
  if (error) return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  const cols = ['created_at', 'student_name', 'phone', 'email', 'preferred_course_text', 'current_qualification', 'request_type', 'preferred_contact', 'status', 'duplicate_of', 'source'] as const;
  const csv = [cols.join(','), ...(data ?? []).map(r => cols.map(c => esc((r as Record<string, unknown>)[c])).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' } });
}
