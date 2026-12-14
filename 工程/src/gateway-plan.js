import {levels} from '../data/site-survey.js';
import {routes,roadAt} from './scenic-roads.js';

// Local u follows the river façade, t runs inland along the public stair.
// All walkable layers and railings are generated from this same frame.
export const bearing=Math.atan(.388);
const c=Math.cos(bearing),s=Math.sin(bearing);
export function yard(u,t){return [312+c*u-s*t,155.96-s*u-c*t];}
export function point(u,y,t){return [312+c*u-s*t,y,155.96-s*u-c*t];}
export function local(x,z){return [(x-312)*c-(z-155.96)*s,-(x-312)*s-(z-155.96)*c];}
export function rect(a,t,b,v){return [yard(a,t),yard(b,t),yard(b,v),yard(a,v)];}
export const grade=levels.rafflesGrade,roof=levels.rafflesPodium;
export const stairWidth=6.36,first=.6,tread=.128,rise=(roof-grade)/144,run=18*tread,landing=.81;
export const last=first+8*run+7*landing;
export function stairLevel(t){
 const walk=Math.max(0,t-first),flight=Math.min(7,Math.floor(walk/(run+landing)));
 const steps=Math.min(18,1+Math.floor((walk-flight*(run+landing))/tread));
 return grade+rise*(flight*18+steps);
}

export function gatewayPlan(ring){
 const edge=(a,b,u)=>{
   const [x,t]=local(...a),[y,v]=local(...b);
   return yard(u,t+(v-t)*(u-x)/(y-x));
 };
 const half=stairWidth/2;
 const cut=[edge(ring[26],ring[27],half),yard(half,last),yard(-half,last),edge(ring[27],ring[28],-half)];
 const upper=[...ring.slice(0,27),...cut,...ring.slice(28)];
 // The forecourt meets the *actual* sloping front edge of Chaotianmen
 // Square. Matching vertices avoid a ribbon of daylight along the joint.
 const approach=[...ring.slice(26,31),edge([293,174],[330,159],-17.8),edge([293,174],[330,159],13.6)];
 const ground=[...ring.slice(0,27),approach[6],approach[5],...ring.slice(30)];
 // Inset the foundation locally for the riverside road. Subdivide the
 // setbacks on the bend so that a chord cannot cut across the verge.
 const basement=[];
 for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   if(i<14||i>=48){basement.push(a);continue;}
   const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.84);
   for(let j=0;j<n;j++){
     const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
     const {at,distance}=roadAt(x,z,7.15,routes.peninsula);
     if(distance>=4.48)basement.push([x,z]);
     else{
       const q=routes.peninsula.sample(at,4.48);
       basement.push([q.x,q.z]);
     }
   }
 }
 return {upper,approach,basement,cut,ground};
}
