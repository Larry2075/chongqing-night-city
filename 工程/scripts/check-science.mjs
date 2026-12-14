import assert from 'node:assert/strict';
import {scienceGarden,stairTop} from '../src/science-garden.js';
import {axis,length,level,parkSquare,step} from '../data/science-paths.js';
import {treadSurfaces} from '../src/foot-contact.js';

// Use the actual, quantised TIN, not the source height raster. Check both
// inequalities on each course so a buried nosing and an exposed skirt fail.
export function checkScience(height){
 const blank=()=>{},treads=treadSurfaces();
 const district={soil:{height},terrain:blank,polygon:blank,treads};
 scienceGarden({put:m=>m,district,mat:blank,beam:blank,box:blank});
 treads.compact();
 let clearance=Infinity,bury=Infinity,samples=0,contacts=0,drops=0,previous=level(0);
 function support(x,z,y,h){
   const gap=y-height(x,z);
   clearance=Math.min(clearance,gap);
   bury=Math.min(bury,h-gap);
   samples++;
 }
 for(let i=0;i<=846;i++){
   const s=(i+.107)*length/847;
   const y=level(s,true);
   if(Math.abs(y-previous)>1e-8){
     assert(Math.abs(previous-y-step)<1e-8);
     drops++;
   }
   previous=y;
   for(let j=-23;j<=23;j++){
     const [x,z]=axis(s,j*2.124/23);
     support(x,z,y,.345);
     if(j%5||i%3)continue;
     treads.near(x,y,z);
     assert(Math.abs(stairTop(x,z)-y)<.001);
     assert(Math.abs(treads.at(x,z)-y)<.001,'Wrong science museum tread');
     contacts++;
   }
 }
 const {x,z,r,y}=parkSquare;
 for(let i=0;i<260;i++){
   const a=i*Math.PI/130;
   for(let j=0;j<=30;j++)support(x+r*j/30*Math.sin(a),z+r*j/30*Math.cos(a),y,.272);
 }
 assert(drops===36&&clearance>.003&&bury>.038,'Central Park foundations '+[drops,clearance,bury]);
 console.log('Central Park',{drops,samples,contacts,clearance,bury});
}
