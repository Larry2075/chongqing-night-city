import {strict as assert} from 'node:assert';
import {contactMesh} from '../src/contact-mesh.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {inflate} from '../src/relief-codec.js';
import {packet} from '../data/surface.js';
import {gateFrames} from '../src/ring-plan.js';
import {EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';
import {ringMesh} from '../src/ring-mesh.js';
import {ringLane} from '../src/ring-traffic.js';
import {insideRing,ringWall,fitUnderground,network,onRing} from '../src/ring-contact.js';
import {ringSpot,ringRace,exitTarget,exitPath} from '../src/ring-trip.js';
import {retaining,overRing,shortToe} from '../src/retaining.js';
import {transportRoutes} from '../src/transport.js';
const ground=contactMesh();
for(const tile of decodeTerrain(inflate(packet),ground.keep)){}
const mesh=ringMesh();
const {ways,indices,xyz,fans}=mesh;
fitUnderground(mesh);
const gates=gateFrames(ways);
const height=(x,z)=>ground.height(x,z);
const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
const at=i=>[xyz[i*3]/128-104,xyz[i*3+1]/1024+16,xyz[i*3+2]/128-242];
let triangles=0,contacts=0,tilt=0,minArea=100,minCover=100,minClearance=100;

const sides=new Map();
function pin(p,q){
 const a=p.join(','),b=q.join(','),id=a<b?a+'/'+b:b+'/'+a;
 sides.set(id,(sides.get(id)||0)+1);
}
for(let j=0;j<indices.length;j+=3){
 const i=indices[j],k=indices[j+1],l=indices[j+2];
 if((i|k|l)&2)continue;
 const a=at(i),b=at(k),c=at(l);
 pin(a,b);pin(b,c);pin(c,a);
 const det=area(a,b,c);
 assert(det<0,"Reversed or collapsed tunnel face "+j);
 const dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/det;
 const dz=((c[1]-a[1])*(b[0]-a[0])-(b[1]-a[1])*(c[0]-a[0]))/det;
 const gradient=Math.hypot(dx/EAST_SCALE,dz/NORTH_SCALE);
 assert(gradient<.08,"Underground grade "+gradient+" at "+a);
 tilt=Math.max(tilt,gradient);minArea=Math.min(-det,minArea);triangles++;
 // Wheel and edge sampling on final, rounded coordinates.
 for(let u=0;u<=5;u++)for(let v=0;v<=5-u;v++){
   const [x,y,z]=a.map((t,k)=>(t*(5-u-v)+u*b[k]+v*c[k])/5);
   const actual=insideRing(x,z,y);
   assert(actual!=null&&Math.abs(actual-y)<.0012,'Wheel contact at '+[x,y,z]);
   const d=height(x,z)-y;
   if(d<2.19&&!gates.some(q=>Math.hypot(x-q.x,z-q.z)<2.132)){
     minCover=Math.min(d,minCover);
     assert(d>1.776,"Insufficient soil above tunnel at "+[x,y,z,d]);
   }
   contacts++;
 }
}
assert(fans.size===11&&contacts>46000&&minArea>.09);
assert(Number.isFinite(minCover));
console.log('Underground contact',{triangles,contacts,tilt,minArea,minCover});
const routes=Object.values(ways);
let wallSegments=0;
for(const way of routes){
  const {rows}=way;
  for(let j=1;j<rows.length;j++){
    for(const [edge,b] of [['a',1],['b',2]])if(rows[j-1].walls&b)wallSegments++;
  }
}
// Unpaired edges are exactly the walls, five daylight gates and the
// two highway sills (nine spans and two jambs each).
assert([...sides.values()].every(n=>n===1||n===2));
assert.equal([...sides.values()].filter(n=>n===1).length,wallSegments+5+2*(9+2));

// Decode the actual 16-bit abutment records. Check the full footprint
// of the shortened flared toes against both the TIN and the bore roof.
const walls=retaining(()=>({userData:{}}));
for(const r of transportRoutes){
  const p=r.path.points;
  for(let i=1;i<p.length;i++)if(overRing(r.sourcewayId,i))walls.add(r,i,r.lanes*1.225+.18);
}
let spans=0,probes=0,embed=100;
walls.finish(tiles=>{
 for(const {rows,cx,cz,shallow} of tiles.values()){
   assert(shallow);
   for(let k=0;k<rows.length;k+=10){
     spans++;
     for(let u=0;u<=48;u++)for(let v=0;v<=16;v++){
       const t=u/48,off=(v/8-1)*(1+.036*shortToe/2.16)/2048;
       const read=j=>rows[k+j]*(1-t)+rows[k+j+5]*t;
       const x=cx+read(0)/128+off*read(3),z=cz+read(2)/128+off*read(4);
       const base=64+read(1)/384-.006-shortToe;
       embed=Math.min(embed,height(x,z)-base);
       const y=insideRing(x,z,base-1.625,1.31);
       if(y==null)continue;
       probes++;minClearance=Math.min(minClearance,base-y-1.625);
     }
   }
 }
});
assert(spans===12&&probes>2000&&embed>.26&&minClearance>.21);
console.log('Tunnels below retaining walls',{spans,probes,embed,minClearance});
let navs=0;
for(const key of Object.keys(network)){
 const r=network[key],st=r.length/2,p=onRing(key,st),goal=exitTarget(p),nav=exitPath(p,goal);
 assert(nav.distance>0&&nav.points.length>5&&['hongOut','tai','dong'].includes(goal.exit));
 for(const q of nav.points.slice(1)){
   assert(insideRing(q.x,q.z,q.y)!=null&&!ringWall(q.x,q.z,q.y+.3,.16),'Exit guide '+key);
   navs++;
 }
}
// The closed stream uses the actual sloping cross sections around
// both hairpins. Check front and back as well as the drive axle.
const lane=ringLane();
let probesNPC=0,worst=0,previous;
for(let i=0;i<lane.length;i+=.035){
 const q=lane.sample(i),{p:[x,y,z],yaw}=q;
 if(previous)assert(Math.hypot(...q.p.map((v,j)=>v-previous[j]))<.068);
 for(const d of [-.567,0,.567]){
   const X=x+d*Math.cos(yaw),Z=z-d*Math.sin(yaw),h=insideRing(X,Z,y);
   assert(h!=null&&!ringWall(X,Z,h+.177,.375),'Traffic envelope at '+i);
   worst=Math.max(worst,Math.abs(h-y-d*Math.tan(q.pitch)));
   probesNPC++;
 }
 previous=q.p;
}
assert(worst<.012);
assert.deepEqual(lane.sample(0),lane.sample(lane.length));
let trail=0;previous=null;
for(let s=4;s<=ringRace.stops.at(-1);s+=.053){
 const p=ringSpot(s);
 if(previous)assert(Math.hypot(p.x-previous.x,p.z-previous.z)<.169);
 assert(insideRing(p.x,p.z,p.y)!=null&&!ringWall(p.x,p.z,p.y+.28,.37),'Racing line '+s);
 previous=p;trail++;
}
console.log('Ring navigation',{probesNPC,worst,navs,trail});
