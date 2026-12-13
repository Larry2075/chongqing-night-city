// The terrace is an upper entrance, level with Linjiangmen. The return
// lane below it opens to Jiabin Road twice. A DSM sees roofs where the
// cars actually pass. Local fit to these streets, not surveyed heights.
import {lerp,rise,profile} from './bank.js';

export const kuixingLevel=29.53,kuixingLane=6.142;
const western=[[-287.69,-52.29],[-280.32,-50.64],[-272.1,-44.87],[-263.74,-41.99],[-248.28,-41.71],[-230.69,-39.01]];
export const garageGrade=z=>kuixingLane+Math.max(0,-z-44)*.076;

export function linjiangBench(x,z,h){
 if(x< -295||x> -142||z< -102||z> -18.9)return h;
 // The plaza and the short street bridge across the parking entrance.
 const top=rise(-226,-213,x)*rise(-157,-169,x)*rise(-102,-98,x)*rise(-45,-70,z);
 h=lerp(h,kuixingLevel-.078,top);
 if(x< -229.1){
   const d=z-profile(western,x);
   const weight=rise(-294,-287,x)*rise(-15,-1.94,d)*rise(19,1.94,d);
   const grade=kuixingLane+Math.max(0,-230.69-x)*.193;
   h=lerp(h,grade,weight*rise(-229.1,-230.69,x));
 }
 // Cut deeply enough into the built hillside for both faces of the
 // lower lane. Preserve the two sloping approaches at each end.
 const face=-46.07+(x+190)*.016;
 const weight=rise(-241,-232.4,x)*rise(-143,-157,x)
   *rise(face-15,face-.53,z)*rise(-18.9,-21.2,z);
 h=lerp(h,lerp(5.913,kuixingLane,rise(-21.4,-32,z)),weight);
 // The narrow drive goes under the western entrance to the square.
 if(x< -211&&x> -225&&z< -66&&z> -81){
   const g=rise(-225,-221.88,x)*rise(-211,-212.37,x)*rise(6.11,1.8,Math.abs(z+72.56-(x+212.48)*.147));
   h=lerp(h,lerp(29.027,kuixingLevel-.065,rise(-222,-212.5,x)),g);
 }
 const side=rise(-209,-203.74,x)*rise(-195,-199.63,x);
 return lerp(h,garageGrade(z),side*rise(-40,-44,z)*rise(-84,-81.8,z));
}
