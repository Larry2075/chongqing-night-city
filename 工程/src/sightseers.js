import {art,park as civic,floor,terraces} from './guotai-plan.js';
import {at as wfc,angle,viewLevel} from './wfc-plan.js';
import {platformPoint,stationYaw} from './metro-plan.js';
import {point as mall,roof,grade,bearing} from './gateway-plan.js';
import {point as river,stairHeight} from './tidal-plan.js';
import {at,skyDeck} from './crystal-plan.js';
import {gateAt} from './chaotianmen.js';
import {square} from './central-grade.js';
import {levels} from '../data/site-survey.js';
import {jiabinZ} from './bank.js';

// Stay off stair landings used by the player, the lift doors and the
// responding areas of the benches. All coordinates are on walkable slabs.
const A=(x,z)=>[x,3.5,z],T=(x,z)=>[x,17.64,z];
const park=(x,t)=>mall(x,roof,t),court=(x,t)=>mall(x,grade,t);
const up=(u,v)=>at(u,skyDeck,v);
function step(i,u,v){
 const [x,z]=river(i,u,v);return [x,stairHeight(v),z];
}
export function sightseers(){
 const walks=[],stops=[];
 function path(a,b,gap=5.65,r=.207,inside=false){walks.push({a,b,gap,r,inside});}
 function watch(p,yaw,inside=false){stops.push({p,yaw,inside});}
 path(A(304,202.734),A(319,201.021),4.61);
 path(gateAt(-4.58,1.816),gateAt(4.551,1.816),4.13);
 path(A(334.02,189.3),A(335.36,199.15),5.71);
 path(A(285,190.12),A(292,196.17),5.31);
 path(court(-6.32,-15.26),court(6.62,-15.26));
 path(court(-1.001,-16.51),court(-1.001,-.81));
 path(park(.788,26.6),park(.788,57.61));
 path(park(-39.237,48.63),park(39.36,48.63),8.73);
 path(up(-44.19,.427),up(46.193,.427),9.55,.207,true);
 path(T(76.211,286.16),T(103.7,286.16),6.02);
 path(T(64,282.635),T(79.92,282.646));
 for(let i=0;i<4;i++){
   path(step(i,.154,.938),step(i,.636,.938),9.612,.121);
 }
 for(const x of [-10.07,3.93,17.37,25.15,-24.15,-30.41]){
    watch(up(x,3.664),bearing+.116*Math.sin(x*17.),true);
 }
 for(const u of [-13.34,9.34])watch(up(u,-3.49),bearing+3.28,true);
 watch(gateAt(-1.72,5.686),3.124);
 watch(gateAt(2.18,5.335),-2.57);
 watch(gateAt(-3.88,5.211),2.81);
 watch(A(284.916,197.726),-.697);
 watch(A(285.782,198.136),-.749);
 watch(A(330.293,203.36),.765);
 watch(A(333.734,200.719),.72);
 watch(A(317.34,206.54),.208);
 watch(A(318.147,206.594),.247);
 watch(A(314.107,200.842),-2.73);
 watch(step(1,.183,.284),.722);
 watch(step(3,.561,.64),-.31);
 watch(step(2,.843,.66),-.166);
 watch(step(2,.781,.928),3.46);
 watch(step(0,.614,.312),1.371);
 for(const dir of [-1,1]){
   watch(court(dir*3.94,-2.115),bearing+Math.PI+.34*dir);
   watch(park(dir*2.79,26.177),bearing+.227*dir);
   watch(park(dir*11.117,49.943),bearing+.27*dir);
   watch(T(92+dir*6.193,285.473),3.23+.22*dir);
   watch(T(92+dir*11.822,281.74),3.06);
 }
 watch(T(77.14,280.883),-2.814);
 for(const x of [-16.84,-9.152,4.451,8.241,12.416,16.582,-35.3,-55.27,-80.63]){
   watch([x,levels.jiabin+.004,jiabinZ(x)+4.668],x< -24?.94:-2.974);
 }
 for(const a of [.26,.39,1.11,1.29,1.41,2.66,3.73,4.796,5.355]){
   watch([square.x+7.583*Math.sin(a),square.level+.076,square.z+7.583*Math.cos(a)],a+Math.PI);
 }
 for(const s of [-1,1]){
   path(platformPoint(s*3.24,-21.25),platformPoint(s*3.24,22.55),8.39,.206,true);
   for(const t of [-17.931,-8.487,-3.06,.763,8.593,13.076,19.899]){
      watch(platformPoint(s*(2.24+.083*Math.sin(t)),t*s),stationYaw-s*1.63+.2*Math.sin(t),true);
   }
 }
 const room=(u,v)=>wfc(u,viewLevel,v);
 path(room(-5.33,-4.651),room(-5.33,5.173),6.041,.181,true);
 path(room(-4.315,-4.371),room(4.652,-4.371),6.623,.197,true);
 for(const [u,v,a] of [[-4.18,7.41,-.231],[-4.632,7.3,-.469],[7.423,3.641,1.534],[-7.347,-2.32,-1.645],[4.243,-7.283,3.223]])
    watch(room(u,v),angle+a,true);
 const museum=(x,z)=>art.point(x,z,floor),plaza=(x,z)=>civic.point(x,z,terraces(z));
 for(const s of [-1,1]){
    path(plaza(s*2.272,35.133),plaza(s*2.66,61.57),7.626,.174);
    path(plaza(s*2.834,16.04),plaza(s*3.57,23.281),6.241,.18);
    watch(plaza(s*3.451,31.866),civic.yaw-s*.254);
    watch(museum(-11.714,s*4.456),art.yaw+(s>0?.19:2.914),true);
    watch(museum(-7.516,s*1.879),art.yaw+1.484,true);
 }
 watch(museum(-8.648,-4.306),art.yaw+2.96,true);
 watch(museum(-14.282,2.019),art.yaw+2.062,true);
 path(museum(-14.53,-2.883),museum(-8.396,-2.881),6.782,.139,true);
 watch(museum(-24.891,2.642),art.yaw+1.82);
 watch(museum(-24.416,2.576),art.yaw+1.96);
 return {walks,stops};
}
