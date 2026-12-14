import {prepareLower,riverPaths} from './transport.js';
import {routes} from './scenic-roads.js';
import {metres} from './ground.js';
import {UNIT} from '../data/site-survey.js';

// Shared by the map, the timed run and ambient cars. Distances follow
// both turns of the cloverleaf, with no upper-level routing shortcut.
const s=26.7,stops=[59,131,194,341,466,624,667,688,709,732,783];
export const lowerRace={
 id:'lower',lower:true,course:true,name:'穿山过江',area:'朝天门大桥下层',kind:'竞速',
 s,stops,dir:1,goal:121,length:(stops.at(-1)-s)/UNIT,
 intro:'从对山隧道上桥，和列车并行，出桥减速转入谦泰路。'
};
export const riverRaces=[
 {id:'jiabin',name:'嘉陵追光',s:29,stops:[73,123,168,236,297,338,364,396],goal:75,
  intro:'从长江边沿坡道进洞。跟随青色灯带，出洞并入嘉滨路。'},
 {id:'changbin',name:'山腹穿行',s:10,stops:[31,54,117,182,243,278,324,389],goal:77,
  intro:'在嘉滨路靠右进洞。沿琥珀色灯带驶出，经过湖广会馆下到长江边。'}
].map((r,i)=>({...r,river:true,course:true,dir:1,kind:'竞速',area:'朝天门隧道',
  to:i?'长滨路':'嘉滨路',pathIndex:i,length:(r.stops.at(-1)-r.s)/UNIT}));

function coursePath(def,back){
 return def.river?riverPaths()[def.pathIndex]:prepareLower()[+!!back];
}
function sample(def,d,back=false){
 const path=coursePath(def,back);
 d=Math.min(path.length,Math.max(0,d));
 const {p:[x,y,z],yaw,pitch}=path.sample(d);
 const heading=yaw+Math.PI*.5;
 return {x,y:y+.006,z,heading,pitch,fx:Math.sin(heading),fz:Math.cos(heading),s:d,
   dir:1,id:back?'lowerBack':def.id,lower:def.lower,river:def.river,road:undefined,zone:def.area};
}
export function courseSpot(id,station){
 const back=id==='lowerBack';
 const def=id==='lower'||back?lowerRace:riverRaces.find(r=>r.id===id);
 if(def)return sample(def,Number.isFinite(station)?station:back?116.38:def.s,back);
}
export function courseGoal(def,i){
 const end=i===def.stops.length-1;
 return {...sample(def,def.stops[i]),finish:end,label:end?'终点':'检查点 '+(i+1)};
}
export function nearbyCourse(q){
 for(const def of [lowerRace,...riverRaces]){
   if(def.river?(q.x<68||q.x>321||q.z>54||q.z< -232):q.z<700)continue;
   const p=sample(def,def.s);
   if(Math.abs(q.y-p.y)>.681)continue;
   if(!def.river){
     if(Math.abs(p.x-q.x)<12&&Math.abs(p.z-q.z)<12)return def;
     continue;
   }
   const dx=q.x-p.x,dz=q.z-p.z;
   if(Math.abs(dx*p.fx+dz*p.fz)<5.7&&Math.abs(dx*p.fz-dz*p.fx)<1.59)return def;
 }
}
export function coursePlan(p,goal,{def,index:i}){
 const path=coursePath(def);
 const lo=i<2?0:def.stops[i-2],hi=goal.s;
 let best=Infinity,near;
 const p0={p:[0,0,0]},p1={p:[0,0,0]};
 for(let k=1;k<path.lengths.length;k++){
   const a=path.lengths[k-1],b=path.lengths[k];
   if(a>hi)break;
   if(b<lo)continue;
   const {p:[x,y,z]}=path.sample(a,p0),{p:[X,Y,Z]}=path.sample(b,p1);
   const dx=X-x,dy=Y-y,dz=Z-z;
   const t=Math.min(1,Math.max(0,((p.x-x)*dx+(p.y-y)*dy+(p.z-z)*dz)/(dx*dx+dy*dy+dz*dz||1)));
   const f=(p.x-x-dx*t)**2+(p.y-y-dy*t)**2+(p.z-z-dz*t)**2;
   if(f<best){best=f;near=Math.min(hi,a+(b-a)*t);}
 }
 if(goal.join&&best>2.38)return;
 const points=[{x:p.x,y:p.y+.02,z:p.z}];
 let distance=0;
 for(let d=near;;d+=1.99){
   const q=sample(def,Math.min(hi,d)),a=points.at(-1);
   distance+=metres(q.x-a.x,q.z-a.z,q.y-a.y);
   points.push(q);
   if(d>=hi)break;
 }
 return {points,distance,direct:false,guide:points[4]||goal,near,river:def.river};
}

// Free driving has no current checkpoint. Rejoin the main road at the
// actual exit before computing the rest of a map route. A road on the
// hillside above the car is never a valid starting segment.
export function leaveTunnel(a,goal,streetPlan){
 if(!(a.name.startsWith('朝天门隧道')||a.name==='嘉陵江滨江路')||
    a.x<76||a.x>313||a.z>56||a.z< -232)return;
 for(const def of riverRaces){
   const path=coursePath(def);
   const join={...sample(def,path.length),join:true};
   const first=coursePlan(a,join,{def,index:0});
   if(!first)continue;
   const road=routes.peninsula,dir=def.pathIndex?1:-1;
   const s=road.nearest(join.x,join.z);
   const last=streetPlan(join,goal,{...join,road,s,dir,side:1.26});
   if(last.direct)return;
   if(last.next)first.next={...last.next,distance:first.distance+last.next.distance};
   first.distance+=last.distance;
   for(let i=1;i<last.points.length;i++)first.points.push(last.points[i]);
   return first;
 }
}
