import {elevation,UNIT} from '../data/site-survey.js';
import {lerp,rise} from './bank.js';

// Endpoints of OSM ways 129498052 and 1499802147 in the survey frame.
// Model platform levels and the hanging curve are approximate. They are
// deliberately separate from the 1166 m ride length given by the operator.
export const ropeAxis={
 x:139.949,z:-168.248,dx:371.048,dz:-197.382,
 north:elevation(267),south:elevation(225),length:Math.hypot(371.048,197.382)
};
const {x,z,dx,dz,north,south,length}=ropeAxis;
const fx=dx/length,fz=dz/length;
export const ropeYaw=Math.atan2(-fz,fx);
export function ropePoint(t,track=0,side=0,out={}){
 out.x=x+dx*t+.645*track-fz*side;
 out.z=z+dz*t+1.15*track+fx*side;
 const u=Math.min(1,Math.max(0,(t*length-9)/(length-15)));
 out.y=lerp(north,south,u)-4*UNIT*27*u*(1-u);
 return out;
}
export function ropeProgress(seconds){
 // Opposing cabins, with a short dwell and 8 s acceleration/deceleration.
 const duration=204,dwell=14,ramp=8;
 const phase=(seconds+115)%(2*(duration+dwell));
 const back=phase>=duration+dwell;
 let t=Math.min(duration,phase%(duration+dwell));
 const reverse=t>duration*.5;
 if(reverse)t=duration-t;
 const p=(t<=0?0:t<ramp?t*t/(2*ramp):t-ramp*.5)/(duration-ramp);
 return reverse!==back?1-p:p;
}
// The northern station terrace is below the DSM rooftop returns. The
// steep descent immediately east of Xinhua Road must leave room for the line.
export function xinhuaSlope(px,pz,h){
 const u=(px-x)*fx+(pz-z)*fz,v=-(px-x)*fz+(pz-z)*fx;
 if(u< -34||u>129||Math.abs(v)>28)return h;
 const bench=north-2.39-3.65*rise(1,25,u)-6.93*rise(17,72,u);
 const weight=rise(-34,-9,u)*rise(129,61,u)*rise(28,8,Math.abs(v));
 return lerp(h,Math.min(h,bench),weight);
}
// Only inferred heights in the surveyed cable corridor are capped. OSM
// heights and explicit level counts elsewhere remain unchanged. Two wrong
// high-rise estimates are replaced by station bases, with open bays above.
const clearance=new Map([
 ['7b2d2559-adce-4df1-be75-9c587e91aac4',2],['0eb97d3d-726d-4850-974d-394f32cffa2d',1],
 ['0a541970-5273-482f-a27f-30dc20dcd932',3],['2fc56300-206c-475a-885e-4470e16d4bcf',3],
 ['69bec7e7-4005-4a1b-b740-8293f749674c',2],['4cd3e648-c0bd-4e7e-8181-b11340267760',3],
 ['2498a9cd-56b5-4689-baef-b21144c88f98',4],['ca5dd25d-1165-49fc-8b36-5b2ebf378c68',3],
 ['c14b65c3-f5a8-4bac-a684-bf3a66a961e1',5],['03031b72-aae3-42fd-92bf-8a131c1b134b',6],
 ['ca7147cc-1dbf-48c5-a0ba-aac8f658d3ef',4],['d0c92899-9532-4cb9-8844-a4a69702a9c2',4],
 ['ef27afea-16b2-4a35-9fcb-2923f0435ce2',5],
 ['020cf43e-676d-4eb9-8cbd-fd8978a5e104',6],['3a82e76d-4c9f-4b33-93dc-f18bbaa876d5',5]
]);
export function beneathCable(id,base,meters){
 if(String(id)==='584370214'||String(id)==='584370215'){
   const floor=String(id)==='584370214'?north:south;
   return Math.max(.6,(floor-base-.09)/UNIT);
 }
 const floors=clearance.get(id);
 return floors?Math.min(meters,3.25*floors):meters;
}

// Track the red car from the river side. Tuck the camera into the line
// itself where the cabins pass between houses and through the station bays.
export function ropeCamera(sec,out={}){
 const t=ropeProgress(sec),q=ropePoint(t,1,0,out);
 const along=Math.atan2(dx,dz);
 const left=rise(.34,.478,t),right=rise(.713,.87,t);
 const angle=lerp(lerp(along,3.13,left),along+Math.PI,right);
 const distance=5.39;
 q.x+=Math.sin(angle)*distance;q.z+=Math.cos(angle)*distance;
 q.y+=1.481;q.yaw=angle;q.pitch=-.093;
 return q;
}
