import {visitor,marketFloor,balconyFloor,cityFloor,laneFloor,cityTrail,firstFlight,middleFlight,snackTrail,riverTrail} from './market-route.js';

// A traveller halfway up a switchback can change destinations. Attach
// only to the nearest storey, then trace the unique path through the
// landings. Never project straight down onto the street below a balcony.
const fromStreet=2+firstFlight.length;
const landing4=cityTrail[fromStreet-1],landing9=cityTrail[fromStreet-1+middleFlight.length];
const gate=visitor(33.79,cityFloor,-5.382);
export const terraceAccess=[cityTrail.at(-1),cityTrail.at(-2),cityTrail.at(-3),gate];
const fourth=[landing4,...snackTrail.slice(fromStreet),visitor(-22.46,marketFloor,5.9)];
const ninth=[landing9,...riverTrail.slice(fromStreet+middleFlight.length),visitor(-18.19,balconyFloor,4.05)];
const pavement=[cityTrail[0],visitor(-26.85,laneFloor,5.916)];
const upper=terraceAccess[1];
const upperWalk=[upper,visitor(30.03,cityFloor,-16.599),visitor(28.76,cityFloor,-18.16),
 visitor(23.79,cityFloor,-20.),visitor(17.79,cityFloor,-21.21),visitor(2.21,cityFloor,-21.02),visitor(-14.93,cityFloor,-21.13)];
export const marketWalks=[[...cityTrail.slice(0,-3),gate,...cityTrail.slice(-3)],fourth,ninth,pavement,upperWalk];
const ends=[snackTrail.at(-1),riverTrail.at(-1),gate];
const index=new Map(),points=[],toward=[];
for(const walk of marketWalks){
   for(const v of walk)if(!index.has(v)){index.set(v,points.length);points.push(v);}
}
for(const end of ends){
   const links=new Int8Array(points.length).fill(-1);
   const goal=index.get(end);links[goal]=goal;
   let changed=true;
   while(changed){
      changed=false;
      for(const walk of marketWalks)for(let i=1;i<walk.length;i++){
         const a=index.get(walk[i-1]),b=index.get(walk[i]);
         if(links[a]>=0&&links[b]<0){links[b]=a;changed=true;}
         if(links[b]>=0&&links[a]<0){links[a]=b;changed=true;}
      }
   }
   if(links.includes(-1))throw Error('Disconnected Hongya path');
   toward.push(links);
}
export function marketWay(from,which){
 const link=toward[which];
 let best=11.6*11.6,at=-1,prev;
 for(let i=0;i<points.length;i++){
    const j=link[i];if(i===j)continue;
    const a=points[i],b=points[j];
    const x=from.x-a.x,y=from.y-a.y,z=from.z-a.z;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const t=Math.min(1,Math.max(0,(dx*x+dy*y*3+dz*z)/(dx*dx+dy*dy*3+dz*dz)));
    const d=(x-dx*t)**2+3*(y-dy*t)**2+(z-dz*t)**2;
    if(d<best){best=d;prev=i;at=j;}
 }
 if(at===-1)return;
 const line=[points[prev],points[at]];
 while(link[at]!==at){at=link[at];line.push(points[at]);}
 return line;
}
