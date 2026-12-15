import Link from 'next/link';
import { requireStaff, STATUSES } from '@/lib/admin';

const REQ: Record<string, string> = { information: 'Info', callback: 'Call back', counselling: 'Counselling', campus_visit: 'Campus visit' };

export default async function Enquiries({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const { db, perms } = await requireStaff();
  if (!perms.has('admissions.view')) return <p className="text-slate-600">Your role cannot view admission enquiries.</p>;
  const sp = await searchParams; const page = Math.max(1, Number(sp.page) || 1); const size = 50;
  let q = db!.from('admission_enquiries').select('id,created_at,student_name,phone,email,preferred_course_text,request_type,preferred_contact,status,assigned_to,duplicate_of,source', { count: 'exact' })
    .order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1);
  if (sp.status && (STATUSES as readonly string[]).includes(sp.status)) q = q.eq('status', sp.status);
  if (sp.q) { const term = sp.q.replace(/[%,()]/g, '').slice(0, 60); q = q.or(`student_name.ilike.%${term}%,phone_norm.ilike.%${term.replace(/\D/g, '') || '~'}%,email_norm.ilike.%${term.toLowerCase()}%`); }
  const { data, count, error } = await q;
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">Could not load enquiries.</p>;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-2xl font-bold">Admission enquiries</h1>
        <a href={`/admin/enquiries/export${sp.status ? `?status=${sp.status}` : ''}`} className="rounded-full bg-navy-900 px-4 py-2 text-sm font-semibold text-white">Export CSV</a></div>
      <form className="mt-6 flex flex-wrap gap-3">
        <input name="q" defaultValue={sp.q} placeholder="Search name, phone or email" className="rounded-xl border border-slate-300 px-4 py-2 text-sm" />
        <select name="status" defaultValue={sp.status ?? ''} className="rounded-xl border border-slate-300 px-4 py-2 text-sm"><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <button className="rounded-xl bg-white px-4 py-2 text-sm font-semibold shadow-sm">Filter</button>
      </form>
      {!data?.length ? <p className="mt-8 rounded-xl bg-white p-6 text-slate-500">No enquiries match.</p> : (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Received</th><th className="p-3">Student</th><th className="p-3">Course</th><th className="p-3">Wants</th><th className="p-3">Contact via</th><th className="p-3">Status</th><th className="p-3">Owner</th></tr></thead>
            <tbody>{data.map(e => (
              <tr key={e.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="p-3 whitespace-nowrap">{new Date(e.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                <td className="p-3"><Link className="font-semibold text-navy-700 underline" href={`/admin/enquiries/${e.id}`}>{e.student_name}</Link>{e.duplicate_of && <span className="ml-2 rounded bg-amber-100 px-1.5 text-[11px] text-amber-800">duplicate</span>}<div className="text-xs text-slate-500">{e.phone}</div></td>
                <td className="p-3">{e.preferred_course_text ?? '—'}</td><td className="p-3">{REQ[e.request_type] ?? e.request_type}</td><td className="p-3">{e.preferred_contact}</td>
                <td className="p-3"><span className="rounded-full bg-navy-900/10 px-2 py-0.5 text-xs font-semibold">{e.status}</span></td><td className="p-3 text-xs">{e.assigned_to ? 'Assigned' : 'Unassigned'}</td>
              </tr>))}</tbody></table>
        </div>)}
      <p className="mt-4 text-sm text-slate-500">{count ?? 0} total · page {page}{(count ?? 0) > page * size && <> · <Link className="underline" href={`?page=${page + 1}${sp.status ? `&status=${sp.status}` : ''}`}>next</Link></>}</p>
    </div>
  );
}
