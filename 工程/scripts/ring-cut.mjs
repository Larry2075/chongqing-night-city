import {gateFrames} from '../src/ring-plan.js';
import {lerp,rise} from '../src/bank.js';

export function seedRing(add){
  for(const r of gateFrames()){
    for(const d of [-6,-3.8,-2.1,-1.29,-.67,-.2,.13,.38,.72,1.13,1.68,2.35,3.16,4.6,6.1,8.4]){
      for(const u of [-2.21,-1.42,-1.19,-1.012,-.867,-.49,0,.49,.867,1.012,1.19,1.42,2.21]){
        const [x,,z]=r.at(u*r.w,0,d);add(x,z);
      }
    }
  }
}
export function shapeRing(vertices){
 for(const r of gateFrames()){
   for(const p of vertices){
     const x=p.x-r.x,z=p.z-r.z;
     if(Math.abs(x)>10.2||Math.abs(z)>10.2)continue;
     const d=x*r.fx+z*r.fz,u=Math.abs(x*r.fz-z*r.fx);
     if(d< -5.4||d>9.75||u>r.w+1.31)continue;
     const w=rise(r.w+1.31,r.w+.089,u)*rise(-5.4,-1.3,d)*rise(9.75,3.32,d);
     const y=r.y+d*r.grade;
     const low=Math.min(p.y,y-.068),high=Math.max(p.y,y+1.953);
     p.y=Math.round(128*lerp(p.y,lerp(low,high,rise(.06,1.56,d)),w))/128;
     if(d<1.58)p.c=0;
   }
 }
}
