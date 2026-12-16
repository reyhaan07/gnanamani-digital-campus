'use client';
import { useEffect, useRef } from 'react';
import { themeRGB, rgb01, onThemeChange } from '@/lib/themes';

const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uL;
// layered sine folds -> height field; lighting from its slope gives the satin sheen
float h(vec2 p, float t){
  float f = sin(p.x*1.15 + t*0.8 + sin(p.y*0.9 - t*0.45)*1.9);
  f += 0.6*sin(p.y*1.6 - t*0.55 + sin(p.x*0.7 + t*0.3)*2.2);
  f += 0.12*sin((p.x-p.y)*2.6 + t);
  return f;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 p = vec2(uv.x*1.3 - uv.y*0.7, uv.y*1.1 + uv.x*0.35) * 2.6;
  float t = uTime*0.3, e = 0.004;
  float c = h(p,t);
  vec2 g = vec2(h(p+vec2(e,0.0),t)-c, h(p+vec2(0.0,e),t)-c)/e;
  vec3 n = normalize(vec3(-g*0.8, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.55, 0.65));
  float dif = clamp(dot(n,L),0.0,1.0);
  float spec = pow(clamp(dot(reflect(-L,n), vec3(0.0,0.0,1.0)),0.0,1.0), 14.0);
  vec3 base = mix(uA, uB, smoothstep(-1.6, 1.6, c));
  vec3 col = base*(0.3+0.8*dif) + mix(uC, uL, 0.45)*spec*0.28;
  col = mix(col, uA, smoothstep(0.6, 1.4, length(uv - vec2(uRes.x/uRes.y*0.5, 0.5))) * 0.5);
  gl_FragColor = vec4(col, 1.0);
}`;


/** Silk: flowing satin background in the theme's dark + accent colours. Recolours on theme change; pauses off-screen; one still frame for reduced motion. */
export default function Silk({ className = '', scale = 0.5 }: { className?: string; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) { cv.style.background = 'linear-gradient(135deg, var(--color-navy-950), var(--color-navy-800))'; return; }
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(pr, n);
    const colours = () => {
      gl.uniform3fv(U('uA'), rgb01(themeRGB('color-mix(in oklab, var(--c-deep) 85%, var(--c-navy))')));
      gl.uniform3fv(U('uB'), rgb01(themeRGB('color-mix(in oklab, var(--c-navy) 85%, var(--c-cream))')));
      gl.uniform3fv(U('uC'), rgb01(themeRGB('--c-gold'))); gl.uniform3fv(U('uL'), rgb01(themeRGB('--c-cream')));
    };
    colours();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, visible = false; const t0 = performance.now();
    const size = () => { const r = cv.getBoundingClientRect(); cv.width = Math.max(2, r.width * scale); cv.height = Math.max(2, r.height * scale); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('uRes'), cv.width, cv.height); };
    const draw = (t: number) => { gl.uniform1f(U('uTime'), (t - t0) / 1000 + 7); gl.drawArrays(gl.TRIANGLES, 0, 3); if (visible && !still) raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { size(); if (!visible || still) draw(performance.now()); }); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(draw); });
    io.observe(cv);
    const off = onThemeChange(() => { colours(); if (!visible || still) draw(performance.now()); });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); off(); };
  }, [scale]);
  return <canvas ref={ref} aria-hidden className={`h-full w-full ${className}`} />;
}
