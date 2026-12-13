import {geography as geo} from '../data/geography.js';
import {routes} from './scenic-roads.js';
import {rise} from './bank.js';

// The waterfront survey gives the road axis and the seasonal shoreline.
// Intersect each section with the actual bank, so the lower promenade
// follows the water at the hairpin, not a fixed offset from the upper road.
// Heights and the positions of flights are modelled, not surveyed.
export const landings=[35.175,162.475,273.025,333.325];
export const lowWater=2.674,front=.738,rear=3.178;
export const inGap=(d,margin=1.63)=>landings.some(s=>Math.abs(d-s)<margin);
export function section(s,d=1.82,h=lowWater){
  const q=routes.south.sample(s,-4.86);
  const bank=geo.lands.nanan;
  let l=20;
  for(let i=1;i<bank.length;i++){
    const a=bank[i-1],b=bank[i],x=a[0],z=a[1],u=b[0],v=b[1];
    if(Math.min(z,v)>q.z+21||Math.max(z,v)<q.z-21)continue;
    const dx=u-x,dz=v-z;
    const den=q.fx*dx+q.fz*dz;
    if(Math.abs(den)<.0001)continue;
    const t=((q.x-x)*q.fx+(q.z-z)*q.fz)/den;
    if(t<0||t>1)continue;
    const w=(q.x-x-t*dx)*q.fz-(q.z-z-t*dz)*q.fx;
    if(w>0&&w<l)l=w;
  }
  return {x:q.x+(d-l)*q.fz,y:h,z:q.z-(d-l)*q.fx,yaw:q.heading,l};
}
export function lowTerrace(x,z,height,distance){
  if(x<380||x>539||z< -520||z> -186||distance>5.36)return height;
  const t=rise(-520,-514,z)*rise(-186,-199,z)*rise(5.36,3.36,distance);
  return height-Math.max(0,height-lowWater+.187)*t;
}
