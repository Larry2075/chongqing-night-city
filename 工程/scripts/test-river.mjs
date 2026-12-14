import {strict as assert} from 'node:assert';
import {slipPath,slipStart,slipEnd} from '../src/shore-cut.js';
import {routes} from '../src/scenic-roads.js';
import {pathSampler,transportRoutes as rows,riverPaths} from '../src/transport.js';
import {exercise} from './test-grid.mjs';

// Drive across the road-bore joints instead of testing each way in
// isolation. The reverse pass is solely a clearance and steering probe.
export async function riverRuns(ev,all=true){
 const paths=riverPaths(),models=[0,1,2];
 const prior=await ev(()=>[cq.g.save.model,cq.g.paused]);
 const trips=all?await landings(ev):[];
 if(all)for(const [id,path] of paths.entries()){
   for(const u of [0,-.61,.61]){
     const way=path.points.map(([x,y,z],i,a)=>{
       const p=a[Math.max(0,i-1)],q=a[Math.min(a.length-1,i+1)];
       const yaw=Math.atan2(q[0]-p[0],q[2]-p[2]);
       return [x+u*Math.cos(yaw),y+.006,z-u*Math.sin(yaw)];
     });
     trips.push({id,name:'朝天门隧道',way,kind:String(u)});
     trips.push({id,name:'朝天门隧道',way:way.slice().reverse(),kind:u+' reverse'});
   }
 }
 let tests=0,peak=0;
 if(all)for(const row of await ev(exercise,{trips,models})){
   const [,,,,,ok,off,delta,air,hit]=row;
   assert(ok&&off<.47&&delta<.13&&!air&&!hit,JSON.stringify(row));
   peak=Math.max(peak,delta);tests++;
 }
 const samples=paths.map(p=>{
   const route=[];
   for(let s=0;s<p.length;s+=.4)route.push(p.sample(s).p);
   return route;
 });
 const times=await ev(({samples,prior})=>{
   const {g,m,car,mission,jobs,action,simulate,angle}=cq;
   function check(v,what){
     if(!v)throw Error('River passages '+what+' '+JSON.stringify([
       g.job?.def.id,m.name,g.job?.index,m.x,m.y,m.z,m.air,m.impact,m.speed,
       cq.neighbors.filter(o=>Math.hypot(o.x-m.x,o.z-m.z)<4).map(o=>[o.id,o.x,o.y,o.z,o.speed])]));
   }
   const times=[];
   for(const job of jobs.filter(j=>j.river))for(const model of [0,1,2]){
     const route=samples[job.pathIndex];
     g.paused=false;g.save.model=model;car.choose(model);
     mission.warp(job.id);simulate(0,{});
     check(g.interact.includes(job.name),'start prompt');
     action('KeyE');simulate(0,{});
     check(g.job?.def===job&&g.path?.river&&g.aim.river,'trigger');
     if(!model){action('KeyR');simulate(0,{});check(g.job?.def===job&&!g.job.started,'retry');}
     let steps=0,s=Math.round(job.s/.4),lit=0;
     const before=g.save.runs,count=g.save.records[job.id]?.times||0;
     for(;steps<4400&&g.job;steps++){
       let best=Infinity;
       for(let k=s;k<Math.min(route.length,s+8);k++){
         const [x,,z]=route[k],err=Math.hypot(m.x-x,m.z-z);
         if(err<best){best=err;s=k;}
       }
       const v=Math.abs(m.speed),q=route[s+Math.round(2.81+.492*v)];
       check(q&&best<1.23,'veer');
       let speed=16.37;
       for(let i=2;i<=27;i+=3){
         const a=route[s+i],b=route[s+i+4];if(!a||!b)break;
         const bend=Math.abs(angle(Math.atan2(b[0]-a[0],b[2]-a[2])-m.heading));
         speed=Math.min(speed,Math.sqrt(11/(bend+.02)+(i-2)*11.5));
       }
       for(const o of cq.neighbors){
         const x=o.x-m.x,z=o.z-m.z,f=o.fx*m.fx+o.fz*m.fz;
         const d=x*m.fx+z*m.fz,l=Math.abs(x*m.fz-z*m.fx);
         if(d<0||d>18||l>o.w+.477||Math.abs(o.y-m.y)>.9||f<.34)continue;
         speed=Math.min(speed,Math.max(0,o.speed*f+(d-o.len-2.86)*1.79));
       }
       const e=angle(Math.atan2(q[0]-m.x,q[2]-m.z)-m.heading);
       const turn=Math.max(-1,Math.min(1,e*(model===2?4.12:3.51)));
       simulate(.032,{turn,gas:+(v<speed),stop:+(v>speed+.76)});
       if(m.tunnel&&m.name.includes(job.to))lit++;
       check(!m.air&&!m.impact,'contact');
       if(g.path)check(g.path.river&&Number.isFinite(g.path.distance),'navigation');
     }
     check(!g.job&&g.save.runs===before+1&&g.save.records[job.id]?.times===count+1&&lit>100,'finish '+[model,lit,steps]);
     times.push(+(steps*.032).toFixed(1));
   }
   g.save.model=prior[0];car.choose(prior[0]);mission.warp('hongya');simulate(0,{});g.paused=prior[1];
   return times;
 },{samples,prior});
 assert.equal(times.length,6);
 return {tests,peak,times};
}
// Follow traffic through the split and back onto the real quay lanes.
// Probe the bus envelope in both lanes, including its front and rear.
async function landings(ev){
 const f=slipPath(rows,pathSampler),tracks=[],tests=[]
 for(let i=0;i<2;i++){
  const way=[]
  for(let s=slipStart+11;s>=slipEnd-12;s-=.19){
    let q=routes.peninsula.sample(s,-(i?1.89:.625))
    if(s<slipStart&&s>slipEnd)f(s,i,q)
    else{q.fx*=-1;q.fz*=-1;q.pitch*=-1}
    const {x,y,z,fx,fz,pitch}=q
    tests.push([x,y,z,fx,fz,pitch,s,i])
    if(way.length===0||Math.hypot(x-way.at(-1)[0],z-way.at(-1)[2])>1.8)way.push([x,y+.006,z])
  }
  tracks.push({id:i,name:'along',kind:'slip',way})
 }
 const diff=await ev(tests=>{
  const {district:d,floor:f}=cq,solid=[],high=[],tyre=[],mid=[];
  for(let [x,y,z,fx,fz,pitch,s,i] of tests){
   let Y=f.level(x,z,y,false,.22)
   if(Y==null||Math.abs(Y-y)>.129)mid.push([i,s,x,y,z,Y])
   for(let u of [-.928,-.602,0,.602,.928]){
     let a=x+u*fx,b=z+u*fz,h=y+u*Math.tan(pitch)
     if(d.blocked(a,h+.36,b,.361))solid.push([i,s,u,a,h,b])
     if(d.blocked(a,h+1.012,b,.362))high.push([i,s,u,a,h,b])
     for(let side of [-.255,.255]){
       const X=a+fz*side,Z=b-fx*side,G=f.level(X,Z,h,false,.19);
       if(G==null||Math.abs(G-h)>.096)tyre.push([i,s,u,X,h,Z,G])
     }
   }
  }
  return Object.entries({solid,high,tyre,mid}).map(([k,a])=>[k,a.length,...[a[0],a.at(-1)].map(o=>o?.map(n=>n==null?null:+n.toFixed(3)))])
 },tests)
 for(const result of diff)assert.equal(result[1],0,JSON.stringify(result));
 for(let t of riverPaths()){
  let i=tracks.length-2,r=routes.peninsula,c=t.points,points=[]
  let inv=i?1:-1
  const p=k=>{let{x,y,z}=r.sample(k,inv*1.26);return [x,y+.025,z]}
  let first=i?769.72:1463.64,end=i?1459.194:769.33
  for(let s=first-inv*32;inv*(s-first)<-1;s+=2*inv)points.push(p(s))
  points.push(...c.map(([x,y,z])=>[x,y+.006,z]))
  for(let s=end+2*inv;inv*(s-end)<38;s+=2*inv)points.push(p(s))
  tracks.push({id:i,name:'primary',kind:'river',way:points})
 }
 return tracks;
}
