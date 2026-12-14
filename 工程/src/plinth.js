import {depths,steps} from './structure-data.js';

// The shallow footing of the four-sided block over the Qiansimen
// connector sits between the soffit and the minimum perimeter elevation.
export function coreFooting(id,level){return id===809713468?21.022:level;}

// All other buildings have the original embedment. A sorted, sparse list
// avoids keeping a JS object and a full copy of every ring in memory.
export function footing(x,z,bottom){
 const k=Math.round(x*100)+Math.round(z*100)*262144;
 let a=0,b=depths.length/2;
 while(a<b){
   const mid=(a+b)>>>1,id=depths[2*mid];
   if(id===k)return Math.min(bottom,depths[2*mid+1]*.01);
   if(id<k)a=mid+1;else b=mid;
 }
 return bottom;
}
export function groundPlot(p,district){
 if(p.id!==1055574267){
   p.bottom=footing(p.x,p.z,p.bottom);
   return;
 }
 // Keep the road tunnel open below the exhibition hall. The slab sits
 // on perimeter walls whose lower vertices step around the tunnel crown.
 const ring=p.rings[0];
 p.stepped=steps;
 for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length,a=ring[i],b=ring[j];
   const lx=b[0]-a[0],lz=b[1]-a[1],f=.046/(Math.hypot(lx,lz)||1);
   const low=.01*Math.min(steps[i],steps[j]);
   if(low>=p.bottom)continue;
   district.polygon([[a,b,[b[0]-lz*f,b[1]+lx*f],[a[0]-lz*f,a[1]+lx*f]]],low,p.bottom+.03);
 }
}
