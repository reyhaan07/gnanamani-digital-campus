// @ts-nocheck
// Campus assets built in code: college buses, parked cars/SUVs/two-wheelers/bicycles, road furniture
// (streetlights, zebra crossings, parking bays, sidewalks), walking students, and a loader for a
// photogrammetry / Gaussian-splat reconstruction once drone photos exist.
// Placements come from public/campus/placements.json (admin-editable). Until the college marks the real
// bus bay and parking, they default to the frontage parking seen in imagery and are flagged "pending".
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ribbon } from './context.js';

const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r, h, x, y, z, rx = 0, rz = 0, seg = 14) => { const g = new THREE.CylinderGeometry(r, r, h, seg); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
const merge = gs => mergeGeometries(gs.map(g => (g.index ? g.toNonIndexed() : g)), false);

// ---------- textures ----------
function busLivery(name, logo) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f2b705'; g.fillRect(0, 0, 2048, 512);   // yellow, as in the earlier model; livery pending the college's photos
  g.fillStyle = '#1d3f8f'; g.fillRect(0, 330, 2048, 46); g.fillStyle = '#1b1b1b'; g.fillRect(0, 380, 2048, 14);
  g.fillStyle = '#1d3f8f'; g.font = 'bold 92px "IBM Plex Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const x0 = logo ? 1110 : 1024; g.fillText(name, x0, 250, logo ? 1600 : 1900);
  if (logo) g.drawImage(logo, 80, 190, 170, 170);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function loadImage(url) { return new Promise(res => { if (!url) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = url; }); }

// ---------- models (metres; +x forward) ----------
// Indian 12 m-class college bus: ~11.0 × 2.55 × 3.25 m, door at front-left, glass band, two axles.
function busGeometry() {
  const L = 11, W = 2.55;
  const body = [box(L, 1.55, W, 0, 1.35, 0)];                        // lower body (livery)
  const glass = [box(L - 1.4, 1.0, W + 0.02, -0.5, 2.5, 0), box(0.06, 1.15, W - 0.3, L / 2 + 0.01, 2.45, 0)];
  const roof = [box(L, 0.28, W, 0, 3.14, 0), box(1.4, 1.0, W, L / 2 - 0.7, 2.5, 0).translate(0, 0, 0)];
  const dark = [box(L + 0.06, 0.32, W + 0.04, 0, 0.6, 0)];           // bumpers/skirt
  const tyres = [], lamps = [];
  for (const ax of [L / 2 - 2.2, -L / 2 + 2.9]) for (const s of [-1, 1]) tyres.push(cyl(0.52, 0.32, ax, 0.52, s * (W / 2 - 0.12), Math.PI / 2));
  for (const s of [-1, 1]) { lamps.push(box(0.05, 0.22, 0.36, L / 2 + 0.03, 0.95, s * 0.85)); dark.push(box(0.08, 0.35, 0.05, L / 2 - 0.2, 2.6, s * (W / 2 + 0.35)), box(0.4, 0.03, 0.03, L / 2 - 0.05, 2.75, s * (W / 2 + 0.17))); }  // mirrors on arms
  return { body: merge(body), glass: merge(glass), roof: merge(roof), dark: merge(dark), tyre: merge(tyres), lamp: merge(lamps) };
}
function carGeometry(suv) {
  const L = suv ? 4.6 : 4.0, W = suv ? 1.85 : 1.7, H = suv ? 1.75 : 1.5;
  const body = [box(L, H * 0.45, W, 0, 0.35 + H * 0.22, 0)], glass = [box(L * (suv ? 0.62 : 0.52), H * 0.38, W * 0.92, suv ? -0.2 : -0.15, 0.35 + H * 0.64, 0)];
  const tyres = []; for (const ax of [L * 0.33, -L * 0.33]) for (const s of [-1, 1]) tyres.push(cyl(0.31, 0.2, ax, 0.31, s * (W / 2 - 0.08), Math.PI / 2));
  const lamps = [box(0.04, 0.1, 0.3, L / 2, 0.62, 0.55), box(0.04, 0.1, 0.3, L / 2, 0.62, -0.55)];
  return { body: merge(body), glass: merge(glass), tyre: merge(tyres), lamp: merge(lamps) };
}
function twoWheelerGeometry(kind) {   // 'bike' motorcycle, 'scooter', 'cycle'
  const g = [], t = [];
  if (kind === 'cycle') { t.push(cyl(0.34, 0.04, 0.52, 0.34, 0, Math.PI / 2, 0, 18), cyl(0.34, 0.04, -0.52, 0.34, 0, Math.PI / 2, 0, 18)); g.push(box(1.0, 0.04, 0.04, 0, 0.62, 0), box(0.04, 0.5, 0.04, -0.15, 0.6, 0), box(0.04, 0.05, 0.5, 0.5, 0.98, 0), box(0.22, 0.05, 0.1, -0.18, 0.88, 0)); }
  else { const r = kind === 'scooter' ? 0.24 : 0.31; t.push(cyl(r, 0.12, 0.65, r, 0, Math.PI / 2), cyl(r, 0.12, -0.62, r, 0, Math.PI / 2));
    g.push(box(1.1, 0.35, 0.3, 0, kind === 'scooter' ? 0.42 : 0.6, 0), box(0.6, 0.12, 0.3, -0.25, kind === 'scooter' ? 0.72 : 0.86, 0), box(0.06, 0.06, 0.7, 0.55, 1.05, 0), box(0.06, 0.55, 0.06, 0.6, 0.8, 0)); }
  return { body: merge(g), tyre: merge(t) };
}
// student: one geometry whose vertices carry a limb id (0 torso/head, ±1 legs, ±2 arms) for a shader walk cycle
function studentGeometry() {
  const parts = [[box(0.36, 0.55, 0.22, 0, 1.2, 0), 0], [new THREE.SphereGeometry(0.115, 10, 8).translate(0, 1.62, 0), 0], [box(0.13, 0.82, 0.14, 0, 0.45, 0.09), 1], [box(0.13, 0.82, 0.14, 0, 0.45, -0.09), -1], [box(0.09, 0.58, 0.09, 0, 1.16, 0.23), 2], [box(0.09, 0.58, 0.09, 0, 1.16, -0.23), -2], [box(0.32, 0.36, 0.12, -0.17, 1.22, 0), 0]];
  const gs = parts.map(([g, id]) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('limb', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(id), 1)); return g; });
  return mergeGeometries(gs, false);
}

// ---------- instancing helper ----------
function instanced(scene, geo, mat, mats, name) {
  const m = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = true; m.receiveShadow = true; m.name = name; m.userData.noMerge = true; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); scene.add(m); return m;
}
const place = (x, z, yawDeg, y = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(yawDeg)), new THREE.Vector3(1, 1, 1));

// ---------- default placements (pending verification) ----------
export const DEFAULT_PLACEMENTS = {
  status: 'pending verification: bus bay and parking not yet marked by the college',
  busName: 'GNANAMANI COLLEGE OF TECHNOLOGY',
  logo: null,
  buses: [0, 1].flatMap(r => [0, 1, 2, 3, 4, 5].map(c => [-104 + r * 15, -184 + c * 4.3, 0])),
  carRows: [{ from: [-68.5, -183], to: [-68.5, -150], step: 2.7, yaw: 0, suvEvery: 2 }],   // SUVs beside the existing car rows
  bays: [{ x: -77, z0: -184.35, z1: -133, step: 2.7, len: 10 }],
  twoWheelerRows: [{ from: [-110, -160], to: [-110, -132], step: 0.9, yaw: 0 }],
  crossings: [[-112, -118, 8, 16], [-10, -93, 8, 2], [19, -92, 7, 90]],
};

/** Vehicles, road furniture and students. Returns { tick(t), setPeople(on), people, studentCount, lampMat, dispose } */
export async function addCampusLife({ scene, croads, high, nightMats, placements }) {
  const P = { ...DEFAULT_PLACEMENTS, ...(placements || {}) };
  const made = [], add = o => (made.push(o), o);
  const paint = (c, r = 0.45, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1b2a33', roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 });
  const tyreMat = paint('#161616', 0.9), darkMat = paint('#2c2f33', 0.6), chrome = paint('#cfd3d6', 0.15, 1);
  const lampMat = new THREE.MeshStandardMaterial({ color: '#f5f1e0', emissive: '#ffe9b0', emissiveIntensity: 0, roughness: 0.2 }); nightMats?.push(lampMat);

  // buses with the college name (logo added when the college supplies it)
  const logo = await loadImage(P.logo);
  const bg = busGeometry(), liv = busLivery(P.busName, logo);
  // side UVs of the body box map the livery; front/back/top just get the base colour
  const busMat = new THREE.MeshStandardMaterial({ map: liv, roughness: 0.35, metalness: 0.1, color: '#ffffff' });
  const bm = P.buses.map(([x, z, yaw]) => place(x, z, yaw));
  for (const [g, m, n] of [[bg.body, busMat, 'bus-body'], [bg.glass, glassMat, 'bus-glass'], [bg.roof, paint('#f4f4f0', 0.4), 'bus-roof'], [bg.dark, darkMat, 'bus-trim'], [bg.tyre, tyreMat, 'bus-tyres'], [bg.lamp, lampMat, 'bus-lamps']]) add(instanced(scene, g, m, bm, n));

  // cars and SUVs in rows; colours typical of Indian car parks (white, silver, grey, red, blue, black)
  const COL = ['#f1f1ee', '#c9ccd0', '#8a8e93', '#f1f1ee', '#9b1c1c', '#1f3f73', '#1a1a1a', '#e8e6df'];
  const rnd = (() => { let s = 99; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const cars = { car: [], suv: [] };
  for (const r of P.carRows) { const n = Math.floor(Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]) / r.step);
    for (let i = 0; i <= n; i++) { if (rnd() < 0.18) continue; const u = i / n, x = r.from[0] + (r.to[0] - r.from[0]) * u, z = r.from[1] + (r.to[1] - r.from[1]) * u;
      (i % r.suvEvery === 0 ? cars.suv : cars.car).push(place(x, z, r.yaw + 90 + (rnd() - 0.5) * 4)); } }
  for (const k of ['car', 'suv']) { if (!cars[k].length) continue; const g = carGeometry(k === 'suv');
    const body = add(instanced(scene, g.body, paint('#ffffff', 0.3, 0.35), cars[k], k + '-body'));
    cars[k].forEach((_, i) => body.setColorAt(i, new THREE.Color(COL[Math.floor(rnd() * COL.length)])));
    body.instanceColor.needsUpdate = true;
    add(instanced(scene, g.glass, glassMat, cars[k], k + '-glass')); add(instanced(scene, g.tyre, tyreMat, cars[k], k + '-tyres')); add(instanced(scene, g.lamp, lampMat, cars[k], k + '-lamps')); }
  // motorcycles, scooters, bicycles
  const tw = { bike: [], scooter: [], cycle: [] }, kinds = ['bike', 'bike', 'scooter', 'scooter', 'cycle'];
  for (const r of P.twoWheelerRows) { const n = Math.floor(Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]) / r.step);
    for (let i = 0; i <= n; i++) { if (rnd() < 0.2) continue; const u = i / n; tw[kinds[Math.floor(rnd() * kinds.length)]].push(place(r.from[0] + (r.to[0] - r.from[0]) * u, r.from[1] + (r.to[1] - r.from[1]) * u, r.yaw + 90 + (rnd() - 0.5) * 12)); } }
  for (const k of Object.keys(tw)) { if (!tw[k].length) continue; const g = twoWheelerGeometry(k);
    const body = add(instanced(scene, g.body, k === 'cycle' ? chrome : paint('#ffffff', 0.35, 0.3), tw[k], k + '-body'));
    if (k !== 'cycle') { tw[k].forEach((_, i) => body.setColorAt(i, new THREE.Color(['#1a1a1a', '#9b1c1c', '#1f3f73', '#d8d8d8', '#4a4a4a'][Math.floor(rnd() * 5)]))); body.instanceColor.needsUpdate = true; }
    add(instanced(scene, g.tyre, tyreMat, tw[k], k + '-tyres')); }

  // road furniture: streetlights every ~32 m along campus roads, zebra crossings, parking bay lines, sidewalk along the front drive
  const poles = [], heads = [];
  for (const [pts, w] of croads) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let d = 8; d < L; d += 32) { const x = ax + (bx - ax) * d / L + nx * (w / 2 + 1.2), z = az + (bz - az) * d / L + nz * (w / 2 + 1.2), yaw = Math.atan2(-nz, -nx) * 180 / Math.PI;
      poles.push(place(x, z, -yaw)); heads.push(place(x, z, -yaw)); } }
  const poleGeo = merge([cyl(0.07, 7, 0, 3.5, 0), box(1.4, 0.06, 0.06, 0.7, 7, 0)]), headGeo = box(0.5, 0.12, 0.22, 1.35, 6.92, 0);
  add(instanced(scene, poleGeo, paint('#7c8186', 0.5, 0.6), poles, 'streetlight-poles')); add(instanced(scene, headGeo, lampMat, heads, 'streetlight-lamps'));
  const white = new THREE.MeshStandardMaterial({ color: '#e9e7df', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  const stripes = [];
  for (const [x, z, w, yaw] of P.crossings) for (let s = -w / 2 + 0.25; s < w / 2; s += 0.9) stripes.push(box(0.5, 0.02, 3, s, 0.12, 0).rotateY(THREE.MathUtils.degToRad(yaw)).translate(x, 0, z));
  for (const b of P.bays || []) for (let z = b.z0; z <= b.z1; z += b.step) stripes.push(box(b.len, 0.02, 0.1, b.x, 0.11, z));
  if (stripes.length) { const m = new THREE.Mesh(merge(stripes), white); m.receiveShadow = true; m.userData.noMerge = true; m.name = 'road-markings'; scene.add(m); add(m); }
  const front = croads[2]?.[0];
  if (front) { const sw = new THREE.Mesh(ribbon(front.map(([x, z]) => [x, z - 5.3]), 1.8, 0.14, 4), new THREE.MeshStandardMaterial({ color: '#b9b4a8', roughness: 0.85 })); sw.receiveShadow = true; sw.userData.noMerge = true; sw.name = 'sidewalk'; scene.add(sw); add(sw); }

  // students (high quality only): walk along road edges and gather at the buses; walk cycle in the vertex shader
  let people = null, peopleOn = high;
  const walkers = [];
  if (high) {
    const paths = croads.slice(0, 5).map(([pts, w]) => ({ pts, off: w / 2 + 0.9 }));
    for (let i = 0; i < 160; i++) { const p = paths[i % paths.length]; walkers.push({ p, u: rnd(), dir: rnd() < 0.5 ? 1 : -1, side: rnd() < 0.5 ? 1 : -1, sp: 1.1 + rnd() * 0.4, ph: rnd() * 6.28 }); }
    for (let i = 0; i < 36; i++) { const [bx, bz] = P.buses[i % P.buses.length]; walkers.push({ idle: [bx + 6.5 + rnd() * 3, bz - 1.6 - rnd() * 2.5, rnd() * 360], ph: rnd() * 6.28 }); }
    const geo = studentGeometry(), phase = new THREE.InstancedBufferAttribute(new Float32Array(walkers.map(w => w.ph)), 1); geo.setAttribute('phase', phase);
    const moving = new THREE.InstancedBufferAttribute(new Float32Array(walkers.map(w => (w.idle ? 0 : 1))), 1); geo.setAttribute('moving', moving);
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }); const U = { walkT: { value: 0 } };
    mat.onBeforeCompile = sh => { sh.uniforms.walkT = U.walkT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float limb; attribute float phase; attribute float moving; uniform float walkT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float sw=sin(walkT*7.0+phase)*0.55*moving; float a=abs(limb)>1.5?-sign(limb)*sw*0.7:(abs(limb)>0.5?sign(limb)*sw:0.);
          float py=abs(limb)>1.5?1.45:0.86; if(abs(limb)>0.5){float y=transformed.y-py;float c=cos(a),s=sin(a);transformed.xy=vec2(transformed.x*c-y*s, transformed.x*s+y*c+py);}
          if(abs(limb)<0.5 && transformed.y>1.5) transformed.x+=0.0;`); };
    people = new THREE.InstancedMesh(geo, mat, walkers.length); people.name = 'students'; people.castShadow = true; people.userData.noMerge = true; people.frustumCulled = false;
    const SHIRT = ['#f4f4f2', '#dfe8f2', '#2a4f8f', '#7a2633', '#e7d9b8', '#5d6b4b', '#f2c4c0', '#3b3b3b', '#c46a2a', '#9fb6d9'];   // uniform-like light shirts, salwar/kurta colours
    walkers.forEach((_, i) => people.setColorAt(i, new THREE.Color(SHIRT[Math.floor(rnd() * SHIRT.length)])));
    scene.add(people); add(people); people.userData.U = U;
  }
  const seg = pts => { const L = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); L.push(l); tot += l; } return { L, tot }; };
  const segCache = new Map(), m4 = new THREE.Matrix4();
  function tick(t, dt) {
    if (!people || !peopleOn) return;
    people.userData.U.walkT.value = t;
    walkers.forEach((w, i) => {
      if (w.idle) { m4.copy(place(w.idle[0], w.idle[1], w.idle[2] + Math.sin(t * 0.3 + w.ph) * 20)); people.setMatrixAt(i, m4); return; }
      const pts = w.p.pts; if (!segCache.has(pts)) segCache.set(pts, seg(pts)); const S = segCache.get(pts);
      w.u = (w.u + w.dir * w.sp * dt / S.tot + 1) % 1; let d = w.u * S.tot, k = 0; while (k < S.L.length - 1 && d > S.L[k]) { d -= S.L[k]; k++; }
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], f = Math.min(1, d / S.L[k]), dx = (bx - ax) / S.L[k], dz = (bz - az) / S.L[k];
      const x = ax + (bx - ax) * f - dz * w.p.off * w.side, z = az + (bz - az) * f + dx * w.p.off * w.side;
      people.setMatrixAt(i, place(x, z, Math.atan2(-dz * w.dir, dx * w.dir) * 180 / Math.PI));
    });
    people.instanceMatrix.needsUpdate = true;
  }
  tick(0, 0);
  return {
    placementsStatus: P.status, studentCount: people ? walkers.length : 0,
    vehicles: { buses: P.buses.length, cars: cars.car.length, suvs: cars.suv.length, twoWheelers: tw.bike.length + tw.scooter.length, bicycles: tw.cycle.length, streetlights: poles.length },
    get people() { return !!people && peopleOn; }, setPeople(on) { peopleOn = !!on && !!people; if (people) people.visible = peopleOn; },
    tick, dispose() { for (const o of made) { scene.remove(o); o.geometry?.dispose(); } liv.dispose(); },
  };
}

/** Photogrammetry / Gaussian-splat reconstruction, georeferenced into the campus frame (x east, z south, metres). */
export async function addReconstruction({ scene, renderer, twin }) {
  if (!twin?.url) return null;
  const GS = await import('@mkkellogg/gaussian-splats-3d');
  const viewer = new GS.DropInViewer({ gpuAcceleratedSort: false, sharedMemoryForWorkers: false, dynamicScene: false });
  await viewer.addSplatScene(twin.url, { showLoadingUI: false, progressiveLoad: true, position: twin.position || [0, 0, 0], rotation: twin.rotation || [0, 0, 0, 1], scale: twin.scale || [1, 1, 1] });
  viewer.name = 'reconstruction'; viewer.userData.noMerge = true; scene.add(viewer);
  return { viewer, dispose() { scene.remove(viewer); viewer.dispose?.(); } };
}
