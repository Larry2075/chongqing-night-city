import {routes} from './scenic-roads.js';
import {metres} from './ground.js';

// Original time trials on the terrain. These waypoints never create rails
// or a substitute floor. All four contact patches still query the live TIN.
export const trails=[
 {id:'beach',label:'江北嘴江滩',name:'江风追影',area:'江北嘴',zone:'江北区',
   description:'朝千厮门大桥沿江开，按 E 可开始沙洲计时赛。',
   intro:'在沙洲上穿过五道门。最后一段朝桥头收紧，注意湿滑的滩涂。',goal:36,
   path:[[-215,219],[-183,211],[-148,205],[-105,212],[-69,205],[-44,203]]},
 {id:'bank',label:'北滨浅滩',name:'芦苇与江风',area:'北滨二路',zone:'江北区',
   description:'向上游是朝天门大桥。按 E 沿北滨江滩计时穿行。',
   intro:'从桥下沿北岸草甸向北开，起伏路段保持方向，驶过第六道门。',goal:43,
   path:[[-118,922],[-110,957],[-113,996],[-111,1032],[-109,1064],[-108,1103],[-100,1136]]},
 {id:'ridge',label:'南山山脊',name:'南山折返弯',area:'南山',zone:'南岸区',
   description:'在山脊间自由探索，按 E 挑战连续坡弯。',
   intro:'从坡顶下降，依次越过起伏的山坳。越过坡顶前松油门。',goal:52,
   path:[[916,11],[929,39],[915,79],[897,105],[908,141],[892,172],[902,189]]}
].map(q=>{
 let length=0;
 for(let i=1;i<q.path.length;i++){
   const a=q.path[i-1],b=q.path[i];
   length+=metres(a[0]-b[0],a[1]-b[1]);
 }
 return {...q,length,kind:'越野',rough:true,dir:1,stops:q.path.slice(1).map((p,i)=>i+1)};
});
const entries=[[448,'草坡入口'],[636,'大桥北岸入口'],[765,'河湾入口']].map(([s,label])=>{
 const r=routes.north,q=r.sample(s,1.51);
 return {...q,heading:q.heading+Math.PI/2,y:q.y+.03,road:r,s,label,id:'cut'+s,zone:'北滨二路',
   description:'直行离开北滨二路，下坡驶入江滩。按 R 可返回公路。',rough:true};
});
export function trailPoint(trail,index,floor){
 const [x,z]=trail.path[index],a=trail.path[Math.max(0,index-1)],b=trail.path[Math.min(trail.path.length-1,index+1)];
 const heading=Math.atan2(b[0]-a[0],b[1]-a[1]);
 const y=floor.district.soil?.height(x,z)??0;
 return {x,y,z,heading,fx:Math.sin(heading),fz:Math.cos(heading),pitch:0,s:index,
   dir:1,id:trail.id,rough:true,label:trail.label,zone:trail.zone,description:trail.description};
}
export function offroadSites(floor){
 return [...trails.map(q=>trailPoint(q,0,floor)),...entries];
}
// Prefer the actual chosen spot. If it lies on rock, water, a wall or
// a path below a viaduct, search nearby for a viable *ground* approach.
export function clearing(floor,x,z,heading){
 const soil={};
 for(let i=0;i<65;i++){
   const r=i===0?0:Math.sqrt(i)*1.51;
   const X=x+r*Math.cos(i*2.39996),Z=z+r*Math.sin(i*2.39996);
   const y=floor.district.soil.height(X,Z,soil);
   if(!(y>.58)||Math.hypot(soil.dx,soil.dz)>.357||floor.solid(X,y+.408,Z,1.17))continue;
   if(!floor.info(X,Z,y).type||!floor.legal(X,y,Z,heading))continue;
   const fx=Math.sin(heading),fz=Math.cos(heading);
   const next=floor.level(X+fx*1.43,Z+fz*1.43,y,false,.533);
   if(next==null||!floor.legal(X+fx*1.43,next,Z+fz*1.43,heading))continue;
   return {x:X,y,z:Z,heading,fx,fz,id:'open',label:'自由越野',zone:'自选地点',rough:true,
     description:'从选中的空地出发。按 R 可脱困。'};
 }
}
