import {UNIT} from '../data/site-survey.js';
import {rise,lerp} from './bank.js';

// This is a working ground profile, not a surveyed benchmark. GLO-30 picks
// up a cluster of mall roofs east of the square. Fit the terrace to the
// lower surrounding streets, then descend toward the Cangbai Road level.
export const square={x:-61.508,z:-188.037,front:.6129,level:87.5*UNIT};
export function centralGrade(x,z){
 const west=rise(-35,-115,x);
 const high=square.level+west*.89*rise(-97,-157,x)-.78*rise(-227,-284,z);
 const low=UNIT*(58.4+17.4*rise(-29,-86,x));
 const crown=lerp(low,high,rise(-40,-164,z))+.03;
 // A nearly level turning platform at Bayi Street. Without this
 // transition the inner corner has three times the centreline grade.
 const d=(x-30.1)**2+(z+109.998)**2;
 return d<225?lerp(crown,26.545,.734*rise(15,0,Math.sqrt(d))):crown;
}
export function centralRelief(x,z,h){
 if(x< -219||x>101||z< -354||z> -37)return h;
 const s=rise(-219,-169,x)*rise(101,44,x)*rise(-354,-299,z)*rise(-37,-47,z);
 return lerp(h,centralGrade(x,z)-.055,s);
}

// OpenStreetMap pedestrian axes, WGS84. Short recentered ends meet the
// paved area of way 1358370847. The four streets are kept free of cars.
export const plazaArms=[
 // Minzu Rd 59146772
 [[-54.97,-179.48],[-48.83,-171.01],[-45.02,-165.75],[-29.98,-144.19],[-8.60,-116.62],[11.31,-90.70]],
 // Minquan Rd 59146776
 [[-67.12,-196.83],[-69.25,-199.83],[-82.70,-222.07],[-98.43,-246.54]],
 // Zourong Rd 59146715 and 589450449
 [[-71.20,-183.38],[-79.86,-179.26],[-92.24,-172.43],[-123.56,-156.03]],
 [[-51.47,-192.96],[-47.24,-195.49],[-28.43,-206.70]]
];
