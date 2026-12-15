import Link from 'next/link';
import { requireStaff } from '@/lib/admin';
import { signOut } from './actions';

export const dynamic = 'force-dynamic';
const NAV: [string, string, string | null][] = [
  ['/admin', 'Overview', 'dashboard.view'], ['/admin/enquiries', 'Admission enquiries', 'admissions.view'],
];
const NEXT = ['Departments & content', 'Placements', 'Infrastructure', 'Documents', 'Improvement proposals', 'Marketing', 'Users & roles'];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, roles, perms, db } = await requireStaff();
  if (!db) return <div className="grid min-h-screen place-items-center bg-slate-100 p-6"><p className="max-w-md text-center text-slate-700">The management portal needs a Supabase project. Configure <code>.env.local</code> and run the migrations (see docs/DEPLOYMENT.md).</p></div>;
  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="hidden w-64 shrink-0 bg-navy-950 p-5 text-slate-200 md:block">
        <p className="font-display text-sm font-bold text-white">GNANAMANI · Admin</p>
        <p className="mt-1 truncate text-xs text-slate-400">{user?.email}</p>
        <p className="mt-1 text-[11px] text-gold-400">{roles.join(', ') || 'No role assigned'}</p>
        <nav className="mt-6 space-y-1 text-sm">
          {NAV.filter(([, , p]) => !p || perms.has(p)).map(([h, l]) => <Link key={h} href={h} className="block rounded-lg px-3 py-2 hover:bg-white/10">{l}</Link>)}
          <p className="px-3 pt-5 text-[11px] uppercase tracking-wider text-slate-500">Next phases</p>
          {NEXT.map(l => <span key={l} className="block px-3 py-1.5 text-slate-500" aria-disabled>{l}</span>)}
        </nav>
        <form action={signOut} className="mt-8"><button className="text-xs text-slate-400 hover:text-white">Sign out</button></form>
      </aside>
      <div className="flex-1 p-6 md:p-10">{roles.length === 0 ? <p className="rounded-xl bg-amber-50 p-4 text-amber-900">Your account has no role yet. Ask the Super Admin to assign one.</p> : children}</div>
    </div>
  );
}
