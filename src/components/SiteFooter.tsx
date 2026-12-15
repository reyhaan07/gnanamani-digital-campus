import Link from 'next/link';
import { dataMode, getInstitution } from '@/lib/data';
import { Pending } from './ui';

export default async function SiteFooter() {
  const [inst, mode] = await Promise.all([getInstitution(), dataMode()]);
  const phone = process.env.NEXT_PUBLIC_ADMISSIONS_PHONE, email = process.env.NEXT_PUBLIC_ADMISSIONS_EMAIL;
  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-lg font-bold text-white">{inst.name}</p>
          <p className="mt-2 text-sm">{inst.affiliation}</p>
          <address className="mt-4 text-sm not-italic">{inst.address}</address>
          <p className="mt-3 text-sm">Admissions: {phone ? <a className="text-gold-400" href={`tel:${phone}`}>{phone}</a> : <Pending>phone pending verification</Pending>}
            {' · '}{email ? <a className="text-gold-400" href={`mailto:${email}`}>{email}</a> : <Pending>email pending verification</Pending>}</p>
        </div>
        <div>
          <p className="font-semibold text-white">Explore</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[['/campus-tour','3D campus tour'],['/departments','Departments'],['/facilities','Campus life & facilities'],['/placements','Placements'],['/admissions','Admissions']].map(([h,l]) => <li key={h}><Link className="hover:text-gold-400" href={h}>{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">About this site</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>Figures cite their official source (NIRF, AQAR, college pages).</li>
            <li><Pending /> marks content awaiting confirmation by the college.</li>
            <li>3D campus and interiors are illustrative reconstructions.</li>
            <li><Link className="hover:text-gold-400" href="/admin">Staff login</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {inst.name}{mode === 'bundled' && ' · Showing bundled verified data (database not connected)'}
      </div>
    </footer>
  );
}
