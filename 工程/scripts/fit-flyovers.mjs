// Offline grade reconstruction. At a shared OSM node the ramps really meet.
// At a geometric crossing the ways have independent heights. Fit the former
// together, respect the latter's layer, and roll the change out along the ramps.
import {writeFile} from 'node:fs/promises';
import {landRamp} from '../src/ramp-layout.js';
import {approaches} from './approach-grades.mjs';
import {decks} from '../data/flyovers.js';
import {coreHeight} from '../data/site-survey.js';
import {transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {routes,roadAt} from '../src/scenic-roads.js';
import {terrainHeight} from '../src/geography.js';
import {graded} from '../src/hill-lanes.js';
import {archDeck} from '../src/river-route.js';
import {lineIndex} from '../src/spatial.js';

// Never let the previous solution become an input to a new solution.
for(const id in decks)delete decks[id];
const fixed=new Set([345984418,831047035,804790949,1381166529,230587100]);
const edges=[],nodes=new Map(),profiles=new Map(),roads=[],spans=[];
const key=([x,,z])=>Math.round(x*100)*1e6+Math.round(z*100);
function node(p){
 const k=key(p);
 if(!nodes.has(k))nodes.set(k,{x:p[0],z:p[2],h:p[1],ground:p[1],ways:[],links:[],limit:Infinity});
 return nodes.get(k);
}
for(const r of transportRoutes){
 if(r.detail||replacedByAvenue(r)||r.path.length<.2)continue;
 const p=r.path.points;
 if(!p.some((q,i)=>i&&streetSegment(r,p[i-1],q)))continue;
 const variable=r.bridge&&!r.key&&r.name!=='嘉陵江滨江路'&&!fixed.has(r.sourcewayId)&&!graded(r.sourcewayId);
 const profile=p.map(node);
 roads.push({r,p,profile,variable});
 if(!variable)continue;
 profiles.set(r.sourcewayId,profile);
 for(let i=0;i<p.length;i++){
   const a=profile[i];
   a.ways.push(r);
   if(!i||i===p.length-1)a.tip=true;
   if(!i)continue;
   const b=profile[i-1],length=Math.hypot(a.x-b.x,a.z-b.z);
   if(length<.001)continue;
   const slope=r.lanes>1?.127:.163;
   const edge={a,b,length,limit:slope*length};
   edges.push(edge);a.links.push({b,length});b.links.push({b:a,length});
 }
}
// Exact matches to lower traffic decks take precedence over approximate DEM heights.
for(const {r,p,profile,variable} of roads){
 for(let i=1;i<p.length;i++){
   if(!streetSegment(r,p[i-1],p[i]))continue;
   const a=profile[i-1],b=profile[i];
   if(!variable){
     if(a.ways.length)a.pin=p[i-1][1];
     if(b.ways.length)b.pin=p[i][1];
   }
   const dx=b.x-a.x,dz=b.z-a.z;
   if(dx||dz)spans.push({r,x:a.x,z:a.z,dx,dz,a,b,variable});
 }
}
const live=[...nodes.values()].filter(n=>n.ways.length);
// Short links to the lower carriageways, as opposed to their overlying
// cross-river decks. The off-map continuation of the Yangtze span stays up.
for(const a of live){
 const {x,z}=a,ground=terrainHeight(x,z)+.055;
 a.ground=ground;
 const way=id=>a.ways.some(r=>r.sourcewayId===id);
 if(way(672167680)&&x> -235){
   const t=Math.max(0,Math.min(1,(-x-227)/8));
   a.pin=roadAt(x,z,-1,routes.peninsula).height+.008+t*t*.195;
 }
 // Node 4545592196 is shared by OSM 137432994 and 458576568,
 // both on layer 2. The slip separates from the TOP deck.
 if(way(458576568))a.pin=archDeck(x)+.064;
 if(way(1537557907))a.pin=archDeck(x)+.048;
 // A duplicate centreline continues along the surface avenue after each
 // fork. Carry the mapped exit onto the pavement, not the soil below it.
 if(way(43546534)){
   const road=roadAt(x,z,-1,routes.beiqu);
   if(road)a.pin=road.height+.012;
 }
 if(way(176330532)&&z< -197||way(176330529)&&z< -219){
   const road=roadAt(x,z,-1,routes.peninsula);
   if(road)a.pin=road.height+.012;
 }
 if(a.tip&&a.pin==null){
   const l=roadAt(x,z);
   if(way(345984424)&&z<202)a.pin=coreHeight(27.25)+.016;
   else if((way(49182292)||way(49182296))&&z< -519)a.pin=14;
   else if(way(804790947)&&z<84)a.pin=7.165;
   else if(l&&l.bore<0&&l.distance<l.r.widthAt(l.at)*.5+.58)a.pin=l.height+.012;
   else if(a.ways.length===1)a.pin=ground;
 }
 a.goal=a.pin??ground+Math.max(...a.ways.map(r=>.64+Math.min(3,r.layer)*.945));
 a.min=ground-.013;
 a.h=a.goal;
}
// Detect actual interchanges, as distinct from a pair of tightly parallel
// carriageways. A vehicle envelope and a girder must fit under the upper deck.
const grid=lineIndex(spans,2.8,17),ties=[];
for(const p of spans){
 if(!p.variable)continue;
 const k=grid.bin(p.x,p.z);
 for(let j=grid.offsets[k];j<grid.offsets[k+1];j++){
   const q=spans[grid.ids[j]];
   if(q.r===p.r||q.variable&&q.r.sourcewayId>p.r.sourcewayId)continue;
   const det=p.dx*q.dz-q.dx*p.dz;
   if(Math.abs(det)<1e-5)continue;
   const u=q.x-p.x,v=q.z-p.z,s=(u*q.dz-v*q.dx)/det,t=(u*p.dz-v*p.dx)/det;
   if(s<0||s>1||t<0||t>1||p.a===q.a||p.a===q.b||p.b===q.a||p.b===q.b)continue;
   const higher=!q.variable||p.r.layer>q.r.layer||p.r.layer===q.r.layer&&p.r.lanes>=q.r.lanes;
   if(!q.variable&&q.r.bridge&&(q.r.key||q.r.layer>p.r.layer))continue;
   const top=higher?p:q,low=higher?q:p;
   ties.push({top,low});
 }
}
for(const a of live){
 const p=roadAt(a.x,a.z);
 if(!p||p.bore>=0||p.distance>p.r.widthAt(p.at)*.5+.312)continue;
 if(p.height>=a.ground+1.08||a.pin!=null||a.ways.some(r=>r.name===p.r.name))continue;
 // Main deck may be the destination. Exclude a near-parallel merge.
 const q=p.r.sample(p.at),b=a.links[0]?.b;
 if(!b||Math.abs((b.x-a.x)*q.fz-(b.z-a.z)*q.fx)<.34*Math.hypot(b.x-a.x,b.z-a.z))continue;
 a.min=Math.max(a.min,p.height+2.19);
}
// Limit the envelope at each station from *both* landings. In successive
// passes the Laplacian rounds peaks and the grade constraints spread ramps.
for(const a of live){
 a.floor=a.min;
 if(a.pin!=null)a.limit=a.floor=a.pin;
}
for(let i=0;i<live.length;i++){
 let changed=false;
 for(const {a,b,limit} of edges){
   if(a.limit>b.limit+limit){a.limit=b.limit+limit;changed=true;}
   if(b.limit>a.limit+limit){b.limit=a.limit+limit;changed=true;}
   if(a.floor<b.floor-limit){a.floor=b.floor-limit;changed=true;}
   if(b.floor<a.floor-limit){b.floor=a.floor-limit;changed=true;}
 }
 if(!changed)break;
}
// A shallow convex chord over the valley, rather than following the
// individual pixels on the hillside underneath the flyover.
for(const profile of profiles.values()){
 let i=0;
 for(let j=1;j<profile.length;j++){
   if(j+1<profile.length&&profile[j].links.length===2&&profile[j].pin==null)continue;
   let l=0;
   const ds=[0];
   for(let k=i+1;k<=j;k++){
     l+=Math.hypot(profile[k].x-profile[k-1].x,profile[k].z-profile[k-1].z);
     ds.push(l);
   }
   for(let k=i+1;k<j;k++){
     const t=ds[k-i]/l,a=profile[k],chord=profile[i].goal*(1-t)+profile[j].goal*t;
     const arch=Math.min(1.56+.32*a.ways[0].layer,l*.048)*4*t*(1-t);
     a.goal=Math.max(chord+arch*.46,a.ground+arch);
   }
   i=j;
 }
}
for(let pass=0;pass<180;pass++){
 for(const a of live){
   if(a.pin!=null||!a.links.length)continue;
   let h=0,n=0;
   for(const {b,length} of a.links){h+=b.h/length;n+=1/length;}
   a.h=Math.max(a.floor,(h+.032*a.goal)/(n+.032));
 }
 for(const {top,low} of ties){
   const min=Math.max(low.a.h,low.b.h)+2.23;
   top.a.h=Math.max(top.a.h,min);top.b.h=Math.max(top.b.h,min);
 }
 for(const {a,b,limit} of edges){
   a.h=Math.min(a.h,a.limit);b.h=Math.min(b.h,b.limit);
   a.h=Math.max(a.h,b.h-limit);b.h=Math.max(b.h,a.h-limit);
 }
 for(const a of live)a.h=a.pin??Math.min(a.limit,a.h);
}
// Propagate clearance through both directions of each curved slip.
for(let pass=0;pass<128;pass++){
 let changed=false;
 for(const {a,b,limit} of edges){
   if(b.h<a.h-limit-1e-6&&b.h<b.limit){b.h=Math.min(b.limit,a.h-limit);changed=true;}
   if(a.h<b.h-limit-1e-6&&a.h<a.limit){a.h=Math.min(a.limit,b.h-limit);changed=true;}
 }
 if(!changed)break;
}
// Soften the first derivative at changes of grade without moving junctions.
for(let j=0;j<4;j++){
 for(const a of live){
   a.next=a.h;
   if(a.pin!=null||a.links.length!==2)continue;
   const [u,v]=a.links;
   const h=(u.b.h*v.length+v.b.h*u.length)/(u.length+v.length);
   a.next=Math.min(a.limit,Math.max(a.floor,a.h+.54*(h-a.h)));
 }
 for(const a of live)a.h=a.next;
}
const out={};
for(const [id,profile] of profiles){
 out[id]=profile.map(a=>Math.round(512*a.h));
 if(out[id].some(n=>!Number.isFinite(n)))throw Error('Invalid grade '+id);
}
approaches(roads,ties,out);
for(const {r,p} of roads){
 const id=r.sourcewayId;
 // Wuhong Road is the westbound continuation of the upper arch
 // carriageway. The bare ground beneath the railway portal is ∼11 m
 // lower. Keep the source endpoints, blend onto the shared slab grade.
 if(id===137406458){
   const key=r.id,fit=out[key],axis=routes.wujiang;
   out[key]=p.map(([x,y,z],j)=>{
     const w=Math.max(0,Math.min(1,(x+244)/17));
     const h=fit?fit[j]/512:y;
     const lane=axis.sample(axis.nearest(x,z)).y+.013;
     return Math.round(512*(h+(lane-h)*w*w*(3-2*w)));
   });
 }
 if(id===458576613){
   const prior=out[r.id];
   out[r.id]=p.map(([x,y],j)=>{
     const t=Math.max(0,Math.min(1,(-x-197.523)/47.627));
     const aim=archDeck(-197.523)+.064;
     const e=aim+(31.28-aim)*t*t*(3-2*t);
     const blend=Math.max(0,Math.min(1,(t-.82)/.18));
     return Math.round(512*(e+((prior?prior[j]/512:y)-e)*blend));
   });
 }
 // The two bends of Qiantai Road terminate on opposite sides of the
 // railway. A ground-only DEM sees the earth beneath the lower deck.
 if([810851427,1177468135,1177468136].includes(id)){
   const fork=22.56;
   const d=[0];
   for(let i=1;i<p.length;i++)d.push(d.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]));
   const len=d.at(-1),prior=out[r.id];
   if(id===810851427){
     // Preserve the riverbank tie-in, roll the climb out along the
     // straight and flatten it a little through the bifurcation.
     out[r.id]=p.map((a,i)=>{
       const left=len-d[i],h=prior?prior[i]/512:a[1];
       const grade=fork-.132*left+.174*(1-Math.exp(-left/3.625));
       const f=Math.min(.25,Math.max(0,(grade-h+.45)/1.8));
       return Math.round(512*(Math.max(h,grade)+f*Math.max(0,.45-Math.abs(grade-h))));
     });
   }else{
     const inbound=id===1177468135;
     const end=archDeck((inbound?p.at(-1):p[0])[0])-4.865;
     out[r.id]=p.map((a,i)=>{
       const t=inbound?d[i]/len:1-d[i]/len;
       // Ease at the bridge joint without shifting either endpoint.
       const f=t+t*t*(1-t)*(inbound?.576:.733);
       return Math.round(512*(fork+(end-fork)*f));
     });
   }
 }
 // A second-level street passes just beneath the Changbin ramp. Give
 // the lower junction sufficient clearance under its actual soffit.
 if(id===176330529){
   out[id]=out[id].map((value,j)=>{
     const t=Math.max(0,1-Math.abs(p[j][2]+175.2)/34.5);
     return value+Math.round(512*.642*t*t*(3-2*t));
   });
 }
 const q=landRamp(id,routes.crossing,p,out[id]);
 if(q)out[id]=q;
}
await writeFile(new URL('../data/flyovers.js',import.meta.url),
 '// Generated by npm run mesh. Scene heights in 1/512 units.\nexport const decks='+JSON.stringify(out)+';\n');
console.log('Fitted',profiles.size,'grade-separated ways at',live.length,'nodes with',ties.length,'crossings.');
