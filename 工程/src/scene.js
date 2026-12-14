import {streetDetail} from './balconies.js';
import {releaseGrades} from './hill-lanes.js';
import {woodland} from './woodland.js';
import {verges} from './verges.js';
import {riverFlora} from './river-flora.js';
import {meadow} from './meadow.js';
import {releaseScratch} from './scratch.js';
import {setupAggregate} from './asphalt.js';
import {bcTexture,enableChannels,channel} from './texture-packing.js';
import {finishPlots} from './city-map.js';
import {day,sun,gold,mode} from './sun.js';
import {signAtlas} from './sign-atlas.js';
import {buildPassers} from './passers.js';
import {addHorizon} from './horizon.js';
import {discardStructures} from './structure-data.js';
import {discardTables} from './site-tables.js';
import {corridorFacadeAudit} from './corridor-frontages.js';
import {rampBeds} from './ramp-beds.js';
import {innerGardens} from './gardens.js';
import {packStreets} from './ground.js';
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
import {windTime} from './plantings.js';
import * as THREE from 'three';
import {batchCity} from './batches.js';
import {nightRenderer,detail} from './night-optics.js';
import { assemble } from './chongqing.js';
import {updateWaterfrontView} from './waterfront.js';
import { createDistrict } from './district.js';


const canvas = document.querySelector('#gl');
const mobileView = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const requestedWidth = Number(new URLSearchParams(location.search).get('width')) || (mobileView ? 840 : 1440);
const PW = Math.round(THREE.MathUtils.clamp(requestedWidth, 480, mobileView?960:1440));
const PH = Math.round(PW * 9 / 16);

const LOOP = 12000;
const R = new THREE.WebGLRenderer({ canvas, antialias:false, depth:false, stencil:false, powerPreference:'high-performance' });
R.setPixelRatio(1);
R.setSize(PW, PH, false);
R.outputColorSpace = THREE.SRGBColorSpace;
R.toneMapping = THREE.NoToneMapping;
const useBC=R.extensions.has('EXT_texture_compression_bptc')&&!new URLSearchParams(location.search).has('plainTextures');
const blockMasks=R.extensions.has('EXT_texture_compression_rgtc')&&!new URLSearchParams(location.search).has('plainTextures');
enableChannels(blockMasks);
setupAggregate();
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
// Rasterising hundreds of bilingual signs while the civil-engineering
// buffers are still full raises the peak. Wait until fixtures are packed.
const printQueue=[];
tex.defer=f=>printQueue.push(f);
function tex(w,h,paint,rep=[1,1],kind){
  if(kind?.count)return signAtlas(kind,paint,mobileView,!blockMasks);
  const canvas=document.createElement('canvas');
  const mask=kind==='mask';
  const scale = mask ? (mobileView?.50:.6875) : w===1024&&h===1024 ? (mobileView?.25:.3125) : w*h >= 1024*512 ? (mobileView ? .375 : .5)
    : mobileView && w*h >= 512*128 ? .75 : 1;
  // Plain RGBA has four times the cost of a BC7 surface. Keep a
  // comparable texel budget on phones and GPUs without block compression.
  const ratio=!mask&&!useBC&&w*h*scale*scale>=16384?.554:1;
  canvas.width=Math.round(w*scale*ratio);canvas.height=Math.round(h*scale*ratio);
  const ctx=canvas.getContext('2d',{willReadFrequently:mask||useBC});ctx.scale(canvas.width/w,canvas.height/h);paint(ctx,w,h);
  let t;
  if(mask){
    const {width,height}=canvas,ink=new Uint8Array(width*height);
    // Strip readback bounds the scratch area on small mobile devices.
    for(let y=0;y<height;y+=96){
      const rgba=ctx.getImageData(0,y,width,Math.min(96,height-y)).data;
      for(let i=0;i<rgba.length;i+=4)ink[y*width+(i>>2)]=rgba[i];
      releaseScratch(rgba);
    }
    canvas.width=canvas.height=0;
    t=channel(ink,width,height,true,1,true);
  }else if(useBC&&canvas.width*canvas.height>=16384)t=bcTexture(canvas);
  else{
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
// Keep the loading indicator live while the browser reclaims completed
// construction passes. The HTML contains every resource before this runs.
function loading(value){
  document.getElementById('status').style.setProperty('--loaded',value+'%');
  // Leave one complete presentation frame between CPU-heavy passes. It
  // gives the compositor a turn and leaves space for incremental collection.
  return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
}
function releaseSites(){
  discardTables();corridorFacadeAudit.length=0;
  discardTerrain();
  waterfrontRecords.clear();coreWaterfrontRecords.length=0;cityBuildings.length=0;
}
function releaseWays(){
  discardStructures();
  for(const route of transportRoutes)route.points=null;
  transportRoutes.length=0;transportNetwork.roads.length=0;
}
for(const stage of assemble({scene,box:kit.box,mat,tex,put,rnd,TICK,NOINK,GLOW,LOOP,district,releaseSites,releaseWays}))await loading(stage);
const ambient=new THREE.HemisphereLight(0xb4d0fa,0xe6a588,1.08);
const moon=new THREE.DirectionalLight(0x9bc8fa,.89);moon.position.set(-150,230,80);
const bounce=new THREE.DirectionalLight(0xffb065,.37);bounce.position.set(67,21,-150);
scene.add(ambient,moon,bounce);
// The model is complete. The collision index and render meshes own their
// remaining data. Survey scratch tables need not stay live during a tour.
district.compact();
export const roadMemory=packStreets();roadMemory.map=finishPlots(district.trace);
innerGardens({box:kit.box,mat,district});
roadMemory.beds=rampBeds(district);
roadMemory.woods=woodland(scene,district);
riverFlora(scene,district);
district.soil.finish();
await loading(84);
const batches=batchCity(scene,mobileView,kit);
const crowd=buildPassers(scene,district);
batches.pedestrians=crowd.detail;
batches.reflectionExclusions.push(addHorizon(scene),crowd.mesh,crowd.detail);
const grasses=meadow(scene,district,mobileView);
const roadside=verges(scene,district);
batches.reflectionExclusions.push(grasses.group,roadside.deck);
releaseGrades();
for(const print of printQueue)print();
printQueue.length=0;
staticStorage(scene,batches.lightMap);
await loading(92);
const draw=nightRenderer(R,scene,PW,PH,mobileView,batches,useBC&&blockMasks);
NOINK.length=GLOW.length=0;cache.clear();


let oldSky=-1;
const lamps=new Map(),radiance=new Set();
scene.traverse(o=>{
 const m=o.material;
 if(m?.emissive?.getHex())lamps.set(m,m.emissiveIntensity);
 if(m?.blending===THREE.AdditiveBlending||o.name==='山城街灯')radiance.add(o);
});
function lightCity(){
 if(oldSky===mode.value)return;
 oldSky=mode.value;
 if(day.value){
   ambient.color.set(0xfffefa);ambient.groundColor.set(0xbcc4cd);ambient.intensity=3.28;
   moon.color.set(0xfff6de);moon.position.copy(sun.value);moon.intensity=.73;
   bounce.color.set(0xcce9ff);bounce.intensity=.33;
 }else{
   ambient.color.set(0xb4d0fa);ambient.groundColor.set(0xe6a588);ambient.intensity=1.08;
   moon.color.set(0x9bc8fa);moon.position.set(-150,230,80);moon.intensity=.89;
   bounce.color.set(0xffb065);bounce.intensity=.37;
 }
 for(const [m,q] of lamps)m.emissiveIntensity=day.value?Math.min(.18,q*.066):q;
 for(const o of radiance)o.visible=!day.value;
}
export function mountActor(group){scene.add(group);draw.exclude.add(group);batches.reflectionExclusions.push(group);}
export function tickWorld(sec){
  windTime.value=sec%4096;
  for(const tick of TICK)tick(sec*1000%LOOP,sec*1000,false);
}
export function render(camera,sec) {
  lightCity();updateWaterfrontView(camera);streetDetail(camera);
  crowd.update(camera,sec);grasses.update(camera,detail.value);roadside.update(camera);
  draw(camera,sec);
}
export {scene,R,batches,mobileView};
export {detail} from './night-optics.js';
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  document.querySelector('#status').textContent = '图形连接已中断，正在等待恢复。也可刷新重试。';
  document.querySelector('#status').hidden = false;
});

// Static vertex and paint sources are deliberately discarded. A restored
// context must reconstruct the scene rather than reuse incomplete GPU objects.
canvas.addEventListener('webglcontextrestored',()=>location.reload(),{once:true});
