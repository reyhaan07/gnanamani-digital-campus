import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getDepartment, getDepartments } from '@/lib/data';
import { EmptyState, Pending, Section, Source, btn } from '@/components/ui';

export const revalidate = 600;
export async function generateStaticParams() { return (await getDepartments()).map(d => ({ slug: d.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await getDepartment((await params).slug);
  return d ? { title: d.name, description: `${d.name}: programmes, ${d.lab_count ?? ''} laboratories and faculty.` } : {};
}

const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export default async function DepartmentPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = await getDepartment((await params).slug);
  if (!d) notFound();
  return (
    <>
      <section className="bg-navy-900 py-14 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <Link href="/departments" className="text-sm text-gold-400">← All departments</Link>
          <h1 className="mt-3 text-4xl font-extrabold text-white">{d.name}</h1>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            {d.nba_accredited && <span className="rounded-full bg-gold-500 px-3 py-1 font-semibold text-navy-950">NBA accredited</span>}
            <span className="rounded-full bg-white/10 px-3 py-1">{d.lab_count ?? '—'} laboratories</span>
            <span className="rounded-full bg-white/10 px-3 py-1">{d.faculty_count != null ? `${d.faculty_count} faculty listed` : 'Faculty count pending'}</span>
          </div>
        </div>
      </section>

      <Section title="Overview" eyebrow="About the department">
        <div className="grid gap-5 md:grid-cols-3">
          <article className="rounded-2xl bg-white p-6 shadow-sm md:col-span-1"><h3 className="font-bold">Overview</h3>{d.overview ? <p className="mt-2 text-sm text-slate-600">{d.overview}</p> : <p className="mt-2"><Pending /></p>}</article>
          <article className="rounded-2xl bg-white p-6 shadow-sm"><h3 className="font-bold">Vision</h3>{d.vision ? <p className="mt-2 text-sm text-slate-600">{d.vision}</p> : <p className="mt-2"><Pending /></p>}</article>
          <article className="rounded-2xl bg-white p-6 shadow-sm"><h3 className="font-bold">Mission</h3>{d.mission ? <p className="mt-2 text-sm text-slate-600">{d.mission}</p> : <p className="mt-2"><Pending /></p>}</article>
        </div>
      </Section>

      {d.programmes.length > 0 && (
        <Section title="Programmes offered" tone="cream">
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Programmes offered by {d.name}</caption>
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Programme</th><th className="p-4">Level</th><th className="p-4">Duration</th><th className="p-4">Intake</th><th className="p-4">Eligibility</th><th className="p-4">Annual fee</th></tr></thead>
              <tbody>{d.programmes.map(p => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="p-4 font-semibold">{p.degree} {p.name}</td><td className="p-4">{p.level}</td><td className="p-4">{p.duration_years ? `${p.duration_years} years` : <Pending />}</td>
                  <td className="p-4">{p.intake ?? <Pending />}</td><td className="p-4">{p.eligibility ?? <Pending />}</td><td className="p-4">{p.annual_fee_inr != null && p.fee_approved ? inr(p.annual_fee_inr) : <Pending>Approved fee pending</Pending>}</td>
                </tr>))}</tbody>
            </table>
          </div>
          <Link href={`/admissions?course=${encodeURIComponent(d.programmes[0].degree + ' ' + d.programmes[0].name)}#enquire`} className={`${btn.navy} mt-6`}>Enquire about this programme</Link>
        </Section>)}

      <Section title="Laboratories" intro={d.lab_count && d.laboratories.length < d.lab_count ? `${d.lab_count} laboratories in total; named laboratories listed below.` : undefined}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{d.laboratories.map(l => <li key={l.name} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium">{l.name}</li>)}</ul>
        <Source>{d.source}</Source>
      </Section>

      <Section title="Faculty, research and achievements" tone="cream">
        <div className="grid gap-4 md:grid-cols-3">
          <EmptyState title="Faculty profiles">Individual profiles are published only after each faculty member consents and the HOD verifies qualifications.</EmptyState>
          <EmptyState title="Research, publications & patents">Awaiting department submissions.</EmptyState>
          <EmptyState title="Achievements & industry collaborations">Awaiting department submissions.</EmptyState>
        </div>
        <p className="mt-6 text-sm text-slate-600">Department contact: {d.contact_email ?? d.contact_phone ?? <Pending />}</p>
      </Section>
    </>
  );
}
