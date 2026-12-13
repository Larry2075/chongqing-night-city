import {bankPoint,bankAngle,bankOffset} from './bank.js';
import {coreHeight} from '../data/site-survey.js';

// The timber district has its own metre grid, rotated to the Jiabin shore.
// The four public decks share this plan with the beams and guide arrows.
// The links between them are an interpretation for walking the game world.
export const laneFloor=2.28,marketFloor=7.57,balconyFloor=19.13,cityFloor=27.456;
export const galleryYaw=Math.PI*.5-bankAngle;
export const along=(x,y,z)=>bankPoint([x,coreHeight(y),z]);
const c=Math.cos(bankAngle),s=Math.sin(bankAngle);
export const localX=(x,z)=>x*c+(z-bankOffset)*s;
export const localDepth=(x,z)=>-x*s+(z-bankOffset)*c;
export function visitor(x,y,z){
  const [a,b,d]=along(x,y,z);return {x:a,y:b,z:d};
}
const west=26.43,east=32.91;
const into=[[24.95,laneFloor,6.5],[24.95,laneFloor,3.45]];
function rise(x0,h,x1,y,z){
 const dx=x1-x0;
 return [[x0,h,z],[x0+dx*.447,(h+y)*.5,z],[x0+dx*.553,(h+y)*.5,z],[x1,y,z]];
}
const a=rise(west,laneFloor,east,marketFloor,3.45);
const b=rise(east,marketFloor,west,13.35,1.63);
const d=rise(west,13.35,east,balconyFloor,-.19);
const e=rise(east,balconyFloor,west,23.30,-2.01);
const f=rise(west,23.30,east,cityFloor,-3.83);

export const firstFlight=[...a,[33.8,marketFloor,3.45]];
export const middleFlight=[[33.8,marketFloor,1.63],...b,[25.43,13.35,1.63],[25.43,13.35,-.19],
  ...d,[33.8,balconyFloor,-.19]];
export const lastFlight=[[33.8,balconyFloor,-2.01],...e,[25.43,23.30,-2.01],[25.43,23.30,-3.83],
  ...f,[33.8,cityFloor,-3.83]];
export const cityEdge=[[33.8,cityFloor,-11.7],[32.5,cityFloor,-14.37],[31.8,cityFloor,-17.06]];
export const publicStairs=[...into,...firstFlight,...middleFlight,...lastFlight,...cityEdge];
const world=rows=>rows.map(([x,y,z])=>visitor(x,y,z));
export const snackTrail=world([...into,...firstFlight,[33.8,marketFloor,5.9],[20.16,marketFloor,5.9]]);
export const riverTrail=world([...into,...firstFlight,...middleFlight,[34.86,balconyFloor,-.19],
 [34.86,balconyFloor,4.05],[14.3,balconyFloor,4.05]]);
export const cityTrail=world(publicStairs);
