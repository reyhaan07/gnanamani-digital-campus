'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toggleFlashlight } from '@/components/fx/GlobalFx';
import ThemePicker from '@/components/ThemePicker';

const NAV = [
  ['/campus-tour', '3D Campus'], ['/departments', 'Departments'], ['/facilities', 'Campus life'], ['/placements', 'Placements'], ['/admissions', 'Admissions'],
] as const;

export default function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [torch, setTorch] = useState(false);
  useEffect(() => { const f = (e: Event) => setTorch((e as CustomEvent<boolean>).detail); addEventListener('flashlight', f); return () => removeEventListener('flashlight', f); }, []);
  const Torch = ({ className = '' }: { className?: string }) => (
    <button type="button" onClick={() => toggleFlashlight()} aria-pressed={torch} title="Flashlight mode: the page goes dark and your pointer becomes a torch"
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-cream-50 hover:border-gold-400 hover:text-gold-400 ${className}`}>
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M8 4l12 12M15 3l6 6-3 3-6-6zM3 21l3-3" /></svg>
      <span className="sr-only">Flashlight</span>
    </button>);
  return (
    <header className="liquid-glass liquid-glass--navy sticky top-0 z-40 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-5">
        <Link href="/" className="flex items-center gap-3" aria-label="Gnanamani College of Technology – home">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-lg bg-gold-500 font-display text-lg font-extrabold text-navy-950">G</span>
          <span className="leading-tight"><span className="block font-display text-sm font-bold tracking-wide">GNANAMANI</span><span className="hidden whitespace-nowrap text-[11px] text-slate-300 sm:block">College of Technology · Namakkal</span></span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-4 lg:flex xl:gap-6">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}
              className={`whitespace-nowrap text-sm font-medium hover:text-gold-400 ${path.startsWith(href) ? 'text-gold-400' : 'text-slate-200'}`}>{label}</Link>))}
          <ThemePicker />
          <Torch />
          <Link href="/admissions#enquire" className="whitespace-nowrap rounded-full bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-400">Enquire now</Link>
        </nav>
        <div className="flex items-center gap-2 lg:hidden"><ThemePicker /><Torch /><button className="rounded-md border border-white/30 px-3 py-2 text-sm" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(o => !o)}>Menu</button></div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 px-5 pb-4 lg:hidden">
          {NAV.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="block py-2 text-slate-100">{label}</Link>)}
          <Link href="/admissions#enquire" onClick={() => setOpen(false)} className="mt-2 inline-block rounded-full bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950">Enquire now</Link>
        </nav>)}
    </header>
  );
}
