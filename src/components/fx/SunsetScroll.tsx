'use client';
import { useEffect, useRef } from 'react';
import { themeRGB, onThemeChange } from '@/lib/themes';

type Line = { big: string; small: string };

/**
 * Sunset scroll: a pinned scene. As you scroll, the sky runs cream → gold → navy, the sun sinks behind the campus skyline,
 * stars come out and the building windows light up. Verified facts fade in and out on the way down.
 */
export default function SunsetScroll({ lines, source }: { lines: Line[]; source: string }) {
  const host = useRef<HTMLDivElement>(null), sky = useRef<HTMLDivElement>(null), sun = useRef<HTMLDivElement>(null), stars = useRef<HTMLDivElement>(null),
    win = useRef<SVGGElement>(null), copy = useRef<HTMLDivElement>(null), city = useRef<SVGGElement>(null);
  useEffect(() => {
    const el = host.current!; let raf = 0;
    const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    let NAVY: number[] = [], DEEP: number[] = [], GOLD: number[] = [], CREAM: number[] = [];
    const load = () => { NAVY = themeRGB('--c-navy'); DEEP = themeRGB('--c-deep'); GOLD = themeRGB('--c-gold'); CREAM = themeRGB('--c-cream'); };
    load();
    const three = (t: number, a: number[], b: number[], c: number[]) => t < 0.5 ? mix(a, b, t * 2) : mix(b, c, (t - 0.5) * 2);
    const rgb = (c: number[]) => `rgb(${c.join(',')})`;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), span = r.height - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
      const top = three(Math.min(1, p * 1.15), CREAM, mix(GOLD, CREAM, 0.35), DEEP), low = three(p, mix(GOLD, CREAM, 0.55), GOLD, NAVY);
      sky.current!.style.background = `linear-gradient(to bottom, ${rgb(top)} 0%, ${rgb(low)} 78%)`;
      sun.current!.style.transform = `translate(-50%, ${(-10 + p * 72).toFixed(2)}vh) scale(${(1 + p * 0.25).toFixed(3)})`;
      sun.current!.style.opacity = String(Math.max(0, 1 - Math.max(0, p - 0.72) / 0.2));
      stars.current!.style.opacity = String(Math.max(0, (p - 0.55) / 0.35));
      win.current!.style.opacity = String(Math.max(0, (p - 0.6) / 0.3));
      city.current!.style.fill = rgb(mix(mix(NAVY, CREAM, 0.25), DEEP, Math.min(1, p * 1.3)));
      // pick whichever of the theme's light/dark colours reads best on the sky behind the text
      const lum = (c: number[]) => { const l = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
      const behind = mix(top, low, 0.4), lb = lum(behind);
      const vsLight = (lum(CREAM) + 0.05) / (lb + 0.05), vsDark = (lb + 0.05) / (lum(DEEP) + 0.05);
      const ink = vsLight >= vsDark ? 'var(--c-cream)' : 'var(--c-deep)';
      const kids = Array.from(copy.current!.children) as HTMLElement[];
      kids.forEach((k, i) => {
        const c = (i + 0.5) / kids.length, d = Math.abs(p - c) * kids.length;
        k.style.opacity = String(Math.max(0, 1 - d * 1.4));
        k.style.transform = `translateY(${((p - c) * -120).toFixed(1)}px)`;
        k.style.color = ink;
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    const off = onThemeChange(() => { load(); update(); });
    return () => { off(); removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  // campus skyline: four-storey blocks with the corner pavilion towers seen on the real buildings, the main building's rotunda and flag, and trees
  const blocks: [number, number, number][] = [[20, 150, 62], [190, 120, 78], [330, 170, 70], [535, 130, 96], [690, 150, 70], [870, 120, 82], [1010, 160, 64]];
  const shapes: string[] = [], lights: [number, number][] = [];
  blocks.forEach(([x, w, h]) => {
    const top = 180 - h;
    shapes.push(`M${x} 180 V${top} H${x + w} V180 Z`);
    for (const tx of [x - 4, x + w - 22]) shapes.push(`M${tx} 180 V${top - 16} L${tx + 13} ${top - 30} L${tx + 26} ${top - 16} V180 Z`);
    for (let yy = top + 10; yy < 168; yy += 14) for (let xx = x + 30; xx < x + w - 30; xx += 16) if ((xx * 7 + yy * 3) % 5 < 3) lights.push([xx, yy]);
  });
  shapes.push('M560 84 a40 30 0 0 1 80 0 Z', 'M598 54 h2.5 v32 h-2.5 Z');
  const trees = [[6, 14], [100, 18], [178, 12], [315, 16], [510, 13], [672, 15], [852, 17], [995, 14], [1180, 18], [1190, 12]];
  return (
    <section ref={host} aria-label="A day on campus" className="relative" style={{ height: '260vh' }}>
      <div className="sticky top-0 h-screen overflow-hidden">
        <div ref={sky} className="absolute inset-0" />
        <div ref={stars} aria-hidden className="absolute inset-0 opacity-0" style={{ backgroundImage: 'radial-gradient(1.5px 1.5px at 10% 20%, var(--c-cream), transparent), radial-gradient(1px 1px at 30% 8%, var(--c-cream), transparent), radial-gradient(1.5px 1.5px at 55% 25%, var(--c-cream), transparent), radial-gradient(1px 1px at 72% 12%, var(--c-cream), transparent), radial-gradient(1.5px 1.5px at 88% 30%, var(--c-cream), transparent), radial-gradient(1px 1px at 20% 40%, var(--c-cream), transparent), radial-gradient(1px 1px at 64% 44%, var(--c-cream), transparent), radial-gradient(1.5px 1.5px at 40% 34%, var(--color-gold-400), transparent)', backgroundSize: '100% 100%' }} />
        <div ref={sun} aria-hidden className="absolute left-[72%] top-[22vh] h-36 w-36 rounded-full sm:h-52 sm:w-52"
          style={{ background: 'radial-gradient(circle, var(--color-gold-400) 0%, var(--c-gold) 55%, color-mix(in oklab, var(--c-gold) 0%, transparent) 72%)', boxShadow: '0 0 120px 40px color-mix(in oklab, var(--c-gold) 45%, transparent)' }} />
        <svg aria-hidden viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice" className="absolute bottom-0 left-0 h-[30vh] w-full">
          <g ref={city}>
            {shapes.map((d, i) => <path key={i} d={d} />)}
            <path d="M598 54 h16 l-3 5 l3 5 h-16 Z" />
            {trees.map(([x, r], i) => <circle key={i} cx={x} cy={180 - r * 0.6} r={r} />)}
            <rect x="0" y="178" width="1200" height="22" />
          </g>
          <g ref={win} style={{ opacity: 0, fill: 'var(--color-gold-400)' }}>{lights.map(([x, y], i) => <rect key={i} x={x} y={y} width="7" height="7" rx="1" />)}</g>
        </svg>
        <div ref={copy} className="relative mx-auto grid h-full max-w-6xl items-center px-5">
          {lines.map((l, i) => (
            <div key={i} className="col-start-1 row-start-1 -mt-[22vh] max-w-xl">
              <p className="font-display text-5xl font-extrabold sm:text-7xl">{l.big}</p>
              <p className="mt-3 text-lg font-semibold sm:text-xl">{l.small}</p>
            </div>))}
        </div>
        <p className="absolute bottom-3 right-4 text-[11px] font-semibold text-cream-50/80">Source: {source}</p>
      </div>
    </section>
  );
}
