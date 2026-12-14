import {fuxing,fieldClear} from './fuxing-plan.js';

// Centre lines of the two foot approaches, in the same projected frame as
// the bridge. OpenStreetMap ways 1466213511, 1466663822, 1466213499,
// 1466213512, 1466213498, 1328811290..95 and 1466663824. Intermediate
// landings and vertical profiles are estimates. The fourth number is the
// number of risers ENDING at a point. The collision plane follows their noses.
export const gate=[[311.426,9.19,-130.968],[312.256,9.19,-128.528]];
export const gateRoad=1344.52;
export const dongWest=[
 [276.884,16.633,-132.968],[278.38,16.633,-133.277],
 [282.413,14.63,-133.217,34],[283.293,14.63,-133.269],
 [287.793,12.442,-133.967,37],[288.735,12.442,-134.113],
 [292.814,10.381,-134.728,35],[293.578,10.381,-134.556],
 [295.45,9.352,-134.138,18],[296.071,9.352,-136.473],
 [303.462,9.164,-135.051],[302.518,10.903,-131.278,30],
 [302.291,11.124,-124.767],[307.559,10.381,-125.408,13],
 [310.572,10.044,-127.409],[308.975,9.891,-130.909],
 [308.856,9.19,-134.39,12],[309.975,9.19,-134.763],...gate,
 [314.979,9.16,-124.157],[315.258,9.16,-121.108],
 [319.19,7.674,-122.285,26],[322.203,7.216,-124.445,8],
 [324.672,7.011,-122.404],[326.197,7.011,-122.889],
 [332.744,7.011,-124.972],[335.168,7.011,-125.743],
 [336.283,5.254,-122.036,30],[336.554,5.254,-121.137],
 [337.666,3.5,-117.431,30],[335.967,3.5,-116.874]
];
export const dongEast=[[557.734,15.08,-200.976],[556.212,15.08,-200.519]];
// Four flights with level landings on the escarpment at Longmenhao.
{
 const rest=.54/Math.hypot(12.536,3.759),run=(1-rest*3)/4;
 for(let i=1;i<=4;i++){
   const f=i*run+(i-1)*rest,y=15.08-i*1.675;
   const at=(k,steps)=>[556.212-k*12.536,y,-200.519+k*3.759,steps];
   dongEast.push(at(f,28));
   if(i<4)dongEast.push(at(f+rest,0));
 }
}
dongEast.push([543.967,8.38,-195.643],[544,8.05,-191]);

// The lane from the bridge landing shares node 292.814/-134.728.
// The gate uses OSM attraction 14067600701. Door scale, forecourt and
// stairs are a playable interpretation of the slope.
export const hallYaw=Math.atan2(10.016,21.652),hallY=12.802;
export function hallPoint(u,h,v){
 const c=Math.cos(hallYaw),s=Math.sin(hallYaw);
 return [287.863+u*c+v*s,hallY+h,-149.355-u*s+v*c];
}
export function hallCoords(x,z){
 const c=Math.cos(hallYaw),s=Math.sin(hallYaw);
 return [(x-287.863)*c-(z+149.355)*s,(x-287.863)*s+(z+149.355)*c];
}
export const hallApproach=[
 dongWest[6].slice(0,3),[292.995,10.381,-135.795],
 [293.691,11.958,-139.066,27],[294.324,11.958,-139.74],
 [294.842,11.958,-140.639],hallPoint(0,-.641,5.809),
 hallPoint(0,-.641,4.781),[...hallPoint(0,0,3.248),11],
 hallPoint(0,0,2.04),hallPoint(0,0,-2.37),
 hallPoint(.363,.11,-5.563),hallPoint(.112,.23,-11.259),
 hallPoint(-.382,.332,-14.728),hallPoint(.926,.431,-17.313),
 hallPoint(1.261,.528,-20.462),hallPoint(0,.612,-22.344)
];
export const hallMarker=5;

// OSM 866088554 and 866088555 meet on the wall at node 8072620704.
// Keep the mapped centre of the stair and trim its road end at the kerb.
// Intermediate treads, grades and the two short detours that clear the
// raised entrance pavilion are modelled. No step extends into a live lane.
const junction=[288.024,8.875,-177.743];
export const wallStation=1411.68;
export const wallSteps=[
 [291.293,6.911,-179.262],[290.031,7.928,-178.675,17],
 [289.756,7.928,-178.548],[288.601,8.875,-178.011,16],junction
];
const G=hallPoint;
export const wallEast=[
 junction,[292.883,9.278,-166.592],[294.837,9.427,-162.106],
 [297.166,10.101,-155.264],[297.309,10.316,-153.633],
 [296.608,10.47,-152.817], [...G(5.972,-.718,.556),28],G(5.018,-.718,.556),
 G(5.018,-.718,2.769),G(4.263,-.718,2.769),[...G(3.029,0,2.769),12],
 G(1.676,0,2.769),G(0,0,2.769)
];
export const gateLane=[
 wallEast.at(-1),G(-1.676,0,2.769),G(-2.924,0,2.769),
 [...G(-4.292,.912,2.769),16],G(-5.018,.912,2.769),
 G(-5.018,.912,.51),G(-5.891,1.215,.51),
 [...G(-9.874,2.391,.51),21],G(-10.68,2.391,.51),[274.956,16.276,-142.801,16]
];
export const wallWest=[
 junction,[287.576,8.875,-178.598],[286.652,9.527,-180.362,11],[286.314,9.527,-181.008],
 [284.283,10.283,-184.884,13],[283.467,10.329,-186.442],
 [282.484,10.73,-187.394,7],[281.365,10.864,-187.984],
 [277.334,12.054,-186.151,21],[276.434,12.054,-185.742],
 [272.165,13.299,-183.802,22],[271.271,13.299,-183.395],
 [267.711,14.421,-181.776,20],[266.4,14.613,-181.776],
 [264.904,14.861,-182.001],[263.876,14.963,-182.409],[262.565,15.19,-182.545],
 [257.401,16.357,-179.813,20],[256.365,16.357,-179.265],
 [251.606,17.706,-176.747,23],[250.571,17.706,-176.199],[246.293,18.809,-173.936,19]
];
export const wallPaths=[wallSteps,wallEast,gateLane,wallWest];

// Reject the entire tree (roots, bole and crown), not just the leaves.
// Otherwise the shrub layer closes the old gate at pedestrian eye level.
const footpaths=[dongWest,dongEast,fuxing,hallApproach,...wallPaths];
export function dongClear(x,z,r){
 if(!fieldClear(x,z,r))return false;
 if(!((x>242&&x<345&&z> -196&&z< -110)||(x>537&&x<564&&z> -207&&z< -184)||(x>190&&x<253&&z>888&&z<922)))return true;
 for(const path of footpaths){
   for(let i=1;i<path.length;i++){
     const a=path[i-1][0],b=path[i-1][2],dx=path[i][0]-a,dz=path[i][2]-b;
     const l=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
     const clearance=r+(path===hallApproach&&i>=6&&i<=9?4.8:path===dongWest&&i>=16&&i<=20?1.209:.79);
     if((x-a-l*dx)**2+(z-b-l*dz)**2<clearance*clearance)return false;
   }
 }
 return true;
}
