// @ts-nocheck
/**
 * Gnanamani campus – procedural Three.js engine (generated from the video-render scene; see docs/3D_PIPELINE.md).
 * Building positions/sizes are APPROXIMATE until a site survey is supplied. Interiors are ILLUSTRATIVE.
 * createCampus(container, { quality: 'high'|'low', onSelect, onTour, onMode, onProgress }) → API
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { sunPosition, sunVector, istParts, istToDate } from './geo.js';
import { FAR, tilePattern, pointInPoly, distToPolyline, ribbon, ROAD_W, roadGeometries, osmBuildingGeometry, fieldCells, paintFar, villageHouses, contextLabels } from './context.js';
import { N8AOPass } from 'n8ao';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { addCampusLife, addReconstruction } from './assets.js';
import { patchSoftShadows, noiseNormalMap, addDetailNormals, skyEnvironment, makeWater, makeParticles, GodRaysPass, makeGradePass, startPathTracer } from './realism.js';

export async function createCampus(container, opts = {}) {
let W = Math.max(320, container.clientWidth || 800), H = Math.max(240, container.clientHeight || 450);
const Q = { high: opts.quality !== 'low' };
if (Q.high) patchSoftShadows(1700, 690);   // contact-hardening sun shadows (shadow camera depth 700–2400 m, 690 m wide)
const RZ = { env: null, water: null, parts: null, rays: null, grade: null, photo: null, el: 0, day: 1, sunCol: new THREE.Color(), lastWater: 0 };
const G = {};
let dirty = 3, refined = false, lastChange = 0, frames = 0;   // render-on-demand state (see frame loop)
const __t0=performance.now(), __T={}; const T=k=>{__T[k]=Math.round(performance.now()-__t0);};
const report = (p, msg) => { try { opts.onProgress && opts.onProgress(p, msg); } catch (e) {} };
report(0.05, 'Loading fonts');
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const rnd = mulberry32(20061);
const R = (a,b)=>a+(b-a)*rnd();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const D2R=Math.PI/180;

await Promise.all(['600 40px "IBM Plex Sans"','500 40px "IBM Plex Sans"','400 20px "IBM Plex Sans"'].map(f=>document.fonts.load(f)));

T('fonts');
// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, Q.high?1.5:1)); renderer.setSize(W,H,false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;           // the scene is static: shadows are rendered once, not every frame
renderer.toneMapping = THREE.NeutralToneMapping; // Khronos PBR Neutral: true-to-life colours, no filmic saturation shift
container.appendChild(renderer.domElement); Object.assign(renderer.domElement.style,{display:'block',width:'100%',height:'100%',touchAction:'none'}); renderer.domElement.setAttribute('aria-label','Interactive 3D model of the campus'); report(0.1, 'Building campus');
const out = document.createElement('canvas'); out.width=W; out.height=H;
const ctx = out.getContext('2d');
const scene = new THREE.Scene();
const FOV0=40;
const camera = new THREE.PerspectiveCamera(FOV0, W/H, 1, 12000);
scene.fog = new THREE.Fog(0xcfdde6, 700, 7600);

// ---------- helpers ----------
function canvasTex(w,h,draw,{repeat=true,srgb=true}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const BAY=4, FLR=3.6;
function boxGeo(w,h,d){
  const g=new THREE.BoxGeometry(w,h,d); const uv=g.attributes.uv;
  const spans=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*spans[f][0]/BAY,uv.getY(i)*spans[f][1]/FLR);}
  g.translate(0,h/2,0); return g;
}
const plain={}; function mat(c,o={}){const k=c+JSON.stringify(o);return plain[k]||(plain[k]=new THREE.MeshStandardMaterial({color:c,roughness:0.85,...o}));}
const nightMats=[];
function shadowAll(g){g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});}

function facadeMats(p){
  const map=canvasTex(128,115,(g,w,h)=>{
    if(p.style==='ref'){ // white frame + beige spandrel + blue glass (reference main building)
      g.fillStyle='#f4f1e9';g.fillRect(0,0,w,h);
      g.fillStyle=p.accent;g.fillRect(0,h-30,w,30);
      g.fillStyle='rgba(0,0,0,0.10)';g.fillRect(0,h-31,w,2);
      const gr=g.createLinearGradient(0,12,0,h-34);gr.addColorStop(0,'#6e7f8c');gr.addColorStop(0.45,'#38444e');gr.addColorStop(1,'#1c232a');
      g.fillStyle=gr;g.fillRect(13,12,w-26,h-46);
      g.fillStyle='#eef0f0';for(const x of [13+(w-26)/3,13+2*(w-26)/3])g.fillRect(x-1.5,12,3,h-46);g.fillRect(13,12+(h-46)*0.3,w-26,2.5);
      g.fillStyle='rgba(255,255,255,0.10)';g.fillRect(16,14,10,h-50);
      g.fillStyle='rgba(0,0,0,0.12)';g.fillRect(13,12,w-26,3);g.fillRect(0,0,3,h);
    } else {
      g.fillStyle=p.wall;g.fillRect(0,0,w,h);
      g.fillStyle=p.accent;g.fillRect(0,h-14,w,14);
      g.fillStyle='rgba(0,0,0,0.18)';g.fillRect(0,10,w,5);
      const ww=p.wide?w-16:w*0.56, wx=(w-ww)/2;
      g.fillStyle=p.frame||'#f4f1ea';g.fillRect(wx-3,22,ww+6,h-46);
      const gr=g.createLinearGradient(0,25,0,h-27);gr.addColorStop(0,p.glass);gr.addColorStop(1,'#26394a');
      g.fillStyle=gr;g.fillRect(wx,25,ww,h-52);
      g.fillStyle=p.frame||'#f4f1ea';g.fillRect(wx+ww/2-1.5,25,3,h-52);g.fillRect(wx,25+(h-52)*0.33,ww,2);
      g.fillStyle='rgba(255,255,255,0.18)';g.fillRect(wx+3,27,ww*0.18,h-56);
    }
    // weathering
    for(let i=0;i<120;i++){g.fillStyle=`rgba(0,0,0,${R(0.01,0.035)})`;g.fillRect(rnd()*w,rnd()*h,R(2,10),R(2,14));}
  });
  const em=canvasTex(512,460,(g,w,h)=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){ if(rnd()<0.66){
      g.fillStyle=rnd()<0.8?'#ffd28a':'#d6ebff';
      if(p.style==='ref')g.fillRect(i*128+13,j*115+12,102,69);else{const ww=p.wide?112:128*0.56;g.fillRect(i*128+(128-ww)/2,j*115+25,ww,63);}}}
  });
  em.repeat.set(0.25,0.25);
  const wall=new THREE.MeshStandardMaterial({map,emissiveMap:em,emissive:0xffffff,emissiveIntensity:0,roughness:0.75});
  nightMats.push(wall);
  const roof=mat(p.roof||'#cfc6b4');
  return [wall,wall,roof,roof,wall,wall];
}
const PAL={
  gct:{style:'ref',accent:'#dcc392',roof:'#cfc8bb',ledge:'#f6f3ec',plinth:'#9a8f80',wall:'#f4f1e9'},
  gce:{wall:'#e6ebee',accent:'#2b5c8c',glass:'#4a5c69',roof:'#c3c8cc',ledge:'#f3f6f8',plinth:'#7c8288'},
  hostel:{wall:'#f2e3bd',accent:'#b9965a',glass:'#55646e',roof:'#d2c6a4',ledge:'#f8eed2',plinth:'#8a7d62'},
  lib:{wall:'#dde6ea',accent:'#1f4a6b',glass:'#4f6878',roof:'#c8d0d4',ledge:'#eef3f5',plinth:'#6e7a80',wide:true,frame:'#d9e2e7'},
};
for(const k in PAL) PAL[k].mats=facadeMats(PAL[k]);
const beige=new THREE.MeshStandardMaterial({color:0xdcc28e,roughness:0.8});
const CREAM='#ecd9a4', CREAM2='#e5cf92', WHITE='#f5f1e7';
function balusters(g,x0,y0,w,h){g.fillStyle='#efe5c8';g.fillRect(x0,y0,w,h);for(let x=x0+3;x<x0+w;x+=7){g.fillStyle='#fbf8ef';g.fillRect(x,y0+4,4,h-7);g.fillStyle='rgba(90,75,45,0.35)';g.fillRect(x+4,y0+4,3,h-7);}g.fillStyle='#fbf8ef';g.fillRect(x0,y0,w,4);}
const verMap=canvasTex(128,115,(g,w,h)=>{
  g.fillStyle='#7a6e58';g.fillRect(0,0,w,h);
  g.fillStyle='#5e5444';g.fillRect(40,26,34,h-52);g.fillStyle='#4f6f86';g.fillRect(84,34,30,32);g.fillStyle='rgba(255,255,255,0.15)';g.fillRect(86,36,8,28);
  g.fillStyle='rgba(0,0,0,0.25)';g.fillRect(16,12,w-16,10);
  g.fillStyle=CREAM2;g.fillRect(0,0,w,12);
  balusters(g,16,h-40,w-16,26);
  g.fillStyle='#e3c98a';g.fillRect(0,h-14,w,14);
  g.fillStyle=WHITE;g.fillRect(0,0,16,h);g.fillStyle='rgba(0,0,0,0.12)';g.fillRect(16,0,3,h);
  for(let i=0;i<80;i++){g.fillStyle=`rgba(80,60,20,${R(0.01,0.04)})`;g.fillRect(rnd()*w,rnd()*h,R(2,8),R(2,10));}
});
const verEm=canvasTex(512,460,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(rnd()<0.7){g.fillStyle='rgba(255,214,150,0.55)';g.fillRect(i*128+18,j*115+14,108,62);g.fillStyle='#ffd590';g.fillRect(i*128+84,j*115+34,30,32);}}});verEm.repeat.set(0.25,0.25);
const sideMap=canvasTex(128,115,(g,w,h)=>{g.fillStyle=CREAM;g.fillRect(0,0,w,h);g.fillStyle='#e3c98a';g.fillRect(0,h-12,w,12);
  g.fillStyle=WHITE;g.fillRect(36,26,56,54);const gr=g.createLinearGradient(0,30,0,76);gr.addColorStop(0,'#6d93b0');gr.addColorStop(1,'#2e4a63');g.fillStyle=gr;g.fillRect(40,30,48,46);g.fillStyle=WHITE;g.fillRect(62,30,3,46);
  g.fillStyle='rgba(0,0,0,0.15)';g.fillRect(32,22,64,4);for(let i=0;i<80;i++){g.fillStyle=`rgba(80,60,20,${R(0.01,0.04)})`;g.fillRect(rnd()*w,rnd()*h,R(2,8),R(2,10));}});
const sideEm=canvasTex(512,460,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(rnd()<0.6){g.fillStyle='#ffd590';g.fillRect(i*128+40,j*115+30,48,46);}});sideEm.repeat.set(0.25,0.25);
const verMat=new THREE.MeshStandardMaterial({map:verMap,emissiveMap:verEm,emissive:0xffffff,emissiveIntensity:0,roughness:0.85});
const sideMat=new THREE.MeshStandardMaterial({map:sideMap,emissiveMap:sideEm,emissive:0xffffff,emissiveIntensity:0,roughness:0.85});
nightMats.push(verMat,sideMat);
PAL.real={mats:[sideMat,sideMat,mat('#d8cdb3'),mat('#d8cdb3'),verMat,verMat],ledge:'#f3e6c0',plinth:'#9a8a6c',wall:CREAM};
const balTex=canvasTex(128,32,(g,w,h)=>{balusters(g,0,0,w,h);});
const balMat=new THREE.MeshStandardMaterial({map:balTex,roughness:0.85});
function balRail(len,parent,x,y,z,rotY){const gg=new THREE.BoxGeometry(len,1.1,0.35);const uv=gg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/4);gg.translate(0,0.55,0);
  balTex.wrapS=THREE.RepeatWrapping;const m=new THREE.Mesh(gg,balMat);m.position.set(x,y,z);m.rotation.y=rotY||0;parent.add(m);}
const archTex=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#e8d29a';g.fillRect(0,0,w,h);g.fillStyle=WHITE;
  g.beginPath();g.moveTo(28,h-10);g.lineTo(28,120);g.arc(w/2,120,w/2-28,Math.PI,0);g.lineTo(w-28,h-10);g.closePath();g.fill();
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5f9ccc');gr.addColorStop(0.6,'#2f5f8f');gr.addColorStop(1,'#1d3d5e');g.fillStyle=gr;
  g.beginPath();g.moveTo(44,h-24);g.lineTo(44,120);g.arc(w/2,120,w/2-44,Math.PI,0);g.lineTo(w-44,h-24);g.closePath();g.fill();
  g.strokeStyle='rgba(230,240,250,0.8)';g.lineWidth=3;for(let y=170;y<h-24;y+=56){g.beginPath();g.moveTo(44,y);g.lineTo(w-44,y);g.stroke();}
  g.beginPath();g.moveTo(w/2,40);g.lineTo(w/2,h-24);g.stroke();g.fillStyle='rgba(255,255,255,0.2)';g.fillRect(56,130,18,h-170);},{repeat:false});
const archEm=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#ffdca0';g.beginPath();g.moveTo(44,h-24);g.lineTo(44,120);g.arc(w/2,120,w/2-44,Math.PI,0);g.lineTo(w-44,h-24);g.closePath();g.fill();},{repeat:false});
const archMat=new THREE.MeshStandardMaterial({map:archTex,emissiveMap:archEm,emissive:0xffffff,emissiveIntensity:0,roughness:0.4,metalness:0.2});nightMats.push(archMat);
function pavilionCap(parent,x,y,z,s=1){
  const cm=mat(CREAM2),wm=mat(WHITE),ym=mat('#e7c879');
  const c1=new THREE.Mesh(boxGeo(7.6*s,0.7,7.6*s),wm);c1.position.set(x,y,z);parent.add(c1);
  const k=new THREE.Mesh(boxGeo(4.6*s,3.2*s,4.6*s),cm);k.position.set(x,y+0.7,z);parent.add(k);
  for(const [dx,dz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,3.2*s,6),wm);p.position.set(x+dx*2.4*s,y+0.7+1.6*s,z+dz*2.4*s);parent.add(p);}
  const r=new THREE.Mesh(new THREE.ConeGeometry(3.7*s,2.4*s,4,1),ym);r.rotation.y=Math.PI/4;r.position.set(x,y+0.7+3.2*s+1.2*s,z);parent.add(r);
  const sl=new THREE.Mesh(boxGeo(5.4*s,0.35,5.4*s),ym);sl.position.set(x,y+0.7+3.2*s,z);parent.add(sl);
  const f=new THREE.Mesh(new THREE.SphereGeometry(0.45*s,8,6),ym);f.position.set(x,y+0.7+3.2*s+2.6*s,z);parent.add(f);
}
function realDecor(b,w,d,floors,{entrance=true,towers=true}={}){
  const g=b.g, top=0.9+floors*FLR;
  balRail(w,g,0,top,d/2-0.2);balRail(w,g,0,top,-d/2+0.2);balRail(d,g,w/2-0.2,top,0,Math.PI/2);balRail(d,g,-w/2+0.2,top,0,Math.PI/2);
  if(towers)for(const sx of [-1,1]){const tx=sx*(w/2-3.2);const tw=new THREE.Mesh(boxGeo(7,top+FLR,7),[sideMat,sideMat,mat('#d8cdb3'),mat('#d8cdb3'),sideMat,sideMat]);tw.position.set(tx,0,d/2-2.5);g.add(tw);
    const cor=new THREE.Mesh(boxGeo(7.6,0.5,7.6),mat(WHITE));cor.position.set(tx,top+FLR-0.4,d/2-2.5);g.add(cor);pavilionCap(g,tx,top+FLR,d/2-2.5,0.9);}
  if(entrance){const eh=top+FLR*1.4;const et=new THREE.Mesh(boxGeo(13,eh,5),mat(CREAM2));et.position.set(0,0,d/2+1);g.add(et);
    const ap=new THREE.Mesh(new THREE.PlaneGeometry(7.5,eh-3.5),archMat);ap.position.set(0,(eh-3.5)/2+0.9,d/2+3.55);g.add(ap);
    for(const sx of [-1,1]){const pl=new THREE.Mesh(boxGeo(1.4,eh,1.2),mat(WHITE));pl.position.set(sx*5.6,0,d/2+3.4);g.add(pl);}
    const cn=new THREE.Mesh(boxGeo(14.4,0.7,6),mat(WHITE));cn.position.set(0,eh,d/2+1);g.add(cn);
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(7.4,7.4,5.6,3,1),mat('#e7c879'));ped.rotation.set(Math.PI/2,0,Math.PI/2);ped.scale.set(1,1,0.42);ped.position.set(0,eh+0.7+1.6,d/2+1);g.add(ped);
    const crest=new THREE.Mesh(new THREE.CircleGeometry(1.3,20),mat('#8f262b'));crest.position.set(0,eh+2.2,d/2+3.85);g.add(crest);
    pavilionCap(g,-5.5,eh+0.7,d/2+1,0.45);pavilionCap(g,5.5,eh+0.7,d/2+1,0.45);}
  shadowAll(g);
}
function realBlock(o,decor){const b=building({...o,pal:'real',ledges:false,parapet:false,core:false,tank:false});realDecor(b,o.w,o.d,o.floors,decor||{});
  const rt=new THREE.Mesh(boxGeo(8,3,6),mat(CREAM));rt.position.set(-o.w/4,0.9+o.floors*FLR,-o.d/4);b.g.add(rt);rt.castShadow=true;
  return {...b,top:b.top+FLR*1.4+4};}


const rising=[], labels=[], footprints=[];
function building({x,z,w,d,floors,rot=0,pal='gct',tank=true,core=true,ledges=true,parapet=true,rise=true}){
  const P=PAL[pal], g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot;
  const h=floors*FLR;
  {const body=new THREE.Mesh(boxGeo(w,h,d),P.mats);body.position.y=0.9;g.add(body);}
  g.add(new THREE.Mesh(boxGeo(w+2,0.9,d+2),mat(P.plinth)));
  const lm=mat(P.ledge);
  if(ledges)for(let i=1;i<=floors;i++){const l=new THREE.Mesh(boxGeo(w+1.2,0.22,d+1.2),lm);l.position.y=0.9+i*FLR-0.8;g.add(l);}
  const top=0.9+h;
  if(parapet)for(const [px,pz,pw,pd] of [[0,d/2,w,0.3],[0,-d/2,w,0.3],[w/2,0,0.3,d],[-w/2,0,0.3,d]]){const m=new THREE.Mesh(boxGeo(pw,1.0,pd),lm);m.position.set(px,top,pz);g.add(m);}
  if(core){const c=new THREE.Mesh(boxGeo(6,3.2,6),pal==='gct'?beige:mat(P.wall));c.position.set(w/2-5,top,0);g.add(c);}
  if(tank){const t=new THREE.Mesh(boxGeo(4,1.8,3),mat('#3f5f73'));t.position.set(w/2-5,top+3.2,0);g.add(t);}
  shadowAll(g); scene.add(g); if(rise)rising.push({g,delay:Math.hypot(x,z)/420*2.2});
  const c=Math.abs(Math.cos(rot)),s=Math.abs(Math.sin(rot));
  footprints.push([x,z,(w*c+d*s)/2+6,(w*s+d*c)/2+6]);
  return {g,top:top+1,h};
}

// ---------- sky with clouds ----------
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()},cloudCol:{value:new THREE.Color()},night:{value:0},time:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(5000,48,24),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 top,hor,sunCol,sunDir,cloudCol;uniform float night,time;varying vec3 vD;
  float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
  void main(){float y=max(vD.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.55,y),.8));
  float s=max(dot(vD,normalize(sunDir)),0.);c+=sunCol*(pow(s,900.)*6.+pow(s,12.)*.35+pow(s,3.)*.12);
  vec2 uv=vD.xz/(vD.y+.12)*1.6+vec2(time*.012,time*.004);
  float cl=fbm(uv);float cov=smoothstep(.52,.80,cl)*smoothstep(.0,.18,vD.y);
  float shade=smoothstep(.5,.95,fbm(uv+vec2(.15,.1)));
  vec3 cc=mix(cloudCol,cloudCol*.72,shade)+sunCol*pow(s,6.)*.25;
  c=mix(c,cc,cov*.88);
  vec3 q=floor(vD*700.);float st=step(.9985,h3(q))*smoothstep(.05,.3,y)*night*(1.-cov);c+=vec3(st);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
sky.renderOrder=-1; scene.add(sky);

// ---------- lights ----------
const hemi=new THREE.HemisphereLight(0xdfeeff,0x6b6a4a,0.9); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,3.0); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.6;
scene.add(sun); scene.add(sun.target);

const macroGLSL=`float mh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}float mfbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*mn(p);p*=2.1;a*=.5;}return v;}`;
function macro(matl,amt=0.28,sc=0.012,tint=null){matl.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWP;\n'+macroGLSL).replace('#include <map_fragment>','#include <map_fragment>\n{float m=mfbm(vWP*'+sc.toFixed(4)+');float m2=mfbm(vWP*'+(sc*7).toFixed(4)+'+7.);diffuseColor.rgb*=mix(1.-'+amt.toFixed(2)+',1.+'+(amt*0.5).toFixed(2)+',m)*mix(0.9,1.07,m2);'+(tint?`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(${tint}),smoothstep(.58,.8,m2));`:'')+'}');};matl.needsUpdate=true;}
function signTex(lines,{bg='#7e1f24',fg='#f7e9c4',w=2048,h=256,font=[800,120],sub}={}){
  return canvasTex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(14,14,w-28,h-28);
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`${font[0]} ${font[1]}px 'IBM Plex Sans'`;
    if(sub){g.fillText(lines,w/2,h*0.42);g.font=`500 ${font[1]*0.38}px 'IBM Plex Sans'`;g.fillText(sub,w/2,h*0.78);}else g.fillText(lines,w/2,h/2+4);},{repeat:false});
}
// ---------- the real place: OpenStreetMap surroundings + campus registered to the satellite map ----------
// Frame (geo.js): origin = Google Maps pin of the Main Block (11.42024 N, 78.15765 E); x east, z south, metres.
report(0.14, 'Loading the map of the area');
let OSM = { roads: [], buildings: [], areas: [], rail: [], pois: [] };
try { const r = await fetch(opts.contextUrl || '/campus/osm-context.json'); if (r.ok) OSM = await r.json(); } catch (e) { console.warn('3D campus: map context unavailable', e); }
T('osm');
const mapLabels = [];                      // Google-Maps-style labels: {text, p:[x,y,z], kind}
const roads = [];                          // [x1,z1,x2,z2,width] segments, used to keep trees off roads
const segsOf = (pts, w) => { for (let i = 1; i < pts.length; i++) roads.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w]); };
// approximate campus outline: NH 44 frontage on the west, ponds and scrub to the north, coconut farms to the east
const CAMPUS = [[-118, -232], [40, -238], [165, -238], [300, -152], [326, -60], [326, 120], [292, 232], [215, 360], [40, 360], [-70, 360], [-80, 300], [-97, 150], [-108, -30], [-117, -140]];
const inCampus = (x, z) => pointInPoly(x, z, CAMPUS);
const nh44 = OSM.roads.filter(r => r.k === 'trunk');
const nearNH = (x, z, d) => nh44.some(r => distToPolyline(x, z, r.p) < d);

// campus roads (approximate, traced by eye from the map; to be replaced by the college's site plan)
const CROADS = [
  [[[-121, -121], [-90, -112], [-54, -98], [-10, -93], [19, -92]], 8],                                  // main entrance from NH 44
  [[[19, -172], [19, -92], [13, -60], [8, -27]], 7],                                                      // spine past the hostels
  [[[-54, -98], [-70, -72], [-76, -46], [-70, -37], [-40, -32], [8, -27], [45, -21], [80, -17], [150, -9], [206, -5]], 7], // front drive
  [[[80, -17], [83, 25], [86, 62], [86, 100], [76, 150], [68, 195], [67, 300], [68, 364]], 6.5],          // east road to the sports ground
  [[[-76, -46], [-86, 0], [-87, 80], [-84, 142]], 6],                                                     // along the College of Engineering
  [[[210, -47], [290, -29], [430, -22]], 5],                                                              // track to the farms
  [[[-80, 352], [-20, 350], [67, 352]], 6],                                                               // south road from NH 44
];
for (const [pts, w] of CROADS) segsOf(pts, w);
for (const r of OSM.roads) { const w = ROAD_W[r.k]; if (w && r.p.some(([x, z]) => Math.abs(x - 100) < 1600 && Math.abs(z - 60) < 1600)) segsOf(r.p, w + (r.k === 'trunk' ? 2 : 0)); }

// ---- ground: 12 km painted texture (field patchwork + mapped land use) blended with a detailed 1.6 km campus texture ----
const KNOWN = (x, z) => {                                         // land use near the campus, as seen on the map
  if (x > 330 && x < 820 && z > -300 && z < 330) return 'grove'; // coconut farms east of the campus
  if (z < -240 && z > -560 && x > -110 && x < 420) return 'scrub';
  if (x < -150 && x > -430 && z > -160 && z < 300) return 'plots'; // plotted layout across NH 44
  return null;
};
const cells = fieldCells(mulberry32(7), KNOWN);
const farTex = canvasTex(2048, 2048, (g, w) => paintFar(g, w, OSM, cells, mulberry32(11)), { repeat: false });
const NEAR = { x0: -700, z0: -760, size: 1600 };
const treeSpots = [];                                            // filled by the vegetation pass, painted as canopy shade
function paintNear(g, size) {
  const k = size / NEAR.size, P = (x, z) => [(x - NEAR.x0) * k, (z - NEAR.z0) * k];
  const poly = (p, fill) => { g.beginPath(); p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); g.fillStyle = fill; g.fill(); };
  const line = (p, w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.stroke(); };
  const ell = (cx, cz, rx, rz, fill) => { const [u, v] = P(cx, cz); g.beginPath(); g.ellipse(u, v, rx * k, rz * k, 0, 0, 7); g.fillStyle = fill; g.fill(); };
  const r2 = mulberry32(5);
  g.fillStyle = '#a69772'; g.fillRect(0, 0, size, size);
  for (const c of cells) {                                       // the same fields as the far texture, with furrows and tree rows
    if (c.x1 < NEAR.x0 || c.x0 > NEAR.x0 + NEAR.size || c.z1 < NEAR.z0 || c.z0 > NEAR.z0 + NEAR.size) continue;
    const cols = { dry: ['#b4a07a', '#ab9672', '#bba783'], fallow: ['#9d8d68', '#a49371'], crop: ['#82924f', '#8b9b55', '#76884a'], grove: ['#a18c68', '#9a8664'], scrub: ['#928b61', '#8b855a'], plots: ['#bcaa8b', '#b6a587'] }[c.type];
    g.fillStyle = cols[(r2() * cols.length) | 0]; const [x0, z0] = P(c.x0, c.z0), [x1, z1] = P(c.x1, c.z1); g.fillRect(x0, z0, x1 - x0, z1 - z0);
    g.strokeStyle = 'rgba(70,58,38,0.12)'; g.lineWidth = 1;
    if (c.type === 'dry' || c.type === 'crop' || c.type === 'fallow') { const vert = (c.x1 - c.x0) < (c.z1 - c.z0); for (let t = 3; t < (vert ? x1 - x0 : z1 - z0); t += 4 * k * 2.2) { g.beginPath(); if (vert) { g.moveTo(x0 + t, z0); g.lineTo(x0 + t, z1); } else { g.moveTo(x0, z0 + t); g.lineTo(x1, z0 + t); } g.stroke(); } }
    if (c.type === 'plots') { g.strokeStyle = 'rgba(235,225,200,0.55)'; g.lineWidth = 0.35 * k; for (let x = c.x0; x < c.x1; x += 12) { const [u] = P(x, 0); g.beginPath(); g.moveTo(u, z0); g.lineTo(u, z1); g.stroke(); } for (let z = c.z0; z < c.z1; z += 18) { const [, v] = P(0, z); g.beginPath(); g.moveTo(x0, v); g.lineTo(x1, v); g.stroke(); } }
    g.strokeStyle = 'rgba(80,66,44,0.35)'; g.lineWidth = 0.6 * k; g.strokeRect(x0, z0, x1 - x0, z1 - z0);
  }
  g.fillStyle = tilePattern(g, 512, (t, n) => { for (let i = 0; i < 1400; i++) { const v = r2(); t.fillStyle = v < 0.4 ? `rgba(70,60,35,${0.03 + r2() * 0.06})` : v < 0.8 ? `rgba(240,225,190,${0.03 + r2() * 0.05})` : `rgba(60,85,40,${0.05 + r2() * 0.08})`; t.fillRect(r2() * n, r2() * n, 1 + r2() * 2.5, 1 + r2() * 2.5); } });
  g.fillRect(0, 0, size, size);
  poly(CAMPUS, '#86805a');                                       // campus ground: leaf litter and grass under the trees
  g.save(); g.beginPath(); CAMPUS.forEach(([x, z], i) => { const [u, v] = P(x, z); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); g.clip();
  g.fillStyle = tilePattern(g, 256, (t, n) => { for (let i = 0; i < 700; i++) { t.fillStyle = r2() < 0.5 ? 'rgba(98,112,58,0.35)' : 'rgba(150,135,95,0.3)'; t.fillRect(r2() * n, r2() * n, 2 + r2() * 4, 2 + r2() * 4); } }); g.fillRect(0, 0, size, size); g.restore();
  poly([[95, -127], [195, -127], [195, -32], [95, -32]], '#c3ad86');            // open playground north-east of the Main Block
  poly([[-112, -186], [-66, -186], [-66, -128], [-112, -128]], '#ab9d82');      // frontage parking (gravel)
  ell(132, 290, 61, 58, '#b8a07a'); ell(132, 290, 48, 45, '#ab9670');           // sports ground (oval)
  g.strokeStyle = 'rgba(240,232,210,0.35)'; g.lineWidth = 0.4 * k; for (const r of [49, 52, 55, 58]) { const [u, v] = P(132, 290); g.beginPath(); g.ellipse(u, v, r * k, (r - 3) * k, 0, 0, 7); g.stroke(); }
  ell(33, -272, 22, 12, '#56704b'); ell(106, -287, 30, 18, '#5b744f');           // ponds north of the hostels
  poly([[-36, -24], [62, -18], [72, -6], [36, 2], [-6, -1], [-24, -10]], '#6f8f3d'); // lawns in front of the Main Block
  for (let i = 0; i < 3000; i++) { const x = -30 + r2() * 100, z = -24 + r2() * 26; if (!pointInPoly(x, z, [[-36, -24], [62, -18], [72, -6], [36, 2], [-6, -1], [-24, -10]])) continue; const [u, v] = P(x, z); g.fillStyle = r2() < 0.5 ? 'rgba(60,95,30,0.35)' : 'rgba(140,170,80,0.3)'; g.fillRect(u, v, 1.5, 3); }
  for (const r of OSM.roads) { const w = ROAD_W[r.k]; if (w) line(r.p, w + 3.5, 'rgba(176,160,126,0.9)'); }   // dusty verges
  for (const [pts, w] of CROADS) line(pts, w + 3, 'rgba(176,160,126,0.9)');
  g.fillStyle = 'rgba(40,52,26,0.32)'; for (const [x, z, s] of treeSpots) { if (x < NEAR.x0 || z < NEAR.z0 || x > NEAR.x0 + NEAR.size || z > NEAR.z0 + NEAR.size) continue; const [u, v] = P(x, z); g.beginPath(); g.arc(u, v, s * 4.2 * k, 0, 7); g.fill(); }
}
const groundMat = new THREE.MeshStandardMaterial({ map: farTex, roughness: 1 });
const groundU = { nearMap: { value: null }, nearRect: { value: new THREE.Vector4(NEAR.x0, NEAR.z0, NEAR.size, NEAR.size) } };
groundMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, groundU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWP;uniform sampler2D nearMap;uniform vec4 nearRect;\n' + macroGLSL)
    .replace('#include <map_fragment>', `
      vec4 farC = texture2D( map, vMapUv );
      vec2 nuv = (vWP - nearRect.xy) / nearRect.zw;
      vec4 nearC = texture2D( nearMap, vec2(nuv.x, 1.0 - nuv.y) );
      float edge = min(min(nuv.x, 1.0 - nuv.x), min(nuv.y, 1.0 - nuv.y)) * nearRect.z;
      diffuseColor *= mix(farC, nearC, smoothstep(0.0, 80.0, edge));
      { float m = mfbm(vWP * 0.0035); float m2 = mfbm(vWP * 0.08 + 7.0); float m3 = mfbm(vWP * 0.85 + 3.0);
        diffuseColor.rgb *= mix(0.88, 1.08, m) * mix(0.93, 1.05, m2) * mix(0.92, 1.06, m3); }`);
};
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2 * FAR, 2 * FAR), groundMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// roads
function asphalt(marked){return canvasTex(256,1024,(g,w,h)=>{g.fillStyle='#4a4a4c';g.fillRect(0,0,w,h);
  for(let i=0;i<30000;i++){const v=rnd();g.fillStyle=v<0.5?`rgba(255,255,255,${R(0.03,0.1)})`:`rgba(0,0,0,${R(0.05,0.15)})`;g.fillRect(rnd()*w,rnd()*h,R(1,2.5),R(1,2.5));}
  for(const x of [w*0.27,w*0.73]){const gr=g.createLinearGradient(x-26,0,x+26,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.5,'rgba(0,0,0,0.13)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-26,0,52,h);}
  for(let i=0;i<6;i++){g.fillStyle=`rgba(20,20,20,${R(0.05,0.12)})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,R(10,30),R(20,60),0,0,7);g.fill();}
  if(marked){g.fillStyle='#ece6cf';g.fillRect(w/2-3,0,6,h*0.45);g.fillStyle='#e9e4d0';g.fillRect(8,0,5,h);g.fillRect(w-13,0,5,h);}
  else{g.fillStyle='rgba(150,135,105,0.55)';g.fillRect(0,0,10,h);g.fillRect(w-10,0,10,h);}});}
const roadMat=new THREE.MeshStandardMaterial({map:asphalt(true),roughness:0.9,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const roadMatP=new THREE.MeshStandardMaterial({map:asphalt(false),roughness:0.92,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const kerbTex=canvasTex(64,8,(g,w,h)=>{for(let i=0;i<4;i++){g.fillStyle=i%2?'#f2f0ea':'#181818';g.fillRect(i*16,0,16,h);}});
const kerbMat=new THREE.MeshStandardMaterial({map:kerbTex,roughness:0.7});
const ctxGroup = new THREE.Group(); ctxGroup.name = 'osm-context'; ctxGroup.userData.noMerge = true; scene.add(ctxGroup);   // hidden when the Google satellite ground is on
{ const rg = roadGeometries(OSM.roads);
  if (rg.marked) { const m = new THREE.Mesh(rg.marked, roadMat); m.receiveShadow = true; ctxGroup.add(m); }
  if (rg.plain) { const m = new THREE.Mesh(rg.plain, roadMatP); m.receiveShadow = true; ctxGroup.add(m); }
  for (const r of OSM.rail) { const g = ribbon(r.p.filter(([x, z]) => Math.abs(x) < FAR - 50 && Math.abs(z) < FAR - 50), 4, 0.25, 4); if (g) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#6d6259'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a3b30'; for (let y = 0; y < h; y += 8) c.fillRect(6, y, w - 12, 4); c.fillStyle = '#9a9aa0'; c.fillRect(18, 0, 3, h); c.fillRect(w - 21, 0, 3, h); }), roughness: 0.9 })); ctxGroup.add(m); } }
  // NH 44 median (raised kerb with shrubs) between the two carriageways near the campus
  if (nh44.length >= 2) { const pts = []; for (let z = -1400; z <= 1400; z += 20) { const xs = nh44.map(r => { let best = null, bd = 1e9; for (const [x, zz] of r.p) { const d = Math.abs(zz - z); if (d < bd) { bd = d; best = x; } } return bd < 60 ? best : null; }).filter(v => v !== null); if (xs.length >= 2) pts.push([(Math.min(...xs) + Math.max(...xs)) / 2, z]); }
    if (pts.length > 2) { const g = ribbon(pts, 3.2, 0.2, 6); const m = new THREE.Mesh(g, mat('#9c9a7a')); m.receiveShadow = true; ctxGroup.add(m); G.median = pts; } }
}
// campus roads
const croadGroup = new THREE.Group(); croadGroup.name = 'campus-roads'; croadGroup.userData.noMerge = true; scene.add(croadGroup);
{ const parts = []; for (const [pts, w] of CROADS) parts.push(ribbon(pts, w, 0.07));
  const m = new THREE.Mesh(mergeGeometries(parts), roadMatP); m.receiveShadow = true; croadGroup.add(m); }

// OSM buildings around the campus (extruded footprints)
const osmFacade = canvasTex(128, 115, (g, w, h) => { g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc5b0'; g.fillRect(0, h - 12, w, 12);
  g.fillStyle = '#f6f2e9'; g.fillRect(30, 26, 68, 54); const gr = g.createLinearGradient(0, 30, 0, 76); gr.addColorStop(0, '#6c8396'); gr.addColorStop(1, '#2f4153'); g.fillStyle = gr; g.fillRect(34, 30, 60, 46);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(80,60,20,${R(0.01, 0.05)})`; g.fillRect(rnd() * w, rnd() * h, R(2, 8), R(2, 10)); } });
osmFacade.repeat.set(1 / BAY, 1 / FLR);
const osmFacadeEm = canvasTex(512, 460, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (rnd() < 0.3) { g.fillStyle = rnd() < 0.8 ? '#b88d55' : '#9fb2c4'; g.fillRect(i * 128 + 34, j * 115 + 30, 60, 46); } }); osmFacadeEm.repeat.set(1 / (4 * BAY), 1 / (4 * FLR));
const osmWall = new THREE.MeshStandardMaterial({ map: osmFacade, emissiveMap: osmFacadeEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 }); nightMats.push(osmWall);
{ const g = osmBuildingGeometry(OSM.buildings); for (const [geo, m] of [[g.roofs, mat('#cbc4b4')], [g.walls, osmWall]]) if (geo) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; ctxGroup.add(o); } }

// ---------- campus buildings (positions from the satellite map; sizes approximate; floors to be verified) ----------
function reg(g, code, name) { g.userData.code = code; if (name) NAMES[code] = name; return g; }
const NAMES = {};
// flat-roofed building on an arbitrary footprint: facade walls, plinth, roof slab, parapet
function polyBuilding({ poly, floors, pal = 'real', roof, code, name, parapet = true, floorH = FLR }) {
  const P = PAL[pal], g = new THREE.Group(), base = 0.9, top = base + floors * floorH;
  let A = 0; for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length]; A += x1 * z2 - x2 * z1; }
  const wall = (y0, y1, uvs, out) => { const pos = [], uv = [], idx = []; let acc = 0;
    for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], L = Math.hypot(bx - ax, bz - az), k = pos.length / 3;
      pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az); uv.push(acc / BAY, 0, (acc + L) / BAY, 0, (acc + L) / BAY, (y1 - y0) / floorH, acc / BAY, (y1 - y0) / floorH); acc += L;
      if (A > 0) idx.push(k, k + 2, k + 1, k, k + 3, k + 2); else idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo; };
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(wall(base, top), P.mats ? P.mats[0] : sideMat);
  add(wall(0, base), mat(P.plinth || '#9a8a6c'));
  const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))); const rg = new THREE.ShapeGeometry(sh); rg.rotateX(-Math.PI / 2); rg.translate(0, top, 0);
  add(rg, mat(roof || P.roof || '#cfc8bb'));
  if (parapet) { const pg = wall(top, top + 1.0); const m = mat(P.ledge || '#f3efe6', { side: THREE.DoubleSide }); add(pg, m); }
  scene.add(g); reg(g, code, name);
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  footprints.push([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2, (Math.max(...xs) - Math.min(...xs)) / 2 + 4, (Math.max(...zs) - Math.min(...zs)) / 2 + 4]);
  return { g, top: top + 1 };
}
// OpenStreetMap footprints of campus buildings (ODbL), shifted ~12 m E / 10 m S onto the Google satellite image
const OFF = [12, 10], osmFoot = pts => pts.map(([x, z]) => [x + OFF[0], z + OFF[1]]);
const FOOT = {
  mt_hostel: osmFoot([[134.8, -191.5], [74.3, -199.7], [69.2, -162.2], [129.7, -154.1]]),
  blk_n2: osmFoot([[70.8, -130.4], [40.6, -134.5], [37.6, -112.6], [67.8, -108.5]]),
  blk_e: osmFoot([[88.7, -12.8], [78.7, -14.1], [73.8, 22.9], [83.8, 24.2], [84.8, 16.4], [108.6, 19.5], [107.6, 26.9], [116.3, 28], [121.1, -7.8], [111.9, -9.1], [111.4, -5.2], [88.1, -8.3]]),
  blk_s: osmFoot([[51.1, 12.5], [38.9, 10.8], [38.7, 12.4], [32.7, 11.6], [32.1, 15.7], [38.2, 16.6], [37.8, 19.3], [-8, 13], [-9.8, 25.9], [26.4, 30.8], [25.4, 38.1], [34.5, 39.3], [32.3, 54.8], [45, 56.6]]),
  blk_ce: osmFoot([[272.7, -39.2], [210.8, -47.2], [205.7, -8.3], [267.5, -0.2]]),
  blk_nw: osmFoot([[26.2, -202.4], [16.9, -203.6], [16.1, -197.8], [13.5, -198.2], [12.7, -192.8], [-28, -198.4], [-27.2, -204], [-30.4, -204.4], [-29.5, -211], [-40.8, -212.5], [-46.1, -174.3], [-35.9, -172.9], [-35.1, -178.7], [-32.5, -178.4], [-31.5, -185.9], [10.9, -180.1], [9.9, -173], [12.7, -172.6], [11.7, -165.9], [21, -164.6]]),
};
const box = (x, z, w, d, floors, pal, code, name, rot = 0, extra = {}) => { const b = building({ x, z, w, d, floors, rot, pal, tank: false, core: false, ...extra }); reg(b.g, code, name); return b; };
const named = (text, x, y, z, kind = 'campus') => mapLabels.push({ text, p: [x, y, z], kind });

const mainTop = 0.9 + 4 * 3.6 + 1;
named('Main Block', 14, mainTop + 8, 6);
{ const b = polyBuilding({ poly: FOOT.blk_e, floors: 4, code: 'blk_e', name: 'Block east of the Main Block' }); }
const blkS = polyBuilding({ poly: FOOT.blk_s, floors: 5, code: 'blk_s', name: 'Block south of the Main Block' });
{ const b = polyBuilding({ poly: FOOT.mt_hostel, floors: 4, pal: 'hostel', roof: '#a44b33', code: 'mt_hostel', name: 'Mother Teresa Hostel' }); named('Mother Teresa Hostel', 114, b.top + 6, -167); }
polyBuilding({ poly: FOOT.blk_n2, floors: 3, pal: 'hostel', code: 'blk_n2', name: 'Block north of the playground' });
polyBuilding({ poly: FOOT.blk_ce, floors: 3, code: 'blk_ce', name: 'East courtyard block' });
polyBuilding({ poly: FOOT.blk_nw, floors: 4, pal: 'hostel', code: 'blk_nw', name: 'North-west block' });
{ const a = box(-60, 86, 24, 88, 4, 'gce', 'gce_main', 'Gnanamani College of Engineering', 4.9 * D2R); box(-37, 86, 17, 62, 3, 'gce', 'gce_main', null, 4.9 * D2R);
  const st = signTex('GNANAMANI COLLEGE OF ENGINEERING', { bg: '#1f4a76', fg: '#f2f6fa', w: 2048, h: 160, font: [800, 96] });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(30, 2.4), new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0 })); nightMats.push(s.material);
  s.position.set(-12.2, 0.9 + 4 * FLR - 1.2, 0); s.rotation.y = -Math.PI / 2; s.scale.set(0.7, 0.8, 1); a.g.add(s);
  named('Gnanamani College of Engineering', -62, a.top + 6, 80); }
box(56, -78, 42, 18, 2, 'hostel', 'blk_n1', 'Red-roofed block north of the Main Block', -4 * D2R, {});
box(123, -205.5, 38, 25, 3, 'hostel', 'blk_ne', 'Block north of the Mother Teresa Hostel', 7 * D2R);
{ const b = box(73, 55, 14, 30, 1, 'hostel', 'canteen', 'Canteen'); named('Canteen', 73, b.top + 4, 55); }
box(100, 83.5, 57, 21, 2, 'real', 'blk_se', 'Long block south-east of the Main Block');
const solarB = box(68, 143, 38, 52, 3, 'real', 'blk_solar', 'Block with rooftop solar panels');
box(245.5, 28.5, 33, 31, 2, 'real', 'blk_e2', 'Block east of the courtyard block');
box(302, -1, 24, 28, 1, 'gce', 'blk_blue', 'Blue-roofed building');
// single-storey sheds with sheet roofs (workshops / courts: use to be confirmed)
function shed(x, z, w, d, roofCol, code, name, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const H = 6.5;
  const wallsM = mat('#e4ddcc'); const b = new THREE.Mesh(boxGeo(w, H, d), wallsM); g.add(b);
  const rm = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c, cw, ch) => { c.fillStyle = roofCol; c.fillRect(0, 0, cw, ch); for (let i = 0; i < cw; i += 8) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(i, 0, 2, ch); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(i + 3, 0, 2, ch); } }), roughness: 0.55, metalness: 0.35 });
  rm.map.repeat.set(w / 4, 1);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.8, d / 2 / Math.cos(0.18) + 0.6), rm); p.rotation.set(-Math.PI / 2 + s * 0.18, 0, 0); p.position.set(0, H + Math.tan(0.18) * d / 4, s * d / 4); if (s < 0) p.rotation.x = -Math.PI / 2 - 0.18; g.add(p); }
  const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, Math.tan(0.18) * d / 2)]);
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), wallsM); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2, H, 0); g.add(gm); }
  shadowAll(g); scene.add(g); reg(g, code, name);
  const c = Math.abs(Math.cos(rot)), s2 = Math.abs(Math.sin(rot)); footprints.push([x, z, (w * c + d * s2) / 2 + 4, (w * s2 + d * c) / 2 + 4]);
  return g;
}
shed(274, -95.5, 75, 28, '#6f8796', 'sheds_e', 'Long sheds (east)', Math.PI / 2);
shed(260, -49, 52, 16, '#6f8796', 'sheds_e');
shed(40, 180.5, 28, 29, '#5f8a64', 'shed_s', 'Green-roofed shed');
shed(213, 33, 38, 16, '#5f8a64', 'shed_e', 'Green-roofed shed (east)');
// rooftop solar arrays (visible on the satellite image)
const solarTex = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#1d2f4d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8ea3bf'; c.lineWidth = 1; for (let i = 0; i <= w; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let j = 0; j <= h; j += 32) { c.beginPath(); c.moveTo(0, j); c.lineTo(w, j); c.stroke(); } });
const solarM = new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.25, metalness: 0.6 });
function solarRows(parent, x0, x1, zs, y) { for (const z of zs) { const L = x1 - x0, g = new THREE.BoxGeometry(L, 0.06, 1.9); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 1, uv.getY(i)); const m = new THREE.Mesh(g, solarM); m.position.set((x0 + x1) / 2, y + 0.75, z); m.rotation.x = 0.2; m.castShadow = m.receiveShadow = true; parent.add(m); } }
solarRows(solarB.g, -15, 15, [-18, -15, -12, -9], solarB.top - 1); solarRows(solarB.g, -15, 15, [8, 11, 14, 17], solarB.top - 1);

// frontage: shops by NH 44 near the entrance (approximate)
{ const shops = [[-98, -137, 9, 7], [-67, -116, 8, 6]];
  for (const [x, z, w, d] of shops) { const g = new THREE.Group(); g.position.set(x, 0, z); const b = new THREE.Mesh(boxGeo(w, 3.6, d), mat('#e9e3d6')); g.add(b);
    const aw = new THREE.Mesh(boxGeo(1.6, 0.2, d + 0.4), mat('#2f5d8a')); aw.position.set(-w / 2 - 0.7, 2.6, 0); g.add(aw); shadowAll(g); scene.add(g); footprints.push([x, z, w / 2 + 2, d / 2 + 2]); } }

// entrance arch on NH 44 (design from the street-view photograph; faces the highway)
{const g=new THREE.Group();g.position.set(-103,0,-115.5);g.rotation.y=-Math.PI/2-0.27;
 const cm=mat('#efe4cc'),mm=mat('#8f262b');
 for(const sx of [-1,1]){const p=new THREE.Mesh(boxGeo(3.6,12,3.6),cm);p.position.x=sx*8.5;g.add(p);
   const cap=new THREE.Mesh(boxGeo(4.6,0.8,4.6),mm);cap.position.set(sx*8.5,12,0);g.add(cap);
   const s=new THREE.Mesh(boxGeo(2.6,7,2.6),cm);s.position.x=sx*13.5;g.add(s);
   const sc=new THREE.Mesh(boxGeo(3.2,0.7,3.2),mm);sc.position.set(sx*13.5,7,0);g.add(sc);}
 const beam=new THREE.Mesh(boxGeo(21,3.6,3),mm);beam.position.y=12.4;g.add(beam);
 const st=signTex('GNANAMANI',{w:1024,h:256,font:[800,122],sub:'EDUCATIONAL INSTITUTIONS'});
 for(const sz of [1,-1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(19,3.2),new THREE.MeshStandardMaterial({map:st,roughness:0.6,emissive:0xffffff,emissiveMap:st,emissiveIntensity:0}));nightMats.push(p.material);p.position.set(0,14.2,sz*1.55);if(sz<0)p.rotation.y=Math.PI;g.add(p);}
 shadowAll(g);scene.add(g);footprints.push([-103,-114,6,15]);
 named('Main entrance', -103, 20, -114, 'poi');
}
// compound wall along the highway frontage (with the entrance gap)
{ const wm = mat('#e9dfc6'); const pts = [[-117, -232], [-117, -140], [-108, -30], [-97, 150], [-80, 300], [-70, 360]];
  const addW = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1); const m = new THREE.Mesh(boxGeo(l, 2.2, 0.45), wm); m.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.castShadow = m.receiveShadow = true; scene.add(m); };
  for (let i = 1; i < pts.length; i++) { const [x1, z1] = pts[i - 1], [x2, z2] = pts[i]; if (z1 < -114 && z2 > -114) { const t1 = (-124 - z1) / (z2 - z1), t2 = (-104 - z1) / (z2 - z1); addW(x1, z1, x1 + (x2 - x1) * t1, -124); addW(x1 + (x2 - x1) * t2, -104, x2, z2); } else addW(x1, z1, x2, z2); } }
named('NH 44', -150, 6, -420, 'road'); named('NH 44', -110, 6, 230, 'road'); named('NH 44', -186, 6, -1100, 'road'); named('NH 44', -40, 6, 900, 'road');
named('to Rasipuram', -160, 4, -760, 'hint'); named('to Namakkal', -20, 4, 700, 'hint');
named('Sports ground', 132, 6, 290, 'poi'); named('Playground', 145, 4, -80, 'poi');
for (const l of contextLabels(OSM)) mapLabels.push(l);

// ---------- MAIN BLOCK: chevron of three wings, from the satellite map and the aerial photograph ----------
// G+3 with open verandas (white square columns, pale-yellow parapet bands) on the north face that looks onto the lawns;
// semicircular central bay with the "MAIN BLOCK" sign; cylindrical stair drums with rows of slits; solar panels on the east wing.
const MB = new THREE.Group(); scene.add(MB); reg(MB, 'main_building', 'Main Block');
const PIECES = () => { const P = { white: [], yel: [], yel2: [], plinth: [], roof: [], ochre: [], wall: [], drum: [], solar: [] }; return P; };
const MBM = {
  white: new THREE.MeshStandardMaterial({ color: 0xebe7dc, roughness: 0.92 }),
  yel: new THREE.MeshStandardMaterial({ color: 0xe2cd86, roughness: 0.9 }),
  yel2: new THREE.MeshStandardMaterial({ color: 0xe2cd86, roughness: 0.9, side: THREE.DoubleSide }),
  plinth: new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 0.95 }),
  roof: new THREE.MeshStandardMaterial({ color: 0xcfcbc1, roughness: 0.97 }),
  ochre: new THREE.MeshStandardMaterial({ color: 0xd9b862, roughness: 0.75 }),
  solar: solarM,
};
const winTex = canvasTex(256, 220, (g, w, h) => { g.fillStyle = '#bdb6a7'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 90 : 255},${rnd() < .5 ? 80 : 250},60,${R(0.015, 0.04)})`; g.fillRect(rnd() * w, rnd() * h, R(1, 3), R(1, 3)); }
  let gr = g.createLinearGradient(0, 0, 0, 46); gr.addColorStop(0, 'rgba(40,36,30,0.55)'); gr.addColorStop(1, 'rgba(60,55,45,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, 46);
  g.fillStyle = '#a9a293'; g.fillRect(38, 58, 180, 118); g.fillStyle = '#1c2128'; g.fillRect(44, 64, 168, 106);
  gr = g.createLinearGradient(44, 64, 212, 170); gr.addColorStop(0, 'rgba(150,165,178,0.22)'); gr.addColorStop(0.55, 'rgba(60,72,84,0.05)'); gr.addColorStop(1, 'rgba(30,36,42,0)'); g.fillStyle = gr; g.fillRect(44, 64, 168, 106);
  g.fillStyle = '#a9a293'; g.fillRect(126, 64, 4, 106); g.fillRect(44, 112, 168, 3);
  gr = g.createLinearGradient(0, h - 30, 0, h); gr.addColorStop(0, 'rgba(90,78,55,0)'); gr.addColorStop(1, 'rgba(90,78,55,0.25)'); g.fillStyle = gr; g.fillRect(0, h - 30, w, 30); });
const winEm = canvasTex(256, 220, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd28a'; g.fillRect(44, 64, 168, 106); });
const mbWallM = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 }); nightMats.push(mbWallM);
const slitTex = canvasTex(128, 220, (g, w, h) => { g.fillStyle = '#e1cc87'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 120 : 255},${rnd() < .5 ? 100 : 240},60,${R(0.02, 0.05)})`; g.fillRect(rnd() * w, rnd() * h, R(1, 3), R(1, 3)); }
  g.fillStyle = '#d4bf7a'; g.fillRect(0, h - 16, w, 16); g.fillStyle = '#ece0b4'; g.fillRect(0, h - 18, w, 2);
  g.fillStyle = '#262a2e'; g.fillRect(w * 0.33, 26, w * 0.34, h - 62);
  const gr = g.createLinearGradient(w * 0.33, 0, w * 0.67, 0); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(w * 0.33, 26, w * 0.12, h - 62); });
const drumM = new THREE.MeshStandardMaterial({ map: slitTex, roughness: 0.88 });
function flushPieces(P, group) { for (const k in P) { if (!P[k].length) continue; const m = new THREE.Mesh(mergeGeometries(P[k]), k === 'wall' ? mbWallM : k === 'drum' ? drumM : MBM[k]); m.castShadow = m.receiveShadow = true; group.add(m); } }
const tiledBox = (w, h, d, tw, th) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); } return g; };
{
  const P = PIECES(), PL = 0.9, FH = 3.6, NF = 4, BW = 4.2, HW = 7, VD = 3, lv = i => PL + i * FH, ROOFY = lv(NF);
  // centre line of the chevron (west wing, central bar, east wing), surveyed from the satellite view
  const CL = [[-48, -19], [-12, 9.5], [34, 12.5], [77, -1.5]];
  const S = []; for (let i = 0; i < 3; i++) { const [ax, az] = CL[i], [bx, bz] = CL[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    S.push({ L, ux: dx / L, uz: dz / L, th: Math.atan2(-dz / L, dx / L), cx: (ax + bx) / 2, cz: (az + bz) / 2, e0: 0, e1: 0 }); }
  for (let i = 0; i < 2; i++) { const a = S[i], b = S[i + 1]; const t = Math.acos(Math.min(1, a.ux * b.ux + a.uz * b.uz)); const e = HW * Math.tan(t / 2); a.e1 = e; b.e0 = e; }
  // local frame of a wing: x' along it (centre 0), z' across (-HW = north face with the veranda, +HW = rear)
  const place = (g, s, lx, ly, lz, ry = 0) => { if (ry) g.rotateY(ry); g.translate(lx, ly, lz); g.rotateY(s.th); g.translate(s.cx, 0, s.cz); return g; };
  const toW = (s, lx, lz) => [s.cx + lx * s.ux - lz * s.uz, s.cz + lx * s.uz + lz * s.ux];
  const holes = [];                                     // stair drums and the bay interrupt the veranda
  const blocked2 = (x, z) => holes.some(([hx, hz, r]) => Math.hypot(x - hx, z - hz) < r + 0.6);
  // the semicircular bay on the central bar (front face), and the stair drums (world positions from the map)
  const BAY_X = 7, RB = 5.6; const bayC = toW(S[1], BAY_X, -HW); holes.push([bayC[0], bayC[1], RB]);
  const DRUMS = [[-21.5, -11.5, 4.7, 1.8], [48.5, -0.5, 5.8, 7.2]];   // [x, z, radius, rise above roof]
  for (const [x, z, r] of DRUMS) holes.push([x, z, r]);
  S.forEach((s, si) => {
    const xr0 = -s.L / 2 - s.e0, xr1 = s.L / 2 + s.e1, xf0 = -s.L / 2 + s.e0, xf1 = s.L / 2 - s.e1, dy = si * 0.012;
    const Wr = xr1 - xr0, mr = (xr0 + xr1) / 2, Wf = xf1 - xf0, mf = (xf0 + xf1) / 2;
    P.wall.push(place(tiledBox(Wr, ROOFY - PL, 2 * HW - VD, BW, FH), s, mr, (PL + ROOFY) / 2, VD / 2));
    P.plinth.push(place(new THREE.BoxGeometry(Wr + 0.4, PL, 2 * HW + 0.4), s, mr, PL / 2, 0));
    for (let i = 1; i <= NF; i++) P[i === NF ? 'roof' : 'white'].push(place(new THREE.BoxGeometry(Wr + 0.5, 0.34, 2 * HW + 0.5), s, mr, lv(i) - 0.17 + dy, 0));
    const ph = 1.0, py = ROOFY + ph / 2 + dy;
    P.white.push(place(new THREE.BoxGeometry(Wf + 0.5, ph, 0.24), s, mf, py, -HW - 0.13));
    P.white.push(place(new THREE.BoxGeometry(Wr + 0.5, ph, 0.24), s, mr, py, HW + 0.13));
    if (si === 0) P.white.push(place(new THREE.BoxGeometry(0.24, ph, 2 * HW + 0.5), s, xr0 - 0.13, py, 0));
    if (si === 2) P.white.push(place(new THREE.BoxGeometry(0.24, ph, 2 * HW + 0.5), s, xr1 + 0.13, py, 0));
    const n = Math.max(1, Math.round(Wf / BW));
    for (let k = 0; k <= n; k++) { if (si > 0 && k === 0) continue; const x = xf0 + k / n * Wf; const [wx, wz] = toW(s, x, -HW); if (blocked2(wx, wz)) continue; P.white.push(place(new THREE.BoxGeometry(0.5, ROOFY - PL, 0.5), s, x, (PL + ROOFY) / 2, -HW)); }
    for (let i = 1; i < NF; i++) { const y = lv(i) + 0.55; let a = null;
      for (let t = 0; t <= 200; t++) { const x = xf0 + t / 200 * Wf, [wx, wz] = toW(s, x, -HW), ok = !blocked2(wx, wz);
        if (ok && a === null) a = x; if ((!ok || t === 200) && a !== null) { const l = x - a; if (l > 0.5) P.yel.push(place(new THREE.BoxGeometry(l, 1.1, 0.26), s, (a + x) / 2, y, -HW)); a = null; } } }
    if (si === 2) for (const z of [-4.6, -2.0, 0.6, 3.2]) { const L = s.L / 2 - 4, g = tiledBox(L, 0.06, 1.9, 1, 1.9); g.rotateX(0.2); P.solar.push(place(g, s, s.L / 2 - 2 - L / 2, ROOFY + 0.8, z)); }   // rooftop solar rows
    footprints.push([s.cx, s.cz, Math.abs(s.ux) * s.L / 2 + HW + 3, Math.abs(s.uz) * s.L / 2 + HW + 3]);
  });
  // bay: inner glazed wall, curved floor plates, yellow balcony bands, round columns, crown band, steps (protrudes north)
  const half = (r, h, open = false) => new THREE.CylinderGeometry(r, r, h, 36, 1, open, -Math.PI / 2, Math.PI);
  const s1 = S[1], BZ = -HW;
  { const r0 = RB - 3.0, g = half(r0, ROOFY - PL, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(Math.PI * r0 / BW), uv.getY(i) * (ROOFY - PL) / FH); P.wall.push(place(g, s1, BAY_X, (PL + ROOFY) / 2, BZ, Math.PI)); }
  for (let i = 0; i <= NF; i++) P[i === NF ? 'roof' : 'white'].push(place(half(RB + 0.25, 0.34), s1, BAY_X, lv(i) - 0.17 + 0.02, BZ, Math.PI));
  P.plinth.push(place(half(RB + 0.3, PL), s1, BAY_X, PL / 2, BZ, Math.PI));
  for (let i = 1; i < NF; i++) { P.yel2.push(place(half(RB + 0.1, 1.1, true), s1, BAY_X, lv(i) + 0.55, BZ, Math.PI)); P.white.push(place(half(RB + 0.18, 0.12, true), s1, BAY_X, lv(i) + 1.13, BZ, Math.PI)); }
  P.yel2.push(place(half(RB + 0.1, 1.7, true), s1, BAY_X, ROOFY + 0.85, BZ, Math.PI)); P.white.push(place(half(RB + 0.2, 0.18, true), s1, BAY_X, ROOFY + 1.75, BZ, Math.PI));
  for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + k / 8 * Math.PI; P.white.push(place(new THREE.CylinderGeometry(0.32, 0.32, ROOFY - PL, 10), s1, BAY_X - Math.sin(a) * (RB - 0.35), (PL + ROOFY) / 2, BZ - Math.cos(a) * (RB - 0.35))); }
  for (let st = 1; st <= 3; st++) P.plinth.push(place(half(RB + 0.3 + st * 0.9, PL * (1 - st / 4)), s1, BAY_X, PL * (1 - st / 4) / 2, BZ, Math.PI));
  const sgT = canvasTex(512, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#3c3a33'; g.font = "600 64px 'IBM Plex Sans'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAIN BLOCK', w / 2, h / 2 + 3); }, { repeat: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.68), new THREE.MeshStandardMaterial({ map: sgT, transparent: true, roughness: 0.8 }));
  { const [sx, sz] = toW(s1, BAY_X, BZ - RB - 0.17); sign.position.set(sx, lv(1) + 0.55, sz); sign.rotation.y = s1.th + Math.PI; MB.add(sign); }
  // stair drums
  for (const [x, z, r, rise] of DRUMS) { const h = ROOFY + rise, circ = 2 * Math.PI * r; const g = new THREE.CylinderGeometry(r, r, h - PL, 36, 1, true); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(circ / 1.45), uv.getY(i) * (h - PL) / FH); g.translate(x, (h + PL) / 2, z); P.drum.push(g);
    const c1 = new THREE.CylinderGeometry(r + 0.25, r + 0.25, PL, 36); c1.translate(x, PL / 2, z); P.plinth.push(c1);
    const c2 = new THREE.CylinderGeometry(r + 0.35, r + 0.35, 0.5, 36); c2.translate(x, h + 0.2, z); P.white.push(c2);
    const c3 = new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.2, 36); c3.translate(x, h + 0.5, z); P.roof.push(c3); footprints.push([x, z, r + 2, r + 2]); }
  flushPieces(P, MB);
  // pavilions (chhatris) seen on the taller block behind the Main Block in the aerial photograph
  const Q2 = PIECES(); const bx = (k, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); Q2[k].push(g); };
  const pav = (x, y, z, s = 1) => { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx('yel', 0.6 * s, 2.6 * s, 0.6 * s, x + dx * 2.6 * s, y + 1.3 * s, z + dz * 2.6 * s);
    bx('yel', 6.4 * s, 0.5 * s, 6.4 * s, x, y + 2.85 * s, z);
    const t1 = new THREE.ConeGeometry(4.9 * s, 1.9 * s, 4, 1); t1.rotateY(Math.PI / 4); t1.translate(x, y + 4.0 * s, z); Q2.ochre.push(t1);
    bx('yel', 3.2 * s, 1.2 * s, 3.2 * s, x, y + 5.3 * s, z);
    const t2 = new THREE.ConeGeometry(2.9 * s, 1.5 * s, 4, 1); t2.rotateY(Math.PI / 4); t2.translate(x, y + 6.6 * s, z); Q2.ochre.push(t2);
    const f = new THREE.CylinderGeometry(0.05 * s, 0.18 * s, 1.3 * s, 8); f.translate(x, y + 7.9 * s, z); Q2.ochre.push(f); };
  pav(22, blkS.top - 1, 33, 1.15); pav(8, blkS.top - 1, 31, 0.6); pav(36, blkS.top - 1, 35, 0.6);
  flushPieces(Q2, blkS.g);
}
// open-frame staircase tower with overhead tank (beside the Main Block's west end, as in the photograph)
{
  const g=new THREE.Group();g.position.set(-62,0,-26);const parts=[],dark=[];const S=5.4,H=20.5,FH=3.6;
  const b=(arr,w,h,d,x,y,z,rx=0)=>{const q=new THREE.BoxGeometry(w,h,d);if(rx)q.rotateX(rx);q.translate(x,y,z);arr.push(q);};
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])b(parts,0.55,H,0.55,x*S/2,H/2,z*S/2);
  for(let y=FH;y<H;y+=FH){b(parts,S,0.45,0.4,0,y,-S/2);b(parts,S,0.45,0.4,0,y,S/2);b(parts,0.4,0.45,S,-S/2,y,0);b(parts,0.4,0.45,S,S/2,y,0);
    b(parts,S-0.6,0.22,1.2,0,y-0.1,S/2-0.9);const fl=Math.hypot(FH,S-1.6);b(dark,1.1,0.22,fl,-0.9,y-FH/2,0,Math.atan2(FH,S-1.6));}
  b(parts,S+0.6,3.2,S+0.6,0,H+1.6,0);b(parts,S+0.8,0.3,S+0.8,0,H+3.3,0);b(parts,S+0.4,0.9,S+0.4,0,0.45,0);
  const m1=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({color:0xf1eee6,roughness:0.9}));
  const m2=new THREE.Mesh(mergeGeometries(dark),new THREE.MeshStandardMaterial({color:0xd8d2c4,roughness:0.95}));
  for(const m of [m1,m2]){m.castShadow=m.receiveShadow=true;g.add(m);}scene.add(g);footprints.push([-62,-26,6,6]);reg(g,'water_tank','Staircase tower and overhead tank');
}
// keep tree-free: lawns' paths, playground, sports ground, parking, ponds
footprints.push([145, -80, 52, 50], [-89, -157, 25, 31], [132, 290, 64, 61], [33, -272, 24, 14], [106, -287, 32, 20], [14, -12, 44, 12]);
const openArea = (x, z) => (Math.hypot((x - 132) / 64, (z - 290) / 61) < 1);
const bollardTex=canvasTex(32,64,(g,w,h)=>{g.fillStyle='#f4f4f0';g.fillRect(0,0,w,h);g.fillStyle='#1b1b1b';g.fillRect(0,h*0.38,w,h*0.3);},{repeat:false});
const bollards = [], scrub = [];

// ---- realistic-proportion cars + parking ----
function carGeos(){const sh=new THREE.Shape();const P=[[-2.2,0.32],[2.15,0.32],[2.25,0.55],[2.2,0.8],[1.85,0.92],[0.85,0.98],[0.35,1.40],[-0.95,1.43],[-1.65,1.02],[-2.2,0.95],[-2.28,0.6]];
  sh.moveTo(...P[0]);for(const p of P.slice(1))sh.lineTo(...p);sh.closePath();
  const body=new THREE.ExtrudeGeometry(sh,{depth:1.62,bevelEnabled:true,bevelThickness:0.08,bevelSize:0.07,bevelSegments:2,steps:1});body.translate(0,0,-0.81);
  const gsh=new THREE.Shape();const G=[[0.8,0.99],[0.36,1.36],[-0.92,1.39],[-1.55,1.03]];gsh.moveTo(...G[0]);for(const p of G.slice(1))gsh.lineTo(...p);gsh.closePath();
  const glass=new THREE.ExtrudeGeometry(gsh,{depth:1.8,bevelEnabled:false});glass.translate(0,0,-0.9);
  const ws=[];for(const [x,z] of [[1.35,0.8],[1.35,-0.8],[-1.4,0.8],[-1.4,-0.8]]){const w=new THREE.CylinderGeometry(0.33,0.33,0.24,16);w.rotateX(Math.PI/2);w.translate(x,0.33,z);ws.push(w);}
  return {body,glass,wheels:mergeGeometries(ws)};}
const CG=carGeos();
const paintM=new THREE.MeshStandardMaterial({color:0xffffff,metalness:0.55,roughness:0.28});
const glassM=new THREE.MeshStandardMaterial({color:0x10161d,metalness:0.9,roughness:0.06});
const tyreM=new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:0.8});
const CARC=['#f4f4f2','#c9ccd0','#9aa0a6','#2b2d30','#8b1e24','#1f3a68','#f4f4f2','#d9d5cc','#b8bcc0'];
function carFleet(list){const n=list.length;const ims=[new THREE.InstancedMesh(CG.body,paintM,n),new THREE.InstancedMesh(CG.glass,glassM,n),new THREE.InstancedMesh(CG.wheels,tyreM,n)];
  const m=new THREE.Matrix4();list.forEach(([x,z,a],i)=>{m.makeRotationY(a);m.setPosition(x,0.02,z);for(const im of ims)im.setMatrixAt(i,m);ims[0].setColorAt(i,new THREE.Color(CARC[(i*7+3)%CARC.length]));});
  for(const im of ims){im.castShadow=true;im.receiveShadow=true;scene.add(im);}return ims;}
function carMesh(hex){const g=new THREE.Group();const pm=paintM.clone();pm.color.set(hex);g.add(new THREE.Mesh(CG.body,pm));g.add(new THREE.Mesh(CG.glass,glassM));g.add(new THREE.Mesh(CG.wheels,tyreM));return g;}
{ // frontage parking by the entrance (approximate)
  const cars=[];for(const x of [-74.5,-79.5])for(let z=-183;z<-134;z+=2.7)if(rnd()<0.72)cars.push([x,z,rnd()<0.5?0:Math.PI]);
  carFleet(cars);
}

function busGeo(){const a=new THREE.BoxGeometry(11,1.5,2.5);a.translate(0,1.25,0);const b=new THREE.BoxGeometry(10.6,0.95,2.52);b.translate(0.1,2.45,0);const c=new THREE.BoxGeometry(11,0.35,2.5);c.translate(0,3.08,0);
  const col=(g,hex)=>{const cc=new THREE.Color(hex);const n=g.attributes.position.count;const arr=new Float32Array(n*3);for(let i=0;i<n;i++){arr[i*3]=cc.r;arr[i*3+1]=cc.g;arr[i*3+2]=cc.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));return g;};
  const wl=[];for(const [x,z] of [[3.6,1.2],[3.6,-1.2],[-3.4,1.2],[-3.4,-1.2]]){const w=new THREE.CylinderGeometry(0.5,0.5,0.3,14);w.rotateX(Math.PI/2);w.translate(x,0.5,z);wl.push(w);}a.translate(0,0.25,0);b.translate(0,0.25,0);c.translate(0,0.25,0);
  return mergeGeometries([col(a,'#f2b705'),col(b,'#1d2a33'),col(c,'#f4f4f0'),col(mergeGeometries(wl),'#161616')]);}
const vmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.35,metalness:0.25});
const BG=busGeo();
// college buses: built in assets.js (branded, same 2×6 layout in the frontage parking)
const movers=[];   // (animated buses removed: the model is static)
const traffic=[];  // (moving highway traffic removed)

report(0.45, 'Planting trees');
// ---------- vegetation ----------
// keep trees off building faces, roads and open grounds (road segments bucketed in a 40 m grid)
const RGRID=new Map(),RC=40;for(const sg of roads){const m=sg[4]/2+10;for(let ix=Math.floor((Math.min(sg[0],sg[2])-m)/RC);ix<=Math.floor((Math.max(sg[0],sg[2])+m)/RC);ix++)for(let iz=Math.floor((Math.min(sg[1],sg[3])-m)/RC);iz<=Math.floor((Math.max(sg[1],sg[3])+m)/RC);iz++){const key=ix*100003+iz;let a=RGRID.get(key);if(!a)RGRID.set(key,a=[]);a.push(sg);}}
const NOROADS=[];
function blocked(x,z,pd=0){for(const[fx,fz,hw,hd] of footprints)if(Math.abs(x-fx)<hw+pd&&Math.abs(z-fz)<hd+pd)return true;
  for(const[x1,z1,x2,z2,wd] of (RGRID.get(Math.floor(x/RC)*100003+Math.floor(z/RC))||NOROADS)){const m=wd/2+4+pd;if(x<Math.min(x1,x2)-m||x>Math.max(x1,x2)+m||z<Math.min(z1,z2)-m||z>Math.max(z1,z2)+m)continue;
    const dx=x2-x1,dz=z2-z1,L2=dx*dx+dz*dz||1;let t=((x-x1)*dx+(z-z1)*dz)/L2;t=clamp(t,0,1);if(Math.hypot(x-(x1+dx*t),z-(z1+dz*t))<wd/2+3+pd)return true;}return false;}
T('buildings+roads');
const round=[],ashoka=[],palms=[],hedges=[],flowers=[],farmPalms=[];
const dens=(x,z)=>0.62+0.38*Math.sin(x*0.021+1.3)*Math.cos(z*0.017+0.4)+0.22*Math.sin(x*0.05+z*0.043);
// campus: dense, uneven canopy as on the satellite image
for(let i=0,n=Q.high?1700:850;i<60000&&round.length<n;i++){const x=R(-115,330),z=R(-240,365);if(!inCampus(x,z)||rnd()>dens(x,z)||blocked(x,z))continue;round.push([x,z,R(0.8,1.35)]);}
// NH 44: trees on both verges near the campus
for(const r of nh44)for(let i=1;i<r.p.length;i++){const [x1,z1]=r.p[i-1],[x2,z2]=r.p[i];if(Math.abs(z1-60)>1500)continue;const L=Math.hypot(x2-x1,z2-z1)||1,nx=-(z2-z1)/L,nz=(x2-x1)/L;
  for(let t=R(0,14);t<L;t+=R(13,22))for(const sd of [-1,1]){const d=R(10.5,15)*sd,x=x1+(x2-x1)*t/L+nx*d,z=z1+(z2-z1)*t/L+nz*d;if(rnd()<0.3||nearNH(x,z,9)||blocked(x,z,-3))continue;round.push([x,z,R(1.0,1.45)]);}}
// avenue trees along the entrance road and the front drive
for(const [pts] of [CROADS[0],CROADS[2]])for(let i=1;i<pts.length;i++){const [x1,z1]=pts[i-1],[x2,z2]=pts[i];const L=Math.hypot(x2-x1,z2-z1)||1,nx=-(z2-z1)/L,nz=(x2-x1)/L;
  for(let t=4;t<L;t+=9)for(const sd of [-1,1]){const x=x1+(x2-x1)*t/L+nx*7.2*sd,z=z1+(z2-z1)*t/L+nz*7.2*sd;if(!blocked(x,z,-5.5))ashoka.push([x,z,R(0.9,1.1)]);}}
// lawns in front of the Main Block: palms, trimmed hedges along the drive, flower beds
const LAWN=[[-36,-24],[62,-18],[72,-6],[36,2],[-6,-1],[-24,-10]];
const nearMB=(x,z)=>Math.hypot(x-18.4,z-4.5)<10||Math.hypot(x+21.5,z+11.5)<8||Math.hypot(x-48.5,z+0.5)<9;
for(let i=0,c=0;i<600&&c<18;i++){const x=R(-30,68),z=R(-22,0);if(!pointInPoly(x,z,LAWN)||nearMB(x,z)||palms.some(p=>Math.hypot(p[0]-x,p[1]-z)<7))continue;palms.push([x,z,R(0.72,0.95)]);c++;}
{const pts=CROADS[2][0];for(let i=4;i<pts.length-1;i++){const [x1,z1]=pts[i],[x2,z2]=pts[i+1];const L=Math.hypot(x2-x1,z2-z1)||1,nx=-(z2-z1)/L,nz=(x2-x1)/L,ang=Math.atan2(-(z2-z1),x2-x1);
  for(let t=1.3;t<L-1;t+=2.8){const x=x1+(x2-x1)*t/L+nx*5.6,z=z1+(z2-z1)*t/L+nz*5.6;if(pointInPoly(x,z+1,LAWN)||z>-26)hedges.push([x,z,1,ang]);}}}
for(const [bx,bz] of [[-14,-14],[30,-12],[52,-10]])for(let i=0;i<45;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());flowers.push([bx+Math.cos(a)*r*4,bz+Math.sin(a)*r*2.2,R(0.35,0.5)]);}
// coconut plantations east of the campus (rows, as on the map)
{const sp=Q.high?8.5:12;for(let x=338;x<660;x+=sp)for(let z=-228;z<262;z+=sp){const xx=x+R(-0.8,0.8),zz=z+R(-0.8,0.8);if(rnd()<0.06||blocked(xx,zz,-3))continue;farmPalms.push([xx,zz,R(0.85,1.15)]);}}
// scrub north of the hostels and in the south-east of the campus
for(let i=0;i<(Q.high?900:420);i++){const x=R(-105,430),z=R(-560,-246);if(blocked(x,z))continue;scrub.push([x,z,R(0.6,1.3)]);}
for(let i=0;i<(Q.high?400:200);i++){const x=R(150,330),z=R(100,360);if(inCampus(x,z)&&!openArea(x,z)&&!blocked(x,z))scrub.push([x,z,R(0.6,1.2)]);}
// countryside trees within ~1.8 km (beyond that the ground texture carries them)
for(let i=0,c=0,n=Q.high?1600:700;i<9000&&c<n;i++){const x=R(-1800,1900),z=R(-1800,1900);if(inCampus(x,z)||Math.hypot(x-100,z-60)<380||nearNH(x,z,14)||rnd()<0.35||blocked(x,z,-2))continue;round.push([x,z,R(0.8,1.4)]);c++;}
for(const r of round)treeSpots.push(r);for(const p of palms)treeSpots.push([p[0],p[1],0.55]);for(const p of farmPalms)treeSpots.push([p[0],p[1],0.5]);
groundU.nearMap.value=canvasTex(Q.high?4096:2048,Q.high?4096:2048,paintNear,{repeat:false});
T('ground');
function instanced(geo,material,list,cfn){const im=new THREE.InstancedMesh(geo,material,list.length);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),e=new THREE.Euler();
  list.forEach(([x,z,k,ang],i)=>{e.set(0,ang!==undefined?ang:rnd()*6.28,0);q.setFromEuler(e);s.set(k,k,k);p.set(x,0,z);m.compose(p,q,s);im.setMatrixAt(i,m);if(cfn)im.setColorAt(i,cfn(i));});
  im.castShadow=true;im.receiveShadow=true;scene.add(im);return im;}
const withAng=l=>l.map(r=>r.length>3?r:[r[0],r[1],r[2],rnd()*6.28]);
const hex2=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function alphaTex(c){const g=c.getContext('2d');const w=c.width,h=c.height;const id=g.getImageData(0,0,w,h).data;let ar=0,ag=0,ab=0,an=1;
  for(let i=0;i<id.length;i+=4)if(id[i+3]>200){ar+=id[i];ag+=id[i+1];ab+=id[i+2];an++;}ar/=an;ag/=an;ab/=an;
  const d=new Uint8Array(id.length);for(let i=0;i<id.length;i+=4){if(id[i+3]<8){d[i]=ar;d[i+1]=ag;d[i+2]=ab;d[i+3]=0;}else{d[i]=id[i];d[i+1]=id[i+1];d[i+2]=id[i+2];d[i+3]=id[i+3];}}
  const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;return t;}
function leafTexture({cols,n=3200,size=[8,4],dense=false,droop=false,res=512}){
  const c=document.createElement('canvas');c.width=c.height=res;const g=c.getContext('2d');
  const blobs=[];for(let i=0;i<8;i++)blobs.push([R(0.27,0.73)*res,R(0.27,0.73)*res,R(0.15,0.27)*res]);
  const inside=(x,y)=>dense||blobs.some(([bx,by,br])=>Math.hypot(x-bx,y-by)<br);
  if(dense){const [r,gg,b]=hex2(cols[0]);g.fillStyle=`rgb(${r*0.55|0},${gg*0.55|0},${b*0.55|0})`;g.fillRect(0,0,res,res);}
  const k=res/512;
  for(let i=0;i<n;i++){const x=rnd()*res,y=rnd()*res;if(!inside(x,y))continue;
    const sh=clamp(0.55+0.45*(1-y/res)+R(-0.2,0.2),0.4,1.15);
    const [r,gg,b]=hex2(cols[(rnd()*cols.length)|0]);g.fillStyle=`rgb(${Math.min(255,r*sh)|0},${Math.min(255,gg*sh)|0},${Math.min(255,b*sh)|0})`;
    g.save();g.translate(x,y);g.rotate(droop?R(1.3,1.85):rnd()*6.28);g.beginPath();g.ellipse(0,0,size[0]*k*R(0.7,1.25),size[1]*k*R(0.7,1.2),0,0,7);g.fill();g.restore();}
  return dense?(()=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;})():alphaTex(c);}
function foliageMat(tex,extra={}){const m=new THREE.MeshStandardMaterial({map:tex,alphaTest:0.42,side:THREE.DoubleSide,roughness:0.85,metalness:0,...extra});
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''));};return m;}
function crownGeo({rx,ry,rz,cy,cards,cs}){const parts=[];
  for(let i=0;i<cards;i++){const u=rnd()*2-1,th=rnd()*6.28,r=Math.pow(rnd(),0.4);
    const px=Math.sqrt(1-u*u)*Math.cos(th)*r*rx,py=cy+u*r*ry,pz=Math.sqrt(1-u*u)*Math.sin(th)*r*rz;
    const s=cs*R(0.8,1.25);const g=new THREE.PlaneGeometry(s,s);g.rotateX(rnd()*6.28);g.rotateY(rnd()*6.28);g.rotateZ(rnd()*6.28);g.translate(px,py,pz);
    const pos=g.attributes.position,nr=g.attributes.normal;for(let k=0;k<pos.count;k++){const v=new THREE.Vector3(pos.getX(k)/rx,(pos.getY(k)-cy)/ry+0.35,pos.getZ(k)/rz).normalize();nr.setXYZ(k,v.x,v.y,v.z);}
    parts.push(g);}
  return mergeGeometries(parts);}
function trunkGeo(h,r,nb,spread,blen){const parts=[];const t=new THREE.CylinderGeometry(r*0.55,r,h,7);t.translate(0,h/2,0);parts.push(t);
  for(let i=0;i<nb;i++){const a=i/nb*6.28+R(-0.3,0.3);const dir=new THREE.Vector3(Math.cos(a)*spread,1,Math.sin(a)*spread).normalize();const b=new THREE.CylinderGeometry(r*0.22,r*0.42,blen,5);b.translate(0,blen/2,0);
    b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir));b.translate(0,h*R(0.8,0.95),0);parts.push(b);}
  return mergeGeometries(parts);}
const leafA=leafTexture({cols:['#355a1f','#3f6826','#4a752d','#2f521b','#567f35','#3a6123']});
const leafB=leafTexture({cols:['#3f6a24','#4a772b','#558233','#365e1f','#5f8a3a'],size:[6,3]});
const leafC=leafTexture({cols:['#24461a','#2e5520','#3a6527','#1d3a14','#45722c'],size:[11,3],droop:true});
const leafD=leafTexture({cols:['#6f7a3a','#7d8a45','#5e6e31','#8d9455'],size:[6,3]});
const RAIN={tr:trunkGeo(4.2,0.42,4,1.3,3.4),cr:crownGeo({rx:5,ry:2.7,rz:5,cy:7.0,cards:46,cs:3.8})};
const NEEM={tr:trunkGeo(3.4,0.32,3,0.8,2.6),cr:crownGeo({rx:3.4,ry:3.1,rz:3.4,cy:6.2,cards:36,cs:3.1})};
const FARC=crownGeo({rx:3.6,ry:3,rz:3.6,cy:6.2,cards:14,cs:4.6});
const ASH={tr:trunkGeo(1.6,0.2,0,0,0),cr:crownGeo({rx:1.7,ry:5.2,rz:1.7,cy:6.4,cards:30,cs:2.6})};
const BUSH=crownGeo({rx:1.5,ry:0.9,rz:1.5,cy:0.85,cards:10,cs:1.7});
const barkM=new THREE.MeshStandardMaterial({color:0x5a4634,roughness:1});
const tintF=()=>new THREE.Color(R(0.9,1.08),R(0.9,1.04),R(0.7,0.9));
const nearT=[],farT=[];for(const r of round){if(inCampus(r[0],r[1])||Math.hypot(r[0]-100,r[1]-60)<650)nearT.push(r);else farT.push(r);}
const rainL=withAng(nearT.filter((_,i)=>i%2==0)), neemL=withAng(nearT.filter((_,i)=>i%2==1)), farL=withAng(farT), ashL=withAng(ashoka);
instanced(RAIN.tr,barkM,rainL);instanced(RAIN.cr,foliageMat(leafA),rainL,tintF);
instanced(NEEM.tr,barkM,neemL);instanced(NEEM.cr,foliageMat(leafB),neemL,tintF);
instanced(NEEM.tr,barkM,farL);instanced(FARC,foliageMat(leafA),farL,tintF);
instanced(ASH.tr,barkM,ashL);instanced(ASH.cr,foliageMat(leafC),ashL,tintF);
// coconut palms
{const fc=document.createElement('canvas');fc.width=512;fc.height=128;const g=fc.getContext('2d');
 for(let x=6;x<500;x+=5){const l=(1-Math.abs(x/500-0.45)*1.2)*58;for(const s of [-1,1]){const sh=R(0.75,1.1);g.strokeStyle=`rgb(${(92*sh)|0},${(128*sh)|0},${(52*sh)|0})`;g.lineWidth=2.6;g.beginPath();g.moveTo(x,64);g.lineTo(x+16,64+s*l*R(0.85,1));g.stroke();}}
 g.strokeStyle='#8a8a4a';g.lineWidth=4;g.beginPath();g.moveTo(0,64);g.lineTo(512,64);g.stroke();
 const frondTex=alphaTex(fc);
 const curve=new THREE.CatmullRomCurve3([[0,0,0],[0.25,3,0],[0.6,6.5,0.05],[0.75,9.6,0]].map(a=>new THREE.Vector3(...a)));
 const tr=new THREE.TubeGeometry(curve,6,0.2,5,false);
 const fr=[];for(let i=0;i<10;i++){const L=R(5,6.3);const f=new THREE.PlaneGeometry(L,1.9,5,1);f.translate(L/2,0,0);f.rotateX(-Math.PI/2);
   const pp=f.attributes.position;const lift=R(0.35,0.6);for(let k=0;k<pp.count;k++){const x=pp.getX(k);pp.setY(k,lift*x-0.085*x*x);}
   f.rotateY(i/10*Math.PI*2+R(-0.15,0.15));f.translate(0.75,9.6,0);const n=f.attributes.normal;for(let k=0;k<n.count;k++)n.setXYZ(k,0,1,0);fr.push(f);}
 const pl=withAng(palms);
 instanced(tr,new THREE.MeshStandardMaterial({color:0x8a7a64,roughness:1}),pl);
 instanced(mergeGeometries(fr),foliageMat(frondTex),pl,tintF);
 // plantation palms: four-sided trunk and seven single-strip fronds (~40 triangles each)
 if(farmPalms.length){const tr2=new THREE.CylinderGeometry(0.16,0.24,9.6,4,1);tr2.translate(0,4.8,0);const fr2=[];
   for(let i=0;i<7;i++){const L=R(5,6);const f=new THREE.PlaneGeometry(L,1.8,2,1);f.translate(L/2,0,0);f.rotateX(-Math.PI/2);const pp=f.attributes.position;const lift=R(0.35,0.55);for(let k=0;k<pp.count;k++){const x=pp.getX(k);pp.setY(k,lift*x-0.09*x*x);}
     f.rotateY(i/7*Math.PI*2+R(-0.2,0.2));f.translate(0,9.6,0);const n=f.attributes.normal;for(let k=0;k<n.count;k++)n.setXYZ(k,0,1,0);fr2.push(f);}
   const fp=withAng(farmPalms);instanced(tr2,new THREE.MeshStandardMaterial({color:0x8a7a64,roughness:1}),fp);instanced(mergeGeometries(fr2),foliageMat(frondTex),fp,tintF);}
 }
// trimmed hedges (aligned)
{const hedgeTex=leafTexture({cols:['#3d6b22','#4b7b2a','#2f5a1c','#5a8a33'],dense:true,size:[6,3],n:9000,res:256});
 const hg=new THREE.BoxGeometry(2.8,1.0,1.2);hg.translate(0,0.5,0);
 instanced(hg,new THREE.MeshStandardMaterial({map:hedgeTex,roughness:0.95}),hedges);}
// roadside bollards + scrub
{const bg=new THREE.CylinderGeometry(0.22,0.24,1.0,10);bg.translate(0,0.5,0);instanced(bg,new THREE.MeshStandardMaterial({map:bollardTex,roughness:0.7}),bollards);
 instanced(BUSH,foliageMat(leafD),withAng(scrub),tintF);}
T('vegetation');
// street lamps
const lampPos=[];
for(const [pts] of [CROADS[0],CROADS[1],CROADS[2],CROADS[3]])for(let i=1;i<pts.length;i++){const [x1,z1]=pts[i-1],[x2,z2]=pts[i];const L=Math.hypot(x2-x1,z2-z1)||1,nx=-(z2-z1)/L,nz=(x2-x1)/L;
  for(let t=6;t<L;t+=24){const x=x1+(x2-x1)*t/L+nx*5.4,z=z1+(z2-z1)*t/L+nz*5.4;if(!footprints.some(([fx,fz,hw,hd])=>Math.abs(x-fx)<hw-5&&Math.abs(z-fz)<hd-5))lampPos.push([x,z]);}}
{const pg=new THREE.CylinderGeometry(0.08,0.12,7,5);pg.translate(0,3.5,0);instanced(pg,mat('#555'),lampPos.map(([x,z])=>[x,z,1]));}
const glowTex=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(0.25,'rgba(255,200,120,0.6)');gr.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},{repeat:false});
const gpos=new Float32Array(lampPos.length*3);lampPos.forEach(([x,z],i)=>{gpos[i*3]=x;gpos[i*3+1]=7.2;gpos[i*3+2]=z;});
const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gpos,3));
const glowMat=new THREE.PointsMaterial({map:glowTex,size:12,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,fog:true});
scene.add(new THREE.Points(gg,glowMat));

// distant hills on the horizon: the Kolli Hills rise to the south-east (~26 km away); lower hills elsewhere
{const g=new THREE.BufferGeometry();const pos=[];const N=360,r=5600;
 const hgt=a=>{const az=((a*180/Math.PI+90)%360+360)%360;const d=(c,w)=>{let x=Math.abs(az-c);x=Math.min(x,360-x);return Math.exp(-(x*x)/(2*w*w));};
   const n=0.5+0.5*Math.sin(a*23.0)*Math.sin(a*7.0+1.0);return 30+40*n+255*d(128,15)*(0.86+0.14*Math.sin(a*41))+80*d(104,7)+115*d(318,20)*(0.8+0.2*Math.sin(a*29))+55*d(22,11);};
 for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;const p=(a,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
  pos.push(...p(a0,0),...p(a1,0),...p(a1,hgt(a1)),...p(a0,0),...p(a1,hgt(a1)),...p(a0,hgt(a0)));}
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x7f98a8,side:THREE.DoubleSide,fog:true}));scene.add(m);G.__hills=m;}
// village houses: procedural, placed only where OpenStreetMap maps a village, hamlet or residential area
{const hs=villageHouses(OSM,mulberry32(23),(x,z)=>inCampus(x,z)||Math.hypot(x-100,z-60)<340||nearNH(x,z,15),Q.high?2600:1300);
 if(hs.length){
  const houseTex=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='rgba(40,50,60,0.75)';c.fillRect(8,22,14,16);c.fillRect(42,22,14,16);c.fillStyle='rgba(90,70,50,0.7)';c.fillRect(27,30,10,34);c.fillStyle='rgba(0,0,0,0.12)';c.fillRect(0,0,w,5);},{repeat:false});
  const wallMH=new THREE.MeshStandardMaterial({map:houseTex,roughness:0.9}),roofMH=new THREE.MeshStandardMaterial({color:0xd9d3c6,roughness:0.95});
  const wg=new THREE.BoxGeometry(1,1,1);wg.translate(0,0.5,0);
  const im=new THREE.InstancedMesh(wg,[wallMH,wallMH,roofMH,roofMH,wallMH,wallMH],hs.length);
  const tiled=hs.filter(h=>h[7]);const rg=new THREE.ConeGeometry(Math.SQRT1_2,1,4);rg.rotateY(Math.PI/4);rg.translate(0,0.5,0);
  const ir=new THREE.InstancedMesh(rg,new THREE.MeshStandardMaterial({color:0xa9583a,roughness:0.85}),Math.max(1,tiled.length));
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),e=new THREE.Euler(),col=['#f1e6cf','#e8d9b8','#d9e6ea','#f3d6c8','#efe9dc','#e6d3e8'].map(h=>new THREE.Color(h));let k=0;
  hs.forEach(([x,z,w,d,h,rot,ci,t],i)=>{e.set(0,rot,0);q.setFromEuler(e);s.set(w,h,d);p.set(x,0,z);m.compose(p,q,s);im.setMatrixAt(i,m);im.setColorAt(i,col[ci]);
    if(t){s.set(w*1.1,1.9,d*1.1);p.set(x,h,z);m.compose(p,q,s);ir.setMatrixAt(k++,m);}});
  ir.count=k;im.receiveShadow=true;ctxGroup.add(im);ctxGroup.add(ir);}}

report(0.75, 'Finishing materials');
T('people+lamps');
// ---------- PBR detail for facades (roughness/metal + relief normal maps) ----------
function pbrFrom(w,h,maskDraw,heightDraw,str=3){
  const mc=document.createElement('canvas');mc.width=w;mc.height=h;const g=mc.getContext('2d');g.fillStyle='rgb(255,218,0)';g.fillRect(0,0,w,h);g.fillStyle='rgb(255,20,214)';maskDraw(g,w,h);
  const orm=new THREE.CanvasTexture(mc);orm.wrapS=orm.wrapT=THREE.RepeatWrapping;
  const hc=document.createElement('canvas');hc.width=w;hc.height=h;const hg=hc.getContext('2d');hg.fillStyle='rgb(150,150,150)';hg.fillRect(0,0,w,h);heightDraw(hg,w,h);
  const d=hg.getImageData(0,0,w,h).data;const Hh=(x,y)=>d[(((y+h)%h)*w+((x+w)%w))*4]/255;
  const o=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(Hh(x+1,y)-Hh(x-1,y))*str,dy=(Hh(x,y+1)-Hh(x,y-1))*str;const nx=-dx,ny=dy,nz=1,l=Math.hypot(nx,ny,nz);const k=((h-1-y)*w+x)*4;
    o[k]=(nx/l*0.5+0.5)*255;o[k+1]=(ny/l*0.5+0.5)*255;o[k+2]=(nz/l*0.5+0.5)*255;o[k+3]=255;}
  const nrm=new THREE.DataTexture(o,w,h,THREE.RGBAFormat);nrm.wrapS=nrm.wrapT=THREE.RepeatWrapping;nrm.generateMipmaps=true;nrm.minFilter=THREE.LinearMipmapLinearFilter;nrm.magFilter=THREE.LinearFilter;nrm.needsUpdate=true;
  return {orm,nrm};}
function applyPBR(m,p,ns=1){m.roughnessMap=p.orm;m.metalnessMap=p.orm;m.roughness=1;m.metalness=1;m.normalMap=p.nrm;m.normalScale=new THREE.Vector2(ns,ns);m.emissiveIntensity=0;m.needsUpdate=true;}
const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
applyPBR(PAL.gct.mats[0],pbrFrom(128,115,(g,w,h)=>g.fillRect(13,12,w-26,h-46),(g,w,h)=>{rect(g,'rgb(175,175,175)',0,h-30,w,30);rect(g,'rgb(60,60,60)',13,12,w-26,h-46);rect(g,'rgb(110,110,110)',13+(w-26)/3-1.5,12,3,h-46);rect(g,'rgb(110,110,110)',13+2*(w-26)/3-1.5,12,3,h-46);rect(g,'rgb(205,205,205)',0,0,3,h);}));
applyPBR(verMat,pbrFrom(128,115,(g,w,h)=>g.fillRect(84,34,30,32),(g,w,h)=>{rect(g,'rgb(40,40,40)',16,12,w-16,h-26);rect(g,'rgb(160,160,160)',16,h-40,w-16,26);rect(g,'rgb(212,212,212)',0,0,16,h);rect(g,'rgb(190,190,190)',0,0,w,12);rect(g,'rgb(190,190,190)',0,h-14,w,14);rect(g,'rgb(25,25,25)',84,34,30,32);},4));
applyPBR(sideMat,pbrFrom(128,115,(g,w,h)=>g.fillRect(40,30,48,46),(g,w,h)=>{rect(g,'rgb(180,180,180)',36,26,56,54);rect(g,'rgb(60,60,60)',40,30,48,46);rect(g,'rgb(185,185,185)',32,22,64,4);}));
for(const k of ['hostel','lib']){const P=PAL[k];const ww=P.wide?112:128*0.56,wx=(128-ww)/2;applyPBR(P.mats[0],pbrFrom(128,115,(g,w,h)=>g.fillRect(wx,25,ww,h-52),(g,w,h)=>{rect(g,'rgb(180,180,180)',wx-3,22,ww+6,h-46);rect(g,'rgb(60,60,60)',wx,25,ww,h-52);rect(g,'rgb(185,185,185)',0,10,w,5);}));}
archMat.roughness=0.12;archMat.metalness=0.6;archMat.emissiveIntensity=0;
for(const m of nightMats)m.emissiveIntensity=0;

// ---------- lighting: the real sun for the campus location and time (see geo.js) ----------
scene.environmentIntensity=0.55;
hemi.intensity=0.32;
const C3=h=>new THREE.Color(h);
const SKYK=[[-18,'#040812','#0b1224'],[-10,'#0f1934','#26293f'],[-5,'#213358','#8d6466'],[-1,'#3d5582','#e09872'],[4,'#6584b0','#f0b88e'],[12,'#86a8cc','#e2e2dc'],[25,'#8fb0d0','#dfe5ea']].map(([e,t,h])=>[e,C3(t),C3(h)]);
const _c1=new THREE.Color(),_c2=new THREE.Color(),_c3=new THREE.Color();
const moonDir=new THREE.Vector3(...sunVector(205,55));
const sunState={date:new Date(),live:true,az:0,el:0};
function skyAt(el,key,out){const i=key==='top'?1:2;if(el<=SKYK[0][0])return out.copy(SKYK[0][i]);
  for(let k=1;k<SKYK.length;k++)if(el<=SKYK[k][0]){const a=SKYK[k-1],b=SKYK[k];return out.copy(a[i]).lerp(b[i],(el-a[0])/(b[0]-a[0]));}
  return out.copy(SKYK[SKYK.length-1][i]);}
function applySun(az,el){
  const sv=new THREE.Vector3(...sunVector(az,el));
  const day=smooth(-6,6,el),lit=smooth(-1.5,10,el),warm=1-smooth(3,28,el),night=1-smooth(-12,-4,el);
  skyAt(el,'top',skyU.top.value);skyAt(el,'hor',skyU.hor.value);
  skyU.sunCol.value.set('#fff4e4').lerp(_c2.set('#ff8f4f'),warm);
  skyU.cloudCol.value.set('#f4f6f8').lerp(_c2.set('#e6a68c'),warm*0.85).lerp(_c3.set('#1b2232'),1-day);
  skyU.night.value=night;skyU.sunDir.value.copy(sv);
  scene.fog.color.copy(skyU.hor.value).lerp(skyU.top.value,0.45*(1-day)).lerp(_c2.set('#d8dcdb'),0.3*day);
  hemi.color.set('#e4e8ea').lerp(_c2.set('#33415f'),1-day);hemi.groundColor.set('#6f6a55').lerp(_c2.set('#18161a'),1-day);
  hemi.intensity=0.09+0.23*day;scene.environmentIntensity=0.05+0.5*day;
  G.__hills.material.color.set('#a3b4bf').lerp(_c2.set('#c99c8c'),warm*day*0.6).lerp(_c3.set('#141b2c'),1-day);
  let dir;
  if(el>-1.5){dir=sv;sun.color.set('#fff1e0').lerp(_c2.set('#ff9a58'),warm);sun.intensity=2.9*Math.pow(lit,0.8);}
  else{dir=moonDir;sun.color.set('#9fb4dc');sun.intensity=0.2*night;}
  renderer.toneMappingExposure=0.88+0.32*(1-day);
  glowMat.opacity=1-smooth(-5,3,el);
  const em=2.6*(1-smooth(-5,7,el));for(const mm of nightMats)mm.emissiveIntensity=em;
  if(G.gsat)G.gsat.setDaylight(day);
  RZ.el=el;RZ.day=day;RZ.sunCol.copy(sun.color).multiplyScalar(el>-1.5?1:0);
  if(RZ.env){sky.position.set(0,0,0);scene.environment=RZ.env.update(day);scene.environmentIntensity=0.08+0.62*day;}
  RZ.water?.setSun(el>-1.5?sv:moonDir,_c2.copy(sun.color).multiplyScalar(el>-1.5?1:0.25));
  RZ.parts?.set(day,night,renderer.getPixelRatio());
  if(RZ.grade){const u=RZ.grade.uniforms;u.warm.value=warm*day;u.sat.value=1.04+0.06*day;u.contrast.value=1.04;u.lift.value.setRGB(0.004,0.006,0.014).multiplyScalar(1-day);u.vignette.value=0.2+0.1*(1-day);}
  return dir;
}
const SD=new THREE.Vector3(0.52,0.72,0.58).normalize();   // fixed sun for the illustrative interiors
function setSunTime(date){   // a Date → that moment; null → follow the real clock (re-checked every minute)
  sunState.live=!date;sunState.date=date?new Date(date):new Date();
  const p=sunPosition(sunState.date);sunState.az=p.azimuth;sunState.el=p.elevation;
  fitShadow(applySun(p.azimuth,p.elevation));invalidate();
  emit('onSun',{date:sunState.date,live:sunState.live,azimuth:p.azimuth,elevation:p.elevation});
}
sun.shadow.mapSize.set(Q.high?4096:2048,Q.high?4096:2048); sun.shadow.bias=-0.0006; sun.shadow.normalBias=Q.high?0.8:1.4;
// one static shadow map covering the whole campus (re-rendered only when the sun changes)
const SH_C=new THREE.Vector3(100,0,62), SH_HALF=345;
function fitShadow(sd){ sun.target.position.copy(SH_C); sun.position.copy(SH_C).addScaledVector(sd,1500); sun.target.updateMatrixWorld();
  const sc=sun.shadow.camera; sc.left=-SH_HALF; sc.right=SH_HALF; sc.top=SH_HALF; sc.bottom=-SH_HALF; sc.near=700; sc.far=2400; sc.updateProjectionMatrix(); renderer.shadowMap.needsUpdate=true; }


// ---------- camera helpers & guided tour ----------
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ease=u=>0.7*u+0.3*(1-Math.cos(Math.PI*u))/2;
const lin=(a,b,u)=>a.clone().lerp(b,ease(u));
const TOUR=[
 {sec:'01',title:'The campus beside NH 44',dur:9,dip:1,fn:u=>{const a=(205+60*ease(u))*D2R;return [V(90+Math.cos(a)*720,390,40+Math.sin(a)*720),V(80,0,30)];}},
 {sec:'02',title:'Main entrance from NH 44',dur:6,dip:1,fn:u=>[lin(V(-152,3.2,-128),V(-131,2.8,-123),u),lin(V(-103,9,-116),V(-100,8.5,-115),u)]},
 {sec:'03',title:'Entrance road',dur:7,dip:1,fn:u=>[lin(V(-108,1.7,-117),V(-22,1.7,-95),u),lin(V(-50,3,-97),V(20,5,-70),u)]},
 {sec:'04',title:'Main Block',dur:8,dip:1,fn:u=>{const a=(-125+70*ease(u))*D2R;return [V(16+Math.cos(a)*98,26,2+Math.sin(a)*98),V(16,9,4)];}},
 {sec:'05',title:'Gnanamani College of Engineering',sub:'Beside NH 44',dur:6,dip:1,fn:u=>[lin(V(-175,32,20),V(-170,32,150),u),lin(V(-62,10,55),V(-55,10,115),u)]},
 {sec:'06',title:'Hostels',sub:'Mother Teresa Hostel',dur:6,dip:1,fn:u=>[lin(V(40,48,-305),V(190,48,-295),u),V(114,8,-167)]},
 {sec:'07',title:'Sports ground',dur:6,dip:1,fn:u=>[lin(V(10,70,190),V(260,70,190),u),V(132,0,290)]},
 {sec:'08',title:'The neighbourhood',sub:'Villages, farms and NH 44',dur:8,dip:1,fn:u=>[lin(V(-1000,760,1250),V(-700,980,900),u),V(100,0,40)]},
 {sec:'09',title:'Top view, north up',dur:6,dip:1,top:1,fn:u=>[lin(V(100,1150,60.5),V(100,980,60.5),u),V(100,0,60)]},
];
T('pbr+lighting');
report(0.85, 'Lighting');
// ---------- post ----------
// neutral environment generated in code: no download, and no colour cast on the white plaster (the old park HDRI tinted it violet)
const pmrem=new THREE.PMREMGenerator(renderer);
// environment map generated from the live sky (sun-driven), so reflections and ambient light follow the time of day
RZ.env=skyEnvironment(renderer,sky.material);
const envTex=new THREE.Color(0xd3dde4);   // interiors: pale overcast sky seen through the windows
T('env-exr+pmrem');
const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4});
const composer=new EffectComposer(renderer,rt);
const ao=new N8AOPass(scene,camera,W,H);Object.assign(ao.configuration,{aoRadius:3,distanceFalloff:1.0,intensity:2.2,halfRes:false,aoSamples:16,denoiseSamples:8,gammaCorrection:false});
composer.addPass(ao);
RZ.rays=new GodRaysPass(renderer,scene,camera,[sky]);RZ.rays.setSize(W,H);composer.addPass(RZ.rays);
const outPass=new OutputPass();composer.addPass(outPass);
RZ.grade=makeGradePass();composer.addPass(RZ.grade);
// moving frames on high quality: same tone mapping and grade, without the AO / light-shaft passes
const moveComposer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4}));
moveComposer.addPass(new RenderPass(scene,camera));moveComposer.addPass(new OutputPass());moveComposer.addPass(RZ.grade);

// ================= INTERIORS (illustrative) =================
const IS={}, BUILD={};     // interior scenes, built on first entry (keeps start-up fast)
const fans=[];
const woodTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8a5a33';g.fillRect(0,0,w,h);for(let i=0;i<140;i++){g.strokeStyle=`rgba(${R(40,90)|0},${R(20,45)|0},10,${R(0.12,0.35)})`;g.lineWidth=R(0.5,2.5);g.beginPath();const y=rnd()*h;g.moveTo(0,y);for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*0.03+i)*R(1,4));g.stroke();}});
const woodM=new THREE.MeshStandardMaterial({map:woodTex,roughness:0.55});
const lightWoodTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#c29a6b';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){g.strokeStyle=`rgba(120,80,40,${R(0.1,0.25)})`;g.lineWidth=R(0.5,2);g.beginPath();const y=rnd()*h;g.moveTo(0,y);for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*0.04+i)*R(1,3));g.stroke();}});
const lwoodM=new THREE.MeshStandardMaterial({map:lightWoodTex,roughness:0.5});
const steelM=new THREE.MeshStandardMaterial({color:0x5c6168,metalness:0.7,roughness:0.35});
const greySteelM=new THREE.MeshStandardMaterial({color:0x8d939a,metalness:0.55,roughness:0.4});
function tileMat(c1='#e7e2d8',c2='#d9d3c7',sz=0.6,rough=0.22){const t=canvasTex(256,256,(g,w,h)=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){const k=R(0.96,1.03);const [r,gg,b]=hex2(rnd()<0.5?c1:c2);g.fillStyle=`rgb(${r*k|0},${gg*k|0},${b*k|0})`;g.fillRect(i*128,j*128,128,128);
  for(let n=0;n<500;n++){g.fillStyle=`rgba(0,0,0,${R(0.01,0.04)})`;g.fillRect(i*128+rnd()*128,j*128+rnd()*128,R(2,8),R(1,3));}}g.fillStyle='rgba(90,85,75,0.6)';for(let k=0;k<=2;k++){g.fillRect(k*128-1,0,2,h);g.fillRect(0,k*128-1,w,2);}});
  return {m:new THREE.MeshStandardMaterial({map:t,roughness:rough,metalness:0.05}),t,sz:sz*2};}
function wallM(c){const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<4000;i++){g.fillStyle=`rgba(0,0,0,${R(0.005,0.025)})`;g.fillRect(rnd()*w,rnd()*h,R(1,4),R(1,4));}});t.repeat.set(4,2);return new THREE.MeshStandardMaterial({map:t,roughness:0.9});}
const glassPaneM=new THREE.MeshStandardMaterial({color:0xcfe6f2,metalness:0.2,roughness:0.05,transparent:true,opacity:0.12,depthWrite:false});
function B(S,w,h,d,m,x,y,z,ry=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=true;o.receiveShadow=true;S.add(o);return o;}
function geoBox(w,h,d,x,y,z){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return g;}
function geoCyl(r,h,x,y,z,seg=8){const g=new THREE.CylinderGeometry(r,r,h,seg);g.translate(x,y,z);return g;}
function inst(S,geo,m,list){const im=new THREE.InstancedMesh(geo,m,list.length);const mm=new THREE.Matrix4();list.forEach((p,i)=>{mm.makeRotationY(p[3]||0);mm.setPosition(p[0],p[1]||0,p[2]);im.setMatrixAt(i,mm);if(p[4])im.setColorAt(i,p[4]);});im.castShadow=true;im.receiveShadow=true;S.add(im);return im;}
function makeRoom(S,{w,d,h,wall='#efe8d8',dado='#d8cdb4',floor,ceil='#f5f3ee',nWin=4,winW=2.0,winH=1.7,sill=0.9}){
  const fg=new THREE.PlaneGeometry(w,d);const uv=fg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/floor.sz,uv.getY(i)*d/floor.sz);
  const fl=new THREE.Mesh(fg,floor.m);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;S.add(fl);
  const ce=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(ceil));ce.rotation.x=Math.PI/2;ce.position.y=h;S.add(ce);
  const wm=wallM(wall),dm=mat(dado,{roughness:0.6});
  B(S,0.2,h,d,wm,-w/2,h/2,0);B(S,w,h,0.2,wm,0,h/2,-d/2);B(S,w,h,0.2,wm,0,h/2,d/2);
  B(S,0.05,1.1,d-0.2,dm,-w/2+0.12,0.55,0);B(S,w-0.4,1.1,0.05,dm,0,0.55,-d/2+0.12);B(S,w-0.4,1.1,0.05,dm,0,0.55,d/2-0.12);
  // window wall (+x)
  const x=w/2;B(S,0.2,sill,d,wm,x,sill/2,0);const top=h-sill-winH;B(S,0.2,top,d,wm,x,sill+winH+top/2,0);
  const sp=d/nWin;for(let i=0;i<=nWin;i++){const zc=-d/2+i*sp;const pw=(sp-winW);if(i==0||i==nWin){B(S,0.2,winH,pw/2,wm,x,sill+winH/2,zc+(i==0?pw/4:-pw/4));}else B(S,0.2,winH,pw,wm,x,sill+winH/2,zc);}
  for(let i=0;i<nWin;i++){const zc=-d/2+sp/2+i*sp;const gp=new THREE.Mesh(new THREE.PlaneGeometry(winW,winH),glassPaneM);gp.position.set(x-0.02,sill+winH/2,zc);gp.rotation.y=-Math.PI/2;S.add(gp);
    const fm=mat('#f2f2ee');B(S,0.08,winH,0.06,fm,x-0.05,sill+winH/2,zc);B(S,0.08,0.06,winW,fm,x-0.05,sill+winH*0.62,zc);B(S,0.25,0.05,winW,mat('#e9e2d3'),x-0.15,sill,zc);}
  return {w,d,h};}
function tubeLights(S,pos){const em=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xf6f8ff,emissiveIntensity:2.2});const hm=mat('#e8e8e8');
  for(const [x,y,z,r] of pos){B(S,1.25,0.05,0.12,hm,x,y-0.03,z,r||0);B(S,1.18,0.035,0.04,em,x,y-0.07,z,r||0);}}
function fan(S,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);const wm=mat('#f1efe8',{roughness:0.5});
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.45,6),wm);rod.position.y=-0.22;g.add(rod);
  const rot=new THREE.Group();rot.position.y=-0.5;g.add(rot);rot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.1,0.12,16),wm));
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.012,0.11),wm);b.position.x=0.42;const p=new THREE.Group();p.rotation.y=i*Math.PI*2/3;p.add(b);rot.add(p);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});S.add(g);fans.push(rot);}
function interiorBase(S,sunDir,sunI=3.0){S.environment=scene.environment;S.environmentIntensity=0.45;S.background=envTex;
  S.add(new THREE.HemisphereLight(0xfff8ee,0xe2d9cb,0.75));const up=new THREE.PointLight(0xfff6ea,3,12,1.5);up.position.set(0,0.3,0);S.add(up);
  const sl=new THREE.DirectionalLight(0xfff0d8,sunI);sl.position.copy(sunDir).multiplyScalar(30);sl.castShadow=true;sl.shadow.mapSize.set(2048,2048);sl.shadow.bias=-0.0003;sl.shadow.normalBias=0.03;
  const c=sl.shadow.camera;c.left=-16;c.right=16;c.top=16;c.bottom=-16;c.near=1;c.far=80;S.add(sl);S.add(sl.target);return sl;}
function fill(S,pts,col=0xfff4e6,i=6){for(const [x,y,z] of pts){const p=new THREE.PointLight(col,i,14,2);p.position.set(x,y,z);S.add(p);}}
function textPlane(S,txt,w,h,x,y,z,ry,{bg='#1e3d2c',fg='#e8efe6',font='600 44px \"IBM Plex Sans\"',lines=null}={}){const t=canvasTex(1024,Math.round(1024*h/w),(g,cw,ch)=>{g.fillStyle=bg;g.fillRect(0,0,cw,ch);g.fillStyle=fg;g.font=font;g.textBaseline='top';(lines||[txt]).forEach((l,i)=>g.fillText(l,40,40+i*60));},{repeat:false});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:0.7}));m.position.set(x,y,z);m.rotation.y=ry||0;S.add(m);return m;}

// ---------- 1. Classroom ----------
BUILD.class=()=>{const S=new THREE.Scene();IS.class=S;const r=makeRoom(S,{w:9,d:12,h:3.4,floor:tileMat()});
 interiorBase(S,new THREE.Vector3(1,0.85,0.35).normalize(),3.2);
 B(S,9,0.2,2.4,mat('#cbbfa8',{roughness:0.6}),0,0.1,-4.8);                           // dais
 textPlane(S,'',5.2,1.35,-0.8,1.75,-5.88,0,{bg:'#23402f',lines:['Unit III – Digital Logic Circuits','• Flip-flops: SR, JK, D, T','• Counters and shift registers']});
 B(S,5.4,0.06,0.06,woodM,-0.8,1.04,-5.86);B(S,5.4,0.06,0.06,woodM,-0.8,2.46,-5.86);
 B(S,1.9,0.06,1.2,steelM,3.2,2.9,-5.8);textPlane(S,'',1.6,1.0,3.2,2.25,-5.87,0,{bg:'#f4f4f4'});   // screen
 const tt=B(S,1.4,0.05,0.7,woodM,1.8,0.98,-4.6);B(S,1.3,0.75,0.04,woodM,1.8,0.58,-4.27);    // teacher table
 B(S,0.5,1.0,0.45,woodM,-3.4,0.7,-4.3);                                                    // podium
 // student benches (desk+seat unit)
 const wg=mergeGeometries([geoBox(1.5,0.04,0.42,0,0.76,0),geoBox(1.5,0.3,0.03,0,0.6,-0.2),geoBox(1.5,0.035,0.3,0,0.45,0.42),geoBox(1.5,0.3,0.03,0,0.72,0.58)]);
 const sg=mergeGeometries([geoCyl(0.018,0.76,-0.7,0.38,-0.15),geoCyl(0.018,0.76,0.7,0.38,-0.15),geoCyl(0.018,0.45,-0.7,0.22,0.5),geoCyl(0.018,0.45,0.7,0.22,0.5),geoBox(0.03,0.03,0.7,-0.7,0.2,0.18),geoBox(0.03,0.03,0.7,0.7,0.2,0.18)]);
 const L=[];for(let row=0;row<7;row++)for(const xc of [-3.0,-0.6,1.8])L.push([xc,0,-2.4+row*1.2]);
 inst(S,wg,woodM,L);inst(S,sg,steelM,L);
 tubeLights(S,[[-2,3.4,-3],[2,3.4,-3],[-2,3.4,1],[2,3.4,1],[-2,3.4,4.5],[2,3.4,4.5]]);
 for(const [x,z] of [[-2,-1],[2,-1],[-2,3],[2,3]])fan(S,x,3.4,z);
 fill(S,[[-2,3,-2],[2,3,2]]);
 textPlane(S,'',1.2,0.8,-4.38,1.9,1.5,Math.PI/2,{bg:'#3a5f8a',fg:'#fff',font:'700 60px \"IBM Plex Sans\"',lines:['NOTICE','BOARD']});
 const clk=new THREE.Mesh(new THREE.CircleGeometry(0.18,24),mat('#ffffff'));clk.position.set(2.5,2.9,-5.88);S.add(clk);
}
// ---------- 2. Computer laboratory ----------
BUILD.lab=()=>{const S=new THREE.Scene();IS.lab=S;makeRoom(S,{w:12,d:14,h:3.3,floor:tileMat('#dcd9d2','#d0ccc3'),wall:'#eef0ee',dado:'#c9d3d8',nWin:5});
 interiorBase(S,new THREE.Vector3(1,0.8,-0.25).normalize(),2.6);
 const scr=canvasTex(512,320,(g,w,h)=>{g.fillStyle='#1e1f26';g.fillRect(0,0,w,h);g.fillStyle='#2d2f3a';g.fillRect(0,0,w,22);const cs=['#7fd1ff','#f6c177','#c3e88d','#e8e8e8','#ff8a80','#b39ddb'];
   for(let y=34;y<h-10;y+=14){let x=14+((rnd()*4)|0)*14;const n=(rnd()*5+1)|0;for(let k=0;k<n;k++){const l=R(20,90);g.fillStyle=cs[(rnd()*cs.length)|0];g.fillRect(x,y,l,7);x+=l+8;}}},{repeat:false});
 const scrM=new THREE.MeshStandardMaterial({map:scr,emissive:0xffffff,emissiveMap:scr,emissiveIntensity:0.9,roughness:0.3});
 const tableG=mergeGeometries([geoBox(10.4,0.04,0.75,0,0.74,0),geoBox(10.4,0.6,0.03,0,0.44,-0.36)]);
 const T=[];for(const z of [-4.2,-1.6,1.0,3.6])T.push([-0.8,0,z]);inst(S,tableG,mat('#d9d3c6',{roughness:0.45}),T);
 const legG=mergeGeometries([0,2,4,6,8,10].map(k=>geoCyl(0.025,0.74,-5.1+k*1.02,0.37,0.3)));inst(S,legG,steelM,T);
 const monF=mergeGeometries([geoBox(0.56,0.35,0.03,0,1.12,-0.2),geoBox(0.05,0.22,0.05,0,0.86,-0.23),geoBox(0.22,0.015,0.16,0,0.765,-0.23),geoBox(0.44,0.02,0.15,0,0.77,0.08),geoBox(0.2,0.42,0.42,0.38,0.21,-0.12)]);
 const monS=new THREE.PlaneGeometry(0.52,0.31);monS.translate(0,1.12,-0.183);
 const chairG=mergeGeometries([geoBox(0.44,0.04,0.42,0,0.46,0),geoBox(0.42,0.36,0.035,0,0.72,0.2)]);const chairL=mergeGeometries([geoCyl(0.015,0.46,-0.19,0.23,-0.17),geoCyl(0.015,0.46,0.19,0.23,-0.17),geoCyl(0.015,0.46,-0.19,0.23,0.17),geoCyl(0.015,0.46,0.19,0.23,0.17)]);
 const M=[],CH=[];for(const z of [-4.2,-1.6,1.0,3.6])for(let k=0;k<9;k++){const x=-5.3+k*1.12;M.push([x,0,z]);CH.push([x,0,z+0.72,0]);}
 inst(S,monF,mat('#1b1c20',{roughness:0.4}),M);inst(S,monS,scrM,M);inst(S,chairG,mat('#2a5d9c',{roughness:0.5}),CH);inst(S,chairL,steelM,CH);
 tubeLights(S,[[-3,3.3,-4],[1,3.3,-4],[-3,3.3,0],[1,3.3,0],[-3,3.3,4],[1,3.3,4]]);
 for(const z of [-3,2]){B(S,1.0,0.32,0.22,mat('#f7f7f5',{roughness:0.4}),-5.85,2.7,z,Math.PI/2);}           // split ACs
 B(S,5.6,1.2,0.04,mat('#f4f4f2',{roughness:0.3}),-0.5,1.75,-6.88);
 textPlane(S,'',2.6,0.42,-0.5,2.62,-6.87,0,{bg:'#0f2d52',fg:'#f2c66d',font:'700 80px Mont',lines:['COMPUTER LAB']});
 fill(S,[[-3,2.8,-2],[1,2.8,2]],0xf3f7ff,5);
}
// ---------- 3. Library ----------
BUILD.lib=()=>{const S=new THREE.Scene();IS.lib=S;makeRoom(S,{w:16,d:18,h:3.8,floor:tileMat('#e3dccd','#d6cebd',0.6,0.18),wall:'#f0ead9',dado:'#b9a27c',nWin:5,winH:1.9});
 interiorBase(S,new THREE.Vector3(1,0.7,0.3).normalize(),2.8);
 const shelfG=mergeGeometries([geoBox(3.6,2.1,0.04,0,1.05,0),geoBox(0.04,2.1,0.62,-1.8,1.05,0),geoBox(0.04,2.1,0.62,1.8,1.05,0),...[0.08,0.5,0.92,1.34,1.76,2.1].map(y=>geoBox(3.6,0.03,0.62,0,y,0))]);
 const SH=[];for(let r=0;r<6;r++)for(const xc of [-5.5,-1.7])SH.push([xc,0,-7+r*2.1]);inst(S,shelfG,greySteelM,SH);
 const bookG=new THREE.BoxGeometry(1,1,1);bookG.translate(0,0.5,0);const BK=[];const bc=['#7b1e22','#1f3a68','#2f5d3a','#8a6a2a','#5a2a5e','#c8b48a','#2b2b2b','#a03a1e','#3d6f8f','#d9cfb6'].map(c=>new THREE.Color(c));
 for(const [sx,,sz] of SH)for(const side of [-1,1])for(const y of [0.095,0.515,0.935,1.355,1.775]){let x=sx-1.76;while(x<sx+1.74){const wb=R(0.025,0.06),hb=R(0.24,0.36),db=R(0.18,0.26);if(rnd()<0.06){x+=R(0.05,0.15);continue;}BK.push([x+wb/2,y,sz+side*0.17,wb,hb,db,bc[(rnd()*bc.length)|0]]);x+=wb+0.003;}}
 {const im=new THREE.InstancedMesh(bookG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.7}),BK.length);const m=new THREE.Matrix4();BK.forEach(([x,y,z,w,h,d,c],i)=>{m.makeScale(w,h,d);m.setPosition(x,y,z);im.setMatrixAt(i,m);im.setColorAt(i,c);});im.castShadow=im.receiveShadow=true;S.add(im);}
 const tblG=mergeGeometries([geoBox(2.4,0.05,1.1,0,0.76,0),geoBox(0.08,0.74,0.9,-1.05,0.37,0),geoBox(0.08,0.74,0.9,1.05,0.37,0)]);
 const TB=[];for(let r=0;r<4;r++)for(const xc of [3.2,6.2])TB.push([xc,0,-6+r*3.4]);inst(S,tblG,woodM,TB);
 const chG=mergeGeometries([geoBox(0.45,0.05,0.44,0,0.46,0),geoBox(0.45,0.5,0.04,0,0.74,0.21),geoBox(0.04,0.46,0.04,-0.2,0.23,-0.19),geoBox(0.04,0.46,0.04,0.2,0.23,-0.19),geoBox(0.04,0.46,0.04,-0.2,0.23,0.19),geoBox(0.04,0.46,0.04,0.2,0.23,0.19)]);
 const CHR=[];for(const [tx,,tz] of TB)for(const dx of [-0.7,0,0.7])for(const s of [-1,1])CHR.push([tx+dx,0,tz+s*0.85,s<0?Math.PI:0]);inst(S,chG,woodM,CHR);
 B(S,4,1.05,0.8,woodM,0.5,0.52,7.6);B(S,4.1,0.05,0.9,lwoodM,0.5,1.06,7.6);       // issue counter
 textPlane(S,'',3.4,0.5,0.5,2.9,8.88,Math.PI,{bg:'#0f2d52',fg:'#f2c66d',font:'700 80px Mont',lines:['CENTRAL LIBRARY']});
 tubeLights(S,[...[-6,-2,2,6].flatMap(z=>[[-3.6,3.8,z],[4.7,3.8,z]])]);
 for(const z of [-5,0,5])fan(S,4.7,3.8,z);
 fill(S,[[-3.6,3,-3],[-3.6,3,4],[4.7,3,0]],0xfff2e0,6);
}
// ---------- 4. Auditorium ----------
BUILD.aud=()=>{const S=new THREE.Scene();IS.aud=S;const W2=22,D2=30,H2=9;
 const carpet=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#5e1b22';g.fillRect(0,0,w,h);for(let i=0;i<20000;i++){g.fillStyle=`rgba(${rnd()<.5?0:255},0,0,${R(0.02,0.06)})`;g.fillRect(rnd()*w,rnd()*h,1,1);}});carpet.repeat.set(8,10);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(W2,D2),new THREE.MeshStandardMaterial({map:carpet,roughness:1}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;S.add(fl);
 const wpan=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#8a6a4a';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){g.fillStyle=`rgba(0,0,0,${x%64?0.15:0.05})`;g.fillRect(x,0,3,h);}for(let i=0;i<200;i++){g.strokeStyle='rgba(60,35,15,0.15)';g.beginPath();const y=rnd()*h;g.moveTo(0,y);g.lineTo(w,y+R(-4,4));g.stroke();}});wpan.repeat.set(6,2);
 const wpM=new THREE.MeshStandardMaterial({map:wpan,roughness:0.6});
 B(S,0.3,H2,D2,wpM,-W2/2,H2/2,0);B(S,0.3,H2,D2,wpM,W2/2,H2/2,0);B(S,W2,H2,0.3,mat('#3a2a22'),0,H2/2,D2/2);
 const ce=new THREE.Mesh(new THREE.PlaneGeometry(W2,D2),mat('#2a2522'));ce.rotation.x=Math.PI/2;ce.position.y=H2;S.add(ce);
 // stage
 B(S,W2,1.1,7,mat('#4a3424',{roughness:0.5}),0,0.55,-D2/2+3.5);B(S,W2,1.1,0.08,mat('#2b1d14'),0,0.55,-D2/2+7.0);
 const cur=canvasTex(512,256,(g,w,h)=>{for(let x=0;x<w;x++){const v=0.55+0.45*Math.sin(x*0.25);g.fillStyle=`rgb(${(120*v)|0},${(18*v)|0},${(28*v)|0})`;g.fillRect(x,0,1,h);}});cur.repeat.set(3,1);
 const curM=new THREE.MeshStandardMaterial({map:cur,roughness:0.85});
 const bd=new THREE.Mesh(new THREE.PlaneGeometry(W2,H2),curM);bd.position.set(0,H2/2,-D2/2+0.2);S.add(bd);
 for(const sx of [-1,1]){const sc=new THREE.Mesh(new THREE.PlaneGeometry(4,H2-1),curM);sc.position.set(sx*9,(H2-1)/2+1.1,-D2/2+6.2);S.add(sc);}
 const val=new THREE.Mesh(new THREE.PlaneGeometry(W2,1.6),curM);val.position.set(0,H2-0.8,-D2/2+6.25);S.add(val);
 textPlane(S,'',9,1.2,0,6.0,-D2/2+0.3,0,{bg:'#0f2d52',fg:'#f2c66d',font:'800 100px Mont',lines:['GNANAMANI']});
 B(S,0.9,1.2,0.6,woodM,5.5,1.7,-D2/2+5.5);B(S,1.0,0.06,0.7,lwoodM,5.5,2.33,-D2/2+5.5);
 // tiered seating
 const seatG=mergeGeometries([geoBox(0.5,0.1,0.48,0,0.46,0),geoBox(0.5,0.6,0.09,0,0.78,0.24)]);const frameG=mergeGeometries([geoBox(0.06,0.62,0.5,-0.27,0.31,0.05),geoBox(0.06,0.62,0.5,0.27,0.31,0.05)]);
 const SE=[];const stepM=mat('#4a1a20');
 for(let r=0;r<16;r++){const z=-D2/2+9+r*1.05,y=r*0.2;if(r>0)B(S,W2,y,1.05,stepM,0,y/2,z+0.1);
   for(let x=-9.6;x<=9.6;x+=0.58){if(Math.abs(x)<0.9||Math.abs(Math.abs(x)-6)<0.55)continue;SE.push([x,y,z,0]);}}
 inst(S,seatG,new THREE.MeshStandardMaterial({color:0x8a1d2a,roughness:0.9}),SE);inst(S,frameG,mat('#1c1c1e',{roughness:0.5}),SE);
 S.environment=scene.environment;S.environmentIntensity=0.12;S.background=new THREE.Color(0x000000);
 S.add(new THREE.HemisphereLight(0xffe8d0,0x6a4030,0.8));
 for(const [x,z] of [[-5,-2],[5,-2],[0,4]]){const sp=new THREE.SpotLight(0xffe2b8,420,40,0.5,0.5,1.6);sp.position.set(x,H2-0.3,z);sp.target.position.set(x*0.4,1.5,-D2/2+3.5);sp.castShadow=true;sp.shadow.mapSize.set(1024,1024);S.add(sp);S.add(sp.target);}
 for(let i=0;i<10;i++){const p=new THREE.PointLight(0xffd8a8,9,11,2);p.position.set(i%2?W2/2-0.6:-W2/2+0.6,3.2,-6+Math.floor(i/2)*4.5);S.add(p);}
 const dl=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffe0b0,emissiveIntensity:3});for(let x=-8;x<=8;x+=4)for(let z=-4;z<=12;z+=4){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.04,12),dl);c.position.set(x,H2-0.02,z);S.add(c);}
}
// ---------- 5. Hostel room ----------
BUILD.host=()=>{const S=new THREE.Scene();IS.host=S;makeRoom(S,{w:4.6,d:5.6,h:3.1,floor:tileMat('#d8d2c4','#cec7b8',0.6,0.25),wall:'#eaf0e8',dado:'#b7c7b0',nWin:1,winW:1.5,winH:1.5,sill:0.95});
 interiorBase(S,new THREE.Vector3(1,0.7,0.2).normalize(),3.0);
 const cotF=mergeGeometries([geoBox(0.9,0.05,1.95,0,0.42,0),...[[-0.42,-0.95],[0.42,-0.95],[-0.42,0.95],[0.42,0.95]].map(([x,z])=>geoBox(0.04,0.45,0.04,x,0.22,z)),geoBox(0.9,0.5,0.03,0,0.55,-0.97)]);
 const matr=geoBox(0.86,0.14,1.9,0,0.52,0.02);const pil=geoBox(0.6,0.1,0.35,0,0.64,-0.75);
 const cots=[[-1.6,0,-1.2],[-1.6,0,1.4],[1.2,0,1.6,Math.PI/2]];
 inst(S,cotF,steelM,cots);
 const sheetC=[new THREE.Color('#3f6fa8'),new THREE.Color('#b0473f'),new THREE.Color('#5c8a4a')];
 inst(S,matr,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.95}),cots.map((c,i)=>[c[0],c[1],c[2],c[3]||0,sheetC[i]]));
 inst(S,pil,mat('#f2f0ea',{roughness:0.95}),cots);
 B(S,0.9,1.85,0.5,greySteelM,-1.8,0.93,-2.5);B(S,0.9,1.85,0.5,greySteelM,-0.8,0.93,-2.5);          // almirahs
 B(S,1.1,0.04,0.55,lwoodM,1.6,0.75,-1.6);B(S,0.04,0.74,0.5,lwoodM,1.08,0.37,-1.6);B(S,0.04,0.74,0.5,lwoodM,2.12,0.37,-1.6);  // study table
 B(S,0.42,0.04,0.42,lwoodM,1.6,0.45,-1.0);B(S,0.42,0.45,0.04,lwoodM,1.6,0.7,-0.8);
 B(S,0.3,0.22,0.02,mat('#1d1f24'),1.55,0.89,-1.72);B(S,0.32,0.02,0.22,mat('#2b2d33'),1.55,0.78,-1.6);   // laptop
 B(S,0.35,0.5,0.22,mat('#2a3f5f'),-2.0,0.27,2.4);                                                 // bag
 tubeLights(S,[[0,3.1,-0.5]]);fan(S,0,3.1,0.8);fill(S,[[0,2.6,0]],0xfff4e6,4);
}

// interior camera paths
const ICAM={
 class:u=>[lin(V(1.4,1.62,5.6),V(0.3,1.6,1.2),u),lin(V(-0.2,1.55,-6),V(-0.6,1.65,-6),u)],
 lab:u=>[lin(V(-5.6,1.55,6.2),V(-5.6,1.55,-1.5),u),lin(V(2,0.95,-1),V(3,1.0,-6),u)],
 lib:u=>[lin(V(1.3,1.65,7.6),V(1.2,1.65,1.6),u),lin(V(0.2,1.3,-9),V(-1.2,1.2,-9),u)],
 aud:u=>[lin(V(0.3,5.2,13.5),V(0.2,3.6,5.0),u),lin(V(0,2.4,-14),V(0,2.2,-14),u)],
 host:u=>[lin(V(0.2,1.7,2.65),V(0.9,1.65,2.55),u),lin(V(-1.6,0.7,-0.6),V(1.6,0.95,-1.6),u)],
};


// ================= INTERACTIVE API =================
for (const r of rising) { r.g.scale.y = 1; r.g.visible = true; }

T('interiors');
// ---- building registry: tag scene groups by their (approximate) centres ----
const INTERIORS = { class:'Classroom', lab:'Computer laboratory', lib:'Library reading hall', aud:'Auditorium', host:'Hostel room' };
const INTERIORS_FOR = { main_building:['class','lab','aud','lib'], gce_main:['class','lab'], mt_hostel:['host'] };
const ROOM = { class:[4.1,5.6], lab:[5.7,6.6], lib:[7.6,8.6], aud:[10.5,14], host:[2.0,2.5] };
const groupsByCode = {};
const vehicles = new Set();
for (const o of scene.children) { const code = o.userData.code; if (code) (groupsByCode[code] ||= []).push(o); }
// ---- merge static meshes: one mesh per material inside each building group, and one per material for everything else ----
// (the model is static, so ~1,400 separate draws collapse to a few dozen; picking still works because each building keeps its group)
function mergeStatic(root, skipTagged) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mm = new THREE.Matrix4(), buckets = new Map();
  const tagged = o => { for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.code || p.userData.noMerge) return true; return false; };
  const put = (o, g, m) => {
    const key = [m.uuid, Object.keys(g.attributes).filter(k => ['position', 'normal', 'uv', 'color', 'uv1'].includes(k)).sort().join(','), !!g.index, o.castShadow, o.receiveShadow, o.renderOrder].join('|');
    let b = buckets.get(key); if (!b) buckets.set(key, b = { m, cs: o.castShadow, rs: o.receiveShadow, ro: o.renderOrder, list: [] });
    b.list.push([o, g]);
  };
  const victims = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.material.isShaderMaterial || o === sky || o.children.length) return;
    if (skipTagged && tagged(o)) return;
    if (!Array.isArray(o.material)) { put(o, o.geometry, o.material); victims.push(o); return; }
    // multi-material mesh (e.g. a facade box with a different material per face): split it by material group
    const g = o.geometry; if (!g.groups.length) return;
    for (const gr of g.groups) {
      const m = o.material[gr.materialIndex]; if (!m || m.isShaderMaterial) continue;
      let sub;
      if (g.index) { sub = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) sub.setAttribute(k, g.attributes[k]); sub.setIndex(Array.from(g.index.array.slice(gr.start, gr.start + gr.count))); }
      else { sub = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; sub.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize, a.normalized)); } }
      put(o, sub, m);
    }
    victims.push(o);
  });
  let merged = 0;
  for (const b of buckets.values()) {
    const geos = b.list.map(([o, src]) => { const g = src.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'uv1'].includes(k)) g.deleteAttribute(k); return g.applyMatrix4(mm.multiplyMatrices(inv, o.matrixWorld)); });
    const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    for (const gg of g ? [g] : geos) { const m = new THREE.Mesh(gg, b.m); m.castShadow = b.cs; m.receiveShadow = b.rs; m.renderOrder = b.ro; root.add(m); }
    merged += b.list.length;
  }
  for (const o of victims) o.parent && o.parent.remove(o);
  return merged;
}
for (const gs of Object.values(groupsByCode)) for (const g of gs) mergeStatic(g, false);
mergeStatic(scene, true);
if (Q.high) {
  // reflective water on the two ponds north of the hostels (positions approximate, from imagery)
  RZ.water = makeWater(scene, [[33, -272, 22, 12], [106, -287, 30, 18]], Q);
  RZ.parts = makeParticles(scene);
  RZ.rays.hide = [sky, ...RZ.water.meshes, RZ.parts.points];
  addDetailNormals(scene, noiseNormalMap(256, { base: 16, octaves: 3, strength: 1.2, seed: 11, repeat: 2 }), 0.18);
}
const getJSON = u => fetch(u, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
const [placements, twinCfg] = await Promise.all([getJSON('/campus/placements.json'), getJSON('/campus/twin.json')]);
RZ.life = await addCampusLife({ scene, croads: CROADS, high: Q.high, nightMats, placements });
if (twinCfg?.url) addReconstruction({ scene, renderer, twin: twinCfg }).then(r => { RZ.twin = r; invalidate(); }).catch(e => console.warn('Reconstruction unavailable:', e));
T('merge');
const pickables = Object.values(groupsByCode).flat();
const boxOf = code => { const b = new THREE.Box3(); for (const g of groupsByCode[code] || []) b.expandByObject(g); return b; };

// ---- controls & state: Google-Maps-style navigation ----
// drag = pan · right-drag or Ctrl/Shift + drag = rotate and tilt · wheel / pinch = zoom towards the cursor · arrow keys = pan
const controls = new MapControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.46, minDistance: 4, maxDistance: 3600, screenSpacePanning: false, zoomToCursor: true, zoomSpeed: 1.15, rotateSpeed: 0.55, keyPanSpeed: 22 });
renderer.domElement.tabIndex = 0; renderer.domElement.style.outline = 'none'; controls.listenToKeyEvents(renderer.domElement);
const AERIAL = [V(-300, 290, -330), V(50, 0, 10)];
camera.position.copy(AERIAL[0]); controls.target.copy(AERIAL[1]); controls.update();
const state = { mode: 'orbit', evening: false, interior: null, selected: null, tourStart: 0, tourIdx: -1, fly: null, glide: null, activeScene: scene };
const walk = { yaw: 0, pitch: 0, keys: new Set(), bounds: null, y: 1.7 };
const emit = (name, ...a) => { try { opts[name] && opts[name](...a); } catch (e) { console.error(e); } };
const setMode = m => { state.mode = m; controls.enabled = m === 'orbit'; emit('onMode', m); invalidate(); };
const fovFor = () => (W / H < 1 ? 62 : FOV0 + 5);

const selBox = new THREE.Box3Helper(new THREE.Box3(), 0xf2c66d); selBox.visible = false; scene.add(selBox);
function select(code) {
  state.selected = code && groupsByCode[code] ? code : null;
  selBox.visible = !!state.selected;
  if (state.selected) { selBox.box.copy(boxOf(code)).expandByScalar(1.5); selBox.updateMatrixWorld(true); }
  invalidate();
  emit('onSelect', state.selected, state.selected ? { name: NAMES[code], interiors: (INTERIORS_FOR[code] || []).map(id => ({ id, name: INTERIORS[id] })) } : null);
}

function flyTo(pos, tgt, dur = 1.6, after) {
  state.fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: tgt.clone(), start: clock.elapsedTime, dur, after };
  setMode('fly');
}
const VIEWS = {
  aerial: AERIAL, front: [V(16, 34, -140), V(16, 8, 0)], rear: [V(60, 210, 560), V(60, 0, 40)], left: [V(-640, 170, 40), V(30, 0, 40)],
  right: [V(820, 230, 30), V(90, 0, 30)], top: [V(100, 1150, 60.6), V(100, 0, 60)],
};
function setView(name) {
  exitTransient();
  if (name === 'ground') { streetView(-131, -123.5, -1.85); walk.pitch = 0.1; invalidate(); return; }
  const v = VIEWS[name]; if (!v) return;
  flyTo(v[0], v[1], 1.8, () => setMode('orbit'));
}
// street level ("pegman"): drop to eye height at a point (default: the centre of the current map view), facing the same way
function streetView(x, z, yaw) {
  if (x === undefined) { x = controls.target.x; z = controls.target.z; const f = controls.target.clone().sub(camera.position); yaw = Math.atan2(-f.x, -f.z); }
  exitTransient(); if (state.interior) exitInterior(); state.fly = null;
  startWalk(V(x, 1.7, z), yaw ?? 0, null, 1.7);
}
function exitStreet() { if (state.mode !== 'walk' || state.interior) return; const p = camera.position.clone(), f = V(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)); flyTo(p.clone().addScaledVector(f, -110).setY(85), p.clone().addScaledVector(f, 25).setY(0), 1.4, () => setMode('orbit')); }
function heading() { const f = controls.target.clone().sub(camera.position); return ((Math.atan2(f.x, -f.z) * 180 / Math.PI) + 360) % 360; }
function resetNorth() {
  if (state.mode === 'walk') { walk.yaw = 0; invalidate(); return; }
  const t = controls.target.clone(), off = camera.position.clone().sub(t), r = off.length(), phi = Math.acos(clamp(off.y / r, -1, 1));
  flyTo(V(t.x, t.y + r * Math.cos(phi), t.z + r * Math.sin(phi)), t, 0.8, () => setMode('orbit'));
}
function setTilt(tilted) {
  if (state.mode === 'walk') exitStreet();
  const t = controls.target.clone(), off = camera.position.clone().sub(t), r = off.length(), th = Math.atan2(off.x, off.z), phi = tilted ? 0.95 : 0.002;
  flyTo(V(t.x + r * Math.sin(phi) * Math.sin(th), t.y + r * Math.cos(phi), t.z + r * Math.sin(phi) * Math.cos(th)), t, 0.9, () => setMode('orbit'));
}
function focusBuilding(code) {
  const b = boxOf(code); if (b.isEmpty()) return;
  const c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3()), r = Math.max(size.x, size.z) * 1.1 + 30;
  select(code); flyTo(V(c.x + r * 0.35, Math.max(25, size.y * 2.2), c.z + r), V(c.x, size.y * 0.4, c.z), 1.6, () => setMode('orbit'));
}

// ---- walk mode (keyboard WASD/arrows + drag to look; on-screen buttons call walkKey) ----
function startWalk(pos, yaw, bounds, y) {
  camera.position.copy(pos); walk.yaw = yaw; walk.pitch = -0.05; walk.bounds = bounds; walk.y = y;
  camera.rotation.order = 'YXZ'; camera.rotation.set(walk.pitch, walk.yaw, 0); setMode('walk');
}
const onKey = (e, down) => {
  if (state.mode !== 'walk' || e.target?.closest?.('input,select,textarea')) return;
  const k = { KeyW:'f', ArrowUp:'f', KeyS:'b', ArrowDown:'b', KeyA:'l', ArrowLeft:'l', KeyD:'r', ArrowRight:'r', ShiftLeft:'run', ShiftRight:'run' }[e.code];
  if (k) { down ? walk.keys.add(k) : walk.keys.delete(k); e.preventDefault(); }
};
const kd = e => onKey(e, true), ku = e => onKey(e, false);
window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

// ---- pointer: click to select (orbit), drag to look (walk) ----
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
const el = renderer.domElement;
const pd = e => { down = { x: e.clientX, y: e.clientY, yaw: walk.yaw, pitch: walk.pitch }; };
const pm = e => {
  if (down && state.mode === 'walk') {
    walk.yaw = down.yaw - (e.clientX - down.x) * 0.004; walk.pitch = THREE.MathUtils.clamp(down.pitch - (e.clientY - down.y) * 0.004, -1.2, 1.2); invalidate();
  }
};
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hp = new THREE.Vector3();
const setNdc = e => { const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
const pu = e => {
  const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; down = null;
  if (moved) return;
  setNdc(e);
  if (state.mode === 'walk' && !state.interior) {            // street level: click a spot on the ground to walk there
    ray.setFromCamera(ndc, camera); const g = ray.ray.intersectPlane(groundPlane, _hp); if (!g) return;
    let dest = g.clone(); const b = ray.intersectObjects(pickables, true)[0];
    if (b && b.distance < camera.position.distanceTo(g)) dest = b.point.clone().addScaledVector(ray.ray.direction, -3);
    const d = Math.hypot(dest.x - camera.position.x, dest.z - camera.position.z); if (d < 1.5 || d > 300) return;
    state.glide = { from: camera.position.clone(), to: V(dest.x, walk.y, dest.z), start: clock.elapsedTime, dur: Math.min(3, 0.6 + d / 35) }; invalidate(); return;
  }
  if (state.mode !== 'orbit') return;
  select(pickCode());
};
const dbl = e => { if (state.mode !== 'orbit') return; setNdc(e); ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(pickables, true)[0]?.point || ray.ray.intersectPlane(groundPlane, new THREE.Vector3()); if (!h) return;
  flyTo(camera.position.clone().lerp(h, 0.5), h, 0.7, () => setMode('orbit')); };
// mesh hit first; if the ray passes through a courtyard or gap, fall back to the nearest building bounding box
const BOXES = Object.keys(groupsByCode).map(c => [c, boxOf(c)]);
const _bp = new THREE.Vector3();
function pickCode() {
  ray.setFromCamera(ndc, camera);
  let o = ray.intersectObjects(pickables, true)[0]?.object; while (o && !o.userData.code) o = o.parent;
  if (o) return o.userData.code;
  let best = null, bd = Infinity;
  for (const [c, b] of BOXES) if (ray.ray.intersectBox(b, _bp)) { const d = _bp.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = c; } }
  return best;
}
el.addEventListener('pointerdown', pd); el.addEventListener('pointermove', pm); el.addEventListener('pointerup', pu); el.addEventListener('dblclick', dbl);

// ---- interiors ----
function enterInterior(id) {
  if (!IS[id] && BUILD[id]) BUILD[id]();
  if (!IS[id]) return;
  renderer.shadowMap.needsUpdate = true;
  exitTransient(); state.interior = id; state.activeScene = IS[id]; ao.scene = IS[id];
  camera.near = 0.05; camera.fov = W / H < 1 ? 72 : 60; camera.updateProjectionMatrix();
  state.interiorStart = clock.elapsedTime; setMode('interior-intro'); emit('onInterior', { id, name: INTERIORS[id] });
}
function exitInterior() {
  if (!state.interior) return;
  const code = state.selected; state.interior = null; state.activeScene = scene; ao.scene = scene; renderer.shadowMap.needsUpdate = true;
  camera.near = 1; camera.fov = fovFor(); camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); emit('onInterior', null);
  if (code) focusBuilding(code); else setView('aerial');
}

// ---- guided tour ----
function startTour() { exitTransient(); if (state.interior) exitInterior(); state.tourIdx = 0; state.tourStart = clock.elapsedTime; setMode('tour'); }
function stopTour() { if (state.mode !== 'tour') return; state.tourIdx = -1; camera.up.set(0, 1, 0); emit('onTour', null); setView('aerial'); }
function exitTransient() { if (state.mode === 'tour') { state.tourIdx = -1; camera.up.set(0, 1, 0); emit('onTour', null); } }
function setEvening(on) { state.evening = !!on; if (on) { const p = istParts(new Date()); setSunTime(istToDate(p.y, p.m, p.d, 18 * 60 + 25)); } else setSunTime(null); }
function zoom(f) { if (state.mode !== 'orbit') return; const t = controls.target, p = t.clone().add(camera.position.clone().sub(t).multiplyScalar(f)); if (p.distanceTo(t) < controls.minDistance || p.distanceTo(t) > controls.maxDistance) return; flyTo(p, t.clone(), 0.45, () => setMode('orbit')); }

// ---- resize ----
const ro = new ResizeObserver(() => {
  W = Math.max(320, container.clientWidth); H = Math.max(240, container.clientHeight);
  renderer.setSize(W, H, false); composer.setSize(W, H); moveComposer.setSize(W, H); ao.setSize?.(W, H); RZ.rays.setSize(W, H); if (RZ.photo) stopPhoto();
  camera.aspect = W / H; if (!state.interior) camera.fov = fovFor(); camera.updateProjectionMatrix(); invalidate();
});
ro.observe(container);
camera.fov = fovFor(); camera.aspect = W / H; camera.updateProjectionMatrix();

// ---- frame loop: render only when something changes ----
// Interaction frames are a plain forward render (no post-processing, shadows already baked). When the view has been still
// for a moment, high quality renders ONE refined frame with ambient occlusion. A still view therefore costs nothing.
// ---- map labels: an HTML overlay positioned on rendered frames only (crisp text, Google-Maps style) ----
const lblLayer = document.createElement('div');
Object.assign(lblLayer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden' });
container.appendChild(lblLayer);
const LF = '"IBM Plex Sans", system-ui, sans-serif';
const LSTYLE = {
  campus: { font: `600 13px ${LF}`, color: '#fff', halo: '#14202e', max: 1500, min: 12, pr: 5 },
  road: { font: `700 11px ${LF}`, color: '#1b1b1b', bg: '#f4f1e6', max: 3000, pr: 4 },
  village: { font: `500 14px ${LF}`, color: '#fff', halo: '#262626', max: 7500, min: 250, pr: 3 },
  hamlet: { font: `italic 500 12px ${LF}`, color: '#f3f3f3', halo: '#262626', max: 4200, min: 200, pr: 2 },
  poi: { font: `500 12px ${LF}`, color: '#fff3d6', halo: '#332610', max: 2000, min: 12, pr: 2 },
  hint: { font: `500 11px ${LF}`, color: '#f2f2f2', halo: '#2c2c2c', max: 2600, pr: 1 },
};
const LBL = mapLabels.map(l => { const s = LSTYLE[l.kind] || LSTYLE.poi, d = document.createElement('div'); d.textContent = l.text; d.dataset.kind = l.kind;
  Object.assign(d.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', font: s.font, color: s.color, display: 'none', letterSpacing: '0.01em',
    textShadow: s.halo ? `0 0 2px ${s.halo}, 0 0 4px ${s.halo}, 0 1px 3px ${s.halo}` : 'none', background: s.bg || 'transparent', padding: s.bg ? '2px 6px' : '0',
    borderRadius: s.bg ? '4px' : '0', border: s.bg ? '1px solid rgba(0,0,0,.25)' : 'none' });
  lblLayer.appendChild(d); return { ...l, s, d, w: 0, h: 0, v: new THREE.Vector3(...l.p), on: false }; }).sort((a, b) => b.s.pr - a.s.pr);
const _lv = new THREE.Vector3(), _placed = [];
function updateLabels() {
  const hide = !!state.interior || !labelsOn; lblLayer.style.display = hide ? 'none' : ''; if (hide) return;
  _placed.length = 0; occTick++; const walking = state.mode === 'walk';
  for (const L of LBL) {
    const dist = camera.position.distanceTo(L.v); let show = dist < (walking ? Math.min(L.s.max, 420) : L.s.max) && dist > (L.s.min || 0), x = 0, y = 0;
    if (show) { _lv.copy(L.v).project(camera); show = _lv.z < 1 && Math.abs(_lv.x) < 1.02 && Math.abs(_lv.y) < 1.02; }
    if (show && (occTick % 3 === 0 || L.occ === undefined)) L.occ = occluded(L, dist);
    if (show && L.occ) show = false;
    if (show) { if (!L.w) { L.d.style.display = 'block'; L.w = L.d.offsetWidth; L.h = L.d.offsetHeight; L.d.style.display = L.on ? 'block' : 'none'; }
      x = (_lv.x + 1) / 2 * W - L.w / 2; y = (1 - _lv.y) / 2 * H - L.h / 2; if (y < labelTop) show = false;
      for (const p of _placed) if (x < p[2] && x + L.w > p[0] && y < p[3] && y + L.h > p[1]) { show = false; break; } }
    if (show) { _placed.push([x - 6, y - 3, x + L.w + 6, y + L.h + 3]); L.d.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; }
    if (show !== L.on) { L.d.style.display = show ? 'block' : 'none'; L.on = show; }
  }
}
let labelsOn = true, labelTop = 0, lastSunCheck = performance.now(), lastHeading = -1, occTick = 0;
const occRay = new THREE.Raycaster(), _od = new THREE.Vector3();
function occluded(L, dist) {
  if (L.kind !== 'campus' && L.kind !== 'poi' || dist > 1600) return false;
  _od.copy(L.v).sub(camera.position).normalize(); occRay.set(camera.position, _od); occRay.far = dist - 4;
  return occRay.intersectObjects(pickables, true).length > 0;
}
const clock = new THREE.Clock();
// ---- campus navigation ("game" directions): road graph → shortest path → glowing arrow trail, beacon, turn-by-turn, auto-walk ----
const NAV = (() => {
  const nodes = [], adj = [], segs = [];
  const node = (x, z) => { let i = nodes.findIndex(n => Math.hypot(n[0] - x, n[1] - z) < 3); if (i < 0) { i = nodes.length; nodes.push([x, z]); adj.push([]); } return i; };
  const link = (a, b) => { if (a === b) return; const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); adj[a].push([b, d]); adj[b].push([a, d]); };
  const roadOf = [];
  CROADS.forEach(([pts], r) => { let p = node(...pts[0]); roadOf[p] ??= r; for (let i = 1; i < pts.length; i++) { const q = node(...pts[i]); roadOf[q] ??= r; link(p, q); segs.push([p, q]); p = q; } });
  // join loose road ends to the nearest other road within 50 m
  nodes.forEach((n, i) => { if (adj[i].length !== 1) return; let best = -1, bd = 50; nodes.forEach((m, j) => { if (roadOf[j] === roadOf[i]) return; const d = Math.hypot(n[0] - m[0], n[1] - m[1]); if (d < bd) { bd = d; best = j; } }); if (best >= 0) { link(i, best); segs.push([i, best]); } });
  return { nodes, adj, segs };
})();
function navSnap(x, z) {
  let best = null;
  for (const [a, b] of NAV.segs) { const [x1, z1] = NAV.nodes[a], [x2, z2] = NAV.nodes[b], dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - x1) * dx + (z - z1) * dz) / L2, 0, 1), px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { a, b, px, pz, d }; }
  return best;
}
function navRoute(from, to) {
  const s = navSnap(...from), e = navSnap(...to); if (!s || !e) return null;
  const N = NAV.nodes.length, P = [...NAV.nodes, [s.px, s.pz], [e.px, e.pz]];
  const extra = new Map([[N, []], [N + 1, []]]);
  const add = (i, j) => { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); (extra.get(i) || extra.set(i, []).get(i)).push([j, d]); (extra.get(j) || extra.set(j, []).get(j)).push([i, d]); };
  add(N, s.a); add(N, s.b); add(N + 1, e.a); add(N + 1, e.b);
  if ((s.a === e.a && s.b === e.b) || (s.a === e.b && s.b === e.a)) add(N, N + 1);
  const dist = new Float64Array(N + 2).fill(Infinity), prev = new Int32Array(N + 2).fill(-1), done = new Uint8Array(N + 2); dist[N] = 0;
  for (;;) { let u = -1, bd = Infinity; for (let i = 0; i < N + 2; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; } if (u < 0 || u === N + 1) break; done[u] = 1;
    for (const [v, w] of [...(NAV.adj[u] || []), ...(extra.get(u) || [])]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }
  if (!isFinite(dist[N + 1])) return null;
  const idx = []; for (let v = N + 1; v >= 0; v = prev[v]) { idx.push(v); if (v === N) break; } idx.reverse();
  const pts = []; const push = p => { const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.5) pts.push([p[0], p[1]]); };
  if (s.d > 2) push(from); idx.forEach(i => push(P[i])); if (e.d > 2) push([e.px + (to[0] - e.px) * Math.min(1, 6 / e.d), e.pz + (to[1] - e.pz) * Math.min(1, 6 / e.d)]);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, length: cum[cum.length - 1] };
}
// destinations: every modelled building plus open places
const PLACES = { gate: ['Main entrance (NH 44)', -103, -115.5], sports: ['Sports ground', 132, 290], playground: ['Playground', 145, -80], lawns: ['Lawns in front of the Main Block', 14, -14], parking: ['Bus and car parking', -90, -160] };
function destPoint(id) {
  if (PLACES[id]) return { name: PLACES[id][0], x: PLACES[id][1], z: PLACES[id][2] };
  const gs = groupsByCode[id]; if (!gs) return null; const b = new THREE.Box3(); gs.forEach(g => b.expandByObject(g)); const c = b.getCenter(new THREE.Vector3());
  return { name: NAMES[id] || id, x: c.x, z: c.z, top: b.max.y };
}
const destinations = () => [...Object.keys(PLACES).map(k => ({ id: k, name: PLACES[k][0] })), ...Object.keys(groupsByCode).filter(c => NAMES[c]).map(c => ({ id: c, name: NAMES[c] }))];
// visuals: scrolling chevron trail + beacon
const chevTex = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(0,180,255,0.35)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 22); g.lineTo(50, 44); g.stroke();
  g.fillStyle = 'rgba(0,120,255,0.9)'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); });
const chevMat = new THREE.MeshBasicMaterial({ map: chevTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, toneMapped: false, fog: false });
const navGroup = new THREE.Group(); navGroup.userData.noMerge = true; scene.add(navGroup);
const beacon = new THREE.Group(); navGroup.add(beacon);
{ const col = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 90, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  col.position.y = 45; beacon.add(col);
  const pin = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffb000, toneMapped: false })); pin.rotation.x = Math.PI; pin.name = 'pin'; beacon.add(pin);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.5, 5, 40), new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; ring.name = 'ring'; beacon.add(ring); }
navGroup.visible = false;
const nav = { route: null, trail: null, dest: null, auto: false, s: 0, arrived: false, startT: 0, lastEmit: 0 };
function navPos() { return state.mode === 'walk' && !state.interior ? [camera.position.x, camera.position.z] : [controls.target.x, controls.target.z]; }
function startNav(toId, fromId = 'here') {
  const d = destPoint(toId); if (!d) return null;
  const f = fromId === 'here' ? navPos() : (() => { const p = destPoint(fromId); return p ? [p.x, p.z] : navPos(); })();
  const r = navRoute(f, [d.x, d.z]); if (!r) return null;
  clearNav(false);
  nav.route = r; nav.dest = { ...d, id: toId }; nav.s = 0; nav.arrived = false; nav.startT = clock.elapsedTime;
  nav.trail = new THREE.Mesh(ribbon(r.pts, 3.2, 0.3, 3), chevMat); nav.trail.renderOrder = 2; navGroup.add(nav.trail);
  const end = r.pts[r.pts.length - 1]; beacon.position.set(end[0], 0, end[1]); navGroup.visible = true;
  if (fromId !== 'here') { if (state.mode === 'walk') camera.position.set(r.pts[0][0], walk.y, r.pts[0][1]); }
  if (state.mode !== 'walk') {   // overview of the whole route, then the player can press "Walk me there"
    const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, span = Math.max(80, Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    flyTo(V(cx, span * 1.1, cz + span * 0.75), V(cx, 0, cz), 1.4, () => setMode('orbit'));
  }
  emitNav(true); return { name: d.name, length: r.length };
}
function clearNav(emitIt = true) { if (nav.trail) { navGroup.remove(nav.trail); nav.trail.geometry.dispose(); nav.trail = null; } nav.route = null; nav.auto = false; navGroup.visible = false; invalidate(); if (emitIt) emit('onNav', null); }
function navPointAt(s) { const r = nav.route; s = clamp(s, 0, r.length); let i = 1; while (i < r.cum.length - 1 && r.cum[i] < s) i++; const t = (s - r.cum[i - 1]) / ((r.cum[i] - r.cum[i - 1]) || 1); const a = r.pts[i - 1], b = r.pts[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i]; }
function navProgress(x, z) {   // nearest arc length on the route
  const r = nav.route; let best = { d: Infinity, s: 0 };
  for (let i = 1; i < r.pts.length; i++) { const [x1, z1] = r.pts[i - 1], [x2, z2] = r.pts[i], dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz) || 1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (L * L), 0, 1), d = Math.hypot(x - x1 - dx * t, z - z1 - dz * t); if (d < best.d) best = { d, s: r.cum[i - 1] + t * L }; }
  return best;
}
function nextTurn(s) {   // first bend of more than 30° ahead of arc length s
  const r = nav.route;
  for (let i = 1; i < r.pts.length - 1; i++) { if (r.cum[i] <= s + 1) continue;
    const a = [r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]], b = [r.pts[i + 1][0] - r.pts[i][0], r.pts[i + 1][1] - r.pts[i][1]];
    const ang = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * 180 / Math.PI;
    if (Math.abs(ang) > 30) return { dir: ang > 0 ? 'right' : 'left', sharp: Math.abs(ang) > 100, in: r.cum[i] - s }; }
  return null;
}
function emitNav(force) {
  if (!nav.route) return; const now = performance.now(); if (!force && now - nav.lastEmit < 200) return; nav.lastEmit = now;
  const left = Math.max(0, nav.route.length - nav.s);
  emit('onNav', { to: nav.dest.name, id: nav.dest.id, total: nav.route.length, remaining: left, eta: left / 1.3, turn: nextTurn(nav.s), auto: nav.auto, arrived: nav.arrived, walking: state.mode === 'walk', elapsed: clock.elapsedTime - nav.startT });
}
function navWalk(on) {
  if (!nav.route) return; nav.auto = !!on;
  if (on) { const p = state.mode === 'walk' ? navProgress(camera.position.x, camera.position.z) : { d: 99, s: 0 };
    nav.s = p.d < 15 ? p.s : 0; const [x, z] = navPointAt(nav.s); const [ax, az] = navPointAt(nav.s + 6);
    if (state.mode !== 'walk' || p.d >= 15) streetView(x, z, Math.atan2(-(ax - x), -(az - z))); nav.arrived = false; }
  emitNav(true); invalidate();
}
let navLast = performance.now();
function navStep(dt, t) {   // called every frame while a route exists
  const now = performance.now(); nav.rdt = (now - navLast) / 1000; navLast = now;
  if (!nav.route) return false;
  chevTex.offset.y -= dt * 1.6;
  const pin = beacon.getObjectByName('pin'), ring = beacon.getObjectByName('ring'); pin.position.y = 9 + Math.sin(t * 3) * 1.2; pin.rotation.y += dt * 2; const k = 1 + (t * 0.8 % 1) * 1.5; ring.scale.set(k, k, 1); ring.material.opacity = 0.9 * (1 - (t * 0.8 % 1));
  if (state.mode === 'walk' && !state.interior) {
    if (walk.keys.size && nav.auto) { nav.auto = false; emitNav(true); }
    if (nav.auto && !nav.arrived) {
      nav.s = Math.min(nav.route.length, nav.s + Math.min(nav.rdt, 0.5) * 4.2);   // real time, so slow devices still walk at the same speed       // brisk walk, a little faster than real life
      const [x, z] = navPointAt(nav.s), [ax, az] = navPointAt(nav.s + 7);
      camera.position.x = x; camera.position.z = z;
      let want = Math.atan2(-(ax - x), -(az - z)), dy = want - walk.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); walk.yaw += dy * Math.min(1, dt * 3);
    } else {
      const p = navProgress(camera.position.x, camera.position.z);
      if (p.d > 25 && !nav.arrived) { const id = nav.dest.id; startNav(id, 'here'); return true; }   // wandered off: find a new way
      nav.s = Math.max(nav.s, p.s);
    }
    const end = nav.route.pts[nav.route.pts.length - 1];
    if (!nav.arrived && Math.hypot(camera.position.x - end[0], camera.position.z - end[1]) < 7) { nav.arrived = true; nav.auto = false; emitNav(true); }
  }
  emitNav(false); return true;
}

let raf = 0, lastTourIdx = -1, lastYaw = 0, lastPitch = 0;
function invalidate() { dirty = Math.max(dirty, 1); refined = false; lastChange = performance.now(); }
controls.addEventListener('change', invalidate);
const fwd = new THREE.Vector3(), side = new THREE.Vector3();
function step() {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  let moving = false;
  if (state.mode === 'fly' && state.fly) {
    const f = state.fly, u = Math.min(1, (t - f.start) / f.dur), e = u * u * (3 - 2 * u);
    camera.position.lerpVectors(f.p0, f.p1, e); controls.target.lerpVectors(f.t0, f.t1, e); camera.lookAt(controls.target); moving = true;
    if (u >= 1) { state.fly = null; f.after && f.after(); }
  } else if (state.mode === 'orbit') {
    if (controls.update()) moving = true;
    const tg = controls.target, lim = FAR - 1500;
    if (Math.abs(tg.x) > lim || Math.abs(tg.z) > lim) { const cx = clamp(tg.x, -lim, lim) - tg.x, cz = clamp(tg.z, -lim, lim) - tg.z; tg.x += cx; tg.z += cz; camera.position.x += cx; camera.position.z += cz; moving = true; }
    if (camera.position.y < 2) { camera.position.y = 2; moving = true; }
  } else if (state.mode === 'tour') {
    let tt = t - state.tourStart, i = 0;
    while (i < TOUR.length && tt > TOUR[i].dur) { tt -= TOUR[i].dur; i++; }
    if (i >= TOUR.length) { stopTour(); }
    else {
      const s = TOUR[i], u = Math.min(1, tt / s.dur), [pos, tgt] = s.fn(u);
      camera.position.copy(pos);
      if (s.top) { const r = 0.25 * ease(u); camera.up.set(Math.sin(r), 0, -Math.cos(r)); } else camera.up.set(0, 1, 0);
      camera.lookAt(tgt); controls.target.copy(tgt); moving = true;
      if (i !== lastTourIdx) { lastTourIdx = i; emit('onTour', { index: i, total: TOUR.length, title: s.title, sub: s.sub || null }); }
    }
  } else if (state.mode === 'interior-intro') {
    const u = Math.min(1, (t - state.interiorStart) / 5), [pos, tgt] = ICAM[state.interior](u);
    camera.up.set(0, 1, 0); camera.position.copy(pos); camera.lookAt(tgt); moving = true;
    if (u >= 1) {
      const dir = tgt.clone().sub(pos);
      const [bx, bz] = ROOM[state.interior];
      startWalk(pos, Math.atan2(-dir.x, -dir.z), [-bx, bx, -bz, bz], pos.y);
      walk.pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
    }
  }
  if (navStep(dt, t)) moving = true;
  if (state.mode === 'walk') {
    camera.rotation.order = 'YXZ'; camera.rotation.set(walk.pitch, walk.yaw, 0);
    if (walk.yaw !== lastYaw || walk.pitch !== lastPitch) { lastYaw = walk.yaw; lastPitch = walk.pitch; moving = true; }
    if (state.glide) { const g = state.glide, u = Math.min(1, (t - g.start) / g.dur), e = u * u * (3 - 2 * u); camera.position.lerpVectors(g.from, g.to, e); moving = true; if (u >= 1 || walk.keys.size) state.glide = null; }
    if (walk.keys.size) {
      const sp = (walk.keys.has('run') ? 9 : state.interior ? 1.6 : 4.5) * dt;
      fwd.set(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)); side.set(-fwd.z, 0, fwd.x);
      if (walk.keys.has('f')) camera.position.addScaledVector(fwd, sp);
      if (walk.keys.has('b')) camera.position.addScaledVector(fwd, -sp);
      if (walk.keys.has('r')) camera.position.addScaledVector(side, sp);
      if (walk.keys.has('l')) camera.position.addScaledVector(side, -sp);
      moving = true;
    }
    camera.position.y = walk.y;
    if (walk.bounds) { const [x0, x1, z0, z1] = walk.bounds; camera.position.x = THREE.MathUtils.clamp(camera.position.x, x0, x1); camera.position.z = THREE.MathUtils.clamp(camera.position.z, z0, z1); }
    else { camera.position.x = clamp(camera.position.x, -FAR + 200, FAR - 200); camera.position.z = clamp(camera.position.z, -FAR + 200, FAR - 200); }
    fwd.set(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)); controls.target.copy(camera.position).addScaledVector(fwd, 20);
  }
  if (sunState.live && performance.now() - lastSunCheck > 60000) { lastSunCheck = performance.now(); const p = sunPosition(new Date()); if (Math.abs(p.elevation - sunState.el) > 0.2 || Math.abs(p.azimuth - sunState.az) > 0.2) setSunTime(null); }
  if (RZ.photo) { if (moving) stopPhoto(); else { photoStep(); return; } }
  if (RZ.life?.people && !state.interior && performance.now() - RZ.lastWater > 66 && camera.position.distanceTo(SH_C) < 900) { RZ.lastWater = performance.now(); RZ.life.tick(t, 0.066); dirty = Math.max(dirty, 1); }
  if (moving) invalidate();
  if (dirty > 0) {
    if (!state.interior) sky.position.copy(camera.position);
    RZ.water?.tick(t); RZ.parts?.tick(t);
    if (Q.high && !state.interior) moveComposer.render(); else renderer.render(state.activeScene, camera);
    dirty--; frames++;
    updateLabels();
    const hd = heading(); if (Math.abs(hd - lastHeading) > 0.5) { lastHeading = hd; emit('onHeading', hd); }
  } else if (!refined && performance.now() - lastChange > 250) {
    if (Q.high) { ao.configuration.aoRadius = state.interior ? 0.9 : THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 0.03, 1.5, 8);
      RZ.rays.enabled = !state.interior && RZ.rays.aim(_sunW.copy(camera.position).addScaledVector(sun.position.clone().sub(sun.target.position).normalize(), 4000), RZ.sunCol, RZ.el);
      composer.render(); frames++; }
    refined = true; occTick = -1; updateLabels();          // settled view: refresh label occlusion for every label
  }
}
function loop() { raf = requestAnimationFrame(loop); step(); }
// ---- photo mode: progressive path tracing of the campus core around the view target ----
const _sunW = new THREE.Vector3();
let photoBusy = false;
async function startPhoto(maxSamples = 256) {
  if (RZ.photo || photoBusy || state.interior) return false; photoBusy = true;
  emit('onPhoto', { phase: 'building', samples: 0 });
  try {
    const NEARM = new THREE.Mesh(new THREE.PlaneGeometry(NEAR.size, NEAR.size), new THREE.MeshStandardMaterial({ map: groundU.nearMap.value, roughness: 1 }));
    NEARM.rotation.x = -Math.PI / 2; NEARM.position.set(NEAR.x0 + NEAR.size / 2, -0.02, NEAR.z0 + NEAR.size / 2); NEARM.updateMatrixWorld();
    const pt = await startPathTracer({ renderer, scene, camera, centre: controls.target.clone(), radius: Math.min(700, 120 + camera.position.distanceTo(controls.target) * 1.2), extra: [NEARM], skyTop: skyU.top.value, skyHorizon: skyU.hor.value, onProgress: p => emit('onPhoto', { phase: 'building', value: p.value }) });
    RZ.photo = { pt, max: maxSamples, extra: NEARM, samples: 0 }; emit('onPhoto', { phase: 'tracing', samples: 0, max: maxSamples, triangles: pt.tris });
  } catch (e) { console.warn('Path tracer unavailable:', e); emit('onPhoto', { phase: 'error', message: String(e && e.message || e) }); }
  photoBusy = false; return !!RZ.photo;
}
function photoStep() { const p = RZ.photo; if (p.samples >= p.max) return; p.samples = Math.floor(p.pt.sample()); frames++;
  if (p.samples % 4 === 0 || p.samples >= p.max) emit('onPhoto', { phase: p.samples >= p.max ? 'done' : 'tracing', samples: p.samples, max: p.max }); }
function stopPhoto() { if (!RZ.photo) return; const p = RZ.photo; RZ.photo = null; emit('onPhoto', { phase: 'off' }); invalidate();
  try { p.pt.dispose(); p.extra.geometry.dispose(); p.extra.material.dispose(); } catch (e) { console.warn('photo mode cleanup:', e); } }
T('controls');
setSunTime(opts.sunTime ? new Date(opts.sunTime) : null);
try { await renderer.compileAsync(scene, camera); } catch (e) {}
T('compile');
step(); T('first-frame'); const loadInfo={phases:{...__T}, calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, programs:renderer.info.programs.length};
report(1, 'Ready');
// optional real satellite imagery under the model: Google Map Tiles (key + billing) or Esri World Imagery (free account)
const satKey = opts.googleKey || opts.esriKey, satProvider = opts.googleKey ? 'google' : 'esri';
if (satKey) import('./satellite.js').then(m => m.addSatelliteGround({ provider: satProvider, key: satKey, scene, invalidate, hide: [ctxGroup, croadGroup], onStatus: s => emit('onImagery', s) }))
  .then(g => { G.gsat = g; g.setDaylight(smooth(-6, 6, sunState.el)); invalidate(); })
  .catch(e => { console.warn('Satellite ground unavailable:', e); emit('onImagery', { status: 'error', provider: satProvider, message: String(e && e.message || e) }); });
loop();

return {
  names: NAMES, interiorNames: INTERIORS, views: Object.keys(VIEWS).concat('ground'),
  setView, focusBuilding, select, setEvening, startTour, stopTour, enterInterior, exitInterior,
  walkKey: (k, on) => { on ? walk.keys.add(k) : walk.keys.delete(k); },
  getMode: () => state.mode,
  /** directions: route from 'here' (or a destination id) to a building code or place id; draws the trail */
  navigate: (to, from) => startNav(to, from), navWalk, clearNav: () => clearNav(true), destinations,
  streetView: (x, z, yaw) => streetView(x, z, yaw), exitStreet, resetNorth, setTilt, heading, zoom,
  /** sun for a moment (Date or ISO string) at the campus; null = follow the real clock */
  setSunTime: d => setSunTime(d ? new Date(d) : null),
  /** photo mode: path-trace the current view progressively (high quality); any camera move ends it */
  photoMode: on => (on ? startPhoto(typeof on === 'number' ? on : 256) : (stopPhoto(), Promise.resolve(false))),
  /** walking students on/off (high quality only) */
  setPeople: on => { RZ.life?.setPeople(on); invalidate(); },
  life: () => ({ status: RZ.life?.placementsStatus, students: RZ.life?.studentCount || 0, people: !!RZ.life?.people, ...(RZ.life?.vehicles || {}), reconstruction: !!RZ.twin }),
  realism: () => ({ quality: Q.high ? 'high' : 'low', softShadows: Q.high, skyEnvironment: !!RZ.env, water: RZ.water ? RZ.water.meshes.length : 0, particles: !!RZ.parts, godRays: !!(RZ.rays && RZ.rays.uniforms.strength.value > 0.001), grade: Q.high, photo: RZ.photo ? RZ.photo.samples : null }),
  getSun: () => ({ date: sunState.date, live: sunState.live, azimuth: sunState.az, elevation: sunState.el }),
  setLabels: on => { labelsOn = !!on; updateLabels(); },
  /** keep map labels clear of overlaid UI at the top (px) */
  setLabelInsets: ({ top = 0 } = {}) => { labelTop = top; updateLabels(); },
  /** place the camera (orbit mode), e.g. to match a photograph */
  setCamera: (px, py, pz, tx, ty, tz) => { exitTransient(); if (state.interior) exitInterior(); state.fly = null; setMode('orbit'); camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); controls.update(); invalidate(); },
  /** diagnostics: load phases (ms), draw calls/triangles of the last frame, frames rendered so far */
  stats: () => { const c = { mesh: 0, instanced: 0, other: 0, top: {} }; scene.traverse(o => { if (!o.visible) return; if (o.isInstancedMesh) { c.instanced++; const tr = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; (c.inst ||= []).push([o.count, Math.round(tr), Math.round(tr * o.count)]); } else if (o.isMesh) { c.mesh++; c.meshTris = (c.meshTris || 0) + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; const k = (o.parent === scene ? 'scene' : (o.parent.userData.code || o.parent.parent?.userData.code || 'group')); c.top[k] = (c.top[k] || 0) + 1; } else if (o.isPoints || o.isLine) c.other++; });
    return { ...loadInfo, frames, lastCalls: renderer.info.render.calls, lastTriangles: renderer.info.render.triangles, objects: c, imagery: G.gsat ? G.gsat.progress() : null, osmVisible: ctxGroup.visible, labels: LBL.length }; },
  /** test hook: which building a click at client (x, y) would select */
  pickAt: (cx, cy) => { const r = el.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); return pickCode(); },
  /** test hook: canvas pixel position of a building centre */
  project: code => { const c = boxOf(code).getCenter(new THREE.Vector3()).project(camera); const r = el.getBoundingClientRect(); return { x: r.left + (c.x + 1) / 2 * r.width, y: r.top + (1 - c.y) / 2 * r.height, visible: c.z < 1 }; },
  dispose() {
    cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
    window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
    el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu); el.removeEventListener('dblclick', dbl);
    controls.stopListenToKeyEvents?.(); lblLayer.remove(); G.gsat?.dispose?.();
    stopPhoto(); RZ.life?.dispose(); RZ.twin?.dispose(); RZ.water?.dispose(); RZ.parts?.dispose(); RZ.env?.dispose(); RZ.rays?.dispose(); composer.dispose?.(); moveComposer.dispose?.(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); el.remove();
  },
};
}
