import {retaining} from '../src/retaining.js';
import {bridgeZ,archDeck,eastPiers,approachLegs} from '../src/river-route.js';
import {routes} from '../src/scenic-roads.js';
import {transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {lineIndex} from '../src/spatial.js';
import {contactMesh} from '../src/contact-mesh.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {inflate} from '../src/relief-codec.js';
import {packet} from '../data/surface.js';
const a=contactMesh(),b=inflate(packet);for(const p of decodeTerrain(b,a.keep)){}
const H=(x,z)=>a.height(x,z)??0;
import {cutAvenues} from './avenue-cut.mjs';
import {cutStreets} from '../scripts/road-cut.mjs';
import {girderDepth,huangPiers} from '../src/haunch.js';
import {UNIT} from '../data/site-survey.js';
import {strict as assert} from 'node:assert';
const vertices=[],tris=[];
for(const {positions:p,indices:ix,center:c,scale:s} of decodeTerrain(inflate(packet))){
  if(s>=.01)continue;
  const base=vertices.length;
  for(let i=0;i<p.length;i+=3)vertices.push({x:c[0]+p[i]*s,y:c[1]+p[i+1]*s,z:c[2]+p[i+2]*s});
  for(const i of ix)tris.push(base+i);
}
const footprint=cutStreets(vertices,tris,false);
console.log('Road/TIN contacts',footprint);
assert(footprint.contacts>500000&&footprint.breaches===0);
const streets=cutAvenues(vertices,tris,false);
console.log('Avenue & footway/TIN contacts',streets);
assert(streets.contacts>600000&&streets.breaches===0);
for(let i=1;i<=4;i++){
 const s=huangPiers[i];
 assert(Math.abs(girderDepth(s)/UNIT-13.8)<.001);
 if(i>1)assert(Math.abs(girderDepth((huangPiers[i-1]+s)/2)/UNIT-4.3)<.001);
}

let sampleCount=0,deck=0,peak=-Infinity;
for (const r of transportRoutes){
 if(!r.bridge||r.detail||replacedByAvenue(r))continue;
 const a=r.path.points;
 let traversed=false;
 for(let i=1;i<a.length;i++){
   const [x,y,z]=a[i-1],[u,w,v]=a[i];
   if(!streetSegment(r,a[i-1],a[i]))continue;
   const l=Math.hypot(u-x,v-z);
   if(l<.001)continue;
   assert(Math.abs(y-w)<.17*l,'Bridge grade '+r.id);
   traversed=true;
   const width=.6125*r.lanes+.09;
   for(const t of [.01,.25,.5,.75,.99])for(const d of [-.96,0,.96]){
     const X=x+(u-x)*t-(v-z)/l*d*width,Z=z+(v-z)*t+(u-x)/l*d*width;
     const delta=H(X,Z)-y-(w-y)*t;
     sampleCount++;peak=Math.max(peak,delta);
     assert(delta<.007,'Terrain over bridge deck '+r.id);
   }
 }
 if(traversed)deck++;
}
console.log('Secondary bridges',{deck,sampleCount,peak});
assert(deck>=106&&sampleCount>=46812);
const supports=retaining(()=>({userData:{}}));
const spans=[];
for(const r of transportRoutes){
 if(r.detail||replacedByAvenue(r))continue;
 const a=r.path.points;
 for(let i=1;i<a.length;i++){
   if(!streetSegment(r,a[i-1],a[i]))continue;
   const [x,y,z]=a[i-1],[u,w,v]=a[i];
   supports.add(r,i,r.lanes*1.225+.18);
   spans.push({r,x,z,y,dx:u-x,dy:w-y,dz:v-z,d:r.path.lengths[i-1],radius:r.lanes*.6125+.09});
 }
}
// Replay the WebGL texel and lane addressing at every wall corner.
supports.finish((tiles,table)=>{
  let segments=0;
  for(const {rows,heads} of tiles.values()){
    segments+=heads.length;
    for(let i=0;i<heads.length;i++)for(let end=0;end<2;end++){
      const word=(heads[i]+end)*5,lo=word>>2,k=word&3;
      for(let j=0;j<5;j++){
         const id=lo+((k+j)>>2),pixel=(id>>8)*256+(id&255);
         assert(table[pixel*4+((k+j)&3)]===rows[i*10+end*5+j]);
      }
    }
  }
  assert(segments>20000&&table.byteLength+segments*2<segments*15);
  console.log('Retaining wall packing',{segments,words:10*segments,saved:18*segments-table.byteLength});
});
const grid=lineIndex(spans,3,13);
let crossing=0,edgeSamples=0,minimum=Infinity,lowest=Infinity;
const issues=[];
for(const p of spans){
 if(!p.r.bridge)continue;
 const k=grid.bin(p.x,p.z);
 for(let j=grid.offsets[k];j<grid.offsets[k+1];j++){
   const q=spans[grid.ids[j]];
   if(q.r===p.r||q.r.bridge&&q.r.sourcewayId>p.r.sourcewayId)continue;
   const det=p.dx*q.dz-q.dx*p.dz;
   const l=Math.hypot(p.dx,p.dz),m=Math.hypot(q.dx,q.dz);
   if(Math.abs(det)<1e-5)continue;
   const a=q.x-p.x,b=q.z-p.z,s=(a*q.dz-b*q.dx)/det,t=(a*p.dz-b*p.dx)/det;
   if(s<0||s>1||t<0||t>1)continue;
   const y=p.y+p.dy*s,w=q.y+q.dy*t,sine=det/(l*m),cosine=(p.dx*q.dx+p.dz*q.dz)/(l*m);
   // A shared endpoint / shallow taper is an at-grade connection.
   if(Math.abs(y-w)<.16&&((s===0||s===1)&&(t===0||t===1)||Math.abs(sine)<.57))continue;
   if(p.r.sourcewayId===672167680&&q.r.sourcewayId===831047034){
     if(Math.abs(y-w)>.069)throw Error('Kuixing entry step');
     continue;
   }
   const side=Math.sign(y-w);
   const u=p.d+s*Math.hypot(l,p.dy),v=q.d+t*Math.hypot(m,q.dy);
   crossing++;minimum=Math.min(minimum,Math.abs(y-w));
   let edge=Infinity,hit;
   // Intersection of lateral offsets of the two surveyed centre lines.
   // Test all four corners, lane centres, and intermediate tracks.
   for(let i=-2;i<=2;i++)for(let h=-2;h<=2;h++){
     const A=i*.495*p.radius,B=h*.495*q.radius;
     const D=u+(A*cosine-B)/sine,E=v+(A-B*cosine)/sine;
     if(D<0||D>p.r.path.length||E<0||E>q.r.path.length)continue;
     const z=(p.r.path.sample(D).p[1]-q.r.path.sample(E).p[1])*side;
     if(z<edge){edge=z;hit=[D,E];}
     edgeSamples++;
   }
   if(edge<1.66)issues.push([p.r.sourcewayId,q.r.sourcewayId,Math.abs(y-w),edge,p.x,p.z,...hit]);
   lowest=Math.min(lowest,edge);
 }
}
if(issues.length)console.log(issues.length,issues.sort((a,b)=>a[3]-b[3]).slice(0,14).map(row=>row.map(n=>+n.toFixed(2)).join(' ')).join('\n'));
console.log({crossing,edgeSamples,minimum,lowest});
assert(crossing>=200&&edgeSamples>=5000&&lowest>1.98&&!issues.length,'Low clearance at an interchange');

// Compare the whole lower carriageway against the *underside* of
// the real cap, lamp and footing envelopes, not only road elevations.
{
 const lower=transportRoutes.find(r=>r.sourcewayId===497715801).path;
 let clear=Infinity,lateral=Infinity,count=0;
 for(let s=188;s<249;s+=.085){
   const {yaw,p:[x,y,z]}=lower.sample(s);
   for(let i=-6;i<=6;i++){
     const u=i*1.315/6,X=x+u*Math.sin(yaw),Z=z+u*Math.cos(yaw);
     if(Math.abs(Z-bridgeZ(X))>5.886)continue;
     let soffit=archDeck(X)-2.137;
     for(const t of eastPiers){
       if(Math.abs(X-t)<1)soffit=Math.min(soffit,archDeck(t)-2.934);
       for(const d of approachLegs(t)){
         const margin=Math.max(Math.abs(X-t)-1.127,Math.abs(Z-bridgeZ(t)+d)-1.345);
         lateral=Math.min(lateral,margin);
       }
     }
     count++;clear=Math.min(clear,soffit-y-.01);
   }
 }
 const east=routes.tenglong;
 let seam=0,axis=0;
 for(let s=0;s<94;s+=.08){
   const p=east.sample(s);
   assert(Math.abs(east.widthAt(s)-8.88)<.001);
   axis=Math.max(axis,Math.abs(p.z-bridgeZ(p.x)));
   seam=Math.max(seam,Math.abs(p.y-.035-archDeck(p.x)));
 }
 console.log('East approach',{clear,lateral,count,axis,seam});
 assert(count>3500&&clear>1.78&&lateral>.2&&seam<.006&&axis<.022,'Weiguo clearance');
}

// Read the same packed, chamfered castings that WebGL uses. For the
// steel truss, solve the longitudinal distances in ground metres.
import {archPiers,archHalf,archToes,trussNodes,pivot,upperTie,lowerTie} from '../src/arch-plan.js';
import {archSupports} from '../src/arch-support.js';
import {civilWorks} from '../src/civil.js';
import {metres} from '../src/ground.js';
import {onWater,clearance,hullGap} from '../src/fairway.js';
import {obstacles} from '../src/obstacles.js';
{
 const nodes=trussNodes(),span=(p,q)=>metres(q-p,bridgeZ(q)-bridgeZ(p));
 const count=new Map(),close=(x,y,eps=.002)=>assert(Math.abs(x-y)<eps,`${x} ~ ${y}`);
 assert.equal(nodes.length,71);
 for(let i=1;i<nodes.length;i++){
   const p=nodes[i-1],q=nodes[i],d=q.d-p.d;
   close(span(p.x,q.x),d);
   count.set(d,(count.get(d)??0)+1);
   assert(q.top>q.bottom);
   if(q.a===48)close(q.bottom,lowerTie);
   if(q.a===64)close(q.bottom,upperTie);
 }
 assert.deepEqual([12,14,16].map(k=>count.get(k)),[44,6,20]);
 for(const [i,j,length] of [[0,14,190],[14,56,552],[56,70,190]]){
   close(span(nodes[i].x,nodes[j].x),length);
 }
 close((nodes[35].bottom-pivot)/UNIT,128);close((nodes[35].top-pivot)/UNIT,142);
 for(const i of [14,56]){
   close(nodes[i].bottom,pivot);close((nodes[i].top-pivot)/UNIT,73.13);
 }
 const walls=obstacles(),tiles=[];
 const district={...walls,soil:a};
 const civil=civilWorks({district,put(m,x,y,z){m.position.set(x,y,z);tiles.push(m);return m;}});
 archSupports({district,civil,beam(){},box(){return {rotateZ(){}};}},{});
 civil.flush();walls.compact();
 const slices=[];
 for(const o of tiles){
   const data=o.geometry.attributes.foot.data.array;
   for(let i=0;i<data.length;i+=11){
     const [cx,cy,cz,h,w,d,W,D]=data.subarray(i,i+8);
     const lo=cy/448+56;
     slices.push({x:o.position.x+cx/128,z:o.position.z+cz/128,lo,hi:lo+h/512,
       w:Math.min(w,W)/1536,d:Math.min(d,D)/1536});
   }
 }
 let lines=0,gap=0;
 function column(x,z,lo,hi){
   let h=lo;
   const solids=slices.filter(o=>Math.abs(o.x-x)<o.d&&Math.abs(o.z-z)<o.w).sort((a,b)=>a.lo-b.lo);
   for(const o of solids){
     if(o.hi<h||o.lo>hi)continue;
     gap=Math.max(gap,o.lo-h);h=o.hi;
   }
   lines++;assert(h>=hi,`short of bearing at ${x}, ${z}`);
 }
 archPiers.forEach((x,i)=>{
   const z=bridgeZ(x),main=i===1||i===2;
   const seat=archDeck(x)+(main?pivot-.783:-6.006);
   for(const sign of [-1,1]){
     const shaft=z+sign*(main?5.498:4.451);
     for(const t of [-1,0,1]){
       column(x+t,shaft,civil.soil(x+t,shaft),seat-.015);
       assert(walls.intersects(x+t,seat-2.15,shaft,.1));
     }
     const pin=z+sign*archHalf;
     column(x,pin,seat-.6,seat+(main?.395:.379));
   }
   if(i<2){
     assert(onWater(x,z)&&hullGap(x,z,0)<0);
     close(clearance(x,z),-archToes[i][0]);
     assert(clearance(x+archToes[i][0]+1,z)>.86);
   }
 });
 for(const x of [-48,157])assert(onWater(x,bridgeZ(x))&&hullGap(x,bridgeZ(x),0)>5);
 const t=archPiers[2];
 let headroom=Infinity;
 for(let x=t-3;x<t+3;x+=.0625)for(let z=bridgeZ(t)-2;z<bridgeZ(t)+2;z+=.125){
   const y=a.height(x,z);
   assert(Number.isFinite(y)&&!walls.intersects(x,y+.28,z,.306));
   headroom=Math.min(headroom,archDeck(t)+pivot-2.187-y);
 }
 assert(headroom>2.6&&gap===0);
 console.log('Chaotianmen steelwork',{panels:nodes.length-1,pierRays:lines,gap,headroom});
}

// Check the surveyed stay stations and the solids actually emitted by
// the steelwork generator. The moving trains use a different centreline
// convention on each bridge. Test both in the bridge's own frame.
import {Matrix4,Vector3,MeshPhongMaterial} from 'three';
import {cableClamp,staySleeves} from '../src/bridge-details.js';
import {stayPlan,railDrop,tieHeight} from '../src/twin-plan.js';
import {webAxis,panels,trussDeck,qianWeb} from '../src/twin-truss.js';
import {slipLine,slipPoint} from '../src/dong-merge.js';
import {dongStart} from '../src/scenic-roads.js';
import {riverwalks} from '../src/river-route.js';
{
 const close=(x,y,eps=.0001)=>assert(Math.abs(x-y)<eps,`${x} ~ ${y}`);
 close(tieHeight/UNIT,11.74);close(webAxis*2/UNIT,15);
 let stays=0,bays=0,rails=0,walks=0;
 for(const east of [false,true]){
   const plan=stayPlan(east),{towers,frame:p,deck,ax,az}=plan;
   const range=east?[dongStart,563.4625]:qianWeb;
   const pts=panels(plan,...range);
   assert.equal(towers.length,east?2:1);
   close(plan.height/UNIT,east?96.4:106);
   const span=(a,b)=>metres(a[0]-b[0],a[2]-b[2]);
   for(const mast of towers){
     const {s,anchors}=mast;
     assert(pts.includes(s));
     assert.equal(anchors.length,east?18:20);
     for(const side of [-1,1]){
       const legs=anchors.filter(a=>a.side===side);
       for(const [i,q] of legs.entries()){
         assert(pts.includes(q.along));
         close(span(p(s),q.base),(east?54.5:64)+i*16);
         close(span(p(s),q.head),0);
         assert(q.head[1]<plan.top&&q.head[1]>deck+.6*plan.height);
         if(i)close((q.head[1]-legs[i-1].head[1])/UNIT,3.4);
         stays++;
       }
     }
   }
   if(east){
     const dist=span(p(towers[0].s),p(towers[1].s));
     close(dist,445,1.5);
     for(const f of [-1,1]){
       const r=transportRoutes.find(t=>t.sourcewayId===(f<0?533423647:533423652));
       const line=slipLine(r,plan,f);
       let prev;
       for(const q of line){
         const pt=slipPoint(plan,f,q,f*.615);
         if(prev){
           assert(Math.abs(pt[1]-prev[1])<.153*Math.hypot(pt[0]-prev[0],pt[2]-prev[2]));
         }
         prev=pt;walks++;
       }
       close(span(prev,p(309,f*3.345)),0);
       close(prev[1],deck+.072);
     }
   }else{
     // The return of the stairway crosses the shaft and sits between
     // the concrete portal roof and the road box. Include its fascia.
     const [a,b]=riverwalks.qiansimenLanding.slice(4,6);
     for(let i=0;i<=100;i++){
       const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*i/100);
       const o=-az*(x-plan.line(z)),s=z-ax*o;
       assert(s>qianWeb[1]+2);
       if(Math.abs(o)<2.26)assert(y-.345>deck-railDrop+2.112);
       assert(y+.945<deck-.652);
     }
   }
   for(let i=1;i<pts.length;i++){
     const L=span(p(pts[i]),p(pts[i-1]));
     // A short end panel fits the 190 m side span past the last
     // stay foot (182.5 m). Only the abutment has this closure bay.
     if(east&&i===1)close(L,7.5,.19);
     else assert(L>11&&L<20);
     bays++;
   }
   const transverse=q=>(q[2]-p(range[0])[2])*ax-(q[0]-p(range[0])[0])*az;
   function member(a,b,w,h=w){
     const y0=Math.min(a[1],b[1])-h*.5,y1=Math.max(a[1],b[1])+h*.5;
     const x0=Math.min(transverse(a),transverse(b))-w*.5,x1=Math.max(transverse(a),transverse(b))+w*.5;
     if(x0>1.48||x1< -1.48)return;
     assert(y0>deck-railDrop+1.91||y1<deck-railDrop-.201,'A brace cuts through Line 6');
     if(w===4.555)close(y1,deck-railDrop-.206,.003);
     rails++;
   }
   trussDeck({beam:member,box:(w,h,d,m,x,y,z)=>member([x,y,z],[x,y,z],d,h)},
     {run:member},plan,pts,east?4.082:3.78);
 }
 assert.equal(stays,56);
 // Check the matrices actually sent to the GPU, not just the plan.
 const towers=[...stayPlan(false).towers,...stayPlan(true).towers],studs=[],parts=[],washers=[];
 const kit={put:o=>parts.push(o),mat:()=>new MeshPhongMaterial(),beam(){},
   box(w,h,d,m,x,y,z){if(w===.053)washers.push([x,y+h/2,z]);}};
 for(const tower of towers)for(const {base,head} of tower.anchors)
   cableClamp(kit,base,head,base[1]-.276+.035,studs);
 staySleeves(kit,towers,studs);
 const matrix=new Matrix4(),point=new Vector3(),axis=new Vector3(),target=new Vector3();
 assert.equal(parts.length,4);
 for(const [n,tower] of towers.entries()){
   const mesh=parts[n];
   assert.equal(mesh.count,tower.anchors.length);
   assert.equal(mesh.geometry,parts[0].geometry);
   for(const [i,{base,head}] of tower.anchors.entries()){
     mesh.getMatrixAt(i,matrix);
     point.setFromMatrixPosition(matrix);
     assert(point.distanceTo(target.fromArray(base))<.00005);
     axis.set(0,1,0).transformDirection(matrix);
     close(axis.dot(target.fromArray(head).sub(point).normalize()),1,.000001);
   }
 }
 const nuts=parts.at(-1);
 nuts.geometry.computeBoundingBox();
 assert.equal(nuts.count,4*stays);assert.equal(washers.length,nuts.count);
 for(const [i,seat] of washers.entries()){
   nuts.getMatrixAt(i,matrix);
   point.setFromMatrixPosition(matrix);
   close(point.x,seat[0]);close(point.z,seat[2]);
   const embed=seat[1]-(point.y+nuts.geometry.boundingBox.min.y);
   assert(embed>=.001&&embed<.009);
 }
 console.log('Twin steelwork',{stays,bays,rails,walks,nuts:nuts.count});
}

// Exercise the entire paved cross-section, including both outer kerbs.
// The collision drive only samples a car about the centre of each way.
import {openings,soffit} from '../src/jinshamen.js';
{
 const {ax,az,frame}=stayPlan(false),X=frame(0,0)[0];
 let bySide=[],samples=0,edge=10,head=10;
 for(const id of [230585722,464522015]){
   const r=transportRoutes.find(t=>t.sourcewayId===id);
   const w=(r.lanes*1.225+.18)*.5;
   let n=0;
   for(let s=0;s<r.path.length;s+=.059){
     const {p:[x,y,z],yaw}=r.path.sample(s);
     if(z<276||z>313||x< -80||x> -49)continue;
     for(const side of [-1,-.5,0,.5,1]){
       const u=x+Math.sin(yaw)*side*w,v=z+Math.cos(yaw)*side*w;
       const lateral=-(u-X)*az+v*ax;
       if(Math.abs(lateral)>6.7)continue;
       const station=((u-X)*ax+v*az)*az;
       const gap=Math.min(station-openings[0],openings[1]-station)/az;
       // Include the suspended light fitting and the road surface.
       const ceiling=soffit-.048-(y+.006);
       assert(gap>.30&&ceiling>5*UNIT&&H(u,v)<y,
         'Blocked Jinshamen lane '+[id,s,side,gap,ceiling,H(u,v),y]);
       edge=Math.min(edge,gap);head=Math.min(head,ceiling);
       samples++;n++;
     }
   }
   assert(n>1000);bySide.push(n);
 }
 console.log('Jinshamen underpass',{samples,bySide,
   edgeMetres:+(edge/UNIT).toFixed(3),headroomMetres:+(head/UNIT).toFixed(3)});
}
