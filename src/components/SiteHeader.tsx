'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV = [
  ['/campus-tour', '3D Campus'], ['/departments', 'Departments'], ['/facilities', 'Campus life'], ['/placements', 'Placements'], ['/admissions', 'Admissions'],
] as const;

export default function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-3" aria-label="Gnanamani College of Technology – home">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-lg bg-gold-500 font-display text-lg font-extrabold text-navy-950">G</span>
          <span className="leading-tight"><span className="block font-display text-sm font-bold tracking-wide">GNANAMANI</span><span className="block text-[11px] text-slate-300">College of Technology · Namakkal</span></span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}
              className={`text-sm font-medium hover:text-gold-400 ${path.startsWith(href) ? 'text-gold-400' : 'text-slate-200'}`}>{label}</Link>))}
          <Link href="/admissions#enquire" className="rounded-full bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-400">Enquire now</Link>
        </nav>
        <button className="md:hidden rounded-md border border-white/30 px-3 py-2 text-sm" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(o => !o)}>Menu</button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 px-5 pb-4 md:hidden">
          {NAV.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="block py-2 text-slate-100">{label}</Link>)}
          <Link href="/admissions#enquire" onClick={() => setOpen(false)} className="mt-2 inline-block rounded-full bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950">Enquire now</Link>
        </nav>)}
    </header>
  );
}
