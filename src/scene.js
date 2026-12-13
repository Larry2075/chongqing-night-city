import {signAtlas} from './sign-atlas.js';
import {buildPassers} from './passers.js';
import {addHorizon} from './horizon.js';
import {discardTables} from './site-tables.js';
import {corridorFacadeAudit} from './corridor-frontages.js';
import {keepStreetLines} from './vehicle-state.js';
import {bankAngle,onBank} from './bank.js';
import {fixtures} from './fixtures.js';
import {transportRoutes} from './transport.js';
import {transportNetwork} from '../data/transport-network.js';
import {staticStorage} from './static-storage.js';
import {discardTerrain} from '../data/surface.js';
import {waterfrontRecords,coreWaterfrontRecords} from './waterfront-model.js';
import {cityBuildings} from '../data/city-buildings.js';
import {coreHeight} from '../data/site-survey.js';
// Camera and illustration renderer adapted from Simcraft's scramble_night.html (MIT).
// Copyright (c) 2026 Simran Sachdeva. See LICENSE.simcraft.
import * as THREE from 'three';
import {batchCity} from './batches.js';
import {nightRenderer} from './night-optics.js';
import { buildChongqing } from './chongqing.js';
import {updateWaterfrontView} from './waterfront.js';
import { createDistrict } from './district.js';
import { placeRiverFlight } from './river-flight.js';

const canvas = document.querySelector('#gl');
const mobileView = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const requestedWidth = Number(new URLSearchParams(location.search).get('width')) || (mobileView ? 720 : 1440);
const PW = Math.round(THREE.MathUtils.clamp(requestedWidth, 480, new URLSearchParams(location.search).has('master') ? 3840 : 1920));
const PH = Math.round(PW * 9 / 16);
const ASPECT = 16 / 9;
const LOOP = 12000;
const R = new THREE.WebGLRenderer({ canvas, antialias:false, depth:false, stencil:false, powerPreference:'high-performance' });
R.setPixelRatio(1);
R.setSize(PW, PH, false);
R.outputColorSpace = THREE.SRGBColorSpace;
R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const NOINK = [], GLOW = [], TICK = [];
const cache = new Map();
function mat(color,options={}){
  const {roughness=.74,metalness=.05,envMapIntensity,emissive,emissiveIntensity=1,...rest}=options;
  const key=JSON.stringify([color,...Object.entries(options).map(([k,v])=>[k,v?.uuid??v])]);
  if(!cache.has(key))cache.set(key,new THREE.MeshPhongMaterial({color,
    specular:new THREE.Color(.045,.056,.069).multiplyScalar(1.+metalness*3),
    shininess:16+Math.round((1.-roughness)*76),
    ...(emissive?{emissive,emissiveIntensity}:{}),...rest}));
  return cache.get(key);
}
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function tex(w,h,paint,rep=[1,1],kind){
  if(kind?.count)return signAtlas(kind,paint,mobileView);
  const canvas=document.createElement('canvas');
  const mask=kind==='mask';
  const scale = mask ? (mobileView?.50:.6875) : w===1024&&h===1024 ? (mobileView?.25:.3125) : w*h >= 1024*512 ? (mobileView ? .375 : .5)
    : mobileView && w*h >= 512*128 ? .75 : 1;
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:mask});ctx.scale(canvas.width/w,canvas.height/h);paint(ctx,w,h);
  let t;
  if(mask){
    const {width,height}=canvas,ink=new Uint8Array(width*height);
    // Strip readback bounds the scratch area on small mobile devices.
    for(let y=0;y<height;y+=96){
      const rgba=ctx.getImageData(0,y,width,Math.min(96,height-y)).data;
      for(let i=0;i<rgba.length;i+=4)ink[y*width+(i>>2)]=rgba[i];
    }
    canvas.width=canvas.height=0;
    t=new THREE.DataTexture(ink,width,height,THREE.RedFormat);
    t.flipY=true;t.generateMipmaps=true;
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;
  }else{
    t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
  }
  t.anisotropy=mobileView?2:4;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);return t;
}
const G = scene;
const put = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
// Share the cube even during construction, before instancing the static scene.
const cube = new THREE.BoxGeometry();
function regularBox(w,h,d,m,x,y,z,ry=0){
  const mesh=put(new THREE.Mesh(cube,m),x,y,z,0,ry);
  mesh.scale.set(w,h,d);
  return mesh;
}

const kit=fixtures(regularBox);
export const district = createDistrict();
buildChongqing({scene,box:kit.box,mat,tex,put,rnd,TICK,NOINK,GLOW,LOOP,district});
const ambient=new THREE.HemisphereLight(0xb4d0fa,0xe6a588,1.08);
const moon=new THREE.DirectionalLight(0x9bc8fa,.89);moon.position.set(-150,230,80);
const bounce=new THREE.DirectionalLight(0xffb065,.37);bounce.position.set(67,21,-150);
scene.add(ambient,moon,bounce);
// The model is complete. The collision index and render meshes own their
// remaining data. Survey scratch tables need not stay live during a tour.
district.compact();
discardTables();corridorFacadeAudit.length=0;
discardTerrain();
for(const route of transportRoutes){
  if(route.activeTraffic)route.path.compact();
  route.points=null;
}
keepStreetLines(transportNetwork.roads);
transportRoutes.length=0;transportNetwork.roads.length=0;
waterfrontRecords.clear();coreWaterfrontRecords.length=0;cityBuildings.length=0;
const batches=batchCity(scene,mobileView,kit);
const crowd=buildPassers(scene);
batches.reflectionExclusions.push(addHorizon(scene),crowd.mesh);
staticStorage(scene,batches.lightMap);
const draw=nightRenderer(R,scene,PW,PH,mobileView,batches);
NOINK.length=GLOW.length=0;cache.clear();

const SHOTS = {
  flat:    {x:2,y:20,zf:0,W:151,fov:44,H:-.04,shift:-.065,yaw:-20,el:4.5},
  approach:{x:-13,y:25,zf:0,W:136,fov:52,H:-.13,shift:.135,yaw:-38,el:1.6},
  eaves:   {x:-17,y:19.6,zf:0,W:149,fov:83,H:-.28,shift:.31,yaw:-52,el:0},
  clear:   {x:-13,y:21,zf:0,W:144,fov:94,H:-.2,shift:.22,yaw:-46,el:2},
  climb:   {x: -2,y:24,zf:4,W:152,fov:81,H:-.1,shift:.12,yaw:-39,el:10},
  panorama:{x:  9,y:31,zf:6,W:197,fov:69,H:0,shift:0,yaw:-27,el:22},
  glide:   {x: 12,y:30,zf:8,W:204,fov:64,H:0,shift:0,yaw:-23,el:19},
};
for(const shot of Object.values(SHOTS))shot.y=coreHeight(shot.y);
const KEYS = [[0,'flat'],[1250,'flat'],[2550,'approach'],[3550,'eaves'],
  [4520,'clear'],[5500,'climb'],[7350,'panorama'],[8550,'glide'],[11250,'flat'],[LOOP,'flat']];
const NAMES = KEYS.map((k) => k[1]), TIMES = KEYS.map((k) => k[0]);
const PARAMS = (sh) => [sh.x, sh.y, sh.zf, Math.log(sh.W), Math.log(sh.fov), sh.H, sh.yaw, sh.el, sh.shift];
const VALS = NAMES.map((n) => PARAMS(SHOTS[n]));
// Fritsch-Carlson slopes per parameter: velocity is continuous through every key, and holds (equal keys) stay flat
const SLOPES = VALS[0].map((_, j) => { const n = TIMES.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((VALS[i + 1][j] - VALS[i][j]) / (TIMES[i + 1] - TIMES[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a_ = m[i] / d[i], b_ = m[i + 1] / d[i], h = a_ * a_ + b_ * b_; if (h > 9) { const t_ = 3 / Math.sqrt(h); m[i] = t_ * a_ * d[i]; m[i + 1] = t_ * b_ * d[i]; } }
  m[0] = m[n - 1] = 0; return m; });   // ends flat so the loop joins seamlessly
const cam = new THREE.PerspectiveCamera(30, ASPECT, .1, 4000);
const flightCamera = new THREE.PerspectiveCamera(48,ASPECT,.28,3600);
function shotAt(ms) {
  let k = 0; while (k < TIMES.length - 2 && ms >= TIMES[k + 1]) k++;
  const h = TIMES[k + 1] - TIMES[k], u = Math.min(1, Math.max(0, (ms - TIMES[k]) / h));
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const v = VALS[k].map((a_, j) => h00 * a_ + h10 * h * SLOPES[j][k] + h01 * VALS[k + 1][j] + h11 * h * SLOPES[j][k + 1]);
  return { x: v[0], y: v[1], zf: v[2], W: Math.exp(v[3]), fov: Math.exp(v[4]), H: v[5], yaw: v[6], el: v[7], shift: v[8] };
}

function place(s) {
  const hf = THREE.MathUtils.degToRad(s.fov), D = (s.W / 2) / Math.tan(hf / 2);             // dolly zoom: W stays framed at zf
  // yaw: the camera swings round the focus point (x, zf) to look at the crossing from a corner; still level, so verticals stay vertical
  const [cx,cz]=onBank(s.x,s.zf);
  const yw=THREE.MathUtils.degToRad(s.yaw)-bankAngle,camX=cx+Math.sin(yw)*D,camZ=cz+Math.cos(yw)*D;
  cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / ASPECT));
  cam.position.set(camX, s.y, camZ); cam.lookAt(camX - Math.sin(yw), s.y, camZ - Math.cos(yw));                          // always level, always down the street
  // el: look down on the focus point from this many degrees up, by raising the camera and shifting the lens (no tilt),
  // so the target stays centred through a dolly zoom. el 0 = the hand-solved y and H as given.
  const vt = Math.tan(hf / 2) / ASPECT, te = Math.tan(THREE.MathUtils.degToRad(s.el)), camY = s.y + D * te, Hs = s.H + te / vt;
  cam.position.y = camY; cam.lookAt(camX - Math.sin(yw), camY, camZ - Math.cos(yw));
  cam.near = Math.max(.22, Math.min(D - 260, D * .49)); cam.far = D + 3510; cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8] -= s.shift;
  cam.projectionMatrix.elements[9] -= Hs;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

export function renderScene(ms) {
  place(shotAt(ms));
  renderView(cam,ms);
}

export function mountActor(group){scene.add(group);}

export function renderExplore(camera, elapsed) {
  renderView(camera,elapsed % LOOP,elapsed);
}

export function renderFlight(ms) {
  placeRiverFlight(flightCamera,ms);
  renderView(flightCamera,ms % LOOP,ms,true);
}

function renderView(view,sceneTime,trafficTime=sceneTime,cinematic=false) {
  updateWaterfrontView(view);
  TICK.forEach(tick => tick(sceneTime,trafficTime,cinematic));
  crowd.update(view,trafficTime*.001);
  draw(view,trafficTime*.001);
}

export const duration = LOOP;
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  document.querySelector('#status').textContent = '图形连接已中断，正在等待恢复。也可刷新重试。';
  document.querySelector('#status').hidden = false;
});

// Static vertex and paint sources are deliberately discarded. A restored
// context must reconstruct the scene rather than reuse incomplete GPU objects.
canvas.addEventListener('webglcontextrestored',()=>location.reload(),{once:true});
