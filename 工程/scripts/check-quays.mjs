import {strict as assert} from 'node:assert';
import {ports} from '../src/harbours.js';
import {lowerQuay,riverwalks} from '../src/river-route.js';
import {quayRange,quayEdge} from '../src/quay-edge.js';

// Test the emitted top rail, independently of the simplified collision
// track. The corner at Jiangbeizui spans more than one quay section.
export function checkQuays(){
 const blank=()=>{};
 const worst=ports.map(()=>1.5),at=[];
 let spans=0;
 const beam=(A,B,w)=>{
   if(w!==.049)return;
   spans++;
   const n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/.052);
   for(const p of ports){
     const [a,b]=p.flight;
     if(Math.min(A[0],B[0])>a.x+6||Math.max(A[0],B[0])<a.x-6||
        Math.min(A[2],B[2])>a.z+6||Math.max(A[2],B[2])<a.z-6)continue;
     const dx=b.x-a.x,dz=b.z-a.z;
     for(let j=0;j<=n;j++){
       const u=A[0]+(B[0]-A[0])*j/n-a.x,v=A[2]+(B[2]-A[2])*j/n-a.z;
       const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
       const h=A[1]+(B[1]-A[1])*j/n-a.y-(b.y-a.y)*t;
       if(h<.016||h>1.1)continue;
       const r=Math.hypot(u-t*dx,v-t*dz);
       if(r<worst[p.i]){
          worst[p.i]=r;at[p.i]=[key,i,u+a.x,v+a.z,h,t];
       }
     }
   }
 };
 const {furniture}=quayEdge({civil:{soil:()=>80},mat:blank,box:blank,beam});
 let key,i;
 for(key of ['jiangbei','nanan','yuzhong','lower']){
   const points=key==='lower'?lowerQuay:riverwalks[key];
   const width=key==='lower'?1.8:key==='yuzhong'?1.9:2.45;
   for(i=1;i<points.length;i++){
      if(key==='yuzhong'&&i>=15&&i<=17)continue;
      const [x,,z]=points[i-1],[X,,Z]=points[i];
      const run=Math.hypot(X-x,Z-z);
      const {a,b,omitted}=quayRange(points,i,run);
      assert(a>=0&&b<=run&&b>=a,'Missing cut '+[key,i,a,b]);
      furniture(points,i,a,b,width,.18,omitted);
   }
 }
 assert(spans>=105,'Missing quay rails');
 for(const p of ports)assert(worst[p.i]>.678,'Rail across landing '+[p.label,worst[p.i],at[p.i]]);
 assert(Math.abs(worst[2]-.737)<.002,'Jiangbeizui dock is detached');
 console.log('Quay handrails',{spans,minimum:Math.min(...worst)});
}
