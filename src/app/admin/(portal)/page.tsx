import { requireStaff } from '@/lib/admin';

type Summary = {
  departments: number; programmes: number; pending_verification: number; open_maintenance: number; proposals_under_review: number;
  accreditations: { body: string; scope: string | null; grade: string | null; valid_to: string | null; status: string }[];
  enquiries_total?: number; enquiries_duplicates?: number; enquiries_by_status?: Record<string, number>; enquiries_by_programme?: { label: string; n: number }[]; conversion_rate?: number | null;
  placements?: { academic_year: string; level: string; students_graduated: number | null; unique_students_placed: number | null; total_offers: number | null; median_lpa: number | null; publish_status: string }[];
};
const ORDER = ['NEW', 'CONTACTED', 'COUNSELLING', 'APPLICATION_STARTED', 'ADMITTED', 'CLOSED'];

export default async function Overview() {
  const { db, perms } = await requireStaff();
  if (!perms.has('dashboard.view')) return <p className="text-slate-600">Your role does not include the management dashboard.</p>;
  const { data, error } = await db!.rpc('dashboard_summary');
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">Could not load the dashboard: {error.message}</p>;
  const s = data as Summary;
  const Card = ({ v, l }: { v: string | number; l: string }) => <div className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-3xl font-extrabold text-navy-900">{v}</p><p className="mt-1 text-sm text-slate-500">{l}</p></div>;
  const maxStatus = Math.max(1, ...Object.values(s.enquiries_by_status ?? {}));
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Institution overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card v={s.departments} l="Published departments" /><Card v={s.programmes} l="Published programmes" />
        <Card v={s.pending_verification} l="Records pending verification" /><Card v={s.open_maintenance} l="Open maintenance requests" />
        {s.enquiries_total !== undefined && <><Card v={s.enquiries_total} l="Unique admission enquiries" /><Card v={s.enquiries_duplicates ?? 0} l="Duplicate enquiries linked" />
          <Card v={s.conversion_rate == null ? '—' : `${s.conversion_rate}%`} l="Enquiry → admitted conversion" /></>}
        <Card v={s.proposals_under_review} l="Improvement proposals awaiting review" />
      </div>

      {s.enquiries_by_status && (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">Enquiry pipeline</h2>
            {s.enquiries_total === 0 ? <p className="mt-3 text-sm text-slate-500">No enquiries yet.</p> :
              <ul className="mt-4 space-y-2">{ORDER.map(k => <li key={k} className="text-sm"><div className="flex justify-between"><span>{k.replace('_', ' ')}</span><span className="font-semibold">{s.enquiries_by_status![k] ?? 0}</span></div>
                <div className="mt-1 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-navy-700" style={{ width: `${100 * (s.enquiries_by_status![k] ?? 0) / maxStatus}%` }} /></div></li>)}</ul>}</div>
          <div className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">Enquiries by programme</h2>
            {!s.enquiries_by_programme?.length ? <p className="mt-3 text-sm text-slate-500">No enquiries yet.</p> :
              <table className="mt-4 w-full text-sm"><tbody>{s.enquiries_by_programme.map(r => <tr key={r.label} className="border-t border-slate-100"><td className="py-2">{r.label}</td><td className="py-2 text-right font-semibold">{r.n}</td></tr>)}</tbody></table>}</div>
        </section>)}

      {s.placements && (
        <section className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">Placement records</h2>
          <table className="mt-4 w-full text-sm"><thead className="text-left text-xs uppercase text-slate-500"><tr><th>Year</th><th>Level</th><th>Graduated</th><th>Unique placed</th><th>Offers</th><th>Median</th><th>Status</th></tr></thead>
            <tbody>{s.placements.map(p => <tr key={p.academic_year + p.level} className="border-t border-slate-100"><td className="py-2">{p.academic_year}</td><td>{p.level}</td><td>{p.students_graduated ?? '—'}</td><td>{p.unique_students_placed ?? '—'}</td><td>{p.total_offers ?? 'not reported'}</td><td>{p.median_lpa != null ? `₹${p.median_lpa} L` : '—'}</td><td>{p.publish_status}</td></tr>)}</tbody></table></section>)}

      <section className="rounded-2xl bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">Accreditation records</h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{s.accreditations.map((a, i) => <li key={i} className="rounded-lg bg-slate-50 px-3 py-2"><b>{a.body}</b> {a.grade ?? ''} · {a.scope} <span className="text-xs text-slate-500">({a.valid_to ? `valid to ${a.valid_to}` : 'validity date not recorded'})</span></li>)}</ul></section>
    </div>
  );
}
