import {strict as assert} from 'node:assert';
import {transportRoutes,prepareLower} from '../src/transport.js';
import {approachTubes,lowerLinks} from '../src/duishan-plan.js';
import {routes} from '../src/scenic-roads.js';
import {exercise} from './test-grid.mjs';

// At-grade tests on isolated ways cannot catch a step at a shared node.
// Cross the full two-kilometre route without a warp or a direction reset.
export async function lowerRuns(ev){
 const trips=lowerLinks(transportRoutes).map((points,i)=>({
   id:i,name:'朝天门大桥下层',kind:'deck',way:points.map(([x,y,z])=>[x,y+.006,z])
 }));
 const entrance=transportRoutes.find(r=>r.apron).path.points.map(([x,y,z])=>[x,y+.006,z]);
 const tip=entrance.pop(),join=trips[0].way[0];
 assert(Math.hypot(...tip.map((v,i)=>v-join[i]))<.01);
 trips[0].way.unshift(...entrance);
 // Node 4545592196 splits from the upper deck. Test both forks
 // to JiangGai and Wuhong against the new open parapet.
 const way=id=>transportRoutes.find(q=>q.sourcewayId===id).path.points.map(([x,y,z])=>[x,y+.006,z]);
 const main=routes.wujiang,first=way(458576568),s=main.nearest(first[0][0],first[0][2]);
 const lead=[];
 for(let j=9;j>.9;j-=1.45){
   const q=main.sample(s+j,-1.917);lead.push([q.x,q.y+.03,q.z]);
 }
 const branch=way(458576577),bank=routes.jianggai,end=branch.at(-1);
 const d=bank.nearest(end[0],end[2]);
 for(let j=1;j<=13;j++){
   const q=bank.sample(d+j*1.26,.69);branch.push([q.x,q.y+.03,q.z]);
 }
 for(const dest of [branch,way(819801623)])trips.push({id:trips.length,name:'江溉大道匝道',kind:'slip',
   way:lead.concat(first,way(458576613).slice(1),dest.slice(1))});
 // Leave the last arch panel on each of the six upper lanes. Carry
 // real speed over the expansion joint to both mapped exits. Also run
 // under the joint on the hairpin with the vehicle collision shape.
 const arc=(r,a,b,u)=>{
   const n=Math.ceil((b-a)/1.82);
   return Array.from({length:n+1},(_,i)=>{
     const s=a+(b-a)*i/n,p=r.sample(s,typeof u==='function'?u(s):u);
     return [p.x,p.y+.03,p.z];
   });
 };
 const joinEast=(name,...arcs)=>{
   const path=[];
   for(const a of arcs.flat()){
     const b=path.at(-1);
     if(!b||Math.hypot(b[0]-a[0],b[2]-a[2])>.35)path.push(a);
   }
   trips.push({name,id:trips.length,kind:'east',way:path});
 };
 const {arch:r,tenglong:t}=routes;
 for(const side of [-3.51,-2.23,-.793,.793,2.23,3.51])
   joinEast('东引桥 '+side,arc(r,r.length-30,r.length,side),arc(t,0,180,s=>side*t.widthAt(s)/8.88));
 joinEast('弹子石分流',arc(r,r.length-23,r.length,3.51),
    arc(t,0,50.1,s=>3.51-.61*Math.min(1,s/44)),way(1537557907),way(137433738));
 joinEast('峡江路',arc(r,r.length-24,r.length,2.23),
    arc(t,0,93.95,s=>2.23+.62*Math.min(1,s/88)),way(137433740).slice(0,71));
 joinEast('卫国路',way(497715801));
 const prior=await ev(()=>[cq.g.save.model,cq.g.paused]);
 const models=[0,1,2];
 let completed=0,maxDifference=0;
 for(const reverse of [false,true]){
   const rows=await ev(exercise,{trips:reverse?trips.map(t=>({...t,way:t.way.slice().reverse()})):trips,models});
   for(const row of rows){
     const [id,name,kind,size,model,arrived,off,delta,air,impact]=row;
     assert(arrived&&off<(kind==='slip'?.66:.6)&&delta<.133&&!air&&!impact,JSON.stringify({id,name,kind,reverse,size,model,row}));
     maxDifference=Math.max(maxDifference,delta);completed++;
   }
 }
 const tubes=[];
 for(const tube of approachTubes()){
   for(let d=.2;d<tube.length-.1;d+=.135){
     const f=tube.frame(d),depth=Math.min(d-tube.inner,tube.exit-d);
     for(const u of [-.735,0,.735])tubes.push([...f.at(u),depth]);
   }
 }
 const path=prepareLower()[0],route=[];
 for(let d=0;d<path.length;d+=.4)route.push(path.sample(d).p);
 const results=await ev(({route,tubes,prior})=>{
   const {g,m,car,mission,jobs,action,simulate,angle,floor:f,district:d}=cq;
   const check=(v,msg)=>{if(!v)throw Error('Chaotianmen · '+msg);};
   for(const [x,y,z,l] of tubes){
     const a=f.level(x,z,y,false,.2);
     check(a!=null&&Math.abs(a-y)<.072&&!f.solid(x,y+.412,z,.041),'lane '+[x,y,z,a]);
     if(l>2.41)check(d.soil.height(x,z)-y>1.982,'crown '+[x,y,z]);
   }
   const job=jobs.find(j=>j.lower),times=[];
   for(const model of [0,1,2]){
     g.paused=false;g.save.model=model;car.choose(model);
     mission.warp('lowerBack');simulate(0,{});check(m.name==='谦泰路','north start');
     mission.warp('lower');simulate(0,{});action('KeyE');simulate(0,{});
     check(g.job?.def===job&&g.aim.lower,'trigger');
     if(!model){action('KeyR');simulate(0,{});check(g.job?.def===job&&!g.job.started,'reset');}
     let s=Math.round(job.s/.4),maxAir=0,impact=0,steps=0;
     const before=g.save.runs;
     for(;steps<7200&&g.job;steps++){
       let best=Infinity;
       for(let k=s,hi=Math.min(route.length,s+8);k<hi;k++){
         const [x,y,z]=route[k],err=Math.hypot(m.x-x,m.z-z);
         if(err<best){best=err;s=k;}
       }
       const v=Math.abs(m.speed),L=Math.max(3,Math.round(.56*v+2.31)),q=route[s+L];
       check(q&&best<1.9,'off line '+[model,s,steps,best]);
       const diff=a=>angle(Math.atan2(a[0]-m.x,a[2]-m.z)-m.heading);
       const prev=route[s+L-1],pitch=Math.atan2(q[0]-prev[0],q[2]-prev[2]);
       // Leave passing room on the bridge. Merge into the right-hand
       // lane before the two slip roads meet at the bank.
       const lateral=-.073-Math.max(0,Math.min(1,(s*.4-139)/16))*.342+
         Math.max(0,Math.min(1,(s*.4-645)/18))*.585+
         Math.max(0,Math.min(1,(s*.4-683)/14))*.366;
       const e=diff([q[0]+Math.cos(pitch)*lateral,q[1],q[2]-Math.sin(pitch)*lateral]),turn=Math.min(1,Math.max(-1,e*(model===2?4.35:3.74)));
       let speed=23.4;
       for(let i=3;i<=36;i+=3){
         const a=route[s+i],b=route[s+i+4];
         const bend=Math.abs(angle(Math.atan2(b[0]-a[0],b[2]-a[2])-m.heading));
         speed=Math.min(speed,Math.sqrt(12/(bend+.018)+(i-3)*10.9));
       }
       for(const o of cq.neighbors){
         const x=o.x-m.x,z=o.z-m.z,f=o.fx*m.fx+o.fz*m.fz;
         const d=x*m.fx+z*m.fz,l=Math.abs(x*m.fz-z*m.fx);
         if(d<0||d>17||l>o.w+.447||Math.abs(o.y-m.y)>.89||f<.31)continue;
         speed=Math.min(speed,Math.max(.58,o.speed*f+(d-o.len-2.42)*2.21));
       }
       simulate(.032,{turn,gas:+(v<speed),stop:+(v>speed+.684)});
       if(!impact&&m.impact)throw Error('Hit '+JSON.stringify([model,steps,s,m.x,m.y,m.z,m.speed,m.air,m.impact,cq.neighbors.map(o=>[o.id,o.x,o.y,o.z,o.speed,o.car.road?.through])]));

       impact=Math.max(impact,m.impact);maxAir=Math.max(maxAir,m.air);
       check(g.aim==null||g.path==null||Number.isFinite(g.path.distance),'navigation');
     }
     check(!g.job&&g.save.runs===before+1&&g.save.records.lower?.stars&&!impact&&!maxAir,
        'finish '+[model,steps,m.name,s,m.speed,m.x,m.z,impact,maxAir,g.job?.index]);
     times.push(+(steps*.032).toFixed(1));
   }
   g.save.model=prior[0];car.choose(prior[0]);mission.warp('hongya');simulate(0,{});g.paused=prior[1];
   return {times,clearances:tubes.length};
 },{route,tubes,prior});
 return {completed,maxDifference,...results};
}
