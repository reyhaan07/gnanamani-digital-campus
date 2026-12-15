import type { Metadata } from 'next';
import { getCompanies, getFacts, getPlacementStats } from '@/lib/data';
import { EmptyState, Pending, Section, Source } from '@/components/ui';

export const metadata: Metadata = { title: 'Placements', description: 'Placement statistics reported to NIRF, recruiters and training.' };
export const revalidate = 600;

const cell = (v: number | null, suffix = '') => (v == null ? <span className="text-slate-400">Not reported</span> : `${v}${suffix}`);

export default async function Placements() {
  const [stats, companies, facts] = await Promise.all([getPlacementStats(), getCompanies(), getFacts()]);
  const claims = facts.filter(f => f.group_name === 'placement');
  return (
    <>
      <Section eyebrow="Placements" title="Year-wise placement statistics"
        intro="Graduates, unique students placed, total offers and internships are separate measures: one student can receive several offers, and internships are not counted as placements.">
        {stats.length === 0 ? <EmptyState title="No approved placement records yet">Upload placement reports from the admin portal for approval.</EmptyState> : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Placement statistics by academic year and programme level</caption>
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>
                <th className="p-4">Year</th><th className="p-4">Level</th><th className="p-4">Graduated</th><th className="p-4">Eligible</th><th className="p-4">Unique students placed</th>
                <th className="p-4">Total offers</th><th className="p-4">Internships</th><th className="p-4">Higher studies</th><th className="p-4">Median</th><th className="p-4">Average</th><th className="p-4">Highest</th></tr></thead>
              <tbody>{stats.map(s => (
                <tr key={s.academic_year + s.level} className="border-t border-slate-100">
                  <td className="p-4 font-semibold">{s.academic_year}</td><td className="p-4">{s.level}</td><td className="p-4">{cell(s.students_graduated)}</td><td className="p-4">{cell(s.students_eligible)}</td>
                  <td className="p-4 font-semibold text-navy-900">{cell(s.unique_students_placed)}{s.unique_students_placed != null && s.students_graduated ? <span className="ml-1 text-xs text-slate-500">({Math.round(100 * s.unique_students_placed / s.students_graduated)}% of graduates)</span> : null}</td>
                  <td className="p-4">{cell(s.total_offers)}</td><td className="p-4">{cell(s.internships)}</td><td className="p-4">{cell(s.higher_studies)}</td>
                  <td className="p-4">{s.median_lpa != null ? `₹${s.median_lpa} L` : <Pending />}</td><td className="p-4">{s.average_lpa != null ? `₹${s.average_lpa} L` : <Pending />}</td><td className="p-4">{s.highest_lpa != null ? `₹${s.highest_lpa} L` : <Pending />}</td>
                </tr>))}</tbody>
            </table>
          </div>)}
        <Source>{stats[0]?.source ?? 'Approved institutional records'}</Source>
      </Section>

      <Section title="Recruiters" tone="cream" intro="Company names as listed by the college. Logos are shown only after the placement cell verifies permission to use them.">
        <ul className="flex flex-wrap gap-3">{companies.map(c => <li key={c.name} className="rounded-xl bg-white px-5 py-3 font-semibold shadow-sm">{c.name}</li>)}</ul>
        <p className="mt-6 text-sm text-slate-600">{claims.map(c => `${c.label}: ${c.value}`).join(' · ')}</p>
        <Source>{claims[0]?.source}</Source>
      </Section>

      <Section title="Training, internships and alumni">
        <div className="grid gap-4 md:grid-cols-3">
          <EmptyState title="Placement training">Programme details awaiting the placement cell.</EmptyState>
          <EmptyState title="Internship statistics">Recorded separately from placements once reported.</EmptyState>
          <EmptyState title="Alumni career journeys">Published only with each alumnus's consent.</EmptyState>
        </div>
      </Section>
    </>
  );
}
