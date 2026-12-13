import {arcadePlans} from './arcades.js';
import {buildRopeway} from './ropeway.js';
import {buildSquare} from './jiefangbei.js';
import {streetSigns} from './signs.js';
import * as THREE from 'three';
import {buildEscarpment} from './escarpment.js';
import {spindleTower,bridgeEdgeDetails,bridgeLandmarks,qianStays} from './bridge-details.js';
import { buildDistrict } from './district.js';
import { buildFrontages } from './frontages.js';
import {marketStairs} from './market-stairs.js';
import { buildHongya } from './hongya.js';
import { buildRivers } from './rivers.js';
import { qiansimenX } from './geography.js';
import {buildJiabin} from './jiabin.js';
import { buildTransport } from './transport.js';
import { coreHeight, CORE_SLOPE, UNIT } from '../data/site-survey.js';
import { calibratedDistrict, calibrateCoreObjects } from './elevation-model.js';

import {harbours} from './wharf.js';
import {riverPark} from './quay.js';
// Keep a synchronous entry for build-time geometry checks.
export function buildChongqing(options){
  for(const stage of assemble(options)){}
}
export function* assemble({ scene, box, mat, tex, put, rnd, TICK, NOINK, GLOW, LOOP, district:worldDistrict, releaseSites, releaseWays }) {
  const district=calibratedDistrict(worldDistrict,true);
  const bridgeDistrict=calibratedDistrict(worldDistrict);
  const before=new Set(scene.children);
  box.localHeights?.('bank');
  const wood = mat('#713837');
  const darkWood = mat('#342a3d');
  const stone = mat('#49475b');

  const roof = mat('#302738');
  const gold = mat('#ffb353', { emissive:'#ff972f', emissiveIntensity:1.75 });
  const amber = mat('#ffe5a0', { emissive:'#ffc45d', emissiveIntensity:1.85 });
  const red = mat('#b42844', { emissive:'#740d29', emissiveIntensity:.48 });
  const redLight = mat('#e43759', { emissive:'#e52b48', emissiveIntensity:1.6 });
  const road = mat('#333845');
  const river = mat('#192d49', { emissive:'#101b34', emissiveIntensity:.42 });
  river.name='river';
  const line = mat('#b4aaa6');
  const up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3();
  function beam(a, b, thickness, material, depth = thickness) {
    direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const mesh=box(thickness,direction.length(),depth,material,
      a[0]+direction.x*.5,a[1]+direction.y*.5,a[2]+direction.z*.5);
    direction.normalize();
    if(mesh.orient)mesh.orient(up,direction);
    else mesh.quaternion.setFromUnitVectors(up,direction);
    return mesh;
  }

  const {panel,finish,world}=streetSigns(put,tex);
  const frontages=buildFrontages({box,mat,put,panel,tex});

  const details=buildHongya({scene,mat,tex,district,rnd});
  const {gallery,pitchedRoof}=details;
  roof.side=THREE.DoubleSide;

  // Only the handmade timberwork uses the local riverfront frame. The
  // surveyed street, bridge, banks and their elevations stay in world space.
  box(9800,.6,10400,river,0,-.32,0).userData.worldElevation=true;
  box(71,1.6,4.75,stone,-1,1.47,4.6);
  district.path([[-35,2.28,4.7],[33,2.28,4.7]],4.5);
  district.block(-2,3.145,51.13,.437,2.22,4.11);
  const hongya = [
    { x:-2,w:51,start:4,count:3,front:4.2,depth:10 },
    { x:-5,w:36,start:13.6,count:3,front:1.6,depth:12 },
    { x:12,w:23,start:13.6,count:4,front:-1.5,depth:13 },
    { x:-12,w:17,start:23.2,count:3,front:-2.5,depth:12 },
    { x:6,w:22,start:26.4,count:3,front:-5.5,depth:11 },
    { x:23,w:11,start:26.4,count:3,front:-8.2,depth:8.01 },
    { x:-26,w:10,start:8,count:2,front:0,depth:8 }
  ];
  for(const block of hongya){
    for(let floor=0;floor<block.count;floor++){
      gallery(block.x,block.start+floor*3.2,block.front-floor*.22,block.w,block.depth,3.2,
        floor===block.count-1||floor%2===1, floor===block.count-1);
    }
  }
  for(const [x,z,base] of [[-11,-6,32.8],[9,-9,36],[23,-10,36]]){
    gallery(x,base,z,7.2,6.1,2.8);
    pitchedRoof(x,base+4,z-2.6,5.5,5);
  }
  for(let x=-24;x<28;x+=2.4) {
    const z = x > 15 ? .5 : 3.1;
    box(.2,1.65,.23,darkWood,x,2.75,z);
    box(.12,.39,.13,amber,x,3.6,z);
  }
  for(let i=0;i<17;i++){
    const x=-25+i*3;
    box(.43,3.4,.45,darkWood,x,2.5,3.8);
    beam([x-.5,.9,4],[x+.8,4.1,-.8],.19,wood);
  }

  details.marquee();
  panel('天成巷',24,19.8,.38,1.85,6,{vertical:true,bg:'#792939'});
  // Public identification and unlettered timber openings; no unverified chain-store names.
  for(const [x,w,title,subtitle] of [
    [-19,4.2,'游船售票中心','洪崖洞 · 两江游'],[-10,6.3,'游客接待中心','洪崖洞 1F'],
    [3.8,5.5,'洪崖洞民俗风貌区','嘉陵江滨江路 88 号'],[12,3.1,'',''],[18.2,5.4,'','']
  ]){
    details.storefront(x,w,false);
    if(title)panel(title,x,3.76,4.27,Math.min(w*.94,4.4),.51,{bg:'#382822',fg:'#fff1ce',subtitle});
  }
  for(const [x,w,title] of [[-17,3.2,'纸盐河巷'],[-10.8,5.3,''],[-3.8,3.9,''],[3.2,5.4,'']]){
    details.storefront(x,w,true);
    if(title)panel(title,x,9.83,4.73,w*.79,.54,{bg:'#52261b',fg:'#ffd69b'});
  }
  // 2025 municipal archive photo: one orange-red 徐鼎盛 group at the right lower gallery.
  details.shop();
  panel('嘉滨路',-8,4.22,13.1,2.65,.63,{bg:'#245469',fg:'#eef2e5',subtitle:'JIALINGJIANG BINJIANG LU'});
  box(.105,2.35,.105,darkWood,-8,3.26,13.04);
  panel('洪崖洞',-9,30.62,-19.57,3.48,1.22,{bg:'#361c18',subtitle:'沧白路入口 · 11F',angle:Math.PI});
  for(const x of [-12.45,-5.55]) {
    box(.44,3.8,.55,wood,x,29.36,-19);
    box(.67,.25,.68,stone,x,27.68,-19);
    district.block(x,-19,.48,.58,27.46,31.22);
  }
  box(7.34,.15,2.31,stone,-9,27.361,-19.72);
  box(6.6,2.95,.29,darkWood,-9,28.99,-17.69);
  district.block(-9,-17.652,6.6,.49,27.41,30.63);
  details.upperGate();
  pitchedRoof(-9,31.23,-18.98,8.3,3.55,true);
  panel('沧白路',-12,29.67,-27.7,2.8,.64,{bg:'#245469',fg:'#eef2e5',subtitle:'CANGBAI LU'});
  box(.104,2.75,.102,darkWood,-12,28.79,-27.74);
  marketStairs({mat,box,beam,panel,district,details});
  details.finish();

  calibrateCoreObjects(scene.children.filter(o=>!before.has(o)),true);
  before.clear();
  for(const child of scene.children)before.add(child);
  box.localHeights?.(true);

  // Concrete pylons and cable fan. Longitudinal axis turns out across the water.
  const bx = qiansimenX;
  const bridgeDeck = 27;
  const bridgeWidth = 7.8;
  const start = 12, end = 306;
  const bridgeAngle = Math.atan(-.40226658);
  const redSteel = mat('#842d24');
  const curb=mat('#a4a29a',{emissive:'#ffc44b',emissiveIntensity:.93});
  const paving=mat('#867e7a');
  bridgeDistrict.path([[bx(start),bridgeDeck+.25,start],[bx(286),bridgeDeck+.25,286]],bridgeWidth-.15);
  for(let z=start+2;z<end;z+=4){
    box(bridgeWidth,.5,4.24,road,bx(z),bridgeDeck,z,bridgeAngle);
    for(const side of [-1,1]){
      const px=bx(z)+side*3.8;
      box(.24,.35,4.2,redLight,px,bridgeDeck-.33,z,bridgeAngle);
      box(.27,.2,4.36,red,px,bridgeDeck-3,z,bridgeAngle);
      beam([bx(z-2)+side*3.8,bridgeDeck-.52,z-2],[bx(z+2)+side*3.8,bridgeDeck-2.92,z+2],.22,red);
      beam([bx(z+2)+side*3.8,bridgeDeck-.52,z+2],[bx(z-2)+side*3.8,bridgeDeck-2.92,z-2],.15,redSteel);
      if(z<36)continue;
      if(side!==1||z!==290)box(.13,.114,4.3,curb,px,bridgeDeck+.42,z,bridgeAngle);
      box(.72,.08,4.31,paving,bx(z)+side*3.41,bridgeDeck+.28,z,bridgeAngle);
    }
  }
  for(const z of [12,138,264]){
    for(const side of [-1,1])box(1.05,26,1.4,stone,bx(z)+side*3.45,13,z);
    box(8.25,.6,2.0,stone,bx(z),26.1,z);
  }
  // The approach joins the upper street above the riverfront level.
  const approach = [[39,26.10,-40],[39,26.37,-38.5],[38.5,26.52,-37.5],[37.5,26.73,-36.4],
    [36.5,26.93,-35.5],[35,27.25,-35],[35,27.25,-32],[33.5,27.25,-29.8],
    [33.7,27.25,-26],[33,27.25,-24],[33,27.25,-10.5],[34.5,27.25,-9.5],[36,27.25,-8.9],[36,27.25,-.2],[40,27.25,4.4],[42.12,27.25,9.8],[bx(start)-3.14,27.25,start]];
  bridgeDistrict.path(approach,1.7);
  for (let i=1;i<approach.length;i++) {
    const [x,y,z]=approach[i-1], [nx,ny,nz]=approach[i];
    const run=Math.hypot(nx-x,nz-z);
    box(run+.12,.35,1.82,road,(x+nx)/2,(y+ny)/2-.15,(z+nz)/2,Math.atan2(z-nz,nx-x));
    if(z>-18&&z< -10) {
      beam([x-.93,y+.87,z],[nx-.93,ny+.87,nz],.09,redLight);
      box(.09,.9,.12,red,x-.9,y+.42,z);
    }
  }
  const coreObjects=scene.children.filter(o=>!before.has(o));
  calibrateCoreObjects(coreObjects);
  box.localHeights?.(false);
  world();
  before.clear();
  coreObjects.length=0;
  // Single mapped pylon; create in survey world heights after core calibration.
  const qianCenter=bridgeLandmarks.qiansimen.pylons[0];
  const qianAxis=new THREE.Vector2(-.40226658,1).normalize();
  const deckY=coreHeight(27.25),towerTop=56;
  spindleTower({put,beam,mat,center:qianCenter,deck:deckY,top:towerTop,axis:qianAxis.toArray(),halfWidth:4.8});
  qianStays({put,box,beam,mat,bx,qianCenter,deckY,towerTop});
  bridgeEdgeDetails({box,beam,mat,point:z=>[bx(z),deckY,z],start:0,end:285,halfWidth:3.8});

  buildDistrict({mat,box,put,tex,beam,panel,district:worldDistrict,frontages});
  frontages.finish();
  yield 26;
  buildRivers({mat,box,put,beam,panel,district:worldDistrict,tex,TICK,NOINK,GLOW,scene});
  // The late pass over the shopping district needs just sixteen records.
  const malls=arcadePlans();
  releaseSites?.();
  yield 50;
  buildJiabin({mat,box,put,beam,panel,scene,district:worldDistrict,rnd});
  buildEscarpment({mat,box,put,beam,panel,TICK,district:worldDistrict});
  buildTransport({scene,box,put,mat,tex,beam,panel,district:worldDistrict,TICK,NOINK});
  releaseWays?.();
  yield 64;
  riverPark({box,beam,mat,put,panel,district:worldDistrict});
  harbours({box,beam,mat,put,panel,district:worldDistrict});
  buildRopeway({box,beam,mat,put,tex,TICK,panel,district:worldDistrict});
  buildSquare({malls,box,beam,mat,put,tex,TICK,panel,district:worldDistrict});
  finish();
  yield 75;
}
