import Link from 'next/link';
import { getAccreditations, getDepartments, getFacilities, getFacts, getInstitution, getPlacementStats } from '@/lib/data';
import { EmptyState, Pending, Section, Source, Stat, btn } from '@/components/ui';

export const revalidate = 600;

export default async function Home() {
  const [inst, facts, depts, facilities, placements, accr] = await Promise.all([getInstitution(), getFacts(), getDepartments(), getFacilities(), getPlacementStats(), getAccreditations()]);
  const f = Object.fromEntries(facts.map(x => [x.key, x]));
  const why = ['naac', 'nba', 'autonomous', 'iic', 'students', 'teachers', 'rnd_centres', 'mous'].map(k => f[k]).filter(Boolean);
  const ug = placements.find(p => p.level === 'UG');
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-navy-950 text-white">
        <video className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" autoPlay muted loop playsInline preload="metadata" poster="/media/hero-poster.jpg" aria-hidden>
          <source src="/media/hero-aerial.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950 via-navy-950/40 to-navy-950/20" />
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:pt-40">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">Namakkal · Tamil Nadu · Since {inst.established_year}</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight text-white sm:text-6xl">{inst.name}</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-200">Autonomous institution · NAAC A grade · NBA-accredited CSE, ECE, EEE and Mechanical programmes · {f.students?.value} students on a {inst.campus_area_acres}-acre campus.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/campus-tour" className={btn.primary}>Explore the 3D campus</Link>
            <Link href="/admissions#enquire" className={btn.ghost}>Enquire for admission</Link>
          </div>
        </div>
      </section>

      <Section id="about" eyebrow="About the institution" title="An autonomous engineering college on NH-7, Namakkal"
        intro={<>{inst.name} was established in {inst.established_year}. {inst.affiliation}. It is part of Gnanamani Educational Institutions.</>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['students', 'teachers', 'classrooms', 'computers'].map(k => f[k] && <Stat key={k} value={f[k].value} label={f[k].label} note={f[k].as_of} />)}
        </div>
        <Source>NIRF 2025 data and AQAR 2023-24 published on gct.org.in</Source>
      </Section>

      <Section id="leadership" tone="cream" eyebrow="Vision, mission & leadership" title="Our purpose">
        <div className="grid gap-5 md:grid-cols-2">
          {[['Vision', inst.vision], ['Mission', inst.mission], ["Principal's message", inst.principal_message], ["Management's message", inst.management_message]].map(([t, v]) => (
            <article key={t} className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold">{t}</h3>
              {v ? <p className="mt-2 text-slate-600">{v}</p> : <p className="mt-3"><Pending>Awaiting approved text from the college</Pending></p>}
            </article>))}
        </div>
      </Section>

      <Section id="why" eyebrow="Why choose GCT" title="Quality you can verify" intro="Every figure below links back to an official disclosure.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {why.map(x => <Stat key={x.key} value={x.value} label={x.label} note={x.as_of} />)}
        </div>
        <ul className="mt-6 flex flex-wrap gap-2 text-xs">{accr.map((a, i) => <li key={i} className="rounded-full bg-navy-900 px-3 py-1 text-white">{a.body}{a.grade ? ` ${a.grade}` : ''} · {a.scope}</li>)}</ul>
        <Source>AQAR 2023-24</Source>
      </Section>

      <Section id="departments" tone="cream" eyebrow="Academics" title="Departments and programmes" intro={`${depts.length} departments across engineering, technology, management and computer applications.`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {depts.map(d => (
            <Link key={d.slug} href={`/departments/${d.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold group-hover:text-navy-700">{d.name}</h3>
                {d.nba_accredited && <span className="rounded-full bg-gold-400/30 px-2 py-0.5 text-[11px] font-semibold text-navy-900">NBA</span>}
              </div>
              <p className="mt-2 text-sm text-slate-600">{d.programmes.map(p => p.degree).join(' · ') || 'Foundation courses for all programmes'}</p>
              <p className="mt-3 text-xs text-slate-500">{d.lab_count ?? '—'} labs · {d.faculty_count ?? '—'} faculty listed</p>
            </Link>))}
        </div>
      </Section>

      <Section id="facilities" eyebrow="Campus facilities" title="Everything on one campus">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.slice(0, 6).map(x => (
            <article key={x.slug} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-bold">{x.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{x.description}</p>
              {x.metrics.length > 0 && <dl className="mt-3 space-y-1 text-sm">{x.metrics.map(m => <div key={m.label} className="flex justify-between gap-3"><dt className="text-slate-500">{m.label}</dt><dd className="text-right font-semibold text-navy-900">{m.value}</dd></div>)}</dl>}
            </article>))}
        </div>
        <Link href="/facilities" className={`${btn.navy} mt-8`}>All facilities</Link>
      </Section>

      <Section id="placements" tone="navy" eyebrow="Placement highlights" title="Career outcomes" intro="Numbers as reported to NIRF. Offers, unique students placed and internships are counted separately on the placements page.">
        {ug ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {[[`${ug.unique_students_placed} / ${ug.students_graduated}`, `UG graduates placed (${ug.academic_year})`], [`₹${ug.median_lpa} L`, 'UG median salary'],
              [placements.find(p => p.level === 'PG')?.median_lpa ? `₹${placements.find(p => p.level === 'PG')!.median_lpa} L` : '—', 'PG median salary']].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 p-5"><p className="font-display text-3xl font-extrabold text-gold-400">{v}</p><p className="mt-1 text-sm text-slate-200">{l}</p></div>))}
          </div>) : <EmptyState title="Placement statistics pending">Approved placement records will appear here.</EmptyState>}
        <p className="mt-6 text-sm text-slate-300">Highest and average packages: <Pending>pending verification</Pending></p>
        <Link href="/placements" className={`${btn.primary} mt-8`}>Placement details</Link>
      </Section>

      <Section id="research" eyebrow="Research & innovation" title="Centres of excellence and R&D">
        <div className="grid gap-4 md:grid-cols-3">
          {['coes', 'rnd_centres', 'mous'].map(k => f[k] && <Stat key={k} value={f[k].value} label={f[k].label} />)}
        </div>
        <Source>AQAR 2023-24</Source>
      </Section>

      <Section id="news" tone="cream" eyebrow="Student achievements · News" title="Latest from campus">
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState title="No verified achievements published yet">Department achievements appear here once the HOD submits them and the principal approves them.</EmptyState>
          <EmptyState title="No announcements published yet">News and events posted from the admin portal will be listed here.</EmptyState>
        </div>
      </Section>

      <section className="bg-navy-900 py-16 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 md:flex-row md:items-center md:justify-between">
          <div><h2 className="text-3xl font-bold text-white">Walk the campus before you visit</h2><p className="mt-2 text-slate-300">Fly around, click any building and step inside classrooms, labs, the library and hostels.</p></div>
          <div className="flex gap-3"><Link href="/campus-tour" className={btn.primary}>Start 3D tour</Link><Link href="/admissions#enquire" className={btn.ghost}>Enquire now</Link></div>
        </div>
      </section>

      <Section id="contact" eyebrow="Contact" title="Visit us">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm"><p className="font-semibold">{inst.name}</p><address className="mt-2 not-italic text-slate-600">{inst.address}</address>
            <p className="mt-4 text-sm"><a className="font-semibold text-navy-700 underline" href="https://maps.google.com/?q=11.4194886,78.1570835" rel="noopener" target="_blank">Open in Google Maps</a></p></div>
          <div className="rounded-2xl bg-white p-6 shadow-sm"><p className="font-semibold">Admissions office</p><p className="mt-2 text-sm text-slate-600">Phone, email and office hours: <Pending /></p><Link href="/admissions#enquire" className={`${btn.navy} mt-4`}>Send an enquiry</Link></div>
        </div>
      </Section>
    </>
  );
}
