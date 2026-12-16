'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** Photo trail: moving across the panel leaves a trail of campus images that pop in, tilt and fall away. Works with touch. */
export default function PhotoTrail({ images, children, className = '' }: { images: string[]; children?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    images.forEach(s => { const i = new Image(); i.src = s; });
    let n = 0, lx = -999, ly = -999, live = 0;
    const spawn = (x: number, y: number) => {
      if (live > 14) return;
      const img = document.createElement('img');
      img.src = images[n++ % images.length]; img.alt = ''; img.className = 'trail-img'; img.decoding = 'async';
      img.style.left = `${x}px`; img.style.top = `${y}px`; img.style.setProperty('--r', `${(Math.random() - 0.5) * 16}deg`);
      host.appendChild(img); live++;
      img.addEventListener('animationend', () => { img.remove(); live--; });
    };
    const pm = (e: PointerEvent) => {
      const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const gap = r.width < 640 ? 70 : 95;
      if (Math.hypot(x - lx, y - ly) > gap) { spawn(x, y); lx = x; ly = y; }
    };
    host.addEventListener('pointermove', pm); host.addEventListener('pointerdown', pm);
    return () => { host.removeEventListener('pointermove', pm); host.removeEventListener('pointerdown', pm); };
  }, [images]);
  return <div ref={ref} className={`relative overflow-hidden ${className}`} style={{ touchAction: 'pan-y' }}>{children}</div>;
}
