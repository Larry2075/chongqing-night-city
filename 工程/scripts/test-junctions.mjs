// Interchange tests replay the collision and suspension steps in the
// offline browser, using the surveyed paths as look-ahead targets.
import {transportRoutes as tr} from '../src/transport.js';
import {routes as r} from '../src/scenic-roads.js';
import {walkway,northEdges} from '../src/ramp-layout.js';
import {corners} from '../src/bridge-aprons.js';
import {slipLine,slipPoint} from '../src/dong-merge.js';
import {stayPlan} from '../src/twin-plan.js';
import {riverwalks} from '../src/river-route.js';
import {strict as assert} from 'node:assert';
export async function junctions(ev){
 const home=await ev(()=>[cq.g.save.model,cq.m.id]);
 let merges=0,walks=0;
 for(let id of [345984418,345984424,39933918,43546530,176330525,533423647,533423652]){
 const t=tr.find(w=>w.sourcewayId===id),p=t.path.points,q=r.crossing,reverse=[345984424,39933918,533423652].includes(id);
 const start=reverse?p[0]:p.at(-1),m=q.nearest(start[0],start[2]),a=q.sample(m),offset=(start[0]-a.x)*a.fz-(start[2]-a.z)*a.fx;
 const k=Math.sign(offset),more=[];
 for(let i=1;i<=24;i++){
   const u=q.sample(m+(reverse?-1:1)*k*i,offset+(k*(id===176330525||id===39933918||id===43546530?2.37:1.892)-offset)*Math.min(i/15,1))
   more.push([u.x,u.y+.03,u.z])
 }
 let points=p.map(([x,y,z])=>[x,y+.006,z])
 if(id===43546530||id===176330525)points=points.slice(-18)
 if(id===533423647)points=points.slice(-22)
 if(id===39933918)points=points.slice(0,23)
 if(id===345984418)points=points.slice(1)
 const way=reverse?more.reverse().concat(points):points.concat(more);
 for(let model of [0,1,2]){
 const stats=await ev(({way,model})=>{
   const {g,m,car,mission,motor,simulate,angle}=cq;g.paused=false;g.save.model=model;car.choose(model);mission.warp('north');simulate(0,{});
   const [x,y,z]=way[0];motor.park({x,y,z,heading:Math.atan2(way[1][0]-x,way[1][2]-z)});
   const abs=Math.abs,hypot=Math.hypot,clamp=a=>Math.min(1,Math.max(-1,a));
   let air=0,peak=0,off=0,where,ok=0,err=0,maxgrade=0;
   let j=0,dist=0;
   for(let k=0;k<2600;k++){
     let near=100;
     for(let i=j;i<Math.min(j+5,way.length-1);i++){
       const [a,b,c]=way[i],[dx,dy,dz]=way[i+1].map((v,n)=>v-way[i][n]);
       const t=Math.min(1,Math.max(0,((m.x-a)*dx+(m.z-c)*dz)/(dx*dx+dz*dz)));
       const l=hypot(m.x-a-t*dx,m.z-c-t*dz)
       if(l<near-.0001){near=l;j=i;dist=(1-t)*hypot(dx,dz);err=Math.max(err,abs(m.y-b-dy*t));}
     }
     off=Math.max(off,near);maxgrade=Math.max(maxgrade,Math.abs(m.pitch))
     if(j===way.length-2&&dist<.85){ok=1;break;}
     let a=way[j+1],v=Math.abs(m.speed);
     let next=Math.min(4,v*.179+1.04)-dist;
     for(let i=j+1;i<way.length-1;i++){
       const b=way[i+1],l=hypot(b[0]-a[0],b[2]-a[2])
       if(next<l){a=b.map((w,i)=>a[i]+(w-a[i])*next/l);break}
       a=b;next-=l;
     }
     const goal=Math.atan2(a[0]-m.x,a[2]-m.z),e=angle(goal-m.heading);
     let speed=15;
     for(let i=j+1;i<=j+4&&i<way.length-1;i++){
       let q=way[i+1],p=way[i],az=Math.atan2(q[0]-p[0],q[2]-p[2]);
       speed=Math.min(speed,Math.sqrt(14.6/(abs(angle(az-m.heading))+.03)+(i-j-1)*48))
     }
     const turn=clamp(e*(model===2?4.26:3.26));
     motor.tick(.028,{gas:+(v<speed),turn,stop:+(v>speed+1.4)});
     if(m.impact>peak){peak=m.impact;where=[j,m.x,m.y,m.z]}
     air=Math.max(air,m.air);if(k>120&&v<.1)break;
   }
   return [model,ok,off,err,air,peak,maxgrade,...where||[],...(ok?[]:[j,m.x,m.y,m.z])].map(u=>+u.toFixed(3))
 },{way,model})
 assert(stats[1]&&stats[2]<.45&&stats[3]<.08&&!stats[4]&&!stats[5]&&stats[6]<.18,'Ramp '+id+' '+stats);
 merges++;
 }
}

const paths=[['North switchback',riverwalks.qiansimenLanding.slice(0,14)]];
for(const side of [-1,1]){
 const qian=stayPlan(false),dong=stayPlan(true);
 paths.push(['Jiangbei '+side,[158,...northEdges,288].map(s=>walkway(s,side))]);
 const ramp=tr.find(t=>t.sourcewayId===(side<0?533423647:533423652));
 const west=slipLine(ramp,dong,side).map(q=>slipPoint(dong,side,q,side*.615));
 for(const s of [314,334,361])west.push(dong.frame(s,side*3.321,.072));
 paths.push(['Dongshuimen '+side,west]);
 const south=corners(qian,false,side).map(q=>q.mid);
 const foot=(r,d,side)=>{
   const q=r.sample(d,side*(r.widthAt(d)*.5+.398));
   return [q.x,q.y+.077,q.z];
 };
 if(side>0)for(const d of [7.8,10,13,16,20])south.unshift(foot(r.cangbai,d,1));
 for(const s of [39,70])south.push(qian.frame(s,side*3.26,.072));
 paths.push(['Qiansimen '+side,south]);
 const east=corners(dong,true,side).map(q=>q.mid);
 for(const s of [552,542])east.unshift(dong.frame(s,side*3.341,.072));
 for(const d of [7,9,12,14,17])east.push(foot(r.longmen,d,-side));
 paths.push(['Longmen '+side,east]);
}
for(const [label,points] of paths){
 const gap=await ev(points=>{
  const {g,mission,onFoot,paint,simulate,person:p}=cq;
  mission.warp('qian');g.paused=false;onFoot(...points[0],0);paint(.01,{});
  let gap=0;
  for(let [x,y,z] of points.slice(1).concat(points.slice(0,-1).reverse())){
     let d=Infinity;
     for(let i=0;i<1100;i++){
       d=Math.hypot(x-p.x,z-p.z);if(d<.067)break;
       p.yaw=Math.atan2(x-p.x,z-p.z);simulate(.024,{gas:1,fast:d>.37});
     }
     if(d>=.067)return [x,y,z,p.x,p.y,p.z,d];
     gap=Math.max(gap,Math.abs(p.y-y));
  }
  return gap;
 },points);
 assert(gap<.043,'Bridge path '+label+' '+gap);walks++;
}
 await ev(([model,id])=>{cq.g.save.model=model;cq.car.choose(model);cq.mission.warp(id);cq.simulate(0,{})},home);
 return {merges,walks};
}
