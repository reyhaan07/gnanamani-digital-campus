// @ts-nocheck
/**
 * Surroundings of the campus, built from OpenStreetMap data (© OpenStreetMap contributors, ODbL 1.0) plus
 * clearly procedural filler (field patchwork, village houses inside mapped villages / residential areas).
 * Everything is in the scene frame of geo.js (metres, x east, z south).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const FAR = 6000;   // half-size of the ground plane / far texture, metres

/** a repeating canvas pattern drawn once (far cheaper than thousands of individual draws) */
export function tilePattern(g, n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return g.createPattern(c, 'repeat'); }

export function pointInPoly(x, z, p) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
export function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [x1, z1] = pts[i - 1], [x2, z2] = pts[i], dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2));
    best = Math.min(best, Math.hypot(x - x1 - dx * t, z - z1 - dz * t));
  }
  return best;
}

/** flat ribbon along a polyline (mitred joins), facing up; uv.x across 0..1, uv.y = metres / vScale */
export function ribbon(pts, width, y = 0.05, vScale = 14) {
  const n = pts.length; if (n < 2) return null;
  const pos = [], uv = [], nor = [], idx = [];
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i]; let nx = 0, nz = 0;
    if (i > 0) { const dx = x - pts[i - 1][0], dz = z - pts[i - 1][1], l = Math.hypot(dx, dz) || 1; nx += -dz / l; nz += dx / l; acc += l; }
    if (i < n - 1) { const dx = pts[i + 1][0] - x, dz = pts[i + 1][1] - z, l = Math.hypot(dx, dz) || 1; nx += -dz / l; nz += dx / l; }
    const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
    let s = 1;
    if (i > 0 && i < n - 1) { const dx = pts[i + 1][0] - x, dz = pts[i + 1][1] - z, l = Math.hypot(dx, dz) || 1; s = 1 / Math.max(0.4, nx * (-dz / l) + nz * (dx / l)); }
    const hw = width / 2 * s;
    pos.push(x + nx * hw, y, z + nz * hw, x - nx * hw, y, z - nz * hw);
    nor.push(0, 1, 0, 0, 1, 0);
    uv.push(0, acc / vScale, 1, acc / vScale);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); return g;
}

export const ROAD_W = { trunk: 8.5, trunk_link: 6, primary: 9, secondary: 7.5, secondary_link: 5.5, tertiary: 6.5, tertiary_link: 5,
  unclassified: 5, residential: 4.5, service: 3.5, track: 3, footway: 0 };

/** clip a polyline to a square |x|,|z| < r (drops points outside, keeps runs) */
function clipRuns(pts, r) {
  const runs = []; let cur = [];
  for (const p of pts) { if (Math.abs(p[0]) < r && Math.abs(p[1]) < r) cur.push(p); else { if (cur.length > 1) runs.push(cur); cur = []; } }
  if (cur.length > 1) runs.push(cur); return runs;
}

/** road ribbons, merged: { marked (NH 44 carriageways), plain } geometries */
export function roadGeometries(roads) {
  const marked = [], plain = [];
  for (const r of roads) {
    const w = ROAD_W[r.k]; if (!w) continue;
    for (const run of clipRuns(r.p, FAR - 50)) {
      const y = r.k === 'trunk' ? 0.075 : r.k.startsWith('trunk') || r.k.startsWith('secondary') ? 0.065 : 0.055;
      const g = ribbon(run, w, y); if (g) (r.k === 'trunk' ? marked : plain).push(g);
    }
  }
  return { marked: marked.length ? mergeGeometries(marked) : null, plain: plain.length ? mergeGeometries(plain) : null };
}

/** extruded OSM building footprints: { roofs, walls } geometries (ExtrudeGeometry's cap / side groups, merged separately) */
export function osmBuildingGeometry(buildings) {
  const roofs = [], walls = [];
  const slice = (g, gr) => { const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; out.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize)); }
    return out; };
  for (const b of buildings) {
    const pts = b.p.slice(0, -1); if (pts.length < 3) continue;
    const h = b.lv ? b.lv * 3.3 + 0.6 : ({ school: 7.5, university: 11, college: 11, hospital: 8, apartments: 10, yes: 6 }[b.b] ?? 6);
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    for (const gr of g.groups) (gr.materialIndex === 0 ? roofs : walls).push(slice(g, gr));
    g.dispose();
  }
  return { roofs: roofs.length ? mergeGeometries(roofs) : null, walls: walls.length ? mergeGeometries(walls) : null };
}

/**
 * Deterministic field patchwork for the far ground, with known land use near the campus (from the map) overriding it.
 * Returns cells {x0,z0,x1,z1,type}; type: dry | fallow | crop | grove | scrub | plots
 */
export function fieldCells(rnd, known) {
  const cells = [], S = 110;
  for (let gx = -FAR; gx < FAR; gx += S) for (let gz = -FAR; gz < FAR; gz += S) {
    // split each 110 m block into 1–3 strips, like the narrow holdings around Rasipuram
    const n = 1 + ((rnd() * 3) | 0), vert = rnd() < 0.5;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      const c = vert ? { x0: gx + a * S, x1: gx + b * S, z0: gz, z1: gz + S } : { x0: gx, x1: gx + S, z0: gz + a * S, z1: gz + b * S };
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
      const k = known(cx, cz);
      const v = rnd();
      c.type = k || (v < 0.34 ? 'dry' : v < 0.52 ? 'fallow' : v < 0.66 ? 'crop' : v < 0.86 ? 'grove' : 'scrub');
      cells.push(c);
    }
  }
  return cells;
}

const FIELD_COL = { dry: ['#b7a27c', '#ad9874', '#c1ad86'], fallow: ['#9c8c66', '#a59470', '#93855f'], crop: ['#7f8f4c', '#899a52', '#6f8243'],
  grove: ['#5d6d3c', '#56673a'], scrub: ['#8f8a5e', '#857f55', '#98916a'], plots: ['#bba98a', '#b3a283'] };

/** paint the 12 km ground texture */
export function paintFar(g, size, data, cells, rnd) {
  const k = size / (2 * FAR), P = (x, z) => [(x + FAR) * k, (z + FAR) * k];
  g.fillStyle = '#a39370'; g.fillRect(0, 0, size, size);
  const grove = tilePattern(g, 3, (t) => { t.fillStyle = 'rgba(38,58,28,0.6)'; t.fillRect(0, 0, 2, 2); });
  for (const c of cells) {
    const cols = FIELD_COL[c.type]; g.fillStyle = cols[(rnd() * cols.length) | 0];
    const [x0, z0] = P(c.x0, c.z0), [x1, z1] = P(c.x1, c.z1); g.fillRect(x0, z0, x1 - x0 + 0.6, z1 - z0 + 0.6);
    if (c.type === 'grove') { g.fillStyle = grove; g.fillRect(x0, z0, x1 - x0, z1 - z0); }
    else if (c.type === 'scrub' && rnd() < 0.7) { g.fillStyle = 'rgba(52,70,34,0.45)'; g.fillRect(x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 1.5, 1.5); }
  }
  g.strokeStyle = 'rgba(90,75,50,0.35)'; g.lineWidth = 0.6; g.beginPath();
  for (let i = 0; i < cells.length; i += 2) { const c = cells[i]; const [x0, z0] = P(c.x0, c.z0), [x1, z1] = P(c.x1, c.z1); g.rect(x0, z0, x1 - x0, z1 - z0); }
  g.stroke();
  // scattered trees across the countryside (one pre-drawn speckle tile, repeated)
  g.fillStyle = tilePattern(g, 256, (t, n) => { for (let i = 0; i < 420; i++) { t.fillStyle = `rgba(${38 + rnd() * 20 | 0},${58 + rnd() * 25 | 0},${26 + rnd() * 12 | 0},${0.5 + rnd() * 0.4})`; const s = 1 + rnd() * 2; t.fillRect(rnd() * n, rnd() * n, s, s); } });
  g.fillRect(0, 0, size, size);
  // mapped land use
  const poly = (p, fill) => { g.beginPath(); p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); g.fillStyle = fill; g.fill(); };
  const AC = { residential: '#a8a191', industrial: '#a29d95', college: '#a9a48a', school: '#aaa48c', education: '#a9a48a', hospital: '#aba796',
    bus_station: '#9e9d98', greenfield: '#8f9a5e', playground: '#8f9a5e', pitch: '#7d9a4f', grassland: '#8f9a5e' };
  for (const a of data.areas) poly(a.p, AC[a.k] || '#a39a80');
  for (const a of data.areas) if (a.k === 'residential') { // rooftops speckle
    const xs = a.p.map(p => p[0]), zs = a.p.map(p => p[1]), mx = Math.min(...xs), wx = Math.max(...xs) - mx, mz = Math.min(...zs), wz = Math.max(...zs) - mz;
    for (let i = 0; i < 700; i++) { const x = mx + rnd() * wx, z = mz + rnd() * wz;
      if (!pointInPoly(x, z, a.p)) continue; const [u, v] = P(x, z); g.fillStyle = ['#d9d2c4', '#c9b9a0', '#b8735a', '#e4e0d6'][(rnd() * 4) | 0]; g.fillRect(u, v, 1.4, 1.4); } }
  // roads and railway as lines (the 3D ribbons cover the near ones)
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of data.roads) { const w = ROAD_W[r.k]; if (!w) continue; g.strokeStyle = r.k === 'trunk' ? '#5b5b5d' : '#6e6a64'; g.lineWidth = Math.max(0.9, w * k);
    g.beginPath(); r.p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.stroke(); }
  for (const r of data.rail) { g.strokeStyle = '#6b6158'; g.lineWidth = 1.6; g.beginPath(); r.p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.stroke(); }
}

/**
 * Village houses: procedural, placed only where OpenStreetMap maps a village/hamlet or a residential area.
 * Returns [x, z, w, d, h, rot, colourIndex, tiled(0/1)]
 */
export function villageHouses(data, rnd, keepOut, max) {
  const out = [], roads = data.roads.filter(r => ROAD_W[r.k] && r.k !== 'trunk');
  const nearRoad = (x, z, lim) => { for (const r of roads) { if (distToPolyline(x, z, r.p) < lim) return true; } return false; };
  const add = (x, z) => {
    if (keepOut(x, z) || out.length >= max) return;
    const w = 6 + rnd() * 7, d = 6 + rnd() * 5, h = rnd() < 0.7 ? 3.4 + rnd() * 0.8 : 6.6 + rnd() * 1.2;
    out.push([x, z, w, d, h, (rnd() - 0.5) * 0.5 + (rnd() < 0.5 ? 0 : Math.PI / 2), (rnd() * 6) | 0, rnd() < 0.3 ? 1 : 0]);
  };
  const villages = data.pois.filter(p => p.kind === 'village' || p.kind === 'hamlet' || p.kind === 'town');
  for (const v of villages) {
    const R0 = v.kind === 'hamlet' ? 110 : 190;
    for (let i = 0; i < (v.kind === 'hamlet' ? 70 : 150); i++) {
      const a = rnd() * Math.PI * 2, r = R0 * Math.sqrt(rnd()), x = v.p[0] + Math.cos(a) * r, z = v.p[1] + Math.sin(a) * r;
      if (Math.abs(x) > FAR - 100 || Math.abs(z) > FAR - 100) continue;
      add(x, z);
    }
  }
  for (const a of data.areas.filter(a => a.k === 'residential')) {
    const xs = a.p.map(p => p[0]), zs = a.p.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const n = Math.min(260, ((x1 - x0) * (z1 - z0)) / 900);
    for (let i = 0, tries = 0; i < n && tries < n * 4; tries++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!pointInPoly(x, z, a.p)) continue; if (!nearRoad(x, z, 70) && rnd() < 0.6) continue; add(x, z); i++; }
  }
  return out;
}

/** map labels from OSM names (villages, towns, landmarks) */
export function contextLabels(data) {
  const L = [];
  for (const p of data.pois) {
    if (!p.name) continue;
    const kind = p.kind === 'village' || p.kind === 'town' ? 'village' : p.kind === 'hamlet' ? 'hamlet' : 'poi';
    if (kind === 'poi' && !['place_of_worship', 'school', 'college', 'fuel', 'hotel', 'cafe', 'post_office'].includes(p.kind) && !/College|School|Temple|Kovil|Thirukovil|factory|Hospital/i.test(p.name)) continue;
    L.push({ text: p.name.replace('Thirukovil', 'Thirukovil'), p: [p.p[0], kind === 'poi' ? 12 : 30, p.p[1]], kind });
  }
  for (const b of data.buildings) if (b.n) { const xs = b.p.map(q => q[0]), zs = b.p.map(q => q[1]); L.push({ text: b.n, p: [(Math.min(...xs) + Math.max(...xs)) / 2, 16, (Math.min(...zs) + Math.max(...zs)) / 2], kind: 'poi' }); }
  for (const a of data.areas) if (a.n && !/^[\u0B80-\u0BFF]/.test(a.n)) { const xs = a.p.map(q => q[0]), zs = a.p.map(q => q[1]); L.push({ text: a.n.replace(/\b\w/g, c => c.toUpperCase()), p: [(Math.min(...xs) + Math.max(...xs)) / 2, 14, (Math.min(...zs) + Math.max(...zs)) / 2], kind: a.k === 'residential' ? 'hamlet' : 'poi' }); }
  return L;
}
