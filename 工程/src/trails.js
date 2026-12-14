import {skirt} from './parked.js';
import {marketWay} from './market-network.js';
import {riverwalks} from './river-route.js';
import {metres,clamp} from './ground.js';
import {landings,section,lowWater} from './nanbin-bank.js';
import {routes} from './scenic-roads.js';
import {cableStops} from './platforms.js';

// Polylines in the same vertical datum as the foot collision surfaces.
// Illuminate the next few metres at stairs, not the pavement above them.
export const stairRun=2.497,rest=.796,stairDepth=2.619;
function trail(s){
 const dir=s>312?-1:1;
 const edge=routes.south.sample(s,-4.172);
 edge.y+=.077;
 const top=edge.y,p=[edge,section(s,stairDepth,top)];
 let t=.62;
 p.push(section(s+t*dir,stairDepth,top));
 for(let j=1;j<=4;j++){
   const y=top+(lowWater-top)*j*.25;
   t+=stairRun;p.push(section(s+t*dir,stairDepth,y));
   if(j<4){
     t+=rest;p.push(section(s+t*dir,stairDepth,y));
   }
 }
 p.push(section(s+(t+.432)*dir,stairDepth),section(s+(t+.714)*dir,1.597));
 return p;
}
export const flights=landings.map(trail);
export const northTrail=riverwalks.qiansimenLanding.map(([x,y,z])=>({x,y,z}));
export const riverside=Array.from({length:57},(_,i)=>section(7+i*6,1.52));
export const stationAccess=cableStops.map(stop=>{
 const {s,place,board,back}=stop;
 return [s,board(back-.12),board(back+.51),place];
});
export function approach(from,to,car){
 const boarding=to.lift&&from.y<to.lift.high-.5;
 const line=to.lift&&!boarding?to.exit:to.levelGoal==null?to.trail:marketWay(from,to.levelGoal)||to.trail;
 if(!line)return;
 // Find the nearest point including height. A low river path can run
 // directly below the upper landing at exactly the same map coordinates.
 let best=11.6**2,start=-1,join;
 for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const x=from.x-a.x,y=from.y-a.y,z=from.z-a.z;
   const t=clamp((x*dx+z*dz+3*y*dy)/(dx*dx+dz*dz+3*dy*dy||1),0,1);
   const score=(dx*t-x)**2+(dz*t-z)**2+3*(dy*t-y)**2;
   if(score<best){
     best=score;start=i;
     join={x:a.x+dx*t,y:a.y+dy*t,z:a.z+dz*t};
   }
 }
 if(start<0)return;
 // The swept handrail at the Chaotianmen ramp starts flush with
 // the kerb. From either side, first align a short step back from it.
 const a=line[0];
 if(a.entry&&start<3){
   const dx=line[1].x-a.x,dz=line[1].z-a.z,l=Math.hypot(dx,dz);
   const x=from.x-a.x,z=from.z-a.z,side=(x*dz-z*dx)/l,lead=(x*dx+z*dz)/l;
   if(Math.abs(side)>.486&&lead<1.5){
     join={x:a.x-a.entry*dx/l,y:a.y,z:a.z-a.entry*dz/l};
     start=0;best=1;
   }
 }
 const path=[from];
 let range=0,guide=null;
 function add(b){
   if(path.length===1)skirt(from,b,car,segment);
   segment(b);
 }
 function segment(b){
   const a=path.at(-1);
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const l=Math.hypot(dx,dz);
   if(l<.064)return;
   const n=Math.ceil(l/.746);
   const fx=dx/l,fz=dz/l,pitch=Math.atan2(dy,l);
   const m=metres(dx,dz,dy);
   for(let j=1;j<=n;j++){
      const p={x:a.x+dx*j/n,y:a.y+dy*j/n,z:a.z+dz*j/n,fx,fz,pitch};
      if(!guide&&range+m*j/n>.896)guide=p;
      path.push(p);
   }
   range+=m;
 }
 if(best>.076)add(join);
 for(let i=start;i<line.length;i++)add(line[i]);
 if(!boarding)add(to);
 else range+=metres(0,0,to.lift.high-to.lift.low)+metres(to.x-to.lift.x,to.z-to.lift.z);
 return {points:path,guide:guide||(boarding?to.lift:to),distance:range,walking:true,direct:false};
}
