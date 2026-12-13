// Stationing of the two mapped Jiabin Road carriageways in scene coordinates.
// The sharp bend east of the bridge splits into separate cantilevers.
import {levels,UNIT} from '../data/site-survey.js';

export const jiabinAxis=[
 [-301,-16.86],[-270,-15.84],[-240,-15.5],[-202,-15.91],[-163,-15.58],
 [-145.6,-15.21],[-127.1,-14.68],[-107.4,-11.5],[-88.3,-6.9],[-67.2,-1.2],
 [-48.7,3.62],[-39.44,5.50],[-2.46,18.10],[36.98,32.01],
 [58.2,43.22],[76.9,47.56],[87,50.96],[98.5,52.2],[108.5,51.47],
 [117.7,49.42],[128.8,44.11],[135,39.47]
];
export function profile(points,x) {
 let a=0,b=points.length-1;
 while(b-a>1){const m=(a+b)>>1;if(x>=points[m][0])a=m;else b=m;}
 const [ax,az]=points[a],[bx,bz]=points[b];
 return az+(bz-az)*Math.min(1,Math.max(0,(x-ax)/(bx-ax)));
}
export const jiabinZ=x=>profile(jiabinAxis,x);
export const jiabinGrade=x=>levels.jiabin+.025+1.12*Math.max(0,Math.min(1,(x-41)/141));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function rise(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}

// Rigid placement for the handmade wooden galleries. Streets and surveyed
// footprints already use map coordinates and must never be rotated again.
export const bankAngle=Math.atan(.346);
export const bankOffset=8.82;
const c=Math.cos(bankAngle),s=Math.sin(bankAngle);
export const onBank=(x,z)=>[c*x-s*z,bankOffset+s*x+c*z];
export function bankPoint([x,y,z]){
 const [u,v]=onBank(x,z);
 return [u,y,v];
}
export const localZ=(x,z)=>c*(z-bankOffset)-s*x;
export const daiRise=19*UNIT;
export const topLevel=x=>levels.cangbai+daiRise*rise(-26,-59,x);
// Heights are based on the reported ~40 m and ~60 m differences to the
// riverside road. The intermediate shape is modelled, not surveyed.
export const clifftopZ=x=>jiabinZ(x)-lerp(25.8,18.4,rise(-27,-73,x));
