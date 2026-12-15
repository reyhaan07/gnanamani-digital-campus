import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { enquirySchema, mapDbError } from '@/lib/enquiry';
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigured } from '@/lib/supabase/config';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    const fields = Object.fromEntries(parsed.error.issues.map(i => [i.path.join('.') || 'form', i.message]));
    return NextResponse.json({ error: 'Please correct the highlighted fields.', fields }, { status: 400 });
  }
  if (!supabaseConfigured()) {
    // Never pretend an enquiry was saved.
    return NextResponse.json({ error: 'Online enquiries are not connected yet. Please contact the admissions office directly.' }, { status: 503 });
  }
  const v = parsed.data;
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
  const ipHash = createHash('sha256').update(`${process.env.ENQUIRY_IP_SALT ?? ''}:${ip}`).digest('hex').slice(0, 32);
  const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await db.rpc('submit_enquiry', {
    p_name: v.name, p_phone: v.phone, p_email: v.email || null, p_programme_id: v.programmeId ?? null, p_course_text: v.course || null,
    p_qualification: v.qualification || null, p_contact: v.contact, p_consent: true, p_source: v.source ?? null, p_ip_hash: ipHash, p_request: v.request,
  });
  if (error) { const m = mapDbError(error.message); return NextResponse.json({ error: m.error }, { status: m.status }); }
  return NextResponse.json({ ok: true, reference: String((data as { id: string }).id).slice(0, 8).toUpperCase() }, { status: 201 });
}
