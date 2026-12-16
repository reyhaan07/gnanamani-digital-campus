'use client';
import { useEffect, useId, useRef } from 'react';

/**
 * Pour scroll: a giant outlined word fills with liquid gold as you scroll through it.
 * A stream pours in from above while filling; the surface has a travelling wave.
 */
export default function PourText({ text, caption }: { text: string; caption?: string }) {
  const id = useId().replace(/:/g, '');
  const wrap = useRef<HTMLDivElement>(null), wave = useRef<SVGPathElement>(null), stream = useRef<SVGRectElement>(null), drops = useRef<SVGGElement>(null);
  const W = 1000, H = 220, TOP = 22, BASE = 196;
  useEffect(() => {
    const el = wrap.current!; let raf = 0, phase = 0, level = 0, target = 0, on = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const measure = () => {
      const r = el.getBoundingClientRect(), vh = innerHeight;
      target = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.6)));   // starts as the word enters, full ~60% of a screen later
    };
    const render = () => {
      level += (target - level) * (still ? 1 : 0.08);
      phase += 0.06;
      const y = BASE - (BASE - TOP + 14) * level;           // liquid surface (overfills a little above the cap height)
      const amp = 6 * (1 - Math.abs(target - level) * 0.3) * (level > 0.02 && level < 0.995 ? 1 : 0.25);
      let d = `M0 ${H} L0 ${y}`;
      for (let x = 0; x <= W; x += 20) d += ` L${x} ${(y + Math.sin(x / 70 + phase) * amp + Math.sin(x / 31 - phase * 1.7) * amp * 0.4).toFixed(1)}`;
      wave.current!.setAttribute('d', d + ` L${W} ${H} Z`);
      const pouring = target > 0.01 && target < 0.99 && Math.abs(target - level) > 0.004;
      const s = stream.current!; s.setAttribute('height', String(Math.max(0, y))); s.style.opacity = pouring ? '1' : '0';
      s.setAttribute('x', String(W * 0.5 - 4 + Math.sin(phase * 2) * 1.5));
      drops.current!.style.opacity = pouring ? '1' : '0';
      drops.current!.setAttribute('transform', `translate(0 ${y - 8})`);
      if (on) raf = requestAnimationFrame(render);
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(render); });
    io.observe(el); measure(); render();
    addEventListener('scroll', measure, { passive: true }); addEventListener('resize', measure);
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', measure); removeEventListener('resize', measure); };
  }, [BASE, TOP]);
  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-5xl select-none">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={text}>
        <defs>
          <clipPath id={`c${id}`}><text x={W / 2} y={BASE} textAnchor="middle" textLength={W - 20} lengthAdjust="spacingAndGlyphs" className="font-display" fontSize="190" fontWeight="800">{text}</text></clipPath>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-gold-400)' }} /><stop offset="0.5" style={{ stopColor: 'var(--c-gold)' }} /><stop offset="1" style={{ stopColor: 'var(--color-gold-700)' }} />
          </linearGradient>
        </defs>
        <rect ref={stream} x={W / 2 - 4} y={-40} width="8" height="0" rx="4" fill={`url(#g${id})`} style={{ transition: 'opacity .4s' }} />
        <g ref={drops} style={{ transition: 'opacity .4s' }}>
          <circle cx={W / 2 - 18} cy="0" r="4" style={{ fill: 'var(--c-gold)' }} className="float-slow" /><circle cx={W / 2 + 22} cy="-6" r="3" style={{ fill: 'var(--color-gold-400)' }} className="float-slow" />
        </g>
        {/* paint-order=stroke: the fill covers the inner half of the outline, hiding the font's overlapping contours */}
        <text x={W / 2} y={BASE} textAnchor="middle" textLength={W - 20} lengthAdjust="spacingAndGlyphs" className="font-display" fontSize="190" fontWeight="800"
          paintOrder="stroke" strokeLinejoin="round" style={{ fill: 'var(--color-cream-100)', stroke: 'var(--c-navy)' }} strokeWidth="5" aria-hidden>{text}</text>
        <g clipPath={`url(#c${id})`}><path ref={wave} fill={`url(#g${id})`} /></g>
      </svg>
      {caption && <p className="mt-2 text-center text-xs font-semibold uppercase tracking-[0.3em] text-gold-700">{caption}</p>}
    </div>
  );
}
