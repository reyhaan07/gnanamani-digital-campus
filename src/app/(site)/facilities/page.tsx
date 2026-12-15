import type { Metadata } from 'next';
import { getFacilities, pendingFacilityNames } from '@/lib/data';
import { EmptyState, Pending, Section } from '@/components/ui';

export const metadata: Metadata = { title: 'Campus life & facilities', description: 'Library, hostels, transport, sports, smart classrooms and student services.' };
export const revalidate = 600;

export default async function Facilities() {
  const list = await getFacilities();
  const groups = [...new Set(list.map(f => f.category))];
  return (
    <>
      {groups.map((g, i) => (
        <Section key={g} title={g} eyebrow={i === 0 ? 'Campus life & facilities' : undefined} tone={i % 2 ? 'cream' : 'light'}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.filter(f => f.category === g).map(f => (
              <article key={f.slug} id={f.slug} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold">{f.name}</h3>
                <p className="mt-2 text-sm text-slate-600">{f.description}</p>
                {f.metrics.length > 0 && <dl className="mt-4 space-y-1.5 text-sm">{f.metrics.map(m => <div key={m.label} className="flex justify-between gap-4"><dt className="text-slate-500">{m.label}</dt><dd className="text-right font-semibold text-navy-900">{m.value}</dd></div>)}</dl>}
                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-500">
                  <div><dt>Capacity</dt><dd>{f.capacity ?? <Pending>pending</Pending>}</dd></div>
                  <div><dt>Timings</dt><dd>{f.timings ?? <Pending>pending</Pending>}</dd></div>
                </dl>
                {f.source && <p className="mt-3 text-[11px] text-slate-400">Source: {f.source}</p>}
              </article>))}
          </div>
        </Section>))}
      <Section title="Awaiting verification" tone="cream" intro="These facilities are listed in the platform brief but have no verified details yet. They will appear above once the college confirms them.">
        <div className="flex flex-wrap gap-3">{pendingFacilityNames().map(n => <span key={n} className="rounded-xl bg-white px-4 py-2 text-sm shadow-sm">{n} <Pending /></span>)}</div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <EmptyState title="Clubs & student associations">Awaiting student affairs submissions.</EmptyState>
          <EmptyState title="Cultural & technical events">Events approved in the admin portal will be listed here.</EmptyState>
          <EmptyState title="NSS & social initiatives">Awaiting submissions.</EmptyState>
        </div>
      </Section>
    </>
  );
}
