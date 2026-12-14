// Check actual triangles and the packed running lanes, including the
// bridge-over-tunnel-over-footway crossing near Mianhua Street.
import assert from 'node:assert/strict';
import {passage,riverGates} from '../src/chaotian-plan.js';
import {galleryPiers} from '../src/chaotian-gates.js';
import {routes} from '../src/scenic-roads.js';
import {contactMesh} from '../src/contact-mesh.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {inflate} from '../src/relief-codec.js';
import {packet} from '../data/surface.js';
import {nearestWalk} from '../src/geography.js';
import {transportRoutes,riverPaths} from '../src/transport.js';
import {riverRaces,courseSpot,nearbyCourse} from '../src/lower-ride.js';

const soil=contactMesh();
for(const _ of decodeTerrain(inflate(packet),soil.keep)){}
const gates=riverGates();
assert.equal(gates.length,4);
let above=Infinity,below=Infinity,cover=Infinity,feet=0,maxGrade=0,samples=0;
const delta=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
const way=id=>transportRoutes.find(r=>r.sourcewayId===id).path.points;
for(const [i,path] of riverPaths().entries()){
 const r=passage(i),first=way(r.before.at(-1)).at(-1),last=way(r.after[0])[0];
 assert(r.l>195&&r.l<198);
 assert(delta(r.frame(0).at(0),i?last:first)<.001);
 assert(delta(r.frame(r.l).at(0),i?first:last)<.001);
 for(const list of [r.before,r.after])for(let j=1;j<list.length;j++)
   assert(delta(way(list[j-1]).at(-1),way(list[j])[0])<.003);
 for(const f of gates.filter(f=>f.index===i)){
   for(const u of [-1.501,0,1.501]){
     const p=f.at(u,.216),q=r.frame(f.north?r.l:0).at(f.dir*u,.216);
     assert(delta(p,q)<1e-6);
   }
 }
 for(let j=1;j<path.points.length;j++){
   const [x,y,z]=path.points[j],[a,b,c]=path.points[j-1],run=Math.hypot(x-a,z-c);
   assert(run>.1&&run<4.1,'Gap '+[i,j,run]);
   maxGrade=Math.max(maxGrade,Math.abs(y-b)/run);
 }
 const job=riverRaces[i];
 assert.equal(nearbyCourse(courseSpot(job.id)),job);
 assert(job.s>0&&job.stops.at(-1)<path.length);
 for(let k=0;k<job.stops.length;k++){
   const d=job.stops[k];
   assert(d>(job.stops[k-1]??job.s));
 }
 // Sample the deck before and after releasing its source coordinates.
 const expected=path.points;
 path.compact();assert.equal(path.points,null);
 for(let k=0;k<expected.length;k++)
   assert(delta(path.sample(path.lengths[k]).p,expected[k])<.00005);
 for(const [d,u] of galleryPiers[i]){
   const f=r.frame(r.l-d);
   for(const v of [-.4,0,.4])for(const l of [-.38,.38]){
     const [x,y,z]=f.at(u+v,-.76,l),p=nearestWalk(x,z,true);
     assert(!p||p.distance>1.83);
     assert(soil.height(x,z)<y&&soil.height(x,z)>0);
   }
   feet++;
 }
 for(let d=4;d<=r.l;d+=.15){
   const f=r.frame(d);
   for(const u of [-1.43,0,1.43]){
     const [x,y,z]=f.at(u);
     if(d<r.l-31)cover=Math.min(cover,soil.height(x,z)-y);
     else{
       const minzu=routes.minzu,q=minzu.sample(minzu.nearest(x,z));
       if(Math.hypot(x-q.x,z-q.z)<minzu.width*.6)
         above=Math.min(above,q.y-.453-y-2.366);
       const p=nearestWalk(x,z,true);
       if(p&&p.distance<1.631&&y>p.height)
         below=Math.min(below,y-.426-p.height);
     }
     samples++;
   }
 }
}
assert(Number.isFinite(above+below+cover)&&above>1.1&&below>2.18&&cover>2.5);
assert(maxGrade<.131&&feet===4);
console.log('Chaotianmen tunnel',{samples,feet,cover,above,below,maxGrade});
