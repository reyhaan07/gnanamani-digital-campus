import type { Metadata } from 'next';
import { getDepartments, getProgrammeOptions } from '@/lib/data';
import EnquiryForm from '@/components/EnquiryForm';
import { EmptyState, Pending, Section } from '@/components/ui';

export const metadata: Metadata = { title: 'Admissions', description: 'Courses, eligibility, admission process and online enquiry.' };

export default async function Admissions({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const [options, depts, sp] = await Promise.all([getProgrammeOptions(), getDepartments(), searchParams]);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const ug = depts.filter(d => d.programmes.some(p => p.level === 'UG'));
  return (
    <>
      <section className="bg-navy-900 py-14 text-white"><div className="mx-auto max-w-6xl px-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">Admissions</p>
        <h1 className="mt-2 text-4xl font-extrabold text-white">Start your journey at Gnanamani</h1>
        <p className="mt-3 max-w-2xl text-slate-300">Send an enquiry and a counsellor will guide you through courses, eligibility and the admission process.</p>
      </div></section>

      <Section id="enquire" title="Admission enquiry" eyebrow="Takes one minute">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2"><EnquiryForm options={options} initialCourse={sp.course ?? ''} /></div>
          <aside className="space-y-4">
            <div className="rounded-2xl bg-white p-6 shadow-sm"><h3 className="font-bold">What happens next</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600"><li>Your enquiry reaches the admissions team.</li><li>A counsellor contacts you by your preferred method.</li><li>Counselling session or campus visit, if you asked for one.</li><li>Application guidance.</li></ol></div>
            <div className="rounded-2xl bg-white p-6 shadow-sm"><h3 className="font-bold">Prefer to talk?</h3>
              {wa ? <a className="mt-3 inline-block rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold text-white" href={`https://wa.me/${wa.replace(/\D/g, '')}?text=${encodeURIComponent('Hello, I would like to know about admissions at Gnanamani College of Technology.')}`} target="_blank" rel="noopener">Chat on WhatsApp</a>
                  : <p className="mt-2 text-sm">WhatsApp and phone: <Pending /></p>}</div>
          </aside>
        </div>
      </Section>

      <Section title="Compare undergraduate programmes" tone="cream">
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Comparison of undergraduate departments</caption>
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Programme</th><th className="p-4">Duration</th><th className="p-4">NBA</th><th className="p-4">Labs</th><th className="p-4">Faculty listed</th><th className="p-4">Intake</th><th className="p-4">Annual fee</th></tr></thead>
            <tbody>{ug.flatMap(d => d.programmes.filter(p => p.level === 'UG').map(p => (
              <tr key={p.id} className="border-t border-slate-100"><td className="p-4 font-semibold">{p.degree} {p.name}</td><td className="p-4">{p.duration_years} years</td>
                <td className="p-4">{d.nba_accredited ? 'Yes' : '—'}</td><td className="p-4">{d.lab_count ?? '—'}</td><td className="p-4">{d.faculty_count ?? '—'}</td>
                <td className="p-4">{p.intake ?? <Pending>pending</Pending>}</td><td className="p-4"><Pending>pending</Pending></td></tr>)))}</tbody>
          </table>
        </div>
      </Section>

      <Section title="Eligibility, process, fees and scholarships">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <EmptyState title="Eligibility">Published per programme once approved by the college (Anna University / AICTE norms apply).</EmptyState>
          <EmptyState title="Admission process & deadlines">Counselling codes, quotas and dates will be published by the admissions office.</EmptyState>
          <EmptyState title="Approved fee structure">Fees are shown only after management approval.</EmptyState>
          <EmptyState title="Scholarships & brochure">Scholarship schemes and the approved brochure will be downloadable here.</EmptyState>
        </div>
      </Section>
    </>
  );
}
