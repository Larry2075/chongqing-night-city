// Exercise every contiguous, rendered secondary road offline. This runs
// the game's steering, surface queries, suspension and collision response.
// No traffic is injected. Running both directions is a clearance test,
// including on one-way links. It is not a routing rule.
import {transportRoutes as roads,replacedByAvenue,streetSegment} from '../src/transport.js';
import {strict as assert} from 'node:assert';

function paths(){
const trips=[];
for(let r of roads){
 if(r.detail||replacedByAvenue(r)||r.path.length<.4)continue;
 let p=r.path.points,t,add=([x,y,z])=>t.push([x,y+.006,z]);
 for(let i=1;i<p.length;i++)if(streetSegment(r,p[i-1],p[i])){
  if(!t){t=[];trips.push({id:r.sourcewayId,name:r.name||'-',way:t,kind:r.bridge?'*':'.'});add(p[i-1]);}
  add(p[i])
 }else t=null;
}
// A few Y forks are encoded as two arms of the same way. Driving straight
// through their common node would require an instantaneous 120°–156°
// turn. Follow each arm onto the adjoining street in both directions.
const forks=[ [1172902892,736597541],[1177468131,736597508],[1338617461,1361964971],[1379109695,1379109687],[1177490189,919616013] ];
for(const [id,parent] of forks){
 let t=trips.find(t=>t.id===id);if(!t)continue;
 let r=roads.find(r=>r.sourcewayId===parent),p=r.path.points;
 let j=t.way.findIndex(([x,y,z])=>p.some(([a,b,c])=>Math.hypot(x-a,z-c)<.007));
 let [x,y,z]=t.way[j],i=p.findIndex(([a,b,c])=>Math.hypot(x-a,z-c)<.007)
 if(!j||i!==0&&i!==p.length-1)throw Error(id+' '+j+' '+i);
 let middle=(i===0?p:p.slice().reverse()).slice(1,6).map(([x,y,z])=>[x,y+.006,z]);
 trips.push({...t,way:middle.slice().reverse().concat(t.way.slice(j))});
 t.way=t.way.slice(0,j+1).concat(middle);
}
return trips;
}

export function exercise({trips,models}){
 function drive({way},model){
   const {g,m,car,mission,motor,simulate,angle}=cq;g.paused=false;g.save.model=model;car.choose(model);mission.warp('north');simulate(0,{});
   const [x,y,z]=way[0];
   let heading;
   for(const [u,h,v] of way.slice(1)){
     heading=Math.atan2(u-x,v-z);
     if(Math.hypot(u-x,v-z)>=1.81)break;
   }
   motor.park({x,y,z,heading});
   const abs=Math.abs,hypot=Math.hypot,clamp=a=>Math.min(1,Math.max(-1,a));
   let air=0,peak=0,off=0,where,ok=0,err=0,maxgrade=0;
   let j=0,dist=0;
   for(let k=0;k<Math.max(8600,way.length*20);k++){
     let near=100,vErr;
     for(let i=j;i<Math.min(j+5,way.length-1);i++){
       const [a,b,c]=way[i],[dx,dy,dz]=way[i+1].map((v,n)=>v-way[i][n]);
       const t=Math.min(1,Math.max(0,((m.x-a)*dx+(m.z-c)*dz)/(dx*dx+dz*dz)));
       const l=hypot(m.x-a-t*dx,m.z-c-t*dz)
       if(l<near-.0001){near=l;j=i;dist=(1-t)*hypot(dx,dz);vErr=abs(m.y-b-dy*t);}
     }
     err=Math.max(err,vErr);off=Math.max(off,near);maxgrade=Math.max(maxgrade,Math.abs(m.pitch))
     if(j===way.length-2&&dist<.85){ok=1;break;}
     let a=way[j+1],v=Math.abs(m.speed);
     let next=Math.min(4,v*.179+1.04)-dist;
     for(let i=j+1;i<way.length-1;i++){
       const b=way[i+1],l=hypot(b[0]-a[0],b[2]-a[2])
       if(next<l){a=b.map((w,i)=>a[i]+(w-a[i])*next/l);break}
       a=b;next-=l;
     }
     const goal=Math.atan2(a[0]-m.x,a[2]-m.z),e=angle(goal-m.heading);
     let speed=12;
     for(let i=j+1;i<=j+4&&i<way.length-1;i++){
       let q=way[i+1],p=way[i],az=Math.atan2(q[0]-p[0],q[2]-p[2]);
       speed=Math.min(speed,Math.sqrt(14.6/(abs(angle(az-m.heading))+.03)+(i-j-1)*48))
     }
     const turn=clamp(e*(model===2?4.26:3.26));
     motor.tick(.028,{gas:+(v<speed),turn,stop:+(v>speed+1.4)});
     if(m.impact>peak){peak=m.impact;where=[j,m.x,m.y,m.z]}
     air=Math.max(air,m.air);if((k>100&&v<.1)||off>3)break;
   }
   return [model,ok,off,err,air,peak,maxgrade,...where||[],...(ok?[]:[j,m.x,m.y,m.z])].map(u=>+u.toFixed(3))

 }
 return trips.flatMap(t=>models.map(m=>[t.id,t.name,t.kind,t.way.length,...drive(t,m)]));
}

export async function grid(ev){
 const trips=paths(),models=[0,1,2],fail=[];
 assert(trips.length>=948,'Missing street sections');
 let completed=0,maxDifference=0;
 for(const reverse of [false,true]){
   for(let i=0;i<trips.length;i+=24){
     const rows=trips.slice(i,i+24).map(t=>reverse?{...t,way:t.way.slice().reverse()}:t);
     const results=await ev(exercise,{trips:rows,models});
     for(const [id,name,kind,size,model,arrived,off,delta,air,impact,...extra] of results){
       if(!arrived||impact||air||!(delta<=.22)||!Number.isFinite(off))
         fail.push({id,name,kind,size,reverse,model,arrived,off,delta,air,impact,extra});
       else completed++;
       maxDifference=Math.max(maxDifference,delta);
     }
   }
   console.log('Roads',reverse?'reverse':'forward',trips.length,'×',models.length);
 }
 if(fail.length)console.error(fail.slice(0,16));
 assert.equal(completed,trips.length*2*models.length);
 return {completed,maxDifference};
}
