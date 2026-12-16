'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { themeRGB, rgb01, onThemeChange } from '@/lib/themes';

const FRAG = `
precision mediump float;
uniform sampler2D uImg; uniform sampler2D uH; uniform vec2 uSim; uniform vec2 uRes; uniform vec2 uImgSize; uniform vec3 uHi; uniform vec3 uAcc;
varying vec2 vUv;
void main(){
  vec2 px = 1.0/uSim;
  float l = texture2D(uH, vUv - vec2(px.x,0.)).r, r = texture2D(uH, vUv + vec2(px.x,0.)).r;
  float d = texture2D(uH, vUv - vec2(0.,px.y)).r, u = texture2D(uH, vUv + vec2(0.,px.y)).r;
  vec2 g = vec2(r - l, u - d);
  // cover-fit the image into the canvas
  float ca = uRes.x/uRes.y, ia = uImgSize.x/uImgSize.y;
  vec2 sc = ca > ia ? vec2(1.0, ia/ca) : vec2(ca/ia, 1.0);
  vec2 uv = (vUv - 0.5)*sc + 0.5 + g*0.08;
  vec3 col = texture2D(uImg, vec2(uv.x, 1.0-uv.y)).rgb;
  float spec = pow(clamp(dot(normalize(vec3(-g*6.0, 1.0)), normalize(vec3(-0.5,0.6,0.62))), 0.0, 1.0), 40.0);
  col += uHi*spec*0.9 + uAcc*clamp(g.x+g.y,0.,1.)*0.6;
  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * Pond ripple: the campus image sits under water. Moving the pointer (or a finger) drags ripples through it, a tap drops a stone,
 * and occasional raindrops fall when idle. Wave physics runs on a small height field on the CPU; a WebGL shader refracts
 * the full-resolution image through it, so the picture stays sharp.
 */
export default function PondRipple({ src, children, className = '' }: { src: string; children?: ReactNode; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const gl = cv.getContext('webgl', { antialias: false });
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!gl || still) { cv.style.background = `center/cover url(${src})`; return; }
    const SW = 220, SH = 124;
    let cur = new Float32Array(SW * SH), prev = new Float32Array(SW * SH);
    const bytes = new Uint8Array(SW * SH);
    const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(pr, n);
    const tex = (unit: number) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const tImg = tex(0), tH = tex(1);
    const colours = () => { gl.uniform3fv(U('uHi'), rgb01(themeRGB('--c-cream'))); gl.uniform3fv(U('uAcc'), rgb01(themeRGB('--c-gold'))); };
    colours(); const offTheme = onThemeChange(colours);
    gl.uniform1i(U('uImg'), 0); gl.uniform1i(U('uH'), 1); gl.uniform2f(U('uSim'), SW, SH);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, SW, SH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
    let ready = false, raf = 0, visible = false, lastDrop = 0, lx = -1, ly = -1;
    const img = new Image(); img.onload = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tImg);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.uniform2f(U('uImgSize'), img.width, img.height); ready = true; }; img.src = src;
    const size = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('uRes'), cv.width, cv.height); };
    const drop = (x: number, y: number, rad: number, amt: number) => {
      const cx = Math.round(x * SW), cy = Math.round((1 - y) * SH);
      for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) {
        const xx = cx + i, yy = cy + j; if (xx < 1 || yy < 1 || xx >= SW - 1 || yy >= SH - 1) continue;
        const d = Math.hypot(i, j) / rad; if (d < 1) prev[yy * SW + xx] += amt * (Math.cos(d * Math.PI) + 1) * 0.5;
      }
    };
    const stepSim = () => {
      for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SW - 1; x++) {
        const i = y * SW + x;
        cur[i] = ((prev[i - 1] + prev[i + 1] + prev[i - SW] + prev[i + SW]) * 0.5 - cur[i]) * 0.985;
      }
      const t = prev; prev = cur; cur = t;
      for (let i = 0; i < bytes.length; i++) { const v = prev[i] * 0.9 + 128; bytes[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
    };
    const frame = (now: number) => {
      if (now - lastDrop > 1400 + Math.random() * 1600) { drop(Math.random(), Math.random(), 3, 90); lastDrop = now; }
      stepSim(); stepSim();
      if (ready) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tH); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SW, SH, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (visible) raf = requestAnimationFrame(frame);
    };
    const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const host = cv.parentElement!;
    const pm = (e: PointerEvent) => { const [x, y] = pos(e); if (lx < 0 || Math.hypot(x - lx, y - ly) > 0.012) { drop(x, y, 3, 55); lx = x; ly = y; } };
    const pd = (e: PointerEvent) => { const [x, y] = pos(e); drop(x, y, 6, 260); };
    host.addEventListener('pointermove', pm); host.addEventListener('pointerdown', pd);
    const ro = new ResizeObserver(size); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(frame); }); io.observe(cv);
    return () => { offTheme(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', pm); host.removeEventListener('pointerdown', pd); };
  }, [src]);
  return (
    <div className={`relative isolate overflow-hidden ${className}`}>
      <canvas ref={ref} aria-hidden className="absolute inset-0 -z-20 h-full w-full" />
      {children}
    </div>
  );
}
