// Coordinates rounded from the mapped passenger pontoons. The small-boat
// landings, freeboard and gangway grades are play geometry, not timetables.
// See OSM ways 1430569103, 534924938, 881898884, 1314121095, 881884544.
import {section} from './nanbin-bank.js';
import {riverwalks} from './river-route.js';
import {northTrail,flights} from './trails.js';
import {spawnPoint} from './ground.js';

export const freeboard=.402;
export const mooring=(p,u,v,h=freeboard)=>({
 x:p.cx+p.nz*u+p.nx*v, y:h, z:p.cz-p.nx*u+p.nz*v
});
const point=([x,y,z])=>({x,y,z});
const south=section(155.8,.846);
const shore=point(riverwalks.nanan[30]);
function pier(label,call,zone,park,cx,cz,rotation,span,depth,bay,side,head,grade,walk=[],stand=0){
 const p={label,call,zone,park,parking:spawnPoint(...park),cx,cz,rotation,
   nx:Math.sin(rotation),nz:Math.cos(rotation),span,depth,bay,side,stand,wharf:true};
 const end=mooring(p,bay,-depth+.079),dx=end.x-head.x,dz=end.z-head.z;
 const len=Math.hypot(dx,dz),fx=dx/len,fz=dz/len;
 const flight=[head];
 for(const [s,y] of grade)flight.push({x:head.x+s*fx,y,z:head.z+s*fz});
 flight.push(end);
 p.flight=flight;
 p.rampYaw=Math.atan2(fx,fz);
 p.deck=mooring(p,stand,depth-.625);
 p.trail=[...walk,...flight,mooring(p,bay,-depth+.529),mooring(p,stand,.13),p.deck];
 const place=p.place={...p.deck,yaw:rotation,pitch:-.121};
 const yaw=rotation+side*(bay>6?.89:1.31);
 p.launch={...mooring(p,stand,depth+(bay>6?1.692:1.12),0),yaw};
 Object.assign(p,place);
 return p;
}
export const ports=[
 pier('洪崖洞','HONGYA','渝中区',['hongya',621,-2.43,-1],
  -70.73,29.52,-.19,11.26,1.949,.481,1,
  {x:-64.64,y:6.046,z:3.485},[[3.96,6.082],[8.54,4.68],[17.6,3.169],[18.4,3.169]]),
 pier('朝天门','CHAOTIANMEN','渝中区',['marina',996,-2.476,-1],
  257.08,195.2,-.722,12.104,2.274,7.24,1,
  {x:273,y:3.552,z:181.39},[[3.67,3.582],[11.97,1.196],[12.86,1.196]],
  [{x:266.893,y:7.24,z:162.63,entry:.562},{x:268.4,y:7.72,z:167.24},{x:268.93,y:7.72,z:168.98},{x:272.42,y:3.6,z:179.66}]),
 pier('江北嘴','JIANGBEIZUI','江北区',['qian',807,-1.93,-1],
  180.634,243.59,2.296,11.58,2.207,.23,1,
  {x:141.262,y:8.109,z:257.94},[[4.47,8.16],[16.97,4.237],[18.09,4.237],[25.92,1.628],[27.07,1.628]],
  [...northTrail,point(riverwalks.jiangbei[1])]),
 pier('弹子石','DANZISHI','南岸区',['south',1255,-2.61,-1],
  225.1,562.97,-2.104,8.953,1.977,2.93,-1,
  {...shore,y:8.092},[[3.42,8.124],[10.39,4.59],[11.36,4.59]],
  [{x:242.8,y:8.204,z:589.1}]),
 pier('南滨路','NANBIN','南岸区',['south',162.4,-2.61,-1],
  449.75,-369.66,-1.17,5.53,1.372,.06,1,
  {...south,y:2.701},[[.43,2.728]],
  [...flights[1],section(163,1.58),section(155.8,1.639)]),
];
for(const [i,p] of ports.entries()){
 p.i=i;p.description=['嘉陵江畔　·　吊脚楼夜景','两江交汇　·　来福士','大剧院旁　·　隔江看半岛','长嘉汇　·　朝天门大桥','滨江步道　·　索道下方'][i];
}
export function berth(p,x,z){
 const a=x-p.cx,b=z-p.cz;
 return Math.abs(a*p.nz-b*p.nx-p.stand)<2.31&&Math.abs(a*p.nx+b*p.nz-p.depth+.61)<1.34;
}
export function ashore(p){
 return {...p.deck,yaw:p.rotation+Math.PI,pitch:.069};
}
export function shoreDistance(p,x,z){
 const dx=x-p.cx,dz=z-p.cz;
 return Math.hypot(Math.max(0,Math.abs(dx*p.nz-dz*p.nx)-p.span),dx*p.nx+dz*p.nz-p.depth);
}

// Include the landward stair and upper landing. Stems can grow up through
// a stair even when the planter itself is well below the footway.
let approaches;
export function pierClear(x,z,r){
 if(!approaches)approaches=ports.map(p=>{
   const path=p.i===1?p.trail.slice(0,4).concat(p.flight):p.i===3?[p.trail[0],...p.flight]:p.flight;
   const xs=path.map(v=>v.x),zs=path.map(v=>v.z);
   return {path,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
 });
 const w=.984+1.12*r;
 for(let i=0;i<approaches.length;i++){
   const {path,x0,x1,z0,z1}=approaches[i];
   if(x+w<x0||x-w>x1||z+w<z0||z-w>z1)continue;
   for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j],u=x-a.x,v=z-a.z,dx=b.x-a.x,dz=b.z-a.z;
     const k=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
     if((u-dx*k)**2+(v-dz*k)**2<w*w)return false;
   }
 }
 return true;
}
