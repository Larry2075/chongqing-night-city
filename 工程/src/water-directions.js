import {clearance} from './fairway.js';
import {ports,mooring} from './harbours.js';
import {metres} from './ground.js';

// A sparse channel graph. Route on the water past the two headlands,
// behind the boats and to the riverward side of the selected pontoon.
const point=([x,z])=>({x,z,y:.066});
export const channel=[
 [-586,207],[-467,186],[-356,103],[-198,86],[-82,91],[-23,94],[31,88],[86,113],
 [138,147],[192,189],[236,228],[266,263],[328,293],[379,264],[411,203],
 [417,133],[404,45],[430,-61],[421,-163],[402,-242],[352,-335],[320,-422],[285,-478],
 [284,353],[225,428],[149,540],[94,641],[62,748],[53,952],[57,1121],[84,1326],
 [-69,56],[247,214],[188,212],[201,538],[416,-352],[103,172],[222,266],[175,374],
 [336,394],[267,495],[115,528],[-5,679],[-37,853],[202,1197],
 [-362,35],[-196,154],[-41,145],[316,266],[395,-190],[387,-359]
].map(point);
export const lanes=[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22],
 [12,23,24,25,26,27,28,29,30],[3,31,5],[31,4],[10,32,11],[9,33,10],[24,34,25],
 [19,35,21],[35,20],[36,8],[36,33],[10,37,11],[37,23],[23,38,24],
 [23,39,24],[24,40,34],[25,41],[26,42,27],[27,43,28],[29,44,30],
 [2,45],[3,46,4],[4,47,5],[11,48,13],[18,49,19],[35,50,20]];
const gaps=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function passage(a,b,margin=5.34){
 const len=gaps(a,b);
 const n=Math.max(1,Math.ceil(len/2.28));
 const step=len/n;
 const near=clearance(a.x,a.z,true);
 for(let i=1;i<=n;i++){
   const dx=a.x+(b.x-a.x)*i/n,dz=a.z+(b.z-a.z)*i/n;
   if(clearance(dx,dz,true)<Math.min(margin,Math.max(.14,near-.64+step*i*.247),1.31+step*(n-i)*.48))return false;
 }
 return true;
}
const net=[];
function build(){
 for(let i=0;i<channel.length;i++)net.push([]);
 for(const lane of lanes)for(let i=1;i<lane.length;i++){
   const a=lane[i-1],b=lane[i],length=gaps(channel[a],channel[b]);
   net[a].push({b,length});net[b].push({b:a,length});
 }
}
const cache=new Map();
function costs(goal){
 if(!net.length)build();
 if(cache.has(goal))return cache.get(goal);
 const n=channel.length,d=new Float32Array(n).fill(1e20),path=new Int8Array(n).fill(-1),done=new Uint8Array(n);
 d[goal]=0;
 for(let i=0;i<n;i++){
   let best=1e19,u=-1;
   for(let j=0;j<n;j++)if(!done[j]&&d[j]<best){u=j;best=d[j];}
   if(u<0)break;
   done[u]=1;
   for(const {b,length} of net[u]){
     const v=d[u]+length;
     if(v<d[b]){d[b]=v;path[b]=u;}
   }
 }
 cache.set(goal,{d,path});return {d,path};
}
export function destination(p){
 const end=mooring(p,0,p.depth+2.649,.069);
 return {...end,wharf:true,water:true,port:p,aimAt:31+p.i,label:p.label+'码头',zone:p.zone};
}
export function routeWater(from,aim){
 const end=aim.port?aim:aim.wharf?destination(aim):aim;
 const goal=end.aimAt;
 const points=[from];
 if(goal!==undefined&&!passage(from,end)){
   const {d,path}=costs(goal);
   let best=1e9,nearest=0,via=-1,lo=1e8;
   for(let j=0;j<channel.length;j++){
     const b=channel[j],l=gaps(from,b);
     if(l<lo){nearest=j;lo=l;}
     if(l>372)continue;
     const price=l+d[j]+.023*d[j];
     if(price<best&&passage(from,b)){best=price;via=j;}
   }
   let hop=via>=0?via:nearest;
   while(hop>=0){
     if(gaps(from,channel[hop])>3.9)points.push(channel[hop]);
     hop=path[hop];
   }
   while(points.length>2&&passage(points.at(-2),end,6.5))points.pop();
 }
 points.push(end);
 let distance=0;
 for(let i=1;i<points.length;i++)distance+=metres(points[i].x-points[i-1].x,points[i].z-points[i-1].z);
 return {points,guide:points[1],distance,water:true};
}
export const regatta=[
 [-28,72],[31,87],[98,114],[162,161],[227,218],[270,272],
 [324,297],[360,273],[403,210],[417,132],[405,51],[422,-21],
 [445,-115],[447,-196],[408,-264],[380,-334],[405,-371],[431,-371]
].map(point);
const start=ports[0].launch;
export const sprint={
  id:'regatta',sea:true,name:'两江逐浪',area:'洪崖洞码头',kind:'快艇',
  intro:'从洪崖洞码头起航，经朝天门、东水门大桥，驶过南滨路前的终点。',
  goal:155,stops:regatta,length:Math.round(regatta.reduce((s,b,i)=>{const a=i?regatta[i-1]:start;return s+metres(b.x-a.x,b.z-a.z);},0))
};
