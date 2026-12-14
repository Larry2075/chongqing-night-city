// The south lift opens toward Qiantai Road. Follow the actual two marked
// crossings rather than burying the river path under Fuxing Street.
// OSM ways 1380818579, 1380818553, 1380818547..49, 1380858141,
// 1381166540..43. Levels are a fit to the surrounding public road profiles.
export const commonGrade=9.428;
const y=commonGrade+.006;
export const fuxing=[
 [196,8.05,896],[195.632,8.05,908.136],[199.852,8.101,908.448],
 [200.04,8.12,906.373],[213.662,8.56,907.41],[213.432,8.56,909.753],
 [224.962,8.56,910.611],[225.168,8.56,908.339],[235.485,9.463,909.034],
 [235.568,9.463,907.554],[236.505,y,907.597],[241.291,y,907.841],
 [242.277,9.466,907.896],[243.068,9.466,908.576],
 [242.978,y,909.811],[242.763,y,912.428],
 [242.705,9.459,913.343],[242.65,9.447,914.081],
 [247.357,9.186,914.477],[247.283,9.186,915.433]
];
export const roadCrossing=i=>i===11||i===15;

// Court footprints 1380818545/46. The running loop and the garden steps
// are a playable interpretation within the mapped park (1177490191).
export const yaw=-.06527;
const c=Math.cos(yaw),s=Math.sin(yaw),cx=220.174,cz=905.244;
export const terrace=8.56;
export function court(u,v,h=0){
 return [cx+c*u+s*v,terrace+h,cz-s*u+c*v];
}
export function courtLocal(x,z){
 const dx=x-cx,dz=z-cz;
 return [c*dx-s*dz,s*dx+c*dz];
}
export const runBase=(x,z)=>8.29+.0327*(x-214.211)-.0139*(z-927.3);
export const trackRadius=9.748,courseHalf=7.27;
const endTurn=Math.PI*trackRadius;
export const circuit=2*endTurn+4*courseHalf;
export function lanePoint(s,off=0){
 const L=circuit/2,back=s>=L?-1:1,d=back<0?s-L:s;
 const a=Math.max(0,d-2*courseHalf)/trackRadius,r=trackRadius+off;
 const x=214.211+back*(a?courseHalf+Math.sin(a)*r:d-courseHalf);
 const z=927.3-back*Math.cos(a)*r;
 return [x,runBase(x,z),z];
}
export function parkRadius(x,z){
 return Math.hypot(Math.max(0,Math.abs(x-214.211)-courseHalf),z-927.3);
}
export function fieldClear(x,z,r){
 if(x<190||x>240||z<895||z>946)return true;
 if(Math.abs(parkRadius(x,z)-trackRadius)<r+1.28)return false;
 const [u,v]=courtLocal(x,z);
 if(u> -5-r&&u<12+r&&v> -3.76-r&&v<4.85+r)return false;
 return !(Math.abs(x-219.86)<1.04+r&&z>908-r&&z<918+r);
}
export const parkEntry=[[219.863,8.56,910.232],[219.863,runBase(219.863,917.552),917.552]];
export const plazaLevel=9.186;
