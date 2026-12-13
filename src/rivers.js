import {gridPosition} from './grid-position.js';
import {retainingWall} from './lamplight.js';
import {terrainTiles} from './terrain-tiles.js';
import {corridorBuildingProfiles} from '../data/hongya-chaotian-survey.js';
import { levels,UNIT,coreHeight } from '../data/site-survey.js';
import { buildingSurvey } from '../data/building-survey.js';
import { buildLifts } from './lifts.js';
import * as THREE from 'three';
import {spindleTower,bridgeEdgeDetails,bridgeLandmarks,strandCores,archPierFaces} from './bridge-details.js';
import {buildRaffles} from './raffles.js';
import {buildTheatre} from './theatre.js';
import { buildCity } from './city.js';
import { bridgeHeight, bridgeZ, eastBridgeZ, archDeck, riverMarkers, riverwalks, lowerQuay, qiansimenStepSegments } from './river-route.js';

import { geo, terrainHeight, nearestWalk } from './geography.js';
import { buildNightDetails } from './night-details.js';
const {peninsula,jiangbei,nanan}=geo.lands;

export const riverLocations = {
  confluence:{x:308,y:levels.plazaLower,z:203.6,yaw:-.22,pitch:.315,mode:'walk',fov:67},
  arch:{x:-89,y:archDeck(-89),z:bridgeZ(-89)-7.4,yaw:-1.736,pitch:.19,mode:'walk',fov:54},
  theatre:{x:119,y:levels.bankRoad,z:256,yaw:2.53,pitch:.14,mode:'walk',fov:50},
  archLift:{x:-124,y:levels.bankRoad,z:bridgeZ(-124)-7.4,yaw:.25,pitch:0,mode:'walk'},
  plazaUpper:{x:321,y:levels.square,z:183,yaw:Math.PI,pitch:-.14,mode:'walk'},
  quay:{x:277,y:levels.riverwalk,z:184.2,yaw:.97,pitch:.035,mode:'walk'}
};

function contains(points,x,z) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,az]=points[i],[bx,bz]=points[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}

export function buildRivers({mat,box,put,beam,panel,district,tex,TICK=[],NOINK=[],GLOW=[],scene}) {
  const embankment=mat('#29313d'), land=mat('#30343e'), promenade=mat('#343842');
  const slate=mat('#3e434e'), steel=mat('#40313e'), green=mat('#345452');
  const warm=mat('#ffca85',{emissive:'#ffab55',emissiveIntensity:1.1});
  const litRed=mat('#de5754',{emissive:'#e53532',emissiveIntensity:.86});
  const paintedRed=mat('#b03b40',{emissive:'#a92227',emissiveIntensity:.50,roughness:.36,metalness:.38});
  const ruby=mat('#fa6749',{emissive:'#ff3621',emissiveIntensity:1.19,roughness:.23});
  const silver=mat('#a6a5ae');
  const tile=mat('#383b44');
  const amber=mat('#b77f53',{emissive:'#b36f3b',emissiveIntensity:.38});
  const darkGold=mat('#67604e');

  function solid(ring,base,height,top,side=top) {
    const shape=new THREE.Shape(ring.map(([x,z])=>new THREE.Vector2(x,-z)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:1});
    put(new THREE.Mesh(geometry,[top,side]),0,base,0,-Math.PI/2);
  }
  const shores=[[peninsula,terrainHeight],[jiangbei,terrainHeight],[nanan,terrainHeight]];
  const terrainMaterial=new THREE.ShaderMaterial({side:THREE.DoubleSide,
    vertexShader:`varying vec3 p;varying vec3 n;void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;varying vec3 n;float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){vec3 normal=normalize(n);float slope=1.-smoothstep(.55,.92,abs(normal.y));
      vec2 q=vec2(abs(normal.x)>abs(normal.z)?p.z:p.x,p.y)/vec2(.65,.28);q.x+=mod(floor(q.y),2.)*.5;
      vec2 cell=fract(q),aa=max(fwidth(q),vec2(.002));
      float joint=(1.-smoothstep(.025-aa.x,.025+aa.x,min(cell.x,1.-cell.x)));
      joint=max(joint,1.-smoothstep(.035-aa.y,.035+aa.y,min(cell.y,1.-cell.y)));
      // Charcoal and blue-grey ground keep the warm night lighting prominent.
      vec3 stone=mix(vec3(.030,.034,.041),vec3(.049,.051,.057),hash(floor(q)));stone*=1.-joint*.28;
      vec2 block=mat2(.92,.392,-.392,.92)*p.xz;
      vec2 gardenGrid=block*vec2(.118,.095);
      vec2 cell0=floor(gardenGrid),u=smoothstep(0.,1.,fract(gardenGrid));
      float plot=mix(mix(hash(cell0),hash(cell0+vec2(1.,0.)),u.x),
                     mix(hash(cell0+vec2(0.,1.)),hash(cell0+1.),u.x),u.y);
      float tile=hash(floor(block*vec2(4.5,2.27)));
      float fine=1.-smoothstep(.04,.52,length(fwidth(block)));
      float silt=mix(.5,tile,fine);
      float garden=.76*smoothstep(.52,.84,plot);
      vec3 ground=mix(vec3(.022,.024,.031),vec3(.010,.025,.022),garden);
      ground*=.73+.39*plot+.17*silt;
      vec2 path=abs(fract(block*vec2(.124,.087))-.5);
      ground+=vec3(.006,.005,.003)*smoothstep(.435,.49,max(path.x,path.y))*fine;
      float shade=.72+.28*max(0.,dot(normal,normalize(vec3(-.5,1.,.5))));
      vec3 color=mix(ground,stone,slope)*shade;
      float quay=(1.-smoothstep(58.,94.,abs(p.x)))*smoothstep(13.5,15.,p.z)*(1.-smoothstep(28.,46.,p.z));
      float wash=exp(-abs(p.z-14.83)*.49)*exp(-abs(p.y-4.35)*.74);
      float fixtures=.09+.91*pow(max(.0,cos((p.x+132.)*.981748)),6.);
      color+=vec3(.34,.112,.016)*quay*wash*fixtures;
      color+=vec3(.017,.008,.004)*quay*exp(-abs(p.y-1.25)*1.4);
      gl_FragColor=vec4(color,1.);}`});
  for(const [name,ring] of Object.entries(geo.lands)) {
    for(const {vertices,indices} of geo.tiles?.[name]??terrainTiles(geo.triangles[name],terrainHeight)){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(vertices,3));
      g.setIndex(new THREE.BufferAttribute(indices,1));g.computeVertexNormals();
      const normals=Int8Array.from(g.attributes.normal.array,n=>Math.round(n*127));
      g.setAttribute('normal',new THREE.BufferAttribute(normals,3,true));
      const {center,scale}=gridPosition(g,vertices,256);
      const landMesh=put(new THREE.Mesh(g,terrainMaterial),...center);
      landMesh.scale.setScalar(scale);
      landMesh.userData.noMerge=true;
      // The lit shore skirt, cliffs and buildings occlude inland ground from
      // the mirror camera. Keep the shoreline tiles for steep viewing angles.
      g.computeBoundingBox();
      const box=g.boundingBox.clone();
      box.min.multiplyScalar(scale).add(landMesh.position);
      box.max.multiplyScalar(scale).add(landMesh.position);
      box.expandByScalar(26);
      landMesh.userData.groundTile=!ring.some(([x,z])=>x>=box.min.x&&x<=box.max.x&&z>=box.min.z&&z<=box.max.z);
    }

    retainingWall(put,ring,terrainHeight);
    district.terrain(ring,terrainHeight);
  }

  function ribbon(points,width,material,thickness=1.3,walkable=true,aboveGround=false) {
    if(walkable) district.path(points,width-.10,aboveGround);
    for(let i=1;i<points.length;i++){
      const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i];
      const dx=bx-ax, dz=bz-az, run=Math.hypot(dx,dz);
      const piece=box(run+.54,thickness,width,material,(ax+bx)/2,(ay+by)/2-thickness/2,(az+bz)/2,Math.atan2(-dz,dx));
      piece.rotateZ(Math.atan2(by-ay,run));
      const sideX=-dz/run*(width*.45),sideZ=dx/run*(width*.45);
      beam([ax+sideX,ay+.39,az+sideZ],[bx+sideX,by+.39,bz+sideZ],.061,steel);
      for(let distance=2.4;distance<run;distance+=4.9){
        const t=distance/run,x=ax+dx*t+sideX,z=az+dz*t+sideZ,y=THREE.MathUtils.lerp(ay,by,t);
        box(.035,.39,.035,steel,x,y+.195,z);
        if(distance%10<5){
          box(.055,1.75,.055,steel,x,y+.875,z);
          box(.28,.12,.25,warm,x,y+1.76,z);
        }
      }
      if(material===promenade){
        const yaw=Math.atan2(-dz,dx);
        for(let distance=1.5;distance<run;distance+=2.5){
          const t=distance/run, y=THREE.MathUtils.lerp(ay,by,t);
          const x=ax+dx*t,z=az+dz*t;
          box(.027,.014,width-.22,embankment,x,y+.011,z,yaw);
          if(Math.floor(distance/2.5)%4!==1) continue;
          box(1.25,.055,.07,amber,x+sideX*.80,y+.035,z+sideZ*.80,yaw);
        }
      }
    }
  }
  ribbon(riverwalks.yuzhong,1.9,promenade,.18);
  ribbon(riverwalks.jiangbei,2.45,promenade,.18);
  ribbon(riverwalks.nanan,2.45,promenade,.18);
  for(let i=1;i<riverwalks.qiansimenLanding.length;i++) {
    const a=riverwalks.qiansimenLanding[i-1],b=riverwalks.qiansimenLanding[i];
    if(qiansimenStepSegments.has(i)) squareStairs(a,b,1.05);
    else ribbon([a,b],1.05,promenade,.18,true,true);
  }
  ribbon(lowerQuay,1.8,promenade,.18);
  ribbon(riverwalks.hongyaQuayAccess.slice(0,2),1.8,promenade,.18);
  squareStairs(riverwalks.hongyaQuayAccess[1],riverwalks.hongyaQuayAccess[2],1.25);
  ribbon(riverwalks.hongyaQuayAccess.slice(2),1.3,promenade,.18);
  ribbon(riverwalks.archSouthAccess,1.05,promenade,.15,true,true);
  ribbon(riverwalks.eastSouthAccess,1.05,promenade,.15,true,true);
  ribbon(riverwalks.bridgewalk,.875,mat('#82444c'),.18);
  ribbon(riverwalks.dongshuimen,1.05,slate,.24,true,true);
  {
    const [x,y,z]=[300.4345,23,eastBridgeZ(300.4345)], [nx,ny,nz]=[563.4625,23,eastBridgeZ(563.4625)];
    const length=Math.hypot(nx-x,nz-z), angle=Math.atan2(z-nz,nx-x);
    box(length,.50,8.4,slate,(x+nx)/2,y-.25,(z+nz)/2,angle);
    const eastAxis=new THREE.Vector2(nx-x,nz-z).normalize();
    const cables=[];
    bridgeLandmarks.dongshuimen.pylons.forEach((center,i)=>{
      const top=i===0?56.8:60.4;
      spindleTower({put,beam,mat,center,deck:y,top,axis:eastAxis.toArray(),halfWidth:4.7});
      for(const dir of [-1,1])for(let k=0;k<16;k++){
        const d=10+k*4.5,px=center[0]+eastAxis.x*d*dir;
        if(px<x+2||px>nx-2)continue;
        const mast=[center[0],top-2.2-(15-k)*.45,center[1]],foot=[px,y+.14,eastBridgeZ(px)];
        cables.push(...mast,...foot);
        box(.39,.28,.28,paintedRed,px,y+.14,eastBridgeZ(px),angle);
      }
    });
    strandCores(put,cables,'#d3483c',.084);
    // Open lower truss leaves the rail deck and passing trains visible.
    for(let px=x;px<nx;px+=4.5){
      const q=Math.min(px+4.5,nx);
      for(const side of [-1,1]){
        const edge=(u,v)=>[u-side*eastAxis.y*3.8,y-v,eastBridgeZ(u)+side*eastAxis.x*3.8];
        beam(edge(px,2.65),edge(q,2.65),.27,paintedRed);
        beam(edge(px,2.82),edge(q,2.82),.075,ruby);
        beam(edge(px,.55),edge(q,.55),.26,litRed);
        beam(edge(px,.55),edge(px,2.65),.18,paintedRed);
        beam(edge(px,.55),edge(q,2.65),.15,paintedRed);
        beam(edge(px,2.65),edge(q,.55),.12,paintedRed);
      }
    }
    bridgeEdgeDetails({box,beam,mat,point:px=>[px,y,eastBridgeZ(px)],start:x,end:nx,halfWidth:4.08});
  }

  const archY=bridgeHeight, archEnds=[-197.22,242.67,286,330,420].map(x=>[x,archDeck(x),bridgeZ(x)]);
  ribbon(archEnds,12,slate,2.05,false);
  ribbon(archEnds.map(([x,y,z])=>[x,y-4.9,z]),10.8,slate,.79,false);
  const archDepth=13, archWidth=204, archCenter=57;
  const archAt=x=>Math.max(0,1-((x-archCenter)/(archWidth/2))**2)*45+archY-6;
  const spanZ=bridgeZ,hangers=[];
  // The red lattice continues into the side spans and bears on stepped piers.
  for(const side of [-1,1]){
    const p=(x,h)=>[x,archDeck(x)+h,spanZ(x)+side*archDepth/2];
    for(const [a,b] of [[-128,-45],[159,277]])for(let i=a;i<b;i+=6){
      const q=Math.min(i+6,b);
      beam(p(i,-1.25),p(q,-1.25),.42,paintedRed);
      beam(p(i,-4.95),p(q,-4.95),.44,paintedRed);
      beam(p(i,-5.2),p(q,-5.2),.089,ruby);
      beam(p(i,-1.25),p(q,-4.95),.22,paintedRed);
      beam(p(i,-4.95),p(q,-1.25),.22,paintedRed);
    }
  }
  for(const side of [-1,1]){
    beam([-128,archY-4,spanZ(-128)+side*archDepth*.5],[277,archY-4,spanZ(277)+side*archDepth*.5],.65,paintedRed);
    for(let x=archCenter-archWidth/2;x<archCenter+archWidth/2;x+=6){
      const next=Math.min(x+6,archCenter+archWidth/2), z=spanZ(x)+side*archDepth*.5;
      beam([x,archAt(x),z],[next,archAt(next),spanZ(next)+side*archDepth*.5],.96,litRed);
      const nz=spanZ(next)+side*archDepth*.5;
      beam([x,archAt(x)-2.0,z],[next,archAt(next)-2.0,nz],.50,paintedRed);
      beam([x,archAt(x)+.38,z],[next,archAt(next)+.38,nz],.135,ruby);
      beam([x,archAt(x)-2.0,z],[next,archAt(next),nz],.20,paintedRed);
      beam([x,archAt(x),z],[next,archAt(next)-2.0,nz],.14,paintedRed);
      beam([x,archY-5,z],[next,archY-5,spanZ(next)+side*archDepth*.5],.24,litRed);
      if(archAt(x)>archY+2.5){
        for(const dx of [-.22,.22]){
          const lower=[x+dx,archY,z],upper=[x+dx,archAt(x)-1.95,z];
          hangers.push(...lower,...upper);
        }
        box(.77,.83,.54,litRed,x,archY+.36,z);
        box(.71,.36,.55,litRed,x,archAt(x)-2.27,z);
      }
      beam([x,archAt(x)-2,z],[x,archAt(x),z],.27,litRed);
      beam([x,archAt(x)+.5,z],[next,archAt(next)+.5,nz],.10,ruby);
      beam([x,archY-.55,z],[next,archY-.55,nz],.24,litRed);
      beam([x,archY-4.7,z],[next,archY-.25,spanZ(next)+side*archDepth*.5],.22,paintedRed);
      if((x-archCenter+archWidth/2)%12===0 && archAt(x)>archY+5) {
        beam([x,archAt(x),spanZ(x)-archDepth*.5],[x,archAt(x),spanZ(x)+archDepth*.5],.43,paintedRed);
      }
    }
  }
  strandCores(put,hangers,'#b5836f',.093,true);
  for(let x=-35;x<150;x+=12){
    const next=x+12;
    for(const side of [-1,1])beam([x,archAt(x)-.55,spanZ(x)+side*archDepth*.5],[next,archAt(next)-.55,spanZ(next)-side*archDepth*.5],.18,paintedRed);
  }
  bridgeEdgeDetails({box,beam,mat,point:x=>[x,archDeck(x),spanZ(x)],start:-128,end:277,halfWidth:5.95});
  const piers=[-111,-48,157,235,271].map(x=>[x,spanZ(x)]);
  archPierFaces(put,piers);
  for(const [x,z] of piers){
    box(5.8,26,10,embankment,x,10,z);
    box(10.7,1.6,14.5,slate,x,23.4,z);
    box(10.8,.22,14.6,litRed,x,23.85,z);
    box(8.4,2.4,13.9,slate,x,1.2,z);
    box(8.6,.22,14,amber,x,2.4,z);
    for(const side of [-1,1]){
      box(5.28,20.4,.73,slate,x,12.61,z+side*5.19);
      for(const dx of [-1.95,1.95])box(.17,.11,.16,warm,x+dx,2.62,z+side*5.76);
      for(const h of [3.06,21.71,22.25])box(5.46,.12,.28,embankment,x,h,z+side*5.51);
    }
  }
  for(let x=-123;x<271;x+=5.5){
    const z=spanZ(x);
    box(2.45,.022,.105,warm,x,archDeck(x)+.023,z,-.094);
    if(Math.round((x+123)/5.5)%3===0) for(const side of [-1,1]){
      box(.11,3.8,.11,steel,x,archDeck(x)+1.9,z+side*5.43);
      box(.37,.11,.26,warm,x,archDeck(x)+3.76,z+side*4.97);
    }
  }
  for(let x=-113;x<244;x+=3.7){
    for(const offset of [-7.9,-7.0]){
      const z=spanZ(x)+offset;
      box(.025,.40,.025,silver,x,archDeck(x)+.20,z);
      beam([x,archDeck(x)+.41,z],[x+3.7,archDeck(x+3.7)+.41,spanZ(x+3.7)+offset],.068,silver);
      beam([x,archDeck(x)+.14,z],[x+3.7,archDeck(x+3.7)+.14,spanZ(x+3.7)+offset],.043,silver);
    }
  }
  panel('朝天门长江大桥',-106,30.8,spanZ(-106)-8.04,4.8,.88,
    {bg:'#294959',subtitle:'步行道 · 江北桥头',angle:Math.PI/2});

  function routeSign(title,desc,x,y,z,angle) {
    const nx=Math.sin(angle), nz=Math.cos(angle);
    box(.035,.85,.035,steel,x,y+.425,z);
    box(1.45,.35,.05,steel,x,y+.85,z,angle);
    panel(title,x+nx*.061,y+.85,z+nz*.061,1.43,.33,{bg:'#245065',fg:'#f4e5d6',subtitle:desc,angle});
    panel(title,x-nx*.061,y+.85,z-nz*.061,1.43,.33,{bg:'#245065',fg:'#f4e5d6',subtitle:desc,angle:angle+Math.PI});
  }
  for(const {title,next,route,at} of riverMarkers) {
    const points=riverwalks[route];
    const [x,y,z]=points[at];
    const [ax,,az]=points[Math.max(0,at-1)];
    const [bx,,bz]=points[Math.min(points.length-1,at+1)];
    const run=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/run, dz=(bz-az)/run;
    routeSign(title,next,x-dz*1.1,y,z+dx*1.1,Math.atan2(dx,dz));
  }
  routeSign('江北桥头','从人行道下行 → 江滩步道',-125.5,29,894,1.15);
  routeSign('两江汇滨江步道','朝天门广场 ←  ·  洪崖洞 →',137,2.12,6.6,1.57);

  function overlook(x,y,z,turn) {
    y=nearestWalk(x,z).height;
    box(10,.32,6.6,tile,x,y-.16,z,turn);
    for(let i=-4;i<=4;i++){
      box(.075,.93,.078,steel,x+i,y+.46,z+3.12);
      box(.03,.02,6.32,embankment,x+i,y+.011,z);
    }
    box(10,.065,.064,silver,x,y+.94,z+3.12);
    for(const offset of [-2.3,2.3]){
      box(1.62,.09,.46,darkGold,x+offset,y+.51,z+1.5);
      box(.10,.48,.34,steel,x+offset-.60,y+.24,z+1.5);
      box(.10,.48,.34,steel,x+offset+.60,y+.24,z+1.5);
    }
    district.path([[x-4.9,y,z],[x+4.9,y,z]],5.7);
  }
  overlook(168,8.6,311,0);
  overlook(76,8.6,488,0);
  overlook(224,4.2,135,0);
  overlook(330,8.6,192,0);
  for(let [x,y,z,heading] of [[152,8.6,277,-.58],[137,8.6,366,.57],[82,8.6,463,.46],
    [-13,8.6,638,-.70],[-91,8.6,813,-.57],[194,3.6,108,-.69],
    [273,6.4,185,-.57],[352,7.95,151,.23],[535,9.43,154,.19],[189,9.43,640,.35]]){
    y=nearestWalk(x,z).height;
    box(1.0,.045,.17,darkGold,x,y+.17,z,heading);
    for(const offset of [-.33,.33]) box(.065,.17,.15,steel,x+offset*Math.cos(heading),y+.085,z-offset*Math.sin(heading),heading);
    box(1,.14,.035,darkGold,x+.075*Math.sin(heading),y+.29,z+.075*Math.cos(heading),heading);
  }

  const rafLow=mat('#41485c'), rafRoof=mat('#74768b');
  const podium=corridorBuildingProfiles.find(p=>p.id==='1307164454').rings[0];
  solid(podium,levels.rafflesGrade,levels.rafflesPodium-levels.rafflesGrade,rafRoof,rafLow);
  district.polygon([podium],levels.rafflesGrade,levels.rafflesPodium);
  const canopy=mat('#8f919c');
  const soffit=mat('#debc88',{emissive:'#f3b573',emissiveIntensity:.94});
  const retail=mat('#937d61',{emissive:'#fcc57c',emissiveIntensity:.58});
  const facadeGlass=mat('#3a5569',{emissive:'#324e6c',emissiveIntensity:.58});
  const garden=mat('#293237');
  for(let i=0;i<podium.length;i++){
    const [a,b]=podium[i],[c,d]=podium[(i+1)%podium.length];
    for(const y of [9.8,11.7,13.8,15.8,17.65]){
      beam([a,y,b],[c,y,d],.38,canopy);
      if(y===9.8||y===17.65)beam([a,y-.21,b],[c,y-.21,d],.19,soffit);
    }

    const length=Math.hypot(c-a,d-b), angle=Math.atan2(b-d,c-a);
    const nx=-(d-b)/length,nz=(c-a)/length;
    const panes=Math.max(1,Math.floor(length/2.65)),paneWidth=length/panes;
    for(let k=0;k<panes;k++){
      const j=(k+.5)*paneWidth;
      const x=a+(c-a)*j/length-nx*.15,z=b+(d-b)*j/length-nz*.15;
      box(Math.max(.04,paneWidth-.16),4.2,.21,facadeGlass,x,12.6,z,angle);
      if((i*3+k)%5<2)box(Math.max(.04,paneWidth-.21),1.36,.28,retail,x,15.14,z,angle);
      box(.085,4.7,.26,canopy,x,12.7,z,angle);
      if(k%3===1) box(Math.min(1.67,paneWidth*.7),.13,.31,warm,x,10.98,z,angle);
    }
  }
  buildRaffles({mat,box,put,beam,district,tex});
  for(const [x,z] of [[283,101],[301,99],[326,115],[259,92]]){
    box(11.8,.28,7.6,garden,x,levels.rafflesPodium+.14,z);
  }
  routeSign('重庆来福士','朝天扬帆 · 水晶连廊',333,3.5,187,1.05);
  panel('朝天门广场',310,5.5,206.5,3.9,.8,{bg:'#285264',subtitle:'两江交汇 · 来福士'});
  for(const x of [303.5,311.4]) box(.10,2.1,.10,steel,x,4.53,206.40);
  const squareRing=[[286,184],[299,177],[323,173],[344,184],[338,200],[322,211],[308,207]];
  // World-space UVs from the extruded slabs keep the masonry courses at
  // pedestrian scale even around the angled stair openings.
  const paving=(colors,stagger,repeat)=>mat('#ffffff',{roughness:stagger?.68:.29,
    map:tex(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#282b32';ctx.fillRect(0,0,w,h);
      for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
        const x=i*64+(stagger&&j%2?32:0),y=j*32;
        ctx.fillStyle=colors[((i+2)*31+j*23+j*i*17)%colors.length];
        ctx.fillRect(x+1,y+1,63,31);
        ctx.fillStyle='rgba(210,216,227,.23)';ctx.fillRect(x+1,y+1,63,1);
      }
    },repeat)});
  const plazaTile=paving(['#666977','#797a7b','#727481','#737989','#82818a'],false,[.49,.49]);
  const masonry=paving(['#888180','#797378','#666370','#777784','#827d7e'],true,[.37,.37]);
  solid(squareRing,.5,3.0,plazaTile,masonry);
  district.terrain(squareRing,3.5);
  for(let i=0;i<9;i++) box(26,.017,.034,embankment,318,3.514,182+i*2.3);
  for(const [x,z,w] of [[298,183,6],[336,188,6.5],[324,205,5]]){
    box(w,.53,2.4,promenade,x,3.765,z);
    box(w-.34,.055,2.04,garden,x,4.051,z);
    box(w-.55,.09,.30,amber,x,4.11,z-1.2);
  }
  const lamps=[[290,188],[299,204],[314,207],[335,201],[341,188]];
  for(const [x,z] of lamps) {
    box(.76,.23,.76,embankment,x,3.58,z);
    box(.14,4.3,.14,steel,x,5.68,z);
    box(.49,.125,.48,warm,x,7.89,z);
  }
  for(const [a,b] of [[310,6],[320,8],[330,5]]) {
    box(b,.031,.14,amber,a,3.526,196.3);
  }
  const upperSquare=[[293,174],[330,159],[346,168],[340,183],[317,194],[298,188]];
  // Cut the two stair mouths into the upper slab, so the ascent never passes through its fascia.
  const upperSlab=[[346,168],[330,159],[293,174],[297.975,187.929],[299.858,183.625],[306.142,186.375],[304.529,190.062],[317,194],[319.684,192.716],[316.515,184.794],[325.485,181.206],[328.418,188.539],[340,183]];
  // Continue the retaining wall to plaza level, leaving a recessed pocket
  // behind the portal so none of the three arches is plugged by the fill.
  const [ax,az]=upperSlab[6],[bx,bz]=upperSlab[7];
  const depth=1.73/Math.hypot(bx-ax,bz-az);
  const recess=upperSlab.slice(6,8).map(([x,z])=>[x+(bz-az)*depth,z-(bx-ax)*depth]);
  solid([...upperSlab.slice(0,7),...recess,...upperSlab.slice(7)],3.45,4.25,masonry);
  solid(upperSlab,7.7,1.4,plazaTile,masonry);
  district.terrain(upperSquare,9.1);
  function squareStairs(from,to,width) {
    district.path([from,to],width-.20,true);
    const [x,y,z]=from,[nx,ny,nz]=to;
    const run=Math.hypot(nx-x,nz-z);
    const angle=Math.atan2(z-nz,nx-x);
    const count=Math.max(1,Math.ceil(Math.abs(ny-y)/(.175*UNIT)));
    // Both wide flights are carried by a stone wedge. Use the actual ramp
    // from either direction so the step nosings sit just proud of the wall.
    if(width>5){
      const low=levels.plazaLower,depth=width-.06;
      const section=new THREE.Shape([
        new THREE.Vector2(0,-.1),new THREE.Vector2(run,-.1),
        new THREE.Vector2(run,ny-low-.035),new THREE.Vector2(0,y-low-.035)
      ]);
      const support=new THREE.ExtrudeGeometry(section,{depth,bevelEnabled:false});
      put(new THREE.Mesh(support,masonry),x-Math.sin(angle)*depth/2,low,z-Math.cos(angle)*depth/2,0,angle);
    }
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;
      const py=THREE.MathUtils.lerp(y,ny,t);
      const px=THREE.MathUtils.lerp(x,nx,t),pz=THREE.MathUtils.lerp(z,nz,t);
      box(run/count+.005,.065,width,promenade,px,py-.0325,pz,angle);
      if(i%5===0) box(.036,.025,width-.27,tile,px,py+.014,pz,angle);
    }
    for(const side of [-1,1]){
      const shift=(width/2-.17)*side;
      const dx=Math.sin(angle)*shift,dz=Math.cos(angle)*shift;
      beam([x+dx,y+.39,z+dz],[nx+dx,ny+.39,nz+dz],.066,silver);
      if(width>5){
        beam([x+dx,y+.04,z+dz],[nx+dx,ny+.04,nz+dz],.22,embankment);
        beam([x+dx,y+.17,z+dz],[nx+dx,ny+.17,nz+dz],.056,warm);
      }
      for(let i=0;i<=count;i+=5){
        const t=i/count;
        box(.025,.39,.025,steel,THREE.MathUtils.lerp(x,nx,t)+dx,THREE.MathUtils.lerp(y,ny,t)+.195,THREE.MathUtils.lerp(z,nz,t)+dz);
      }
    }
  }
  squareStairs([327,3.5,198],[321,9.1,183],9.5);
  squareStairs([303,9.1,185],[296,3.5,201],6.7);
  routeSign('朝天门广场','大梯道 · 古渝雄关 · 两江交汇',318,9.1,182,0);
  // Build the three vaulted openings in the exposed wall between the two
  // surveyed stair mouths. The stair runs and walking surfaces stay clear.
  function stoneGate([x,z],[ex,ez],y) {
    const width=Math.hypot(ex-x,ez-z),yaw=Math.atan2(z-ez,ex-x);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const pos=(u,v,d=0)=>[x+c*u+s*d,y+v,z-s*u+c*d];
    const stone=mat('#a09a90',{roughness:.72}),shadow=mat('#12131b');
    const face=new THREE.Shape();
    face.moveTo(0,0);
    for(const [u,r,h] of [[2.2,.92,1.98],[width/2,1.61,2.17],[width-2.2,.92,1.98]]){
      face.lineTo(u-r,0);face.lineTo(u-r,h);
      face.absarc(u,h,r,Math.PI,0,true);
      face.lineTo(u+r,0);
      const radius=r+.17;
      for(const side of [-1,1]){
        for(let i=0;i<6;i++)box(.34,h/6-.012,.42,stone,...pos(u+radius*side,(i+.5)*h/6),yaw);
        box(.52,.14,.44,stone,...pos(u+radius*side,h),yaw);
        box(.21,.065,.18,warm,...pos(u+radius*side,.07,.34),yaw);
        box(.09,h,.14,amber,...pos(u+side*(r-.06),h/2,-.74),yaw);
      }
      const n=r>1?17:11;
      for(let i=0;i<n;i++){
        const a=(i+.5)*Math.PI/n;
        const voussoir=box(Math.PI*radius/n-.014,.34,i===(n-1)/2?.55:.42,stone,
          ...pos(u+Math.cos(a)*radius,h+Math.sin(a)*radius),yaw);
        voussoir.rotateZ(a-Math.PI/2);
      }
    }
    face.lineTo(width,0);face.lineTo(width,5.6);face.lineTo(0,5.6);face.closePath();
    const arch=new THREE.ExtrudeGeometry(face,{depth:1.75,bevelEnabled:false,curveSegments:12});
    put(new THREE.Mesh(arch,masonry),...pos(0,0,-1.68),0,yaw);
    box(width,4.22,.09,shadow,...pos(width/2,2.11,-1.73),yaw);
    box(width,.23,.49,stone,...pos(width/2,5.48),yaw);
    box(width,.065,.075,warm,...pos(width/2,5.31,.16),yaw);
    for(let i=0;i<14;i++)box(.57,.44,.45,stone,...pos(width*(i+.5)/14,5.82),yaw);
    panel('古渝雄关',...pos(width/2,4.71,.12),3.22,.81,{bg:'#514544',fg:'#f0d6a0',angle:yaw});
  }
  stoneGate(upperSlab[6],upperSlab[7],levels.plazaLower);
  squareStairs([290,3.5,192],[290,1.36,222],4.1);
  ribbon([[290,1.36,222],[283,1.31,232],[274,1.31,236]],5.85,slate,.64);
  routeSign('朝天门码头','临江梯道 · 返回朝天门广场',289,1.36,223,1.15);
  for(const [x,z,width] of [[278,238,14],[296,228,17]]){
    box(width,.72,4.2,embankment,x,.48,z,-.25);
    box(width*.83,1.82,3.5,rafRoof,x,1.48,z,-.25);
    box(width*.83,.18,3.8,canopy,x,2.48,z,-.25);
    for(let offset=-width*.3;offset<=width*.3;offset+=1.2) {
      box(.75,.65,.09,facadeGlass,x+offset,1.69,z+1.66+offset*.25,-.25);
    }
  }

  const theatreBase=terrainHeight(84,303);
  buildTheatre({put,box,beam,mat,tex,district,base:theatreBase});
  panel('重庆大剧院',87,theatreBase+2.1,286.8,8,1.2,{bg:'#275750',angle:Math.PI});

  buildCity({put,mat,district,tex,scene});
  buildLifts({box,put,mat,beam,panel,district});
  buildNightDetails({box,put,mat,beam,panel,tex,TICK,NOINK});
  const treeGeo=new THREE.IcosahedronGeometry(1,1);
  for(const [x,z] of [[146,215],[150,250],[151,310],[104,405],[65,516],[32,589],[-4,625],[-56,690],[-77,752],
    [-111,835],[218,106],[262,156],[285,179],[332,191],[352,139],[540,174],[496,279],[302,497],[177,723]]){
    const y=shores.some(([poly])=>contains(poly,x,z)) ? terrainHeight(x,z) : undefined;
    if(y===undefined)continue;
    box(.23,2.3,.22,steel,x,y+1.15,z);
    put(new THREE.Mesh(treeGeo,green),x,y+3,z).scale.set(1.75,2.15,1.7);
  }
}
