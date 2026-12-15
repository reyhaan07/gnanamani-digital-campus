'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { serverClient } from '@/lib/supabase/server';
import { STATUSES } from '@/lib/admin';

async function db() { const c = await serverClient(); if (!c) throw new Error('Database not configured'); return c; }

export async function signOut() { const c = await serverClient(); await c?.auth.signOut(); redirect('/admin/login'); }

export async function setStatus(fd: FormData) {
  const id = z.string().uuid().parse(fd.get('id')); const status = z.enum(STATUSES).parse(fd.get('status'));
  const { error } = await (await db()).from('admission_enquiries').update({ status }).eq('id', id);
  if (error) redirect(`/admin/enquiries/${id}?error=${encodeURIComponent(error.message.includes('backwards') ? 'Status cannot move backwards.' : error.message.includes('reopened') ? 'Closed enquiries cannot be reopened.' : 'Update failed.')}`);
  revalidatePath(`/admin/enquiries/${id}`); revalidatePath('/admin/enquiries');
}

export async function assignToMe(fd: FormData) {
  const id = z.string().uuid().parse(fd.get('id')); const c = await db();
  const { data: { user } } = await c.auth.getUser();
  await c.from('admission_enquiries').update({ assigned_to: user!.id }).eq('id', id);
  revalidatePath(`/admin/enquiries/${id}`);
}

export async function addFollowup(fd: FormData) {
  const v = z.object({ id: z.string().uuid(), note: z.string().trim().min(2).max(2000), channel: z.enum(['phone', 'whatsapp', 'email']), next: z.string().optional() })
    .parse({ id: fd.get('id'), note: fd.get('note'), channel: fd.get('channel'), next: fd.get('next') || undefined });
  const c = await db(); const { data: { user } } = await c.auth.getUser();
  const { error } = await c.from('enquiry_followups').insert({ enquiry_id: v.id, note: v.note, channel: v.channel, author: user!.id, next_action_at: v.next ? new Date(v.next).toISOString() : null });
  if (error) redirect(`/admin/enquiries/${v.id}?error=${encodeURIComponent('Could not save the note.')}`);
  revalidatePath(`/admin/enquiries/${v.id}`);
}

export async function scheduleCounselling(fd: FormData) {
  const v = z.object({ id: z.string().uuid(), at: z.string().min(10), mode: z.enum(['in_person', 'phone', 'video', 'campus_visit']) }).parse({ id: fd.get('id'), at: fd.get('at'), mode: fd.get('mode') });
  const c = await db(); const { data: { user } } = await c.auth.getUser();
  const { error } = await c.from('counselling_appointments').insert({ enquiry_id: v.id, counsellor: user!.id, scheduled_at: new Date(v.at).toISOString(), mode: v.mode });
  if (error) redirect(`/admin/enquiries/${v.id}?error=${encodeURIComponent('Could not schedule.')}`);
  revalidatePath(`/admin/enquiries/${v.id}`);
}
