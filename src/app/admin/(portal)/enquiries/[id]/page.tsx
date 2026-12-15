import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff, STATUSES } from '@/lib/admin';
import { addFollowup, assignToMe, scheduleCounselling, setStatus } from '../../actions';

export default async function EnquiryDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { db, perms, user } = await requireStaff();
  if (!perms.has('admissions.view')) return <p>Not permitted.</p>;
  const [{ data: e }, { data: notes }, { data: appts }] = await Promise.all([
    db!.from('admission_enquiries').select('*').eq('id', id).maybeSingle(),
    db!.from('enquiry_followups').select('id,note,channel,next_action_at,created_at').eq('enquiry_id', id).order('created_at', { ascending: false }),
    db!.from('counselling_appointments').select('id,scheduled_at,mode,status').eq('enquiry_id', id).order('scheduled_at'),
  ]);
  if (!e) notFound();
  const canEdit = perms.has('admissions.manage');
  const allowed = STATUSES.filter(s => s === 'CLOSED' || STATUSES.indexOf(s) >= STATUSES.indexOf(e.status));
  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/admin/enquiries" className="text-sm text-navy-700 underline">← All enquiries</Link>
      {sp.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{sp.error}</p>}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><h1 className="text-2xl font-bold">{e.student_name}</h1><span className="rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-white">{e.status}</span></div>
        {e.duplicate_of && <p className="mt-2 text-sm text-amber-800">Possible duplicate of <Link className="underline" href={`/admin/enquiries/${e.duplicate_of}`}>an earlier enquiry</Link> (same phone or email within 30 days).</p>}
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[['Phone', e.phone], ['Email', e.email ?? '—'], ['Course', e.preferred_course_text ?? '—'], ['Qualification', e.current_qualification ?? '—'], ['Wants', e.request_type], ['Contact via', e.preferred_contact],
            ['Consent', `Given ${new Date(e.consent_at).toLocaleString('en-IN')}`], ['Source', e.source ?? '—'], ['Owner', e.assigned_to ? (e.assigned_to === user!.id ? 'You' : 'Another counsellor') : 'Unassigned']]
            .map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
        </dl>
      </div>
      {canEdit && (
        <div className="grid gap-4 md:grid-cols-3">
          <form action={setStatus} className="rounded-2xl bg-white p-5 shadow-sm"><input type="hidden" name="id" value={e.id} />
            <label className="text-sm font-semibold">Move to<select name="status" defaultValue={e.status} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2">{allowed.map(s => <option key={s}>{s}</option>)}</select></label>
            <button className="mt-3 rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white">Update status</button></form>
          <form action={assignToMe} className="rounded-2xl bg-white p-5 shadow-sm"><input type="hidden" name="id" value={e.id} /><p className="text-sm font-semibold">Ownership</p>
            <button className="mt-3 rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white">Assign to me</button></form>
          <form action={scheduleCounselling} className="rounded-2xl bg-white p-5 shadow-sm"><input type="hidden" name="id" value={e.id} /><p className="text-sm font-semibold">Book counselling / visit</p>
            <input type="datetime-local" name="at" required className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <select name="mode" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"><option value="phone">Phone</option><option value="video">Video</option><option value="in_person">In person</option><option value="campus_visit">Campus visit</option></select>
            <button className="mt-3 rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white">Schedule</button></form>
        </div>)}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-bold">Follow-up history</h2>
        {canEdit && <form action={addFollowup} className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]"><input type="hidden" name="id" value={e.id} />
          <input name="note" required minLength={2} placeholder="What happened?" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <select name="channel" className="rounded-xl border border-slate-300 px-3 py-2 text-sm"><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option></select>
          <input type="datetime-local" name="next" aria-label="Next action" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <button className="rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white">Add note</button></form>}
        {!notes?.length ? <p className="mt-4 text-sm text-slate-500">No follow-ups recorded.</p> :
          <ul className="mt-4 space-y-3">{notes.map(n => <li key={n.id} className="border-l-2 border-gold-500 pl-3 text-sm"><p>{n.note}</p><p className="text-xs text-slate-500">{n.channel} · {new Date(n.created_at).toLocaleString('en-IN')}{n.next_action_at && ` · next action ${new Date(n.next_action_at).toLocaleString('en-IN')}`}</p></li>)}</ul>}
        {!!appts?.length && <><h3 className="mt-6 font-semibold">Counselling & visits</h3><ul className="mt-2 text-sm">{appts.map(a => <li key={a.id}>{new Date(a.scheduled_at).toLocaleString('en-IN')} · {a.mode} · {a.status}</li>)}</ul></>}
      </div>
    </div>
  );
}
