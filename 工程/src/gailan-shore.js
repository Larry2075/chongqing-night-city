import {gailan,pool} from '../data/gailan-basin.js';
import * as T from 'three';

// Signed distance to the mapped pool, positive up the bank. Used by
// the offline TIN and by the vegetation pass during construction.
export function bank(x,z){
 if(x< -440||x> -155||z<1140||z>1284)return Infinity;
 let best=Infinity,inside=false;
 for(let i=0,j=gailan.length-1;i<gailan.length;j=i++){
   const a=gailan[j],b=gailan[i],dx=b[0]-a[0],dz=b[1]-a[1];
   const u=x-a[0],v=z-a[1];
   const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz)));
   best=Math.min(best,(u-dx*t)**2+(v-dz*t)**2);
   if((a[1]>z)!==(b[1]>z)&&u<dx*v/dz)inside=!inside;
 }
 return (inside?-1:1)*Math.sqrt(best);
}
export function submerged(x,z,y){
 return y<pool+.009&&x> -417&&x< -180&&z>1168&&z<1261;
}

// Keep a single opaque water draw and a single visibility query for
// the two rivers and the impounded reach. Both sheets face upward.
export function waterGeometry(){
 const points=[-4900,-.02,-5200,-4900,-.02,5200,4900,-.02,5200,4900,-.02,-5200];
 const index=[0,1,2,0,2,3];
 // Run the surface underneath the bank. The TIN/water intersection
 // forms the shoreline, including small concavities at the inner bends.
 // The perimeter and the absence of stray pools are checked offline.
 points.push(-417,pool,1168,-417,pool,1261,-180,pool,1261,-180,pool,1168);
 index.push(4,5,6,4,6,7);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);
 return g;
}
