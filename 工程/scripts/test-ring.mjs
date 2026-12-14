import {strict as assert} from 'node:assert';
import {transportRoutes} from '../src/transport.js';
import {routes} from '../src/scenic-roads.js';
import {fitUnderground} from '../src/ring-contact.js';
import {ringMesh} from '../src/ring-mesh.js';
import {ringSpot,ringRace} from '../src/ring-trip.js';
import {exercise} from './test-grid.mjs';

// Independent steering references. Read the design centre lines, all
// seven approach streets and both sides of each merge. Neither the
// collision lookup nor the vehicle position is mocked.
function clearance(roads){
 const trips=[];
  function range(a,b,fn){
   const n=Math.ceil(Math.abs(b-a)/1.41)
   return Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n))
  }
  function main(a,b,side=0){
   return range(a,b,s=>roads.ring.frame(s).at(side,.006))
  }
  function trunk(a,b,u){
   return range(a,b,s=>{let {x,y,z}=routes.crossing.sample(s,u);return [x,y+.03,z]})
  }
  function minor(id){
   return transportRoutes.find(q=>q.sourcewayId===id).path.points.map(([x,y,z])=>[x,y+.006,z])
  }
  function push(key,...parts){
   const way=[]
   for(const p of parts.flat()){
     const last=way.at(-1)
     if(last&&Math.hypot(last[0]-p[0],last[2]-p[2])<.11)continue
     way.push(p)
   }
   trips.push({id:trips.length,name:key,kind:'ring',way})
  }
  for(const u of [0,-.61,.61])push('main'+u,main(0,roads.ring.l,u))
  const local={hongIn:815777211,hongOut:1499800764,lin:588869947,chu:1375242603,tai:588869955}
  for(const [key,q]of Object.entries(roads)){
   if(key==='ring'||!q.frame)continue;
   const {entry,exit,l}=q;
   const a=entry?.highway?entry.b:entry?.a,b=exit?.highway?exit.a:exit?.b
   const core=q.rows.map(({a,b})=>a.map((v,i)=>(v+b[i])*.5+(i===1?.006:0)))
   const first=entry?(entry.highway?trunk(1111,1129.3,1.965):main(a-16,a+1.74,entry.side*.694)):minor(local[key])
   const last=exit?(exit.highway?trunk(1191.24,1208,2.04):main(b-1.75,b+15,exit.side*.694)):minor(local[key])
   push(key,first,core,last)
  }
 return trips;
}

export async function undergroundRuns(ev){
 const mesh=ringMesh();
 fitUnderground(mesh);
 const trips=clearance(mesh.ways),models=[0,1,2];
 const prior=await ev(()=>[cq.g.save.model,cq.g.paused]);
 let completed=0,maxStep=0;
 for(const reverse of [false,true]){
   const cases=trips.map(t=>reverse?{...t,way:t.way.slice().reverse()}:t);
   const rows=await ev(exercise,{trips:cases,models});
   for(const row of rows){
     const [id,name,kind,size,model,arrived,off,delta,air,impact]=row;
     assert(arrived&&off<.64&&delta<.04&&!air&&!impact,JSON.stringify({reverse,row}));
     maxStep=Math.max(delta,maxStep);completed++;
   }
 }
 assert.equal(completed,66);
 // Stop, leave the car and return. The overhead city must not push
 // the camera into first person or put the pedestrian on a roof.
 const stops=await ev(()=>{
   const {g,m,car,action,mission,paint,floor,person,simulate}=cq;
   const check=(v,msg)=>{if(!v)throw Error('Walking in tunnel '+msg);};
   g.paused=false;g.save.model=0;car.choose(0);
   let count=0;
   for(const s of [34,87,143,213,317,400,670,988,1111,1271,1345,1443]){
     mission.warp('ring',s);simulate(0,{});
     check(m.ring&&m.tunnel,s);
     action('KeyF');paint(.02,{});
     check(g.foot&&cq.walker.mesh.visible,s+' shoulder');
     check(floor.info(person.x,person.z,person.y).ring===m.ring,s+' level');
     check(g.shelter>.99,s+' rain');
     action('KeyF');simulate(0,{});
     check(!g.foot,s+' return');
     action('KeyE');simulate(0,{});
     check(g.aim.exit&&g.path.circuit&&!g.path.direct&&g.path.distance>0,s+' way out');
     count++;
   }
   return count;
 });
 // Continuous full circuit. Real clock integration, gates, vehicle
 // dynamics, NPCs and collision. Only the controller is synthetic.
  const route=[]
  for(let d=0;d<ringRace.stops.at(-1)+1;d+=.144){
    const {x,y,z}=ringSpot(d),q=route.at(-1)
    if(!q){route.push([x,y,z,d]);continue}
    let h=Math.hypot(x-q[0],z-q[2])
    if(h<.315)continue
    let n=Math.max(1,Math.round(h/.384))
    for(let j=1;j<=n;j++)route.push([x,y,z,d].map((v,i)=>q[i]+j/n*(v-q[i])))
  }
  const results=await ev(({route,speedLimit,prior})=>{
   const {g,m,car,mission,jobs,action,simulate,angle,floor:f,district:d}=cq;
   const job=jobs.find(j=>j.circuit),times=[]
   for(const model of [0,1,2]){
     g.paused=false;g.save.model=model;car.choose(model);
     mission.warp('ring');simulate(0,{});action('KeyE');simulate(0,{});
     if(!g.job||g.job.def!==job)throw Error('start');
     if(model===0){
       action('KeyR');simulate(0,{});
       if(g.job?.def!==job||g.job.started)throw Error('restart');
     }
     let s=0,impact=0,air=0,steps=0,err=0,progress=0,arrows=0,wrong=0
     const before=g.save.runs;
     for(;steps<16600&&g.job;steps++){
       let best=Infinity;
       for(let k=s,hi=Math.min(route.length,s+8);k<hi;k++){
         const [x,y,z]=route[k],delta=Math.hypot(m.x-x,m.z-z);
         if(delta<best){best=delta;s=k;}
       }
       err=Math.max(err,best)
       const v=Math.abs(m.speed),L=Math.max(3,Math.round(.528*v+2.21)),q=route[Math.min(route.length-1,s+L)];
       if(best>1.9)break
       const e=angle(Math.atan2(q[0]-m.x,q[2]-m.z)-m.heading),turn=Math.min(1,Math.max(-1,e*(model===2?4.33:3.65)));
       let speed=speedLimit;
       for(let i=2;i<=29&&s+i+4<route.length;i+=2){
         const a=route[s+i],b=route[s+i+4];
         const bend=Math.abs(angle(Math.atan2(b[0]-a[0],b[2]-a[2])-m.heading));
         speed=Math.min(speed,Math.sqrt(12.45/(bend+.013)+(i-2)*11.71));
       }
       simulate(.032,{turn,gas:+(v<speed),stop:+(v>speed+1.06)});
       air=Math.max(air,m.air);impact=Math.max(impact,m.impact)
       if(m.impact>.04||m.air>.1||v<.1&&steps>110)break
       if(g.path?.direct)wrong++;
       if(g.path?.next)arrows++;
       if(g.job)progress=Math.max(progress,g.job.index)
     }
     times.push({model,time:+(steps*.032).toFixed(1),distance:route[s][3].toFixed(1),impact,air,err,progress,arrows,wrong,done:g.save.runs-before,spot:[m.x,m.y,m.z,m.ring,m.station,m.speed,g.aim?.s].map(a=>a?.toFixed?a.toFixed(2):a)})
   }
   g.save.model=prior[0];car.choose(prior[0]);mission.warp('hongya');simulate(0,{});g.paused=prior[1];
   return times;
  },{route,prior,speedLimit:20.59})

 for(const r of results){
   assert(r.done===1&&r.progress===ringRace.stops.length-1&&r.arrows>0&&!r.wrong&&
     r.err<.63&&r.impact===0&&r.air===0&&r.time<ringRace.goal,JSON.stringify(r));
 }
 return {completed,maxStep,stops,times:results.map(r=>r.time),gates:ringRace.stops.length};
}
