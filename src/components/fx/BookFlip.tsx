'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export type BookDept = { slug: string; name: string; degrees: string; labs: number | null; faculty: number | null; nba: boolean };

/**
 * Book flip: departments as the pages of a book. Click a page, drag it, use the arrows or ←/→ to turn.
 * Each leaf is a 3D card with a front (right page) and back (left page) that rotates around the spine.
 */
export default function BookFlip({ depts, title = 'Departments' }: { depts: BookDept[]; title?: string }) {
  const pages: ReactNode[] = [
    <Cover key="c" title={title} count={depts.length} />,
    ...depts.map((d, i) => <DeptPage key={d.slug} d={d} n={i + 1} />),
  ];
  if (pages.length % 2) pages.push(<BackCover key="b" />); else pages.push(<Cta key="x" />, <BackCover key="b" />);
  const leaves = Math.ceil(pages.length / 2);
  const [flipped, setFlipped] = useState(0);     // number of leaves turned
  const next = useCallback(() => setFlipped(f => Math.min(leaves, f + 1)), [leaves]);
  const prev = useCallback(() => setFlipped(f => Math.max(0, f - 1)), []);
  const book = useRef<HTMLDivElement>(null);
  useEffect(() => {   // drag to turn
    const el = book.current!; let sx = 0, down = false;
    const pd = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('a,button')) return; down = true; sx = e.clientX; };
    const pu = (e: PointerEvent) => { if (!down) return; down = false; const dx = e.clientX - sx;
      if (Math.abs(dx) > 40) { if (dx < 0) next(); else prev(); }
      else { const r = el.getBoundingClientRect(); if (e.clientX > r.left + r.width / 2) next(); else prev(); } };
    el.addEventListener('pointerdown', pd); addEventListener('pointerup', pu);
    return () => { el.removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); };
  }, [next, prev]);
  const atStart = flipped === 0, atEnd = flipped === leaves;
  return (
    <div className="hidden md:block">
      <div ref={book} role="group" aria-roledescription="book" aria-label={`${title} book, ${depts.length} departments`} tabIndex={0}
        onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); } }}
        className="book relative mx-auto h-[440px] w-full max-w-4xl cursor-grab select-none active:cursor-grabbing"
        style={{ transform: `translateX(${atStart ? '-25%' : atEnd ? '25%' : '0'})`, transition: 'transform .9s cubic-bezier(.45,.05,.25,1)' }}>
        <div aria-hidden className="absolute inset-y-3 left-1/2 w-1/2 rounded-r-2xl bg-navy-950/25 blur-xl" />
        {Array.from({ length: leaves }, (_, i) => {
          const isF = i < flipped;
          return (
            <div key={i} className={`book-leaf ${isF ? 'is-flipped' : ''}`} style={{ zIndex: isF ? i + 1 : leaves - i + 1 }} aria-hidden={!(i === flipped || i === flipped - 1)}>
              <div className="book-face book-face--front rounded-r-2xl border border-navy-900/10 bg-cream-50 shadow-xl">{pages[i * 2]}</div>
              <div className="book-face book-face--back rounded-l-2xl border border-navy-900/10 bg-cream-50 shadow-xl">{pages[i * 2 + 1]}</div>
            </div>);
        })}
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" onClick={prev} disabled={atStart} className="liquid-glass liquid-glass--navy rounded-full px-5 py-2 text-sm font-semibold text-cream-50 disabled:opacity-40">← Previous</button>
        <p className="text-sm text-slate-600" aria-live="polite">{atStart ? 'Cover' : atEnd ? 'End' : `Pages ${flipped * 2}–${flipped * 2 + 1} of ${pages.length}`}</p>
        <button type="button" onClick={next} disabled={atEnd} className="liquid-glass liquid-glass--navy rounded-full px-5 py-2 text-sm font-semibold text-cream-50 disabled:opacity-40">Next →</button>
      </div>
      <p className="mt-2 text-center text-xs text-slate-500">Click or drag a page to turn it · arrow keys work too</p>
    </div>
  );
}

function Cover({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex h-full flex-col justify-between bg-navy-900 p-10 text-cream-50">
      <span className="grid h-14 w-14 place-items-center rounded-xl bg-gold-500 font-display text-2xl font-extrabold text-navy-900">G</span>
      <div><p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-400">Gnanamani College of Technology</p>
        <p className="mt-3 font-display text-4xl font-extrabold text-cream-50">{title}</p>
        <p className="mt-2 text-sm text-slate-300">{count} departments · turn the page →</p></div>
      <div className="h-1 w-24 rounded bg-gold-500" />
    </div>);
}
function Cta() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-cream-100 p-10 text-center">
      <p className="font-display text-2xl font-extrabold text-navy-900">Find your programme</p>
      <Link href="/departments" className="rounded-full bg-navy-900 px-5 py-2 text-sm font-semibold text-cream-50">All departments</Link>
      <Link href="/admissions#enquire" className="text-sm font-semibold text-navy-700 underline decoration-gold-500">Enquire for admission</Link>
    </div>);
}
function BackCover() {
  return (
    <div className="grid h-full place-items-center bg-navy-900 p-10">
      <span className="grid h-16 w-16 place-items-center rounded-xl bg-gold-500 font-display text-3xl font-extrabold text-navy-900">G</span>
    </div>);
}
function DeptPage({ d, n }: { d: BookDept; n: number }) {
  return (
    <div className="flex h-full flex-col p-9" style={{ backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0 31px, color-mix(in oklab, var(--c-navy) 6%, transparent) 31px 32px)' }}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-5xl font-extrabold text-gold-500/80">{String(n).padStart(2, '0')}</p>
        {d.nba && <span className="rounded-full bg-navy-900 px-3 py-1 text-[11px] font-semibold text-gold-400">NBA accredited</span>}
      </div>
      <h3 className="mt-4 font-display text-2xl font-extrabold leading-tight text-navy-900">{d.name}</h3>
      <p className="mt-3 text-sm text-slate-700">{d.degrees || 'Foundation courses for all programmes'}</p>
      <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-cream-100 p-3"><dt className="text-xs text-slate-500">Laboratories</dt><dd className="font-display text-2xl font-extrabold text-navy-900">{d.labs ?? '—'}</dd></div>
        <div className="rounded-xl bg-cream-100 p-3"><dt className="text-xs text-slate-500">Faculty listed</dt><dd className="font-display text-2xl font-extrabold text-navy-900">{d.faculty ?? '—'}</dd></div>
      </dl>
      <Link href={`/departments/${d.slug}`} className="mt-auto text-sm font-semibold text-navy-700 underline decoration-gold-500 decoration-2 underline-offset-4">Open department →</Link>
    </div>);
}
