'use client';
import { useEffect, useRef, useState } from 'react';
import { THEMES, DEFAULT_THEME, currentTheme, setTheme, type ThemeId } from '@/lib/themes';

/** Colour-theme switcher: each option shows its three colours. Choice is remembered on this device. */
export default function ThemePicker() {
  const [open, setOpen] = useState(false);
  const [theme, setT] = useState<ThemeId>(DEFAULT_THEME);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { setT(currentTheme()); }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', close); addEventListener('keydown', close);
    return () => { removeEventListener('pointerdown', close); removeEventListener('keydown', close); };
  }, [open]);
  const cur = THEMES.find(t => t.id === theme)!;
  const Dots = ({ c, size = 'h-3.5 w-3.5' }: { c: { hex: string }[]; size?: string }) => (
    <span className="flex -space-x-1">{c.map(x => <span key={x.hex} className={`${size} rounded-full ring-2 ring-white/70`} style={{ background: x.hex }} />)}</span>);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)} title="Change colour theme"
        className="inline-flex items-center gap-2 rounded-full border border-white/25 px-2.5 py-1.5 text-xs font-semibold text-cream-50 hover:border-gold-400">
        <Dots c={cur.colours} /><span className="sr-only">Theme</span>
      </button>
      {open && (
        <div role="radiogroup" aria-label="Colour theme" className="liquid-glass liquid-glass--navy absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl p-2">
          {THEMES.map(t => (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === theme}
              onClick={() => { setTheme(t.id); setT(t.id); setOpen(false); }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-cream-50 hover:bg-white/10 ${t.id === theme ? 'bg-white/15' : ''}`}>
              <Dots c={t.colours} size="h-5 w-5" />
              <span className="flex-1"><span className="block font-semibold">{t.name}</span>
                <span className="block text-[11px] opacity-75">{t.colours.map(c => c.name).join(' · ')}</span></span>
              {t.id === theme && <span aria-hidden className="text-gold-400">✓</span>}
            </button>))}
        </div>)}
    </div>
  );
}
