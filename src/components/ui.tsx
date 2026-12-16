import type React from 'react';
import type { ReactNode } from 'react';

export function Pending({ children = 'Pending verification', title }: { children?: ReactNode; title?: string }) {
  return <span title={title ?? 'This information has not yet been verified by the college'} className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
    <span aria-hidden>●</span>{children}</span>;
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-xs text-slate-500">Source: {children}</p>;
}

export function Section({ id, eyebrow, title, intro, children, tone = 'light' }: { id?: string; eyebrow?: string; title: string; intro?: ReactNode; children: ReactNode; tone?: 'light' | 'cream' | 'navy' }) {
  const bg = tone === 'navy' ? 'bg-navy-900 text-white' : tone === 'cream' ? 'bg-cream-100' : 'bg-cream-50';
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={`${bg} py-16 sm:py-20`}>
      <div className="mx-auto max-w-6xl px-5">
        <div data-reveal>
        {eyebrow && <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${tone === 'navy' ? 'text-gold-400' : 'text-gold-500'}`}>{eyebrow}</p>}
        <h2 id={id ? `${id}-title` : undefined} className={`mt-2 text-3xl font-bold sm:text-4xl ${tone === 'navy' ? 'text-white' : ''}`}>{title}</h2>
        {intro && <div className={`mt-3 max-w-3xl text-base leading-relaxed ${tone === 'navy' ? 'text-slate-200' : 'text-slate-600'}`}>{intro}</div>}
        </div>
        <div className="mt-10" data-reveal style={{ '--rd': '120ms' } as React.CSSProperties}>{children}</div>
      </div>
    </section>
  );
}

export function Stat({ value, label, note, glass }: { value: string; label: string; note?: string | null; glass?: boolean }) {
  return (
    <div className={glass ? 'liquid-glass rounded-2xl p-5' : 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg'}>
      <p data-count className={`font-display font-extrabold ${glass ? 'text-gold-400' : 'text-navy-900'} ${value.length > 16 ? 'text-lg leading-snug' : 'text-2xl sm:text-3xl'}`}>{value}</p>
      <p className={`mt-1 text-sm font-medium ${glass ? 'text-cream-50' : 'text-slate-700'}`}>{label}</p>
      {note && <p className={`mt-1 text-xs ${glass ? 'text-slate-300' : 'text-slate-500'}`}>{note}</p>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6">
      <p className="font-semibold text-slate-700">{title}</p>
      <div className="mt-1 text-sm text-slate-500">{children}</div>
    </div>
  );
}

export const btn = {
  primary: 'inline-flex items-center justify-center rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-navy-950 shadow hover:bg-gold-400 transition',
  ghost: 'inline-flex items-center justify-center rounded-full border border-white/60 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition',
  navy: 'inline-flex items-center justify-center rounded-full bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition',
};
