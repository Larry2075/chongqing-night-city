import {railwayGates,railGrade,portalWing} from '../src/rail-approach.js';
import {aprons,stationOffset,stationChain,shaftT,platformPoint} from '../src/metro-plan.js';
import {rise,lerp} from '../src/bank.js';

// Keep the brow of the cut above its concrete frame and the ballast
// exposed at the mouth. The hillside rolls off into the surrounding
// measured relief. Road and walkway cuts are applied after this pass.
export function seedGates(add){
 for(const [a,b] of aprons){
   const n=Math.ceil((b-a+.28)/.31);
   for(let j=0;j<=n;j++)for(const t of [-1.025,-.33,.33,1.025]){
     const [x,,z]=platformPoint(a-.14+(b-a+.28)*j/n,shaftT+t);
     add(x,z);
   }
 }
 for(const g of railwayGates){
   if(!g.north){
     // Parallel tangent with the eastern carriageway. Restrict the
     // earth above the portal to the uphill side of the pavement.
     for(const [a,b,u] of portalWing){
       const n=Math.ceil((b-a)/.31);
       for(let j=0;j<=n;j++)for(const k of [-.543,-.254,-.069])
         add(...g.at(u+k,a+j*(b-a)/n));
     }
     for(let d=-14;d<1;d+=.42)
       for(const u of [1.83,2.324,2.58,2.865,3.126])add(...g.at(u,d));
   }
   for(const d of [-22,-14,-8,-5,-3.76,-3.53,-3,-2,-1.73,0,3,8,13,18])
     for(const u of [-8,-5.9,-3.1,-2.48,-2.06,0,2.06,2.48,3.1,5.9,8])add(...g.at(u,d));
 }
}
export function fitGates(vertices){
 // Keep the triangulated soil inside the 0.41-unit slab on the
 // street level. The elevated concourse has a separate walkable floor.
 for(const v of vertices){
   if(Math.abs(v.z-1256)>6||Math.abs(v.x+253)>8||Math.abs(stationChain(v.x,v.z)-shaftT)>1.47)continue;
   const u=stationOffset(v.x,v.z);
   for(const [a,b,h] of aprons)
     if(u>a-.55&&u<b+.55)v.y=Math.min(v.y,Math.floor((h-.036)*128)/128);
 }
 for(const {x,z,y,fx,fz,north} of railwayGates)for(const v of vertices){
   const a=v.x-x,b=v.z-z;
   if(Math.abs(a)+Math.abs(b)>47)continue;
   const d=a*fx+b*fz,u=a*fz-b*fx,s=Math.abs(u);
   if(d< -23||d>19||s>=9)continue;
   const crown=rise(-1.86,-3.71,d);
   const h=lerp(Math.min(v.y,railGrade(v.z)-.38),Math.max(v.y,y+2.935+Math.max(0,-d-3)*.075),crown);
   let east=north?1:rise(3.009,2.397,u)*rise(-13.23,-8.321,d);
   if(!north&&u>1.71){
     for(const [a,b,rim] of portalWing)
       if(d>a-.239&&d<b+.239)east*=rise(rim-.137,rim-.466,u);
   }
   const force=east*rise(-23,-6,d)*rise(19,6,d)*rise(north?8.52:7.36,2.56,s);
   v.y=Math.round(lerp(v.y,h,force)*128)/128;
   if(d<-4)v.c=Math.max(v.c,Math.round(13*force));
 }
}
