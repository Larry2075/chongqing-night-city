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
     if(near&&near.distance<near.r.widthAt(near.at)*.5+.6||bankDistance(x,z)<4||nearestWalk(x,z,true)?.distance<2.2)continue;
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
