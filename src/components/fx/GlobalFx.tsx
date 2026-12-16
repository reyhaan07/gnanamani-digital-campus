'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const reduced = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll reveal + count-up numbers (pattern borrowed from GSAP ScrollTrigger college/landing repos, done with IntersectionObserver). */
function useReveal(path: string) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)'));
    const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count]:not([data-counted])'));
    if (reduced() || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target as HTMLElement; io.unobserve(el);
      if (el.hasAttribute('data-reveal')) el.classList.add('is-in');
      if (el.hasAttribute('data-count')) countUp(el);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    els.forEach(e => io.observe(e)); counters.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, [path]);
}

function countUp(el: HTMLElement) {
  const final = el.textContent ?? '';
  const m = final.match(/^(\D*)(\d{1,3}(?:,\d{3})+|\d+)(.*)$/);
  el.setAttribute('data-counted', '');
  if (!m) return;
  const target = Number(m[2].replace(/,/g, '')), commas = m[2].includes(',');
  if (target < 2) return;
  const t0 = performance.now(), dur = 1400;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    const v = Math.round(target * e);
    el.textContent = m[1] + (commas ? v.toLocaleString('en-US') : String(v)) + m[3];
    if (k < 1) requestAnimationFrame(step); else el.textContent = final;
  };
  requestAnimationFrame(step);
}

/** Flashlight mode: the page goes dark and the pointer becomes a torch. Toggled from the header. */
export function toggleFlashlight(on?: boolean) {
  const d = document.documentElement, next = on ?? !d.classList.contains('flashlight');
  d.classList.toggle('flashlight', next);
  window.dispatchEvent(new CustomEvent('flashlight', { detail: next }));
}

function Flashlight() {
  useEffect(() => {
    const d = document.documentElement;
    const move = (x: number, y: number) => { d.style.setProperty('--fx', `${x}px`); d.style.setProperty('--fy', `${y}px`); };
    const pm = (e: PointerEvent) => { if (d.classList.contains('flashlight')) move(e.clientX, e.clientY); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') toggleFlashlight(false); };
    const wheel = () => d.style.setProperty('--fr', `${Math.max(120, Math.min(260, window.innerWidth * 0.16))}px`);
    wheel(); move(innerWidth / 2, innerHeight / 2);
    addEventListener('pointermove', pm, { passive: true }); addEventListener('pointerdown', pm, { passive: true }); addEventListener('keydown', key); addEventListener('resize', wheel);
    return () => { removeEventListener('pointermove', pm); removeEventListener('pointerdown', pm); removeEventListener('keydown', key); removeEventListener('resize', wheel); };
  }, []);
  return (<>
    <div id="flashlight" aria-hidden />
    <button id="flashlight-exit" onClick={() => toggleFlashlight(false)}
      className="liquid-glass liquid-glass--navy fixed bottom-5 left-1/2 z-[95] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold text-cream-50">
      Exit flashlight <span className="opacity-70">(Esc)</span>
    </button>
  </>);
}

/** Follow text: the letters of GNANAMANI trail the pointer like a ribbon. Desktop pointers only. */
function FollowText({ path }: { path: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const off = path.startsWith('/campus-tour') || path.startsWith('/admin');
  useEffect(() => {
    const root = ref.current;
    if (!root || off || reduced() || !matchMedia('(pointer: fine)').matches) return;
    const letters = Array.from(root.children) as HTMLElement[];
    const pts = letters.map(() => ({ x: -100, y: -100 }));
    const gap = letters.map((l, i) => ((l.offsetWidth + (letters[i + 1]?.offsetWidth ?? l.offsetWidth)) / 2) + 1.5);
    let mx = -100, my = -100, raf = 0, idle = 0, visible = false;
    const pm = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; idle = 0; if (!visible) { visible = true; root.style.opacity = '1'; pts.forEach(p => { p.x = mx; p.y = my; }); } };
    const leave = () => { visible = false; root.style.opacity = '0'; };
    const tick = () => {
      idle++;
      let px = mx + 14, py = my + 18;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], k = i === 0 ? 0.35 : 0.5;
        p.x += (px - p.x) * k; p.y += (py - p.y) * k;
        const nx = pts[i + 1] ?? p, ang = Math.atan2(p.y - nx.y, p.x - nx.x);
        letters[i].style.transform = `translate(${p.x}px, ${p.y}px) rotate(${ang}rad)`;
        px = p.x - gap[i] * Math.cos(ang); py = p.y - gap[i] * Math.sin(ang);
      }
      root.style.opacity = visible && idle < 240 ? '1' : '0';
      raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', pm, { passive: true }); document.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', pm); document.removeEventListener('pointerleave', leave); };
  }, [off]);
  if (off) return null;
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[80] opacity-0 transition-opacity duration-500">
      {/* head of the ribbon is the last letter so the word reads correctly as it trails behind */}
      {'GNANAMANI'.split('').reverse().map((c, i) => (
        <span key={i} className="absolute left-0 top-0 font-display text-[13px] font-extrabold text-gold-500 will-change-transform"
          style={{ textShadow: '0 0 6px color-mix(in oklab, var(--c-navy) 55%, transparent)' }}>{c}</span>))}
    </div>
  );
}

/** Specular highlight on .liquid-glass follows the pointer. */
function useGlassSheen() {
  useEffect(() => {
    if (reduced()) return;
    let raf = 0, ex: PointerEvent | null = null;
    const run = () => {
      raf = 0; if (!ex) return;
      const t = (ex.target as Element | null)?.closest?.('.liquid-glass') as HTMLElement | null;
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty('--lx', `${((ex.clientX - r.left) / r.width) * 100}%`);
      t.style.setProperty('--ly', `${((ex.clientY - r.top) / r.height) * 100}%`);
    };
    const pm = (e: PointerEvent) => { ex = e; if (!raf) raf = requestAnimationFrame(run); };
    addEventListener('pointermove', pm, { passive: true });
    return () => removeEventListener('pointermove', pm);
  }, []);
}

export default function GlobalFx() {
  const path = usePathname();
  useReveal(path);
  useGlassSheen();
  return (<><Flashlight /><FollowText path={path} /></>);
}
