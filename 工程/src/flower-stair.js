import {routes} from './scenic-roads.js';

// An original walking route between the lower road and the flower beds.
// Widths and rises follow the game terrain. This is not a surveyed trail.
export const approach=623.8,lip=13.21,interval=2.197,rest=.514,half=.653;
const o=routes.north.sample(approach,-3.73);
export const apron=o.y+.077,bearing=o.heading-Math.PI*.5;
export const across=(d,u,y)=>[o.x-d*o.fz+u*o.fx,y,o.z+d*o.fx+u*o.fz];
export function localFlower(x,z){
 const a=x-o.x,b=z-o.z;return [-a*o.fz+b*o.fx,a*o.fx+b*o.fz];
}
const profile=[
 [-.231,9.146],[-.442,9.713],[-.806,10.278],[-1.436,11.034],
 [-2.067,11.797],[-2.698,12.559],[-3.328,13.322],[-3.959,14.104],
 [-3.161,15.094],[-2.21,16.1],[-1.259,17.106],[-.307,18.063],
 [.644,19.087],[1.595,20.122],[.665,20.982],[-.293,21.807],
 [-1.251,22.779],[-2.209,23.767],[-3.167,24.746],[-3.623,25.755],
 [-3.623,26.794],[-3.623,27.755],[-3.623,28.68],[-3.623,29.617]
];
export const [offset,top]=profile.at(-1),edge=lip+interval*profile.length,end=edge+2.689;
export function rows(){
 const out=[[0,0,apron,1],[lip,0,apron,1]];
 for(let i=0;i<profile.length;i++){
   const [u,y]=profile[i],[,a,h]=out.at(-1),d=lip+interval*(i+1);
   const steps=Math.ceil((y-h)/.0612);
   out.push([d-rest,u+(a-u)*rest/interval,y,steps],[d,u,y,1]);
 }
 return out;
}
export function bedClear(x,z,r){
 if(x< -218||x> -131||z<903||z>940)return true;
 const [d,u]=localFlower(x,z);
 if(d<-.12-r||d>end+r)return true;
 if(d>edge-.21-r)return Math.abs(u-offset)>3.35+r;
 if(d<lip)return Math.abs(u)>.967+r;
 const i=Math.min(profile.length-1,Math.floor((d-lip)/interval));
 const f=(d-lip)/interval-i,b=profile[i][0],a=i?profile[i-1][0]:0;
 return Math.abs(u-a-(b-a)*f)>.82+r*1.14;
}
export function walkUp(){
 const pts=rows().map(([d,u,y])=>across(d,u,y));
 pts.unshift(across(-1.132,0,o.y+.031),across(-.474,0,apron));
 pts.push(across(edge+.758,offset,top),across(edge+.758,offset-1.645,top));
 return pts.map(([x,y,z])=>({x,y,z}));
}
