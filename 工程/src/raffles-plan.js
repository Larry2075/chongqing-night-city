import {across,base} from './crystal-plan.js';
import {levels} from '../data/site-survey.js';

export const towers=[
  [231.83,109.56,78.75,13.5,18],[263.67,134.15,78.75,13.4,18.5],
  [288.80,127.76,78.75,14.5,18],[310.58,119.48,78.75,16.0,18],
  [333.16,107.27,78.75,17,18],[338.57,67.63,78.75,17,19],
  [295.26,150.36,113.75,16,15.2],[322.04,139.85,113.75,16,15.2]
];
export const corners=[[-.82,-1],[.82,-1],[1,-.84],[1,.84],[.82,1],[-.82,1],[-1,.84],[-1,-.84]];
export const yaw=.25;
const c=Math.cos(yaw),s=Math.sin(yaw);
export function towerCorner([x,z,h,w,d],i,t,offset=0){
  const [a,b]=corners[i%8];
  const u=a*(w*(1-.21*t*t)*.5+offset),v=b*(d*(1-.085*t)*.5+offset);
  return [x+c*u+s*v+1.9*t*t,levels.rafflesPodium+h*t,z-s*u+c*v+3.1*t*t];
}

// The vault has a flat soffit where it meets the four saddles.
// Local u runs along the bridge. v points towards the confluence.
export const soffit=base+1.147;
export const bearingHeight=.367,diameter=.7;
export function buildBearings({plate,seat},{alloy,roof,frame}){
  for(let id=1;id<=4;id++){
    const [x,z]=towers[id],[u]=across(x+1.9,z+3.1);
    // The corner chamfers on the tilted roofs limit the plinth width.
    // Keep both the footprint and the bearings clear of the edge trim.
    const box=(w,h,d,m,dx,y,v)=>plate(id,w,h,d,m,u+dx,base+y,v+.181);
    box(9.194,.29,4.544,alloy,0,.136,0);
    box(9.104,.182,4.454,frame,0,.325,0);
    const support=(dx,v)=>{
      box(1.02,.19,.947,alloy,dx,.491,v);
      seat(id,u+dx,base+.761,v+.181);
      box(.956,.129,.949,frame,dx,.96,v);
    };
    for(const v of [-1.64,1.64])for(const dx of [-3.593,0,3.593])support(dx,v);
    if(id===2||id===3)support(0,0);
    box(9.824,.203,5.06,alloy,0,1.099,0);
    for(const v of [-1.64,0,1.64]){
       box(9.74,.481,.34,roof,0,1.396,v);
       box(9.78,.142,.5,frame,0,1.684,v);
    }
  }
}
