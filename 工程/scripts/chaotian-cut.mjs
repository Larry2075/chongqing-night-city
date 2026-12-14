import {riverGates,passageWidth} from '../src/chaotian-plan.js';
import {transportRoutes} from '../src/transport.js';
import {lerp,rise} from '../src/bank.js';

function* roads(){
 for(const r of transportRoutes){
   if(r.sourcewayId===407993744||r.sourcewayId===407993746)yield r.path.points;
 }
}
export function seedArtery(add){
 for(const gate of riverGates()){
   for(const d of [-2.6,-1.4,-.56,-.2,.24,.83,1.6,2.4,4.6,6.7]){
     for(const u of [-3.1,-2.07,-1.733,-1.503,-.74,0,.74,1.503,1.733,2.07,3.1]){
       const [x,,z]=gate.at(u,0,d);
       add(x,z);
     }
   }
 }
 for(const path of roads())for(let i=1;i<path.length;i++){
   const [x,,z]=path[i-1],dx=path[i][0]-x,dz=path[i][2]-z,l=Math.hypot(dx,dz);
   for(const u of [-2.86,-1.674,-1.372,-.87,0,.87,1.372,1.674,2.86]){
     for(const t of [0,.5])add(x+t*dx+u*dz/l,z+t*dz-u*dx/l);
   }
 }
}
export function shapeArtery(vertices){
 const gates=riverGates(),paths=[...roads()];
 for(const p of vertices){
    if(!((p.x>127&&p.x<144&&p.z>29&&p.z<49)||
        (p.x>258&&p.x<307&&p.z> -141&&p.z< -81)))continue;
    // Re-cut the uphill approaches along their true tangent. Do not
    // affect the footbridge, gate or the adjacent riverbank.
    for(const path of paths){
      let dist=9,h;
      for(let i=1;i<path.length;i++){
        const [x,y,z]=path[i-1],dx=path[i][0]-x,dz=path[i][2]-z;
        const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz)));
        const d=Math.hypot(p.x-x-t*dx,p.z-z-t*dz);
        if(d>=dist)continue;
        h=y+(path[i][1]-y)*t;dist=d;
      }
      if(dist<3.4&&p.y>h-.053){
        const f=rise(3.4,1.481,dist)*rise(-134,-122,p.z);
        p.y=lerp(p.y,h-.058,f);
      }
    }
    for(const r of gates){
      const x=p.x-r.x,z=p.z-r.z,d=x*r.fx+z*r.fz,u=Math.abs(x*r.fz-z*r.fx);
      if(d< -3.6||d>7.42||u>3.1)continue;
      const w=rise(3.08,passageWidth+.174,u)*rise(-3.6,-.65,d);
      const low=Math.min(p.y,r.y-.071),high=Math.max(p.y,r.y+2.462);
      // North side projects over the riverwalk. The exposed shell is
      // self-supporting here. Do not raise the ground through the path.
      p.y=lerp(p.y,r.north?low:lerp(low,high,rise(.055,1.618,d)),
        w*(r.north?rise(.96,-.096,d):rise(7.42,3.21,d)));
      if(d<1.6)p.c=0;
    }
    p.y=Math.round(p.y*128)/128;
 }
}
