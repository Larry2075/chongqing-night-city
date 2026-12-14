// © OpenStreetMap contributors (ODbL), ways 919616008/9. Distance is
// measured westward from the lower deck on BOTH bores. Unit drawings and
// portal widths are inferred. Preserve Wuhong and Qiantai's shared nodes.
import {archDeck} from './river-route.js';
import {rise} from './bank.js';
export const boreWidth=.981;
const axes=[
 [[-197.428,894.209],[-317.223,885.398]],
 [[-197.027,887.235],[-278.418,880.619],[-288.048,879.259],[-295.436,877.9],
   [-305.631,875.18],[-312.363,872.736],[-317.694,870.378],[-320.968,867.752]]
];
export function approachTubes(){
 return axes.map((line,index)=>{
   const west=!index,origin=line[0],start=archDeck(origin[0])-4.865;
   const stations=[0];
   for(let i=1;i<line.length;i++){
     const a=line[i-1],b=line[i];
     stations.push(stations.at(-1)+Math.hypot(a[0]-b[0],a[1]-b[1]));
   }
   const length=stations.at(-1),exit=length-(west?10.48:14.64);
   const inner=2.156,end=west?27.78465:25.58398;
   function axis(d){
     let k=1;
     while(k<stations.length-1&&d>stations[k])k++;
     const a=line[k-1],b=line[k],t=(d-stations[k-1])/(stations[k]-stations[k-1]);
     const x=a[0]+(b[0]-a[0])*t;
     // Make room for the concrete wing wall at the westbound exit.
     const taper=west?.818*rise(78,103,d)*rise(length,length-10,d):0;
     const z=a[1]+(b[1]-a[1])*t+taper;
     const f=Math.max(0,Math.min(d/length,1)),gain=west?f**3.54:f**3.33;
     const y=start+(end-start)*gain-(west?.17:.531)*Math.sin(Math.PI*f)**2;
     return [x,y,z];
   }
   function frame(d){
     const [x,y,z]=axis(d);
     const a=axis(d-.64),b=axis(d+.64),heading=Math.atan2(b[0]-a[0],b[2]-a[2]);
     const fx=Math.sin(heading),fz=Math.cos(heading);
     return {x,y,z,d,heading,fx,fz,at:(u,h=0,s=0)=>[x+fz*u+s*fx,y+h,z-fx*u+s*fz]};
   }
   const cuts=[0,inner,...stations.filter(s=>s>inner+.02&&s<exit-.02),exit,
     ...stations.filter(s=>s>exit+.02&&s<length-.02),length];
   const rows=[frame(0)];
   for(let i=1;i<cuts.length;i++){
     const a=cuts[i-1],b=cuts[i],n=Math.ceil((b-a)/(a>exit-13||b<12?.963:2.124));
     for(let j=1;j<=n;j++)rows.push(frame(a+(b-a)*j/n));
   }
   return {name:west?'对山立交 · 江北方向':'对山立交 · 南岸方向',index,west,axis,frame,rows,inner,exit,length};
 });
}

// Join only common nodes. The two carriageways follow independent vertical
// profiles and meet at the fork on the Qiantai side. This path is also used
// to run continuous traffic and end-to-end clearance tests.
export function lowerLinks(roads){
 const way=id=>roads.find(r=>r.sourcewayId===id).path.points;
 const [out,into]=approachTubes().map(t=>t.rows.map(f=>f.at(0)));
 const street=way(810851427);
 function join(...ways){
   const points=ways.shift().slice();
   for(const p of ways){
     const a=points.at(-1),b=p[0];
     if(!a||!b||Math.hypot(a[0]-b[0],a[2]-b[2])>.012||Math.abs(a[1]-b[1])>.006)
       throw Error('Disconnected lower level');
     points.push(...p.slice(1));
   }
   return points;
 }
 return [
   join(way(919616010),into.reverse(),way(919616007),way(1177468136),street.slice().reverse()),
   join(street,way(1177468135),way(919616006),out,way(1177468130),way(919616012))
 ];
}
