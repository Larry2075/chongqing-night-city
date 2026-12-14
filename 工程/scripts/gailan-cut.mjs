import {gailan,pool} from '../data/gailan-basin.js';
import {bank} from '../src/gailan-shore.js';

// One signed-distance profile on both shores. Broad triangles are fine
// within the pool. Closely spaced rows at the wet edge stop a terrace
// from bridging across the mouth of a narrow inlet.
export function seedBasin(add){
 for(let i=0;i<gailan.length;i++){
   const [x,z]=gailan[i],[u,v]=gailan[(i+1)%gailan.length];
   const ax=u-x,az=v-z,w=Math.hypot(ax,az),n=Math.ceil(w/2.03);
   for(let k=0;k<n;k++){
     const p=x+ax*k/n,q=z+az*k/n;
     for(const d of [-.57,0,.52,1.64,3.41,6.05,9.97]){
       if(d>3&&k%2)continue;
       add(p+az*d/w,q-ax*d/w);
     }
   }
 }
}

export function shapeBasin(vertices){
 for(const p of vertices){
   const d=bank(p.x,p.z);
   if(d>11.61)continue;
   const phase=p.x*.37+p.z*.21;
   const rock=Math.sin(phase)+Math.cos(p.x*.216-p.z*.31);
   let y=pool+.047;
   if(d<0){
     y+=Math.max(-1.16,d*.662);
     p.c=0;
   }else{
     const u=Math.min(1,Math.max(0,(d-1.71)/9.9));
     const beach=y+d*(.223+.05*rock);
     y=beach+(p.y-beach)*u*u*(3-2*u);
     p.c=Math.max(p.c,Math.round((10.7+1.9*rock)*Math.min(1,Math.max(0,(d-.208)*1.37))*(1-u*u)));
   }
   p.y=Math.round(y*128)/128;
 }
}
