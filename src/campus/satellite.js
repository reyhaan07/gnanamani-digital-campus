// @ts-nocheck
/**
 * Optional: real satellite imagery as the ground under the 3D campus. Two providers, both drawn the same way
 * (three rings of Web-Mercator tiles around the campus: z13 ±6 km, z15 ±2.4 km, z17 ±520 m, ~50 tiles per visit):
 *
 *  - 'esri'   Esri World Imagery through a free ArcGIS Location Platform account (no card needed; 2,000,000 basemap tiles
 *             a month free, and with pay-as-you-go left off the service simply stops for the month instead of charging).
 *             Key: NEXT_PUBLIC_ARCGIS_API_KEY, with the basemap privilege, restricted to the site's addresses.
 *  - 'google' Google Maps Platform Map Tiles API (2D satellite). Needs a billing account even inside the free monthly
 *             allowance. Key: NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, restricted to the site's addresses and the Map Tiles API.
 *
 * The provider's logo/attribution must stay visible while the imagery is shown (the viewer does this from `onStatus`).
 * Google and Esri have no 3D buildings for this campus, so the buildings stay our own models.
 */
import * as THREE from 'three';
import { toLatLon, toLocal } from './geo.js';

const tile2lon = (x, z) => x / 2 ** z * 360 - 180;
const tile2lat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return 180 / Math.PI * Math.atan(Math.sinh(n)); };
const lon2tile = (lon, z) => (lon + 180) / 360 * 2 ** z;
const lat2tile = (lat, z) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };
const GOOGLE = 'https://tile.googleapis.com';
const ESRI = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer';

async function googleSource(key) {
  const k = encodeURIComponent(key);
  const res = await fetch(`${GOOGLE}/v1/createSession?key=${k}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mapType: 'satellite', language: 'en-US', region: 'IN' }) });
  if (!res.ok) throw new Error(`Map Tiles createSession failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  const { session } = await res.json();
  return {
    url: (z, x, y) => `${GOOGLE}/v1/2dtiles/${z}/${x}/${y}?session=${session}&key=${k}`,
    async attribution(n, s, e, w) {
      try { const a = await fetch(`${GOOGLE}/tile/v1/viewport?session=${session}&key=${k}&zoom=15&north=${n}&south=${s}&east=${e}&west=${w}`); if (a.ok) { const j = await a.json(); if (j.copyright) return j.copyright; } } catch (e) { /* generic line below */ }
      return 'Imagery © Google';
    },
  };
}
async function esriSource(key) {
  const k = encodeURIComponent(key);
  let copyright = 'Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community';
  const res = await fetch(`${ESRI}?f=json&token=${k}`);
  if (!res.ok) throw new Error(`Esri World Imagery service failed (${res.status})`);
  const meta = await res.json();
  if (meta.error) throw new Error(`Esri World Imagery: ${meta.error.message || meta.error.code}`);
  if (meta.copyrightText) copyright = meta.copyrightText;
  return { url: (z, x, y) => `${ESRI}/tile/${z}/${y}/${x}?token=${k}`, attribution: async () => `Powered by Esri · ${copyright}` };
}

export async function addSatelliteGround({ provider, key, scene, invalidate, hide = [], centre = [100, 60], onStatus }) {
  const say = s => { try { onStatus && onStatus(s); } catch (e) { /* ignore */ } };
  say({ status: 'loading', provider });
  const src = provider === 'esri' ? await esriSource(key) : await googleSource(key);

  const group = new THREE.Group(); group.name = 'satellite-ground'; group.userData.noMerge = true; scene.add(group);
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const mats = [], [cx, cz] = centre;
  const LEVELS = [{ z: 13, half: 6000, y: 0.012, off: -1 }, { z: 15, half: 2400, y: 0.022, off: -2 }, { z: 17, half: 520, y: 0.032, off: -3 }];
  let loaded = 0, failed = 0, total = 0;
  for (const L of LEVELS) {
    const [latN, lonW] = toLatLon(cx - L.half, cz - L.half), [latS, lonE] = toLatLon(cx + L.half, cz + L.half);
    const x0 = Math.floor(lon2tile(lonW, L.z)), x1 = Math.floor(lon2tile(lonE, L.z)), y0 = Math.floor(lat2tile(latN, L.z)), y1 = Math.floor(lat2tile(latS, L.z));
    for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) {
      const [ax, az] = toLocal(tile2lat(ty, L.z), tile2lon(tx, L.z)), [bx, bz] = toLocal(tile2lat(ty + 1, L.z), tile2lon(tx + 1, L.z));
      const geo = new THREE.PlaneGeometry(bx - ax, bz - az); geo.rotateX(-Math.PI / 2); geo.translate((ax + bx) / 2, L.y, (az + bz) / 2);
      total++;
      const tex = loader.load(src.url(L.z, tx, ty), () => { loaded++; invalidate(); }, undefined, () => { failed++; });
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      // imagery already contains real light and shade: mostly self-lit, with a little of the scene light so our shadows still show
      const m = new THREE.MeshStandardMaterial({ map: tex, color: 0x8c8c8c, roughness: 1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.6,
        polygonOffset: true, polygonOffsetFactor: L.off, polygonOffsetUnits: L.off });
      mats.push(m); const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; group.add(mesh);
    }
  }
  for (const h of hide) if (h) h.visible = false;     // OSM roads/buildings and our approximate campus roads: the imagery shows the real ones
  const [n, w] = toLatLon(cx - 2400, cz - 2400), [s, e] = toLatLon(cx + 2400, cz + 2400);
  const attribution = await src.attribution(n, s, e, w);
  say({ status: 'ready', provider, attribution, tiles: total });
  return {
    status: 'ready', provider, group,
    progress: () => ({ provider, loaded, failed, total }),
    setDaylight(day) { for (const m of mats) { m.emissiveIntensity = 0.1 + 0.5 * day; m.color.setScalar(0.2 + 0.35 * day); } },
    dispose() { scene.remove(group); for (const m of mats) { m.map?.dispose(); m.dispose(); } group.traverse(o => o.geometry?.dispose()); for (const h of hide) if (h) h.visible = true; },
  };
}
