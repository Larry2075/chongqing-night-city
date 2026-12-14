// Two adjacent cadastral footprints. The theatre is aligned with its
// shared wall. The public terraces follow the long axis of the mall.
import {frame} from './local-frame.js';
export const art=frame(-57,-80,-.358),park=frame(-105,-157,.433);
export const bore=frame(-91.025,-108.318,Math.atan2(13.901,18.705));
export const gap=1.697,soffit=31.779;
export const floor=32.734,low=30.761;
export const foot=27.437,from=-34.109,mid=15.013,outer=15.956;
export const steps=15,tread=.114,landing=.433,flights=6;
export const stride=steps*tread+landing,top=from+stride*flights-landing;
export const first=-36.391,last=-18.881,inner=13.496;
export const rise=(floor-foot)/(steps*flights);
export function flightHeight(t){
 const run=Math.max(0,t-from),i=Math.floor(run/stride);
 return i>=flights?floor:t<from?foot:foot+rise*(i*steps+Math.min(steps,1+Math.floor((run-i*stride)/tread)));
}
export const parks=[5.16,13.95,23.984,33.237],count=8,nosing=.134;
export function terraces(t,continuous=false){
 let n=0;
 for(const at of parks){
   if(t<at)break;
   const d=(t-at)/nosing;
   n+=Math.min(count,continuous?d:1+Math.floor(d));
 }
 return low+(floor-low)*n/(count*parks.length);
}
export const arrival=art.site(-22.39,.152,floor);
export function museumWalk(){
 const near=art.site,path=[near(-35.713,16.957,27.417),near(-35.605,mid,foot),near(from,mid,foot)];
 for(let i=0;i<flights;i++){
   const x=from+i*stride+steps*tread,y=foot+(i+1)*steps*rise;
   path.push(near(x,mid,y),near(x+landing,mid,y));
 }
 return [...path,near(-20.143,mid,floor),near(-20.143,11.381,floor),near(-22.39,10.487,floor),arrival];
}

// Each garden is wholly on one landing. The steps and the passage
// below it stay clear of the seats and the round tree crowns.
export const gardens=[
 [-7.432,1.918,4.21],[7.528,1.918,4.21],
 [-6.263,9.95,5.81],[6.274,9.95,5.81],
 [-6.772,19.462,6.128],[6.846,19.462,6.128],
 [-6.371,28.814,6.212],[6.476,28.814,6.212],
 [-5.959,38.814,5.313],[6.476,38.814,5.313],
 [-5.746,50.842,8.781],[6.56,50.842,8.781],
 [-5.791,60.82,4.341],[5.592,60.82,4.341]
];
export function plazaSeat([u,v]){
 const s=Math.sign(u);
 return {...park.site(u-s*.852,v,terraces(v)),yaw:park.yaw-s*Math.PI/2,street:true,place:'国泰广场'};
}
