import {submerged} from './gailan-shore.js';
import {dongStairs} from './dong-stairs.js';
import {quayEdge,quayPoint,quayRange} from './quay-edge.js';
import {contactMesh} from './contact-mesh.js';
import {packedNormals} from './surface-normals.js';
import {buildKuixing} from './kuixing.js';
import {riverTrail} from './north-park.js';
import {grove} from './plantings.js';
import {releaseScratch} from './scratch.js';
import {corridorBuildingProfiles} from './site-tables.js';
import {roadAt} from './scenic-roads.js';

import {terrainStrips} from './terrain-strips.js';
import {stripIndex} from './road-index.js';
import {terrainSurface} from './terrain-surface.js';
import {retainingWall} from './lamplight.js';
import {mapTerrain} from './map-relief.js';
import {decodeTerrain} from './terrain-tiles.js';
import {packet} from '../data/surface.js';
import {inflate} from './relief-codec.js';
import { levels,UNIT } from '../data/site-survey.js';
import { buildLifts } from './lifts.js';
import * as THREE from 'three';
import {cableBridges,archBridge} from './bridge-steel.js';
import {chaotianmen} from './chaotianmen.js';
import {lowSquare as squareRing,civicDeck} from './plaza-plan.js';
import {tidalSteps} from './tidal-steps.js';
import {plazaFurniture} from './square-steps.js';
import {ferryLanding} from './ferry-landing.js';
import {gateway} from './gateway.js';
import {buildRaffles} from './raffles.js';
import {theatreTerrace,theatreBase} from './theatre-terrace.js';
import {buildTheatre} from './theatre.js';
import { buildCity } from './city.js';
import { bridgeZ, archDeck, riverMarkers, riverwalks, lowerQuay } from './river-route.js';

import { geo, terrainHeight, nearestWalk, bankDistance } from './geography.js';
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
    const a=points[i],b=points[j],ax=a[0],az=a[1],bx=b[0],bz=b[1];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}

// Roads and footbridges over the water remain independent walkable levels.
function dryBank(soil){
 return (x,z)=>{
   const y=soil.height(x,z);
   if(!submerged(x,z,y))return y;
 };
}
export function buildRivers({civil,mat,box,put,beam,panel,district,tex,TICK=[],NOINK=[],GLOW=[],scene}) {
  const embankment=mat('#29313d'), land=mat('#30343e'), promenade=mat('#343842');
  const slate=mat('#3e434e'), steel=mat('#40313e');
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
  const terrainMaterial=terrainSurface(),builder=terrainStrips();
  const soil=district.soil=contactMesh(true);
  for(const {positions,indices,cover,center,scale} of decodeTerrain(typeof packet==='string'?inflate(packet):packet,soil.keep)){
    mapTerrain(positions,indices,center,scale);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(positions,3));
    g.setIndex(new THREE.BufferAttribute(indices,1));
    // Send the fine garden class (low nibble) to the GPU alongside river
    // distance. The original high nibble stays in the contact stream.
    for(let i=0,k=0;i<cover.length;i++,k+=3){
      const level=positions[k+1]*scale+center[1];
      const d=level<12.6&&scale<.01?bankDistance(positions[k]*scale+center[0],positions[k+2]*scale+center[2]):21;
      cover[i]=((cover[i]&15)<<4)|(Math.min(7,Math.round(d/3))<<1);
    }
    packedNormals(g,cover);
    const packed=builder.strips(indices,cover.length);
    if(packed){
      stripIndex(g,packed.indices,packed.restarts);releaseScratch(indices);
    }
    releaseScratch(cover);
    const landMesh=put(new THREE.Mesh(g,terrainMaterial),...center);
    landMesh.scale.setScalar(scale);
    landMesh.userData.noMerge=true;
    g.computeBoundingBox();
    landMesh.userData.groundTile=scale>.01||g.boundingBox.min.y*scale+center[1]>10;
  }
  builder.dispose();
  if(typeof packet!=='string')releaseScratch(packet);
  for(const ring of Object.values(geo.lands)){
    retainingWall(put,ring,terrainHeight,ring===geo.lands.jiangbei);
    district.terrain(ring,ring===geo.lands.jiangbei?dryBank(soil):soil.height);
  }

  const quay=quayEdge({civil,box,beam,mat,steel,warm,slate,district});
  function ribbon(points,width,material,thickness=1.3,walkable=true,aboveGround=false) {
    if(walkable) district.path(points,width-.10,aboveGround);
    for(let i=1;i<points.length;i++){
      const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i];
      // The tiled square carries this part of the walk and both landings.
      if(points===riverwalks.yuzhong&&i>=15&&i<=17)continue;
      const dx=bx-ax, dz=bz-az, run=Math.hypot(dx,dz);
      const piece=box(run+.54,thickness,width,material,(ax+bx)/2,(ay+by)/2-thickness/2,(az+bz)/2,Math.atan2(-dz,dx));
      piece.rotateZ(Math.atan2(by-ay,run));
      const sideX=-dz/run*(width*.45),sideZ=dx/run*(width*.45);
      const {a,b,omitted}=quayRange(points,i,run);
      quay.furniture(points,i,a,b,width,thickness,omitted);
      if(omitted)continue;
      // Anchor the cantilever at the narrow section of Nanbin Road and
      // the lift approach below the eastern bridge into the riverbed.
      if(points===riverwalks.nanan&&i>=6&&i<=11||points===riverwalks.yuzhong&&i>=23){
        const nyaw=Math.atan2(-dz,dx);
        const n=Math.ceil(run/5.76);
        box(run+.16,.417,width-.13,slate,(ax+bx)*.5,ay-.356,(az+bz)*.5,nyaw);
        for(let k=0;k<=n;k++){
          const cx=ax+dx*k/n,cz=az+dz*k/n;
          box(.597,ay+.11,width-.849,embankment,cx,ay*.5-.246,cz,nyaw);
          box(.817,.356,width-.139,slate,cx,ay-.673,cz,nyaw);
          box(.863,.872,width-.465,slate,cx,.153,cz,nyaw);
        }
      }
      if(material===promenade){
        const yaw=Math.atan2(-dz,dx);
        for(let distance=1.5;distance<run;distance+=2.5){
          const t=distance/run, y=THREE.MathUtils.lerp(ay,by,t);
          const x=ax+dx*t,z=az+dz*t;
          box(.027,.014,width-.22,embankment,x,y+.011,z,yaw);
          if(Math.floor(distance/2.5)%4!==1||distance>b||distance<a) continue;
          box(1.25,.055,.07,amber,x+sideX*.80,y+.035,z+sideZ*.80,yaw);
        }
      }
    }
  }
  ribbon(riverwalks.yuzhong,1.9,promenade,.18);
  ribbon(riverwalks.jiangbei,2.45,promenade,.18);
  ribbon(riverwalks.nanan,2.45,promenade,.18);
  riverTrail({put,box,beam,mat,panel,district});
  ribbon(lowerQuay,1.8,promenade,.18);
  ribbon(riverwalks.hongyaQuayAccess.slice(0,2),1.8,promenade,.18);
  squareStairs(riverwalks.hongyaQuayAccess[1],riverwalks.hongyaQuayAccess[2],1.25);
  ribbon(riverwalks.hongyaQuayAccess.slice(2),1.3,promenade,.18);
  const bridgeKit={civil,box,beam,mat,put,panel,district};
  cableBridges(bridgeKit);
  archBridge(bridgeKit);
  dongStairs(bridgeKit);
  const spanZ=bridgeZ;

  function routeSign(title,desc,x,y,z,angle) {
    const nx=Math.sin(angle), nz=Math.cos(angle);
    box(.035,.85,.035,steel,x,y+.425,z);
    box(1.45,.35,.05,steel,x,y+.85,z,angle);
    panel(title,x+nx*.061,y+.85,z+nz*.061,1.43,.33,{bg:'#245065',fg:'#f4e5d6',subtitle:desc,angle});
    panel(title,x-nx*.061,y+.85,z-nz*.061,1.43,.33,{bg:'#245065',fg:'#f4e5d6',subtitle:desc,angle:angle+Math.PI});
  }
  for(const {title,next,route,at} of riverMarkers) {
    if(route==='jiangbei'&&at===0){
      // Keep the wayfinding board on the inland edge of the promenade,
      // clear of the new fork and the mouth of the old riverside path.
      routeSign(title,next,105.648,levels.bankRoad,254.399,-.19739556);
      district.block(105.648,254.399,.053,.053,levels.bankRoad,levels.bankRoad+1.02);
      continue;
    }
    const points=riverwalks[route];
    const [x,y,z]=points[at];
    const [ax,,az]=points[Math.max(0,at-1)];
    const [bx,,bz]=points[Math.min(points.length-1,at+1)];
    const run=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/run, dz=(bz-az)/run;
    routeSign(title,next,x-dz*1.1,y,z+dx*1.1,Math.atan2(dx,dz));
  }
  routeSign('江北桥头','从人行道下行 → 江滩步道',-129,archDeck(-129),spanZ(-129)-7.96,1.15);
  routeSign('两江汇滨江步道','朝天门广场 ←  ·  洪崖洞 →',144.32,3.51,22.54,1.57);

  function overlook(x,y,z,turn) {
    y=nearestWalk(x,z).height;
    box(10,.32,6.6,tile,x,y-.16,z,turn);
    for(const u of [-4.196,0,4.196]){
      box(.334,.247,6.477,slate,x+u,y-.39,z,turn);
      for(const v of [-2.65,0,2.65])quay.fix(x+u,y-.495,z+v,.619,.849,turn);
    }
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

  for(let [x,y,z,heading] of [[152,8.6,277,-.58],[137,8.6,366,.57],[82,8.6,463,.46],
    [-13,8.6,638,-.70],[-91,8.6,813,-.57],[194,3.6,108,-.69],
    [273,6.4,185,-.57],[352,7.95,151,.23],[527.93,9.43,154,.19],[189,9.43,640,.35]]){
    ({x,y,z,heading}=quayPoint(x,z));
    box(1.0,.045,.17,darkGold,x,y+.17,z,heading);
    for(const offset of [-.33,.33]) box(.065,.17,.15,steel,x+offset*Math.cos(heading),y+.085,z-offset*Math.sin(heading),heading);
    box(1,.14,.035,darkGold,x+.075*Math.sin(heading),y+.29,z+.075*Math.cos(heading),heading);
  }

  routeSign('重庆来福士','朝天扬帆 · 水晶连廊',333,3.5,187,1.05);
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
  const podium=corridorBuildingProfiles.find(p=>p.id==='1307164454').rings[0];
  gateway({solid,district,mat,put,box,beam,panel,floor:plazaTile,stone:masonry},podium);
  buildRaffles({mat,box,put,beam,district,tex,panel,solid});
  solid(squareRing,-.18,3.68,plazaTile,masonry);
  district.terrain(squareRing,3.5,true);
  tidalSteps({put,box,beam,mat,district});
  plazaFurniture({box,beam,mat,panel,district},podium);
  chaotianmen({mat,box,beam,put,panel,solid,tex,district,tile:plazaTile});
  function squareStairs(from,to,width) {
    district.path([from,to],width-.20,true);
    const [x,y,z]=from,[nx,ny,nz]=to;
    const run=Math.hypot(nx-x,nz-z);
    const angle=Math.atan2(z-nz,nx-x);
    const count=Math.max(1,Math.ceil(Math.abs(ny-y)/(.175*UNIT)));
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;
      const py=THREE.MathUtils.lerp(y,ny,t);
      const px=THREE.MathUtils.lerp(x,nx,t),pz=THREE.MathUtils.lerp(z,nz,t);
      box(run/count+.005,.065,width,promenade,px,py-.0325,pz,angle);
      district.treads.box(px,py,pz,run/count+.005,width,angle);
      if(i%5===0)district.treads.box(px,py+.0265,pz,.036,width-.27,angle);
      if(i%5===0) box(.036,.025,width-.27,tile,px,py+.014,pz,angle);
    }
    for(const side of [-1,1]){
      const shift=(width/2-.17)*side;
      const dx=Math.sin(angle)*shift,dz=Math.cos(angle)*shift;
      beam([x+dx,y+.39,z+dz],[nx+dx,ny+.39,nz+dz],.066,silver);
      for(let i=0;i<=count;i+=5){
        const t=i/count;
        box(.025,.39,.025,steel,THREE.MathUtils.lerp(x,nx,t)+dx,THREE.MathUtils.lerp(y,ny,t)+.195,THREE.MathUtils.lerp(z,nz,t)+dz);
      }
    }
  }
  routeSign('朝天门广场','大梯道 · 古渝雄关 · 两江交汇',314.87,9.1,182,.37);
  ferryLanding({box,mat,district,beam,panel,solid,floor:plazaTile});
  routeSign('朝天门码头','临江梯道 · 返回朝天门广场',289,1.36,223,1.15);

  theatreTerrace({put,box,beam,mat,solid,district,paving,panel});
  buildTheatre({put,box,beam,mat,tex,district,base:theatreBase});
  panel('4 号门　大剧场',87,theatreBase+2.31,286.87,5.4,.751,{bg:'#1b3037',fg:'#fff1cf',angle:Math.PI,subtitle:'GATE 04   ·   GRAND THEATRE'});

  buildCity({put,mat,district,tex,scene,box,beam,panel});
  buildKuixing({mat,box,put,district,beam,panel});
  buildLifts({box,put,mat,beam,panel,district,civil});
  buildNightDetails({box,put,mat,beam,panel,tex,TICK,NOINK,district});
  for(const [x,z] of [[146,215],[150,250],[151,310],[104,405],[65,516],[32,589],[-4,625],[-56,690],[-77,752],
    [-111,835],[218,106],[262,156],[352,139],[540,174],[496,279],[302,497],[177,723]]){
    const y=shores.some(([poly])=>contains(poly,x,z)) ? soil.height(x,z) : undefined;
    if(!(y>1.13)||civicDeck(x,z)||roadAt(x,z)?.distance<6.1)continue;
    box(.23,2.72,.22,steel,x,y+1.02,z);
    grove(x,y+3,z,1.75,2.15,1.7);
  }
}
