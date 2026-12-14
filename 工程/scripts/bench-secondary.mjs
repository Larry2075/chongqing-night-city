import {transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {roadAt} from '../src/scenic-roads.js';
import {nearestWalk,bankDistance} from '../src/geography.js';
import {ropeAxis} from '../src/rope-route.js';

// Fit local streets to the triangulated relief, never to a map screenshot.
// Constraints act on the existing vertices only. Bridges, portal approaches,
// tunnel roofs and waterfront terraces are left out of the fit. Nodes that
// belong to adjacent tiles are shared until the final partitioning pass.
function* samples(){
 for(const road of transportRoutes){
   if(road.path.length<.2||road.detail||road.bridge||road.key||replacedByAvenue(road))continue;
   const radius=(road.lanes*1.225+.18)*.5,p=road.path.points;
   for(let j=1;j<p.length;j++){
     const a=p[j-1],b=p[j],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
     const x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
     if(length<.01||Math.abs(a[1]-b[1])>.43*length||x< -650||x>1100||z< -520||z>1450)continue;
     if(!streetSegment(road,a,b))continue;
     const near=roadAt(x,z);
     if(near&&near.distance<near.r.widthAt(near.at)*.5+(near.r.loop?1.54:.6)||bankDistance(x,z)<4||nearestWalk(x,z,true)?.distance<2.2)continue;
     const v=((z-ropeAxis.z)*ropeAxis.dx-(x-ropeAxis.x)*ropeAxis.dz)/ropeAxis.length;
     const focus=x>124&&x<569&&Math.abs(v)<88;
     for(const t of [.035,.5,.965]){
       for(const u of [-.89,0,.89]){
         const k=u*radius/length;
         yield {x:a[0]+dx*t+dz*k,z:a[2]+dz*t-dx*k,y:a[1]+(b[1]-a[1])*t-.013,focus,u};
       }
     }
   }
 }
}
export function streetFit(vertices,tris){
 const bin=v=>Math.floor(v/7.25),key=(i,j)=>i*8192+j;
 const buckets=new Map();
 for(const p of samples()){
   const k=key(bin(p.x),bin(p.z));
   if(!buckets.has(k))buckets.set(k,[]);
   buckets.get(k).push(p);
 }
 const edits=new Map();
 for(let i=0;i<tris.length;i+=3){
   const a=vertices[tris[i]],b=vertices[tris[i+1]],c=vertices[tris[i+2]];
   if(Math.min(a.y,b.y,c.y)<.22)continue;
   const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z;
   const den=dx*ez-dz*ex;
   if(Math.abs(den)<1e-9)continue;
   const l=bin(Math.min(a.x,b.x,c.x)),r=bin(Math.max(a.x,b.x,c.x));
   const top=bin(Math.min(a.z,b.z,c.z)),bottom=bin(Math.max(a.z,b.z,c.z));
   for(let j=l;j<=r;j++)for(let k=top;k<=bottom;k++){
     const list=buckets.get(key(j,k));if(!list)continue;
     for(const p of list){
       const x=p.x-a.x,z=p.z-a.z;
       const v=(x*ez-z*ex)/den,w=(z*dx-x*dz)/den,u=1-v-w;
       if(Math.min(u,v,w)< -1e-6)continue;
       const excess=u*a.y+v*b.y+w*c.y-p.y;
       if(excess<0||excess>1.52)continue;
       // Orthogonal projection of the constraint onto the three heights.
       // Limit the displacement so a steep natural scarp stays a scarp.
       const limit=p.focus?.441:p.u?.276:.333;
       const s=(excess+.003)/(u*u+v*v+w*w);
       for(const [vertex,q] of [[a,u],[b,v],[c,w]]){
          const change=Math.min(limit,q*s);
          if(change>(edits.get(vertex)||0))edits.set(vertex,change);
       }
     }
   }
 }
 for(const [p,d] of edits)p.y-=Math.ceil(d*128)/128;
 console.log('Adjusted secondary street clearances at',edits.size,'terrain vertices');
}

// Some overpass tips meet a steep bank obliquely. Sample the cut before
// triangulation and shave only the uphill side afterwards. Keeping heights
// below the road unchanged preserves the towpaths and the lower streets.
function* landings(){
 for(const r of transportRoutes){
   if(!r.bridge||r.detail||replacedByAvenue(r))continue;
   const p=r.path.points,w=(r.lanes*1.225+.18)/2;
   for(let i=1;i<p.length;i++){
     const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
     if(l<.01||!streetSegment(r,a,b))continue;
     yield {x:a[0],y:a[1],z:a[2],dx,dz,dy:b[1]-a[1],l,w,end:i===p.length-1};
   }
 }
}
// Both carriageways share a road cut in the north bank of Qiansimen.
// Seed the margins, the central join and the toes of the retaining slopes.
function jinshamen(visit){
  for(const road of transportRoutes){
    const id=road.sourcewayId;
    if(id!==230585722&&id!==464522015)continue;
    const path=road.path.points;
    for(let j=1;j<path.length;j++){
      const [x,y,z]=path[j-1],[a,b,c]=path[j];
      if(x< -113||x> -19||z>329)continue;
      const len=Math.hypot(a-x,c-z);
      visit(x,y,z,len,(a-x)/len,(b-y)/len,(c-z)/len);
    }
  }
}
export function cutJinshamen(vertices){
  const bank=vertices.filter(p=>p.x> -122&&p.x< -11&&p.z>251&&p.z<337);
  jinshamen((x,y,z,len,dx,dy,dz)=>{
    for(const p of bank){
      const t=Math.min(len,Math.max(0,(p.x-x)*dx+(p.z-z)*dz));
      const edge=Math.hypot(p.x-x-t*dx,p.z-z-t*dz)-1.749;
      if(edge>3.82)continue;
      const h=y+t*dy-.068+Math.max(0,edge)*1.128;
      if(h<p.y)p.y=Math.floor(h*128)/128;
    }
  });
}
export function seedLandings(add,terrain){
 jinshamen((x,y,z,len,dx,dy,dz)=>{
   for(let i=0,n=Math.ceil(len/1.063);i<n;i++){
     const t=i*len/n;
     for(const w of [-4.65,-1.768,-1.362,-.15,1.343,1.796,4.59])
       add(x+t*dx+w*dz,z+t*dz-w*dx);
   }
 });
 for(const {x,y,z,dx,dz,l,w,end} of landings()){
   if(end)for(const d of [-w-.14,0,w+.14])for(const t of [.11,1.41])add(x+dx+(t*dx-d*dz)/l,z+dz+(t*dz+d*dx)/l);
   for(const side of [1,-1]){
     const a=-dz*side/l,b=dx*side/l;
     if(terrain(x+a*w,z+b*w)<y-.42&&terrain(x,z)<y-.42)continue;
     for(const d of [w+.3,w+1.14,w+2.44])add(x+a*d,z+b*d);
   }
 }
}
export function fitLandings(vertices){
 const box=new Map(),cell=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
 for(const p of vertices){
   const id=cell(p.x,p.z);
   if(!box.has(id))box.set(id,[]);
   box.get(id).push(p);
 }
 let n=0;
 for(const {x,y,z,dx,dz,dy,l,w} of landings()){
   const k=cell(x+dx*.5,z+dz*.5);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const group=box.get(k+i*4096+j);
     if(!group)continue;
     for(const p of group){
       const u=p.x-x,v=p.z-z,t=Math.min(1,Math.max(0,(dx*u+dz*v)/(l*l)));
       const target=y+t*dy-.141;
       if(target>=p.y)continue;
       const edge=Math.hypot(u-dx*t,v-dz*t)-w;
       if(edge>=2.41)continue;
       const s=Math.max(0,(edge-.58)/1.83);
       p.y=Math.floor((target+(p.y-target)*s*s*(3-2*s))*128)/128;n++;
     }
   }
 }
 console.log('Overpass landing constraints:',n);
}
