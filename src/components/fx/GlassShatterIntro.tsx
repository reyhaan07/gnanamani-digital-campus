'use client';
import { useEffect, useRef, useState } from 'react';
import { themeRGB, rgbStr } from '@/lib/themes';

type Shard = { pts: [number, number][]; cx: number; cy: number; bx: number; by: number; bw: number; bh: number; vx: number; vy: number; va: number; delay: number };

/**
 * Glass shatter intro (home page, once per browser session).
 * The splash is server-rendered (#intro) so it shows instantly; the canvas copy then cracks from an
 * impact point and blows apart into triangular shards that fly outward under gravity, revealing the page.
 * Purely visual: pointer-events are off throughout, so the page is usable underneath.
 */
export default function GlassShatterIntro({ title, subtitle }: { title: string; subtitle: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const d = document.documentElement;
    if (d.dataset.intro === 'skip') { setGone(true); return; }
    try { sessionStorage.setItem('gct-intro', '1'); } catch {}
    const cv = canvas.current!; const ctx = cv.getContext('2d')!;
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    let raf = 0, cancelled = false;

    const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
    const o = off.getContext('2d')!; o.scale(dpr, dpr);
    const DARK = themeRGB('--color-navy-800'), DEEP = themeRGB('--color-navy-950'), ACC = themeRGB('--c-gold'), LIGHT = themeRGB('--c-cream'), ONACC = themeRGB('--c-on-accent');
    const paintSplash = () => {
      const g = o.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.7);
      g.addColorStop(0, rgbStr(DARK)); g.addColorStop(0.7, rgbStr(DEEP));
      o.fillStyle = g; o.fillRect(0, 0, W, H);
      const s = Math.min(W, H) / 900;
      o.textAlign = 'center'; o.textBaseline = 'middle';
      o.fillStyle = rgbStr(ACC); const tile = 92 * s * 1.4;
      o.beginPath(); o.roundRect(W / 2 - tile / 2, H * 0.42 - tile - 28 * s, tile, tile, 18 * s); o.fill();
      o.fillStyle = rgbStr(ONACC); o.font = `600 ${tile * 0.62}px "IBM Plex Sans", sans-serif`; o.fillText('G', W / 2, H * 0.42 - tile / 2 - 26 * s);
      o.fillStyle = rgbStr(LIGHT); o.font = `600 ${Math.max(30, 74 * s * 1.3)}px "IBM Plex Sans", sans-serif`;
      o.fillText(title, W / 2, H * 0.42 + 40 * s);
      o.fillStyle = rgbStr(ACC); o.font = `500 ${Math.max(12, 17 * s * 1.3)}px "IBM Plex Sans", sans-serif`;
      o.fillText(subtitle.toUpperCase().split('').join(' '), W / 2, H * 0.42 + 110 * s);
    };

    // Shard mesh: concentric jittered rings around the impact point, split into triangles.
    const P: [number, number] = [W * 0.52, H * 0.44];
    const spokes = 15, radii = [0, 34, 90, 170, 290, 450, 680, 1000, 1500].map(r => r * Math.max(1, Math.hypot(W, H) / 1500));
    const angles = Array.from({ length: spokes }, (_, j) => (j / spokes) * Math.PI * 2);
    const ring = radii.map((r, k) => angles.map(a => {
      const ja = k ? a + (Math.random() - 0.5) * 0.32 : a, jr = k ? r * (0.85 + Math.random() * 0.3) : 0;
      return [P[0] + Math.cos(ja) * jr, P[1] + Math.sin(ja) * jr] as [number, number];
    }));
    const shards: Shard[] = [];
    const add = (pts: [number, number][]) => {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const cx = xs.reduce((a, b) => a + b) / pts.length, cy = ys.reduce((a, b) => a + b) / pts.length;
      const bx = Math.max(0, Math.min(...xs) - 2), by = Math.max(0, Math.min(...ys) - 2);
      const bw = Math.min(W, Math.max(...xs) + 2) - bx, bh = Math.min(H, Math.max(...ys) + 2) - by;
      if (bw <= 0 || bh <= 0) return;
      const dx = cx - P[0], dy = cy - P[1], dist = Math.hypot(dx, dy) || 1;
      const sp = (900 + Math.random() * 700) / (1 + dist / 700);
      shards.push({ pts, cx, cy, bx, by, bw, bh, vx: (dx / dist) * sp + (Math.random() - 0.5) * 120, vy: (dy / dist) * sp - 160 - Math.random() * 220,
        va: (Math.random() - 0.5) * 7, delay: dist * 0.22 });
    };
    for (let j = 0; j < spokes; j++) add([P, ring[1][j], ring[1][(j + 1) % spokes]]);
    for (let k = 1; k < radii.length - 1; k++) for (let j = 0; j < spokes; j++) {
      const a = ring[k][j], b = ring[k][(j + 1) % spokes], c = ring[k + 1][(j + 1) % spokes], e = ring[k + 1][j];
      if (Math.random() < 0.5) { add([a, b, c]); add([a, c, e]); } else { add([a, b, e]); add([b, c, e]); }
    }

    const crack = (k: number) => { // crack lines grow out from the impact point
      ctx.save(); ctx.scale(dpr, dpr); ctx.lineWidth = 1.2; ctx.strokeStyle = rgbStr(LIGHT, 0.75);
      ctx.shadowColor = rgbStr(ACC); ctx.shadowBlur = 6; ctx.beginPath();
      const reach = radii.length * k;
      for (let j = 0; j < spokes; j++) { ctx.moveTo(...P); for (let r = 1; r < Math.min(radii.length, reach); r++) ctx.lineTo(...ring[r][j]); }
      for (let r = 1; r < Math.min(radii.length - 2, reach - 1); r++) { ctx.moveTo(...ring[r][0]); for (let j = 1; j <= spokes; j++) ctx.lineTo(...ring[r][j % spokes]); }
      ctx.stroke(); ctx.restore();
    };

    const start = async () => {
      try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 700))]); } catch {}
      if (cancelled) return;
      paintSplash();
      ctx.drawImage(off, 0, 0);
      document.getElementById('intro')?.style.setProperty('visibility', 'hidden');
      const t0 = performance.now(), HOLD = 650, CRACK = 380, FLY = 1500;
      const frame = (now: number) => {
        const t = now - t0;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        if (t < HOLD + CRACK) {
          ctx.drawImage(off, 0, 0);
          if (t > HOLD) crack((t - HOLD) / CRACK);
          raf = requestAnimationFrame(frame); return;
        }
        const ft = t - HOLD - CRACK;
        let alive = 0;
        for (const s of shards) {
          const st = Math.max(0, ft - s.delay) / 1000;
          if (st > FLY / 1000) continue;
          alive++;
          const x = s.vx * st, y = s.vy * st + 0.5 * 2200 * st * st, a = s.va * st, sc = 1 + st * 0.35;
          const fade = Math.max(0, 1 - st / (FLY / 1000));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.translate(s.cx + x, s.cy + y); ctx.rotate(a); ctx.scale(sc, sc); ctx.translate(-s.cx, -s.cy);
          ctx.globalAlpha = fade;
          ctx.beginPath(); ctx.moveTo(...s.pts[0]); for (let i = 1; i < s.pts.length; i++) ctx.lineTo(...s.pts[i]); ctx.closePath();
          ctx.save(); ctx.clip();
          ctx.drawImage(off, s.bx * dpr, s.by * dpr, s.bw * dpr, s.bh * dpr, s.bx, s.by, s.bw, s.bh);
          ctx.restore();
          ctx.lineWidth = 1; ctx.strokeStyle = rgbStr(LIGHT, 0.55 * fade); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (alive) raf = requestAnimationFrame(frame); else setGone(true);
      };
      raf = requestAnimationFrame(frame);
    };
    start();
    return () => { cancelled = true; cancelAnimationFrame(raf); };
  }, [title, subtitle]);

  if (gone) return null;
  return (<>
    <div id="intro" aria-hidden>
      <div className="text-center">
        <span className="mx-auto grid h-24 w-24 place-items-center rounded-2xl bg-gold-500 font-display text-5xl font-extrabold">G</span>
        <p className="mt-6 font-display text-4xl font-extrabold tracking-wide text-cream-50 sm:text-6xl">{title}</p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.35em] text-gold-500 sm:text-sm">{subtitle}</p>
      </div>
    </div>
    <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[101] h-full w-full" />
  </>);
}
