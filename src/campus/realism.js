// @ts-nocheck
// Realism layer for the campus engine: soft (contact-hardening) sun shadows, a sky-derived environment map,
// reflective pond water, procedural normal maps, particles, screen-space volumetric light, a colour grade
// and an on-demand path-traced "photo mode". Everything here is generated in code: no downloaded HDRI or
// texture, so nothing is a stock photograph presented as the campus.
import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// ---------- soft shadows (PCSS adapted to the orthographic sun shadow) ----------
// Blocker search, then a penumbra that widens with the distance between occluder and receiver, like the
// real sun (0.53° wide). Exaggerated ×3 so it reads at campus scale; clamped to 1–7 texels.
let patched = false;
export function patchSoftShadows(depthRangeM, coverM) {
  if (patched) return; patched = true;
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment;
  const k = (depthRangeM * Math.tan(0.53 * Math.PI / 180) * 3) / coverM;   // uv of penumbra per unit depth difference
  const fn = `
  #define GC_PCSS 1
  const vec2 gcDisk[12] = vec2[12](vec2(-0.326,-0.406),vec2(-0.840,-0.074),vec2(-0.696,0.457),vec2(-0.203,0.621),vec2(0.962,-0.195),vec2(0.473,-0.480),vec2(0.519,0.767),vec2(0.185,-0.893),vec2(0.507,0.064),vec2(0.896,0.412),vec2(-0.322,-0.933),vec2(-0.792,-0.598));
  float gcPCSS(sampler2D sm, vec2 smSize, vec3 c){
    vec2 tx=1.0/smSize; float ang=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;
    mat2 rot=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));
    float sum=0.0,n=0.0;
    for(int i=0;i<12;i++){float d=unpackRGBAToDepth(texture2D(sm,c.xy+rot*gcDisk[i]*tx*7.0));if(d<c.z){sum+=d;n+=1.0;}}
    if(n<0.5)return 1.0;
    float pen=clamp((c.z-sum/n)*${k.toFixed(6)},tx.x*1.0,tx.x*7.0);
    float s=0.0;for(int i=0;i<12;i++)s+=texture2DCompare(sm,c.xy+rot*gcDisk[i]*pen,c.z);
    return s/12.0;
  }`;
  const at = src.indexOf('float getShadow(');
  const head = src.slice(0, at), body = src.slice(at);
  const marker = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )';
  const i = body.indexOf(marker);
  if (at < 0 || i < 0) return;                          // three changed: keep its own soft shadows
  C.shadowmap_pars_fragment = head + fn + body.slice(0, i) + marker + '\n\t\t\tshadow = gcPCSS( shadowMap, shadowMapSize, shadowCoord.xyz );\n\t\t#elif 0' + body.slice(i + marker.length);
}

// ---------- procedural normal maps ----------
function hashNoise(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function noiseNormalMap(size = 256, { octaves = 4, base = 8, strength = 2, seed = 1, repeat = 1 } = {}) {
  const r = hashNoise(seed), h = new Float32Array(size * size);
  for (let o = 0, f = base, a = 1; o < octaves; o++, f *= 2, a *= 0.5) {
    const g = new Float32Array((f + 1) * (f + 1)).map(() => r());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size * f, v = y / size * f, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
      const sx = fu * fu * (3 - 2 * fu), sy = fv * fv * (3 - 2 * fv), w = f + 1, I = i % f, J = j % f;   // tileable
      const g00 = g[J * w + I], g10 = g[J * w + (I + 1) % f], g01 = g[((J + 1) % f) * w + I], g11 = g[((J + 1) % f) * w + (I + 1) % f];
      h[y * size + x] += a * ((g00 * (1 - sx) + g10 * sx) * (1 - sy) + (g01 * (1 - sx) + g11 * sx) * sy);
    }
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), img = g.createImageData(size, size), H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), p = (y * size + x) * 4;
    img.data[p] = (-dx / l * 0.5 + 0.5) * 255; img.data[p + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[p + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  return t;
}
/** Give every standard material in a group a detail normal map where it has none (walls, roofs, roads). */
export function addDetailNormals(root, tex, scale = 0.35) {
  const seen = new Set();
  root.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { if (seen.has(m) || !m.isMeshStandardMaterial || m.normalMap || m.transparent) continue; seen.add(m); m.normalMap = tex; m.normalScale = new THREE.Vector2(scale, scale); m.needsUpdate = true; } });
  return seen.size;
}

// ---------- sky-derived environment map ----------
// The sky is a physical-looking model driven by the real sun, so the "HDRI" is generated from it: the
// sky dome plus a ground hemisphere are rendered into a PMREM cube whenever the sun moves.
export function skyEnvironment(renderer, skyMaterial) {
  const pmrem = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial); es.add(dome);
  const gm = new THREE.MeshBasicMaterial({ color: '#5d5a44', side: THREE.DoubleSide, fog: false });
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(49, 32), gm); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1; es.add(gnd);
  let rt = null;
  return {
    update(day) { gm.color.set('#6b6650').multiplyScalar(0.15 + 0.85 * day); const next = pmrem.fromScene(es, 0.02, 0.1, 200); rt?.dispose(); rt = next; return rt.texture; },
    dispose() { rt?.dispose(); pmrem.dispose(); dome.geometry.dispose(); gnd.geometry.dispose(); gm.dispose(); },
  };
}

// ---------- water ----------
export function makeWater(scene, ponds, { high }) {
  const normals = noiseNormalMap(256, { base: 6, octaves: 4, strength: 5, seed: 7 });
  const list = ponds.map(([x, z, rx, rz]) => {
    const geo = new THREE.CircleGeometry(1, 48); geo.scale(rx, rz, 1);
    const w = new Water(geo, { textureWidth: high ? 512 : 256, textureHeight: high ? 512 : 256, waterNormals: normals, sunDirection: new THREE.Vector3(0, 1, 0), sunColor: 0xfff1e0, waterColor: 0x0b231b, distortionScale: 0.9, fog: true, alpha: 1 });
    w.rotation.x = -Math.PI / 2; w.position.set(x, 0.06, z); w.material.uniforms.size.value = 3; w.userData.noMerge = true; w.renderOrder = 1;
    scene.add(w); return w;
  });
  return {
    meshes: list, centre: ponds.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    setSun(dir, col) { for (const w of list) { w.material.uniforms.sunDirection.value.copy(dir).normalize(); w.material.uniforms.sunColor.value.copy(col); } },
    tick(t) { for (const w of list) w.material.uniforms.time.value = t * 0.35; },
    dispose() { for (const w of list) { scene.remove(w); w.geometry.dispose(); w.material.dispose(); } normals.dispose(); },
  };
}

// ---------- particles: sunlit dust by day, fireflies at night ----------
export function makeParticles(scene, { count = 1400, area = [-110, -240, 440, 600], seed = 3 } = {}) {
  const r = hashNoise(seed), pos = new Float32Array(count * 3), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos[i * 3] = area[0] + r() * area[2]; pos[i * 3 + 1] = 0.6 + r() * 5; pos[i * 3 + 2] = area[1] + r() * area[3]; ph[i] = r() * 100; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  const u = { time: { value: 0 }, night: { value: 0 }, day: { value: 1 }, px: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float phase;uniform float time,night,px;varying float vA;
      void main(){vec3 p=position;float t=time*0.25+phase;p+=vec3(sin(t*1.3)*1.6,sin(t*0.9)*0.6,cos(t*1.1)*1.6);
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
      float blink=night*smoothstep(0.55,1.0,sin(time*2.0+phase*7.0));vA=(blink+(1.-night)*0.35)*smoothstep(260.,40.,d);
      gl_PointSize=px*mix(1.6,3.4,night)*clamp(60./d,0.6,6.);}`,
    fragmentShader: `uniform float night;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d)*vA;
      vec3 c=mix(vec3(1.,.95,.82)*.55,vec3(.75,1.,.35)*1.6,night);gl_FragColor=vec4(c*a,a);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.noMerge = true; scene.add(pts);
  return { points: pts,
    set(day, night, pr) { u.day.value = day; u.night.value = night; u.px.value = pr; pts.visible = night > 0.05 || day > 0.5; },
    tick(t) { u.time.value = t; }, dispose() { scene.remove(pts); g.dispose(); m.dispose(); } };
}

// ---------- volumetric light (screen-space god rays) ----------
// Occlusion mask (sky white, everything solid black) at quarter resolution, radially blurred from the sun's
// screen position and added in linear light. Runs only for the settled (refined) frame.
export class GodRaysPass extends ShaderPass {
  constructor(renderer, scene, camera, hide) {
    super({ uniforms: { tDiffuse: { value: null }, tMask: { value: null }, sunUV: { value: new THREE.Vector2() }, col: { value: new THREE.Color() }, strength: { value: 0 }, aspect: { value: 1 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse,tMask;uniform vec2 sunUV;uniform vec3 col;uniform float strength,aspect;varying vec2 vUv;
        void main(){vec4 base=texture2D(tDiffuse,vUv);vec2 dlt=(vUv-sunUV)/48.*0.9;vec2 uv=vUv;float acc=0.,w=1.;
        for(int i=0;i<48;i++){uv-=dlt;acc+=texture2D(tMask,clamp(uv,0.,1.)).r*w;w*=0.965;}
        vec2 q=(vUv-sunUV)*vec2(aspect,1.);float fall=exp(-length(q)*2.2);
        gl_FragColor=vec4(base.rgb+col*acc/48.*strength*fall,base.a);}` });
    this.r = renderer; this.scene = scene; this.camera = camera; this.hide = hide;
    this.mask = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType });
    this.black = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  }
  setSize(w, h) { this.mask.setSize(Math.max(64, w >> 2), Math.max(64, h >> 2)); this.uniforms.aspect.value = w / h; }
  render(renderer, writeBuffer, readBuffer, dt, mask) {
    const s = this.uniforms.strength.value;
    if (s > 0.001) {
      const prev = { bg: this.scene.background, fog: this.scene.fog, ov: this.scene.overrideMaterial, cc: renderer.getClearColor(new THREE.Color()), ca: renderer.getClearAlpha() };
      const vis = this.hide.map(o => o.visible); this.hide.forEach(o => (o.visible = false));
      this.scene.background = null; this.scene.fog = null; this.scene.overrideMaterial = this.black;
      renderer.setRenderTarget(this.mask); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(this.scene, this.camera);
      this.scene.background = prev.bg; this.scene.fog = prev.fog; this.scene.overrideMaterial = prev.ov; renderer.setClearColor(prev.cc, prev.ca);
      this.hide.forEach((o, i) => (o.visible = vis[i]));
    }
    this.uniforms.tMask.value = this.mask.texture;
    super.render(renderer, writeBuffer, readBuffer, dt, mask);
  }
  aim(sunWorld, colour, elevation) {   // returns false when the sun is behind the camera or set
    const p = sunWorld.clone().project(this.camera), front = p.z < 1 && p.z > -1;
    this.uniforms.sunUV.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    const onScreen = Math.max(Math.abs(p.x), Math.abs(p.y));
    const low = THREE.MathUtils.smoothstep(elevation, -1, 3) * (1 - 0.6 * THREE.MathUtils.smoothstep(elevation, 15, 50));
    this.uniforms.strength.value = front ? low * 0.9 * (1 - THREE.MathUtils.smoothstep(onScreen, 1.1, 1.8)) : 0;
    this.uniforms.col.value.copy(colour);
    return this.uniforms.strength.value > 0.001;
  }
  dispose() { super.dispose?.(); this.mask.dispose(); this.black.dispose(); }
}

// ---------- colour grade (display-referred, after tone mapping) ----------
export function makeGradePass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, sat: { value: 1.06 }, contrast: { value: 1.05 }, warm: { value: 0 }, vignette: { value: 0.22 }, lift: { value: new THREE.Color(0, 0, 0) } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,contrast,warm,vignette;uniform vec3 lift;varying vec2 vUv;
      void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 x=c.rgb;float l=dot(x,vec3(.2126,.7152,.0722));
      x=mix(vec3(l),x,sat);x=(x-.5)*contrast+.5;x+=lift*(1.-x);
      x*=vec3(1.+.06*warm,1.+.01*warm,1.-.07*warm);
      vec2 q=vUv-.5;x*=1.-vignette*dot(q,q)*1.6;
      gl_FragColor=vec4(clamp(x,0.,1.),c.a);}` });
}

// ---------- photo mode: progressive path tracing ----------
// Copies the campus core (meshes within `radius` of the view target, instanced trees expanded) into a
// separate scene the path tracer can read. Slow on integrated graphics; it refines while the view is still.
export async function startPathTracer({ renderer, scene, camera, centre, radius = 420, extra = [], skyTop, skyHorizon, onProgress }) {
  const { WebGLPathTracer, GradientEquirectTexture } = await import('three-gpu-pathtracer');
  const env = new GradientEquirectTexture(256); env.topColor.copy(skyTop); env.bottomColor.copy(skyHorizon).multiplyScalar(0.55); env.exponent = 1.6; env.update();
  const ps = new THREE.Scene(), box = new THREE.Box3(), sph = new THREE.Sphere(centre.clone(), radius), m4 = new THREE.Matrix4();
  const made = [], conv = new Map(), toStd = mat => {
    if (!conv.has(mat)) { let m = mat;
      if (!mat.isMeshStandardMaterial) m = new THREE.MeshStandardMaterial({ color: mat.color ? mat.color.clone() : new THREE.Color(0.7, 0.7, 0.7), map: mat.map || null, roughness: 0.9 });
      if (m !== mat) made.push(m); conv.set(mat, m); }
    return conv.get(mat);
  };
  let tris = 0; const budget = 2.5e6;
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o => {
    if (!o.isMesh || o.isWater || o.material?.isShaderMaterial || o.material?.transparent || tris > budget) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const n = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
    const mat = Array.isArray(o.material) ? o.material.map(toStd) : toStd(o.material);
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count && tris < budget; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld);
        const p = new THREE.Vector3().setFromMatrixPosition(m4); if (p.distanceTo(centre) > radius) continue;
        const c = new THREE.Mesh(o.geometry, mat); c.matrixAutoUpdate = false; c.matrix.copy(m4); ps.add(c); tris += n; }
      return;
    }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (!box.intersectsSphere(sph)) return;
    const c = new THREE.Mesh(o.geometry, mat); c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); ps.add(c); tris += n;
  });
  for (const e of extra) ps.add(e);
  scene.traverse(o => { if (o.isDirectionalLight) { const l = o.clone(); l.target = o.target; ps.add(l); } });
  ps.environment = env; ps.background = env; ps.environmentIntensity = scene.environmentIntensity;
  ps.updateMatrixWorld(true);
  const pt = new WebGLPathTracer(renderer); pt.tiles.set(2, 2); pt.bounces = 4; pt.filterGlossyFactor = 0.5; pt.renderScale = 1;
  pt.minSamples = 1; pt.renderToCanvas = true; pt.dynamicLowRes = false;
  onProgress?.({ phase: 'building', value: 0.5 }); await new Promise(r => setTimeout(r, 30));
  pt.setScene(ps, camera);   // BVH built on the main thread (a pause of a few seconds on big views)
  return {
    tris, scene: ps,
    sample() { pt.renderSample(); return pt.samples; },
    reset() { pt.updateCamera(); },
    dispose() { pt.dispose(); env.dispose(); made.forEach(m => m.dispose()); },
  };
}
