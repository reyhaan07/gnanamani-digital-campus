'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CampusApi, CampusQuality, InteriorRef } from '@/campus/engine';
import type { Building, Department } from '@/lib/types';

type Props = { buildings: Building[]; departments: Pick<Department, 'slug' | 'name' | 'lab_count' | 'laboratories'>[] };
const VIEW_LABELS: [string, string][] = [['aerial', 'Aerial'], ['front', 'Front'], ['rear', 'Rear'], ['left', 'Left side'], ['right', 'Right side'], ['top', 'Top'], ['ground', 'Walk (ground)']];
const LIST = ['main_building', 'eee_block', 'mech_block', 'civil_block', 'ece_block', 'pg_block', 'central_library', 'gce_main', 'frontage_block', 'boys_hostel', 'girls_hostel'];

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
function autoQuality(): CampusQuality {
  const q = new URLSearchParams(location.search).get('quality'); if (q === 'low' || q === 'high') return q;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || (n.deviceMemory && n.deviceMemory < 4) || (navigator.hardwareConcurrency || 8) <= 4 || /Mobi|Android/i.test(navigator.userAgent)) return 'low';
  return 'high';
}

export default function CampusViewer({ buildings, departments }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<CampusApi | null>(null);
  const [quality, setQuality] = useState<CampusQuality | null>(null);
  const [progress, setProgress] = useState<[number, string]>([0, 'Starting']);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [selected, setSelected] = useState<{ code: string; name: string; interiors: InteriorRef[] } | null>(null);
  const [tour, setTour] = useState<{ index: number; total: number; title: string; sub: string | null } | null>(null);
  const [mode, setMode] = useState('orbit');
  const [interior, setInterior] = useState<InteriorRef | null>(null);
  const [evening, setEvening] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => { setQuality(webglOK() ? autoQuality() : null); if (!webglOK()) setStatus('failed'); }, []);

  useEffect(() => {
    if (!quality || !host.current) return;
    let disposed = false; let local: CampusApi | null = null;
    setStatus('loading'); setProgress([0, 'Starting']);
    (async () => {
      try {
        const { createCampus } = await import('@/campus/engine');
        local = await createCampus(host.current!, {
          quality,
          onProgress: (p, m) => setProgress([p, m]),
          onSelect: (code, info) => setSelected(code && info ? { code, ...info } : null),
          onTour: setTour, onMode: setMode, onInterior: setInterior,
        });
        if (disposed) { local.dispose(); return; }
        api.current = local; setNames(local.names); setStatus('ready');
        (window as unknown as { __campus?: CampusApi }).__campus = local;   // used by e2e tests
      } catch (e) { console.error('3D campus failed to start', e); if (!disposed) setStatus('failed'); }
    })();
    return () => { disposed = true; local?.dispose(); api.current = null; };
  }, [quality]);

  const toggleEvening = useCallback(() => { setEvening(v => { api.current?.setEvening(!v); return !v; }); }, []);
  const info = selected ? buildings.find(b => b.code === selected.code) : undefined;
  const hold = (k: 'f' | 'b' | 'l' | 'r') => ({
    onPointerDown: () => api.current?.walkKey(k, true), onPointerUp: () => api.current?.walkKey(k, false), onPointerLeave: () => api.current?.walkKey(k, false),
  });
  const chip = 'rounded-full px-3 py-1.5 text-xs font-semibold transition';

  if (status === 'failed') return (
    <div className="relative grid min-h-[60vh] place-items-center overflow-hidden rounded-2xl bg-navy-950 text-white">
      <img src="/media/hero-poster.jpg" alt="Aerial view of the campus model" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      <div className="relative max-w-md p-6 text-center">
        <p className="text-lg font-bold">The interactive 3D campus could not start on this device.</p>
        <p className="mt-2 text-sm text-slate-200">Watch the guided video tour instead. It shows the same campus model.</p>
        <a href="#video" className="mt-4 inline-block rounded-full bg-gold-500 px-5 py-2 text-sm font-semibold text-navy-950">Watch the video tour</a>
      </div>
    </div>);

  return (
    <div className="relative h-[78vh] min-h-[520px] overflow-hidden rounded-2xl bg-navy-950 text-white" data-testid="campus-viewer" data-status={status} data-mode={mode}>
      <div ref={host} className="absolute inset-0" />

      {status === 'loading' && (
        <div className="absolute inset-0 grid place-items-center" role="status" aria-live="polite">
          <img src="/media/photos/main-block-aerial.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px]" />
          <div className="relative w-72 text-center">
            <p className="font-display font-bold">Building the 3D campus…</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded bg-white/15"><div className="h-full bg-gold-500 transition-all" style={{ width: `${Math.round(progress[0] * 100)}%` }} /></div>
            <p className="mt-2 text-xs text-slate-300">{progress[1]}</p>
            <a href="#video" className="mt-4 inline-block text-xs text-gold-400 underline">Prefer the video tour?</a>
          </div>
        </div>)}

      {status === 'ready' && !interior && (
        <>
          <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-2" role="toolbar" aria-label="Camera views">
            {VIEW_LABELS.map(([v, l]) => <button key={v} onClick={() => api.current?.setView(v)} className={`${chip} bg-black/45 hover:bg-black/65`}>{l}</button>)}
            <button onClick={toggleEvening} aria-pressed={evening} className={`${chip} ${evening ? 'bg-gold-500 text-navy-950' : 'bg-black/45 hover:bg-black/65'}`}>{evening ? 'Evening' : 'Daylight'}</button>
            {mode === 'tour' ? <button onClick={() => api.current?.stopTour()} className={`${chip} bg-red-600`}>Stop tour</button>
              : <button onClick={() => api.current?.startTour()} className={`${chip} bg-gold-500 text-navy-950`}>▶ Guided tour</button>}
            <button onClick={() => setQuality(q => (q === 'high' ? 'low' : 'high'))} className={`${chip} bg-black/45 hover:bg-black/65`} title="Switch rendering quality">Quality: {quality}</button>
          </div>

          <nav aria-label="Buildings" className="absolute bottom-3 left-3 hidden max-h-[50%] w-56 overflow-y-auto rounded-xl bg-black/50 p-2 text-sm backdrop-blur md:block">
            <p className="px-2 pb-1 text-[11px] uppercase tracking-wider text-slate-300">Buildings</p>
            {LIST.map(code => <button key={code} onClick={() => api.current?.focusBuilding(code)} className={`block w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/10 ${selected?.code === code ? 'bg-white/15 text-gold-400' : ''}`}>{names[code] ?? code}</button>)}
          </nav>

          {tour && (
            <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-black/60 px-5 py-3 text-center" aria-live="polite">
              <p className="text-[11px] uppercase tracking-widest text-gold-400">Guided tour · {tour.index + 1}/{tour.total}</p>
              <p className="font-display text-lg font-bold">{tour.title}</p>{tour.sub && <p className="text-sm text-slate-200">{tour.sub}</p>}
            </div>)}

          {mode === 'walk' && (
            <>
              <p className="absolute bottom-3 right-3 hidden rounded-lg bg-black/50 px-3 py-2 text-xs md:block">Walk: W A S D / arrow keys · drag to look · Shift to run</p>
              <div className="absolute bottom-4 right-4 grid grid-cols-3 gap-1 md:hidden" aria-label="Walk controls">
                <span /><button aria-label="Forward" className="h-12 w-12 rounded-lg bg-black/50" {...hold('f')}>▲</button><span />
                <button aria-label="Left" className="h-12 w-12 rounded-lg bg-black/50" {...hold('l')}>◀</button><button aria-label="Back" className="h-12 w-12 rounded-lg bg-black/50" {...hold('b')}>▼</button><button aria-label="Right" className="h-12 w-12 rounded-lg bg-black/50" {...hold('r')}>▶</button>
              </div>
            </>)}

          {selected && mode !== 'tour' && (
            <aside className="absolute right-3 top-14 w-[min(22rem,calc(100%-1.5rem))] rounded-2xl bg-white p-5 text-slate-800 shadow-xl" aria-label={`${selected.name} information`} data-testid="building-card">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold">{info?.name ?? selected.name}</h3>
                <button onClick={() => api.current?.select(null)} aria-label="Close" className="rounded-full px-2 text-slate-500 hover:bg-slate-100">✕</button>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Floors</dt><dd>{info?.floors != null ? `${info.floors}${info.floors_verified ? '' : ' (model; to be verified)'}` : 'Pending verification'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Departments</dt><dd className="text-right">{info?.departments.length ? info.departments.map(d => `${d.name}${d.verified ? '' : ' (unverified)'}`).join(', ') : 'Pending verification'}</dd></div>
                {info?.departments.map(d => { const dep = departments.find(x => x.slug === d.slug); return dep ? <div key={d.slug} className="flex justify-between gap-3"><dt className="text-slate-500">Laboratories</dt><dd className="text-right">{dep.lab_count} ({dep.laboratories.slice(0, 3).map(l => l.name).join(', ')}…)</dd></div> : null; })}
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Facilities</dt><dd className="text-right">{info?.facilities.length ? info.facilities.map(f => f.name).join(', ') : 'Pending verification'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Classrooms</dt><dd>Pending verification</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Accessibility</dt><dd>{info?.accessibility ?? 'Pending verification'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Photographs</dt><dd>Pending verification</dd></div>
              </dl>
              {selected.interiors.length > 0 && (
                <div className="mt-4"><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Step inside (illustrative)</p>
                  <div className="mt-2 flex flex-wrap gap-2">{selected.interiors.map(r => <button key={r.id} onClick={() => api.current?.enterInterior(r.id)} className="rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800">{r.name}</button>)}</div></div>)}
              <p className="mt-4 text-[11px] text-slate-400">Model position and size are approximate until the college supplies a site survey.</p>
            </aside>)}
        </>)}

      {status === 'ready' && interior && (
        <>
          <div className="absolute left-3 top-3 rounded-xl bg-black/55 px-4 py-2 text-sm"><span className="font-bold">{interior.name}</span><span className="ml-2 rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-navy-950">ILLUSTRATIVE – NOT THE ACTUAL ROOM</span></div>
          <button onClick={() => api.current?.exitInterior()} className="absolute right-3 top-3 rounded-full bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950">Exit to campus</button>
          {mode === 'walk' && <p className="absolute bottom-3 left-3 rounded-lg bg-black/50 px-3 py-2 text-xs">Look around: drag · Move: W A S D</p>}
        </>)}
    </div>
  );
}
