import {strict as assert} from 'node:assert';
import {inside} from '../src/geography.js';
import {apronRing,theatreBase} from '../src/theatre-plan.js';
import {lotY,lotRing,west,east,south,north,theatreDrive} from '../src/theatre-lot.js';
import {theatreSegments} from '../src/park-grid.js';
import {riverwalks} from '../src/river-route.js';

export function checkTheatre(height){
 function sweep(ring,q,base,deck){
   const xs=ring.map(v=>v[0]),zs=ring.map(v=>v[1]);
   let n=0,clear=100,bury=100,at=[];
   const sample=(x,z)=>{
     const h=height(x,z),y=deck(x,z);
     assert(Number.isFinite(h)&&Number.isFinite(y),'Missing surface '+[x,z]);
     if(y-h<clear){at=[x,z];clear=y-h;}
     bury=Math.min(bury,h-base);
     n++;
   };
   for(let i=0;i<ring.length;i++){
     const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length];
     const m=Math.ceil(Math.hypot(a-x,b-z)/q);
     for(let j=0;j<m;j++)sample(x+(a-x)*j/m,z+(b-z)*j/m);
   }
   for(let x=Math.min(...xs)+q;x<Math.max(...xs);x+=q)for(let z=Math.min(...zs)+q;z<Math.max(...zs);z+=q)
     if(inside(ring,x,z))sample(x,z);
   return {n,clear,bury,at};
 }
 const podium=sweep(apronRing,.27,1.18,()=>theatreBase);
 const lot=sweep(lotRing,.13,8.256,()=>lotY);
 const entry=sweep([[west,south],[west,north],[east,north],[east,south]],.038,9.516,theatreDrive);
 let slope=0,samples=0,err=0,where=[];
 for(const s of theatreSegments){
   const count=Math.ceil(s.d/.094);
   let prior;
   for(let i=0;i<=count;i++){
     const t=i/count,x=s.x+s.dx*t,z=s.z+s.dz*t,y=s.y+s.dy*t,h=height(x,z);
     if(err<Math.abs(h-y)){err=Math.abs(h-y);where=[x,z,h,y];}
     if(i)slope=Math.max(slope,Math.abs(h-prior)*count/s.d);
     prior=h;samples++;
   }
 }
 let bank=100,bAt=[];
 const path=riverwalks.jiangbei;
 for(let j=1;j<=6;j++){
   const [x,y,z]=path[j-1],[a,,b]=path[j],dx=a-x,dz=b-z,L=Math.hypot(dx,dz);
   for(let s=0;s<L;s+=.089)for(let step=-10;step<=10;step++){
     const offset=step*.1225,u=x+(dx*s+dz*offset)/L,v=z+(dz*s-dx*offset)/L;
     const h=height(u,v);
     if(h>y-bank){bAt=[u,v];bank=y-h;}
   }
 }
 for(const {n,clear,bury,at} of [podium,lot,entry])
   assert(n>7000&&clear>.019&&bury>.19,'Detached theatre slab or buried pavement '+[...at,clear,bury]);
 assert(samples>1800&&slope<.25&&err<.083,'Irregular theatre path '+[slope,err,...where]);
 assert(bank>.018,'Bank intrudes onto the riverside walk '+[bank,...bAt]);
 console.log('Grand Theatre',{platformSamples:podium.n+lot.n+entry.n,samples,err,slope,bank});
}
