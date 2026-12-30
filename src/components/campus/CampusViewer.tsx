'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CampusApi, CampusQuality, ImageryStatus, InteriorRef, NavInfo, PhotoInfo, SunInfo } from '@/campus/engine';
import { compass, formatIST, istParts, istToDate } from '@/campus/geo';
import type { Building, Department } from '@/lib/types';

type Props = { buildings: Building[]; departments: Pick<Department, 'slug' | 'name' | 'lab_count' | 'laboratories'>[] };
const VIEW_LABELS: [string, string][] = [['aerial', 'Aerial'], ['front', 'Main Block'], ['left', 'From NH 44'], ['right', 'East side'], ['rear', 'South side'], ['top', 'Top']];
// buildings named on the public map first; the rest are listed by position until the college confirms their names
const FIRST = ['main_building', 'gce_main', 'mt_hostel', 'canteen'];
const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const ESRI_KEY = process.env.NEXT_PUBLIC_ARCGIS_API_KEY || '';

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
function autoQuality(): CampusQuality {
  const q = new URLSearchParams(location.search).get('quality'); if (q === 'low' || q === 'high') return q;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || (n.deviceMemory && n.deviceMemory < 4) || (navigator.hardwareConcurrency || 8) <= 4 || /Mobi|Android/i.test(navigator.userAgent)) return 'low';
  return 'high';
}
const pad = (n: number) => String(n).padStart(2, '0');

export default function CampusViewer({ buildings, departments }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const api = useRef<CampusApi | null>(null);
  const [quality, setQuality] = useState<CampusQuality | null>(null);
  const [progress, setProgress] = useState<[number, string]>([0, 'Starting']);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [selected, setSelected] = useState<{ code: string; name: string; interiors: InteriorRef[] } | null>(null);
  const [tour, setTour] = useState<{ index: number; total: number; title: string; sub: string | null } | null>(null);
  const [mode, setMode] = useState('orbit');
  const [interior, setInterior] = useState<InteriorRef | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [sun, setSun] = useState<SunInfo | null>(null);
  const [sunOpen, setSunOpen] = useState(false);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [tilted, setTilted] = useState(true);
  const [imagery, setImagery] = useState<ImageryStatus | null>(null);
  const [nav, setNav] = useState<NavInfo | null>(null);
  const [photo, setPhoto] = useState<PhotoInfo | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [dests, setDests] = useState<{ id: string; name: string }[]>([]);
  const [navTo, setNavTo] = useState('');
  const [navFrom, setNavFrom] = useState('here');

  useEffect(() => { setQuality(webglOK() ? autoQuality() : null); if (!webglOK()) setStatus('failed'); }, []);
  // keep map labels out from under the toolbar (it wraps to several rows on phones)
  useEffect(() => {
    if (status !== 'ready' || !bar.current) return;
    const el = bar.current, ro = new ResizeObserver(() => api.current?.setLabelInsets({ top: el.offsetTop + el.offsetHeight + 6 }));
    ro.observe(el); return () => ro.disconnect();
  }, [status, interior]);

  useEffect(() => {
    if (!quality || !host.current) return;
    let disposed = false; let local: CampusApi | null = null;
    setStatus('loading'); setProgress([0, 'Starting']);
    (async () => {
      try {
        const { createCampus } = await import('@/campus/engine');
        local = await createCampus(host.current!, {
          quality,
          // window values are test hooks
          googleKey: GOOGLE_KEY || (window as unknown as { __GMAPS_TILES_KEY__?: string }).__GMAPS_TILES_KEY__ || undefined,
          esriKey: ESRI_KEY || (window as unknown as { __ARCGIS_KEY__?: string }).__ARCGIS_KEY__ || undefined,
          onProgress: (p, m) => setProgress([p, m]),
          onSelect: (code, info) => setSelected(code && info ? { code, ...info } : null),
          onTour: setTour, onMode: setMode, onInterior: setInterior,
          onSun: setSun, onHeading: setHeadingDeg, onImagery: setImagery, onNav: setNav, onPhoto: p => setPhoto(p.phase === 'off' ? null : p),
        });
        if (disposed) { local.dispose(); return; }
        api.current = local; setNames(local.names); setDests(local.destinations()); setSun(local.getSun()); setStatus('ready');
        (window as unknown as { __campus?: CampusApi }).__campus = local;   // used by e2e tests
      } catch (e) { console.error('3D campus failed to start', e); if (!disposed) setStatus('failed'); }
    })();
    return () => { disposed = true; local?.dispose(); api.current = null; };
  }, [quality]);

  const info = selected ? buildings.find(b => b.code === selected.code) : undefined;
  const hold = (k: 'f' | 'b' | 'l' | 'r') => ({
    onPointerDown: () => api.current?.walkKey(k, true), onPointerUp: () => api.current?.walkKey(k, false), onPointerLeave: () => api.current?.walkKey(k, false),
  });
  const chip = 'rounded-full px-3 py-1.5 text-xs font-semibold transition';
  const round = 'grid h-10 w-10 place-items-center rounded-full bg-white text-slate-800 shadow-md hover:bg-slate-100';

  // sun panel: IST date + time at the campus
  const sp = sun ? istParts(sun.date) : null;
  const setSunAt = useCallback((y: number, m: number, d: number, minutes: number) => api.current?.setSunTime(istToDate(y, m, d, minutes)), []);
  const sunLabel = sun ? `${formatIST(sun.date)} IST${sun.live ? ' · live' : ''}` : 'Sun';
  const sunText = !sun ? '' : sun.elevation > 0
    ? `Sun ${Math.round(sun.elevation)}° above the horizon, towards the ${compass(sun.azimuth)} (${Math.round(sun.azimuth)}°)`
    : sun.elevation > -6 ? 'Twilight: the sun has just set or is about to rise' : 'Night: the sun is below the horizon';
  const order = [...FIRST.filter(c => names[c]), ...Object.keys(names).filter(c => !FIRST.includes(c)).sort((a, b) => (names[a] || '').localeCompare(names[b] || ''))];
  const street = mode === 'walk' && !interior;

  if (status === 'failed') return (
    <div className="relative grid min-h-[60vh] place-items-center overflow-hidden rounded-2xl bg-navy-950 text-white">
      <img src="/media/hero-poster.jpg" alt="Aerial view of the campus model" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      <div className="relative max-w-md p-6 text-center">
        <p className="text-lg font-bold">The interactive 3D campus could not start on this device.</p>
        <p className="mt-2 text-sm text-slate-200">Watch the guided video tour instead. It shows an earlier version of the campus model.</p>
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
          <div ref={bar} className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-2" role="toolbar" aria-label="Camera views">
            {VIEW_LABELS.map(([v, l]) => <button key={v} onClick={() => api.current?.setView(v)} className={`${chip} bg-black/45 hover:bg-black/65`}>{l}</button>)}
            {street ? <button onClick={() => api.current?.exitStreet()} className={`${chip} bg-gold-500 text-navy-950`}>Exit street level</button>
              : <button onClick={() => api.current?.streetView()} className={`${chip} bg-black/45 hover:bg-black/65`} title="Drop to eye level at the centre of the view">Street level</button>}
            <button onClick={() => { setNavOpen(o => !o); setSunOpen(false); }} aria-expanded={navOpen} aria-controls="nav-panel" className={`${chip} bg-blue-600 hover:bg-blue-500`}>➤ Directions</button>
            <button onClick={() => { setSunOpen(o => !o); setNavOpen(false); }} aria-expanded={sunOpen} aria-controls="sun-panel" className={`${chip} ${sun?.live ? 'bg-black/45 hover:bg-black/65' : 'bg-gold-500 text-navy-950'}`} title="Sun position for a date and time">☀ {sunLabel}</button>
            {mode === 'tour' ? <button onClick={() => api.current?.stopTour()} className={`${chip} bg-red-600`}>Stop tour</button>
              : <button onClick={() => api.current?.startTour()} className={`${chip} bg-gold-500 text-navy-950`}>▶ Guided tour</button>}
            {quality === 'high' && <button data-testid="photo-mode" onClick={() => api.current?.photoMode(!photo)} className={`${chip} bg-black/45 hover:bg-black/65`} title="Path-trace this view (slow; hold the camera still)">{photo ? '✕ Exit photo mode' : '📷 Photo mode'}</button>}
            <button onClick={() => setQuality(q => (q === 'high' ? 'low' : 'high'))} className={`${chip} bg-black/45 hover:bg-black/65`} title="Switch rendering quality">Quality: {quality}</button>
          </div>

          {navOpen && (
            <div id="nav-panel" className="absolute left-3 top-14 z-10 w-[min(22rem,calc(100%-1.5rem))] rounded-2xl bg-white p-4 text-slate-800 shadow-xl" role="group" aria-label="Directions">
              <div className="flex items-center justify-between"><p className="text-sm font-bold">Where do you want to go?</p>
                <button onClick={() => setNavOpen(false)} aria-label="Close directions" className="rounded-full px-2 text-slate-500 hover:bg-slate-100">✕</button></div>
              <label className="mt-3 block text-xs font-semibold text-slate-600" htmlFor="nav-from">From</label>
              <select id="nav-from" value={navFrom} onChange={e => setNavFrom(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
                <option value="here">{mode === 'walk' ? 'Where I am standing' : 'Centre of the view'}</option>
                {dests.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <label className="mt-3 block text-xs font-semibold text-slate-600" htmlFor="nav-to">To</label>
              <select id="nav-to" value={navTo} onChange={e => setNavTo(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
                <option value="">Choose a destination…</option>
                {dests.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <div className="mt-4 flex gap-2">
                <button disabled={!navTo} onClick={() => { if (api.current?.navigate(navTo, navFrom)) setNavOpen(false); }} className="flex-1 rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold hover:bg-slate-200 disabled:opacity-40">Show route</button>
                <button disabled={!navTo} onClick={() => { if (api.current?.navigate(navTo, navFrom)) { api.current.navWalk(true); setNavOpen(false); } }} className="flex-1 rounded-full bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-40">Walk me there ▶</button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Follow the blue arrows to the gold beacon. Routes use the campus roads, which are approximate.</p>
            </div>)}

          {nav && (
            <div className="absolute left-1/2 top-14 z-10 w-[min(26rem,calc(100%-1.5rem))] -translate-x-1/2 rounded-2xl bg-blue-700/95 p-3 text-white shadow-xl" role="status" aria-live="polite" data-testid="nav-hud">
              {nav.arrived ? (
                <div className="text-center"><p className="text-2xl">🏁</p><p className="font-display text-lg font-bold">You have arrived!</p>
                  <p className="text-sm text-blue-100">{nav.to} · {Math.round(nav.total)} m in {Math.max(1, Math.round(nav.elapsed))} s</p></div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/15 text-2xl" aria-hidden>{!nav.turn || nav.turn.in > 60 ? '⬆' : nav.turn.dir === 'left' ? (nav.turn.sharp ? '↶' : '⬅') : (nav.turn.sharp ? '↷' : '➡')}</span>
                  <div className="min-w-0">
                    <p className="font-bold">{!nav.turn || nav.turn.in > 60 ? 'Go straight' : `Turn ${nav.turn.dir} in ${Math.round(nav.turn.in)} m`}</p>
                    <p className="truncate text-xs text-blue-100">To {nav.to} · {Math.round(nav.remaining)} m · {Math.max(1, Math.round(nav.eta / 60))} min walk</p>
                  </div>
                </div>)}
              <div className="mt-2 h-1.5 overflow-hidden rounded bg-white/20"><div className="h-full bg-amber-300 transition-all" style={{ width: `${Math.min(100, (1 - nav.remaining / Math.max(1, nav.total)) * 100)}%` }} /></div>
              <div className="mt-2 flex justify-end gap-2">
                {!nav.arrived && <button onClick={() => api.current?.navWalk(!nav.auto)} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-800">{nav.auto ? '❚❚ Pause' : '▶ Walk me there'}</button>}
                <button onClick={() => api.current?.clearNav()} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25">{nav.arrived ? 'Done' : 'End'}</button>
              </div>
            </div>)}

          {sunOpen && sun && sp && (
            <div id="sun-panel" className="absolute left-3 top-14 w-[min(22rem,calc(100%-1.5rem))] rounded-2xl bg-white p-4 text-slate-800 shadow-xl" role="group" aria-label="Sun and time of day">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold">Sun over the campus</p>
                <button onClick={() => setSunOpen(false)} aria-label="Close sun settings" className="rounded-full px-2 text-slate-500 hover:bg-slate-100">✕</button>
              </div>
              <p className="mt-1 text-xs text-slate-500">{sunText}. Shadows follow the real sun for this date and time at Pachal, Namakkal (IST).</p>
              <label className="mt-3 block text-xs font-semibold text-slate-600" htmlFor="sun-time">Time · {pad(Math.floor(sp.minutes / 60))}:{pad(sp.minutes % 60)}</label>
              <input id="sun-time" type="range" min={0} max={1435} step={5} value={sp.minutes} onChange={e => setSunAt(sp.y, sp.m, sp.d, Number(e.target.value))} className="mt-1 w-full accent-[var(--c-gold)]" />
              <div className="mt-3 flex items-center gap-2">
                <label className="sr-only" htmlFor="sun-date">Date</label>
                <input id="sun-date" type="date" value={`${sp.y}-${pad(sp.m)}-${pad(sp.d)}`} onChange={e => { const [y, m, d] = e.target.value.split('-').map(Number); if (y && m && d) setSunAt(y, m, d, sp.minutes); }} className="rounded-lg border border-slate-300 px-2 py-1 text-sm" />
                <button onClick={() => api.current?.setSunTime(null)} aria-pressed={sun.live} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${sun.live ? 'bg-navy-900 text-white' : 'bg-slate-100 hover:bg-slate-200'}`}>Now (live)</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[['Sunrise', 6 * 60 + 30], ['Morning', 9 * 60], ['Noon', 12 * 60 + 15], ['Afternoon', 15 * 60 + 30], ['Sunset', 17 * 60 + 55], ['Night', 20 * 60 + 30]].map(([l, m]) => (
                  <button key={l} onClick={() => setSunAt(sp.y, sp.m, sp.d, m as number)} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-200">{l}</button>))}
              </div>
            </div>)}

          <nav aria-label="Buildings" className="absolute bottom-10 left-3 hidden max-h-[45%] w-60 overflow-y-auto rounded-xl bg-black/50 p-2 text-sm backdrop-blur md:block">
            <p className="px-2 pb-1 text-[11px] uppercase tracking-wider text-slate-300">Buildings</p>
            {order.map(code => <button key={code} onClick={() => api.current?.focusBuilding(code)} className={`block w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/10 ${selected?.code === code ? 'bg-white/15 text-gold-400' : ''}`}>{names[code] ?? code}</button>)}
          </nav>

          {/* map controls, bottom right: compass (north up), 2D / 3D, zoom */}
          <div className="absolute bottom-10 right-3 flex flex-col items-center gap-2" aria-label="Map controls">
            <button onClick={() => api.current?.resetNorth()} className={round} aria-label={`Compass: view faces ${compass(headingDeg)}. Turn north up`} title="North up">
              <svg viewBox="0 0 40 40" className="h-8 w-8" style={{ transform: `rotate(${-headingDeg}deg)` }} aria-hidden>
                <polygon points="20,4 25,20 15,20" fill="#d93025" /><polygon points="20,36 25,20 15,20" fill="#9aa0a6" /><text x="20" y="13.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">N</text>
              </svg>
            </button>
            {!street && <button onClick={() => { const t = !tilted; setTilted(t); api.current?.setTilt(t); }} className={`${round} text-xs font-bold`} aria-label={tilted ? 'Switch to 2D top view' : 'Switch to 3D tilted view'}>{tilted ? '2D' : '3D'}</button>}
            {!street && <div className="flex flex-col overflow-hidden rounded-full bg-white shadow-md">
              <button onClick={() => api.current?.zoom(0.6)} className="grid h-10 w-10 place-items-center text-xl font-semibold text-slate-800 hover:bg-slate-100" aria-label="Zoom in">+</button>
              <button onClick={() => api.current?.zoom(1.6)} className="grid h-10 w-10 place-items-center border-t border-slate-200 text-xl font-semibold text-slate-800 hover:bg-slate-100" aria-label="Zoom out">−</button>
            </div>}
          </div>

          <p className="pointer-events-none absolute bottom-10 left-1/2 hidden -translate-x-1/2 rounded-lg bg-black/45 px-3 py-1.5 text-[11px] text-slate-100 lg:block">
            {street ? 'Drag to look around · click the ground to walk there · W A S D / arrow keys to move · Shift to run'
              : 'Drag to move · right-drag or Ctrl + drag to rotate and tilt · scroll to zoom · double-click to zoom in · click a building for details'}
          </p>

          {photo && (
            <div data-testid="photo-hud" className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 rounded-xl bg-black/60 px-5 py-3 text-center text-sm" aria-live="polite">
              <p className="text-[11px] uppercase tracking-widest text-gold-400">Photo mode · path tracing</p>
              <p>{photo.phase === 'building' ? 'Preparing the scene…' : photo.phase === 'error' ? `Not available on this device (${photo.message})` : `${photo.samples ?? 0} / ${photo.max ?? 0} samples${photo.phase === 'done' ? ' · done' : ''}`}</p>
              <p className="text-xs text-slate-300">Hold still. Moving the camera ends photo mode.</p>
            </div>)}

          {tour && (
            <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 rounded-xl bg-black/60 px-5 py-3 text-center" aria-live="polite">
              <p className="text-[11px] uppercase tracking-widest text-gold-400">Guided tour · {tour.index + 1}/{tour.total}</p>
              <p className="font-display text-lg font-bold">{tour.title}</p>{tour.sub && <p className="text-sm text-slate-200">{tour.sub}</p>}
            </div>)}

          {street && (
            <div className="absolute bottom-24 right-16 grid grid-cols-3 gap-1 md:hidden" aria-label="Walk controls">
              <span /><button aria-label="Forward" className="h-12 w-12 rounded-lg bg-black/50" {...hold('f')}>▲</button><span />
              <button aria-label="Left" className="h-12 w-12 rounded-lg bg-black/50" {...hold('l')}>◀</button><button aria-label="Back" className="h-12 w-12 rounded-lg bg-black/50" {...hold('b')}>▼</button><button aria-label="Right" className="h-12 w-12 rounded-lg bg-black/50" {...hold('r')}>▶</button>
            </div>)}

          {selected && mode !== 'tour' && (
            <aside className="absolute right-16 top-14 w-[min(22rem,calc(100%-5rem))] rounded-2xl bg-white p-5 text-slate-800 shadow-xl" aria-label={`${selected.name} information`} data-testid="building-card">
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
                  <div className="mt-2 flex flex-wrap gap-2">{selected.interiors.map(r => <button key={r.id} onClick={() => api.current?.enterInterior(r.id)} className="rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800">{r.name}</button>)}</div>
                </div>)}
              <p className="mt-4 text-[11px] text-slate-400">
                {FIRST.includes(selected.code) ? 'Name as shown on the public map. ' : 'Name and use of this building are pending confirmation by the college. '}
                Position follows the satellite map; shape and height are approximate until the college supplies a site plan.
              </p>
            </aside>)}

          <p className="absolute bottom-2 right-3 flex items-center gap-2 rounded bg-black/45 px-2 py-0.5 text-[10px] text-slate-200">
            {imagery?.status === 'ready' && imagery.provider === 'google' && <img src="https://maps.gstatic.com/mapfiles/api-3/images/google_white5.png" alt="Google" className="h-3.5 w-auto" />}
            {imagery?.status === 'ready' && <><span>{imagery.attribution}</span><span aria-hidden>·</span></>}
            <span>Surroundings: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">© OpenStreetMap contributors</a></span>
          </p>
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
