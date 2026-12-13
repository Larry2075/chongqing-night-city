import {gailanxi,lineNine,throughStation} from './gailanxi.js';
import {laneSides} from './lane-sides.js';
import {fitLane} from './hill-lanes.js';
import {signals} from './signals.js';
import {fleet} from './motors.js';
import {inTrafficRange,register,trafficFrame,finishFrame,speedLimit} from './traffic-rules.js';
import {roadLamps} from './road-lamps.js';
import {carriageSkin} from './railcar.js';
import {strips} from './pavement.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {transportNetwork as network} from '../data/transport-network.js';
import {buildAvenues} from './scenic-decks.js';
import {commuters} from './streams.js';
import {coastGrade,roadAt,routes,northStation,downtownWays,linkWays} from './scenic-roads.js';
import {parkingBays} from './kuixing-route.js';
import {kuixingLevel} from './linjiang.js';
import {terrainHeight,inside,geo} from './geography.js';
import {coreHeight,levels,UNIT} from '../data/site-survey.js';
import {addStreet} from './ground.js';
import {archDeck} from './river-route.js';

const clamp=THREE.MathUtils.clamp;
export const railLevel=(key,x)=>key==='chaotianmen'?archDeck(x)-4.9:key==='qiansimen'?coreHeight(27.25)-2.45:23-2.45;
const roadBridge=road=>road.name.includes('朝天门大桥')?'chaotianmen':road.name.includes('千厮门大桥')?'qiansimen':road.name.includes('东水门大桥')?'dongshuimen':null;
// Road construction uses the original vertices. During playback only a flat
// distance table and the interpolated transform of a vehicle are needed.
export function pathSampler(points) {
  const lengths=new Float32Array(points.length);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    lengths[i]=lengths[i-1]+Math.sqrt(dx*dx+dy*dy+dz*dz);
  }
  let flat;
  return {points,length:lengths.at(-1),lengths,
    compact(){
      if(flat)return;
      flat=new Float32Array(points.length*3);
      for(let i=0;i<points.length;i++)flat.set(points[i],i*3);
      points=this.points=null;
    },
    sample(distance,out={p:[0,0,0]}){
      let i=1,hi=lengths.length-1;
      while(i<hi){const mid=(i+hi)>>1;if(lengths[mid]<=distance)i=mid+1;else hi=mid;}
      const t=clamp((distance-lengths[i-1])/(lengths[i]-lengths[i-1]||1),0,1);
      let dx,dy,dz;
      if(flat){
        const k=i*3;
        dx=flat[k]-flat[k-3];dy=flat[k+1]-flat[k-2];dz=flat[k+2]-flat[k-1];
        out.p[0]=flat[k-3]+dx*t;out.p[1]=flat[k-2]+dy*t;out.p[2]=flat[k-1]+dz*t;
      }else{
        const a=points[i-1],b=points[i];
        dx=b[0]-a[0];dy=b[1]-a[1];dz=b[2]-a[2];
        out.p[0]=a[0]+dx*t;out.p[1]=a[1]+dy*t;out.p[2]=a[2]+dz*t;
      }
      out.yaw=Math.atan2(-dz,dx);
      out.pitch=Math.atan2(dy,Math.sqrt(dx*dx+dz*dz));
      return out;
    }
  };
}

function roadPoints(road) {
  const key=roadBridge(road),lower=road.name.includes('下层');
  const start=road.points[0],finish=road.points.at(-1);
  const bridgeY=road.bridge?Math.max(14,terrainHeight(start[0],start[1])+.8,terrainHeight(finish[0],finish[1])+.8):0;
  // These OSM bridge ways are the cantilevered lanes along the quay.
  // Their western end meets Jiabin Road, not the upper cross-river deck.
  const promenade=road.name==='嘉陵江滨江路';
  const border=road.name==='南滨路'||road.name==='北滨二路'||road.name==='朝千路'||road.name==='长江滨江路';
  const h=(x,z)=>{
    if(road.sourcewayId===804790949)return 7.138;
    if(road.sourcewayId===1381166529)return 8.10;
    if(road.sourcewayId===230587100&&z>825&&z<941)return roadAt(x,z,-1,routes.north)?.height??8.5;
    if(road.sourcewayId===831047035)return kuixingLevel-.006;
    if(road.sourcewayId===831047034&&z>=-21.08)return 5.991;
    if(promenade)return coastGrade(x,z);
    if(border){
      const near=roadAt(x,z);
      if(near&&near.distance<6&&!['crossing','arch'].includes(near.r.id))return near.height;
    }
    if(!key&&!road.bridge){
      const p=roadAt(x,z);
      if(p&&p.bore>1&&p.distance<p.r.width*.5+5){
        const grade=terrainHeight(x,z)+.055;
        return Math.max(grade,p.height+3.28-Math.max(0,p.distance-p.r.width*.5-1.85)*.24);
      }
    }
    return key==='chaotianmen'?archDeck(x)-(lower?4.9:0)+.035:key==='qiansimen'?coreHeight(27.25)+.035:key==='dongshuimen'?23.035:
    road.bridge?bridgeY:terrainHeight(x,z)+.055;
  };
  const out=[];
  for(let i=1;i<road.points.length;i++) {
    const a=road.points[i-1],b=road.points[i];
    const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.max(1,Math.ceil(Math.sqrt(dx*dx+dz*dz)/2.3));
    for(let j=i===1?0:1;j<=n;j++){const x=a[0]+dx*j/n,z=a[1]+dz*j/n;out.push([x,h(x,z),z]);}
  }
  // Cap the short dead end before the Raffles foundation. Keep the
  // wall at the surveyed position rather than carving into the podium.
  if(road.sourcewayId===818780576){
    out[0][0]-=1.124;out[0][2]+=.328;out[0][1]=(out[0][1]+out[1][1])*.5;
  }
  // The mapped one-way street stops short of Jiabin Road at its western
  // entrance. Join the final four metres to the kerb, not the viaduct.
  if(road.sourcewayId===831047034)out.unshift([-231.073,5.986,-17.67]);
  if(road.sourcewayId===345984418){
    // This north-bank slip climbs onto the Qiansimen deck. A flat average
    // bridge height would intersect the pedestrian switchback underneath.
    let distance=0;
    const a=terrainHeight(out[0][0],out[0][2])+.055,b=coreHeight(27.25)+.016;
    for(let i=0;i<out.length;i++){
      const p=out[i],q=out[i-1];
      if(i)distance+=Math.hypot(p[0]-q[0],p[2]-q[2]);
      const t=Math.min(1,distance/91);
      p[1]=a+(b-a)*t*(1.3+t*(.4-.7*t));
    }
  }
  fitLane(road.sourcewayId,out);
  // The opposite arms of the Fenglan crossroads are still separate
  // source roads. Match their entrance to the shared painted intersection.
  if([458576575,1104926492,458576587,663955161].includes(road.sourcewayId)){
    for(const p of out){
      const d=Math.hypot(p[0]+237.1,p[2]-1286.8);
      if(d<15)p[1]+=(10.166-p[1])*clamp((15-d)*.1111,0,1);
    }
  }
  if(road.sourcewayId===59146737&&out[0][0]>-100){
    for(const p of out){
      if(p[0]<-12.8||p[0]>12)continue;
      const t=clamp((p[0]+12.8)/21,0,1);
      p[1]+=(6.4-p[1])*t*t*(3-2*t);
    }
  }
  if(road.sourcewayId===51329363){
    for(const p of out){
      if(p[2]< -465||p[2]> -455)continue;
      const a=roadAt(p[0],p[2],-1,routes.longmen);
      const q=routes.longmen.sample(a.at),t=clamp((p[2]+465)/8,0,1);
      p[0]+=(q.x-p[0])*t*t;p[2]+=(q.z-p[2])*t*t;
      p[1]+=(a.height+.011-p[1])*t*t;
    }
  }
  return out;
}
// All ways share the lazy sampler getter and the same property layout.
class Lane{
  constructor(road){
    Object.assign(this,road);
    if(this.name.includes('朝天门大桥下层'))this.lanes=1;
    this.key=roadBridge(road);this.sampler=null;this.activeTraffic=false;
  }
  get path(){return this.sampler??=pathSampler(roadPoints(this));}
}
export const transportRoutes=network.roads.map(road=>new Lane(road));
export const trainRoutes=network.rails.map((rail,index)=>{
  const all=[],visible=[];let length=0;
  for(const segment of rail.segments){
    const p=segment.points.map(([x,z])=>[x,railLevel(rail.bridgeId,x)+.04,z]);
    const part=pathSampler(p);
    if(!segment.tunnel)visible.push([length,length+part.length]);
    length+=part.length;all.push(...(all.length?p.slice(1):p));
  }
  return {...rail,path:pathSampler(all),visible,index};
});
const metro=lineNine(pathSampler);
trainRoutes.push(...metro);
const carsPerTrain=6,units=trainRoutes.length*carsPerTrain;
export const transportStats={roadSegments:network.roads.length,tracks:trainRoutes.length,cars:0,trainCars:units};

// Paired directions now share the playable pavement. Do not reinstate
// isolated parts of the old one-way beds at bends or on bridge tapers.
// The two curved ramps 176330524 and 672167677 keep their own decks.
const paired=new Set([551304474,176330526,672167683,1564776522,672167679,
  176330516,804790944,672167676,818780569,1531447153,533423640,804790939]);
export function replacedByAvenue(road){
  if(road.sourcewayId===533423647)return false;
  if(paired.has(road.sourcewayId))return true;
  if(linkWays.has(road.sourcewayId))return true;
  if(downtownWays.includes(road.sourcewayId)&&road.sourcewayId!==176968727)return true;
  return /黄花园大桥|江北城[西南]大街/.test(road.name)||
    [1156192196,230585712,1378864652,230585729,819801619,1375313540,1375313541].includes(road.sourcewayId);
}
// The terrain fit and the contact checks must use exactly the same
// segments as the rendered street bed, including partial OSM ways.
export function streetSegment(road,a,b,onAvenue=/南滨路|北滨二路|嘉陵江滨江路|长江滨江路|朝千路/.test(road.name)){
  const x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
  if(road.sourcewayId===831047034)return true;
  if((road.sourcewayId===230585730||road.sourcewayId===1278748721)&&x> -172.1&&x< -88)return false;
  if((road.sourcewayId===458576575||road.sourcewayId===1104926492)&&x> -238)return false;
  if((road.sourcewayId===458576587||road.sourcewayId===663955161)&&z<1285.2)return false;
  if(road.sourcewayId===176968727&&z> -291)return false;
  if(onAvenue){
    const at=roadAt(x,z,a[1]);
    if(at&&at.distance<at.r.width*.5+1.36)return false;
  }
  if(road.key&&!road.name.includes('下层')&&roadAt(x,z,a[1])?.distance<4.72)return false;
  if(!road.key&&road.name!=='嘉陵江滨江路'&&x>-170&&x<145&&z>-177&&z< -17.5)return false;
  // Road 51329363 is already contained in the playable Longmen branch
  // north of this Y junction. Keep just the separate uphill approach.
  if(road.sourcewayId===51329363&&z> -456.52)return false;
  return true;
}
export function buildTransport({scene,put,box,mat,beam,panel,TICK,NOINK,district}) {
  const steel=mat('#55616d'),concrete=mat('#3f4651');
  const stone=buildAvenues({put,box,beam,mat,panel,district});
  const sides=laneSides({put,mat,beam,district},stone);
  signals({put,box,beam,mat,panel,TICK});
  const roadBed=strips(),markings=strips(true),street=roadLamps();
  const lamp=mat('#fff4d8',{emissive:'#ffd692',emissiveIntensity:3.7});
  const edgeLight=mat('#b28052',{emissive:'#efab60',emissiveIntensity:.49});
  const cars=[];
  const moveTraffic=commuters(cars),mainCount=cars.length;
  function seed(road){
    if(road.path.length<=18||road.sourcewayId===810049710)return;
    const important=road.sourcewayId===831047034||road.key||road.detail||/嘉滨|滨江|南滨|北滨|朝千|沧白|长江滨江/.test(road.name);
    if(!important&&Number(road.sourcewayId)%5!==0)return;
    if(important&&!road.name.includes('下层')){
      const {p:[x,y,z]}=road.path.sample(road.path.length*.5);
      const on=roadAt(x,z,y);
      if(on&&on.distance<on.r.width*.5+1.86)return;
    }
    // A secondary OSM trace may run over part of a rebuilt surface even
    // though its midpoint is far away. Only one stream owns that asphalt.
    const overlaps=road.path.points.some(([x,y,z],k,a)=>{
      if(!k)return false;
      const p=roadAt(x,z,y);
      if(!p||p.distance>p.r.widthAt(p.at)*.5+road.lanes*.526||Math.abs(y-p.height)>.78)return false;
      const q=p.r.sample(p.at),dx=x-a[k-1][0],dz=z-a[k-1][2];
      return Math.abs(q.fx*dx+q.fz*dz)>.68*Math.hypot(dx,dz);
    });
    if(overlaps)return;
    road.activeTraffic=true;
    const count=road.sourcewayId===831047034?7:road.key?Math.max(1,Math.ceil(road.path.length/80)):road.detail?12:important?Math.min(7,Math.ceil(road.path.length/65)):2;
    const begin=cars.length,cycle=road.path.length+9;
    for(let i=0;i<count;i++){
      const lane=i%road.lanes,direction=road.oneway?1:(lane<Math.ceil(road.lanes/2)?1:-1);
      const lateral=road.name.includes('朝天门大桥下层')?.6:(lane+.5-road.lanes/2)*1.225;
      const speed=(road.key?48:road.kind==='residential'?20:32)/3.6*UNIT;
      cars.push({road,lane,lateral,direction,at:cycle*(i+.35)/count-4.5,speed,
        velocity:speed,wait:0,prev:NaN,prevSpeed:NaN,ahead:undefined,stop:false,
        delayed:false,colour:null,taxi:false,bus:!road.key&&road.sourcewayId!==831047034&&cars.length%19===0&&
          road.kind!=='residential'&&road.path.length>43&&road.lanes>1});
    }
    // Order in each lane is fixed for the entire closed sampler. Retain
    // the leader's index, not a second collection of traffic transforms.
    for(let j=0;j<count;j++){
      const k=j+road.lanes<count?j+road.lanes:j%road.lanes;
      if(k!==j)cars[begin+j].ahead=begin+k;
    }
  }
  function lay(road){
    if(road.detail||road.path.length<.2)return;
    const width=(road.name.includes('朝天门大桥下层')?2:road.lanes)*3.5*UNIT;
    const p=road.path.points;
    const spacing=road.kind==='residential'?15.2:11.25;
    const onAvenue=/南滨路|北滨二路|嘉陵江滨江路|长江滨江路|朝千路/.test(road.name);
    if(!onAvenue)street.add(road,width,spacing);
    sides.road(road,p,width+.18);
    const {lengths}=road.path;
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i];
      if(!streetSegment(road,a,b,onAvenue))continue;
      // Deck illumination and lamp posts use the sampler's arc length.
      // Tyres and lane offsets share the same plan-view distance.
      const start=lengths[i-1],distance=lengths[i],x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
      const dx=b[0]-a[0],dz=b[2]-a[2],horizontal=Math.sqrt(dx*dx+dz*dz);
      addStreet(road,a,b,width+.18,horizontal);
      roadBed.add(a,b,width+.18,0,0,start/spacing,distance/spacing,horizontal);
      if(i%3===0&&road.kind!=='residential')for(let lane=1;lane<road.lanes;lane++)markings.add(a,b,.027,lane*1.225-width/2,.009,0,0,horizontal);
      if(road.sourcewayId===345984418||road.sourcewayId===533423647||road.sourcewayId===464099743){
        const run=horizontal,rise=b[1]-a[1],angle=Math.atan2(b[0]-a[0],b[2]-a[2]);
        box(width+.19,.29,Math.hypot(run,rise)+.016,concrete,x,(a[1]+b[1])*.5-.156,z,angle).rotateX(-Math.atan2(rise,run));
        const p=roadAt(x,z,-1,routes.crossing);
        for(const side of [-1,1]){
          if(road.sourcewayId===345984418){
            if(p&&p.distance<(side<0?4.31:2.97))continue;
          }else if(road.sourcewayId===464099743?(i===1||i===5):p&&p.distance<(side<0?4.31:1.782))continue;
          const d=side*(width*.5+.045);
          const edge=(a,h)=>[a[0]+Math.cos(angle)*d,a[1]+h,a[2]-Math.sin(angle)*d];
          beam(edge(a,.098),edge(b,.098),.164,concrete,.108);
          beam(edge(a,.294),edge(b,.294),.045,steel);
          beam(edge(a,.171),edge(a,.312),.038,steel);
          beam(edge(a,-.109),edge(b,-.109),.038,edgeLight);
        }
      }
      if(road.bridge&&road.name==='嘉陵江滨江路'){
        const length=Math.hypot(b[0]-a[0],b[2]-a[2]),dir=(b[0]-a[0])>=0?1:-1;
        const nx=dir*(a[2]-b[2])/length,nz=dir*(b[0]-a[0])/length;
        const rim=(point,h,off=width*.5+.08)=>[point[0]+nx*off,point[1]+h,point[2]+nz*off];
        box(length+.05,.38,width+.18,concrete,x,(a[1]+b[1])*.5-.195,z,Math.atan2(a[2]-b[2],b[0]-a[0]));
        beam(rim(a,.134),rim(b,.134),.23,concrete,.13);
        beam(rim(a,.32),rim(b,.32),.052,steel);
        beam(rim(a,-.14,width*.5+.14),rim(b,-.14,width*.5+.14),.048,edgeLight);
        if(i%6===1){
          beam(rim(a,.08),rim(a,2.76),.05,steel);
          beam(rim(a,2.76),rim(a,2.88,.56),.069,steel);
          box(.28,.058,.13,lamp,...rim(a,2.84,.59));
        }
      }
      if(road.bridge&&road.sourcewayId!==831047035&&i%10===0&&!road.key){
        const ground=Object.values(geo.lands).some(r=>inside(r,x,z))?terrainHeight(x,z):0;
        const below=roadAt(x,z);
        const y=road.sourcewayId===533423647?(a[1]+b[1])*.5-.254:a[1];
        if(below&&below.distance<below.r.widthAt(below.at)*.5+.52&&
           below.height>ground-.87&&below.height<y+.72){
          // A survey way can be vertically stacked over another street.
          // Move the bearing to the verges, spanning the lower roadway.
          if(y-below.height>2.62&&below.bore<0){
            const r=below.r,s=below.at,half=r.widthAt(s)*.5+1.18;
            const ends=[];
            for(const side of [1,-1]){
              const b=r.sample(s,side*half),other=roadAt(b.x,b.z);
              if(other&&other.distance<other.r.widthAt(other.at)*.5+.452)continue;
              const top=y-.38,foot=Math.min(terrainHeight(b.x,b.z)-.12,below.height-.39);
              const end=[b.x,top,b.z];
              if(top>foot+.67){
                box(.481,top-foot,.481,concrete,b.x,(top+foot)*.5,b.z,b.heading);
                ends.push(end);
              }
            }
            if(ends.length)beam(ends[0],ends[1]||[x,y-.38,z],.62,concrete);
          }
        }else if(y-ground>1)box(.55,y-ground,.55,concrete,x,(y+ground)/2,z);
      }
    }
  }
  // Bake one street at a time. Keep the distance sampler only if it
  // drives a traffic stream. The collision grid stores no source points.
  for(const road of transportRoutes){
    if(replacedByAvenue(road))continue;
    lay(road);seed(road);
    if(road.activeTraffic)road.path.compact();
    else road.sampler=null;
  }
  roadBed.flush(put);markings.flush(put);street.finish(scene);sides.finish();
  gailanxi({box,beam,mat,panel,district},metro,routes.jianggai);
  // Stream track centres into their final matrix array. There is no need
  // to retain a second, object-per-sleeper copy of the whole railway.
  let count=0;
  for(const rail of trainRoutes)if(!rail.stop)for(const [start,end] of rail.visible)
    for(let d=start;d<end;d+=.24)count++;
  const sleeperMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.065,.055,.86),concrete,count);
  const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3(1,1,1),euler=new THREE.Euler();
  const sleeper={p:[0,0,0]};
  let ordinal=0;
  for(const rail of trainRoutes){
    for(const [start,end] of rail.visible){
      // Use source centreline, with one pair of standard-gauge rails per track.
      const sample=[];for(let d=start;d<end;d+=6)sample.push(rail.path.sample(d).p);sample.push(rail.path.sample(end).p);
      for(let i=1;i<sample.length;i++){
        const a=sample[i-1],b=sample[i],L=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=-(b[2]-a[2])/L,nz=(b[0]-a[0])/L;
        const deck=box(L+.015,.16,1.35,concrete,(a[0]+b[0])/2,(a[1]+b[1])/2-.14,(a[2]+b[2])/2,Math.atan2(a[2]-b[2],b[0]-a[0]));
        deck.rotateZ(Math.atan2(b[1]-a[1],L));
        for(const s of [-1,1])beam([a[0]+nx*s*.251,a[1],a[2]+nz*s*.251],[b[0]+nx*s*.251,b[1],b[2]+nz*s*.251],.025,steel);
        beam([a[0],a[1]+1.73,a[2]],[b[0],b[1]+1.73,b[2]],.012,steel);
      }
      if(rail.stop)continue;
      for(let d=start;d<end;d+=.24){
        const {p,yaw}=rail.path.sample(d,sleeper);
        pos.set(p[0],p[1]-.045,p[2]);
        quat.setFromEuler(euler.set(0,yaw,0));
        sleeperMesh.setMatrixAt(ordinal++,matrix.compose(pos,quat,scale));
      }
      for(let d=start+5;d<end-2;d+=12){const {p:[x,y,z],yaw}=rail.path.sample(d),nx=Math.sin(yaw),nz=Math.cos(yaw);
        box(.045,1.79,.045,steel,x+nx*.76,y+.88,z+nz*.76);
        beam([x+nx*.76,y+1.77,z+nz*.76],[x,y+1.77,z],.035,steel);
      }
      // A dark portal makes the tunnel transition legible instead of an exposed train reset.
      for(const d of [start,end]){
        const {p:[x,y,z],yaw}=rail.path.sample(d);
        const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=yaw;scene.add(group);
        const portal=mat('#181e29');
        for(const side of [-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.9,.22),concrete);m.position.set(0,.85,side*.70);group.add(m);}
        const roof=new THREE.Mesh(new THREE.BoxGeometry(1.4,.22,1.62),concrete);roof.position.y=1.84;group.add(roof);
      }
    }
  }
  sleeperMesh.userData.noReflection=true;scene.add(sleeperMesh);

  // One instanced draw per component keeps a populated city usable in the browser.
  const rubber=mat('#0a1018');
  const unitBox=new THREE.BoxGeometry(1,1,1);
  function partGroup(parts){return mergeGeometries(parts.map(([x,y,z,w,h,d])=>unitBox.clone().scale(w,h,d).translate(x,y,z)),false);}
  function component(parts,material,count){const mesh=new THREE.InstancedMesh(partGroup(parts),material,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.userData.noMerge=true;scene.add(mesh);return mesh;}
  for(const park of parkingBays)cars.push({park,speed:0});
  transportStats.cars=cars.length;
  const body=fleet(scene,cars);
  function writeCar(i,m){register(cars[i],i,m,body);}
  const trainBody=component([[0,.80,0,6.65,1.02,.98]],carriageSkin(trainRoutes),units);
  const trainRoof=component([[0,1.335,0,6.59,.084,.987],[-1.6,1.395,0,1.03,.045,.65],[1.6,1.395,0,1.03,.045,.65]],steel,units);
  const trainWheels=component([[-2.1,.20,0,.85,.25,.77],[2.1,.20,0,.85,.25,.77],
    [0,.27,0,4.06,.17,.64],[-3.398,.78,0,.165,.856,.765]],rubber,units);
  trainRoof.instanceMatrix=trainWheels.instanceMatrix=trainBody.instanceMatrix;
  const scratch={p:[0,0,0]},unit=[1,1,1],bus=[2.25,1.48,1.2];
  const zero=new THREE.Matrix4().makeScale(0,0,0);
  function pose(sample,lateral=0,reverse=false,sizes=unit){
    const yaw=sample.yaw+(reverse?Math.PI:0),nx=Math.sin(sample.yaw),nz=Math.cos(sample.yaw);
    pos.set(sample.p[0]+nx*lateral,sample.p[1],sample.p[2]+nz*lateral);
    quat.setFromEuler(euler.set(0,yaw,reverse?-sample.pitch:sample.pitch,'YXZ'));
    matrix.compose(pos,quat,scale.fromArray(sizes));return matrix;
  }
  let previousTime=0,elapsedTraffic=0;
  function renderDriver(i,car,q){
    if(!inTrafficRange(q.x,q.z))return;
    pos.set(q.x,q.y+.028,q.z);
    quat.setFromEuler(euler.set(0,q.heading-Math.PI*.5,q.pitch,'YXZ'));
    writeCar(i,matrix.compose(pos,quat,scale.fromArray(car.bus?bus:unit)));
  }
  function traffic(seconds){
    body.begin();trafficFrame();
    elapsedTraffic=clamp(seconds-previousTime,0,.13);previousTime=seconds;
    moveTraffic(elapsedTraffic,seconds,renderDriver);
  }
  TICK.push((_,elapsed)=>{
    const seconds=(elapsed??_)/1000;
    traffic(seconds);
    for(let i=mainCount;i<cars.length;i++){
      const c=cars[i];if(c.ahead===undefined)continue;
      c.prev=c.at;c.prevSpeed=c.velocity??c.speed;
    }
    for(let i=mainCount;i<cars.length;i++){
      const car=cars[i];
      if(car.park){
        const {x,y,z,yaw}=car.park;
        if(!inTrafficRange(x,z))continue;
        quat.setFromEuler(euler.set(0,yaw,0));
        writeCar(i,matrix.compose(pos.set(x,y,z),quat,scale.setScalar(1)));continue;
      }
      const {road}=car,L=road.path.length,cycle=L+9;
      let d=car.at,limit=car.speed;
      if(car.ahead!==undefined){
        const lead=cars[car.ahead];
        const gap=(lead.prev-car.prev+cycle)%cycle;
        const clear=gap-2.04-Number(!!lead.bus)-Number(!!car.bus);
        limit=Math.max(0,Math.min(limit,clear*1.52,lead.prevSpeed+.918*(clear-.762)));
      }
      if(d>=0&&d<=L){
        if(car.direction<0)d=L-d;
        const sample=road.path.sample(d,scratch);
        const visible=inTrafficRange(sample.p[0],sample.p[2]);
        let cap=car.wait>0?0:limit;
        if(visible){
          const {elements:e}=pose(sample,car.lateral,car.direction<0,car.bus?bus:unit);
          const k=Math.sqrt(e[0]*e[0]+e[2]*e[2]);
          cap=speedLimit(pos.x,pos.y,pos.z,e[0]/k,e[2]/k,car,limit);
        }
        car.velocity=Math.min(cap,(car.velocity??car.speed)+1.75*elapsedTraffic);
        car.stop=cap<car.speed-.73;
        if(visible)writeCar(i,matrix);
      }else car.velocity=limit;
      car.at=(car.at+4.5+elapsedTraffic*car.velocity)%cycle-4.5;
      if(car.wait>0)car.wait-=elapsedTraffic;
    }
    body.flush();finishFrame();
    for(let r=0;r<trainRoutes.length;r++){
      const route=trainRoutes[r];
      const speed=(route.bridgeId==='chaotianmen'?56:48)/3.6*UNIT,L=route.path.length;
      const [entry,exit]=route.visible[0];
      const initial=entry+(exit-entry)*(r%2?.58:.62);
      const trainSeconds=seconds;
      const headDistance=route.stop?throughStation(route,r,seconds):(trainSeconds*speed+initial+45)%(L+170)-45;
      for(let j=0;j<6;j++){
        const i=r*6+j,d=headDistance-j*6.902;
        let transform=zero;
        for(let k=0;k<route.visible.length;k++){
          const section=route.visible[k];
          if(d>=section[0]&&d<=section[1]){transform=pose(route.path.sample(d,scratch));break;}
        }
        trainBody.setMatrixAt(i,transform);
      }
    }
    trainBody.instanceMatrix.needsUpdate=true;
  });
  return {cars,carBody:body,trainBody,update:TICK.at(-1)};
}
