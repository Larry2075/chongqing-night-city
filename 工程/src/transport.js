import {bankLanding,slipPath} from './shore-cut.js';
import {approachRails} from './chaotian-gates.js';
import {throughHill} from './chaotian-pass.js';
import {riverApproach,arteries,passage} from './chaotian-plan.js';
import {ringLane} from './ring-traffic.js';
import {approach,outside} from './ring-plan.js';
import {flyovers} from './flyovers.js';
import {decks} from './structure-data.js';
import {weiguo} from './danzishi.js';
import {duishan,qiantai,uphillLink} from './duishan.js';
import {lowerLinks} from './duishan-plan.js';
import {gailanxi,lineNine} from './gailanxi.js';
import {laneSides} from './lane-sides.js';
import {fitLane} from './hill-lanes.js';
import {signals} from './signals.js';
import {fleet} from './motors.js';
import {inTrafficRange,register,trafficFrame,finishFrame,speedLimit} from './traffic-rules.js';
import {roadLamps} from './road-lamps.js';
import {crossingTrack,railPortals} from './rail-crossings.js';
import {trackBeds} from './rail-bed.js';
import {rollingStock} from './rolling-stock.js';
import {strips} from './pavement.js';
import * as THREE from 'three';
import {transportNetwork as network} from '../data/transport-network.js';
import {buildAvenues} from './scenic-decks.js';
import {commuters} from './streams.js';
import {coastGrade,roadAt,routes,northStation,downtownWays,linkWays} from './scenic-roads.js';
import {theatreBays} from './theatre-lot.js';
import {parkingBays} from './kuixing-route.js';
import {kuixingLevel} from './linjiang.js';
import {terrainHeight} from './geography.js';
import {coreHeight,levels,UNIT} from '../data/site-survey.js';
import {addStreet} from './ground.js';
import {lerp,rise} from './bank.js';
import {archDeck} from './river-route.js';

const clamp=THREE.MathUtils.clamp;
export {railLevel} from './rail-crossings.js';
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

// The elevation probes are consumed immediately. Their results never
// enter a point array or traffic sampler, only the numeric ordinate does.
const roadProbe={};
function roadPoints(road) {
  if(road.apron){
    // OSM 458576565 is part of the paired avenue. Its outer lane
    // diverges before way 919616010 starts. Ease out to the shared node
    // with the measured heading of Wuhong Road, below the third level.
    const r=routes.jianggai,[x,z]=road.points[0],s=r.nearest(x,z),p=r.sample(s);
    const w=(x-p.x)*p.fz-(z-p.z)*p.fx;
    return Array.from({length:15},(_,i)=>{
      const t=i/14,q=r.sample(s-23*(1-t),.211+(w-.211)*t**3);
      return [i===14?x:q.x,q.y+.011,i===14?z:q.z];
    });
  }
  const key=roadBridge(road),lower=road.name.includes('下层');
  // These OSM bridge ways are the cantilevered lanes along the quay.
  // Their western end meets Jiabin Road, not the upper cross-river deck.
  const promenade=road.name==='嘉陵江滨江路';
  const border=road.name==='南滨路'||road.name==='北滨二路'||road.name==='朝千路'||road.name==='长江滨江路';
  const h=(x,z)=>{
    if(road.sourcewayId===804790949)return 7.138;
    if(road.sourcewayId===1381166529)return 8.10;
    if(road.sourcewayId===230587100&&z>825&&z<941)return roadAt(x,z,-1,routes.north,roadProbe)?.height??8.5;
    if(road.sourcewayId===831047035)return kuixingLevel-.006;
    if(road.sourcewayId===831047034&&z>=-21.08)return 5.991;
    if(promenade)return coastGrade(x,z);
    if(border){
      const near=roadAt(x,z,-1,null,roadProbe);
      if(near&&near.distance<6&&!['crossing','arch'].includes(near.r.id))return near.height;
    }
    if(!key&&!road.bridge){
      const p=roadAt(x,z,-1,null,roadProbe);
      if(p&&p.bore>1&&p.distance<p.r.width*.5+5){
        const grade=terrainHeight(x,z)+.055;
        return Math.max(grade,p.height+3.28-Math.max(0,p.distance-p.r.width*.5-1.85)*.24);
      }
    }
    return key==='chaotianmen'?archDeck(x)-(lower?4.9:0)+.035:key==='qiansimen'?coreHeight(27.25)+.035:key==='dongshuimen'?23.035:
    terrainHeight(x,z)+.055;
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
  if(road.sourcewayId===672167680){
    // The map groups the ascending slip with the edge lane of Jiabin
    // Road. Separate the two lane centres after the actual merge point
    // so a driver can pass below the climb alongside Kuixing Square.
    for(const v of out){
      const n=roadAt(v[0],v[2],-1,routes.peninsula,roadProbe);
      if(!n||n.distance>5.57)continue;
      const t=clamp((466-n.at)/27,0,1);
      const w=1.03+4.54*t*t*(3-2*t);
      if(w<=n.distance)continue;
      const q=n.r.sample(n.at,w);
      v[0]=q.x;v[2]=q.z;v[1]=terrainHeight(q.x,q.z)+.055;
    }
  }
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
  // The paired main road and the Danzishi exit meet the same expansion
  // joint. Over the merge, the secondary strip tucks below the primary
  // paving instead of building a ramp on top of the outside lane.
  if(road.sourcewayId===137433740||road.sourcewayId===137433738){
    for(const v of out){
      const x=v[0];
      if(x>457)break;
      if(road.sourcewayId===137433738)
        v[1]=lerp(archDeck(x)+.048,v[1],rise(420,446,x));
      else{
        const r=routes.tenglong,a=r.sample(r.nearest(x,v[2]));
        v[1]=lerp(a.y+.009,v[1],rise(441,457,x));
      }
    }
  }
  if(road.sourcewayId===59146744){
    // The uphill lane is parallel to the descending carriageway.
    // Allow for both kerbs, keeping the original end intersections.
    const r=routes.central;
    for(const p of out){
      const s=r.nearest(p[0],p[2]),q=r.sample(s,-r.widthAt(s)*.5-2.316);
      const t=clamp(Math.min((s-141.8)/7,(275-s)/8),0,1);
      const k=t*t*(3-2*t);
      p[0]+=(q.x-p[0])*k;p[2]+=(q.z-p[2])*k;p[1]+=(q.y+.013-p[1])*k;
    }
  }
  // Short junction transitions from recorded way ends to the
  // centre of a rebuilt avenue. Avoid a bare gap across the footway.
  if(road.sourcewayId===589450457||road.sourcewayId===1413835645||road.sourcewayId===59146744){
    const r=road.sourcewayId===59146744?routes.cangbai:routes.central;
    const [x,y,z]=out[0],q=r.sample(r.nearest(x,z));
    out.unshift([q.x,q.y+.012,q.z]);
  }
  const grade=decks[road.bridge?road.sourcewayId:road.id];
  if(grade){
    if(grade.length!==out.length)throw Error('Rebuild flyover '+road.sourcewayId);
    for(let j=0;j<out.length;j++)out[j][1]=grade[j]/512;
  }
  fitLane(road.sourcewayId,out);
  if(road.sourcewayId===230585722||road.sourcewayId===464522015){
    // Jinshamen Road goes under both the road and the metro. Matching
    // the two carriageways over the saddle also removes a half-unit lip
    // at the median. Keep the measured junctions outside the approach.
    for(const p of out){
      const u=-(p[0]+64.424)*.92774+(p[2]-291.253)*(-.37322);
      const t=rise(3,u<0?38:40,Math.abs(u));
      p[1]=lerp(13.928,p[1],t);
    }
  }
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
      const a=roadAt(p[0],p[2],-1,routes.longmen,roadProbe);
      const q=routes.longmen.sample(a.at),t=clamp((p[2]+465)/8,0,1);
      p[0]+=(q.x-p[0])*t*t;p[2]+=(q.z-p[2])*t*t;
      p[1]+=(a.height+.011-p[1])*t*t;
    }
  }
  approach(road.sourcewayId,out);
  riverApproach(road.sourcewayId,out);
  bankLanding(road.sourcewayId,out,routes.peninsula);
  // The two old viaduct traces fold into a single paired avenue. Meet
  // the actual running lanes, rather than continuing under its walkway.
  if(road.sourcewayId===176330524||road.sourcewayId===672167677){
    const r=routes.peninsula,inbound=road.sourcewayId===672167677;
    for(const p of out){
      if(p[0]>112.95)continue;
      const s=r.nearest(p[0],p[2]);
      const k=inbound?Math.max(0,(s-790.02)/5.48):Math.max(0,(s-789)/9.94);
      if(k<1.01){
        const v=inbound?1.281+1.32*k*k:-1.28+2.413*k*k;
        const q=r.sample(s,v);
        p[0]=q.x;p[2]=q.z;
      }
      p[1]=lerp(r.sample(s).y+.011,p[1],rise(104,113,p[0]));
    }
  }
  return out;
}
// All ways share the lazy sampler getter and the same property layout.
class Lane{
  constructor(road){
    Object.assign(this,road);
    if([458576568,458576613,458576577].includes(this.sourcewayId))this.name='江溉大道匝道';
    if(this.name.includes('朝天门大桥下层'))this.lanes=1;
    this.key=roadBridge(road);this.sampler=null;this.activeTraffic=false;
  }
  get path(){return this.sampler??=pathSampler(roadPoints(this));}
}
export const transportRoutes=network.roads.map(road=>new Lane(road));
// OSM 815777216 is the two-lane continuation between the mapped ends
// of 1499990188 and 804790932, beneath the public roof of Guotai Plaza.
// Keep the supplemental trace separate from the original street survey.
transportRoutes.push(new Lane({id:'osm-815777216-0',sourcewayId:815777216,
  name:'五四路 · 国泰广场下穿段',kind:'tertiary',lanes:2,oneway:true,layer:0,
  bridge:false,estimated:false,points:[[-91.025,-108.318],[-72.32,-122.219]]}));
// OSM way 1413835644 is the one-way service lane linking the upper
// bend to the head of Kuaizi Street. Keep supplemental ways separate.
transportRoutes.push(new Lane({id:'osm-1413835644-0',sourcewayId:1413835644,
  name:'筷子街 · 支路',kind:'service',lanes:1,oneway:true,layer:0,
  bridge:false,estimated:false,points:[[98.892,-126.127],[102.218,-124.157],
    [106.855,-122.825],[112.674,-122.207],[118.615,-122.595]]}));
transportRoutes.push(new Lane({id:'osm-458576565-1',sourcewayId:458576565,apron:true,
  name:'五红路',kind:'trunk_link',lanes:2,oneway:true,layer:0,bridge:false,
  estimated:true,points:[network.roads.find(r=>r.sourcewayId===919616010).points[0]]}));
export const lowerDeck=[];
export function prepareLower(){
  if(lowerDeck.length===0)lowerDeck.push(...lowerLinks(transportRoutes).map(pathSampler));
  return lowerDeck;
}
// Build a continuous lane through both portals before the source ways
// are released. Navigation, timed runs and ordinary traffic share it.
const riverLanes=[];
export function riverPaths(){
  if(!riverLanes.length)for(const [i,road] of arteries.entries()){
    const pts=[];
    const add=p=>{
      const q=pts.at(-1);
      if(!q||Math.hypot(q[0]-p[0],q[2]-p[2])>.018)pts.push(p);
    };
    const street=id=>transportRoutes.find(r=>r.sourcewayId===id).path.points.forEach(add);
    road.before.forEach(street);
    const rows=passage(i).rows;
    if(road.sign<0)rows.reverse();
    for(const p of rows)add(p.at(0));
    road.after.forEach(street);
    riverLanes.push(pathSampler(pts));
  }
  return riverLanes;
}
export const trainRoutes=network.rails.map((rail,index)=>crossingTrack(rail,index,pathSampler));
const metro=lineNine(pathSampler);
trainRoutes.push(...metro);
const carsPerTrain=6,units=trainRoutes.length*carsPerTrain;
export const transportStats={roadSegments:transportRoutes.length,tracks:trainRoutes.length,cars:0,trainCars:units};

// Paired directions now share the playable pavement. Do not reinstate
// isolated parts of the old one-way beds at bends or on bridge tapers.
// The two curved ramps 176330524 and 672167677 keep their own decks.
const paired=new Set([1537557906,831047015,672167681,551304474,176330526,672167683,1564776522,672167679,
  176330516,804790944,672167676,818780569,1531447153,533423640,804790939]);
export function replacedByAvenue(road){
  if(road.apron||road.sourcewayId===533423647)return false;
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
  if(road.sourcewayId===754858721)return z> -231.4&&z< -135.8;
  if(road.sourcewayId===176330532)return z> -211.61;
  if(road.sourcewayId===407993740||road.sourcewayId===818780575)return false;
  if(road.sourcewayId===407993742)return z> -227.73;
  if(road.sourcewayId===176330524)return x>105.78;
  if(road.sourcewayId===672167677)return x>98.16;
  if((road.sourcewayId===230585730||road.sourcewayId===1278748721)&&x> -172.1&&x< -88)return false;
  if((road.sourcewayId===458576575||road.sourcewayId===1104926492)&&x> -238)return false;
  if((road.sourcewayId===458576587||road.sourcewayId===663955161)&&z<1285.2)return false;
  if(road.sourcewayId===176968727&&z> -291)return false;
  if(onAvenue){
    const at=roadAt(x,z,a[1],null,roadProbe);
    if(at&&at.distance<at.r.width*.5+1.36)return false;
  }
  if(road.key&&!road.name.includes('下层')&&roadAt(x,z,a[1],null,roadProbe)?.distance<4.72)return false;
  // Road 51329363 is already contained in the playable Longmen branch
  // north of this Y junction. Keep just the separate uphill approach.
  if(road.sourcewayId===51329363&&z> -456.52)return false;
  return true;
}
export function buildTransport({civil,scene,put,box,mat,beam,panel,TICK,NOINK,district}) {
  const steel=mat('#55616d'),concrete=mat('#3f4651');
  const slabs=flyovers({civil,put});
  const stone=buildAvenues({civil,slabs,put,box,beam,mat,panel,district});
  const sides=laneSides({put,mat,beam,district},stone);
  signals({put,box,beam,mat,panel,TICK});
  const roadBed=strips(),markings=strips(true),street=roadLamps();
  const lamp=mat('#fff4d8',{emissive:'#ffd692',emissiveIntensity:3.7});
  const edgeLight=mat('#b28052',{emissive:'#efab60',emissiveIntensity:.49});
  const cars=[];
  const through=[810851427,1177468135,1177468136,919616006,919616007,919616010,1177468130,919616012];
  prepareLower();riverPaths();
  const approaches=arteries.flatMap(r=>r.before.concat(r.after));
  const moveTraffic=commuters(cars,slipPath(transportRoutes,pathSampler)),mainCount=cars.length;
  function seed(road){
    if(road.sourcewayId===754858721||approaches.includes(road.sourcewayId)||outside[road.sourcewayId]||road.apron||road.path.length<=18||road.sourcewayId===810049710)return;
    const important=road.sourcewayId===831047034||road.key||road.detail||/嘉滨|滨江|南滨|北滨|朝千|沧白|长江滨江/.test(road.name);
    if(!important&&Number(road.sourcewayId)%5!==0)return;
    if(!road.through&&through.includes(road.sourcewayId))return;
    if(!road.artery&&!road.circular&&important&&!road.name.includes('下层')){
      const {p:[x,y,z]}=road.path.sample(road.path.length*.5);
      const on=roadAt(x,z,y,null,roadProbe);
      if(on&&on.distance<on.r.width*.5+1.86)return;
    }
    // A secondary OSM trace may run over part of a rebuilt surface even
    // though its midpoint is far away. Only one stream owns that asphalt.
    const overlaps=!road.artery&&!road.circular&&!road.through&&road.path.points.some(([x,y,z],k,a)=>{
      if(!k)return false;
      const p=roadAt(x,z,y,null,roadProbe);
      if(!p||p.distance>p.r.widthAt(p.at)*.5+road.lanes*.526||Math.abs(y-p.height)>.78)return false;
      const q=p.r.sample(p.at),dx=x-a[k-1][0],dz=z-a[k-1][2];
      return Math.abs(q.fx*dx+q.fz*dz)>.68*Math.hypot(dx,dz);
    });
    if(overlaps)return;
    road.activeTraffic=true;
    const count=road.sourcewayId===831047034?7:road.key?Math.max(1,Math.ceil(road.path.length/80)):road.detail?12:important?Math.min(7,Math.ceil(road.path.length/65)):2;
    const begin=cars.length,cycle=road.path.length+(road.circular?0:9);
    for(let i=0;i<count;i++){
      const lane=i%road.lanes,direction=road.oneway?1:(lane<Math.ceil(road.lanes/2)?1:-1);
      const lateral=road.name.includes('朝天门大桥下层')?.6:(lane+.5-road.lanes/2)*1.225;
      const speed=(road.circular?36:road.key?48:road.kind==='residential'?20:32)/3.6*UNIT;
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
    const ramp=[176330524,672167677,407993744,407993746,754858721].includes(road.sourcewayId);
    if(ramp)approachRails({beam,mat,box,district,panel,civil},road);
    const spacing=road.kind==='residential'?15.2:11.25;
    const onAvenue=/南滨路|北滨二路|嘉陵江滨江路|长江滨江路|朝千路/.test(road.name);
    if(!onAvenue&&!road.apron&&!outside[road.sourcewayId])street.add(road,width,spacing);
    if(!outside[road.sourcewayId])sides.road(road,p,width+.18);
    const {lengths}=road.path;
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i];
      if(!streetSegment(road,a,b,onAvenue))continue;
      // Deck illumination and lamp posts use the sampler's arc length.
      // Tyres and lane offsets share the same plan-view distance.
      const start=lengths[i-1],distance=lengths[i],x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
      const dx=b[0]-a[0],dz=b[2]-a[2],horizontal=Math.sqrt(dx*dx+dz*dz);
      addStreet(road,a,b,width+.18,horizontal);
      slabs.street(road,i,width+.18);
      roadBed.add(a,b,width+.18,0,0,start/spacing,distance/spacing,horizontal);
      if(i%3===0&&road.kind!=='residential')for(let lane=1;lane<road.lanes;lane++)markings.add(a,b,.027,lane*1.225-width/2,.009,0,0,horizontal);
      if(road.sourcewayId===345984418||road.sourcewayId===533423647||road.sourcewayId===464099743){
        const run=horizontal,rise=b[1]-a[1],angle=Math.atan2(b[0]-a[0],b[2]-a[2]);
        box(width+.19,.29,Math.hypot(run,rise)+.016,concrete,x,(a[1]+b[1])*.5-.156,z,angle).rotateX(-Math.atan2(rise,run));
        const p=roadAt(x,z,-1,routes.crossing);
        for(const side of [-1,1]){
          if(side>0&&road.sourcewayId!==345984418)continue;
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
      if(!ramp&&road.bridge&&road.name==='嘉陵江滨江路'){
        const length=Math.hypot(b[0]-a[0],b[2]-a[2]),dir=(b[0]-a[0])>=0?1:-1;
        const nx=dir*(a[2]-b[2])/length,nz=dir*(b[0]-a[0])/length;
        const rim=(point,h,off=width*.5+.08)=>[point[0]+nx*off,point[1]+h,point[2]+nz*off];
        beam(rim(a,.134),rim(b,.134),.23,concrete,.13);
        beam(rim(a,.32),rim(b,.32),.052,steel);
        beam(rim(a,-.14,width*.5+.14),rim(b,-.14,width*.5+.14),.048,edgeLight);
        if(i%6===1){
          beam(rim(a,.08),rim(a,2.76),.05,steel);
          beam(rim(a,2.76),rim(a,2.88,.56),.069,steel);
          box(.28,.058,.13,lamp,...rim(a,2.84,.59));
        }
      }
    }
  }
  for(const [index,path] of lowerDeck.entries()){
    const road={path,name:'朝天门大桥下层',oneway:true,key:'chaotianmen',lanes:1,through:index+1};
    seed(road);
    path.compact();
  }
  // Bake one street at a time. Keep the distance sampler only if it
  // drives a traffic stream. The collision grid stores no source points.
  for(const road of transportRoutes){
    if(replacedByAvenue(road))continue;
    lay(road);seed(road);
    if(road.sourcewayId===497715801)weiguo(road,{beam,mat,box,district});
    if(road.sourcewayId===458576613)uphillLink(road,{beam,mat,district,box});
    if(road.sourcewayId===1177468135||road.sourcewayId===1177468136)qiantai(road,{beam,box,mat,district,panel,civil});
    if(road.activeTraffic)road.path.compact();
    else road.sampler=null;
  }
  for(const [i,path] of riverPaths().entries()){
    seed({name:'朝天门隧道 · '+arteries[i].to,artery:true,path,oneway:true,key:'passage',lanes:2});
    path.compact();
  }
  throughHill({put,civil,beam,box,mat,district,panel});
  slabs.finish();roadBed.flush(put);markings.flush(put);street.finish(scene);sides.finish();
  gailanxi({box,beam,mat,panel,district,put,civil},metro);
  duishan({box,beam,mat,panel,district,put,civil});
  railPortals({box,beam,mat,district});
  trackBeds({scene,box,beam,mat},trainRoutes);
  const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3(1,1,1),euler=new THREE.Euler();

  // Reuse the city fleet. The ring has no despawn gap, so a vehicle
  // wrapping to the first station continues across the very same joint.
  seed({name:'解放碑地下环道',key:'basement',lanes:1,oneway:true,circular:true,path:ringLane()});
  for(const park of parkingBays.concat(theatreBays))cars.push({park,speed:0});
  transportStats.cars=cars.length;
  const body=fleet(scene,cars);
  function writeCar(i,m){register(cars[i],i,m,body);}
  const railway=rollingStock(scene,trainRoutes);
  const scratch={p:[0,0,0]},unit=[1,1,1],bus=[2.25,1.48,1.2];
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
      const {road}=car,L=road.path.length,hold=road.circular?0:4.5,cycle=L+2*hold;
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
          let lateral=car.lateral;
          if(road.through){
            const [x,,z]=sample.p;
            // The right-hand verge continues through the split.
            // Use distance from Qiantai, not X: both hairpins double
            // back and would otherwise change lane halfway around.
            const q=road.through===2?d:L-d;
            const fork=clamp((q-119)*.068,0,1);
            const bridge=clamp((q-136)*.046,0,1);
            const bore=clamp((-x-177)/19,0,1);
            lateral=-.585+.307*fork-.198*bridge+.241*bore;
            if(q<174)cap=Math.min(cap,3.037+.0159*Math.max(0,87-q,q-142));
          }
          const {elements:e}=pose(sample,lateral,car.direction<0,car.bus?bus:unit);
          const k=Math.sqrt(e[0]*e[0]+e[2]*e[2]);
          cap=speedLimit(pos.x,pos.y,pos.z,e[0]/k,e[2]/k,car,cap);
        }
        car.velocity=Math.min(cap,(car.velocity??car.speed)+1.75*elapsedTraffic);
        car.stop=cap<car.speed-.73;
        if(visible)writeCar(i,matrix);
      }else car.velocity=limit;
      car.at=(car.at+hold+elapsedTraffic*car.velocity)%cycle-hold;
      if(car.wait>0)car.wait-=elapsedTraffic;
    }
    body.flush();finishFrame();
    railway.update(seconds);
  });
  return {cars,carBody:body,trainBody:railway.hull,update:TICK.at(-1)};
}
