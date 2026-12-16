// @ts-nocheck
/**
 * Gnanamani campus – procedural Three.js engine (generated from the video-render scene; see docs/3D_PIPELINE.md).
 * Building positions/sizes are APPROXIMATE until a site survey is supplied. Interiors are ILLUSTRATIVE.
 * createCampus(container, { quality: 'high'|'low', onSelect, onTour, onMode, onProgress }) → API
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { N8AOPass } from 'n8ao';

export async function createCampus(container, opts = {}) {
let W = Math.max(320, container.clientWidth || 800), H = Math.max(240, container.clientHeight || 450);
const Q = { high: opts.quality !== 'low' };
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
const camera = new THREE.PerspectiveCamera(FOV0, W/H, 1, 7000);
scene.fog = new THREE.Fog(0xcfdde6, 900, 3800);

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

// ---------- ground ----------
const farm=canvasTex(1024,1024,(g,w,h)=>{
  const cols=['#7a8a52','#86925c','#9c9370','#6e8048','#8f9a66','#a89a76','#758650','#7f8e58'];
  g.fillStyle='#7f8d58';g.fillRect(0,0,w,h);
  for(let i=0;i<700;i++){g.fillStyle=cols[(rnd()*cols.length)|0];const x=rnd()*w,y=rnd()*h,a=R(20,75),b=R(20,75);g.fillRect(x,y,a,b);g.strokeStyle='rgba(60,50,25,0.18)';g.lineWidth=1;const hz=rnd()<.5;for(let k=4;k<(hz?b:a);k+=5){g.beginPath();if(hz){g.moveTo(x,y+k);g.lineTo(x+a,y+k);}else{g.moveTo(x+k,y);g.lineTo(x+k,y+b);}g.stroke();}g.strokeStyle='rgba(70,60,30,0.4)';g.lineWidth=2;g.strokeRect(x,y,a,b);}
  for(let i=0;i<10000;i++){g.fillStyle=`rgba(${rnd()<.5?40:200},${rnd()<.5?60:190},30,0.05)`;g.fillRect(rnd()*w,rnd()*h,2,2);}
});
farm.repeat.set(12,12);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshStandardMaterial({map:farm,roughness:1}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const CX0=-410,CX1=410,CZ0=-345,CZ1=258;
const lawnTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#5d7f37';g.fillRect(0,0,w,h);
  for(let i=0;i<26000;i++){const x=rnd()*w,y=rnd()*h,l=R(2,6),a=R(-0.5,0.5);const v=rnd();
    g.strokeStyle=v<0.35?'rgba(44,72,26,0.35)':v<0.7?'rgba(128,150,78,0.24)':'rgba(92,118,56,0.3)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*l,y-Math.cos(a)*l);g.stroke();}
  for(let i=0;i<40;i++){g.fillStyle='rgba(150,130,80,0.05)';g.beginPath();g.arc(rnd()*w,rnd()*h,R(10,50),0,7);g.fill();}});
lawnTex.repeat.set((CX1-CX0)/6,(CZ1-CZ0)/6);
const macroGLSL=`float mh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}float mfbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*mn(p);p*=2.1;a*=.5;}return v;}`;
function macro(matl,amt=0.28,sc=0.012,tint=null){matl.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWP;\n'+macroGLSL).replace('#include <map_fragment>','#include <map_fragment>\n{float m=mfbm(vWP*'+sc.toFixed(4)+');float m2=mfbm(vWP*'+(sc*7).toFixed(4)+'+7.);diffuseColor.rgb*=mix(1.-'+amt.toFixed(2)+',1.+'+(amt*0.5).toFixed(2)+',m)*mix(0.9,1.07,m2);'+(tint?`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(${tint}),smoothstep(.58,.8,m2));`:'')+'}');};matl.needsUpdate=true;}
const lawn=new THREE.Mesh(new THREE.PlaneGeometry(CX1-CX0,CZ1-CZ0),new THREE.MeshStandardMaterial({map:lawnTex,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
macro(lawn.material,0.25,0.01,'1.25,1.1,0.62');macro(ground.material,0.2,0.004);
lawn.rotation.x=-Math.PI/2; lawn.position.set((CX0+CX1)/2,0.03,(CZ0+CZ1)/2); lawn.receiveShadow=true; scene.add(lawn);

// roads
function asphalt(marked){return canvasTex(256,1024,(g,w,h)=>{g.fillStyle='#45464a';g.fillRect(0,0,w,h);
  for(let i=0;i<30000;i++){const v=rnd();g.fillStyle=v<0.5?`rgba(255,255,255,${R(0.03,0.1)})`:`rgba(0,0,0,${R(0.05,0.15)})`;g.fillRect(rnd()*w,rnd()*h,R(1,2.5),R(1,2.5));}
  for(const x of [w*0.27,w*0.73]){const gr=g.createLinearGradient(x-26,0,x+26,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.5,'rgba(0,0,0,0.13)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-26,0,52,h);}
  for(let i=0;i<6;i++){g.fillStyle=`rgba(20,20,20,${R(0.05,0.12)})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,R(10,30),R(20,60),0,0,7);g.fill();}
  g.strokeStyle='rgba(15,15,15,0.35)';g.lineWidth=1.2;for(let i=0;i<5;i++){g.beginPath();let x=rnd()*w,y=rnd()*h;g.moveTo(x,y);for(let k=0;k<6;k++){x+=R(-14,14);y+=R(6,22);g.lineTo(x,y);}g.stroke();}
  if(marked){g.fillStyle='#ece6cf';g.fillRect(w/2-3,0,6,h*0.5);g.fillStyle='#e9e4d0';g.fillRect(5,0,4,h);g.fillRect(w-9,0,4,h);}});}
const roadTex=asphalt(true), roadTexPlain=asphalt(false);
const roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const roadMatP=new THREE.MeshStandardMaterial({map:roadTexPlain,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const kerbTex=canvasTex(64,8,(g,w,h)=>{for(let i=0;i<4;i++){g.fillStyle=i%2?'#f2f0ea':'#181818';g.fillRect(i*16,0,16,h);}});
const kerbMat=new THREE.MeshStandardMaterial({map:kerbTex,roughness:0.7});
const paverTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8d8579';g.fillRect(0,0,w,h);const bw=32,bh=16;for(let y=0;y<h;y+=bh)for(let x=-((y/bh)%2)*bw/2;x<w;x+=bw){const c=R(0.86,1.08);g.fillStyle=`rgb(${(184*c)|0},${(172*c)|0},${(154*c)|0})`;g.fillRect(x+1,y+1,bw-2,bh-2);}
  for(let i=0;i<3000;i++){g.fillStyle=`rgba(0,0,0,${R(0.02,0.08)})`;g.fillRect(rnd()*w,rnd()*h,2,2);}});
const paverMat=new THREE.MeshStandardMaterial({map:paverTex,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const roads=[], fpPaths=[];
function strip(cx,cz,ang,wd,len,material,y,urep){const g=new THREE.PlaneGeometry(wd,len);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){uv.setY(i,uv.getY(i)*len/urep[1]);uv.setX(i,uv.getX(i)*wd/urep[0]);}
  const m=new THREE.Mesh(g,material);m.rotation.x=-Math.PI/2;m.rotation.z=ang;m.position.set(cx,y,cz);m.receiveShadow=true;scene.add(m);return m;}
function road(x1,z1,x2,z2,wd,marked=true,y=0.06,{kerb=true,fp=false}={}){
  const len=Math.hypot(x2-x1,z2-z1), ang=Math.atan2(x2-x1,z2-z1)+Math.PI, cx=(x1+x2)/2, cz=(z1+z2)/2;
  const g=new THREE.PlaneGeometry(wd,len);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*len/14);
  const m=new THREE.Mesh(g,marked?roadMat:roadMatP);m.rotation.x=-Math.PI/2;m.rotation.z=ang;m.position.set(cx,y,cz);m.receiveShadow=true;scene.add(m);
  roads.push([x1,z1,x2,z2,wd+(fp?5.5:0)]);
  const th=Math.atan2(z2-z1,x2-x1), nx=Math.cos(th+Math.PI/2), nz=Math.sin(th+Math.PI/2);
  if(kerb)for(const s of [-1,1]){const k=new THREE.Mesh(boxGeo(0.3,0.22,len),kerbMat);k.position.set(cx+nx*s*(wd/2+0.15),0,cz+nz*s*(wd/2+0.15));k.rotation.y=-th+Math.PI/2;k.receiveShadow=true;scene.add(k);
    if(fp){strip(cx+nx*s*(wd/2+1.55),cz+nz*s*(wd/2+1.55),ang,2.5,len,paverMat,0.075,[2,2]);fpPaths.push({x1:x1+nx*s*(wd/2+1.55),z1:z1+nz*s*(wd/2+1.55),ux:(x2-x1)/len,uz:(z2-z1)/len,len});}}
}
function pad(x,z,w,d,c,y=0.07){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(c,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);footprints.push([x,z,w/2+3,d/2+3]);return m;}
function ellipseRing(cx,cz,rx,rz,wd,material,y=0.065){
  const N=96,pos=[],idx=[];for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    pos.push(cx+c*(rx-wd/2),y,cz+s*(rz-wd/2),cx+c*(rx+wd/2),y,cz+s*(rz+wd/2));
    if(i<N){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const uv=[];for(let i=0;i<=N;i++)uv.push(0,i,1,i);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const m=new THREE.Mesh(g,material);m.receiveShadow=true;scene.add(m);return m;}

// NH-7
const NHZ=292;
road(-4500,NHZ-6,4500,NHZ-6,11,true,0.06,{kerb:false}); road(-4500,NHZ+6,4500,NHZ+6,11,true,0.06,{kerb:false});
{const m=new THREE.Mesh(boxGeo(9000,0.5,1.2),mat('#d9d4c4'));m.position.set(0,0,NHZ);m.receiveShadow=true;scene.add(m);}
road(0,NHZ-11,0,CZ1,16,false,0.06,{kerb:false});
// campus roads
const XROAD=96;
const FP={fp:true};road(0,CZ1,0,152,16,true,0.06,FP); road(0,108,0,70,16,true,0.06,FP);
road(-330,XROAD,330,XROAD,10,true,0.06,FP); road(-100,XROAD,-100,-180,10,true,0.06,FP); road(100,XROAD,100,-180,10,true,0.06,FP);
road(-300,-180,320,-180,10,true,0.06,FP); road(-185,-180,-185,-222,9,false,0.06,FP); road(205,-180,205,-228,9,false,0.06,FP);
road(262,XROAD,262,-180,10,true,0.06,FP); road(8,192,120,192,10,false,0.06,FP);
// roundabout
{const ring=new THREE.Mesh(new THREE.RingGeometry(13,23,64),roadMatP);ring.rotation.x=-Math.PI/2;ring.position.set(0,0.065,130);ring.receiveShadow=true;scene.add(ring);
 const curb=new THREE.Mesh(new THREE.CylinderGeometry(13,13,0.5,48),mat('#d8d0bd'));curb.position.set(0,0.25,130);curb.receiveShadow=true;scene.add(curb);
 const water=new THREE.Mesh(new THREE.CylinderGeometry(8,8,0.6,48),new THREE.MeshStandardMaterial({color:0x3f8fc0,roughness:0.15,metalness:0.2}));water.position.set(0,0.4,130);scene.add(water);
 const ped=new THREE.Mesh(new THREE.CylinderGeometry(1.4,2,3.5,16),mat('#efe6d0'));ped.position.set(0,2,130);ped.castShadow=true;scene.add(ped);
 const bowl=new THREE.Mesh(new THREE.CylinderGeometry(3.2,1.2,1,24),mat('#efe6d0'));bowl.position.set(0,4.2,130);bowl.castShadow=true;scene.add(bowl);
 const jm=new THREE.MeshStandardMaterial({color:0xe8f6ff,transparent:true,opacity:0.65,roughness:0.1,emissive:0x9fd8ff,emissiveIntensity:0.2});
 const jet=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.6,6,10),jm);jet.position.set(0,7.6,130);scene.add(jet);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(1.4,12,8),jm);cap.scale.y=0.6;cap.position.set(0,10.6,130);scene.add(cap);
 for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const j=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,2.6,6),jm);j.position.set(Math.cos(a)*6,1.6,130+Math.sin(a)*6);j.rotation.set(Math.sin(a)*0.35,0,-Math.cos(a)*0.35);scene.add(j);}
 footprints.push([0,130,26,26]);}
// front loop drive (teardrop/ellipse) like the reference top view
const LOOP={cx:0,cz:48,rx:46,rz:21};
ellipseRing(LOOP.cx,LOOP.cz,LOOP.rx,LOOP.rz,9,roadMatP);
for(let i=0;i<48;i++){const a=i/48*Math.PI*2;roads.push([LOOP.cx+Math.cos(a)*LOOP.rx,LOOP.cz+Math.sin(a)*LOOP.rz,LOOP.cx+Math.cos(a+0.14)*LOOP.rx,LOOP.cz+Math.sin(a+0.14)*LOOP.rz,9]);}
{const lg=new THREE.CircleGeometry(1,64);lg.rotateX(-Math.PI/2);lg.scale(LOOP.rx-4.6,1,LOOP.rz-4.6);
 const lt=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#5f8138';g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle='rgba(40,80,20,0.2)';g.fillRect(rnd()*w,rnd()*h,2,2);}});lt.repeat.set(3,2);
 const l=new THREE.Mesh(lg,new THREE.MeshStandardMaterial({map:lt,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));l.position.set(LOOP.cx,0.09,LOOP.cz);l.receiveShadow=true;scene.add(l);
 footprints.push([LOOP.cx,LOOP.cz,LOOP.rx-2,LOOP.rz-2]);}
pad(195,192,150,78,'#b9b3a6'); pad(0,20,70,12,'#d8cfbb',0.08);

// ---------- compound wall ----------
{const wm=mat('#e9dfc6');const add=(x1,z1,x2,z2)=>{const l=Math.hypot(x2-x1,z2-z1);const m=new THREE.Mesh(boxGeo(l,2.4,0.5),wm);m.position.set((x1+x2)/2,0,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);m.castShadow=m.receiveShadow=true;scene.add(m);};
 add(CX0,CZ1,-17,CZ1);add(17,CZ1,CX1,CZ1);add(CX0,CZ0,CX1,CZ0);add(CX0,CZ0,CX0,CZ1);add(CX1,CZ0,CX1,CZ1);}

// ---------- signage ----------
function signTex(lines,{bg='#7e1f24',fg='#f7e9c4',w=2048,h=256,font=[800,120],sub}={}){
  return canvasTex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(14,14,w-28,h-28);
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`${font[0]} ${font[1]}px 'IBM Plex Sans'`;
    if(sub){g.fillText(lines,w/2,h*0.42);g.font=`500 ${font[1]*0.38}px 'IBM Plex Sans'`;g.fillText(sub,w/2,h*0.78);}else g.fillText(lines,w/2,h/2+4);},{repeat:false});
}
// Entrance arch
{const g=new THREE.Group();g.position.set(0,0,CZ1);
 const cm=mat('#efe4cc'),mm=mat('#8f262b');
 for(const sx of [-1,1]){const p=new THREE.Mesh(boxGeo(4.5,15,4.5),cm);p.position.x=sx*17;g.add(p);
   const cap=new THREE.Mesh(boxGeo(5.6,1,5.6),mm);cap.position.set(sx*17,15,0);g.add(cap);
   const s=new THREE.Mesh(boxGeo(3,9,3),cm);s.position.x=sx*23;g.add(s);
   const sc=new THREE.Mesh(boxGeo(3.8,0.8,3.8),mm);sc.position.set(sx*23,9,0);g.add(sc);}
 const beam=new THREE.Mesh(boxGeo(44,5,3.6),mm);beam.position.y=15.5;g.add(beam);
 const crown=new THREE.Mesh(boxGeo(16,3,2.6),cm);crown.position.y=20.5;g.add(crown);
 const st=signTex('GNANAMANI',{w:1024,h:256,font:[800,122],sub:'EDUCATIONAL INSTITUTIONS'});
 for(const sz of [1,-1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(40,4.4),new THREE.MeshStandardMaterial({map:st,roughness:0.6,emissive:0xffffff,emissiveMap:st,emissiveIntensity:0}));nightMats.push(p.material);p.position.set(0,18,sz*1.85);if(sz<0)p.rotation.y=Math.PI;g.add(p);}
 const em=canvasTex(512,128,(c,w,h)=>{c.fillStyle='#efe4cc';c.fillRect(0,0,w,h);c.fillStyle='#8f262b';c.font='800 70px \"IBM Plex Sans\"';c.textAlign='center';c.textBaseline='middle';c.fillText('GCT · GCE',w/2,h/2+3);},{repeat:false});
 const cp=new THREE.Mesh(new THREE.PlaneGeometry(14,2.6),new THREE.MeshStandardMaterial({map:em}));cp.position.set(0,22,1.31);g.add(cp);
 shadowAll(g);scene.add(g);
 labels.push({name:'Main Entrance Arch',sub:'NH-7, A.K. Samuthiram, Pachal',p:[0,23,CZ1],t0:9.8,t1:12.2});
}

// ---------- MAIN BUILDING (from reference: crescent wings, glass drum, beige towers) ----------
const towerTex=canvasTex(128,115,(g,w,h)=>{g.fillStyle='#dcc28e';g.fillRect(0,0,w,h);
  for(let i=0;i<200;i++){g.fillStyle=`rgba(90,60,20,${R(0.01,0.04)})`;g.fillRect(rnd()*w,rnd()*h,R(2,8),R(2,10));}
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5d84a6');gr.addColorStop(1,'#2a4660');g.fillStyle=gr;g.fillRect(w/2-13,6,26,h-12);
  g.fillStyle='rgba(255,255,255,0.18)';g.fillRect(w/2-10,8,5,h-16);g.fillStyle='#ead6aa';g.fillRect(0,h-4,w,4);});
const towerEm=canvasTex(128,115,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#ffd590';g.fillRect(w/2-13,6,26,h-12);});
const towerMat=new THREE.MeshStandardMaterial({map:towerTex,emissiveMap:towerEm,emissive:0xffffff,emissiveIntensity:0,roughness:0.8});nightMats.push(towerMat);
function tower(x,z,r,floors,parent){
  const h=floors*FLR+3; const circ=2*Math.PI*r;
  const g=new THREE.CylinderGeometry(r,r,h,40,1,false);g.translate(0,h/2+0.9,0);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round(circ/BAY),uv.getY(i)*h/FLR);
  const m=new THREE.Mesh(g,[towerMat,mat('#cfc8bb'),mat('#cfc8bb')]);m.position.set(x,0,z);parent.add(m);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(r+0.6,r+0.6,0.8,40),mat('#f4efe4'));cap.position.set(x,h+1.2,z);parent.add(cap);
  for(let i=1;i<floors;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(r+0.25,r+0.25,0.3,40),mat('#ead6aa'));b.position.set(x,0.9+i*FLR,z);parent.add(b);}
  return h;
}
// ---------- Main Block, modelled on the aerial photograph ----------
// G+3 quadrangle: open verandas with white square columns and pale-yellow parapet bands; semicircular central bay with
// curved balconies; cylindrical stair drums with rows of vertical slits; taller rear centre block with two-tier rooftop
// pavilions. All parts are merged per material, so the whole block is a handful of draw calls.
{
  const MB=new THREE.Group(); scene.add(MB);
  const PL=0.9, FH=3.6, NF=4, BW=4.2, FZ=16, RB=9;
  const lv=i=>PL+i*FH, ROOFY=lv(NF);
  const M={
    white:new THREE.MeshStandardMaterial({color:0xebe7dc,roughness:0.92}),
    yel:new THREE.MeshStandardMaterial({color:0xe2cd86,roughness:0.9}),
    yel2:new THREE.MeshStandardMaterial({color:0xe2cd86,roughness:0.9,side:THREE.DoubleSide}),
    plinth:new THREE.MeshStandardMaterial({color:0xd9cfb8,roughness:0.95}),
    roof:new THREE.MeshStandardMaterial({color:0xcfcbc1,roughness:0.97}),
    ochre:new THREE.MeshStandardMaterial({color:0xd9b862,roughness:0.75}),
  };
  // inner veranda wall: white plaster, dark glazed window per bay, painted soffit shadow and floor-line grime
  const winTex=canvasTex(256,220,(g,w,h)=>{g.fillStyle='#bdb6a7';g.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){g.fillStyle=`rgba(${rnd()<.5?90:255},${rnd()<.5?80:250},60,${R(0.015,0.04)})`;g.fillRect(rnd()*w,rnd()*h,R(1,3),R(1,3));}
    let gr=g.createLinearGradient(0,0,0,46);gr.addColorStop(0,'rgba(40,36,30,0.55)');gr.addColorStop(1,'rgba(60,55,45,0)');g.fillStyle=gr;g.fillRect(0,0,w,46);
    g.fillStyle='#a9a293';g.fillRect(38,58,180,118);g.fillStyle='#1c2128';g.fillRect(44,64,168,106);
    gr=g.createLinearGradient(44,64,212,170);gr.addColorStop(0,'rgba(150,165,178,0.22)');gr.addColorStop(0.55,'rgba(60,72,84,0.05)');gr.addColorStop(1,'rgba(30,36,42,0)');g.fillStyle=gr;g.fillRect(44,64,168,106);
    g.fillStyle='#a9a293';g.fillRect(126,64,4,106);g.fillRect(44,112,168,3);
    gr=g.createLinearGradient(0,h-30,0,h);gr.addColorStop(0,'rgba(90,78,55,0)');gr.addColorStop(1,'rgba(90,78,55,0.25)');g.fillStyle=gr;g.fillRect(0,h-30,w,30);});
  const wallM=new THREE.MeshStandardMaterial({map:winTex,roughness:0.85});
  // stair drum skin: pale yellow with a tall dark slit per tile and a floor band
  const slitTex=canvasTex(128,220,(g,w,h)=>{g.fillStyle='#e1cc87';g.fillRect(0,0,w,h);
    for(let i=0;i<700;i++){g.fillStyle=`rgba(${rnd()<.5?120:255},${rnd()<.5?100:240},60,${R(0.02,0.05)})`;g.fillRect(rnd()*w,rnd()*h,R(1,3),R(1,3));}
    g.fillStyle='#d4bf7a';g.fillRect(0,h-16,w,16);g.fillStyle='#ece0b4';g.fillRect(0,h-18,w,2);
    g.fillStyle='#262a2e';g.fillRect(w*0.33,26,w*0.34,h-62);
    const gr=g.createLinearGradient(w*0.33,0,w*0.67,0);gr.addColorStop(0,'rgba(0,0,0,0.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(w*0.33,26,w*0.12,h-62);});
  const drumM=new THREE.MeshStandardMaterial({map:slitTex,roughness:0.88});
  const P={white:[],yel:[],yel2:[],plinth:[],roof:[],ochre:[],wall:[],drum:[]};
  const add=(k,g,x=0,y=0,z=0,ry=0)=>{if(ry)g.rotateY(ry);g.translate(x,y,z);P[k].push(g);return g;};
  const bx=(k,w,h,d,x,y,z,ry=0)=>add(k,new THREE.BoxGeometry(w,h,d),x,y,z,ry);
  const tiledBox=(w,h,d,tw,th)=>{const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv;const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*dims[f][0]/tw,uv.getY(i)*dims[f][1]/th);}return g;};
  const skip=[];   // x/z ranges where veranda columns/parapets are replaced by the bay or a drum
  const skipped=(x,z)=>skip.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  // a wing with an open veranda (3 m deep) on one side
  function wing(x0,x1,z0,z1,face,floors=NF){
    const VD=3, top=lv(floors); let a=x0,b=x1,c=z0,d=z1;
    if(face==='+z')d-=VD; if(face==='-z')c+=VD; if(face==='+x')b-=VD; if(face==='-x')a+=VD;
    add('wall',tiledBox(b-a,top-PL,d-c,BW,FH),(a+b)/2,(PL+top)/2,(c+d)/2);
    bx('plinth',x1-x0+0.4,PL,z1-z0+0.4,(x0+x1)/2,PL/2,(z0+z1)/2);
    for(let i=1;i<=floors;i++)bx(i===floors?'roof':'white',x1-x0+0.5,0.34,z1-z0+0.5,(x0+x1)/2,lv(i)-0.17,(z0+z1)/2);
    // roof parapet all round
    const ph=1.0, py=top+ph/2;
    bx('white',x1-x0+0.5,ph,0.24,(x0+x1)/2,py,z0-0.13);bx('white',x1-x0+0.5,ph,0.24,(x0+x1)/2,py,z1+0.13);
    bx('white',0.24,ph,z1-z0+0.5,x0-0.13,py,(z0+z1)/2);bx('white',0.24,ph,z1-z0+0.5,x1+0.13,py,(z0+z1)/2);
    // veranda edge: parapet bands (yellow) on upper floors, white square columns every bay
    const along=face==='+z'||face==='-z', L=along?x1-x0:z1-z0, n=Math.max(1,Math.round(L/BW));
    const ex=face==='+x'?x1:face==='-x'?x0:0, ez=face==='+z'?z1:face==='-z'?z0:0;
    for(let k=0;k<=n;k++){const t=k/n, x=along?x0+t*L:ex, z=along?ez:z0+t*L;if(!skipped(x,z))bx('white',0.5,top-PL,0.5,x,(PL+top)/2,z);}
    for(let i=1;i<floors;i++){const y=lv(i)+0.55;
      // split each band where a bay/drum interrupts it
      const segs=[];let s0=null;for(let k=0;k<=n*4;k++){const t=k/(n*4),x=along?x0+t*L:ex,z=along?ez:z0+t*L,ok=!skipped(x,z);if(ok&&s0===null)s0=t;if((!ok||k===n*4)&&s0!==null){segs.push([s0,t]);s0=null;}}
      for(const [t0,t1] of segs){const l=(t1-t0)*L;if(l<0.5)continue;const m=(t0+t1)/2;
        if(along)bx('yel',l,1.1,0.26,x0+m*L,y,ez);else bx('yel',0.26,1.1,l,ex,y,z0+m*L);}}
    footprints.push([(x0+x1)/2,(z0+z1)/2,(x1-x0)/2+2,(z1-z0)/2+2]);
  }
  // stair drum: yellow cylinder with slit rows, white cap
  function drum(x,z,r=4.6){
    const h=ROOFY+1.8, circ=2*Math.PI*r; const g=new THREE.CylinderGeometry(r,r,h-PL,40,1,true);const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round(circ/1.45),uv.getY(i)*(h-PL)/FH);
    add('drum',g,x,(h+PL)/2,z);
    add('plinth',new THREE.CylinderGeometry(r+0.25,r+0.25,PL,40),x,PL/2,z);
    add('white',new THREE.CylinderGeometry(r+0.35,r+0.35,0.5,40),x,h+0.2,z);
    add('roof',new THREE.CylinderGeometry(r+0.05,r+0.05,0.2,40),x,h+0.5,z);
    skip.push([x-r-0.8,x+r+0.8,z-r-0.8,z+r+0.8]);footprints.push([x,z,r+2,r+2]);
  }
  // pavilion (chhatri): open base with corner piers, two flared tiers, finial
  function pavilion(x,y,z,s=1){
    for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]])bx('yel',0.6*s,2.6*s,0.6*s,x+dx*2.6*s,y+1.3*s,z+dz*2.6*s);
    bx('yel',6.4*s,0.5*s,6.4*s,x,y+2.85*s,z);
    const t1=new THREE.ConeGeometry(4.9*s,1.9*s,4,1);t1.rotateY(Math.PI/4);add('ochre',t1,x,y+4.0*s,z);
    bx('yel',3.2*s,1.2*s,3.2*s,x,y+5.3*s,z);
    const t2=new THREE.ConeGeometry(2.9*s,1.5*s,4,1);t2.rotateY(Math.PI/4);add('ochre',t2,x,y+6.6*s,z);
    add('ochre',new THREE.CylinderGeometry(0.05*s,0.18*s,1.3*s,8),x,y+7.9*s,z);
  }

  drum(-72,FZ-5); drum(40,FZ-2.6);
  skip.push([-RB-0.5,RB+0.5,FZ-4,FZ+RB+2]);
  wing(-72,74,2,FZ,'+z');                 // front wing (faces the lawns and the loop road)
  wing(-72,-58,-60,2,'+x');                // left wing (veranda faces the courtyard)
  wing(60,74,-60,2,'-x');                  // right wing
  wing(-72,74,-62,-48,'+z');               // rear wing
  wing(-22,22,-70,-48,'+z',6);            // taller rear centre block (G+5)
  pavilion(0,lv(6)+1.0,-60,1.15); pavilion(-18,lv(6)+1.0,-60,0.6); pavilion(18,lv(6)+1.0,-60,0.6);

  // semicircular central bay: inner glazed wall, curved floor plates, yellow balcony bands, round columns, crown band, steps
  const half=(r,h,open=false)=>new THREE.CylinderGeometry(r,r,h,40,1,open,-Math.PI/2,Math.PI);
  { const r0=RB-3.2, g=half(r0,ROOFY-PL,true), uv=g.attributes.uv; for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round(Math.PI*r0/BW),uv.getY(i)*(ROOFY-PL)/FH); add('wall',g,0,(PL+ROOFY)/2,FZ); }
  for(let i=0;i<=NF;i++)add(i===NF?'roof':'white',half(RB+0.25,0.34),0,lv(i)-0.17,FZ);
  add('plinth',half(RB+0.3,PL),0,PL/2,FZ);
  for(let i=1;i<NF;i++){add('yel2',half(RB+0.1,1.1,true),0,lv(i)+0.55,FZ);add('white',half(RB+0.18,0.12,true),0,lv(i)+1.13,FZ);}
  add('yel2',half(RB+0.1,1.7,true),0,ROOFY+0.85,FZ); add('white',half(RB+0.2,0.18,true),0,ROOFY+1.75,FZ);
  for(let k=0;k<=8;k++){const a=-Math.PI/2+k/8*Math.PI;add('white',new THREE.CylinderGeometry(0.32,0.32,ROOFY-PL,12),Math.sin(a)*(RB-0.35),(PL+ROOFY)/2,FZ+Math.cos(a)*(RB-0.35));}
  for(let s=1;s<=3;s++)add('plinth',half(RB+0.3+s*0.9,PL*(1-s/4)),0,PL*(1-s/4)/2,FZ);
  // "MAIN BLOCK" lettering on the first-floor band, as in the photograph
  const st=canvasTex(512,96,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#3c3a33';g.font="600 64px 'IBM Plex Sans'";g.textAlign='center';g.textBaseline='middle';g.fillText('MAIN BLOCK',w/2,h/2+3);},{repeat:false});
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.6,0.68),new THREE.MeshStandardMaterial({map:st,transparent:true,roughness:0.8}));sign.position.set(0,lv(1)+0.55,FZ+RB+0.17);MB.add(sign);

  for(const k in P){if(!P[k].length)continue;const m=new THREE.Mesh(mergeGeometries(P[k]),k==='wall'?wallM:k==='drum'?drumM:M[k]);m.castShadow=true;m.receiveShadow=true;MB.add(m);}
  footprints.push([0,FZ+5,RB+4,RB]);
}
// open-frame staircase tower with overhead tank (right of the Main Block, as in the photograph)
{
  const g=new THREE.Group();g.position.set(92,0,4);const parts=[],dark=[];const S=5.4,H=20.5,FH=3.6;
  const b=(arr,w,h,d,x,y,z,rx=0)=>{const q=new THREE.BoxGeometry(w,h,d);if(rx)q.rotateX(rx);q.translate(x,y,z);arr.push(q);};
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])b(parts,0.55,H,0.55,x*S/2,H/2,z*S/2);
  for(let y=FH;y<H;y+=FH){b(parts,S,0.45,0.4,0,y,-S/2);b(parts,S,0.45,0.4,0,y,S/2);b(parts,0.4,0.45,S,-S/2,y,0);b(parts,0.4,0.45,S,S/2,y,0);
    b(parts,S-0.6,0.22,1.2,0,y-0.1,S/2-0.9);                                   // landing
    const fl=Math.hypot(FH,S-1.6);b(dark,1.1,0.22,fl,-0.9,y-FH/2,0,Math.atan2(FH,S-1.6));} // flight
  b(parts,S+0.6,3.2,S+0.6,0,H+1.6,0);b(parts,S+0.8,0.3,S+0.8,0,H+3.3,0);b(parts,S+0.4,0.9,S+0.4,0,0.45,0);
  const m1=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({color:0xf1eee6,roughness:0.9}));
  const m2=new THREE.Mesh(mergeGeometries(dark),new THREE.MeshStandardMaterial({color:0xd8d2c4,roughness:0.95}));
  for(const m of [m1,m2]){m.castShadow=m.receiveShadow=true;g.add(m);}scene.add(g);footprints.push([92,4,6,6]);
}

// ---------- academic blocks ----------
function addBlock(o,name,sub,t0,t1){const b=realBlock(o);labels.push({name,sub,p:[o.x,b.top,o.z],t0,t1});return b;}
addBlock({x:-160,z:12,w:64,d:20,floors:4},'EEE Block','Electrical & Electronics Engg.',22.8,25.8);
addBlock({x:-165,z:-82,w:60,d:20,floors:3},'Mech Block','Mechanical Engineering',26.1,29.2);
for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(-205+i*26,0,-128);
  g.add(new THREE.Mesh(boxGeo(22,6,30),mat('#e3dccb')));
  const r=new THREE.Mesh(new THREE.CylinderGeometry(11.5,11.5,30.5,24,1,false,-Math.PI/2,Math.PI),mat('#8d9aa3',{metalness:0.5,roughness:0.5}));r.scale.set(1,1,0.35);r.position.y=6;r.rotation.set(-Math.PI/2,0,0);g.add(r);
  shadowAll(g);scene.add(g);rising.push({g,delay:1.4});footprints.push([-205+i*26,-128,15,19]);}
addBlock({x:-52,z:-128,w:58,d:20,floors:4},'Civil Block','Academic block',29.5,32.6);
addBlock({x:58,z:-128,w:58,d:20,floors:4},'ECE Block','Electronics & Communication Engg.',32.9,36.0);
addBlock({x:165,z:12,w:62,d:20,floors:4},'PG Block','MBA · MCA',39.7,42.8);
{
  const b=building({x:168,z:-80,w:50,d:26,floors:3,pal:'lib',tank:false});
  const drum=new THREE.Mesh(new THREE.CylinderGeometry(13,13,13,40),new THREE.MeshStandardMaterial({color:0x6f9fc4,roughness:0.05,metalness:0.92}));
  drum.position.set(-26,0.9+6.5,8);drum.castShadow=true;b.g.add(drum);
  const dc=new THREE.Mesh(new THREE.CylinderGeometry(14,14,1.2,40),mat('#eef3f5'));dc.position.set(-26,14,8);dc.castShadow=true;b.g.add(dc);
  for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(13.3,13.3,0.35,40),mat('#eef3f5'));r.position.set(-26,0.9+FLR*(i+1)-0.6,8);b.g.add(r);}
  labels.push({name:'Central Library',sub:'39,119 books · 1,074 e-journals',p:[168,b.top,-80],t0:36.3,t1:39.4});
}
{
  const a=realBlock({x:335,z:5,w:70,d:22,floors:4});
  realBlock({x:330,z:-80,w:60,d:20,floors:4,rot:Math.PI/2},{entrance:false});
  realBlock({x:335,z:-150,w:60,d:20,floors:3},{entrance:false});
  const st=signTex('GNANAMANI COLLEGE OF ENGINEERING',{bg:'#1f4a76',fg:'#f2f6fa',w:2048,h:160,font:[800,96]});
  const s=new THREE.Mesh(new THREE.PlaneGeometry(30,2.4),new THREE.MeshStandardMaterial({map:st,emissive:0xffffff,emissiveMap:st,emissiveIntensity:0}));nightMats.push(s.material);
  s.position.set(0,0.9+4*FLR+FLR*1.4-1.4,14.7);s.scale.set(0.42,0.6,1);a.g.add(s);
  labels.push({name:'Gnanamani College of Engineering',sub:'Sister college · est. 2009',p:[335,a.top-6,5],t0:43.1,t1:47.0});
}
// hostels
{
  const b1=building({x:-190,z:-250,w:96,d:18,floors:5,pal:'hostel'}); building({x:-250,z:-300,w:18,d:70,floors:5,pal:'hostel'});building({x:-130,z:-300,w:18,d:70,floors:5,pal:'hostel'});
  labels.push({name:"Boys' Hostels",sub:'3 hostels · 200 rooms',p:[-190,b1.top,-250],t0:54.4,t1:58.0});
  const b2=building({x:205,z:-255,w:92,d:18,floors:5,pal:'hostel'}); building({x:150,z:-305,w:18,d:66,floors:5,pal:'hostel'});
  labels.push({name:"Girls' Hostel",sub:'80 rooms',p:[205,b2.top,-255],t0:50.6,t1:54.4});
  building({x:-20,z:-262,w:50,d:24,floors:1,tank:false});
}
// sports ground & courts
{
  const tr=canvasTex(1024,700,(g,w,h)=>{
    g.fillStyle='#6f9c3e';g.fillRect(0,0,w,h);const cx=w/2,cy=h/2;
    function stad(r,a){g.beginPath();g.moveTo(cx-a,cy-r);g.lineTo(cx+a,cy-r);g.arc(cx+a,cy,r,-Math.PI/2,Math.PI/2);g.lineTo(cx-a,cy+r);g.arc(cx-a,cy,r,Math.PI/2,Math.PI*1.5);g.closePath();}
    g.fillStyle='#b5523b';stad(300,200);g.fill();
    g.strokeStyle='rgba(255,255,255,0.8)';g.lineWidth=2;for(let i=0;i<6;i++){stad(300-i*12,200);g.stroke();}
    g.fillStyle='#5f9a35';stad(228,200);g.fill();
    for(let i=0;i<10;i++){g.fillStyle=i%2?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.04)';g.fillRect(cx-330+i*66,cy-190,66,380);}
    g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(cx-310,cy-180,620,360);g.beginPath();g.moveTo(cx,cy-180);g.lineTo(cx,cy+180);g.stroke();
    g.beginPath();g.arc(cx,cy,55,0,7);g.stroke();g.strokeRect(cx-310,cy-90,90,180);g.strokeRect(cx+220,cy-90,90,180);
  },{repeat:false});
  const f=new THREE.Mesh(new THREE.PlaneGeometry(150,102),new THREE.MeshStandardMaterial({map:tr,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
  f.rotation.x=-Math.PI/2;f.position.set(-285,0.08,140);f.receiveShadow=true;scene.add(f);footprints.push([-285,140,80,56]);
  const pv=new THREE.Group();pv.position.set(-285,0,83);
  pv.add(new THREE.Mesh(boxGeo(50,3,8),mat('#d9d1bf')));
  const rf=new THREE.Mesh(boxGeo(52,0.5,10),mat('#8f262b'));rf.position.y=8;rf.rotation.x=0.08;pv.add(rf);
  for(let i=-2;i<=2;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,8,8),mat('#eee'));c.position.set(i*12,4,-3.5);pv.add(c);}
  shadowAll(pv);scene.add(pv);rising.push({g:pv,delay:1.2});
  for(const sx of [-1,1]){const gl=new THREE.Mesh(boxGeo(0.3,2.4,7.3),mat('#ffffff'));gl.position.set(-285+sx*61,0.1,140);gl.castShadow=true;scene.add(gl);}
  const ct=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#2f6f8f';g.fillRect(0,0,w/2-6,h);g.fillStyle='#3d7a4a';g.fillRect(w/2+6,0,w/2-6,h);g.strokeStyle='#fff';g.lineWidth=3;
    g.strokeRect(14,14,w/2-34,h-28);g.beginPath();g.moveTo(w/4-3,14);g.lineTo(w/4-3,h-14);g.stroke();g.beginPath();g.arc(w/4-3,h/2,24,0,7);g.stroke();
    g.strokeRect(w/2+20,14,w/2-34,h-28);g.beginPath();g.moveTo(w/2+20,h/2);g.lineTo(w-14,h/2);g.stroke();},{repeat:false});
  const ctm=new THREE.Mesh(new THREE.PlaneGeometry(70,34),new THREE.MeshStandardMaterial({map:ct,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
  ctm.rotation.x=-Math.PI/2;ctm.position.set(-62,0.08,170);ctm.receiveShadow=true;scene.add(ctm);footprints.push([-62,170,38,20]);
  labels.push({name:'Sports Ground',sub:'Track · football · cricket · courts',p:[-250,4,140],t0:2.0,t1:4.8});
  labels.push({name:'College Bus Bay',sub:'Fleet of 40 buses',p:[195,5,192],t0:2.2,t1:4.8});
  labels.push({name:'Sports Ground',sub:'37,577 m² playground',p:[-285,3,140],t0:58.4,t1:62.0});
}

// ---------- highway-front block (from street-view photo) ----------
{const b=realBlock({x:-140,z:222,w:104,d:18,floors:3});
 footprints.push([-140,244,62,14]);
 labels.push({name:'Academic Block',sub:'NH-7 frontage',p:[-140,b.top,222],t0:6.9,t1:9.6});
 // hoardings on the compound wall
 const ads=[['UNIVERSITY RANK HOLDERS','100+'],['NAAC','A GRADE'],['PLACED STUDENTS','4,500+'],['AUTONOMOUS','INSTITUTION'],['NBA','ACCREDITED'],['ADMISSIONS','OPEN'],['ALUMNI','6,200+']];
 let k=0;for(let x=-330;x<-30;x+=42){const [t1,t2]=ads[k++%ads.length];
  const tx=canvasTex(512,224,(g,w,h)=>{g.fillStyle='#1c4c8c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);
    g.fillStyle='#f2c66d';g.font='700 30px \"IBM Plex Sans\"';g.textAlign='center';g.fillText('GNANAMANI',w/2,52);g.fillStyle='#fff';g.font='600 30px \"IBM Plex Sans\"';g.fillText(t1,w/2,108);g.font='800 70px \"IBM Plex Sans\"';g.fillText(t2,w/2,186);},{repeat:false});
  const bd=new THREE.Mesh(new THREE.BoxGeometry(9,4,0.25),[mat('#163b6b'),mat('#163b6b'),mat('#163b6b'),mat('#163b6b'),new THREE.MeshStandardMaterial({map:tx,roughness:0.6}),mat('#163b6b')]);
  bd.position.set(x,4.4,CZ1+0.6);bd.castShadow=true;scene.add(bd);
  for(const sx of [-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,2.6,6),mat('#555'));p.position.set(x+sx*3.6,1.3,CZ1+0.7);scene.add(p);}}
}
const bollardTex=canvasTex(32,64,(g,w,h)=>{g.fillStyle='#f4f4f0';g.fillRect(0,0,w,h);g.fillStyle='#1b1b1b';g.fillRect(0,h*0.38,w,h*0.3);},{repeat:false});
const bollards=[];for(let x=-900;x<=900;x+=9){if(Math.abs(x)<26)continue;bollards.push([x,NHZ-13.2,1]);}
const scrub=[];for(let i=0;i<700;i++){const x=R(-900,900),z=R(CZ1+3,NHZ-14.5);if(Math.abs(x)<24)continue;scrub.push([x,z,R(0.5,1.2)]);}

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
{ // two parking lots beside the main-building loop
  const PX=16; const lt=canvasTex(30*PX,20*PX,(g,w,h)=>{g.fillStyle='#4a4b4e';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=rnd()<.5?`rgba(255,255,255,${R(0.03,0.08)})`:`rgba(0,0,0,${R(0.05,0.12)})`;g.fillRect(rnd()*w,rnd()*h,2,2);}
    g.fillStyle='#ecebe4';for(let k=0;k<=11;k++){const x=(0.95+k*2.6)*PX;g.fillRect(x-1.5,0,3,5.5*PX);g.fillRect(x-1.5,h-5.5*PX,3,5.5*PX);}g.fillRect(0,5.5*PX,w,3);g.fillRect(0,h-5.5*PX-3,w,3);},{repeat:false});
  const lm=new THREE.MeshStandardMaterial({map:lt,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  const cars=[];
  for(const sx of [-1,1]){const cx=sx*74,cz=60;const p=new THREE.Mesh(new THREE.PlaneGeometry(30,20),lm);p.rotation.x=-Math.PI/2;p.position.set(cx,0.085,cz);p.receiveShadow=true;scene.add(p);
    footprints.push([cx,cz,17,12]);
    for(let k=0;k<11;k++){const x=cx-15+0.95+1.3+k*2.6;if(rnd()<0.78)cars.push([x,cz-10+2.75,Math.PI/2+(rnd()<0.5?0:Math.PI)]);if(rnd()<0.72)cars.push([x,cz+10-2.75,Math.PI/2+(rnd()<0.5?0:Math.PI)]);}}
  carFleet(cars);
}

function busGeo(){const a=new THREE.BoxGeometry(11,1.5,2.5);a.translate(0,1.25,0);const b=new THREE.BoxGeometry(10.6,0.95,2.52);b.translate(0.1,2.45,0);const c=new THREE.BoxGeometry(11,0.35,2.5);c.translate(0,3.08,0);
  const col=(g,hex)=>{const cc=new THREE.Color(hex);const n=g.attributes.position.count;const arr=new Float32Array(n*3);for(let i=0;i<n;i++){arr[i*3]=cc.r;arr[i*3+1]=cc.g;arr[i*3+2]=cc.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));return g;};
  const wl=[];for(const [x,z] of [[3.6,1.2],[3.6,-1.2],[-3.4,1.2],[-3.4,-1.2]]){const w=new THREE.CylinderGeometry(0.5,0.5,0.3,14);w.rotateX(Math.PI/2);w.translate(x,0.5,z);wl.push(w);}a.translate(0,0.25,0);b.translate(0,0.25,0);c.translate(0,0.25,0);
  return mergeGeometries([col(a,'#f2b705'),col(b,'#1d2a33'),col(c,'#f4f4f0'),col(mergeGeometries(wl),'#161616')]);}
const vmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.35,metalness:0.25});
const BG=busGeo();
{const im=new THREE.InstancedMesh(BG,vmat,40);const m=new THREE.Matrix4();let k=0;
  for(let r=0;r<4;r++)for(let c=0;c<10;c++){m.makeRotationY(Math.PI/2);m.setPosition(140+c*12.5,0.1,165+r*18);im.setMatrixAt(k++,m);}
  im.castShadow=im.receiveShadow=true;scene.add(im);}
const movers=[];   // (animated buses removed: the model is static)
const traffic=[];  // (moving highway traffic removed)

report(0.45, 'Planting trees');
// ---------- vegetation ----------
// keep view corridors in front of building faces clear of trees
footprints.push([-160,47,55,23],[0,-95,80,20],[182,-40,45,26],[337,46,48,26]);
function blocked(x,z,pd=0){for(const[fx,fz,hw,hd] of footprints)if(Math.abs(x-fx)<hw+pd&&Math.abs(z-fz)<hd+pd)return true;
  for(const[x1,z1,x2,z2,wd] of roads){const dx=x2-x1,dz=z2-z1,L2=dx*dx+dz*dz;let t=((x-x1)*dx+(z-z1)*dz)/L2;t=clamp(t,0,1);if(Math.hypot(x-(x1+dx*t),z-(z1+dz*t))<wd/2+3+pd)return true;}return false;}
T('buildings+roads');
const round=[],ashoka=[],palms=[],hedges=[],flowers=[];
for(let x=-1400;x<=1400;x+=R(16,26)){for(const side of [-1,1]){const z=NHZ+side*R(17,21);if(Math.abs(x)<70||(side<0&&x>-215&&x<-60))continue;round.push([x,z,R(1.2,1.6)]);}}
for(let i=0;i<4000&&round.length<1500;i++){const x=R(CX0+6,CX1-6),z=R(CZ0+6,CZ1-6);if(!blocked(x,z))round.push([x,z,R(0.8,1.35)]);}
for(let z=CZ1-14;z>70;z-=11){if(Math.abs(z-130)<30||Math.abs(z-XROAD)<12)continue;for(const sx of [-1,1])ashoka.push([sx*14.8,z,R(0.9,1.1)]);}
for(let x=-300;x<=300;x+=10){if(Math.abs(x)<20||Math.abs(Math.abs(x)-100)<8)continue;ashoka.push([x,XROAD+10.2,R(0.9,1.1)]);}
// loop lawn: palms + hedges + flowers (reference look)
for(let i=0;i<14;i++){const a=i/14*Math.PI*2;palms.push([LOOP.cx+Math.cos(a)*(LOOP.rx-9),LOOP.cz+Math.sin(a)*(LOOP.rz-7),R(0.75,0.95)]);}
for(let i=0;i<120;i++){const a=i/120*Math.PI*2;const ta=-Math.atan2(LOOP.rz*Math.cos(a),-LOOP.rx*Math.sin(a));hedges.push([LOOP.cx+Math.cos(a)*(LOOP.rx-5.6),LOOP.cz+Math.sin(a)*(LOOP.rz-5.6),0.8,ta]);hedges.push([LOOP.cx+Math.cos(a)*(LOOP.rx+5.8),LOOP.cz+Math.sin(a)*(LOOP.rz+5.8),0.8,ta]);}
for(let b=0;b<6;b++){const ba=b/6*Math.PI*2+0.5;const bx=LOOP.cx+Math.cos(ba)*(LOOP.rx-15),bz=LOOP.cz+Math.sin(ba)*(LOOP.rz-9);for(let i=0;i<55;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());flowers.push([bx+Math.cos(a)*r*5,bz+Math.sin(a)*r*2.6,R(0.35,0.5)]);}}
for(let z=CZ1-6;z>155;z-=2.6)for(const sx of [-1,1])hedges.push([sx*12.3,z,1,Math.PI/2]);
for(let x=-300;x<=300;x+=2.6){if(Math.abs(x)<16||Math.abs(Math.abs(x)-100)<10)continue;hedges.push([x,XROAD-9.0,1,0]);}
// palms along wings (reference)
for(const sgn of [-1,1])for(let a=20;a<52;a+=6){const am=a*D2R;palms.push([Math.sin(am)*sgn*60,70-Math.cos(am)*60,R(0.7,0.9)]);}
for(let i=0;i<20000&&(palms.length<(Q.high?700:300)||round.length<(Q.high?2600:1650));i++){const x=R(-2200,2200),z=R(-2000,1400);
  if(x>CX0-8&&x<CX1+8&&z>CZ0-8&&z<CZ1+8)continue; if(Math.abs(z-NHZ)<22)continue;
  const gv=Math.sin(x*0.004)*Math.cos(z*0.005)+Math.sin(x*0.011+z*0.007)*0.5; const dc=Math.hypot(x,z+40);if(gv<(dc<900?0.05:0.35))continue;
  if(rnd()<0.55){if(palms.length<(Q.high?700:300)){const k=R(0.8,1.2);palms.push([x,z,(Math.hypot(x,z-330)<90||Math.hypot(x+110,z-300)<70)?0.0001:k]);}}else if(round.length<(Q.high?2600:1650))round.push([x,z,R(0.8,1.4)]);}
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
const nearT=[],farT=[];for(const r of round){if((r[0]>CX0-10&&r[0]<CX1+10&&r[1]>CZ0-10&&r[1]<CZ1+10)||Math.abs(r[1]-NHZ)<40)nearT.push(r);else farT.push(r);}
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
for(let z=CZ1-8;z>70;z-=18)for(const sx of [-1,1])if(Math.abs(z-130)>26)lampPos.push([sx*10.9,z]);
for(let x=-320;x<=320;x+=22)lampPos.push([x,XROAD+8.0]);
for(let z=XROAD-12;z>-176;z-=22){lampPos.push([-107.9,z]);lampPos.push([107.9,z]);lampPos.push([269.9,z]);}
for(let x=-290;x<=310;x+=22)lampPos.push([x,-172.1]);
for(let i=0;i<16;i++){const a=i/16*Math.PI*2;lampPos.push([LOOP.cx+Math.cos(a)*(LOOP.rx+7.5),LOOP.cz+Math.sin(a)*(LOOP.rz+7.5)]);}
{const pg=new THREE.CylinderGeometry(0.08,0.12,7,5);pg.translate(0,3.5,0);instanced(pg,mat('#555'),lampPos.map(([x,z])=>[x,z,1]));}
const glowTex=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(0.25,'rgba(255,200,120,0.6)');gr.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},{repeat:false});
const gpos=new Float32Array(lampPos.length*3);lampPos.forEach(([x,z],i)=>{gpos[i*3]=x;gpos[i*3+1]=7.2;gpos[i*3+2]=z;});
const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gpos,3));
const glowMat=new THREE.PointsMaterial({map:glowTex,size:12,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,fog:true});
scene.add(new THREE.Points(gg,glowMat));

// distant hills
{const g=new THREE.BufferGeometry();const pos=[];const N=180;
 for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;
  const hgt=a=>{const w=Math.abs(Math.sin(a*1.0+0.6));return 60+260*Math.pow(w,3)*(0.6+0.4*Math.sin(a*7))+90*Math.max(0,Math.sin(a*13+1));};
  const r=3300;const p=(a,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
  pos.push(...p(a0,0),...p(a1,0),...p(a1,hgt(a1)),...p(a0,0),...p(a1,hgt(a1)),...p(a0,hgt(a0)));}
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x7f98a8,side:THREE.DoubleSide,fog:true}));scene.add(m);G.__hills=m;}
{const hs=[];for(let i=0;i<120;i++){const x=R(-1800,1800);const z=NHZ+R(28,140)*(rnd()<0.5?-1:1);if(x>CX0-30&&x<CX1+30&&z<NHZ)continue;hs.push([x,z,R(0.8,1.3)]);}
 const hg=new THREE.BoxGeometry(8,4,7);hg.translate(0,2,0);
 instanced(hg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9}),hs,()=>new THREE.Color(['#f1e6cf','#e8d9b8','#d9e6ea','#f3d6c8','#efe9dc'][(rnd()*5)|0]));
 const rg=new THREE.ConeGeometry(6.2,2.4,4);rg.rotateY(Math.PI/4);rg.scale(1.15,1,1);rg.translate(0,5.2,0);instanced(rg,mat('#a5532f'),hs);}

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
applyPBR(towerMat,pbrFrom(128,115,(g,w,h)=>g.fillRect(w/2-13,6,26,h-12),(g,w,h)=>{rect(g,'rgb(60,60,60)',w/2-13,6,26,h-12);}));
for(const k of ['hostel','lib']){const P=PAL[k];const ww=P.wide?112:128*0.56,wx=(128-ww)/2;applyPBR(P.mats[0],pbrFrom(128,115,(g,w,h)=>g.fillRect(wx,25,ww,h-52),(g,w,h)=>{rect(g,'rgb(180,180,180)',wx-3,22,ww+6,h-46);rect(g,'rgb(60,60,60)',wx,25,ww,h-52);rect(g,'rgb(185,185,185)',0,10,w,5);}));}
archMat.roughness=0.12;archMat.metalness=0.6;archMat.emissiveIntensity=0;
for(const m of nightMats)m.emissiveIntensity=0;

// ---------- lighting ----------
scene.environmentIntensity=0.75;
hemi.intensity=0.35;
const SD=new THREE.Vector3(0.52,0.72,0.58).normalize();
const SDE=new THREE.Vector3(-0.85,0.13,0.5).normalize();
function setTime(t,ev){
  if(ev){skyU.top.value.set('#1a2850');skyU.hor.value.set('#e89a6a');skyU.sunCol.value.set('#ff8c50');skyU.cloudCol.value.set('#d49484');skyU.night.value=0.25;skyU.time.value=t;skyU.sunDir.value.copy(SDE);
    scene.fog.color.set('#b88f8a');hemi.color.set('#6d7fb0');hemi.groundColor.set('#3a2c28');hemi.intensity=0.3;G.__hills.material.color.set('#4a4f6e');
    sun.color.set('#ff9a5c');sun.intensity=1.3;scene.environmentIntensity=0.3;renderer.toneMappingExposure=1.2;glowMat.opacity=1;for(const m of nightMats)m.emissiveIntensity=2.5;return SDE;}
  // bright overcast, as in the aerial photograph: soft sun, strong sky light, hazy horizon
  hemi.intensity=0.32;scene.environmentIntensity=0.55;for(const m of nightMats)m.emissiveIntensity=0;
  skyU.top.value.set('#8fb0d0');skyU.hor.value.set('#dfe5ea');skyU.sunCol.value.set('#fff4e4');skyU.cloudCol.value.set('#f4f6f8');skyU.night.value=0;skyU.time.value=t;skyU.sunDir.value.copy(SD);
  scene.fog.color.set('#d8dcdb');scene.fog.near=650;scene.fog.far=3600;hemi.color.set('#e4e8ea');hemi.groundColor.set('#6f6a55');G.__hills.material.color.set('#a3b4bf');
  sun.color.set('#fff1e0');sun.intensity=2.8;renderer.toneMappingExposure=0.88;glowMat.opacity=0;
  return SD;
}
sun.shadow.mapSize.set(Q.high?4096:2048,Q.high?4096:2048); sun.shadow.bias=-0.0006; sun.shadow.normalBias=Q.high?0.8:1.4;
// one static shadow map covering the whole campus (re-rendered only when the sun changes)
const SH_C=new THREE.Vector3(0,0,-45), SH_HALF=490;
function fitShadow(sd){ sun.target.position.copy(SH_C); sun.position.copy(SH_C).addScaledVector(sd,1500); sun.target.updateMatrixWorld();
  const sc=sun.shadow.camera; sc.left=-SH_HALF; sc.right=SH_HALF; sc.top=SH_HALF; sc.bottom=-SH_HALF; sc.near=700; sc.far=2400; sc.updateProjectionMatrix(); renderer.shadowMap.needsUpdate=true; }


// ---------- camera helpers & guided tour ----------
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ease=u=>0.7*u+0.3*(1-Math.cos(Math.PI*u))/2;
const lin=(a,b,u)=>a.clone().lerp(b,ease(u));
const TOUR=[
 {sec:'01',title:'Aerial drone view',dur:9,dip:1,fn:u=>{const a=(-50+90*ease(u))*D2R;return [V(Math.sin(a)*720,400,-30+Math.cos(a)*720),V(0,0,-40)];}},
 {sec:'02',title:'Main entrance',dur:6,dip:1,fn:u=>[lin(V(-34,3.2,326),V(-6,2.8,302),u),lin(V(-12,9,258),V(0,9.5,258),u)]},
 {sec:'03',title:'Ground-level road view',dur:7,dip:1,fn:u=>[lin(V(4.2,1.7,270),V(4.2,1.7,168),u),lin(V(2,3,200),V(0,9,30),u)]},
 {sec:'04',title:'Main building',dur:7,dip:1,fn:u=>{const a=(-38+76*ease(u))*D2R;return [V(Math.sin(a)*96,9,8+Math.cos(a)*96),V(0,13,0)];}},
 {sec:'05',title:'Building walkthroughs',sub:'EEE Block',dur:3.5,dip:1,fn:u=>[lin(V(-206,11,62),V(-116,11,62),u),lin(V(-196,9,12),V(-126,9,12),u)]},
 {sec:'05',title:'Building walkthroughs',sub:'Civil Block',dur:3,fn:u=>[lin(V(-88,9,-80),V(-18,9,-80),u),lin(V(-76,10,-128),V(-30,10,-128),u)]},
 {sec:'05',title:'Building walkthroughs',sub:'ECE Block',dur:3,fn:u=>[lin(V(24,9,-80),V(94,9,-80),u),lin(V(36,10,-128),V(82,10,-128),u)]},
 {sec:'05',title:'Building walkthroughs',sub:'Central Library',dur:3.5,fn:u=>[lin(V(212,12,-22),V(158,12,-26),u),lin(V(182,8,-82),V(150,8,-82),u)]},
 {sec:'05',title:'Building walkthroughs',sub:'Gnanamani College of Engineering',dur:3.5,fn:u=>[lin(V(296,10,66),V(374,10,66),u),lin(V(304,12,5),V(366,12,5),u)]},
 {sec:'06',title:'Sports ground & hostels',sub:'Sports ground',dur:3.5,dip:1,fn:u=>[lin(V(-196,20,226),V(-232,32,222),u),V(-285,0,140)]},
 {sec:'06',title:'Sports ground & hostels',sub:"Boys' hostels",dur:3.5,fn:u=>[lin(V(-112,28,-166),V(-150,32,-182),u),V(-190,10,-255)]},
 {sec:'07',title:'Rear view of the campus',dur:6,dip:1,fn:u=>[lin(V(-260,250,-720),V(260,250,-720),u),V(0,0,-60)]},
 {sec:'08',title:'90° top view',dur:6,dip:1,top:1,fn:u=>[lin(V(0,1020,-40),V(0,880,-40),u),V(0,0,-40)]},
];
T('pbr+lighting');
report(0.85, 'Lighting');
// ---------- post ----------
// neutral environment generated in code: no download, and no colour cast on the white plaster (the old park HDRI tinted it violet)
const pmrem=new THREE.PMREMGenerator(renderer);const roomEnv=new RoomEnvironment();scene.environment=pmrem.fromScene(roomEnv,0.04).texture;roomEnv.dispose?.();
const envTex=new THREE.Color(0xd3dde4);   // interiors: pale overcast sky seen through the windows
T('env-exr+pmrem');
const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4});
const composer=new EffectComposer(renderer,rt);
const ao=new N8AOPass(scene,camera,W,H);Object.assign(ao.configuration,{aoRadius:3,distanceFalloff:1.0,intensity:2.2,halfRes:false,aoSamples:16,denoiseSamples:8,gammaCorrection:false});
composer.addPass(ao);
composer.addPass(new OutputPass());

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
const CENTRES = [['main_building',0,0],['eee_block',-160,12],['mech_block',-165,-82],['civil_block',-52,-128],['ece_block',58,-128],['pg_block',165,12],
  ['central_library',168,-80],['gce_main',335,5],['gce_main',330,-80],['gce_main',335,-150],['boys_hostel',-190,-250],['boys_hostel',-250,-300],['boys_hostel',-130,-300],
  ['girls_hostel',205,-255],['girls_hostel',150,-305],['hostel_mess',-20,-262],['frontage_block',-140,222],
  ['mech_workshops',-205,-128],['mech_workshops',-179,-128],['mech_workshops',-153,-128],['water_tank',92,4]];
const NAMES = { main_building:'Main Building', eee_block:'EEE Block', mech_block:'Mech Block', civil_block:'Civil Block', ece_block:'ECE Block', pg_block:'PG Block',
  central_library:'Central Library', gce_main:'Gnanamani College of Engineering', boys_hostel:"Boys' Hostels", girls_hostel:"Girls' Hostel",
  hostel_mess:'Hostel dining block', frontage_block:'Academic block (NH-7 frontage)', mech_workshops:'Workshop sheds', water_tank:'Staircase tower and overhead tank' };
const INTERIORS = { class:'Classroom', lab:'Computer laboratory', lib:'Library reading hall', aud:'Auditorium', host:'Hostel room' };
const INTERIORS_FOR = { main_building:['class','lab','aud'], eee_block:['class','lab'], ece_block:['class','lab'], civil_block:['class','lab'], pg_block:['class','lab'],
  frontage_block:['class'], gce_main:['class','lab'], central_library:['lib'], boys_hostel:['host'], girls_hostel:['host'] };
const ROOM = { class:[4.1,5.6], lab:[5.7,6.6], lib:[7.6,8.6], aud:[10.5,14], host:[2.0,2.5] };
const groupsByCode = {};
const vehicles = new Set();
for (const o of scene.children) {
  if (!o.isGroup || vehicles.has(o)) continue;
  for (const [code, x, z] of CENTRES) if (Math.hypot(o.position.x - x, o.position.z - z) < 3) { o.userData.code = code; (groupsByCode[code] ||= []).push(o); break; }
}
// ---- merge static meshes: one mesh per material inside each building group, and one per material for everything else ----
// (the model is static, so ~1,400 separate draws collapse to a few dozen; picking still works because each building keeps its group)
function mergeStatic(root, skipTagged) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mm = new THREE.Matrix4(), buckets = new Map();
  const tagged = o => { for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.code) return true; return false; };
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
T('merge');
const pickables = Object.values(groupsByCode).flat();
const boxOf = code => { const b = new THREE.Box3(); for (const g of groupsByCode[code] || []) b.expandByObject(g); return b; };

// ---- controls & state ----
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: Math.PI * 0.49, minDistance: 10, maxDistance: 1700, screenSpacePanning: false });
const AERIAL = [V(520, 380, 620), V(0, 0, -40)];
camera.position.copy(AERIAL[0]); controls.target.copy(AERIAL[1]); controls.update();
const state = { mode: 'orbit', evening: false, interior: null, selected: null, tourStart: 0, tourIdx: -1, fly: null, activeScene: scene };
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
  aerial: AERIAL, front: [V(0, 45, 430), V(0, 10, 30)], rear: [V(0, 260, -760), V(0, 0, -60)], left: [V(-780, 210, -60), V(0, 0, -40)],
  right: [V(780, 210, -60), V(0, 0, -40)], top: [V(0, 1050, -39.5), V(0, 0, -40)],
};
function setView(name) {
  exitTransient();
  if (name === 'ground') { startWalk(V(4.2, 1.7, 262), Math.PI * 0, null, 1.7); return; }
  const v = VIEWS[name]; if (!v) return;
  flyTo(v[0], v[1], 1.8, () => setMode('orbit'));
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
const pu = e => {
  const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; down = null;
  if (moved || state.mode !== 'orbit') return;
  const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  select(pickCode());
};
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
el.addEventListener('pointerdown', pd); el.addEventListener('pointermove', pm); el.addEventListener('pointerup', pu);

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
function setEvening(on) { state.evening = !!on; fitShadow(setTime(40, state.evening)); invalidate(); }

// ---- resize ----
const ro = new ResizeObserver(() => {
  W = Math.max(320, container.clientWidth); H = Math.max(240, container.clientHeight);
  renderer.setSize(W, H, false); composer.setSize(W, H); ao.setSize?.(W, H);
  camera.aspect = W / H; if (!state.interior) camera.fov = fovFor(); camera.updateProjectionMatrix(); invalidate();
});
ro.observe(container);
camera.fov = fovFor(); camera.aspect = W / H; camera.updateProjectionMatrix();

// ---- frame loop: render only when something changes ----
// Interaction frames are a plain forward render (no post-processing, shadows already baked). When the view has been still
// for a moment, high quality renders ONE refined frame with ambient occlusion. A still view therefore costs nothing.
const clock = new THREE.Clock();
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
  if (state.mode === 'walk') {
    camera.rotation.order = 'YXZ'; camera.rotation.set(walk.pitch, walk.yaw, 0);
    if (walk.yaw !== lastYaw || walk.pitch !== lastPitch) { lastYaw = walk.yaw; lastPitch = walk.pitch; moving = true; }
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
    fwd.set(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)); controls.target.copy(camera.position).addScaledVector(fwd, 20);
  }
  if (moving) invalidate();
  if (dirty > 0) {
    if (!state.interior) sky.position.copy(camera.position);
    renderer.render(state.activeScene, camera); dirty--; frames++;
  } else if (Q.high && !refined && performance.now() - lastChange > 250) {
    ao.configuration.aoRadius = state.interior ? 0.9 : THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 0.03, 1.5, 8);
    composer.render(); refined = true; frames++;
  }
}
function loop() { raf = requestAnimationFrame(loop); step(); }
T('controls');
fitShadow(setTime(40, false));
try { await renderer.compileAsync(scene, camera); } catch (e) {}
T('compile');
step(); T('first-frame'); const loadInfo={phases:{...__T}, calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, programs:renderer.info.programs.length};
report(1, 'Ready');
loop();

return {
  names: NAMES, interiorNames: INTERIORS, views: Object.keys(VIEWS).concat('ground'),
  setView, focusBuilding, select, setEvening, startTour, stopTour, enterInterior, exitInterior,
  walkKey: (k, on) => { on ? walk.keys.add(k) : walk.keys.delete(k); },
  getMode: () => state.mode,
  /** place the camera (orbit mode), e.g. to match a photograph */
  setCamera: (px, py, pz, tx, ty, tz) => { exitTransient(); if (state.interior) exitInterior(); state.fly = null; setMode('orbit'); camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); controls.update(); invalidate(); },
  /** diagnostics: load phases (ms), draw calls/triangles of the last frame, frames rendered so far */
  stats: () => { const c = { mesh: 0, instanced: 0, other: 0, top: {} }; scene.traverse(o => { if (!o.visible) return; if (o.isInstancedMesh) { c.instanced++; const tr = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; (c.inst ||= []).push([o.count, Math.round(tr), Math.round(tr * o.count)]); } else if (o.isMesh) { c.mesh++; c.meshTris = (c.meshTris || 0) + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; const k = (o.parent === scene ? 'scene' : (o.parent.userData.code || o.parent.parent?.userData.code || 'group')); c.top[k] = (c.top[k] || 0) + 1; } else if (o.isPoints || o.isLine) c.other++; });
    return { ...loadInfo, frames, lastCalls: renderer.info.render.calls, lastTriangles: renderer.info.render.triangles, objects: c }; },
  /** test hook: which building a click at client (x, y) would select */
  pickAt: (cx, cy) => { const r = el.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); return pickCode(); },
  /** test hook: canvas pixel position of a building centre */
  project: code => { const c = boxOf(code).getCenter(new THREE.Vector3()).project(camera); const r = el.getBoundingClientRect(); return { x: r.left + (c.x + 1) / 2 * r.width, y: r.top + (1 - c.y) / 2 * r.height, visible: c.z < 1 }; },
  dispose() {
    cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
    window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
    el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu);
    composer.dispose?.(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); el.remove();
  },
};
}
