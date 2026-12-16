import Link from 'next/link';
import { getAccreditations, getDepartments, getFacilities, getFacts, getInstitution, getPlacementStats } from '@/lib/data';
import { EmptyState, Pending, Section, Source, Stat, btn } from '@/components/ui';
import GlassShatterIntro from '@/components/fx/GlassShatterIntro';
import PourText from '@/components/fx/PourText';
import BookFlip from '@/components/fx/BookFlip';
import PhotoTrail from '@/components/fx/PhotoTrail';
import SunsetScroll from '@/components/fx/SunsetScroll';
import Silk from '@/components/fx/Silk';
import PondRipple from '@/components/fx/PondRipple';

const TRAIL = ['central-bay', 'right-tower', 'front-lawn', 'rooftop-pavilion', 'left-tower', 'lattice-tower'].map(k => `/media/photos/trail-${k}.jpg`);

export const revalidate = 600;

export default async function Home() {
  const [inst, facts, depts, facilities, placements, accr] = await Promise.all([getInstitution(), getFacts(), getDepartments(), getFacilities(), getPlacementStats(), getAccreditations()]);
  const f = Object.fromEntries(facts.map(x => [x.key, x]));
  const why = ['naac', 'nba', 'autonomous', 'iic', 'students', 'teachers', 'rnd_centres', 'mous'].map(k => f[k]).filter(Boolean);
  const ug = placements.find(p => p.level === 'UG');
  return (
    <>
      <GlassShatterIntro title="GNANAMANI" subtitle="College of Technology · Namakkal" />
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-navy-950 text-white">
        <picture>
          <source srcSet="/media/photos/main-block-aerial.webp" type="image/webp" />
          <img src="/media/photos/main-block-aerial.jpg" alt="Aerial photograph of the Main Block, Gnanamani College of Technology" fetchPriority="high"
            className="hero-kenburns absolute inset-0 -z-20 h-full w-full object-cover" />
        </picture>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/85 via-navy-950/45 to-navy-950/5" />
        <p className="absolute bottom-3 right-4 z-10 text-[11px] text-white/80">Photo: Main Block, aerial view</p>
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:pt-40">
          <div data-reveal className="liquid-glass max-w-3xl rounded-3xl p-6 sm:p-9">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">Namakkal · Tamil Nadu · Since {inst.established_year}</p>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight text-white sm:text-6xl">{inst.name}</h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-200">Autonomous institution · NAAC A grade · NBA-accredited CSE, ECE, EEE and Mechanical programmes · {f.students?.value} students on a {inst.campus_area_acres}-acre campus.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/campus-tour" className={btn.primary}>Explore the 3D campus</Link>
              <Link href="/admissions#enquire" className={`${btn.ghost} liquid-glass`}>Enquire for admission</Link>
            </div>
          </div>
          <p className="mt-10 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-gold-400/90"><span className="float-slow inline-block">↓</span> Scroll</p>
        </div>
      </section>

      <Section id="about" eyebrow="About the institution" title="An autonomous engineering college on NH-7, Namakkal"
        intro={<>{inst.name} was established in {inst.established_year}. {inst.affiliation}. It is part of Gnanamani Educational Institutions.</>}>
        <div className="mb-12"><PourText text="GNANAMANI" caption="Keep scrolling to pour" /></div>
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
        <BookFlip depts={depts.map(d => ({ slug: d.slug, name: d.name, degrees: d.programmes.map(p => p.degree).join(' · '), labs: d.lab_count ?? null, faculty: d.faculty_count ?? null, nba: !!d.nba_accredited }))} />
        <div className="grid gap-4 sm:grid-cols-2 md:hidden">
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

      <PhotoTrail images={TRAIL} className="bg-cream-100 py-24 sm:py-32">
        <div className="pointer-events-none relative z-10 mx-auto max-w-6xl px-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-700">Photo trail</p>
          <p className="mx-auto mt-3 max-w-4xl font-display text-4xl font-extrabold leading-tight text-navy-900 sm:text-6xl">Move across this panel to wander the campus</p>
          <p className="mt-4 text-sm text-slate-600">Drag a finger on mobile. Photos: Main Block and surroundings, Gnanamani College of Technology.</p>
        </div>
      </PhotoTrail>

      <SunsetScroll source="NIRF 2025 · AQAR 2023-24" lines={[
        { big: `${inst.campus_area_acres} acres`, small: 'of campus on NH-7, Namakkal' },
        { big: `${f.students?.value ?? '—'} students`, small: `${f.teachers?.value ?? '—'} teachers · ${f.classrooms?.value ?? '—'} classrooms` },
        { big: 'NAAC A', small: 'Autonomous · NBA-accredited CSE, ECE, EEE and Mechanical' },
      ]} />

      <section id="placements" aria-labelledby="placements-title" className="relative isolate overflow-hidden bg-navy-950 py-20 text-white sm:py-24">
        <Silk className="absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-5">
          <div data-reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">Placement highlights</p>
            <h2 id="placements-title" className="mt-2 text-3xl font-bold text-white sm:text-4xl">Career outcomes</h2>
            <p className="mt-3 max-w-3xl text-slate-200">Numbers as reported to NIRF. Offers, unique students placed and internships are counted separately on the placements page.</p>
          </div>
          <div className="mt-10" data-reveal>
            {ug ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {[[`${ug.unique_students_placed} / ${ug.students_graduated}`, `UG graduates placed (${ug.academic_year})`], [`₹${ug.median_lpa} L`, 'UG median salary'],
                  [placements.find(p => p.level === 'PG')?.median_lpa ? `₹${placements.find(p => p.level === 'PG')!.median_lpa} L` : '—', 'PG median salary']].map(([v, l]) => (
                  <Stat key={l} value={v} label={l} glass />))}
              </div>) : <EmptyState title="Placement statistics pending">Approved placement records will appear here.</EmptyState>}
            <p className="mt-6 text-sm text-slate-200">Highest and average packages: <Pending>pending verification</Pending></p>
            <Link href="/placements" className={`${btn.primary} mt-8`}>Placement details</Link>
          </div>
        </div>
      </section>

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

      <PondRipple src="/media/photos/main-block-aerial.jpg" className="py-24 text-white sm:py-32">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/85 via-navy-950/45 to-transparent" />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5">
          <div data-reveal className="liquid-glass liquid-glass--navy max-w-xl rounded-3xl p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-400">Touch the water</p>
            <h2 className="mt-2 text-3xl font-bold text-white">Walk the campus before you visit</h2>
            <p className="mt-2 text-slate-200">Fly around, click any building and step inside classrooms, labs, the library and hostels.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link href="/campus-tour" className={btn.primary}>Start 3D tour</Link><Link href="/admissions#enquire" className={`${btn.ghost} liquid-glass`}>Enquire now</Link></div>
          </div>
          <p className="text-[11px] text-cream-50/80">Background photo: Main Block, aerial view</p>
        </div>
      </PondRipple>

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
