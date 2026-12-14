import {UNIT,EAST_SCALE,NORTH_SCALE,coreHeight} from '../data/site-survey.js';
import {eastBridgeZ,qiansimenX} from './river-route.js';

// Surveyed axes are in different coordinate directions. Use horizontal
// ground metres for cable stations; keep rendered heights relative to
// the *road*, never to the bottom of the footing on the bank.
export function stayPlan(east){
 const line=east?eastBridgeZ:qiansimenX;
 const k=line(1)-line(0),stretch=Math.hypot(1,k);
 const ax=(east?1:k)/stretch,az=(east?k:1)/stretch;
 const ds=UNIT/Math.hypot(EAST_SCALE*(east?1:k),NORTH_SCALE*(east?k:1));
 const deck=east?23:coreHeight(27.25),height=(east?96.4:106)*UNIT;
 const top=deck+height;
 const half=east?4.7:4.8;
 const swivel=east?[332.84,486.29]:[140.31];
 const count=east?9:10;
 function frame(s,o=0,h=0){
   const x=east?s:line(s),z=east?line(s):s;
   return [x-az*o,deck+h,z+ax*o];
 }
 // Dongshuimen: 109 m clear at each mast, 80 m between the two
 // outermost stay feet over the centre of the channel. On Qiansimen
 // the first pick-up station is an estimate on the 16 m panel grid.
 const first=east?54.5:64;
 const pairs=Array.from({length:count},(_,i)=>{
   const rise=height-2.003-(count-1-i)*3.4*UNIT;
   return {rise,d:first+i*16};
 });
 const towers=swivel.map(s=>{
   const [x,,z]=frame(s);
   const anchors=pairs.flatMap(({rise,d})=>[-1,1].map(side=>{
     const along=s+ds*d*side;
     return {side,along,base:frame(along,0,.276),head:frame(s,0,rise)};
   }));
   return {s,x,z,anchors};
 });
 return {line,k,ax,az,stretch,ds,deck,height,top,half,pairs,towers,frame};
}
// 11.74 m between upper and lower chords in the standard section.
// The rail head, bracing and bearing shelf all move with the chord.
export const tieHeight=11.74*UNIT;
export const railDrop=tieHeight+.125;
export const pierDrop=tieHeight+.691;
