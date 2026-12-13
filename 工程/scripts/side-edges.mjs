// Build-only clearance pass. Keep the original survey immutable. Compare
// the buildings' vertical ranges too, so a flyover over a shop stays intact.
import {transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {lineIndex} from '../src/spatial.js';
export function roadEdges(){
 const lines=[];
 for(const r of transportRoutes){
   if(r.key||r.detail||r.bridge||replacedByAvenue(r))continue;
   const points=r.path.points;
   for(let j=1;j<points.length;j++){
     const p=points[j-1],q=points[j];
     if(!streetSegment(r,p,q))continue;
     const [x,y,z]=p,dx=q[0]-x,dz=q[2]-z,len=Math.hypot(dx,dz);
     if(len<.02)continue;
     lines.push({x,y,z,dx,dz,dy:q[1]-y,len,radius:Math.min(1.29,.6125*r.lanes+.093)});
   }
 }
 const {offsets,ids,bin}=lineIndex(lines,null,16);
 return (x,z,base,top)=>{
    const k=bin(x,z);
    let best=.72**2,L;
    for(let j=offsets[k];j<offsets[k+1];j++){
      const a=lines[ids[j]];
      const u=x-a.x,v=z-a.z;
      const f=Math.min(1,Math.max(0,(u*a.dx+v*a.dz)/(a.len*a.len)));
      const d=(u-a.dx*f)**2+(v-a.dz*f)**2;
      if(d>=best)continue;
      const h=a.y+a.dy*f;
      if(h<base-.82||h>top+.043)continue;
      best=d;L=a;
    }
    if(!L)return;
    const r={link:true,widthAt:()=>L.radius*2,sample:()=>({x:L.x,z:L.z,fx:L.dx/L.len,fz:L.dz/L.len})};
    return {r,at:0,distance:Math.sqrt(best),minor:true};
 };
}
