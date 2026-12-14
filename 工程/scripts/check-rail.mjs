// Exercise the geometry used by the renderer. Check contact against the
// actual 28-sided rolling surface rather than just the axle's origin.
import assert from 'node:assert/strict';
import * as T from 'three';
import {trainRoutes,transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {railSupports} from '../src/guideway.js';
import {railAt,platformPoint,aprons,shaftT,stationGrid,stationPier,stationOffset,coping,stationFloor} from '../src/metro-plan.js';
import {routes} from '../src/scenic-roads.js';
import {contactMesh} from '../src/contact-mesh.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {inflate} from '../src/relief-codec.js';
import {packet} from '../data/surface.js';
import {halfGauge,railHead,contactLine,trackStations} from '../src/rail-bed.js';
import {rollingStock,trainHead,bogieBase,axleSpacing,wheelRadius,carLength} from '../src/rolling-stock.js';
import {UNIT} from '../data/site-survey.js';

const soil=contactMesh();
for(const _ of decodeTerrain(inflate(packet),soil.keep)){}
for(const [a,b,h] of aprons)for(let i=0;i<=40;i++)for(let j=0;j<=32;j++){
 const [x,,z]=platformPoint(a+(b-a)*i/40,shaftT+1.775*(j/32-.5));
 const gap=h-soil.height(x,z);
 assert(gap>.014&&gap<.39,`Lift plinth ${x} ${z} ${gap}`);
}
assert.equal(trainRoutes.length,8);
const metro=trainRoutes.slice(-2);
const kit=rollingStock(new T.Scene(),trainRoutes),matrix=new T.Matrix4();
const points=kit.gear[0][1].geometry.attributes.position;
const unique=new Map();
for(let i=0;i<points.count;i++){
 const x=points.getX(i),y=points.getY(i);
 if(Math.abs(Math.hypot(x,y)-wheelRadius)<1e-6)unique.set(Math.round(x*1e5)+','+Math.round(y*1e5),[x,y]);
}
const rim=[...unique.values()];
assert.equal(rim.length,28);
const sample={p:[0,0,0]},e=matrix.elements;
let peak=0,radial=0,wheels=0,pans=0,overhead=0,earthTests=0,clear=Infinity,doors=0;
for(const route of trainRoutes){
 const {path}=route;
 const bars=trackStations(route);
 for(let j=1;j<bars.length;j++)assert.equal(bars[j-1][1],bars[j][0]);
 for(let d=9.08;d<path.length-9.08;d+=.129){
   const {p:[x,y,z],yaw}=path.sample(d,sample);
   for(const u of [-.52,0,.52]){
     clear=Math.min(clear,y-(soil.height(x+Math.sin(yaw)*u,z+Math.cos(yaw)*u)??0));
     earthTests++;
   }
 }
 if(!route.stop)continue;
 const side=route===metro[0]?-1:1;
 for(let i=0;i<6;i++)for(const q of [-2.25,-.75,.75,2.25]){
   const {p:[x,y,z]}=path.sample(route.stop-i*carLength+q,sample);
   const gap=side*(coping(side)-stationOffset(x,z))-.5175;
   assert(Math.abs(stationOffset(x,z)-railAt(side))<.0003);
   assert(gap>.024&&gap<.027&&Math.abs(y+.422-stationFloor)<.0002);
   doors++;
 }
}
for(let tick=0;tick<1136;tick++){
 const seconds=tick/8;
 kit.update(seconds);
 for(const [i,route]of trainRoutes.entries()){
   const {path}=route;
   const s=trainHead(route,i,seconds);
   if(route.stop&&kit.doors[i]>.01)assert(Math.abs(s-route.stop)<.012);
   const [,axles]=kit.gear[i];
   for(let j=0;j<6;j++){
     const centre=s-carLength*j;
     if(centre<0||centre>path.length)continue;
     if(j===1||j===4){
       kit.pickup.getMatrixAt(i*2+Number(j===4),matrix);
       const {p}=path.sample(centre,sample);
       const err=Math.hypot(e[12]-p[0],e[13]+(contactLine-1.336)-p[1]-contactLine,e[14]-p[2]);
       overhead=Math.max(overhead,err);pans++;
     }
     for(let k=0;k<2;k++)for(let l=0;l<2;l++){
       const d=centre+(k-.5)*bogieBase+(l-.5)*axleSpacing;
       if(d<0||d>path.length)continue;
       const {p,yaw,pitch}=path.sample(d,sample),c=Math.cos(yaw),sn=Math.sin(yaw),slope=Math.tan(pitch);
       axles.getMatrixAt(j*4+k*2+l,matrix);
       // Find the lowest actual point in the local rail-normal direction.
       const a=e[1]-(e[0]*c-e[2]*sn)*slope,b=e[5]-(e[4]*c-e[6]*sn)*slope;
       let y=Infinity;
       for(const [x,h]of rim)y=Math.min(y,a*x+b*h);
       for(const f of [-halfGauge,halfGauge]){
         const dx=e[12]-p[0]+f*e[8],dz=e[14]-p[2]+f*e[10];
         const gap=y+e[13]-p[1]+f*e[9]-railHead-(dx*c-dz*sn)*slope;
         peak=Math.max(peak,Math.abs(gap));
         radial=Math.max(radial,Math.abs(dx*sn+dz*c-f));wheels++;
       }
     }
   }
 }
}
const mm=v=>+(v*1000/UNIT).toFixed(3);
console.log('Rails',{wheels,rimGapMM:mm(peak),lateralMM:mm(radial),pans,wireMM:mm(overhead),
  doors,earthTests,earthClearanceM:+(clear/UNIT).toFixed(3)});
assert(wheels>=236000&&mm(peak)<3&&mm(radial)<.5&&pans>9000&&mm(overhead)<.36);
assert(clear>.29&&doors===48);

// No supporting legs in active lanes, including the two curved connectors.
// Measure to the nearest edge, allowing the full diagonal of the plinth.
const spans=[];
for(const r of transportRoutes){
 if(r.detail||replacedByAvenue(r))continue;
 const points=r.path.points;
 for(let i=1;i<points.length;i++){
   const [x,,z]=points[i-1],[u,,v]=points[i];
   if(Math.min(x,u)>-108||Math.max(x,u)<-426||Math.max(z,v)<1085||Math.min(z,v)>1466)continue;
   if(streetSegment(r,points[i-1],points[i]))spans.push({x,z,dx:u-x,dz:v-z,r:r.lanes*.6125+.09});
 }
}
let feet=0,narrowest=Infinity;
function column(x,z,angle,top,w,d){
 let margin=Infinity;
 for(const road of Object.values(routes)){
   const s=road.nearest(x,z),q=road.sample(s);
   margin=Math.min(margin,Math.hypot(q.x-x,q.z-z)-road.widthAt(s)*.5);
 }
 for(const b of spans){
   const dx=x-b.x,dz=z-b.z,s=Math.min(1,Math.max(0,(dx*b.dx+dz*b.dz)/(b.dx**2+b.dz**2||1)));
   margin=Math.min(margin,Math.hypot(dx-b.dx*s,dz-b.dz*s)-b.r);
 }
 const clearance=margin-Math.hypot(w,d)*.66;
 narrowest=Math.min(narrowest,clearance);feet++;
 assert(soil.height(x,z)<top-.23&&clearance>.49,'Rail support '+x+','+z);
}
const ignore=()=>{};
railSupports({civil:{column,section:ignore,bearing:ignore},mat:ignore,beam:ignore,box:ignore},metro);
for(const side of [-1,1])for(let i=0;i<6;i++){
 const [x,,z]=platformPoint(stationPier(side),stationGrid(i));
 column(x,z,0,12.985,.62,.79);
}
console.log('Line 9 supports',{feet,marginM:+(narrowest/UNIT).toFixed(3)});
assert(feet===40&&spans.length>400);

// The front face of the retaining wall clears both the pavement and
// the earth, including at the changes of width and height.
import {portalWing,railwayGates} from '../src/rail-approach.js';
{
 const g=railwayGates[0],road=routes.jianggai;
 let width=Infinity,ground=Infinity;
 for(const [a,b,u] of portalWing){
   for(let i=0;i<=100;i++){
     const d=a+(b-a)*i/100,[x,z]=g.at(u+.063,d);
     const s=road.nearest(x,z),p=road.sample(s);
     width=Math.min(width,Math.hypot(x-p.x,z-p.z)-road.widthAt(s)*.5-.813);
     ground=Math.min(ground,p.y-soil.height(...g.at(u-.021,d)));
   }
 }
 console.log('Portal wing',{width,ground});
 assert(width>.08&&ground>.093);
}

// The stacked road and metro span an impounded reach. Test the final
// packed terrain, not the unquantised source of the floodplain.
import {pool} from '../data/gailan-basin.js';
import {bank,submerged,waterGeometry} from '../src/gailan-shore.js';
import {creekSegments} from '../src/park-grid.js';
{
 const g=waterGeometry(),p=g.attributes.position;
 let wet=0,dry=0,border=Infinity,samples=0,peak=0;
 function below(x,z){
   const y=soil.height(x,z);
   assert(Number.isFinite(y));
   return y-pool;
 }
 for(let j=4;j<8;j++){
   const a=p.getX(j),b=p.getZ(j),c=p.getX(j===7?4:j+1),d=p.getZ(j===7?4:j+1);
   assert.equal(p.getY(j),pool);
   const n=Math.ceil(Math.hypot(c-a,d-b)/.06);
   for(let i=0;i<=n;i++)border=Math.min(border,below(a+(c-a)*i/n,b+(d-b)*i/n));
 }
 assert(border>.092,'Raised water visible outside valley '+border);
 for(let x=-416.88;x< -180;x+=.33)for(let z=1168.11;z<1261;z+=.31){
   const h=below(x,z),d=bank(x,z);
   if(d<-.533){
     assert(h<0&&submerged(x,z,pool+h),'Dry riverbed '+[x,z,h]);wet++;
   }else if(d>.34){
     assert(h>.009&&!submerged(x,z,pool+h),'Flooded bank '+[x,z,h]);dry++;
   }
 }
 assert(wet>22000&&dry>170000);
 for(const s of creekSegments){
   const steps=Math.ceil(s.d/.082);
   for(let j=0;j<=steps;j++){
     const t=j/steps,x=s.x+s.dx*t,z=s.z+s.dz*t;
     const y=soil.height(x,z);
     peak=Math.max(peak,Math.abs(y-s.y-s.dy*t));samples++;
     assert(y>pool+.36,'Flooded path '+s.way);
   }
 }
 assert(peak<.082,'Path grade '+peak);
 console.log('Gailanxi wetland',{wet,dry,border,samples,peak});
}
