import Link from 'next/link';
import type { Metadata } from 'next';
import { getDepartments } from '@/lib/data';
import { Section, Source } from '@/components/ui';
import BookFlip from '@/components/fx/BookFlip';

export const metadata: Metadata = { title: 'Departments', description: 'Engineering, technology, management and computer applications departments with programmes and laboratories.' };
export const revalidate = 600;

export default async function Departments() {
  const depts = await getDepartments();
  const ug = depts.filter(d => d.programmes.some(p => p.level === 'UG')), pg = depts.filter(d => d.programmes.some(p => p.level === 'PG')), other = depts.filter(d => d.programmes.length === 0);
  const Grid = ({ list }: { list: typeof depts }) => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map(d => (
        <Link key={d.slug} href={`/departments/${d.slug}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md">
          <div className="flex justify-between gap-2"><h3 className="font-bold">{d.name}</h3>{d.nba_accredited && <span className="h-fit rounded-full bg-gold-400/30 px-2 py-0.5 text-[11px] font-semibold">NBA</span>}</div>
          <p className="mt-1 text-sm text-slate-600">{d.programmes.map(p => `${p.degree} · ${p.duration_years} years`).join(' / ') || 'First-year foundation'}</p>
          <p className="mt-3 text-xs text-slate-500">{d.lab_count ?? '—'} laboratories · {d.faculty_count ?? '—'} faculty listed</p>
        </Link>))}
    </div>);
  return (
    <>
      <Section title="Turn the pages" eyebrow="Departments" intro="Every department as a page. Open any one for its programmes and laboratories, or use the lists below.">
        <BookFlip depts={depts.map(d => ({ slug: d.slug, name: d.name, degrees: d.programmes.map(p => p.degree).join(' · '), labs: d.lab_count ?? null, faculty: d.faculty_count ?? null, nba: !!d.nba_accredited }))} />
      </Section>
      <Section title="Undergraduate engineering & technology" eyebrow="Departments" tone="cream"><Grid list={ug} /></Section>
      <Section title="Postgraduate programmes"><Grid list={pg} /></Section>
      {other.length > 0 && <Section title="Foundation departments"><Grid list={other} /><Source>Department pages on gct.org.in</Source></Section>}
    </>
  );
}
