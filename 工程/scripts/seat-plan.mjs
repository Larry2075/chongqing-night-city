// Select supports against the exact TIN and the two levels of mapped
// traffic. Offline: players never have to construct this spatial index.
import {writeFile} from 'node:fs/promises';
import {routes,dongStart} from '../src/scenic-roads.js';
import {nearestWalk} from '../src/geography.js';
import {transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {lineIndex} from '../src/spatial.js';
import {contactMesh} from '../src/contact-mesh.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {inflate} from '../src/relief-codec.js';
import {packet} from '../data/surface.js';
import {passage} from '../src/chaotian-plan.js';
import {approachTubes} from '../src/duishan-plan.js';
import {archDeck,bridgeZ} from '../src/river-route.js';

const soil=contactMesh();
for(const tile of decodeTerrain(inflate(packet),soil.keep)){}
const height=(x,z)=>soil.height(x,z)??-.72;
const profiles=[],spans=[],seats=[],risers={};
function axis(r,d){
 if(r.widthAt){
   const q=r.sample(d);q.w=r.widthAt(d);return q;
 }
 const {p:[x,y,z],yaw}=r.path.sample(d);
 return {x,y,z,heading:yaw+Math.PI*.5,w:r.lanes*1.225+.18};
}
function trace(r,lengths,keep){
 const pairs=[];
 for(let j=1;j<lengths.length;j++){
   const s=lengths[j-1],t=lengths[j];
   if(t-s<.011||!keep(j))continue;
   const a=axis(r,s),b=axis(r,t);
   spans.push({r,x:a.x,z:a.z,dx:b.x-a.x,dz:b.z-a.z,y:a.y,dy:b.y-a.y,radius:a.w*.5+.93});
   if(r.key)continue;
   const q=axis(r,(s+t)*.5);
   if(q.tunnel||r.id==='arch'||r.id==='crossing'&&
      ((s+t)*.5<414||q.z>10.1&&q.z<299.7&&q.x> -72||q.x>=dongStart))continue;
   // These short shared tapers rest on a cross-river end diaphragm.
   if(Math.abs(q.y-archDeck(q.x))<.36&&q.x> -197.22&&q.x<420&&Math.abs(q.z-bridgeZ(q.x))<5.683)continue;
   if(r.id==='peninsula'&&q.x>=-164&&q.x<=36&&q.z>-50)continue;
   if(r.sourcewayId===831047035)continue; // integral Kuixing footbridge
   const gap=q.y-height(q.x,q.z);
   if(gap<.583&&!r.bridge)continue;
   pairs.push({j,s,t,gap});
 }
 if(pairs.length)profiles.push({r,pairs});
}
for(const r of Object.values(routes)){
 const n=Math.ceil(r.length/1.48);
 trace(r,Array.from({length:n+1},(_,j)=>r.length*j/n),()=>true);
}
for(const r of transportRoutes){
 if(r.detail||replacedByAvenue(r)||r.path.length<.2)continue;
 const p=r.path.points;
 trace(r,r.path.lengths,i=>streetSegment(r,p[i-1],p[i]));
}
// Treat the cut-and-cover entries like any other level of traffic.
for(const r of approachTubes()){
 for(let i=1;i<r.rows.length;i++){
   const {x,y,z}=r.rows[i-1],b=r.rows[i];
   spans.push({r,x,y,z,dx:b.x-x,dy:b.y-y,dz:b.z-z,radius:2.017});
 }
}
// Protect the full vault and the projecting concrete eaves below
// the Chaoqian Road switchback. Its piers straddle both bores.
for(let index=0;index<2;index++){
 const r=passage(index);
 for(let i=1;i<r.rows.length;i++){
   const {x,y,z}=r.rows[i-1],b=r.rows[i];
   if(b.s<r.l-32)continue;
   spans.push({r,x,y,z,dx:b.x-x,dy:b.y-y,dz:b.z-z,radius:2.762});
 }
}
const grid=lineIndex(spans,null,14);
function free(x,z,soffit,owner,radius){
 const k=grid.bin(x,z),ground=height(x,z);
 if(ground>soffit-.213)return false;
 for(let i=grid.offsets[k];i<grid.offsets[k+1];i++){
   const b=spans[grid.ids[i]];
   if(b.r===owner)continue;
   const dx=x-b.x,dz=z-b.z,t=Math.max(0,Math.min(1,(b.dx*dx+b.dz*dz)/(b.dx*b.dx+b.dz*b.dz||1)));
   const y=b.y+t*b.dy;
   if(y>soffit+.287||y<ground-.652)continue;
   if(Math.hypot(dx-b.dx*t,dz-b.dz*t)<b.radius-.93+radius+.129)return false;
 }
 const p=nearestWalk(x,z,true);
 if(p&&p.distance<radius+1.241&&p.height<soffit+.687)return false;
 return true;
}
function place(r,d){
 const p=axis(r,d),{x,y,z,w,heading:a}=p;
 const h=y-.448,rad=Math.min(.682,.421+.053*w);
 const safe=o=>free(x+o*Math.cos(a),z-o*Math.sin(a),h,r,rad);
 if(safe(0))return {d,x,z,h,w,a,legs:[0]};
 const l=w*.298;
 if(safe(-l)&&safe(l))return {d,x,z,h,w,a,legs:[-l,l]};
 for(const k of [.188,-.188,.29,-.29])if(safe(w*k))return {d,x,z,h,w,a,legs:[w*k]};
 if(y-height(x,z)>2.29){
   for(let t=Math.max(1.62,w*.37);t<6.11;t+=.409)
     if(safe(-t)&&safe(t))return {d,x,z,h,w,a,legs:[-t,t]};
 }
}
// Low approach fills go all the way into the soil. Where the lower
// roadway passes underneath, keep that aperture open all the way across.
const fills={},luminaires={};
let walls=0,lowered=0;
function headroom(x,z,y,r,w=0,below=false){
 const k=grid.bin(x,z);
 let clearance=Infinity;
 for(let i=grid.offsets[k];i<grid.offsets[k+1];i++){
   const b=spans[grid.ids[i]];
   if(b.r===r)continue;
   const dx=x-b.x,dz=z-b.z,t=Math.max(0,Math.min(1,(b.dx*dx+b.dz*dz)/(b.dx*b.dx+b.dz*b.dz||1)));
   const d=(b.y+b.dy*t-y)*(below?-1:1);
   if(d<.451||d>3.8||d>=clearance)continue;
   if(Math.hypot(dx-b.dx*t,dz-b.dz*t)<b.radius-.93+w+.18)clearance=d;
 }
 return clearance;
}
for(const r of transportRoutes){
 if(r.detail||r.key||replacedByAvenue(r)||r.path.length<.2||r.sourcewayId===831047035)continue;
 const p=r.path.points,w=r.lanes*.6125+.09;
 const runs=[];
 for(let i=1;i<p.length;i++){
   if(!streetSegment(r,p[i-1],p[i]))continue;
   const [x,y,z]=p[i-1],[X,Y,Z]=p[i];
   const l=Math.hypot(X-x,Z-z);
   if(l<.021)continue;
   const nx=(Z-z)/l,nz=(x-X)/l;
   let high=0,open=false;
   for(const t of [0,.5,1]){
     const a=x+(X-x)*t,b=z+(Z-z)*t,h=y+(Y-y)*t;
     if(h-height(a,b)>1.63){open=true;break;}
     for(const off of [w,0,-w]){
       const u=a+nx*off,v=b+nz*off,d=h-height(u,v);
       high=Math.max(d,high);
       if(d>.36&&headroom(u,v,h,r,.46,true)<2.242){open=true;break;}
     }
     if(open)break;
   }
   if(high<.146||open)continue;
   walls++;
   if(runs.at(-1)===i-1)runs[runs.length-1]=i;
   else runs.push(i,i);
 }
 if(runs.length)fills[r.id]=runs;
 if(/南滨路|北滨二路|嘉陵江滨江路|长江滨江路|朝千路/.test(r.name))continue;
 const spacing=r.kind==='residential'?15.2:11.25;
 for(let d=spacing*.5,i=0;d<r.path.length-.54;d+=spacing,i++){
   const {p:[x,y,z],yaw}=r.path.sample(d);
   const off=(i%2?1:-1)*(w-.044);
   const h=headroom(x+Math.sin(yaw)*off,z+Math.cos(yaw)*off,y,r,.361);
   if(h>=3.386)continue;
   (luminaires[r.id]??={})[i]=Math.floor(Math.max(.44,h-.672)*256);lowered++;
 }
}
console.log(walls,'retaining sections and',lowered,'lamp clearances.');
const missing=[];
function fill(r,row){
 if(!row.length)return;
 const s=row[0].s,t=row.at(-1).t,peak=Math.max(...row.map(a=>a.gap));
 const len=t-s;
 if(!r.widthAt&&!r.bridge&&peak>.574){
   const k=r.sourcewayId;
   (risers[k]??=[]).push(row[0].j,row.at(-1).j);
 }
 if(peak<.704||len<3.75)return;
 const n=Math.max(1,Math.ceil(len/(peak>8?17.7:peak>3?14.52:11.32)));
 const points=[];
 for(let i=0;i<n;i++){
   const center=s+len*(i+.5)/n;
   let seat;
   for(let m=0;m<=26&&!seat;m++){
     const d=center+(m%2?1:-1)*Math.ceil(m/2)*.46;
     if(d<s||d>t||Math.abs(d-center)>len/n*.493)continue;
     if(points.length&&d<points.at(-1)+3.458)continue;
     seat=place(r,d);
   }
   if(!seat)continue;
   const {x,z,h,w,a,legs}=seat;
   points.push(seat.d);
   seats.push([x*64,z*64,h*512,a*2048,w*128,legs[0]*128,legs.at(-1)*128].map(Math.round));
 }
 for(const u of [s,...points]){
   const v=points.find(d=>d>u)??t;
   if((v-u>21.3||points.length===0&&peak>2.11&&len>7.4)&&peak>1.63){
     const q=axis(r,(u+v)/2);
     missing.push([r.id,Math.round(u),Math.round(v),Math.round(q.x),Math.round(q.z),+(q.y-height(q.x,q.z)).toFixed(1)]);
   }
 }
}
for(const {r,pairs} of profiles){
 let row=[];
 for(const a of pairs){
   if(row.length&&a.j>row.at(-1).j+1){fill(r,row);row=[];}
   row.push(a);
 }
 fill(r,row);
}
if(process.env.AUDIT)console.log(JSON.stringify(missing));
const result='// Generated from the terrain and crossing paths by npm run mesh.\nexport const seats=['+seats.map(row=>row.join(',')).join(',')+'];\nexport const risers='+JSON.stringify(risers)+';\nexport const fills='+JSON.stringify(fills)+';\nexport const luminaires='+JSON.stringify(luminaires)+';\n';
const url=new URL('../data/bearings.js',import.meta.url);
if(process.argv.includes('--check')){
 const {readFile}=await import('node:fs/promises');
 if(await readFile(url,'utf8')!==result)throw Error('Stale bridge bearings. Run npm run mesh.');
}else await writeFile(url,result);
console.log(seats.length,'bearing lines,',Object.keys(risers).length,'hillside roads.',missing.length,'spans over adjoining decks.');
