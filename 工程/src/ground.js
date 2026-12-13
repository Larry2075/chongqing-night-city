import {verge,rail,kerb} from './sidewalks.js';
import {joining,routes,roadAt,streetName,westJunction,qianStation,northStation,squareStation} from './scenic-roads.js';
import {cellIndex} from './spatial.js';
import {releaseScratch} from './scratch.js';
import {terrainHeight,inside,geo} from './geography.js';
import {UNIT,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';

export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const metres=(dx,dz,dy=0)=>Math.hypot(dx*EAST_SCALE,dz*NORTH_SCALE,dy)/UNIT;
export const mainRoads=Object.values(routes);
export const starts=[
 {id:'qian',title:'千厮门大桥',r:'crossing',s:qianStation+86,side:1.85},
 {id:'hongya',title:'洪崖洞',r:'peninsula',s:630,side:1.80},
 {id:'central',title:'解放碑',r:'central',s:440,side:.55},
 {id:'bay',title:'江北城',r:'crossing',s:westJunction-82,side:2.28},
 {id:'south',title:'南滨路',r:'south',s:278,side:1.55},
 {id:'arch',title:'朝天门大桥',r:'arch',s:105,side:2.11},
 {id:'east',title:'东水门大桥',r:'crossing',s:qianStation+805,side:1.82,dir:-1},
 {id:'north',title:'北滨二路',r:'north',s:northStation+146,side:1.64},
 {id:'huang',title:'黄花园大桥',r:'crossing',s:90,side:2.65},
 {id:'marina',title:'长江滨江路',r:'peninsula',s:1414,side:1.68,dir:-1},
 {id:'jianggai',title:'溉澜溪站',r:'jianggai',s:409,side:1.928},
 {id:'xinhua',title:'新华路',r:'xinhua',s:35,side:.617},
 {id:'qingyun',title:'聚贤街',r:'qingyun',s:44,side:.557},
 {id:'minzu',title:'民族路',r:'minzu',s:11,side:.54}
];
export function spawnPoint(id='qian',station,offset,sign){
  const b=starts.find(k=>k.id===id)||(routes[id]?.link?{id,r:id,side:.60,s:10}:starts[0]),r=routes[b.r],dir=sign||b.dir||1;
  const s=clamp(station??b.s,1,r.length-1),off=offset??(r.oneWay?0:b.side*dir);
  const p=r.sample(s,off);
  p.heading=angle(p.heading+(dir<0?Math.PI:0));p.pitch*=dir;
  return {...p,road:r,s,dir,side:off*dir,id:b.id,y:p.y+.031};
}

// Record only segments which reached the road renderer. Keep an independent
// vertical coordinate for every point, including underpasses. A nearly
// straight run of triangles can share one pair of endpoints.
const labels=[],table=new Map();
const blockSize=14,border=4.1;
let lastRoad,lastEnd,x,y,z,dx,dy,dz,length,radius,count=0;
let bins,lines,ids,radii,boxes;
function grow(array,type,n){
 const next=new type(n);
 if(array){next.set(array);releaseScratch(array);}
 return next;
}
function saveLine(){
 if(!lastRoad)return;
 if(!count||count===ids.length){
   const n=count?2*count:4096;
   lines=grow(lines,Int16Array,6*n);ids=grow(ids,Uint16Array,n);
   radii=grow(radii,Uint8Array,n);boxes=grow(boxes,Int16Array,4*n);
 }
 const i=count++,k=6*i,b=4*i;
 // Quantisation errors stay below 5 cm in plan, 6 mm vertically.
 lines[k]=Math.round(x*28);lines[k+1]=Math.round(z*20);
 lines[k+2]=Math.round(y*256);
 lines[k+3]=Math.round((x+dx)*28);lines[k+4]=Math.round((z+dz)*20);
 lines[k+5]=Math.round((y+dy)*256);
 const label=lastRoad.name||'支路';
 if(!table.has(label)){table.set(label,labels.length);labels.push(label)}
 ids[i]=table.get(label);
 radii[i]=Math.round(radius*40);
 boxes[b]=Math.floor((x+Math.min(0,dx)-border)/blockSize);
 boxes[b+1]=Math.floor((x+Math.max(0,dx)+border)/blockSize);
 boxes[b+2]=Math.floor((z+Math.min(0,dz)-border)/blockSize);
 boxes[b+3]=Math.floor((z+Math.max(0,dz)+border)/blockSize);
}
export function addStreet(road,a,b,width,span){
 const u=b[0]-a[0],v=b[2]-a[2],w=b[1]-a[1];
 const d=span??Math.sqrt(u*u+v*v);if(d<.005)return;
 if(lastRoad===road&&lastEnd===a&&length+d<12&&
    Math.abs(dx*v-dz*u)<.002*length*d&&Math.abs(dy/length-w/d)<.009){
   length+=d;dx+=u;dz+=v;dy+=w;lastEnd=b;
   return;
 }
 saveLine();
 lastRoad=road;lastEnd=b;
 x=a[0];y=a[1];z=a[2];dx=u;dz=v;dy=w;length=d;radius=width*.5;
}
function crop(a,n){
 if(a.length===n)return a;
 const v=a.slice(0,n);releaseScratch(a);return v;
}
export function packStreets(){
 saveLine();lastRoad=lastEnd=null;
 bins=cellIndex(boxes,count,blockSize);
 releaseScratch(boxes);boxes=null;table.clear();
 lines=crop(lines,count*6);ids=crop(ids,count);radii=crop(radii,count);
 return {count,bytes:lines.byteLength+ids.byteLength+radii.byteLength+bins.offsets.byteLength+bins.ids.byteLength};
}
export function eachStreet(visit){
 if(!bins)return;
 for(let i=0;i<count;i++){
   const k=i*6;
   visit(lines[k]/28,lines[k+1]/20,lines[k+2]/256,lines[k+3]/28,lines[k+4]/20,lines[k+5]/256,
     radii[i]/40,labels[ids[i]],i);
 }
}
// Draw only the way segments in view. Use the same bins as the tyre
// queries. One bit per segment removes duplicates and replays streets
// in the original order, including boundaries shared by two cells.
let mapBits;
export function mapStreets(c,x,z,r){
 if(!bins)return;
 if(!r){
   for(let k=0;k<lines.length;k+=6){
     c.moveTo(lines[k]/28,lines[k+1]/20);
     c.lineTo(lines[k+3]/28,lines[k+4]/20);
   }
   return;
 }
 const x0=Math.floor((x-r)/blockSize),x1=Math.floor((x+r)/blockSize);
 const z0=Math.floor((z-r)/blockSize),z1=Math.floor((z+r)/blockSize);
 const {bin,offsets,ids}=bins;
 const words=mapBits??=new Uint32Array((count+31)>>>5);
 for(let i=z0;i<=z1;i++){
   for(let j=x0;j<=x1;j++){
     const b=bin(j*blockSize,i*blockSize);
     for(let p=offsets[b];p<offsets[b+1];p++){
       const id=ids[p];
       words[id>>>5]|=1<<(id&31);
     }
   }
 }
 for(let i=0;i<words.length;i++){
   let bits=words[i];if(!bits)continue;
   words[i]=0;
   do{
     const k=((i<<5)+31-Math.clz32(bits&-bits))*6;
     const ax=lines[k]/28,az=lines[k+1]/20;
     if(Math.abs(ax-x)<=r&&Math.abs(az-z)<=r){
       c.moveTo(ax,az);c.lineTo(lines[k+3]/28,lines[k+4]/20);
     }
     bits&=bits-1;
   }while(bits);
 }
}
export function secondary(x,z,y,margin=.14){
 if(!bins)return;
 const k=bins.bin(x,z);
 let best=1e6,index=-1,h=0,offset=0;
 for(let j=bins.offsets[k];j<bins.offsets[k+1];j++){
   const i=bins.ids[j],o=i*6,ax=lines[o]/28,az=lines[o+1]/20;
   const dx=lines[o+3]/28-ax,dz=lines[o+4]/20-az;
   const r=radii[i]/40,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
   const dist=(x-ax-dx*t)**2+(z-az-dz*t)**2;
   if(dist>(r+margin)**2)continue;
   const height=(lines[o+2]*(1-t)+lines[o+5]*t)/256;
   // If the tyre is falling down a grade, the last endpoint happens
   // to have almost the same height. A uniform, strong vertical weight
   // can pin a car there until the next segment is a full step down.
   // Prefer plan distance locally, retain vertical separation at flyovers.
   const dy=Math.abs(height-y),fall=Math.max(0,dy-.24);
   const d=dist/(r*r+.001)+.68*dy*dy+7.3*fall*fall;
   if(d<best){best=d;index=i;h=height;offset=Math.sqrt(dist);}
 }
 if(index<0)return;
 return {name:labels[ids[index]],radius:radii[index]/40,distance:offset,height:h,id:index};
}

export function primary(x,z,y,prefer=null){
 let hit=roadAt(x,z,y);
 if(prefer&&hit?.r!==prefer){
    const pre=roadAt(x,z,y,prefer);
    if(pre&&pre.distance<prefer.widthAt(pre.at)*.5+.03&&Math.abs(pre.height-y)<.284){
       let past=false;
       if(!prefer.loop&&(pre.at<.021||pre.at>prefer.length-.021)){
         const q=prefer.sample(pre.at);
         past=((x-q.x)*q.fx+(z-q.z)*q.fz)*(pre.at<.021?-1:1)>.074;
       }
       if(!past)hit=pre;
    }
 }
 if(!hit)return;
 // At a T junction the secondary centreline may win by centimetres
 // while its entire lane is narrower than the through carriageway.
 const split=hit.r===routes.qianUp||hit.r===routes.cangWest?23:10;
 if(hit.distance>hit.r.widthAt(hit.at)*.5&&joining(hit.r,hit.at,split)){
   for(const {other,at} of hit.r.junctions){
     if(Math.abs(at-hit.at)>split)continue;
     const also=roadAt(x,z,y,other);
     if(also&&also.distance<other.widthAt(also.at)*.5+.049&&Math.abs(also.height-y)<.268){
       hit=also;break;
     }
   }
 }
 const {r,at:s,height:h}=hit;
 const width=r.widthAt(s)*.5;
 if(hit.distance>width+3.6)return;
 const q=r.sample(s);
 const off=(x-q.x)*q.fz-(z-q.z)*q.fx;
 const d=Math.hypot(x-q.x,z-q.z);
 const bridge=r.id==='arch'||(r.id==='crossing'&&(s<417||s>qianStation-21&&z>10||x>298));
 return {road:r,s,side:off,distance:d,width,h:h+.030,q,bridge,bore:hit.bore,tunnel:hit.bore>=0};
}

export function groundModel(district){
 const maxBounds=(x,z)=>x>=-653&&x<=1070&&z>=-524&&z<=1406;
 function level(x,z,from,walk=false,step=.205){
   if(!maxBounds(x,z))return;
   const a=primary(x,z,from);
   if(a&&Math.abs(a.h-from)<=step+.062){
     const off=a.distance-a.width;
     const span=off>0&&!a.bridge?verge(a.road,a.s,Math.sign(a.side)):0;
     if(off<=(walk?(span?span-.038:a.bridge?.768:.246):.049)){
       const h=a.h+(walk&&off>.0?(span?kerb(a.road,a.s)-.03:.046):0);
       if(Math.abs(h-from)<=step)return h;
     }
   }
   const b=secondary(x,z,from);
   if(b&&Math.abs(b.height-from)<=step&&(!walk||!a||a.distance>a.width||Math.abs(a.h-from)>step))return b.height+.006;
   let h,delta=Infinity;
   for(const f of district.floors(x,z)){
     const d=Math.abs(f-from);
     if(d<=step&&d<delta&&f>.29){delta=d;h=f;}
   }
   return h;
 }
 function info(x,z,y,prefer=null){
   const a=primary(x,z,y,prefer);
   if(a&&a.distance<a.width+.42&&Math.abs(y-a.h)<.62)
     return {...a,name:streetName(a.road,a.s),paved:true};
   const b=secondary(x,z,y,.25);
   if(b&&Math.abs(y-b.height)<.74)return {name:b.name,paved:true,h:b.height};
   const area=inside(geo.lands.peninsula,x,z)?'渝中半岛':inside(geo.lands.jiangbei,x,z)?'江北区':'南岸区';
   return {name:area,paved:false,h:y};
 }
 function solid(x,y,z,r){return district.blocked(x,y,z,r);}
 function stand(x,y,z,walk=true,step=.61){
   const f=level(x,z,y,walk,step);
   return f!=null&&!solid(x,f+.38,z,walk?.098:.306)?f:undefined;
 }
 function camera(x,y,z){
   const p=primary(x,z,y);
   if(p?.tunnel&&y>=p.h&&y<p.h+2.4)return p.distance>p.width-.18;
   return !maxBounds(x,z)||district.blocked(x,y,z,.087,true);
 }
 function legal(x,y,z,yaw,bike=false){
   const p=primary(x,z,y);
   if(p&&Math.abs(p.h-y)<.52&&p.distance<p.width+1.68){
     const {road,s,side,width,distance,tunnel,bridge,q}=p;
     const cross=Math.abs(Math.sin(yaw-q.heading)),w=bike?.144+.215*cross:.333+.413*cross;
     if(road.oneWay&&s>16&&s<81&&distance>width-w+.063)return false;
     if(joining(road,s,5.55)&&distance<=width+.095&&!tunnel)return true;
     if(bridge&&road===routes.crossing&&side<0&&s>=1076&&s<=1104&&distance>=width-w-.09){
       const lane=roadAt(x,z,y,routes.qianUp);
       if(lane&&lane.distance<.81-w*.672&&Math.abs(lane.height-y)<.153)return true;
     }
     if(tunnel||bridge){
       if(distance>w+width+1&&!tunnel)return false;
       if(distance>width-w+.021)return false;
       if(road===routes.crossing&&Math.abs(side)<w+.072&&s>qianStation-15&&s<road.length-1)return false;
       if(road===routes.arch&&Math.abs(side)<w+.038)return false;
       if(tunnel&&Math.abs(side)<w+.075)return false;
       return true;
     }
     if(distance<width-.21)return true;
     if(rail(road,s,Math.sign(side))&&verge(road,s,Math.sign(side))&&distance>width-w+.10)return false;
   }
   const fx=Math.sin(yaw),fz=Math.cos(yaw);
   for(const sign of [-1,0,1]){
     const span=sign*(bike?.231:.521),xx=x+fx*span,zz=z+fz*span;
     if(solid(xx,y+.277,zz,bike?.133:.292))return false;
     const h=level(xx,zz,y,false,.449);
     if(h==null||Math.abs(h-y)>.405)return false;
   }
   return true;
 }
 return {district,level,info,legal,solid,camera,stand};
}
